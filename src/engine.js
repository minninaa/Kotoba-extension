// Documento oculto de la extensión: analiza, traduce, lee carteles, escucha y guarda.
import kuromoji from '@sglkc/kuromoji';
import { groupTokens, hasKanji, isJa, toHira, romaji, scriptOf } from './lib/jp.js';
import { findGrammar } from './lib/grammar.js';
import * as db from './lib/db.js';
import { segmenter } from './lib/audio.js';
import { decodeSubs, episodeOf } from './lib/subs.js';
import { unzipSync } from 'fflate';
import { savedFolder, canWrite, apply } from './lib/update.js';

/* ---------- Diccionario ---------- */
let D, K;
const dictReady = (async () => {
  const [d, k] = await Promise.all(['data/dict.tsv', 'data/kanji.tsv'].map(u => fetch(u).then(r => r.text())));
  const main = new Map(), idx = new Map(), add = (w, e) => { const a = idx.get(w); a ? a.includes(e) || a.push(e) : idx.set(w, [e]); };
  for (const line of d.split('\n')) {
    const key = line.slice(0, line.indexOf('\t')); main.set(key, line);
    const f = line.split('\t', 3);
    add(key.replace(/（.*?）/, ''), key);
    if (f[1]) for (const a of f[1].split('|')) add(a, key);
    for (const a of f[2].split('|')) add(a, key);
  }
  D = { main, idx };
  K = new Map(k.split('\n').map(l => { const [c, strokes, lv, freq, on, kun, es, en] = l.split('\t'); return [c, { c, strokes: +strokes, lv: +lv || 0, freq: +freq || 0, on, kun, es, en }]; }));
})();
function entry(key) {
  const l = D.main.get(key); if (!l) return null;
  const [k, alt, r, pos, lv, rank, es, en] = l.split('\t');
  return { k, w: k.replace(/（.*?）/, ''), alt: alt ? alt.split('|') : [], r: r.split('|'), pos: pos.split('|'), lv: +lv || 0, rank: +rank || 0, es, en };
}
/** Mejor entrada para un lema, desempatando por lectura, escritura y frecuencia. */
function lookup(word, reading) {
  const c = (D.idx.get(word) || []).map(entry); if (!c.length) return null;
  const kana = !hasKanji(word), score = e => (reading && e.r.some(r => toHira(r) === toHira(reading)) ? 0 : 3e5)
    + (kana && hasKanji(e.w) ? 1.5e4 : 0) + (e.w === word || e.alt.includes(word) ? 0 : 4e3) + (e.rank || 1e5) - (e.es ? 2e3 : 0);
  return c.sort((a, b) => score(a) - score(b))[0];
}

/* ---------- Traducción ---------- */
const GT = 'https://translate.googleapis.com/translate_a/single';
async function google(text, sl) {
  const body = new URLSearchParams({ client: 'gtx', sl, tl: 'es', dt: 't', q: text });
  const r = await fetch(body.toString().length < 1800 ? `${GT}?${body}` : GT, body.toString().length < 1800 ? {} : { method: 'POST', body });
  if (!r.ok) throw new Error(r.status === 429 ? 'El traductor pidió una pausa por exceso de consultas. Prueba en unos minutos.' : `El traductor respondió con error ${r.status}.`);
  return (await r.json())[0].map(x => x[0] || '').join('');
}
async function translate(texts, sl = 'ja') {
  const out = new Array(texts.length), todo = [];
  await Promise.all(texts.map(async (t, i) => {
    const key = t.replace(/\s*\n\s*/g, ' ').trim();
    if (!key) return void (out[i] = '');
    const c = await db.get('tr', `${sl}:${key}`); c ? out[i] = c.v : todo.push({ i, key });
  }));
  for (let a = 0; a < todo.length; a += 20) {
    const part = todo.slice(a, a + 20); let res = (await google(part.map(x => x.key).join('\n'), sl)).trim().split('\n').map(x => x.trim());
    if (res.length !== part.length) res = await Promise.all(part.map(x => google(x.key, sl).then(r => r.trim())));
    await Promise.all(part.map((x, n) => { out[x.i] = res[n]; return res[n] && db.put('tr', { k: `${sl}:${x.key}`, v: res[n] }); }));
  }
  return out;
}
/** Completa en español los significados que el diccionario solo tiene en inglés. */
async function fillEs(items) {
  const need = items.filter(x => x && !x.es && x.en);
  try { const r = await translate(need.map(x => x.en.split('; ').slice(0, 4).join('; ')), 'en'); need.forEach((x, i) => { x.es = r[i]; x.auto = true; }); } catch { /* sin conexión: queda en inglés */ }
  return items;
}

