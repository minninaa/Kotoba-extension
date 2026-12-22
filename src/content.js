// Subtítulos, letras y carteles sobre el reproductor.
import { h, esc, raw } from './lib/html.js';
import { hasKana, isJa } from './lib/jp.js';
import { segmenter } from './lib/audio.js';
import { parseSubs, decodeSubs, cueAt, alignOffset } from './lib/subs.js';
import { parseTitle, parseSong, videoLabel } from './lib/meta.js';
import { isDark, call, getSettings, setSettings, settingsPanel, breakdown, wordCard, ruby, meaning, speak, clock, toggleFav, setStar, shortcutsHelp, BROWSER, DEFAULTS } from './lib/ui.js';
import shared from './shared.css'; import css from './content.css';

const TOP = window === window.top, YT = /(^|\.)youtube\.com$/.test(location.hostname) && location.hostname !== 'music.youtube.com';
const MUSIC = /^(open\.spotify\.com|(beta\.)?music\.apple\.com|music\.youtube\.com|(www\.)?deezer\.com|(listen\.)?tidal\.com|soundcloud\.com|music\.amazon\.[a-z.]+)$/.test(location.hostname);
// Dónde pinta cada sitio sus subtítulos.
const NATIVE = ['.ytp-caption-window-container', '.player-timedtext', '.hive-subtitle-renderer-cue-window', '.dss-subtitle-renderer-wrapper', '.atvwebplayersdk-captions-overlay', '[class*="CaptionWindow"]', '[data-testid="cueBoxRowTextCue"]', '.vjs-text-track-display', '.jw-captions', '.plyr__captions', '.shaka-text-container', '.bmpui-ui-subtitle-overlay', '.art-subtitle', '.fp-captions', '.bpx-player-subtitle-wrap', '.libassjs-canvas-parent', '#velocity-canvas'].join(',');

let S, host, root, $, media = null, vid = null, rect = null;
let ja = [], es = [], heard = [], jaOff = 0, plain = null, esOf = new Map(), src = '';
let cur = null, curKey = '', flash = null, signs = [], panel = null, asr = '', hist = [], hidden = new Set(), resume = false, noteT = 0;

/* ---------- Reproductor ---------- */
// El video que el usuario mueve (play, pausa, adelantar) es el del capítulo, aunque haya otros en la página.
let touched = null;
for (const t of ['seeked', 'play', 'pause', 'ratechange', 'volumechange']) document.addEventListener(t, e => { if (e.target instanceof HTMLVideoElement && e.isTrusted && (t !== 'play' || navigator.userActivation?.isActive)) touched = e.target; }, true); // un avance que arranca solo no cuenta
/** Avances y fondos animados: en bucle, o cortos y sin sonido. No son el capítulo. */
const isPreview = v => v !== touched && (v.loop || (v.muted && v.autoplay && !v.controls) || (v.duration > 0 && v.duration < 90 && v.muted));
function findVideo() {
  let best = null, top = 0;
  const scan = r => r.querySelectorAll('video').forEach(v => {
    const b = v.getBoundingClientRect(), a = Math.min(b.width, innerWidth) * Math.min(b.height, innerHeight);
    if (a < 200 * 110 || v.readyState < 1 || b.bottom <= 0 || b.top >= innerHeight || isPreview(v)) return;
    const s = a * (v === touched ? 8 : 1) * (v.duration >= 300 ? 3 : 1) * (v.paused ? 1 : 2);
    if (s > top) { best = v; top = s; }
  });
  scan(document);
  if (!best) for (const e of document.querySelectorAll('*')) if (e.shadowRoot) scan(e.shadowRoot);
  return best;
}
let song = null, songAt = 0, spPos = null;
addEventListener('message', e => {
  if (e.source !== window || e.data?.kotoba !== 'playing') return;
  song = e.data.ok; songAt = Date.now();
});
const secs = t => t ? t.trim().split(':').reduce((a, b) => a * 60 + +b, 0) : null;
const txt = q => document.querySelector(q)?.textContent?.trim() || '';
const musicMedia = {
  music: true, el: null,
  get time() {
    if (location.hostname === 'open.spotify.com') { // su reproductor no expone el segundo real de cada canción
      const p = secs(txt('[data-testid="playback-position"]')); if (p == null) return song?.time || 0;
      if (!spPos || spPos.p !== p) spPos = { p, at: Date.now() };
      return p + (this.paused ? 0 : Math.min(1, (Date.now() - spPos.at) / 1000));
    }
    return (song?.time || 0) + (song?.paused ? 0 : (Date.now() - songAt) / 1000);
  },
  get dur() { return secs(txt('[data-testid="playback-duration"]')?.replace('-', '')) || song?.dur || 0; },
  get paused() { return song?.paused ?? true; },
  rect: () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight }),
  act: (act, t) => postMessage({ kotoba: 'media', act, t }, location.origin),
  pause() { this.act('pause'); }, play() { this.act('play'); }, seek(t) { location.hostname === 'open.spotify.com' ? toast('Spotify no permite saltar a una línea desde fuera de su reproductor.') : this.act('seek', t); },
};
const videoMedia = el => ({ el, get time() { return el.currentTime; }, get dur() { return Number.isFinite(el.duration) ? el.duration : 0; }, get paused() { return el.paused; }, rect: () => el.getBoundingClientRect(), pause: () => el.pause(), play: () => el.play().catch(() => {}), seek: t => { el.currentTime = t; } });

/* ---------- Qué se está viendo ---------- */
let ytSeq = 0;
const yt = (op, url) => new Promise(ok => {
  const id = ++ytSeq, f = e => { if (e.source === window && e.data?.kotoba === 'answer' && e.data.id === id) { removeEventListener('message', f); ok(e.data.ok); } };
  addEventListener('message', f); setTimeout(() => { removeEventListener('message', f); ok(null); }, 15000);
  postMessage({ kotoba: 'ask', id, op, url }, location.origin);
});
const metaTag = p => document.querySelector(`meta[property="${p}"],meta[name="${p}"]`)?.content || '';
function pageMeta() {
  const u = new URL(location.href); for (const k of [...u.searchParams.keys()]) if (/^(utm_|t$|si$|feature|fbclid|ref)/.test(k)) u.searchParams.delete(k);
  const v = { id: u.host + u.pathname + u.search, url: u.href, site: location.hostname.replace(/^(www|open|music)\./, ''), thumb: metaTag('og:image') };
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) try {
    const d = [JSON.parse(s.textContent)].flat().find(x => /Episode/.test(x['@type'])); if (!d) continue;
    const at = d['@id'] || d.url || ''; if (at && !at.includes(location.pathname.split('/').filter(Boolean).at(-1))) continue; // dato de otra página de la misma app
    return { ...v, kind: 'anime', series: d.partOfSeries?.name || '', season: +(d.partOfSeason?.seasonNumber ?? d.partOfSeason?.position) || 1, episode: +d.episodeNumber || null, title: d.name || '' };
  } catch { /* JSON inválido del sitio */ }
  const cr = /^(?:S(\d+)\s*)?E(\d+)\s*[-–]\s*(.*)$/.exec(txt('h1.title,.erc-current-media-info h1')), show = txt('.show-title-link h4,a.show-title-link');
  if (cr && show) return { ...v, kind: 'anime', series: show, season: +cr[1] || 1, episode: +cr[2], title: cr[3] };
  const nf = document.querySelector('[data-uia="video-title"]');
  if (nf?.querySelector('h4')) { const sp = [...nf.querySelectorAll('span')].map(x => x.textContent), n = /(\d+)/.exec(sp[0] || ''); return { ...v, id: u.host + u.pathname, kind: 'anime', series: nf.querySelector('h4').textContent, season: null, episode: n ? +n[1] : null, title: sp[1] || '' }; }
  const label = location.hostname.replace(/^www\./, '').split('.')[0], clean = (document.title || metaTag('og:title')).replace(new RegExp(`\\s*[-|–—·•]\\s*[^-|–—·•]*${label.replace(/[^\w]/g, '')}[^-|–—·•]*$`, 'i'), '');
  const p = parseTitle(clean);
  return { ...v, ...p, channel: p.kind === 'video' ? v.site : '' };
}
async function identify() {
  if (MUSIC) { if (!song) return null; const o = { title: song.title, artist: song.artist }; return { id: `${location.hostname}|${o.artist}|${o.title}`, url: location.href, site: location.hostname, kind: 'song', ...o, album: song.album, thumb: song.art }; }
  if (YT && TOP) {
    const i = await yt('info'); if (!i) return null;
    const p = parseTitle(i.title), b = { id: 'yt:' + i.id, url: 'https://www.youtube.com/watch?v=' + i.id, site: 'youtube.com', channel: i.channel, thumb: `https://i.ytimg.com/vi/${i.id}/mqdefault.jpg`, tracks: i.tracks };
    const music = document.querySelector('meta[itemprop="genre"]')?.content === 'Music' || /music video|\bMV\b|M\/V|lyric|歌ってみた|- Topic$/i.test(i.title + ' ' + i.channel);
    return music ? { ...b, kind: 'song', ...parseSong(i.title, i.channel) } : { ...b, ...p, title: p.kind === 'anime' ? p.title : i.title };
  }
  return TOP ? pageMeta() : await call('meta').catch(() => null) || pageMeta();
}
const vidRecord = () => { const { tracks, ...v } = vid; return { ...v, pos: media?.time || 0, dur: media?.dur || 0 }; };

