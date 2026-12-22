// Service worker: puente entre las páginas y el motor.
let making;
async function engine() {
  if ((await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length) return;
  await (making ||= chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['WORKERS', 'USER_MEDIA'], justification: 'Analizar japonés, leer carteles y transcribir el audio de la pestaña' }).finally(() => { making = null; }));
}
async function call(m) { await engine(); const r = await chrome.runtime.sendMessage({ ...m, to: 'engine' }); if (!r) throw new Error('El motor no respondió'); if (r.err) throw new Error(r.err); return r.ok; }

const DEFAULT_MODEL = 'onnx-community/whisper-small';
const modelOf = async () => { const { settings = {} } = await chrome.storage.local.get('settings'); return { model: settings.model || DEFAULT_MODEL, host: settings.modelHost }; };
async function listen(tab, language, silent) {
  const { settings = {} } = await chrome.storage.local.get('settings');
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
  await call({ op: 'asrStart', streamId, tabId: tab.id, model: settings.model || DEFAULT_MODEL, host: settings.modelHost, language, silent });
}
const ENGINE_OPS = new Set(['analyze', 'translate', 'lyrics', 'word', 'search', 'kanji', 'save', 'fav', 'favWord', 'favGram', 'saveAll', 'fixLine', 'tts', 'jimaku', 'jimakuUpload', 'fetchText', 'favLine', 'putCues', 'getCues', 'heard', 'progress', 'asrStop']);
const ops = {
  asrChunk: async (m, s) => call({ ...m, ...await modelOf(), tabId: s.tab.id }),
  transcribeFile: async (m, s) => call({ ...m, ...await modelOf(), tabId: s.tab.id }),
  sysListen: async (m, s) => { await chrome.windows.create({ url: `listen.html?tab=${m.tabId || s.tab.id}`, type: 'popup', width: 460, height: 620 }); return true; },
  toTab: m => chrome.tabs.sendMessage(m.tabId, m.m),
  ocr: async (m, s) => {
    const url = m.url || await chrome.tabs.captureVisibleTab(s.tab?.windowId, { format: 'jpeg', quality: 92 });
    return call({ op: 'ocr', url, crop: m.url ? null : m.crop, max: m.max });
  },
  meta: (_m, s) => chrome.tabs.sendMessage(s.tab.id, { op: 'meta' }, { frameId: 0 }).catch(() => null),
  listen: async m => listen(await chrome.tabs.get(m.tabId), m.language),
  // Para videos protegidos: se reproduce en silencio desde el principio y se transcribe mientras tanto.
  bgrun: async m => { await listen(await chrome.tabs.get(m.tabId), undefined, true); await chrome.tabs.sendMessage(m.tabId, { op: 'command', cmd: 'bgrun' }); return true; },
  openSettings: async () => {
    const opera = /OPR\//.test(navigator.userAgent);
    try { await chrome.tabs.create({ url: opera ? 'opera://settings/?search=hardware' : 'chrome://settings/system' }); } catch { await chrome.tabs.create({ url: 'chrome://settings/?search=hardware' }); }
    return true;
  },
  library: m => chrome.tabs.create({ url: 'library.html' + (m.hash || '') }).then(() => true),
};
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.to !== 'bg') return;
  const f = Object.hasOwn(ops, m.op) ? () => ops[m.op](m, s) : ENGINE_OPS.has(m.op) ? () => call(m) : null;
  if (!f) return;
  Promise.resolve().then(f).then(ok => reply({ ok }), e => reply({ err: e.message || String(e) }));
  return true;
});
// Archivos de subtítulos que descarga el propio reproductor (Crunchyroll los dibuja en un lienzo y no se pueden leer de otra forma).
const SUB = /\.(ass|ssa|vtt|srt)(\?|$)|subtitle|caption|timedtext|(crunchyroll|vrv\.co|vrv\.).*\.txt(\?|$)/i, MEDIA = /\.(m4s|mp4|ts|m3u8|mpd|js|css|png|jpe?g|webp|woff2?|json)(\?|$)/i;
chrome.webRequest.onCompleted.addListener(d => { if (d.tabId >= 0 && SUB.test(d.url) && !MEDIA.test(d.url)) chrome.tabs.sendMessage(d.tabId, { op: 'subfile', url: d.url }).catch(() => {}); }, { urls: ['<all_urls>'] });
chrome.commands.onCommand.addListener(async (cmd, tab) => {
  if (!tab?.id) return;
  if (cmd === 'listen') return listen(tab).catch(e => chrome.tabs.sendMessage(tab.id, { op: 'asr', state: 'error', error: e.message }).catch(() => {}));
  chrome.tabs.sendMessage(tab.id, { op: 'command', cmd }).catch(() => {});
});
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.tabs.create({ url: 'library.html#ayuda' }); });