/* ---------- Análisis ---------- */
const tokReady = new Promise((ok, no) => kuromoji.builder({ dicPath: 'vendor/kuromoji' }).build((e, t) => e ? no(e) : ok(t)));
tokReady.catch(() => {});
async function analyze(text, full) {
  const [tk] = await Promise.all([tokReady, dictReady]);
  text = text.replace(/\s*\n\s*/g, ' ').trim();
  const tokens = tk.tokenize(text), words = groupTokens(tokens, w => D.idx.has(w));
  for (const w of words) if (!w.punct) {
    const x = lookup(w.base, w.br) || (w.name ? null : lookup(w.s));
    if (x) Object.assign(w, { k: x.k, lv: w.particle || /^cópula/.test(w.pos) ? 5 : x.lv, rank: x.rank, es: x.es, en: x.en, dr: x.r[0], cls: clsOf(x) });
    else Object.assign(w, { k: w.base, lv: 0, rank: 0, es: w.name ? `${w.pos[0].toUpperCase()}${w.pos.slice(1)}: ${cap(w.romaji)}` : '', en: '', dr: w.br || w.r });
  }
  const grammar = findGrammar(tokens, text);
  if (!full) return { text, words, grammar };
  const [, es] = await Promise.all([fillEs(words.filter(w => !w.punct)), translate([text]).then(r => r[0], e => ({ error: e.message }))]);
  await Promise.all([...words.filter(w => !w.punct).map(async w => { w.fav = !!(await db.get('words', w.k))?.fav; }), ...grammar.map(async g => { g.fav = !!(await db.get('grammar', g.id))?.fav; })]);
  return { text, words, grammar, es: es?.error ? '' : es, trError: es?.error, kanji: await kanjiOf(text) };
}
const clsOf = e => e.pos.find(p => /^(v1|v5|vk|vs-|adj-i)/.test(p)) || '';
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
async function kanjiOf(text) {
  await dictReady;
  return fillEs([...new Set(text)].filter(c => K.has(c)).map(c => ({ ...K.get(c) })));
}
async function word(k) {
  await dictReady;
  const e = entry(k) || lookup(k) || { k, w: k, alt: [], r: [k], pos: [], lv: 0, rank: 0, es: '', en: '' };
  await fillEs([e]);
  return { ...e, cls: clsOf(e), kanji: await kanjiOf(e.w + e.alt.join('')), saved: await db.get('words', e.k) };
}
async function search(q) {
  await dictReady; q = q.trim(); if (!q) return [];
  const hits = new Set(D.idx.get(q) || []), ja = isJa(q), low = q.toLowerCase(), hq = toHira(q);
  if (ja) for (const [w, ks] of D.idx) { if (hits.size > 300) break; if (toHira(w).startsWith(hq)) ks.forEach(k => hits.add(k)); }
  else for (const [k, l] of D.main) {
    if (hits.size > 300) break;
    const f = l.split('\t'); if (f[6].toLowerCase().includes(low) || (low.length > 2 && romaji(f[2].split('|')[0]).startsWith(low))) hits.add(k);
  }
  return [...hits].map(entry).sort((a, b) => (a.rank || 1e6) - (b.rank || 1e6)).slice(0, 60);
}