async function load(v) {
  stopAl(); loadedAt = Date.now(); fullState = ''; jimakuState = ''; jimakuId = null; alState = ''; vid = v; nojaWarned = false; ja = []; es = []; heard = []; plain = null; jaOff = 0; esOf = new Map(); cur = null; curKey = ''; flash = null; src = ''; signs = []; hist = []; spPos = null; draw(); drawSigns();
  if (panel === 'lines') openPanel('menu');
  const mine = () => vid?.id === v.id;
  heard = await call('heard', { id: v.id }).catch(() => []); if (!mine()) return;
  const c = await call('getCues', { id: v.id }).catch(() => null); if (!mine()) return;
  if (c) { jimakuId = c.jimakuId || null; ja = c.ja || []; es = c.es || []; jaOff = c.off || 0; userOff = !!c.uoff; esSrc = c.esSrc || ''; plain = c.plain || null; src = c.src || 'Archivo guardado'; }
  if (!ja.length && v.tracks?.length) {
    const J = v.tracks.filter(t => /^ja/.test(t.lang)).sort((a, b) => a.auto - b.auto)[0], E = v.tracks.find(t => /^es/.test(t.lang) && !t.auto);
    const [a, b] = [J && await yt('grab', J.url), E && await yt('grab', E.url)]; if (!mine()) return;
    if (a?.length && !(v.kind === 'song' && J.auto)) { ja = a; es = b || []; src = J.auto ? 'Subtítulos automáticos de YouTube' : 'Subtítulos japoneses de YouTube'; }
  }
  if (!ja.length && !plain && v.kind === 'song') await findLyrics(false);
  if (!es.length && lastSiteEs && Date.now() - lastSiteEs.at < 30000) es = lastSiteEs.c; // llegó justo antes de detectar el capítulo
  if (!ja.length && v.kind === 'anime' && v.episode && S.jimakuKey && mine()) await findJimaku(false);
  autoAlign();
  loadedAt = Date.now();
  const { seek } = await chrome.storage.local.get('seek');
  if (mine() && seek?.id === v.id && Date.now() - seek.at < 3e5) { chrome.storage.local.remove('seek'); setTimeout(() => media?.seek(seek.t), 800); }
}
async function findLyrics(loud) {
  const v = vid;
  try {
    const r = await call('lyrics', { title: v.title, artist: v.artist, album: v.album, dur: media?.dur });
    if (vid?.id !== v.id) return;
    if (r.none) return toast(r.other ? 'La letra encontrada no está en japonés. Puedes cargar un archivo .lrc o escuchar el audio.' : 'No encontré la letra de esta canción. Pulsa «Buscar otra letra» para buscarla a mano, carga un archivo .lrc o escucha el audio.');
    if (r.synced) { ja = parseSubs(r.text); src = 'Letra sincronizada (LRCLIB)'; }
    else { plain = r.text.split('\n').map(x => x.trim()).filter(Boolean); src = 'Letra sin sincronizar (LRCLIB)'; toast('Solo hay letra sin tiempos. Ábrela en «Ver todas las líneas».'); }
    saveCues(); if (loud) openPanel('lines');
  } catch (e) { toast('No se pudo buscar la letra. ' + e.message); }
}
const saveCues = () => call('putCues', { id: vid.id, data: { ja, es, off: jaOff, uoff: userOff, esSrc, plain, src, jimakuId } }).catch(e => toast(e.message));

let siteSubs = new Set(), pendingSubs = [], lastSiteEs = null, userOff = false;
async function onSubfile(url) {
  if (!media) return void pendingSubs.push(url);
  if (siteSubs.has(url)) return; siteSubs.add(url);
  try {
    const c = parseSubs(await call('fetchText', { url })); if (c.length < 5) return;
    if (c.filter(x => hasKana(x.text)).length > c.length * 0.3) { if (!ja.length) { ja = c; src = 'Subtítulos japoneses del sitio'; curKey = ''; } }
    else { es = c; esSrc = 'sitio'; lastSiteEs = { at: Date.now(), c }; curKey = ''; }
    autoAlign(); if (vid) saveCues();
  } catch { /* archivo no disponible */ }
}
const siteEs = () => es.length > 0 && es === lastSiteEs?.c || /sitio|reproductor/.test(esSrc);
let esSrc = '';
const offLabel = () => jaOff === 0 ? 'sin desfase' : `${jaOff > 0 ? '+' : ''}${jaOff.toFixed(1).replace('.', ',')} s ${jaOff > 0 ? '(más tarde)' : '(más temprano)'}`;
function setOff(o, why) {
  jaOff = Math.round(o * 10) / 10; curKey = ''; saveCues();
  const out = $('.panel .off'); if (out) out.textContent = offLabel();
  toast(`${why}: japonés ${offLabel()}.`);
}
function syncNow() {
  if (!es.length) return toast('No tengo subtítulos en español del sitio para comparar. Usa «Elegir la frase que se oye ahora».');
  const o = alignOffset(ja, es, 300);
  if (o == null) return toast('No encontré una coincidencia clara con el español. Usa «Elegir la frase que se oye ahora».');
  userOff = true; setOff(o, 'Sincronizado automáticamente');
}
function autoAlign() {
  if (userOff || !ja.length || !es.length) return;
  const o = alignOffset(ja, es, 300); if (o == null || o === jaOff) return;
  setOff(o, 'Sincronicé con los subtítulos del sitio');
}
let fullFailed = '';
// Sitios cuyo video ya trae el español dibujado: se muestra solo el japonés, arriba.
let hardHosts = []; chrome.storage.local.get('hardsub').then(r => { hardHosts = r.hardsub || []; });
const hard = () => !!vid && hardHosts.includes(vid.site);
const posKey = () => hard() ? 'posTop' : 'pos';
function toggleHard() { const s = vid.site, on = !hardHosts.includes(s); hardHosts = on ? [...hardHosts, s] : hardHosts.filter(x => x !== s); chrome.storage.local.set({ hardsub: hardHosts }); draw(); toast(on ? 'Listo: en este sitio muestro solo el japonés, arriba. Puedes arrastrarlo.' : 'Vuelvo a mostrar japonés y español abajo.'); }
let prog = null, bgRun = false, jimakuTried = '', stall = [0, 0], sysAsr = false;
let presaved = '', nojaWarned = false, al = null, alFailed = null, fullAsked = '', fullState = '', loadedAt = 0;
function addHeard(t, end, text) {
  if (heard.some(x => Math.min(x.end, end) - Math.max(x.t, t) > 0.4 * (end - t))) return; // tramo ya transcrito
  const c = { t, end, text }; heard = [...heard.filter(x => x.end <= t || x.t >= end), c].sort((a, b) => a.t - b.t);
  if (media && Math.abs(media.time - end) < 6) flash = { ...c, ja: text, kind: 'audio', until: Date.now() + Math.max(3500, text.length * 220) };
}
const direct = () => /^https?:/.test(media?.el?.currentSrc || '') && media.dur > 0 && media.dur < 10800;
function transcribeAll() { fullAsked = vid.id; call('transcribeFile', { url: media.el.currentSrc, video: { ...vidRecord(), thumb: vid.thumb || shot(320) } }).catch(e => toast(e.message)); }
/** Escucha el reproductor sin pedir permiso de captura; no funciona con video protegido. */
function autoListen() {
  if (al || alFailed === media.el || media.paused) return;
  let tr; try { tr = media.el.captureStream().getAudioTracks()[0]; } catch { alFailed = media.el; return alFail(); }
  if (!tr) { alState = 'el video todavía no entrega sonido'; return; }
  const el = media.el, ctx = new AudioContext({ sampleRate: 16000 }), proc = ctx.createScriptProcessor(4096, 1, 1), mute = ctx.createGain();
  mute.gain.value = 0; ctx.createMediaStreamSource(new MediaStream([tr])).connect(proc); proc.connect(mute); mute.connect(ctx.destination); ctx.resume();
  let pending = 0, last = media.time, heardFor = 0, loud = 0;
  const mk = () => segmenter(async (audio, from, to) => {
    if (pending >= 2) return; pending++;
    try { const text = await call('asrChunk', { audio: Array.from(audio) }); if (text && media?.el === el) addHeard(from / 1000, to / 1000, text); } catch (e) { alState = 'error del modelo de voz: ' + e.message; toast(e.message); } finally { pending--; }
  }, 16000, () => el.currentTime * 1000);
  let seg = mk();
  proc.onaudioprocess = e => {
    if (el.paused) return; const d = e.inputBuffer.getChannelData(0);
    if (Math.abs(el.currentTime - last) > 2) seg = mk(); last = el.currentTime; // salto en el video: se empieza de nuevo
    heardFor += d.length / 16000; for (const x of d) if (Math.abs(x) > 0.002) { loud++; break; }
    if (heardFor > 12 && !loud) { stopAl(); alFailed = el; return alFail(); } // solo silencio: video protegido
    seg(d.slice());
  };
  al = { ctx, proc, el }; toast('Escuchando el audio del video. Cada frase aparece un momento después de oírse.');
}
function stopAl() { if (!al) return; al.proc.onaudioprocess = null; al.proc.disconnect(); al.ctx.close(); al = null; }
function alFail() { alState = 'no puedo oír este video directamente (protegido o de otro servidor): usa la ventana de audio del sistema o Alt+A'; toast('Este video está protegido y no puedo oírlo directamente. Pulsa Alt+A o «Escuchar el audio en japonés» en el icono: seguiré escuchando mientras la pestaña siga abierta.'); }
function onFull(m) {
  if (m.vid !== vid?.id) return;
  if (m.state === 'download') { prog = { label: 'Descargando el audio del capítulo…' }; fullState = 'Descargando el audio…'; toast('Descargando el audio del capítulo para transcribirlo entero…'); }
  else if (m.state === 'start') { prog = { label: `Transcribiendo el capítulo: 0 de ${m.total} frases`, pct: 0 }; fullState = `Transcribiendo 0 de ${m.total}`; toast(`Transcribiendo ${m.total} frases habladas en segundo plano. Puedes seguir viendo.`); }
  else if (m.state === 'progress') { prog = { label: `Transcribiendo el capítulo: ${m.done} de ${m.total} frases`, pct: m.done / m.total * 100 }; fullState = `Transcribiendo ${m.done} de ${m.total}`; if (m.line) addHeard(m.line.t, m.line.end, m.line.text); }
  else if (m.state === 'done') { prog = null; fullState = 'Capítulo completo transcrito'; toast('Capítulo completo transcrito: todas las frases y palabras ya están en tu biblioteca.'); }
  else if (m.state === 'error') { prog = null; fullState = ''; fullFailed = vid.id; alState = 'no se pudo descargar el audio; escucho mientras lo ves'; toast(m.error + ' Lo transcribo mientras lo ves.'); }
}
function startBg() {
  if (!media?.el) return toast('No encontré el video en esta página.');
  bgRun = true; media.el.currentTime = 0; media.el.playbackRate = +S.bgRate || 1; media.el.play().catch(() => {});
  toast('Transcribiendo sin mirar: puedes cambiar de pestaña. El sonido queda en silencio hasta que termine.');
}
function endBg(done) {
  bgRun = false; prog = null; if (media?.el) media.el.playbackRate = 1;
  call('asrStop').catch(() => {}); asr = '';
  if (done) { media?.pause(); toast('Listo: el capítulo completo quedó transcrito y guardado en tu biblioteca.'); }
}
async function findJimaku(loud) {
  const v = vid; jimakuTried = v.id;
  if (!S.jimakuKey) return loud && openPanel('jimaku');
  prog = { label: 'Buscando subtítulos japoneses en Jimaku…' }; jimakuState = `buscando «${v.series}», temporada ${v.season || 1}, capítulo ${v.episode}…`;
  try {
    const r = await call('jimaku', { key: S.jimakuKey.trim(), series: v.series, season: v.season, episode: v.episode });
    if (vid?.id !== v.id) return;
    if (r.id) { jimakuId = r.id; saveCues(); }
    if (r.none) { jimakuState = r.none; if (loud) toast(r.none); return; }
    const c = parseSubs(r.text); if (!c.length) return loud && toast('El archivo de Jimaku vino vacío.');
    jimakuState = 'cargado: ' + r.name; ja = c; jaOff = 0; userOff = false; plain = null; src = 'Jimaku: ' + r.name; curKey = ''; autoAlign(); saveCues(); stopAl(); toast(`Cargué ${c.length} ${c.length === 1 ? 'línea' : 'líneas'} en japonés desde Jimaku.`);
  } catch (e) { jimakuState = 'error: ' + e.message; if (loud) toast(e.message); } finally { prog = null; }
}
let jimakuState = '', alState = '', jimakuId = null;
function statusRows() {
  const listen = asr === 'on' ? ['escuchando con la ventana o Alt+A', 1] : al ? ['escuchando el video', 1] : fullState ? [fullState, 1]
    : !S.autoListen ? ['apagada en los ajustes'] : alState ? [alState] : media?.paused ? ['esperando que des play con sonido'] : ['preparando…'];
  return [
    ['Video detectado', `${clock(media?.time)} de ${clock(media?.dur)}`, 1],
    ['Japonés', src ? `${src.split(':')[0]} · ${(plain || ja).length} líneas` : heard.length ? `${heard.length} frases escuchadas` : 'todavía ninguno', !!(src || heard.length)],
    ...(vid?.kind === 'anime' ? [['Jimaku', !S.jimakuKey ? 'falta tu clave' : jimakuState || 'sin buscar todavía', /^cargado/.test(jimakuState)]] : []),
    ['Escucha del audio', ...listen],
    ...(prog ? [['Ahora', prog.label, 1]] : []),
  ];
}
function study() {
  if (ja.length || plain) { presaved = ''; preSave(); toast('Guardé todo el capítulo en tu biblioteca.'); return call('library', { hash: '#ver/' + encodeURIComponent(vid.id) }); }
  if (direct() && fullFailed !== vid.id) return transcribeAll();
  if (!al && media.el) { alFailed = null; alState = ''; autoListen(); }
  if (!al) openPanel('bg');
}
function preSave() { // guarda todas las líneas conocidas apenas se tienen, sin esperar a que se vean
  const n = plain ? plain.length : ja.length; if (!n || presaved === vid.id + n + src) return; presaved = vid.id + n + src;
  const kind = vid.kind === 'song' ? 'lyric' : 'sub';
  const L = plain ? plain.map(text => ({ ja: text, es: '', t: 0, end: 0, kind })) : ja.map(c => ({ ja: c.text.replace(/\s*\n\s*/g, ' '), es: spanish({ t: c.t + jaOff, end: c.end + jaOff }), t: c.t + jaOff, end: c.end + jaOff, kind }));
  call('saveAll', { video: { ...vidRecord(), thumb: vid.thumb || shot(320) }, lines: L }).catch(() => {});
}

