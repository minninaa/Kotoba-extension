// Cartas de Anki: envío directo con AnkiConnect o archivo para importar.
import { romaji } from './jp.js';
const MODEL = 'Kotoba', FIELDS = ['Frente', 'Lectura', 'Significado', 'Ejemplo', 'Traducción', 'Fuente', 'Nivel', 'Audio'];
const CSS = '.card{font-family:"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif;font-size:22px;text-align:center;color:#16202a;background:#fff}.ja{font-size:46px;font-weight:600}.m{font-size:24px;margin:12px 0}.ex{font-size:22px;margin-top:16px}.ex small,.src{font-size:16px;color:#5b6875}.ex b{color:#00875a}';
const BACK = '{{FrontSide}}<hr id=answer><div>{{Lectura}}</div><div class=m>{{Significado}}</div><div class=ex>{{Ejemplo}}<br><small>{{Traducción}}</small></div><p class=src>{{Fuente}} {{Nivel}}</p>{{Audio}}';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const ttsUrl = t => 'https://translate.google.com/translate_tts?' + new URLSearchParams({ ie: 'UTF-8', tl: 'ja', client: 'tw-ob', q: t.slice(0, 190) });

/** Campos de cada carta. Palabra: {w,r,es,en,lv, ex:{ja,es,src}}. Frase: {ja,es,reading,src,lv}. */
export function noteFields(x) {
  if (x.w) {
    const ex = x.ex ? esc(x.ex.ja).replaceAll(esc(x.w), `<b>${esc(x.w)}</b>`) : '';
    return { Frente: esc(x.w), Lectura: x.r && x.r !== x.w ? `${esc(x.r)} · ${romaji(x.r)}` : romaji(x.r || x.w), Significado: esc(x.es || x.en || ''), Ejemplo: ex, Traducción: esc(x.ex?.es || ''), Fuente: esc(x.ex?.src || ''), Nivel: x.lv ? 'N' + x.lv : '', Audio: '', say: x.w };
  }
  return { Frente: esc(x.ja), Lectura: x.reading ? `${esc(x.reading)}<br><small>${romaji(x.reading)}</small>` : '', Significado: esc(x.es || ''), Ejemplo: '', Traducción: '', Fuente: esc(x.src || ''), Nivel: x.lv ? 'N' + x.lv : '', Audio: '', say: x.ja };
}
/** Archivo de texto que Anki importa en el tipo «Básico» (frente y reverso). */
export function ankiFile(notes, deck) {
  const clean = s => s.replace(/[\t\n\r]/g, ' ');
  const back = f => [f.Lectura, `<div style="font-size:1.1em">${f.Significado}</div>`, f.Ejemplo && `${f.Ejemplo}<br><small>${f.Traducción}</small>`, f.Fuente && `<small>${f.Fuente} ${f.Nivel}</small>`].filter(Boolean).join('<br>');
  return ['#separator:tab', '#html:true', `#deck:${deck}`, '#tags column:3', ...notes.map(f => [f.Frente, back(f), 'kotoba'].map(clean).join('\t'))].join('\n');
}
async function ac(action, params = {}) {
  let r;
  try { r = await (await fetch('http://127.0.0.1:8765', { method: 'POST', body: JSON.stringify({ action, version: 6, params }) })).json(); }
  catch { throw new Error('No encontré Anki. Ábrelo en tu computador con el complemento AnkiConnect instalado (código 2055492159) y vuelve a intentarlo.'); }
  if (r.error) throw new Error(r.error); return r.result;
}
/** Envía las cartas a Anki. Devuelve {added, dup}. */
export async function sendToAnki(notes, deck, onStep = () => {}) {
  const p = await ac('requestPermission');
  if (p?.permission !== 'granted') throw new Error('Anki no dio permiso. Acepta el aviso que aparece en Anki y vuelve a intentarlo.');
  if (!(await ac('modelNames')).includes(MODEL)) await ac('createModel', { modelName: MODEL, inOrderFields: FIELDS, css: CSS, isCloze: false, cardTemplates: [{ Name: 'Reconocer', Front: '<div class=ja>{{Frente}}</div>', Back: BACK }] });
  await ac('createDeck', { deck });
  let added = 0, dup = 0;
  for (const [i, { say, ...fields }] of notes.entries()) {
    try { await ac('addNote', { note: { deckName: deck, modelName: MODEL, fields, tags: ['kotoba'], options: { allowDuplicate: false, duplicateScope: 'deck' }, audio: [{ url: ttsUrl(say), filename: `kotoba-${encodeURIComponent(say).replace(/%/g, '').slice(0, 60)}.mp3`, fields: ['Audio'] }] } }); added++; }
    catch (e) { if (/duplicate/i.test(e.message)) dup++; else throw e; }
    onStep(i + 1, notes.length);
  }
  return { added, dup };
}