/* ---------- Letras de canciones (LRCLIB, base abierta sin clave) ---------- */
async function lyrics({ title, artist, album, dur }) {
  const ask = async (path, q) => { const r = await fetch(`https://lrclib.net/api/${path}?${new URLSearchParams(q)}`); if (r.status === 404) return null; if (!r.ok) throw new Error(`El servicio de letras respondió con error ${r.status}.`); return r.json(); };
  const text = x => x?.syncedLyrics || x?.plainLyrics || '', good = x => /[ぁ-んァ-ヶ]/.test(text(x));
  const found = [];
  if (artist && dur) found.push(await ask('get', { track_name: title, artist_name: artist, album_name: album || '', duration: Math.round(dur) }));
  if (!found.some(x => good(x) && x.syncedLyrics)) found.push(...(await ask('search', artist ? { track_name: title, artist_name: artist } : { q: title }) || []));
  if (!found.some(good)) found.push(...(await ask('search', { q: `${title} ${artist || ''}`.trim() }) || []));
  const rank = x => (x.syncedLyrics ? 0 : 1000) + Math.abs((x.duration || 0) - (dur || x.duration || 0));
  const best = found.filter(good).sort((a, b) => rank(a) - rank(b))[0];
  return best ? { text: text(best), synced: !!best.syncedLyrics } : { none: true, other: found.some(x => text(x)) };
}

// Buscador manual: devuelve las letras en japonés que coinciden con lo escrito.
async function lyricsSearch({ q }) {
  const r = await fetch(`https://lrclib.net/api/search?${new URLSearchParams({ q })}`); if (!r.ok) throw new Error(`El servicio de letras respondió con error ${r.status}.`);
  const all = await r.json(), ja = all.filter(x => /[ぁ-んァ-ヶ]/.test(x.syncedLyrics || x.plainLyrics || ''));
  return { other: all.length - ja.length, items: ja.slice(0, 40).map(x => ({ id: x.id, title: x.trackName, artist: x.artistName, album: x.albumName, dur: x.duration, synced: !!x.syncedLyrics, text: x.syncedLyrics || x.plainLyrics })) };
}

/* ---------- Guardado ---------- */
let saving = Promise.resolve();
const save = m => (saving = saving.catch(() => {}).then(() => doSave(m)));
async function doSave({ video, line }) {
  const now = Date.now(), old = await db.get('videos', video.id);
  const v = { created: now, lines: 0, ...old, ...Object.fromEntries(Object.entries(video).filter(([, x]) => x != null && x !== '')), seen: now };
  if (old?.edited) for (const k of ['kind', 'series', 'season', 'episode', 'title', 'channel', 'artist', 'album']) v[k] = old[k];
  if (old?.thumb && !video.thumb) v.thumb = old.thumb;
  let fresh = false;
  if (line) {
    const id = `${video.id}|${line.ja}`, prev = await db.get('lines', id);
    if (!prev) {
      fresh = true; const a = await analyze(line.ja);
      const ws = a.words.filter(w => !w.punct && isJa(w.s));
      await db.put('lines', { id, vid: video.id, at: now, fav: false, ...line, words: [...new Set(ws.map(w => w.k))], grammar: a.grammar.map(g => g.id), lv: Math.min(6, ...ws.map(w => w.lv || 6)) });
      for (const w of ws) await bump('words', 'k', w.k, video.id, now, { w: w.name || !entry(w.k) ? w.base : entry(w.k).w, r: w.dr, pos: w.pos, lv: w.lv, rank: w.rank, es: w.es, en: w.en, name: w.name, sc: scriptOf(w.base) });
      for (const g of a.grammar) await bump('grammar', 'id', g.id, video.id, now, {});
      v.lines++;
    } else if (line.es && !prev.es) await db.put('lines', { ...prev, es: line.es });
  }
  await db.put('videos', v);
  return { fresh };
}
async function bump(store, key, k, vid, now, info) {
  const o = await db.get(store, k) || { [key]: k, n: 0, vids: {}, first: now, fav: false, known: false };
  o.n++; o.last = now; o.vids[vid] = (o.vids[vid] || 0) + 1;
  await db.put(store, { ...info, ...o });
}

/* ---------- Modelos ---------- */
const makeWorker = onProgress => {
  let w, n = 0; const wait = new Map();
  return (op, arg, transfer = []) => new Promise((ok, no) => {
    if (!w) {
      w = new Worker('ml.js', { type: 'module' });
      w.onmessage = ({ data }) => { if (data.progress != null) return onProgress?.(data); const p = wait.get(data.id); wait.delete(data.id); data.err ? p.no(new Error(data.err)) : p.ok(data.ok); };
      w.onerror = e => { for (const p of wait.values()) p.no(new Error(e.message || 'El modelo no pudo iniciarse')); wait.clear(); w.terminate(); w = null; };
    }
    wait.set(++n, { ok, no }); w.postMessage({ id: n, op, arg }, transfer);
  });
};
const ocrWorker = makeWorker();

