// Piezas compartidas por el subtítulo flotante, la ventana emergente y la biblioteca.
import { h, raw } from './html.js';
import { GRAMMAR } from './grammar.js';
import { conjugate, tenses, role } from './conj.js';
import { romaji } from './jp.js';
// Nombre del navegador para los textos: Opera y Opera GX se identifican como «OPR/».
export const BROWSER = globalThis.navigator?.brave ? 'Brave' : /OPR\//.test(navigator.userAgent) ? 'Opera' : /Edg\//.test(navigator.userAgent) ? 'Edge' : /Vivaldi/.test(navigator.userAgent) ? 'Vivaldi' : 'Chrome';
export const PAGES = { Brave: 'brave', Opera: 'opera', Edge: 'edge', Vivaldi: 'vivaldi', Chrome: 'chrome' }[BROWSER];
export const G = new Map(GRAMMAR.map(g => [g.id, g]));

export async function call(op, m = {}) {
  let r;
  try { r = await chrome.runtime.sendMessage({ to: 'bg', op, ...m }); } catch (e) { throw new Error(/context invalidated/i.test(e.message) ? 'La extensión se actualizó. Recarga la página.' : e.message); }
  if (!r) throw new Error('Sin respuesta de la extensión'); if (r.err) throw new Error(r.err); return r.ok;
}
export const DEFAULTS = { enabled: true, autoUpdate: true, on: true, mode: 'replace', showEs: true, furigana: true, romaji: false, colors: true, size: 100, sizeEs: 100, pos: 8, bg: 45, autoSigns: false, posTop: 78, theme: 'dark', liveSigns: true, autoListen: true, bgRate: '1', jimakuKey: '', hoverPause: true, model: 'onnx-community/whisper-small' };
export const getSettings = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get('settings')).settings });
export const setSettings = async p => { const s = { ...await getSettings(), ...p }; await chrome.storage.local.set({ settings: s }); return s; };

export const ruby = f => f.map(([t, r]) => r ? h`<ruby>${t}<rt>${r}</rt></ruby>` : h`${t}`);
export const lvBadge = lv => lv ? h`<span class="lv l${lv}" title="Nivel JLPT N${lv}">N${lv}</span>` : '';
export function freqBand(rank) { return !rank ? 'Rara' : rank <= 1500 ? 'Muy común' : rank <= 6000 ? 'Común' : rank <= 20000 ? 'Poco común' : 'Rara'; }
export const meaning = w => w.es || w.en || 'Sin significado en el diccionario';