/* ---------- Subtítulos del propio sitio ---------- */
function native() {
  const v = media?.el; if (!v) return { text: '', rect: null };
  let text = '', r = null;
  for (const t of v.textTracks || []) {
    if (t.kind !== 'subtitles' && t.kind !== 'captions' || !t.cues?.length) continue;
    const isJ = /^ja/.test(t.language) || hasKana(t.cues[0].text || '');
    if (isJ && !ja.length) { ja = cues(t); src = 'Subtítulos japoneses del reproductor'; }
    if ((/^es/.test(t.language) || (t.mode === 'showing' && !isJ)) && !es.length) es = cues(t);
    if (t.mode === 'showing') { if (S.on && S.mode === 'replace' && ja.length) { t.mode = 'hidden'; hidden.add(t); } else if (t.activeCues?.length) { const b = rect; r = { top: b.bottom - b.height * 0.2 }; } }
  }
  for (const e of document.querySelectorAll(NATIVE)) {
    if (e.matches('canvas,.libassjs-canvas-parent')) { r ||= { top: rect.bottom - rect.height * 0.2 }; continue; }
    const s = e.innerText?.trim(); if (!s) continue;
    text = s; const b = [...e.querySelectorAll('*')].filter(x => x.children.length === 0 && x.textContent.trim()).map(x => x.getBoundingClientRect()).filter(x => x.height); const top = Math.min(...b.map(x => x.top));
    if (Number.isFinite(top) && top > rect.top + rect.height * 0.4) r = { top }; break;
  }
  return { text, rect: r };
}
const cues = t => [...t.cues].map(c => ({ t: c.startTime, end: c.endTime, text: c.text.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').trim() })).filter(c => c.text);
const hideStyle = document.createElement('style'); hideStyle.textContent = NATIVE.split(',').map(s => s + '{opacity:0!important}').join('');
function overlayCanvases() { // lienzos que tapan el video: ahí dibujan sus subtítulos Crunchyroll y otros
  const v = media?.el?.getBoundingClientRect(); if (!v?.width) return [];
  return [...document.querySelectorAll('canvas')].filter(c => { const r = c.getBoundingClientRect(); return Math.max(0, Math.min(r.right, v.right) - Math.max(r.left, v.left)) * Math.max(0, Math.min(r.bottom, v.bottom) - Math.max(r.top, v.top)) > v.width * v.height * 0.7; });
}
function hideNative(on) {
  for (const cv of overlayCanvases()) cv.style.opacity = on ? '0' : '';
  if (on) { if (!hideStyle.isConnected) (document.head || document.documentElement).append(hideStyle); }
  else { hideStyle.remove(); for (const t of hidden) t.mode = 'showing'; hidden.clear(); }
}

/* ---------- Línea actual ---------- */
function spanish(c) { // une las líneas en español que coinciden en el tiempo
  const o = es.filter(e => Math.min(e.end, c.end) - Math.max(e.t, c.t) > 0.35 * Math.min(e.end - e.t, c.end - c.t));
  return o.map(e => e.text).join(' ').replace(/\s*\n\s*/g, ' ');
}
function current(nat) {
  const t = media.time;
  if (ja.length) { const i = cueAt(ja, t - jaOff); return i < 0 ? null : { ...ja[i], i, ja: ja[i].text, es: spanish({ t: ja[i].t + jaOff, end: ja[i].end + jaOff }), kind: vid.kind === 'song' ? 'lyric' : 'sub' }; }
  if (nat.text && isJa(nat.text) && hasKana(nat.text)) return { t, end: t + 3, ja: nat.text, kind: 'sub' };
  if (flash && flash.until > Date.now()) return flash;
  const i = cueAt(heard, t); return i < 0 ? null : { ...heard[i], ja: heard[i].text, es: spanish(heard[i]), kind: 'audio' };
}
let fetching = false;
async function prefetch(i) { // traduce por adelantado para que el español salga a tiempo
  if (fetching || !ja.length || !S.showEs) return;
  const need = ja.slice(i, i + 14).filter(c => !esOf.has(c.text) && !spanish({ t: c.t + jaOff, end: c.end + jaOff })); if (!need.length || (i && need.length < 5 && esOf.has(ja[i].text))) return;
  fetching = true; const id = vid.id;
  try { const r = await call('translate', { texts: need.map(c => c.text) }); if (vid?.id === id) { need.forEach((c, k) => esOf.set(c.text, r[k])); if (cur && !cur.es && esOf.has(cur.ja)) { cur.es = esOf.get(cur.ja); drawEs(); remember(cur); } } }
  catch (e) { warnTr(e); await new Promise(r => setTimeout(r, 8000)); } finally { fetching = false; }
}
let warned = 0; const warnTr = e => { if (Date.now() - warned > 6e4) { warned = Date.now(); toast('No se pudo traducir. ' + e.message); } };
const remember = c => call('save', { video: { ...vidRecord(), thumb: vid.thumb || shot(320) }, line: { ja: c.ja.replace(/\s*\n\s*/g, ' '), es: c.es || '', t: c.t + (c.i != null ? jaOff : 0), end: c.end + (c.i != null ? jaOff : 0), kind: c.kind } }).catch(e => toast(e.message));

async function show(c) {
  cur = c; if (!c) return draw();
  c.es ||= esOf.get(c.ja) || ''; draw();
  if (c.i != null) prefetch(c.i);
  const a = await call('analyze', { text: c.ja }).catch(e => { toast(e.message); return null; });
  if (cur === c && a) { c.words = a.words; draw(); }
  if (!c.es && S.showEs && c.i == null) try { [c.es] = await call('translate', { texts: [c.ja] }); esOf.set(c.ja, c.es); if (cur === c) drawEs(); } catch (e) { warnTr(e); }
  remember(c);
}

/* ---------- Dibujo ---------- */
function build() {
  host = document.createElement('kotoba-overlay'); host.popover = 'manual';
  host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;border:0!important;padding:0!important;background:none!important;pointer-events:none!important;overflow:visible!important;z-index:2147483647!important;display:block!important';
  root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>${shared}${css}</style><div class="root kt"><div class="signs"></div><div class="subs"></div><div class="tips" role="status"></div><button class="fab" aria-label="Abrir Kotoba" aria-expanded="false">あ</button><div class="pn"></div><div class="prog" role="progressbar" aria-label="Progreso" hidden><span></span><i></i></div><div class="ts" role="status"></div><input type="file" hidden accept=".srt,.vtt,.ass,.ssa,.lrc"><input type="file" class="img" hidden accept="image/*"></div>`;
  $ = q => root.querySelector(q);
  document.documentElement.append(host); lift();
  document.addEventListener('fullscreenchange', () => { lift(); checkFsClicks(); });
  for (const t of ['keydown', 'keyup', 'keypress']) host.addEventListener(t, e => { e.stopPropagation(); if (e.key === 'Escape' && t === 'keydown') closePanel(); });
  $('.fab').onclick = () => panel ? closePanel() : openPanel('menu');
  addEventListener('mousemove', e => { const r = rect; if (r && (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)) { $('.root').classList.add('awake'); clearTimeout(noteT); noteT = setTimeout(() => $('.root').classList.remove('awake'), 2600); } }, true);
  const subs = $('.subs');
  subs.addEventListener('pointerdown', e => {
    if (!e.target.closest('.box') || e.button) return;
    const y = e.clientY, k = posKey(), p = S[k]; let moved = false; e.preventDefault();
    const mv = ev => { if (Math.abs(ev.clientY - y) > 4) moved = true; if (moved) { S[k] = Math.max(0, Math.min(88, p - (ev.clientY - y) / rect.height * 100)); place(lastNat); } };
    const up = ev => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); if (moved) setSettings({ [k]: Math.round(S[k]) }); else { const w = root.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.w'); openPanel('line', { line: cur, k: w?.dataset.k }); } };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true);
  });
  subs.addEventListener('mouseover', e => { const w = e.target.closest('.w'); if (w) tip(w); });
  subs.addEventListener('mouseleave', () => { $('.tips').innerHTML = ''; if (resume && !panel) { resume = false; media.play(); } });
  $('input.img').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) readImage(f); };
  $('input[type=file]').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) loadFile(f); };
}
/** Contenedor del reproductor: el antepasado más grande del video que no lo excede mucho (ahí van sus controles). */
function playerBox() {
  const v = media.el.getBoundingClientRect(); let best = media.el.parentElement, el = best;
  while (el && el !== document.body && el !== document.documentElement) { const r = el.getBoundingClientRect(); if (r.width > v.width * 1.3 || r.height > v.height * 1.5) break; best = el; el = el.parentElement; }
  return best;
}
// Pantalla completa del reproductor entero, donde la capa de Kotoba sí puede recibir clics.
function kotobaFullscreen() { if (document.fullscreenElement) return document.exitFullscreen(); playerBox()?.requestFullscreen().catch(e => toast('No se pudo poner en pantalla completa: ' + e.message)); }
let fsWarned = 0;
function checkFsClicks() { // si la pantalla completa del sitio deja la capa sin clics, se avisa
  const fs = document.fullscreenElement; if (!fs || !media?.el) return;
  setTimeout(() => {
    const f = $('.fab').getBoundingClientRect(), hit = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2);
    if ((hit !== host || fs instanceof HTMLMediaElement) && Date.now() - fsWarned > 6e4) { fsWarned = Date.now(); toast('Esta pantalla completa del sitio no me deja recibir clics. Sal con Esc y usa «Pantalla completa con Kotoba» en el panel あ.'); }
  }, 400);
}
const lift = () => {
  // Fuera del elemento a pantalla completa todo queda inactivo: la capa se mueve dentro para seguir recibiendo clics.
  const fs = document.fullscreenElement, parent = fs && !(fs instanceof HTMLMediaElement) && !(fs instanceof HTMLIFrameElement) ? fs : document.documentElement;
  if (host.parentNode !== parent) parent.append(host);
  try { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); } catch { /* navegador sin popover: queda por z-index */ } };
async function tip(w) {
  if (S.hoverPause && !media.paused) { resume = true; media.pause(); }
  const x = cur?.words?.find(a => a.k === w.dataset.k); if (!x) return;
  const b = w.getBoundingClientRect(); const put = m => { $('.tips').innerHTML = `<div class="tip" style="left:${Math.max(150, Math.min(innerWidth - 150, b.left + b.width / 2))}px;top:${b.top - 6}px"><b>${esc(x.romaji)} · ${esc(x.pos)}</b>${esc(m)}</div>`; };
  put(x.es || '…'); if (!x.es) { const e = await call('word', { k: x.k }).catch(() => x); x.es = e.es; if (w.matches(':hover')) put(meaning(x.es ? x : e).split('; ').slice(0, 3).join('; ')); }
}
function theme() { $('.root')?.classList.toggle('dark', isDark(S)); }
function draw() {
  theme();
  const box = $('.subs');
  if (!cur || !S.on) { box.innerHTML = ''; return; }
  const ws = cur.words;
  box.className = 'subs' + (S.colors ? ' colors' : '');
  box.innerHTML = h`<div class="box"><p class="ja ${ws && S.furigana ? '' : 'plain'}" lang="ja">${ws ? ws.map(w => w.punct ? w.s : h`<span class="w l${w.lv}" data-k="${w.k}">${S.furigana ? ruby(w.furi) : w.s}</span>`) : cur.ja}</p>${S.romaji && ws ? h`<p class="ro">${ws.filter(w => !w.punct).map(w => w.romaji).join(' ')}</p>` : ''}<p class="es"></p></div>`;
  drawEs(); place(lastNat);
}
function drawEs() { const p = $('.es'); if (p) { const on = S.showEs && !hard() && !(S.mode === 'above' && lastNat?.rect); p.textContent = on ? cur.es || '' : ''; p.hidden = !on || !cur.es; } }
let lastNat = null;
function place(nat) {
  if (!rect) { const p = $('.panel'); if (p) p.style.cssText = `top:14px;right:14px;max-height:${innerHeight - 28}px`; return; }
  const b = $('.subs'), k = Math.max(13, Math.min(rect.height * 0.055, rect.width * 0.042)), song = media?.music;
  let bottom = innerHeight - rect.bottom + rect.height * S[posKey()] / 100 + (song ? 90 : 0);
  if (S.mode === 'above' && nat?.rect) bottom = innerHeight - nat.rect.top + 6 + (S.pos - DEFAULTS.pos) / 100 * rect.height;
  b.style.cssText = `left:${rect.left}px;width:${rect.width}px;bottom:${Math.max(0, Math.min(innerHeight - 40, bottom))}px;--fs:${k * S.size / 100}px;--fs2:${k * 0.72 * S.sizeEs / 100}px;--bg:${S.bg / 100}`;
  const f = $('.fab'), top = Math.max(0, rect.top) + 14, right = Math.max(0, innerWidth - rect.right) + 14;
  f.style.top = top + 'px'; f.style.right = right + 'px';
  const p = $('.panel'); if (p) p.style.cssText = `top:${top + 50}px;right:${right}px;max-height:${Math.max(240, Math.min(innerHeight, rect.bottom) - top - 64)}px`;
}
function drawProg() {
  const p = $('.prog'); if (!p) return;
  if (bgRun && media) prog = { label: `Transcribiendo sin mirar: ${clock(media.time)} de ${clock(media.dur)}`, pct: media.time / (media.dur || 1) * 100 };
  p.hidden = !prog; if (!prog) return;
  const r = rect || VIEW(); p.style.cssText = `left:${Math.max(0, r.left)}px;top:${Math.max(0, r.top)}px;width:${Math.min(innerWidth, r.width)}px`;
  p.querySelector('span').textContent = prog.label; p.querySelector('i').style.width = (prog.pct ?? 100) + '%'; p.classList.toggle('busy', prog.pct == null);
  p.setAttribute('aria-valuenow', Math.round(prog.pct ?? 0));
}
let toastT; function toast(m) { if (!root) return; const y = rect ? Math.max(0, rect.top) + 18 : 18; $('.ts').innerHTML = `<div class="toast" style="top:${y}px">${esc(m)}</div>`; clearTimeout(toastT); toastT = setTimeout(() => { $('.ts').innerHTML = ''; }, 7000); }

/* ---------- Panel ---------- */
function closePanel() { CSS.highlights?.delete('kotoba'); panel = null; $('.pn').innerHTML = ''; $('.fab').setAttribute('aria-expanded', 'false'); $('.fab').focus({ preventScroll: true }); if (resume) { resume = false; media?.play(); } }
async function openPanel(kind, arg) {
  panel = kind; $('.fab').setAttribute('aria-expanded', 'true'); $('.tips').innerHTML = '';
  if (kind === 'line' && media && !media.paused) { resume = true; media.pause(); }
  const frame = (title, body, tools = '') => { $('.pn').innerHTML = h`<section class="panel" aria-label="${title}"><header><strong>${title}</strong>${tools}${kind === 'help' ? '' : h`<button class="ico" data-a="help" aria-label="Ayuda y atajos de teclado" title="Ayuda y atajos">?</button>`}<button class="ico" data-a="close" aria-label="Cerrar">✕</button></header>${body}</section>`; place(lastNat); const p = $('.panel'); p.onclick = e => { const b = e.target.closest('[data-a],[data-word],[data-t],[data-fav],[data-say],[data-shot]'); if (b) act(b, arg); }; return p; };
  if (kind === 'help') return void frame('Ayuda y atajos', h`${shortcutsHelp()}<div class="acts"><button class="btn" data-a="lib">Guía completa en la biblioteca</button></div>`);
  if (kind === 'menu') {
    const song = vid?.kind === 'song', anime = vid?.kind === 'anime', site = SITE_HOST.replace(/^www\./, '');
    const p = frame(vid ? videoLabel(vid) : 'Kotoba', h`<table class="st8">${statusRows().map(([k, v, ok]) => h`<tr><th scope="row">${k}</th><td class="${ok ? 'ok' : ''}">${v}</td></tr>`)}</table>
      <h4>Subtítulos</h4>
      <div class="acts"><button class="btn main" data-a="on">${S.on ? 'Ocultar subtítulos' : 'Mostrar subtítulos'}</button><button class="btn" data-a="lines">Ver todas las líneas</button>${song ? '' : h`<button class="btn" data-a="hard">${hard() ? 'Mostrar también el español' : 'El video ya trae español'}</button>`}</div>
      <div class="acts">${anime ? h`<button class="btn" data-a="jimaku">${S.jimakuKey ? 'Buscar en Jimaku' : 'Agregar clave de Jimaku'}</button>` : ''}${song ? h`<button class="btn" data-a="lyrics">Buscar letra</button><button class="btn" data-a="lyrsearch">Buscar otra letra</button>` : ''}<button class="btn" data-a="file">Cargar ${song ? 'letra .lrc' : 'archivo de subtítulos'}</button></div>
      ${ja.length ? h`<details class="sec" ${raw(userOff || !siteEs() ? 'open' : '')}><summary>Sincronía: <output class="off">${offLabel()}</output></summary>
        <p style="margin:8px 0;color:var(--soft)">Español: ${siteEs() ? `subtítulos de ${location.hostname.replace(/^(www|static)\./, '')} (${es.length} líneas)` : 'traducción automática'}</p>
        <div class="acts"><button class="btn main" data-a="autosync">Sincronizar automáticamente</button><button class="btn" data-a="pick">Elegir la frase que se oye ahora</button></div>
        <p style="margin:0 0 6px;color:var(--soft)">Si el japonés aparece antes de que hablen, pulsa «Más tarde».</p>
        <div class="acts">${[-5, -1, -0.5].map(d => h`<button class="btn" data-a="off" data-d="${d}">−${String(-d).replace('.', ',')} s</button>`)}<button class="btn" data-a="off" data-d="0">0</button>${[0.5, 1, 5].map(d => h`<button class="btn" data-a="off" data-d="${d}">+${String(d).replace('.', ',')} s</button>`)}</div></details>` : ''}
      ${media?.music ? '' : h`<h4>Leer la pantalla</h4><div class="acts"><button class="btn" data-a="signs">Leer carteles</button><button class="btn" data-a="region">Leer una zona</button></div>`}
      <h4>Estudiar</h4><div class="acts"><button class="btn" data-a="study">${song ? 'Guardar la canción completa' : 'Estudiar el capítulo completo'}</button><button class="btn" data-a="lib">Abrir en la biblioteca</button></div>
      <h4>Pantalla y sitio</h4><div class="acts">${media?.el ? h`<button class="btn" data-a="fs">${document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa con Kotoba'}</button>` : ''}<button class="btn" data-a="siteoff">Desactivar en ${site}</button></div>
      <details class="sec"><summary>Ajustes</summary><div class="st"></div></details>`);
    settingsPanel(p.querySelector('.st'));
  } else if (kind === 'lines') {
    const listOf = L => h`<ul class="all">${L.map((c, i) => h`<li data-i="${i}"><button data-t="${i}"><small>${c.t != null ? clock(c.t + jaOff) : i + 1}</small><span lang="ja">${c.text}<small lang="es">${esOf.get(c.text) || c.es || ''}</small></span></button></li>`)}</ul>`;
    const L = plain ? plain.map(text => ({ text })) : ja.length ? ja : heard;
    const pick = arg?.pick;
    const p = frame(pick ? 'Toca la frase que se oye ahora' : 'Todas las líneas', pick ? h`<p style="margin:0 0 8px">El video está en pausa en ${clock(media?.time)}. Toca la frase japonesa que se dice en este momento y el resto queda alineado.</p>${listOf(L)}` : L.length ? h`<ul class="all">${L.map((c, i) => h`<li data-i="${i}"><button data-t="${i}"><small>${c.t != null ? clock(c.t + jaOff) : i + 1}</small><span lang="ja">${c.text}<small lang="es">${esOf.get(c.text) || c.es || ''}</small></span></button></li>`)}</ul>` : h`<p>Todavía no hay líneas guardadas para este contenido.</p>`);
    if (pick) { const near = L.reduce((k, c, i) => Math.abs(c.t + jaOff - media.time) < Math.abs(L[k].t + jaOff - media.time) ? i : k, 0); p.querySelectorAll('li')[near]?.scrollIntoView({ block: 'center' }); }
    if (!L.length) return; arg = { L, pick };
    for (let i = 0; i < L.length && panel === 'lines'; i += 20) { const n = L.slice(i, i + 20).filter(c => !esOf.has(c.text)); if (!n.length) continue; try { const r = await call('translate', { texts: n.map(c => c.text) }); n.forEach((c, k) => esOf.set(c.text, r[k])); if (panel !== 'lines') return; p.querySelectorAll('li').forEach(li => { const c = L[li.dataset.i]; if (c) li.querySelector('span small').textContent = esOf.get(c.text) || ''; }); } catch (e) { warnTr(e); break; } }
  } else if (kind === 'bg') {
    frame('Estudiar este capítulo completo', h`<p>Este sitio protege su video, así que no puedo descargar el audio. Tienes dos caminos:</p>
      <h4>1. Subtítulos japoneses de Jimaku</h4><p>Lo más rápido para anime: trae todo el capítulo de una vez.</p><div class="acts"><button class="btn main" data-a="jimaku">Buscar en Jimaku</button></div>
      <h4>2. Escuchar el audio del sistema</h4><p>Si el sitio frena el video al capturarlo (Crunchyroll lo hace), usa esta opción mientras ves el capítulo.</p><div class="acts"><button class="btn" data-a="sysopen">Abrir la ventana para escuchar</button></div>
      <h4>3. Transcribir sin mirar</h4><p>Abre el icono de Kotoba en la barra de ${BROWSER} y pulsa «Transcribir el capítulo completo». El video vuelve al inicio y avanza en silencio mientras lo transcribo; puedes cambiar de pestaña. Una barra muestra el avance. ${BROWSER} exige pulsar el icono por seguridad: no se puede iniciar desde aquí.</p>`);
  } else if (kind === 'jimaku') {
    frame('Subtítulos de Jimaku', h`<p>Jimaku es un sitio gratuito con subtítulos japoneses de anime hechos por la comunidad. Necesitas una clave:</p><ol><li>Crea una cuenta en jimaku.cc.</li><li>En tu perfil, genera una clave de API y cópiala.</li><li>Pégala en «Clave de Jimaku», aquí abajo, y vuelve a pulsar «Subtítulos de Jimaku».</li></ol><div class="st"></div>`);
    settingsPanel($('.panel .st'), 'Jimaku');
  } else if (kind === 'hw') {
    frame('El video sale en negro', h`<p>Este sitio protege el video y ${BROWSER} lo dibuja con la tarjeta gráfica, así que la captura sale negra y no puedo leer los carteles.</p>
      <p><strong>Para solucionarlo:</strong></p><ol><li>Pulsa el botón de abajo para abrir los ajustes del sistema de ${BROWSER}.</li><li>Desactiva «Usar aceleración por hardware cuando esté disponible».</li><li>Pulsa «Reiniciar» y vuelve a este video.</li></ol>
      <p style="color:var(--soft)">Puede que el video se vea algo menos fluido o use más batería. Puedes volver a activarla cuando quieras.</p>
      <div class="acts"><button class="btn main" data-a="hwopen">Abrir ajustes de ${BROWSER}</button><button class="btn" data-a="paste">Ya la desactivé y sigue negro</button></div>`);
  } else if (kind === 'sys') {
    frame('Este sitio frena el video al capturarlo', h`<p>El sitio detecta cuando una extensión graba la pestaña y detiene la reproducción. Si sigue quieto, recarga la página.</p>
      <p><strong>Lo que sí funciona:</strong> escuchar el audio de tu computador desde una ventanita de Kotoba, sin tocar la pestaña del video. Las frases aparecen igual en el reproductor y se guardan en el capítulo.</p>
      <div class="acts"><button class="btn main" data-a="sysopen">Abrir la ventana para escuchar</button>${vid?.kind === 'anime' ? h`<button class="btn" data-a="jimaku">Mejor buscar en Jimaku</button>` : ''}</div>
      <p style="color:var(--soft)">Esto va al ritmo del video: el capítulo queda completo cuando terminas de verlo una vez.</p>`);
  } else if (kind === 'paste') {
    if (media && !media.paused) media.pause();
    const p = frame('Leer una captura de pantalla', h`<p>Este sitio bloquea la imagen del video para cualquier extensión, aunque la aceleración esté desactivada. La captura de pantalla de tu sistema sí la ve:</p>
      <ol><li>Deja el video en pausa en la escena.</li><li>Pulsa <b>Win + Shift + S</b> (Windows) o <b>Cmd + Ctrl + Shift + 4</b> (Mac) y marca la zona con el texto.</li><li>Vuelve aquí y pulsa <b>Ctrl + V</b> (o Cmd + V).</li></ol>
      <div class="drop" tabindex="0" role="button" aria-label="Pega aquí la captura">Pega aquí la captura (Ctrl + V) o arrastra una imagen</div>
      <div class="acts"><button class="btn" data-a="pickimg">Elegir una imagen</button></div><div class="shot"></div>`);
    const d = p.querySelector('.drop'); d.focus();
    p.onpaste = e => { const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); readImage(f); } else toast('El portapapeles no tiene una imagen. Haz primero la captura.'); };
    d.ondragover = e => e.preventDefault(); d.ondrop = e => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer.files[0]; if (f?.type.startsWith('image/')) readImage(f); };
  } else if (kind === 'hw') {
  } else if (kind === 'line') {
    const { line, k } = arg; if (!line) return closePanel();
    const tools = h`<button class="ico" data-a="say" aria-label="Escuchar">🔊</button>${k ? '' : h`<button class="ico" data-a="fix" aria-label="Corregir el texto">✎</button>`}<button class="ico" data-a="fav" aria-label="Guardar en favoritos">☆</button>`;
    frame(k ? 'Palabra' : 'Frase', 'Analizando…', tools);
    try {
      const body = k ? h`${wordCard(arg.e = await call('word', { k }))}<p><button class="btn" data-a="whole">Ver la frase completa</button></p>` : breakdown(await call('analyze', { text: line.ja, full: true }));
      if (panel !== 'line') return; const p = frame(k ? 'Palabra' : 'Frase', body, tools);
      if (arg.e?.saved?.fav) setStar(p.querySelector('[data-a=fav]'), true);
    } catch (e) { frame('Kotoba', h`<p class="warn">${e.message}</p>`); }
  }
}
async function act(b, arg) {
  const a = b.dataset.a;
  if (b.dataset.fav) return toggleFav(b).catch(e => toast(e.message));
  if (b.dataset.say) return speak(b.dataset.say);
  if (b.dataset.word) return openPanel('line', { line: arg.line, k: b.dataset.word });
  if (b.dataset.t != null && !a && arg?.pick) { const c = ja[b.dataset.t]; userOff = true; setOff(media.time - c.t, 'Sincronizado con la frase elegida'); closePanel(); media.play(); return; }
  if (b.dataset.t != null && !a) { const c = (plain ? plain.map(text => ({ text })) : ja.length ? ja : heard)[b.dataset.t]; if (c.t != null) media.seek(c.t + (ja.length ? jaOff : 0) + 0.02); return openPanel('line', { line: { ...c, ja: c.text, t: c.t ?? 0, end: c.end ?? 0, kind: vid.kind === 'song' ? 'lyric' : 'sub', es: esOf.get(c.text) } }); }
  if (a === 'close') closePanel(); else if (a === 'on') { S = await setSettings({ on: !S.on }); closePanel(); }
  else if (a === 'signs') { closePanel(); readSigns(); } else if (a === 'file') $('input[type=file]').click();
  else if (a === 'lines') openPanel('lines'); else if (a === 'lib') call('library', { hash: panel === 'help' ? '#ayuda' : vid ? '#ver/' + encodeURIComponent(vid.id) : '' });
  else if (a === 'help') openPanel('help');
  else if (a === 'siteoff') { offHosts = [...new Set([...offHosts, SITE_HOST])]; chrome.storage.local.set({ off: offHosts }); sleep(); }
  else if (a === 'fs') { closePanel(); kotobaFullscreen(); }
  else if (a === 'hard') { toggleHard(); openPanel('menu'); }
  else if (a === 'paste') openPanel('paste');
  else if (a === 'sysopen') { closePanel(); call('sysListen').catch(e => toast(e.message)); }
  else if (a === 'pickimg') $('input.img').click();
  else if (b.dataset.shot != null) openPanel('line', { line: shotLines[b.dataset.shot] });
  else if (a === 'hwopen') { call('openSettings').catch(e => toast(e.message)); closePanel(); }
  else if (a === 'lyrics') findLyrics(true); else if (a === 'lyrsearch') call('library', { hash: '#letras/' + encodeURIComponent(`${vid.artist || ''} ${vid.title || ''}`.trim()) }); else if (a === 'whole') openPanel('line', { line: arg.line });
  else if (a === 'off') { const d = +b.dataset.d; userOff = !!d; setOff(d ? jaOff + d : 0, d ? 'Ajustado' : 'Restablecido'); }
  else if (a === 'autosync') syncNow();
  else if (a === 'pick') { if (media && !media.paused) media.pause(); openPanel('lines', { pick: true }); }
  else if (a === 'fix') {
    const p = $('.panel'); p.querySelector('.bd, .warn')?.remove();
    p.insertAdjacentHTML('beforeend', h`<form class="fix"><label>Texto correcto<textarea lang="ja" rows="3">${arg.line.ja}</textarea></label><div class="acts"><button class="btn main">Guardar corrección</button></div></form>`.s);
    const f = p.querySelector('.fix'); f.querySelector('textarea').focus();
    f.onsubmit = async e => {
      e.preventDefault(); const nt = f.querySelector('textarea').value.replace(/\s+/g, ' ').trim(), old = arg.line.ja; if (!nt || nt === old) return openPanel('line', { line: arg.line });
      const line = { ...arg.line, ja: nt, es: '' };
      try { [line.es] = await call('translate', { texts: [nt] }); } catch { /* queda sin traducción */ }
      if (line.i != null && ja[line.i]) { ja[line.i] = { ...ja[line.i], text: nt }; esOf.set(nt, line.es); saveCues(); curKey = ''; }
      for (const s of signs) if (s.text === old) { s.text = nt; s.es = line.es; } drawSigns();
      for (const x of heard) if (x.text === old) x.text = nt;
      if (!media || !vid) vid = vid || webVid();
      await call('fixLine', { video: vidRecord(), old: old.replace(/\s*\n\s*/g, ' '), line: lineRec(line) }).catch(x => toast(x.message));
      openPanel('line', { line });
    };
  }
  else if (b.dataset.say) speak(b.dataset.say);
  else if (a === 'jimaku') { closePanel(); findJimaku(true); }
  else if (a === 'study') { closePanel(); study(); }
  else if (a === 'region') { closePanel(); pickRegion(); }
  else if (a === 'say') speak(arg.k ? arg.e?.w || arg.k : arg.line.ja);
  else if (a === 'fav') { try { if (!vid) vid = webVid(); setStar(b, await (arg.k ? call('favWord', { k: arg.k }) : call('favLine', { video: vidRecord(), line: lineRec(arg.line) }))); } catch (e) { toast(e.message); } }
}
async function loadFile(f) {
  const c = parseSubs(decodeSubs(await f.arrayBuffer()));
  if (!c.length) return toast('No pude leer líneas en ese archivo. Usa .srt, .vtt, .ass o .lrc.');
  if (c.filter(x => hasKana(x.text)).length > c.length * 0.3) { ja = c; jaOff = 0; plain = null; src = f.name; toast(`${c.length} líneas en japonés cargadas.`); } else { es = c; toast(`${c.length} líneas en español cargadas.`); }
  curKey = ''; saveCues(); closePanel();
}

/* ---------- Carteles ---------- */
function shot(max) { // fotograma directo del video; falla si el sitio lo protege
  const v = media?.el; if (!v?.videoWidth) return '';
  const k = Math.min(1, max / v.videoWidth), c = document.createElement('canvas'); c.width = v.videoWidth * k; c.height = v.videoHeight * k;
  try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', max > 400 ? 0.92 : 0.7); } catch { return ''; }
}
// Desplazamiento de este marco dentro de la pestaña, pedido de padre en padre.
const frameOffset = () => TOP ? Promise.resolve({ x: 0, y: 0, W: innerWidth, H: innerHeight }) : new Promise(ok => { const f = e => { if (e.data?.kotoba === 'offset' && e.source === parent) { removeEventListener('message', f); ok(e.data); } }; addEventListener('message', f); setTimeout(() => { removeEventListener('message', f); ok(null); }, 1000); parent.postMessage({ kotoba: 'where' }, '*'); });
addEventListener('message', async e => {
  if (e.data?.kotoba !== 'where') return;
  const f = [...document.querySelectorAll('iframe')].find(x => x.contentWindow === e.source); if (!f) return;
  const r = f.getBoundingClientRect(), o = await frameOffset(); if (o) e.source.postMessage({ kotoba: 'offset', x: o.x + r.left, y: o.y + r.top, W: o.W, H: o.H }, '*');
});
let reading = false, lastSig = null, liveT = 0, liveGap = 1500;
// Sitios cuya imagen sale negra: no se reintenta en vivo y se ofrece pegar una captura del sistema.
let blackHosts = []; chrome.storage.local.get('black').then(r => { blackHosts = r.black || []; });
const isBlack = () => blackHosts.includes(location.hostname);
const markBlack = on => { blackHosts = on ? [...new Set([...blackHosts, location.hostname])] : blackHosts.filter(x => x !== location.hostname); chrome.storage.local.set({ black: blackHosts }); };
const VIEW = () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight });
// Huella de 16×9 del fotograma: si casi no cambió, no se vuelve a leer.
function sig(el) { try { const c = document.createElement('canvas'); c.width = 16; c.height = 9; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(el, 0, 0, 16, 9); return x.getImageData(0, 0, 16, 9).data; } catch { return null; } }
const changed = (a, b) => { if (!a || !b) return true; let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]); return d / (a.length / 2) > 4; };
async function readSigns(opt = {}) {
  const live = !!opt.live || !!opt.auto; // automático: nunca abre paneles
  if (reading) return; if (!root) build();
  const el = opt.region ? null : media?.el, r = opt.region || rect || VIEW();
  reading = true; if (!live) { signs = []; drawSigns(); }
  const t0 = performance.now();
  // El video se ajusta dentro de su marco: se descuentan las franjas negras.
  let area = r; if (el?.videoWidth) { const k = Math.min(r.width / el.videoWidth, r.height / el.videoHeight), w = el.videoWidth * k, hh = el.videoHeight * k; area = { left: r.left + (r.width - w) / 2, top: r.top + (r.height - hh) / 2, width: w, height: hh }; }
  try {
    if (live && el) { const f = sig(el); if (f && !changed(f, lastSig)) { signs.forEach(s => { s.at = media.time; }); return; } lastSig = f; }
    const url = el && shot(live ? 1280 : 1600); let m = { url, max: live ? 960 : 1280 };
    if (!url) {
      const o = await frameOffset(); if (!o) throw new Error('No pude ubicar el reproductor dentro de la página. Prueba en pantalla completa.');
      const L = Math.max(0, area.left), T = Math.max(0, area.top), R = Math.min(innerWidth, area.left + area.width), B = Math.min(innerHeight, area.top + area.height); area = { left: L, top: T, width: R - L, height: B - T };
      if (!live) { host.style.setProperty('visibility', 'hidden', 'important'); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); await new Promise(ok => setTimeout(ok, 60)); }
      m = { ...m, url: '', crop: { x: (o.x + L) / o.W, y: (o.y + T) / o.H, w: (R - L) / o.W, h: (B - T) / o.H } };
    }
    const p = call('ocr', m); if (!url) setTimeout(() => host.style.setProperty('visibility', 'visible', 'important'), 350); if (!live) toast('Leyendo…');
    const x = await p; host.style.setProperty('visibility', 'visible', 'important');
    if (x.black) { $('.ts').innerHTML = ''; const first = !isBlack(); markBlack(true); if (!live) openPanel(first ? 'hw' : 'paste'); else if (first) toast('Este sitio entrega el video en negro, así que no leo carteles solo. Si quieres leer uno, usa «Leer carteles» en el panel あ.'); return; }
    if (isBlack() && !live) markBlack(false); // la captura volvió a funcionar
    let items = x.items;
    if (live && !url) { // sin ocultar la capa: se descarta lo que es nuestro propio texto
      const ours = [...root.querySelectorAll('.box,.lab,.selb')].map(e => e.getBoundingClientRect());
      items = items.filter(s => { const bx = area.left + s.x * area.width, by = area.top + s.y * area.height, bw = s.w * area.width, bh = s.h * area.height;
        return !ours.some(o => Math.max(0, Math.min(bx + bw, o.right) - Math.max(bx, o.left)) * Math.max(0, Math.min(by + bh, o.bottom) - Math.max(by, o.top)) > bw * bh * 0.5); });
    }
    if (!items.length) { signs = []; drawSigns(); return live ? null : toast('No encontré texto en japonés aquí.'); }
    $('.ts').innerHTML = ''; signs = items.map(s => ({ ...s, area, at: media?.time })); drawSigns(); if (x.error) warnTr(new Error(x.error));
    if (opt.region) openPanel('line', { line: { ja: items.map(s => s.text).join(' '), es: '', t: media?.time || 0, end: (media?.time || 0) + 3, kind: 'sign', tag: 'Zona elegida' } });
    if (!vid || !media) vid = vid && media ? vid : await identify() || webVid();
    const rec = { ...vidRecord(), thumb: vid.thumb || (live ? '' : shot(320)) };
    for (const s of signs) if (isJa(s.text)) await call('save', { video: rec, line: { ja: s.text, es: s.es || '', t: media?.time || 0, end: (media?.time || 0) + 3, kind: 'sign', tag: s.kind } });
  } catch (e) { if (!live) toast(e.message); } finally { reading = false; host.style.setProperty('visibility', 'visible', 'important'); if (live) liveGap = Math.max(1200, (performance.now() - t0) * 2.5); }
}
let picking = false;
function pickRegion() {
  if (!root) build(); if (picking) return; picking = true;
  const o = document.createElement('div'); o.className = 'pick'; o.tabIndex = -1; o.innerHTML = '<p>Arrastra para marcar la zona que quieres leer. Esc para cancelar.</p><i></i>';
  $('.root').append(o); o.focus();
  const box = o.querySelector('i'), end = () => { o.remove(); picking = false; }; let s0 = null;
  o.onkeydown = e => { if (e.key === 'Escape') end(); };
  o.onpointerdown = e => { s0 = [e.clientX, e.clientY]; o.setPointerCapture(e.pointerId); };
  o.onpointermove = e => { if (!s0) return; box.style.cssText = `display:block;left:${Math.min(s0[0], e.clientX)}px;top:${Math.min(s0[1], e.clientY)}px;width:${Math.abs(e.clientX - s0[0])}px;height:${Math.abs(e.clientY - s0[1])}px`; };
  o.onpointerup = () => { const b = box.getBoundingClientRect(); end(); if (s0 && b.width > 8 && b.height > 8) readSigns({ region: { left: b.left, top: b.top, width: b.width, height: b.height, right: b.right, bottom: b.bottom } }); };
}
addEventListener('scroll', () => { if (!media && signs.length) { signs = []; drawSigns(); } }, { passive: true });
function drawSigns() {
  const box = $('.signs'); box.innerHTML = '';
  const at = s => { const a = s.area; return { x: a.left + s.x * a.width, y: a.top + s.y * a.height, w: s.w * a.width, h: s.h * a.height }; };
  const boxes = signs.map(at), taken = [...boxes], hits = r => taken.filter(p => r.x < p.x + p.w && p.x < r.x + r.w && r.y < p.y + p.h && p.y < r.y + r.h).length + (r.x < 2 || r.y < 2 || r.x + r.w > innerWidth - 2 || r.y + r.h > innerHeight - 2 ? 3 : 0);
  signs.forEach((s, i) => {
    const B = boxes[i], open = () => openPanel('line', { line: { ja: s.text, es: s.es, t: s.at || 0, end: (s.at || 0) + 3, kind: 'sign', tag: s.kind } });
    const b = document.createElement('button'); b.className = 'sign'; b.style.cssText = `left:${B.x}px;top:${B.y}px;width:${B.w}px;height:${B.h}px`; b.setAttribute('aria-label', `${s.kind}: ${s.text}`); b.onclick = open;
    const l = document.createElement('button'); l.className = 'lab'; l.innerHTML = h`<small>${s.kind}</small>${s.es || s.text}`; l.onclick = open; box.append(b, l);
    const w = l.offsetWidth, hh = l.offsetHeight, mid = B.y + (B.h - hh) / 2;
    // La etiqueta va donde tape menos: abajo, arriba, a la derecha o a la izquierda.
    const r = [[B.x, B.y + B.h + 4], [B.x, B.y - hh - 4], [B.x + B.w + 5, mid], [B.x - w - 5, mid], [B.x + B.w - w, B.y + B.h + 4], [B.x + B.w - w, B.y - hh - 4]].map(([x, y]) => ({ x, y, w, h: hh })).reduce((m, c) => hits(c) < hits(m) ? c : m);
    r.x = Math.max(4, Math.min(innerWidth - w - 4, r.x)); r.y = Math.max(4, Math.min(innerHeight - hh - 4, r.y));
    taken.push(r); l.style.left = r.x + 'px'; l.style.top = r.y + 'px';
  });
}

/* ---------- Páginas web: clic en palabras ---------- */
let readMode = false;
const webVid = () => ({ id: 'web:' + location.host + location.pathname, url: location.href, site: location.hostname.replace(/^www\./, ''), kind: 'web', title: document.title || location.hostname, thumb: metaTag('og:image') });
const BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,td,th,dd,dt,blockquote,figcaption,caption,label,summary,article,section,div,body';
/** Texto de la oración bajo el puntero, con el índice del carácter tocado y un mapa de vuelta a los nodos. */
export function sentenceAt(node, offset) {
  const block = node.parentElement.closest(BLOCK), out = [], map = []; let pos = -1;
  const tw = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, { acceptNode: t => t.parentElement.closest('rt,rp,script,style,noscript') ? 2 : 1 });
  for (let t; (t = tw.nextNode());) for (let i = 0; i < t.data.length; i++) {
    if (t === node && i === offset) pos = out.length;
    const ch = t.data[i];
    if (/\s/.test(ch)) { if (!out.length || out.at(-1) === ' ') continue; out.push(' '); } else out.push(ch);
    map.push([t, i]);
  }
  if (pos < 0) return null;
  let a = pos, b = pos;
  while (a > 0 && pos - a < 150 && !/[。！？!?]/.test(out[a - 1])) a--;
  while (b < out.length && b - pos < 150 && !/[。！？!?]/.test(out[b])) b++;
  if (b < out.length) b++;
  while (out[a] === ' ') a++; while (b > a && out[b - 1] === ' ') b--;
  return { text: out.slice(a, b).join(''), at: pos - a, map: map.slice(a, b) };
}
function wordAt(x, y) {
  const r = document.caretRangeFromPoint?.(x, y), n = r?.startContainer;
  if (!n || n.nodeType !== 3 || !isJa(n.data)) return null;
  const all = document.createRange(); all.selectNodeContents(n);
  if (![...all.getClientRects()].some(b => x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2)) return null; // el punto no cae sobre texto
  return sentenceAt(n, Math.min(r.startOffset, n.data.length - 1));
}
const mark = document.createElement('style'); mark.textContent = '::highlight(kotoba){background:rgba(255,210,63,.55);color:inherit}';
const lineRec = l => { const { words, i, until, text, site, ...r } = l; return { ...r, ja: r.ja.replace(/\s*\n\s*/g, ' '), es: r.es || '' }; };
function keepLine(line) { // traduce y guarda en el historial del video o de la página
  if (!media || !vid) vid = webVid();
  const v = vidRecord(); call('translate', { texts: [line.ja] }).then(([es]) => { line.es = es; }, () => {}).finally(() => call('save', { video: v, line: lineRec(line) }).catch(() => {}));
}
document.addEventListener('mouseup', e => {
  if (isOff()) return;
  if (host && e.composedPath().includes(host)) return;
  setTimeout(() => {
    root?.querySelector('.selb')?.remove();
    const s = getSelection(), t = s?.toString().replace(/\s+/g, ' ').trim();
    if (!t || t.length > 300 || !isJa(t) || !s.rangeCount) return;
    if (!root) build();
    const r = s.getRangeAt(0).getBoundingClientRect(), b = document.createElement('button');
    b.className = 'selb'; b.textContent = 'あ Analizar selección'; b.style.cssText = `left:${Math.max(4, r.left)}px;top:${r.top > 48 ? r.top - 42 : r.bottom + 6}px`;
    b.onclick = () => { b.remove(); const line = { ja: t, es: '', t: media?.time || 0, end: (media?.time || 0) + 3, kind: 'select' }; openPanel('line', { line }); keepLine(line); };
    $('.root').append(b);
  }, 10);
}, true);
async function lookupWeb(hit) {
  if (!root) build();
  if (!media) vid = webVid();
  try {
    const a = await call('analyze', { text: hit.text }); let o = 0;
    const w = a.words.find(x => { const s = o; o += x.s.length; return hit.at >= s && hit.at < o; });
    if (w && !w.punct && hit.map.length) {
      const s = o - w.s.length, [n0, i0] = hit.map[s], [n1, i1] = hit.map[Math.min(o, hit.map.length) - 1], r = new Range();
      r.setStart(n0, i0); r.setEnd(n1, i1 + 1);
      if (globalThis.Highlight) { if (!mark.isConnected) document.head?.append(mark); CSS.highlights.set('kotoba', new Highlight(r)); }
    }
    const line = { ja: hit.text, es: '', t: 0, end: 0, kind: 'web' };
    openPanel('line', { line, k: w && !w.punct ? w.k : undefined }); keepLine(line);
  } catch (e) { toast(e.message); }
}
document.addEventListener('click', e => {
  if (isOff()) return;
  if (!(readMode || e.altKey) || e.button || (host && e.composedPath().includes(host)) || getSelection().toString().trim()) return;
  if (!e.altKey && e.target.closest?.('a,button,input,textarea,select,[contenteditable],[role=button]')) return; // en enlaces se usa Alt+clic
  const hit = wordAt(e.clientX, e.clientY); if (!hit) return;
  e.preventDefault(); e.stopPropagation(); lookupWeb(hit);
}, true);

/* ---------- Capturas pegadas ---------- */
let shotLines = [];
async function readImage(file) {
  const url = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
  const box = $('.panel .shot'); if (!box) return;
  box.innerHTML = h`<p>Leyendo la captura…</p>`;
  try {
    const x = await call('ocr', { url });
    if (!x.items.length) { box.innerHTML = h`<p class="warn">No encontré texto japonés en la captura. Prueba marcando una zona más ajustada al texto.</p>`; return; }
    const t = media?.time || 0;
    shotLines = x.items.map(s => ({ ja: s.text, es: s.es || '', t, end: t + 3, kind: 'sign', tag: s.kind }));
    box.innerHTML = h`<div class="pic"><img src="${url}" alt="Tu captura">${x.items.map((s, i) => h`<button class="hit" data-shot="${i}" style="left:${s.x * 100}%;top:${s.y * 100}%;width:${s.w * 100}%;height:${s.h * 100}%" aria-label="${s.text}"></button>`)}</div>
      <ul class="all">${shotLines.map((l, i) => h`<li><button data-shot="${i}"><small>${l.tag}</small><span lang="ja">${l.ja}<small lang="es">${l.es}</small></span></button></li>`)}</ul>`;
    box.scrollIntoView({ block: 'start' });
    if (x.error) warnTr(new Error(x.error));
    if (!vid) vid = await identify() || webVid();
    for (const l of shotLines) await call('save', { video: vidRecord(), line: l });
  } catch (e) { box.innerHTML = h`<p class="warn">${e.message}</p>`; }
}

/* ---------- Ciclo principal ---------- */
let ident = 0, busyId = false, wasPaused = true, lastPos = 0, missing = 0;
// El sitio es el de la pestaña, también dentro de reproductores incrustados de otro servidor.
const SITE_HOST = (() => { const a = location.ancestorOrigins; try { return new URL(a?.length ? a[a.length - 1] : location.origin).hostname; } catch { return location.hostname; } })();
let offHosts = []; const isOff = () => S?.enabled === false || offHosts.includes(SITE_HOST); // apagado general o solo en este sitio
chrome.storage.local.get('off').then(r => { offHosts = r.off || []; });
function sleep() { // Kotoba apagado: se quita todo lo que dibuja y se deja de escuchar
  if (asr === 'on') { call('asrStop').catch(() => {}); asr = ''; } if (bgRun) { bgRun = false; if (media?.el) media.el.playbackRate = 1; }
  if (!root) return; stopAl(); hideNative(false); closePanel(); cur = null; curKey = ''; signs = []; drawSigns(); draw(); $('.fab').style.top = '-99px'; $('.prog').hidden = true; CSS.highlights?.delete('kotoba'); rect = null;
}
async function tick() {
  if (isOff()) return;
  if (MUSIC) { postMessage({ kotoba: 'media' }, location.origin); media = song ? musicMedia : null; }
  else { const el = media?.el; if (!el?.isConnected || !el.offsetWidth || (touched && touched !== el) || Date.now() % 3000 < 160) { const v = findVideo(); if (v !== el) { if (v || ++missing > 20) { media = v ? videoMedia(v) : null; missing = 0; } } } }
  if (!media) { if (root && rect) { rect = null; cur = null; draw(); $('.fab').style.top = '-99px'; } return; }
  if (!root) build(); if (!host.isConnected) lift();
  rect = media.rect();
  if (Date.now() - ident > 1500 && !busyId) { ident = Date.now(); busyId = true; identify().then(v => { if (v && v.id !== vid?.id) load(v); else if (v && vid) { const { id, ...r } = v; Object.assign(vid, r); } }, () => {}).finally(() => { busyId = false; }); }
  if (!vid) return;
  preSave(); drawProg();
  if (pendingSubs.length) pendingSubs.splice(0).forEach(onSubfile);
  if ((bgRun || asr === 'on') && !sysAsr && media.el) {
    if (media.time !== stall[0]) stall = [media.time, Date.now()];
    else if (Date.now() - stall[1] > 6000 && (bgRun || !media.paused || media.el.error)) {
      call('asrStop').catch(() => {}); bgRun = false; asr = ''; prog = null; media.el.playbackRate = 1; markBlack(true); openPanel('sys');
    }
  }
  if (bgRun && (media.el?.ended || media.time >= media.dur - 0.5)) endBg(true);
  const needAudio = !ja.length && !plain && vid.kind !== 'song' && Date.now() - loadedAt > 4000;
  if (ja.length || plain || !S.autoListen) stopAl();
  else if (needAudio && asr !== 'on') {
    if (direct() && fullFailed !== vid?.id) { if (fullAsked !== vid.id) transcribeAll(); }
    else if (media.el) autoListen();
  }
  if (!nojaWarned && !ja.length && !plain && !heard.length && !S.autoListen && asr !== 'on' && asr !== 'load' && !media.paused && media.time > 8 && vid.kind !== 'song') { nojaWarned = true; toast('Este video no trae subtítulos en japonés. Abre el icono de Kotoba y pulsa «Escuchar el audio en japonés» para transcribirlo.'); }
  hist.push([Date.now(), media.time, media.paused]); if (hist.length > 400) hist.shift();
  const had = !!lastNat?.rect, nat = lastNat = native(); if (had !== !!nat.rect) drawEs(); hideNative(S.on && S.mode === 'replace' && !!cur && !media.music);
  const c = S.on ? current(nat) : null, key = c ? c.ja + '|' + (c.i ?? '') : '';
  if (key !== curKey) { curKey = key; show(c); } else place(nat);
  if (cur && nat.text && !isJa(nat.text) && cur.es !== nat.text && cur.kind !== 'lyric' && !cur.site) { cur.es = nat.text.replace(/\s*\n\s*/g, ' '); cur.site = true; drawEs(); } // la traducción oficial del sitio vale más que la automática
  if (panel === 'lines' && c?.i != null) root.querySelectorAll('.all li').forEach((li, i) => { const on = i === c.i; if (on && !li.classList.contains('now')) li.scrollIntoView({ block: 'nearest' }); li.classList.toggle('now', on); });
  if (signs.length && signs[0].at != null && Math.abs(media.time - signs[0].at) > (S.liveSigns && !media.paused ? liveGap / 1000 + 2 : 0.4)) { signs = []; drawSigns(); }
  if (S.liveSigns && !isBlack() && media.el && !media.paused && !reading && !panel && !picking && Date.now() - liveT > liveGap) { liveT = Date.now(); readSigns({ live: true }); }
  if (media.paused && !wasPaused && S.autoSigns && !isBlack() && media.el && !resume && !panel) readSigns({ auto: true }); wasPaused = media.paused;
  if (Math.abs(media.time - lastPos) > 10) { lastPos = media.time; call('progress', { id: vid.id, pos: media.time, dur: media.dur }).catch(() => {}); }
}
function onAsr(m) {
  if (!media || !vid) return;
  if (m.state === 'loading') { if (asr !== 'on') asr = 'load'; prog = m.progress != null ? { label: `Descargando el modelo de voz (una sola vez): ${m.progress} % de ${m.mb} MB`, pct: m.progress } : { label: 'Preparando el modelo de voz…' }; }
  else if (m.state === 'on') { asr = 'on'; sysAsr = !!m.sys; stall = [media.time, Date.now()]; prog = null; stopAl(); toast('Escuchando. Cada frase aparece un momento después de oírse.'); }
  else if (m.state === 'off') { asr = ''; prog = null; if (bgRun) endBg(false); toast('Dejé de escuchar.'); } else if (m.state === 'error') { prog = null; toast(m.error); }
  else if (m.state === 'slow') toast('Tu equipo no alcanza a transcribir en vivo. Prueba el modelo «Rápido» en los ajustes.');
  else if (m.state === 'line') {
    const at = w => hist.reduce((a, b) => Math.abs(b[0] - w) < Math.abs(a[0] - w) ? b : a, hist[0] || [0, media.time])[1], t = at(m.from), end = Math.max(t + 1, at(m.to));
    addHeard(t, end, m.text);
  }
}
chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.op === 'meta') { reply(TOP ? pageMeta() : null); return; }
  if (m.op === 'asr') return void onAsr(m);
  if (m.op === 'full') return void onFull(m);
  if (m.op === 'subfile') return void onSubfile(m.url);
  if (m.op === 'site') { if (TOP) reply({ host: SITE_HOST, off: isOff() }); return; }
  if (isOff() && m.op !== 'status') return;
  if (m.op === 'status') { if (!media && TOP) { setTimeout(() => reply({ read: readMode }), 400); return true; } if (vid && media) reply({ read: readMode, label: videoLabel(vid), id: vid.id, kind: vid.kind, src, asr, prog: prog?.label, bg: bgRun, black: isBlack() }); return; }
  if (m.op === 'command') {
    if (m.cmd === 'signs' && (media ? media.el : TOP && !document.querySelector('iframe[allowfullscreen]'))) readSigns();
    if (m.cmd === 'toggle' && TOP) getSettings().then(s => setSettings({ on: !s.on }));
    if (m.cmd === 'region' && TOP) pickRegion();
    if (m.cmd === 'bgrun' && media) startBg();
    if (m.cmd === 'read') { readMode = !readMode; document.documentElement.classList.toggle('kotoba-read', readMode); if (!readMode) CSS.highlights?.delete('kotoba'); if (TOP) { if (!root) build(); toast(readMode ? 'Modo lectura activado: haz clic en una palabra japonesa para aprenderla. En enlaces usa Alt+clic.' : 'Modo lectura desactivado. Alt+clic sigue funcionando.'); } }
    if (m.cmd === 'file' && media) { openPanel('menu'); toast('Pulsa «Cargar» en el panel para elegir el archivo.'); }
  }
});
chrome.storage.onChanged.addListener(c => { if (c.off) { offHosts = c.off.newValue || []; if (isOff()) sleep(); } if (c.settings) { S = { ...DEFAULTS, ...c.settings.newValue }; if (isOff()) return sleep(); if (root) { if (!S.on) hideNative(false); curKey = S.on ? curKey : ''; draw(); } } });
addEventListener('drop', e => { const f = e.dataTransfer?.files?.[0]; if (f && media && vid && /\.(srt|vtt|ass|ssa|lrc)$/i.test(f.name)) { e.preventDefault(); e.stopPropagation(); loadFile(f); } }, true);
addEventListener('dragover', e => { if (media && e.dataTransfer?.types?.includes('Files')) e.preventDefault(); }, true);
getSettings().then(s => { S = s; const loop = async () => { try { await tick(); } catch (e) { if (!chrome.runtime?.id) return host?.remove(); console.warn('Kotoba', e); } setTimeout(loop, 150); }; loop(); });