const KIND = [
  [/^(〒|0\d{1,4}[-‐ー–(（ ]\d{1,4}[-‐ー–)） ]\d{3,4}$)|^(tel|電話)[:：]?/i, 'Teléfono'],
  [/止まれ|徐行|一方通行|駐車|進入禁止|通行止|横断|速度|制限/, 'Señal de tránsito'],
  [/バス停|停留所|のりば|乗り場|行き$|駅|番線|ホーム|改札|方面|線$|発車|空港/, 'Transporte'],
  [/禁止|注意|危険|禁煙|立入|触るな|警告/, 'Advertencia'],
  [/入口|出口|非常口|受付|トイレ|お手洗|案内|階$|エレベーター|会計/, 'Indicación'],
  [/[¥￥円]|割引|半額|セール|無料|限定|新発売|発売|募集|キャンペーン|開催/, 'Anuncio'],
  [/営業|定休|準備中|パン|ベーカリー|薬局|書店|食堂|居酒屋|ラーメン|寿司|カフェ|喫茶|酒場|商店|美容|弁当|[ぁ-ん一-龯ァ-ヶー](屋|店)$/, 'Tienda'],
];
/** Junta renglones de un mismo bloque (globo de chat, cartel de varias líneas). */
export function mergeLines(lines) {
  const out = [], ar = lines[0]?.ar || 1.78;
  for (const l of [...lines].sort((a, b) => a.y - b.y)) {
    const p = !l.vertical && out.find(b => !b.vertical && l.y - (b.y + b.h) < l.h * 0.35 && l.y - (b.y + b.h) > -l.h * 0.6 && Math.abs(l.h - b.lh) < b.lh * 0.25 && Math.abs(l.x - b.x) * ar < l.h * 0.6);
    if (p) { p.text += l.text; p.rows++; const r = Math.max(p.x + p.w, l.x + l.w); p.x = Math.min(p.x, l.x); p.w = r - p.x; p.h = l.y + l.h - p.y; }
    else out.push({ ...l, lh: l.h, rows: 1 });
  }
  return out;
}
/** Un chat tiene horas o «既読» junto a varios mensajes en ambos lados o apilados. */
export function looksLikeChat(b) {
  const time = b.filter(x => /^(既読\s*)?(午前|午後)?\s*\d{1,2}[:：]\d{2}$/.test(x.text)).length, read = b.some(x => /既読|オンライン|入力中|メッセージ/.test(x.text));
  const msgs = b.filter(x => isJa(x.text) && !/^(既読|午前|午後)/.test(x.text)).length;
  return msgs >= 2 && (time >= 2 || (read && time >= 1) || (read && msgs >= 3));
}
async function ocr({ url, crop, max }) {
  const blob = await (await fetch(url)).blob(), r = await ocrWorker('ocr', { blob, crop, max });
  if (r.black) return { black: true, items: [] };
  const all = mergeLines(r.lines), chat = looksLikeChat(all);
  const items = all.filter(b => isJa(b.text) || KIND[0][0].test(b.text));
  const an = await Promise.all(items.map(b => analyze(b.text)));
  items.forEach((b, i) => {
    const ws = an[i].words.filter(w => !w.punct);
    b.kind = KIND.find(([re]) => re.test(b.text))?.[1] || (ws.some(w => w.name) && ws.every(w => w.name || w.pos === 'sufijo') ? 'Nombre' : 'Texto');
    if (chat && !['Teléfono'].includes(b.kind)) b.kind = 'Chat';
    if (ws.length === 1) b.es = entry(b.text)?.es || ws[0].es; // palabra suelta: vale más el diccionario
    if (b.kind === 'Teléfono' && !isJa(b.text)) b.es = 'Número de teléfono';
  });
  let error; const need = items.filter(b => !b.es);
  try { const t = await translate(need.map(b => b.text)); need.forEach((b, i) => { b.es = t[i]; }); } catch (e) { error = e.message; }
  return { items, chat, error };
}