export const starBtn = (store, k, on) => h`<button class="ico ${on ? 'on' : ''}" data-fav="${store}" data-id="${k}" aria-label="${on ? 'Quitar de favoritos' : 'Guardar en favoritos'}" aria-pressed="${!!on}">${on ? '★' : '☆'}</button>`;
export async function toggleFav(b) {
  const { fav, id } = b.dataset, on = await call(fav === 'words' ? 'favWord' : fav === 'grammar' ? 'favGram' : 'fav', { k: id, store: fav });
  setStar(b, on); return on;
}
export function setStar(b, on) { b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Guardar en favoritos'); }

/** Desglose parte por parte de una frase analizada con {full:true}. */
export function breakdown(a) {
  const W = a.words, ts = new Map(tenses(W).map(t => [t.k, t]));
  return h`<div class="bd">
    <p class="bd-ja" lang="ja">${W.map(w => w.punct ? w.s : h`<button class="pt" data-word="${w.k}">${ruby(w.furi)}</button>`)}</p>
    <p class="bd-ro">${W.filter(w => !w.punct).map(w => w.romaji).join(' ')}</p>
    ${a.es ? h`<p class="bd-es">${a.es}</p>` : ''}${a.trError ? h`<p class="warn">No se pudo traducir la frase. ${a.trError}</p>` : ''}
    <h3>Cómo funciona, parte por parte</h3>
    <ul>${W.map((w, k) => { if (w.punct) return ''; const r = role(W, k), t = ts.get(k);
      return h`<li class="part"><button class="w" lang="ja" data-word="${w.k}" title="Ver ficha">${ruby(w.furi)}</button>
      <div><p><strong>${w.particle || r.type === 'cópula' ? '' : meaning(w).split('; ').slice(0, 3).join('; ')}</strong>${r.text ? h`${w.particle || r.type === 'cópula' ? '' : ' '}${r.text}` : w.particle ? meaning(w) : ''}</p>
      <small>${[r.type, w.romaji].join(' · ')}</small>
      ${w.parts.length ? h`<div class="steps" lang="ja"><span><b>${w.base}</b><small>forma básica</small></span>${w.parts.map(p => h`<i>+</i><span><b>${p.s}</b><small>${p.note}</small></span>`)}</div>` : w.base !== w.s && !w.particle ? h`<small class="conj">Viene de <span lang="ja">${w.base}</span>${w.conj.length ? `, en ${w.conj.join(' + ')}` : ''}</small>` : ''}
      ${t ? h`<p class="tense"><b>${t.label}.</b> ${t.why}</p>` : ''}</div>
      <div class="side"><button class="ico" data-say="${w.s}" aria-label="Escuchar ${w.s}">🔊</button>${lvBadge(w.lv)}${starBtn('words', w.k, w.fav)}</div></li>`; })}</ul>
    ${a.grammar.length ? h`<h3>Gramática que aparece aquí</h3><ul>${a.grammar.filter(x => G.has(x.id)).map(x => { const g = G.get(x.id); return h`<li><span class="w" lang="ja">${g.form}</span><div><p>${g.meaning}</p><small>${g.note}</small><small class="conj"><span lang="ja">${g.ja}</span> ${g.es}</small></div><div class="side"><button class="ico" data-say="${g.ja}" aria-label="Escuchar el ejemplo">🔊</button>${lvBadge(g.level)}${starBtn('grammar', g.id, x.fav)}</div></li>`; })}</ul>` : ''}
    ${a.kanji?.length ? h`<h3>Kanji</h3><ul>${a.kanji.map(k => h`<li><span class="w" lang="ja">${k.c}</span><div><p>${meaning(k)}</p><small lang="ja">${[k.on && `on: ${k.on}`, k.kun && `kun: ${k.kun}`].filter(Boolean).join(' · ')}</small></div>${lvBadge(k.lv)}</li>`)}</ul>` : ''}
  </div>`;
}
/** Ficha de una palabra (resultado de la operación word). */
export function wordCard(e) {
  const table = conjugate(e.w, e.cls || '');
  return h`<div class="bd"><p class="bd-ja" lang="ja">${e.w}</p>
    <p class="bd-ro" lang="ja">${e.r.slice(0, 3).join('、')}${e.alt.length ? ` · también ${e.alt.slice(0, 4).join('、')}` : ''}</p>
    <p class="bd-es">${meaning(e)}</p>${e.auto ? h`<p class="bd-ro">Significado traducido automáticamente del inglés.</p>` : ''}
    <p style="display:flex;gap:10px;align-items:center;margin:12px 0">${lvBadge(e.lv)}<span>${freqBand(e.rank)}${e.rank ? ` (puesto ${e.rank})` : ''}</span></p>
    <h3>Sonido de cada carácter</h3><div class="chars">${[...e.w].map(c => { const k = e.kanji.find(x => x.c === c), rd = k ? (k.kun || k.on).split('、')[0].replace(/\..*|-/g, '') : c;
      return h`<button class="ch" data-say="${rd}" aria-label="Escuchar ${c}"><b lang="ja">${c}</b><small>${k ? rd : romaji(c)}</small></button>`; })}</div>
    ${e.kanji.length ? h`<h3>Kanji que la forman</h3><ul>${e.kanji.map(k => h`<li><button class="w" lang="ja" data-say="${(k.kun || k.on).split('、')[0].replace(/\..*|-/g, '')}" title="Escuchar">${k.c}</button><div><p>${meaning(k)}</p><small lang="ja">${[k.on, k.kun].filter(Boolean).join(' · ')}</small></div>${lvBadge(k.lv)}</li>`)}</ul>` : ''}
    ${table ? h`<h3>Conjugación</h3><table class="cj">${table.map(([n, f]) => h`<tr><th scope="row">${n}</th><td lang="ja">${f}</td></tr>`)}</table>` : ''}</div>`;
}
export async function speak(t) {
  try { return await call('tts', { text: t }); } catch { /* sin conexión: voz del sistema */ }
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = 0.85;
  const v = speechSynthesis.getVoices().find(x => x.lang.startsWith('ja')); if (v) u.voice = v; speechSynthesis.speak(u);
}

export const isDark = s => s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
const MODELS = [['onnx-community/whisper-base', 'Rápido (base)'], ['onnx-community/whisper-small', 'Equilibrado (small)'], ['onnx-community/whisper-large-v3-turbo', 'Preciso (large v3 turbo, pide buena GPU)']];
// Ajustes agrupados por tema: [título, [[clave, etiqueta, tipo, ayuda]…]]
const GROUPS = [
  ['Apariencia', [
    ['theme', 'Tema de Kotoba', [['dark', 'Oscuro'], ['light', 'Claro'], ['auto', 'Igual que el sistema']]],
    ['size', 'Tamaño del japonés', [50, 250, 5, '%']], ['sizeEs', 'Tamaño del español', [50, 250, 5, '%']],
    ['pos', 'Altura en pantalla', [0, 88, 1, '%'], 'También puedes arrastrar los subtítulos.'], ['bg', 'Fondo oscuro detrás del texto', [0, 100, 5, '%']],
  ]],
  ['Subtítulos', [
    ['mode', 'Dónde va el japonés', [['replace', 'Japonés arriba, español abajo'], ['above', 'Encima del subtítulo del sitio']], 'La primera opción oculta sola la traducción del sitio cuando el reproductor lo permite.'],
    ['showEs', 'Mostrar español'], ['furigana', 'Mostrar furigana'], ['romaji', 'Mostrar romaji'], ['colors', 'Subrayar por nivel JLPT'],
    ['hoverPause', 'Pausar al pasar el mouse por una palabra'],
  ]],
  ['Audio y voz', [
    ['autoListen', 'Escuchar el audio automáticamente', undefined, 'Si el video no trae subtítulos en japonés, lo transcribe solo: entero de antemano si el sitio lo permite, o mientras lo ves.'],
    ['model', 'Modelo de voz', MODELS, 'Se descarga una vez y funciona en tu equipo.'],
    ['bgRate', 'Velocidad al transcribir sin mirar', [['1', 'Normal (más preciso)'], ['1.25', '1,25×'], ['1.5', '1,5× (más rápido, algo menos preciso)']]],
  ]],
  ['Carteles', [
    ['liveSigns', 'Traducir carteles en vivo', undefined, 'Lee la imagen cada uno o dos segundos mientras se reproduce. Desactívalo si el video va lento.'],
    ['autoSigns', 'Leer carteles al pausar'],
  ]],
  ['Actualizaciones', [
    ['autoUpdate', 'Actualizar automáticamente desde GitHub', undefined, 'Solo si ya elegiste la carpeta de Kotoba con permiso permanente. Se actualiza cuando no estás escuchando nada.'],
  ]],
  ['Jimaku', [
    ['jimakuKey', 'Clave de Jimaku', 'text', 'Opcional. Crea una cuenta gratis en jimaku.cc y copia tu clave de API: los capítulos de anime traen el japonés completo desde el inicio, también en Crunchyroll.'],
  ]],
];
const control = (s, [k, label, kind, help]) => h`<label class="${kind === 'text' || (kind && typeof kind[0][0] === 'string') ? 'wide' : ''}"><span>${label}</span>${
  kind === 'text' ? h`<input type="text" data-k="${k}" value="${s[k]}" autocomplete="off" spellcheck="false">` : !kind ? h`<input type="checkbox" data-k="${k}" ${raw(s[k] ? 'checked' : '')}>`
    : typeof kind[0] === 'number' ? h`<output>${s[k]}${kind[3]}</output><input type="range" data-k="${k}" min="${kind[0]}" max="${kind[1]}" step="${kind[2]}" value="${s[k]}">`
      : h`<select data-k="${k}">${kind.map(([v, t]) => h`<option value="${v}" ${raw(s[k] === v ? 'selected' : '')}>${t}</option>`)}</select>`}${help ? h`<small>${help}</small>` : ''}</label>`;
/** Dibuja los ajustes en root y guarda cada cambio. only: limitar a un grupo. */
export async function settingsPanel(root, only) {
  const s = await getSettings();
  root.innerHTML = h`${GROUPS.filter(([g]) => !only || g === only).map(([g, items]) => h`<section class="set">${only ? '' : h`<h5 class="grp">${g}</h5>`}${items.map(c => control(s, c))}</section>`)}`;
  root.oninput = e => {
    const el = e.target, k = el.dataset.k; if (!k) return;
    const v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
    if (el.type === 'range') el.previousElementSibling.textContent = v + '%';
    setSettings({ [k]: v });
  };
}
export const clock = t => { t = Math.max(0, Math.floor(t || 0)); const s = String(t % 60).padStart(2, '0'), m = Math.floor(t / 60) % 60, hh = Math.floor(t / 3600); return hh ? `${hh}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };

const KEYS = [
  ['Alt + J', 'Mostrar u ocultar los subtítulos'], ['Alt + C', 'Leer los carteles de la pantalla'], ['Alt + A', 'Escuchar el audio en japonés'], ['Alt + R', 'Modo lectura en páginas web: clic en palabras'],
  ['Alt + clic', 'Consultar una palabra en cualquier página, también dentro de un enlace'], ['Esc', 'Cerrar el panel de Kotoba'],
];
const MOUSE = [
  ['Pasar el mouse por una palabra', 'Ver su significado (el video se pausa; se puede apagar en los ajustes)'], ['Clic en una palabra', 'Ficha completa: lectura, kanji, conjugación y sonido'],
  ['Clic en el fondo del subtítulo', 'Desglose de la frase parte por parte'], ['Arrastrar el subtítulo', 'Subirlo o bajarlo en la pantalla'],
  ['Seleccionar texto japonés', 'Botón «Analizar selección»'], ['Arrastrar un archivo .srt, .ass, .vtt o .lrc al video', 'Cargar esos subtítulos o esa letra'], ['Botón あ sobre el video', 'Panel con sincronía, carteles, Jimaku y ajustes'],
];
/** Atajos de teclado y del mouse. */
export const shortcutsHelp = () => h`<div class="keys"><h3>Teclado</h3><table class="cj">${KEYS.map(([k, t]) => h`<tr><th scope="row"><kbd>${k}</kbd></th><td>${t}</td></tr>`)}</table>
  <p class="bd-ro">En Mac, Alt es la tecla ⌥ Option. Puedes cambiar los atajos en ${PAGES}://extensions/shortcuts.</p>
  <h3>Mouse</h3><table class="cj">${MOUSE.map(([k, t]) => h`<tr><th scope="row">${k}</th><td>${t}</td></tr>`)}</table></div>`;