/* ---------- Escucha del audio ---------- */
let live = null;
const tell = (tabId, m) => chrome.runtime.sendMessage({ to: 'bg', op: 'toTab', tabId, m }).catch(() => {});
async function asrStart({ streamId, tabId, model, host, language, silent }) {
  asrStop();
  const me = live = { tabId, busy: 0, stopped: false };
  const status = s => tell(tabId, { op: 'asr', ...s });
  const stream = me.stream = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } } });
  if (!silent) { me.play = new AudioContext(); me.play.createMediaStreamSource(stream).connect(me.play.destination); } // la captura silencia la pestaña: se devuelve el sonido
  stream.getAudioTracks()[0].onended = () => { if (live === me) { asrStop(); status({ state: 'off' }); } };
  me.run = makeWorker(p => status({ state: 'loading', progress: p.progress, mb: p.mb }));
  status({ state: 'loading' });
  me.run('load', { model, host }).then(async () => {
    if (me.stopped) return;
    me.ctx = new AudioContext({ sampleRate: 16000 });
    await me.ctx.audioWorklet.addModule('worklet.js');
    const node = new AudioWorkletNode(me.ctx, 'tap', { numberOfOutputs: 0 });
    me.ctx.createMediaStreamSource(stream).connect(node);
    const seg = segmenter(async (audio, from, to) => {
      if (me.busy >= 3) return status({ state: 'slow' }); // equipo lento: mejor perder un tramo que atrasarse
      me.busy++;
      try { const { text } = await me.run('asr', { audio, model, host, language }, [audio.buffer]); if (text && !me.stopped) status({ state: 'line', text, from, to }); }
      catch (e) { status({ state: 'error', error: e.message }); } finally { me.busy--; }
    });
    node.port.onmessage = e => seg(e.data);
    status({ state: 'on' });
  }).catch(e => { if (live === me) { asrStop(); status({ state: 'error', error: 'No se pudo cargar el modelo de voz: ' + e.message }); } });
}
function asrStop() {
  if (!live) return; const l = live; live = null; l.stopped = true;
  l.stream?.getTracks().forEach(t => t.stop()); l.play?.close(); l.ctx?.close();
}
let tts, translating = new Set(), fileTab, filing = new Set();
const fileAsr = makeWorker(p => fileTab && tell(fileTab, { op: 'asr', state: 'loading', progress: p.progress, mb: p.mb }));
/** Descarga el audio de un video con archivo directo y lo transcribe entero, más rápido que verlo. */
async function runFile({ url, video, tabId, model, host }) {
  if (filing.has(video.id)) return; filing.add(video.id); fileTab = tabId;
  const say = s => tell(tabId, { op: 'full', vid: video.id, ...s });
  try {
    say({ state: 'download' });
    const r = await fetch(url); if (!r.ok) throw new Error(`No pude descargar el audio (error ${r.status}).`);
    const ab = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await r.arrayBuffer());
    const n = ab.numberOfChannels, len = ab.length, pcm = new Float32Array(len + 8000);
    for (let c = 0; c < n; c++) { const d = ab.getChannelData(c); for (let i = 0; i < len; i++) pcm[i] += d[i] / n; }
    const segs = []; let pos = 0;
    const seg = segmenter((a, from, to) => segs.push([a, from / 1000, to / 1000]), 16000, () => pos / 16);
    while (pos < pcm.length) { const f = pcm.subarray(pos, pos + 1600); pos += f.length; seg(f); } // el medio segundo final en silencio cierra la última frase
    say({ state: 'start', total: segs.length });
    for (const [k, [a, t, end]] of segs.entries()) {
      const { text } = await fileAsr('asr', { audio: a, model, host, language: 'japanese' }, [a.buffer]);
      if (text) await save({ video, line: { ja: text, es: '', t, end, kind: 'audio' } });
      say({ state: 'progress', done: k + 1, total: segs.length, line: text ? { t, end, text } : null });
    }
    translateLines(video.id); say({ state: 'done', total: segs.length });
  } catch (x) { say({ state: 'error', error: x.message }); } finally { filing.delete(video.id); }
}
/** Traduce en segundo plano las frases guardadas de antemano, en tandas para no saturar el traductor. */
async function translateLines(vid) {
  if (translating.has(vid)) return; translating.add(vid);
  try {
    const ls = (await db.linesOf(vid)).filter(l => !l.es);
    for (let i = 0; i < ls.length; i += 20) {
      const part = ls.slice(i, i + 20), r = await translate(part.map(l => l.ja));
      for (const [k, l] of part.entries()) if (r[k]) await db.patch('lines', l.id, x => ({ es: x.es || r[k] }));
      await new Promise(z => setTimeout(z, 1500));
    }
  } catch { /* sin conexión o límite del traductor: se traduce al verlas */ } finally { translating.delete(vid); }
}

/* ---------- Mensajes ---------- */
const ops = {
  ping: () => true,
  analyze: m => analyze(m.text, m.full), translate: m => translate(m.texts, m.sl), word: m => word(m.k), search: m => search(m.q), kanji: m => kanjiOf(m.text),
  save, ocr, lyrics, lyricsSearch,
  asrChunk: async m => { fileTab = m.tabId; const a = Float32Array.from(m.audio); return (await fileAsr('asr', { audio: a, model: m.model, host: m.host, language: 'japanese' }, [a.buffer])).text; },
  transcribeFile: m => { runFile(m); return true; },
  fetchText: async ({ url }) => { const r = await fetch(url); if (!r.ok) throw new Error(`Error ${r.status}`); return decodeSubs(await r.arrayBuffer()); },
  jimaku: async ({ key, series, season, episode }) => {
    const ask = async u => { const r = await fetch('https://jimaku.cc/api/' + u, { headers: { Authorization: key } }); if (r.status === 401) throw new Error('La clave de Jimaku no es válida. Revísala en los ajustes.'); if (!r.ok) throw new Error(`Jimaku respondió con error ${r.status}.`); return r.json(); };
    let list = await ask(`entries/search?anime=true&query=${encodeURIComponent(series)}`);
    if (!list.length && /[:：]/.test(series)) list = await ask(`entries/search?anime=true&query=${encodeURIComponent(series.split(/[:：]/)[0])}`);
    // Jimaku separa las temporadas en entradas distintas: se elige la que corresponde.
    const seasonOf = s => { const m = /(?:season|temporada)\s*(\d+)|(\d+)(?:st|nd|rd|th)\s*season|第\s*(\d+)\s*期|\s(\d)$|\s(II|III|IV)\b/i.exec(s); return m ? +(m[1] || m[2] || m[3] || m[4]) || { II: 2, III: 3, IV: 4 }[m[5].toUpperCase()] : 1; };
    if (!list.length) return { none: `Jimaku no tiene «${series}».` };
    // Puede haber fichas duplicadas o vacías: se prueban las de la temporada correcta primero.
    const want = season || 1, cands = [...list].sort((x, y) => (seasonOf([y.name, y.english_name, y.japanese_name].filter(Boolean).join(' ')) === want) - (seasonOf([x.name, x.english_name, x.japanese_name].filter(Boolean).join(' ')) === want)).slice(0, 6);
    const SUB = /\.(srt|vtt|ass|ssa)$/i, best = fs => fs.sort((a, b) => /\.srt$/i.test(b.name) - /\.srt$/i.test(a.name))[0];
    let total = 0, packed = false;
    for (const entry of cands) {
      let f = best((await ask(`entries/${entry.id}/files?episode=${episode}`)).filter(x => SUB.test(x.name)));
      if (f) return { id: entry.id, name: `${entry.name}: ${f.name}`, text: decodeSubs(await (await fetch(f.url)).arrayBuffer()) };
      const all = await ask(`entries/${entry.id}/files`); total += all.length; // Jimaku no siempre reconoce el número: se revisan los nombres
      const subs = all.filter(x => SUB.test(x.name));
      f = best(subs.filter(x => episodeOf(x.name) === episode)) || (subs.length === 1 && episode === 1 ? subs[0] : null);
      if (f) return { id: entry.id, name: `${entry.name}: ${f.name}`, text: decodeSubs(await (await fetch(f.url)).arrayBuffer()) };
      for (const z of all.filter(x => /\.zip$/i.test(x.name))) { // paquetes con todos los capítulos
        const files = unzipSync(new Uint8Array(await (await fetch(z.url)).arrayBuffer()), { filter: x => SUB.test(x.name) });
        const hit = Object.keys(files).filter(n => episodeOf(n.split('/').pop()) === episode).sort((a, b) => /\.srt$/i.test(b) - /\.srt$/i.test(a))[0];
        if (hit) return { id: entry.id, name: `${entry.name}: ${hit.split('/').pop()}`, text: decodeSubs(files[hit].slice().buffer) };
      }
      packed ||= all.some(x => /\.(rar|7z)$/i.test(x.name));
    }
    const name = cands[0].name;
    return { id: cands[0].id, none: packed ? `Jimaku tiene «${name}» solo en un archivo .rar o .7z, que no puedo abrir. Descárgalo desde jimaku.cc, descomprímelo y arrastra el capítulo ${episode} sobre el video.`
      : !total ? `Jimaku tiene la ficha de «${name}», pero todavía nadie ha subido sus subtítulos. Mientras tanto, usa la escucha del audio con un servidor SUB.`
      : `Jimaku tiene «${name}», pero no encontré el capítulo ${episode} entre sus ${total} archivos.` };
  },
  jimakuUpload: async ({ key, id, name, text }) => {
    const form = new FormData(); form.append('file', new Blob([text], { type: 'application/x-subrip' }), name);
    const r = await fetch(`https://jimaku.cc/api/entries/${id}/upload`, { method: 'POST', headers: { Authorization: key }, body: form });
    if (r.ok) return true;
    const why = await r.text().catch(() => '');
    throw new Error(r.status === 401 ? 'La clave de Jimaku no es válida o no permite subir.' : r.status === 404 || r.status === 405 ? 'manual' : `Jimaku respondió con error ${r.status}${why ? ': ' + why.slice(0, 160) : ''}.`);
  },
  autoUpdate: async () => { const dir = await savedFolder(); if (!dir || !(await canWrite(dir, false))) return 'noperm'; await apply(dir); return 'ok'; },
  saveAll: async ({ video, lines }) => { for (const line of lines) await save({ video, line }); translateLines(video.id); return lines.length; },
  // shortcut: los contadores de palabras de la frase vieja no se descuentan; restar si llegan a molestar
  fixLine: async ({ video, old, line }) => { await db.del('lines', `${video.id}|${old}`); return save({ video, line }); },
  tts: ({ text }) => { tts?.pause(); tts = new Audio('https://translate.google.com/translate_tts?' + new URLSearchParams({ ie: 'UTF-8', tl: 'ja', client: 'tw-ob', q: text.slice(0, 190) })); return tts.play().then(() => true); },
  favGram: async m => { if (!await db.get('grammar', m.k)) await db.put('grammar', { id: m.k, n: 0, vids: {}, first: Date.now(), fav: false }); return (await db.patch('grammar', m.k, g => ({ fav: !g.fav }))).fav; },
  fav: async m => (await db.patch(m.store, m.k, v => ({ fav: m.on ?? !v.fav })))?.fav,
  favWord: async m => { // desde el diccionario o el subtítulo, aunque la palabra aún no esté guardada
    if (!await db.get('words', m.k)) { const e = await word(m.k); await db.put('words', { k: e.k, w: e.w, r: e.r[0], pos: '', lv: e.lv, rank: e.rank, es: e.es, en: e.en, sc: scriptOf(e.w), n: 0, vids: {}, first: Date.now(), last: Date.now(), fav: false, known: false }); m.k = e.k; }
    return (await db.patch('words', m.k, v => ({ fav: !v.fav }))).fav;
  },
  favLine: async m => { await save({ video: m.video, line: m.line }); return (await db.patch('lines', `${m.video.id}|${m.line.ja}`, v => ({ fav: !v.fav })))?.fav; },
  putCues: m => db.put('cues', { id: m.id, ...m.data }), getCues: m => db.get('cues', m.id),
  heard: async m => (await db.linesOf(m.id)).filter(l => l.kind === 'audio').map(l => ({ t: l.t, end: l.end, text: l.ja, es: l.es })),
  progress: async m => { await db.patch('videos', m.id, { pos: m.pos, dur: m.dur }); },
  asrStart, asrStop,
};
chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.to !== 'engine' || !Object.hasOwn(ops, m.op)) return;
  Promise.resolve().then(() => ops[m.op](m)).then(ok => reply({ ok }), e => reply({ err: e.message || String(e) }));
  return true;
});
