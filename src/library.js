// Biblioteca: historial, frases, palabras, diccionario, favoritos y repaso.
import { h, raw } from './lib/html.js';
import * as db from './lib/db.js';
import { videoLabel } from './lib/meta.js';
import { noteFields, ankiFile, sendToAnki } from './lib/anki.js';
import { toSrt, parseSubs } from './lib/subs.js';
import { REPO, cmp, latest, savedFolder, pickFolder, canWrite, apply } from './lib/update.js';
import { romaji, scriptOf, toHira, hasKana } from './lib/jp.js';
import { shortcutsHelp, BROWSER, getSettings, setSettings, isDark, call, G, breakdown, wordCard, lvBadge, meaning, freqBand, speak, clock, settingsPanel, starBtn, toggleFav, setStar } from './lib/ui.js';

const $ = s => document.querySelector(s), main = $('main'), dlg = $('dialog');
let V = [], L = [], W = [], GR = [], view = 'historial', sel = new Map(), shown = 60, ctx = {};
const F = JSON.parse(localStorage.f || '{}'); // filtros que se recuerdan
const keep = o => { Object.assign(F, o); localStorage.f = JSON.stringify(F); };
const TABS = [['historial', 'Historial'], ['frases', 'Frases'], ['palabras', 'Palabras'], ['diccionario', 'Diccionario'], ['favoritos', 'Favoritos'], ['letras', 'Letras'], ['ayuda', 'Ayuda y ajustes']];
const KINDS = { anime: 'Anime', video: 'Videos', song: 'Canciones', web: 'Páginas web' };
const coll = new Intl.Collator('ja'), day = t => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
const vOf = id => V.find(v => v.id === id);

async function refresh() { [V, L, W, GR] = await Promise.all(['videos', 'lines', 'words', 'grammar'].map(db.all)); V.sort((a, b) => b.seen - a.seen); L.sort((a, b) => b.at - a.at); }

/* ---------- Filtros compartidos ---------- */
const sorts = { recent: 'Más recientes', common: 'Más comunes', rare: 'Menos comunes', times: 'Más repetidas', az: 'De la A a la Z', kana: 'Orden kana (あ–ん)', easy: 'De N5 a N1', hard: 'De N1 a N5' };
const opt = (o, v) => Object.entries(o).map(([k, t]) => h`<option value="${k}" ${raw(k === String(v ?? '') ? 'selected' : '')}>${t}</option>`);
function filterBar({ video = true, phrases = false } = {}) {
  const so = phrases ? { recent: sorts.recent, time: 'Orden del video', easy: sorts.easy, hard: sorts.hard, az: sorts.az } : sorts;
  return h`<div class="bar"><input type="search" data-f="q" value="${F.q || ''}" placeholder="Buscar en japonés, romaji o español" aria-label="Buscar">
    ${video ? h`<select data-f="vid" aria-label="Video, capítulo o canción">${opt({ '': 'Todo el contenido', ...Object.fromEntries(V.map(v => [v.id, videoLabel(v)])) }, F.vid)}</select>` : ''}
    <select data-f="freq" aria-label="Frecuencia">${opt({ '': 'Toda frecuencia', com: 'Más comunes', mid: 'Intermedias', rar: 'Menos comunes' }, F.freq)}</select>
    <select data-f="${phrases ? 'psort' : 'sort'}" aria-label="Orden">${opt(so, phrases ? F.psort : F.sort)}</select>${phrases ? h`<select data-f="src" aria-label="Origen">${opt({ '': 'Todo origen', sub: 'Subtítulos', lyric: 'Letras', audio: 'Audio escuchado', sign: 'Carteles y chats', select: 'Texto seleccionado', web: 'Páginas web' }, F.src)}</select>` : ''}</div>
    <div class="bar"><div class="chips" role="group" aria-label="Escritura">${[['hiragana', 'Hiragana'], ['katakana', 'Katakana'], ['kanji', 'Kanji']].map(([k, t]) => h`<button class="chip" data-chip="sc" data-v="${k}" aria-pressed="${F.sc === k}">${t}</button>`)}</div>
    <div class="chips" role="group" aria-label="Nivel JLPT">${[5, 4, 3, 2, 1].map(n => h`<button class="chip" data-chip="lv" data-v="${n}" aria-pressed="${F.lv === String(n)}" aria-label="N${n}">${lvBadge(n)}</button>`)}<button class="chip" data-chip="lv" data-v="0" aria-pressed="${F.lv === '0'}">Sin nivel</button></div></div>`;
}
const freqOf = r => !r || r > 6000 ? 'rar' : r <= 1500 ? 'com' : 'mid';
const wordOk = w => (!F.sc || (w.sc || scriptOf(w.w)) === F.sc) && (!F.lv || String(w.lv || 0) === F.lv) && (!F.freq || freqOf(w.rank) === F.freq);
const has = (...a) => { const q = (F.q || '').toLowerCase().trim(); return !q || a.some(x => x && (x.toLowerCase().includes(q) || toHira(x).includes(toHira(q)))); };
const SORT = { recent: (a, b) => b.last - a.last, common: (a, b) => (a.rank || 1e6) - (b.rank || 1e6), rare: (a, b) => (b.rank || 1e6) - (a.rank || 1e6), times: (a, b) => b.n - a.n, az: (a, b) => romaji(a.r).localeCompare(romaji(b.r)), kana: (a, b) => coll.compare(toHira(a.r), toHira(b.r)), easy: (a, b) => (b.lv || 0) - (a.lv || 0) || (a.rank || 1e6) - (b.rank || 1e6), hard: (a, b) => (a.lv || 9) - (b.lv || 9) || (a.rank || 1e6) - (b.rank || 1e6) };
function words(list) {
  const o = list.filter(w => (!F.vid || w.vids?.[F.vid]) && wordOk(w) && has(w.w, w.r, romaji(w.r || ''), w.es, w.en));
  return o.sort(SORT[F.sort] || SORT.recent);
}
function phrases(list) {
  const wm = new Map(W.map(w => [w.k, w])), any = F.sc || F.freq;
  const o = list.filter(l => (!F.vid || l.vid === F.vid) && (!F.src || l.kind === F.src) && (!F.lv || l.words.some(k => String(wm.get(k)?.lv || 0) === F.lv)) && (!any || l.words.some(k => { const w = wm.get(k); return w && wordOk(w); }))
    && has(l.ja, l.es, ...(F.q ? l.words.flatMap(k => { const w = wm.get(k); return w ? [w.r, romaji(w.r || '')] : []; }) : [])));
  const s = F.psort; const rd = l => romaji(wm.get(l.words[0])?.r || l.ja);
  return s === 'time' ? o.sort((a, b) => a.vid.localeCompare(b.vid) || a.t - b.t) : s === 'easy' ? o.sort((a, b) => hardest(b, wm) - hardest(a, wm)) : s === 'hard' ? o.sort((a, b) => hardest(a, wm) - hardest(b, wm)) : s === 'az' ? o.sort((a, b) => rd(a).localeCompare(rd(b))) : o;
}
const hardest = (l, wm) => Math.min(6, ...l.words.map(k => wm.get(k)?.lv || 6));

/* ---------- Piezas ---------- */
const thumb = v => h`<div class="th"><b lang="ja">${{ anime: 'アニメ', song: '歌', video: '動画', web: 'ウェブ' }[v.kind] || '動画'}</b>${v.thumb ? h`<img src="${v.thumb}" alt="" loading="lazy">` : ''}${v.dur ? h`<span>${clock(v.dur)}</span><i style="width:${Math.min(100, v.pos / v.dur * 100)}%"></i>` : ''}</div>`;
const href = v => '#ver/' + encodeURIComponent(v.id);
const count = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const vCard = v => h`<div class="card ${v.kind}"><a href="${href(v)}">${thumb(v)}<h3>${videoLabel(v)}</h3><p>${count(v.lines, 'frase', 'frases')} · ${day(v.seen)}</p></a></div>`;
const vRow = v => h`<li>${thumb(v)}<div class="g"><h3><a href="${href(v)}">${videoLabel(v)}</a></h3><p>${v.site} · ${day(v.seen)}</p></div><span class="meta">${count(v.lines, 'frase', 'frases')}</span></li>`;
const vList = vs => F.view === 'fila' ? h`<ul class="rows">${vs.map(vRow)}</ul>` : h`<div class="grid">${vs.map(vCard)}</div>`;
const check = (type, k, label) => h`<input type="checkbox" data-sel="${type}" data-id="${k}" aria-label="Seleccionar ${label}" ${raw(sel.has(type + k) ? 'checked' : '')}>`;
const starB = starBtn;
const wRow = w => h`<li>${check('w', w.k, w.w)}<button class="open" data-w="${w.k}"><span class="j" lang="ja">${w.w}<small>${w.r !== w.w ? w.r + ' · ' : ''}${romaji(w.r || '')}</small></span><span>${meaning(w).split('; ').slice(0, 3).join('; ')}</span></button><span class="meta">${freqBand(w.rank)}<br>${w.n ? `vista ${count(w.n, 'vez', 'veces')}` : ''}</span>${lvBadge(w.lv)}${starB('words', w.k, w.fav)}</li>`;
const lRow = (l, where) => h`<li>${check('l', l.id, l.ja)}${l.kind === 'web' ? h`<button class="time" data-go="${l.id}" title="Abrir la página">Ir</button>` : h`<button class="time" data-go="${l.id}" title="Volver a este momento">${clock(l.t)}</button>`}<button class="open" data-l="${l.id}"><span class="j" lang="ja">${l.ja}</span><span>${l.es || 'Sin traducción guardada'}</span>${l.tag ? h`<span class="tag">${l.tag}</span>` : ''}${where && vOf(l.vid) ? h`<small class="sub" style="margin:0">${videoLabel(vOf(l.vid))}</small>` : ''}</button>${lvBadge(l.lv < 6 ? l.lv : 0)}${starB('lines', l.id, l.fav)}</li>`;
const list = (items, row, none) => items.length ? h`<p class="sub">${count(items.length, 'resultado', 'resultados')} <button class="btn" data-selall>Seleccionar visibles</button> <button class="btn" data-ankiall="${ctx.listed.push(items) - 1}">Crear cartas de Anki</button></p><ul class="rows">${items.slice(0, shown).map(row)}</ul>${items.length > shown ? h`<button class="btn more" data-more>Mostrar más</button>` : ''}` : h`<div class="empty"><p>${none}</p></div>`;
const NONE = 'Nada coincide con estos filtros. Quita alguno o mira un video con subtítulos en japonés.';
const gRow = (g, s) => h`<li class="${s ? '' : 'dim'}"><button class="open" data-g="${g.id}"><span class="j" lang="ja">${g.form}</span><span>${g.meaning}</span></button><span class="meta">${s?.n ? `vista ${count(s.n, 'vez', 'veces')}` : 'aún no vista'}</span>${lvBadge(g.level)}${starB('grammar', g.id, s?.fav)}</li>`;

/* ---------- Vistas ---------- */
const views = {
  letras(q) {
    const S = ctx.lyr || {};
    if (q && S.q !== q) setTimeout(() => lyrSearch(q));
    const row = (x, i) => { const id = 'lrclib:' + x.id, have = vOf(id);
      return h`<li><div class="g"><h3 lang="ja">${x.title}</h3><p><span lang="ja">${x.artist}</span>${x.album ? h` · <span lang="ja">${x.album}</span>` : ''} · ${clock(x.dur || 0)} · ${x.synced ? 'con tiempos' : 'sin tiempos'}</p></div>
        <span class="bar" style="margin:0">${have ? h`<a class="btn main" style="text-decoration:none" href="${href(have)}">Abrir</a>` : h`<button class="btn main" data-lys="${i}">Estudiar</button>`}<a class="btn" style="text-decoration:none" target="_blank" rel="noreferrer" href="${ytSearch(x)}">Escuchar en YouTube</a></span></li>`; };
    return h`<h1>Letras de canciones</h1><p class="sub">Busca una canción en japonés por título o artista (en japonés o en romaji). «Estudiar» guarda la letra en tu biblioteca con sus frases, palabras y gramática.</p>
      <form class="bar" id="lyf"><input type="search" id="lyq" value="${S.q || q || ''}" placeholder="Ej.: YOASOBI 夜に駆ける, Lemon 米津玄師" aria-label="Canción o artista" required><button class="btn main">Buscar</button></form>
      <p role="status" class="sub">${S.busy ? 'Buscando…' : S.err || (S.items ? `${count(S.items.length, 'letra en japonés', 'letras en japonés')}${S.other ? ` · oculté ${count(S.other, 'resultado', 'resultados')} en otros idiomas` : ''}` : '')}</p>
      ${S.items?.length ? h`<ul class="rows">${S.items.map(row)}</ul>` : S.items ? h`<div class="empty"><p>No encontré letras en japonés. Prueba con el nombre en japonés, solo el título, o el artista.</p></div>` : ''}`;
  },
  historial() {
    if (!V.length) return h`<h1>Historial</h1>${raw(welcome)}`;
    const k = F.hk || '', vs = V.filter(v => (!k || v.kind === k) && has(videoLabel(v)));
    const groups = [];
    for (const kind of Object.keys(KINDS)) {
      const of = vs.filter(v => v.kind === kind); if (!of.length) continue;
      const by = Map.groupBy(of, v => kind === 'anime' ? `${v.series || 'Anime'}${v.season != null ? `, Temporada ${v.season}` : ''}` : (kind === 'song' ? v.artist : v.channel) || v.site);
      groups.push(h`<h2>${KINDS[kind]} <small>${of.length}</small></h2>${F.group === 'no' ? vList(of) : [...by].map(([n, a]) => h`<h3>${n}</h3>${vList(kind === 'anime' ? a.sort((x, y) => x.episode - y.episode) : a)}`)}`);
    }
    return h`<h1>Historial</h1><p class="sub">Lo que has visto y escuchado. Entra para repasar sus frases y palabras.</p>
      <div class="bar"><input type="search" data-f="q" value="${F.q || ''}" placeholder="Buscar anime, canal, artista o título" aria-label="Buscar"><div class="chips">${Object.entries({ '': 'Todo', ...KINDS }).map(([v, t]) => h`<button class="chip" data-chip="hk" data-v="${v}" aria-pressed="${k === v}">${t}</button>`)}</div><span class="sp"></span>
      <select data-f="group" aria-label="Agrupar">${opt({ '': 'Por serie, canal o artista', no: 'Sin agrupar' }, F.group)}</select><div class="chips" role="group" aria-label="Forma de ver">${[['', '▦ Cuadrícula'], ['fila', '☰ Fila']].map(([v, t]) => h`<button class="chip" data-chip="view" data-v="${v}" aria-pressed="${(F.view || '') === v}">${t}</button>`)}</div></div>${groups.length ? groups : h`<div class="empty"><p>Nada coincide con la búsqueda.</p></div>`}`;
  },
  frases: () => h`<h1>Frases</h1><p class="sub">Todo lo que has leído u oído en japonés.</p>${filterBar({ phrases: true })}${list(phrases([...L]), l => lRow(l, true), NONE)}`,
  palabras: () => h`<h1>Palabras</h1><p class="sub">Las palabras que aparecieron en tus videos y canciones.</p>${filterBar()}${list(words(W.filter(w => w.n)), wRow, NONE)}`,
  diccionario() {
    const t = F.dic || 'gram', seen = new Map(GR.map(g => [g.id, g]));
    const tabs = h`<div class="tabs" role="tablist">${[['gram', 'Gramática'], ['voc', 'Vocabulario'], ['kan', 'Kanji'], ['all', 'Buscar en todo el diccionario']].map(([k, n]) => h`<button role="tab" data-chip="dic" data-v="${k}" aria-selected="${t === k}">${n}</button>`)}</div>`;
    let body = '';
    if (t === 'gram') {
      const gs = [...G.values()].filter(g => (!F.lv || F.lv === String(g.level)) && (F.gall || seen.has(g.id)) && has(g.form, g.meaning, g.note));
      body = h`<div class="bar"><input type="search" data-f="q" value="${F.q || ''}" placeholder="Buscar gramática" aria-label="Buscar"><div class="chips">${[5, 4, 3, 2, 1].map(n => h`<button class="chip" data-chip="lv" data-v="${n}" aria-pressed="${F.lv === String(n)}" aria-label="N${n}">${lvBadge(n)}</button>`)}</div><button class="chip" data-chip="gall" data-v="1" aria-pressed="${!!F.gall}">Incluir la que aún no veo</button></div><p class="sub">${seen.size} de ${G.size} formas vistas en tu contenido.</p>${gs.length ? h`<ul class="rows">${gs.map(g => gRow(g, seen.get(g.id)))}</ul>` : h`<div class="empty"><p>Todavía no hay gramática aquí. Se agrega sola mientras ves videos.</p></div>`}`;
    } else if (t === 'voc') body = h`${filterBar()}${list(words([...W]), wRow, NONE)}`;
    else if (t === 'kan') { body = h`<div class="bar"><div class="chips">${[5, 4, 3, 2, 1].map(n => h`<button class="chip" data-chip="lv" data-v="${n}" aria-pressed="${F.lv === String(n)}" aria-label="N${n}">${lvBadge(n)}</button>`)}</div></div><div id="kan"><p class="sub">Cargando kanji…</p></div>`; kanjiView(); }
    else { body = h`<div class="bar"><input type="search" id="dicq" placeholder="Palabra en japonés, romaji o español" aria-label="Buscar en el diccionario" value="${ctx.dq || ''}"></div><div id="dicr">${ctx.dr || h`<p class="sub">Más de 100.000 palabras. La búsqueda en español cubre el vocabulario básico; en japonés o romaji, todo.</p>`}</div>`; }
    return h`<h1>Diccionario</h1><p class="sub">Todo lo aprendido hasta ahora, reunido en un solo lugar.</p>${tabs}${body}`;
  },
  favoritos() {
    const w = W.filter(x => x.fav), l = L.filter(x => x.fav), g = GR.filter(x => x.fav);
    return h`<h1>Favoritos</h1><p class="sub">Lo que marcaste con la estrella.</p>${w.length + l.length + g.length ? '' : h`<div class="empty"><p>Aún no tienes favoritos. Toca ☆ junto a una palabra, frase o forma gramatical.</p></div>`}
      ${w.length ? h`<h2>Palabras <small>${w.length}</small></h2>${list(w, wRow, '')}` : ''}${l.length ? h`<h2>Frases <small>${l.length}</small></h2>${list(l, x => lRow(x, true), '')}` : ''}${g.length ? h`<h2>Gramática <small>${g.length}</small></h2><ul class="rows">${g.map(x => gRow(G.get(x.id), x))}</ul>` : ''}`;
  },
  ayuda(id) { setTimeout(() => { settingsPanel($('#set')); $('#keys').innerHTML = shortcutsHelp(); updView(); if (id === 'act') $('#act').scrollIntoView(); }); return raw(`<h1>Ayuda y ajustes</h1><h2 id="act">Actualizaciones</h2><div id="upd" class="empty"></div>${help}<h2>Ajustes de los subtítulos</h2><div id="set" class="empty"></div>`); },
  ver(id) {
    const v = vOf(id); if (!v) return h`<div class="empty"><p>Este contenido ya no está en el historial.</p><a href="#historial">Volver al historial</a></div>`;
    F.vid = ''; const tab = ctx.vt || 'res', ls = L.filter(l => l.vid === id), ws = W.filter(w => w.vids?.[id]), gs = GR.filter(g => g.vids?.[id]);
    const sib = v.kind === 'anime' ? V.filter(x => x.kind === 'anime' && x.series === v.series).sort((a, b) => a.season - b.season || a.episode - b.episode) : [], i = sib.indexOf(v);
    const st = x => h`<a href="${href(x)}">${x === sib[i - 1] ? '◀ ' : ''}Capítulo ${x.episode}${x.title ? ` ${x.title}` : ''}${x === sib[i + 1] ? ' ▶' : ''}</a>`;
    return h`<div class="head">${thumb(v)}<div><h1>${videoLabel(v)}</h1><p class="sub">${KINDS[v.kind]} en ${v.site}, visto el ${day(v.seen)}</p>
      <div class="bar"><a class="btn main" style="text-decoration:none" href="${/^https?:/.test(v.url) ? v.url : '#'}" target="_blank" rel="noreferrer">Volver a ver</a><button class="btn" data-review>Repasar todo</button><button class="btn" data-srt="${id}">Descargar subtítulos (.srt)</button><button class="btn" data-edit="${id}">Editar datos</button><button class="btn" data-del="${id}">Eliminar</button></div>
      ${sib.length > 1 ? h`<div class="station">${sib[i - 1] ? st(sib[i - 1]) : h`<span></span>`}${sib[i + 1] ? st(sib[i + 1]) : h`<span></span>`}</div>` : ''}</div></div>
      <div class="tabs" role="tablist">${[['res', 'Resumen'], ['frases', `Frases (${ls.length})`], ['palabras', `Palabras (${ws.length})`], ['gram', `Gramática (${gs.length})`]].map(([k, n]) => h`<button role="tab" data-vt="${k}" aria-selected="${tab === k}">${n}</button>`)}</div>
      ${tab === 'res' ? (ls.length ? h`<p class="sub">${count(ls.length, 'frase', 'frases')} · ${count(ws.length, 'palabra distinta', 'palabras distintas')} · ${count(ws.filter(w => Object.keys(w.vids).length === 1).length, 'nueva', 'nuevas')} en este contenido</p>
        <h2>Palabras que más se dicen</h2><ul class="rows">${ws.sort((a, b) => b.vids[id] - a.vids[id] || (a.rank || 1e6) - (b.rank || 1e6)).slice(0, 25).map(w => wRow({ ...w, n: w.vids[id] }))}</ul>
        ${gs.length ? h`<h2>Gramática que más se usa</h2><ul class="rows">${gs.sort((a, b) => b.vids[id] - a.vids[id]).slice(0, 12).map(g => gRow(G.get(g.id), { ...g, n: g.vids[id] }))}</ul>` : ''}`
        : h`<div class="empty"><p>Todavía no hay nada guardado de este contenido. En el reproductor, el botón あ tiene «Estudiar el capítulo completo».</p></div>`) : tab === 'gram' ? h`<ul class="rows">${gs.map(g => gRow(G.get(g.id), g))}</ul>` : tab === 'frases' ? h`${filterBar({ video: false, phrases: true })}${list(phrases(F.psort ? ls : ls.sort((a, b) => a.t - b.t)), l => lRow(l), NONE)}` : h`${filterBar({ video: false })}${list(words(ws), wRow, NONE)}`}`;
  },
  repaso() {
    const R = ctx.rev; if (!R?.items.length) { location.hash = '#historial'; return ''; }
    if (R.i >= R.items.length) return h`<div class="rev"><h1>Repaso terminado</h1><p class="sub">${R.ok} de ${R.items.length} las recordaste.</p>${R.bad.length ? h`<button class="btn main" data-rev="again">Repetir las ${R.bad.length} que faltan</button> ` : ''}<button class="btn" data-rev="exit">Volver</button></div>`;
    const x = R.items[R.i];
    return h`<div class="rev"><p class="sub">${R.i + 1} de ${R.items.length}</p><div class="cardf"><p class="q" lang="ja">${x.ja || x.w}</p>${R.open ? h`<div id="ans">Cargando…</div>` : ''}</div>${R.open ? h`<button class="btn" data-rev="no">No la recordé</button> <button class="btn main" data-rev="yes">La recordé</button>` : h`<button class="btn" data-say="${x.ja || x.w}">🔊 Escuchar</button> <button class="btn main" data-rev="open">Ver respuesta</button>`}</div>`;
  },
};
const welcome = `<div class="empty"><h2>Todavía no hay nada aquí</h2><p>Abre un anime, un video o una canción en japonés. Kotoba mostrará el texto con su traducción y guardará cada frase en esta página.</p><p><a href="#ayuda">Ver cómo funciona</a></p></div>`;
const help = `<div class="help"><h2>De dónde sale el japonés</h2><ul><li><strong>YouTube:</strong> se cargan solos los subtítulos en japonés del video, también los automáticos.</li><li><strong>Otros sitios:</strong> si el reproductor ofrece subtítulos en japonés, actívalos y Kotoba los leerá. También puedes arrastrar un archivo .srt, .vtt o .ass sobre el video.</li><li><strong>Sin subtítulos en japonés:</strong> abre el icono de Kotoba en la barra de ${BROWSER} y pulsa «Escuchar el audio en japonés». La primera vez se descarga un modelo de voz que luego funciona en tu equipo. Lo transcrito queda sincronizado para la próxima vez que lo veas.</li><li><strong>Páginas en japonés:</strong> en el icono de Kotoba pulsa «Leer esta página» (o Alt+R) y haz clic en cualquier palabra. Alt+clic funciona siempre, también sobre enlaces.</li><li><strong>Canciones:</strong> en YouTube, YouTube Music, Spotify y Apple Music (versiones web) se busca la letra sincronizada. También acepta archivos .lrc.</li></ul><h2>En el reproductor</h2><ul><li>Pasa el mouse por una palabra para ver su significado. Haz clic en ella para la ficha, o en el fondo del subtítulo para el desglose de la frase.</li><li>Arrastra el subtítulo para subirlo o bajarlo. El botón あ abre tamaños, posición y sincronía.</li><li>Los carteles se traducen en vivo mientras el video avanza (se puede apagar en los ajustes). «Leer una zona» o el botón del icono te deja marcar con el mouse cualquier parte de la pantalla. Si un texto salió mal leído, corrígelo con ✎.</li><li>Selecciona cualquier texto japonés con el mouse y pulsa «Analizar selección».</li><li>Cuando hay subtítulos o letra, todo el capítulo o la canción se guarda al empezar; lo que escuches, leas o selecciones se va sumando.</li><li>«Leer carteles» traduce letreros, chats, teléfonos y nombres que aparezcan en pantalla.</li></ul><h2>Estudiar y Anki</h2><ul><li>Cada capítulo tiene un Resumen con sus palabras y gramática más repetidas, y «Repasar todo».</li><li>En Palabras, Frases, Favoritos o un capítulo: «Crear cartas de Anki» con lo que estás viendo o lo que seleccionaste.</li></ul><h2>Atajos de teclado y mouse</h2><div id="keys"></div><h2>Privacidad</h2><p>El historial, la voz y la lectura de carteles se quedan en tu equipo. Las frases se envían a Google Traductor para traducirlas, y el nombre de la canción a LRCLIB para buscar su letra.</p><p class="sub">Datos: JMdict y KANJIDIC2 (EDRDG, CC BY-SA 4.0), listas JLPT de tanos.co.uk, frecuencias de FrequencyWords, PP-OCRv5 (Apache 2.0). El JLPT no publica listas oficiales: los niveles son estimaciones de la comunidad.</p></div>`;

let kanT = 0;
async function kanjiView() {
  const me = ++kanT, n = new Map(); for (const w of W) for (const c of new Set(w.w)) if (/[一-龯]/.test(c)) n.set(c, (n.get(c) || 0) + w.n);
  const ks = n.size ? await call('kanji', { text: [...n.keys()].join('') }).catch(e => ({ e })) : [];
  if (me !== kanT || !$('#kan')) return;
  if (ks.e) { $('#kan').innerHTML = h`<p class="warn">${ks.e.message}</p>`; return; }
  const o = ks.filter(k => !F.lv || String(k.lv) === F.lv).sort((a, b) => n.get(b.c) - n.get(a.c));
  $('#kan').innerHTML = o.length ? h`<ul class="rows">${o.map(k => h`<li><span class="j" lang="ja" style="font-size:34px;min-width:44px">${k.c}</span><div class="g">${meaning(k)}<p lang="ja">${[k.on, k.kun].filter(Boolean).join(' · ')}</p></div><span class="meta">${k.strokes} trazos</span>${lvBadge(k.lv)}</li>`)}</ul>` : h`<div class="empty"><p>Aún no hay kanji de este nivel en tu contenido.</p></div>`;
}

/* ---------- Detalle ---------- */
function openDlg(title, body, tools = '') {
  dlg.className = document.body.className; dlg.innerHTML = h`<div class="hd"><strong>${title}</strong>${tools}<button class="ico" data-close aria-label="Cerrar">✕</button></div><div class="in">${body}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
const say = t => h`<button class="ico" data-say="${t}" aria-label="Escuchar">🔊</button>`;
async function wordDlg(k) {
  openDlg('Palabra', 'Cargando…');
  try {
    const e = await call('word', { k }), sv = W.find(w => w.k === e.k), ls = L.filter(l => l.words.includes(e.k));
    openDlg('Palabra', h`${wordCard(e)}${ls.length ? h`<h3>Dónde apareció</h3><ul class="rows">${ls.slice(0, 40).map(l => lRow(l, true))}</ul>` : ''}`, h`${say(e.w)}${starB('words', e.k, sv?.fav)}`);
  } catch (x) { openDlg('Palabra', h`<p class="warn">${x.message}</p>`); }
}
async function lineDlg(id) {
  const l = L.find(x => x.id === id), v = vOf(l.vid); openDlg('Frase', 'Analizando…');
  try { const a = await call('analyze', { text: l.ja, full: true }); if (l.es) a.es = l.es; openDlg('Frase', h`${breakdown(a)}${v ? h`<h3>Origen</h3><p>${videoLabel(v)} <button class="time" data-go="${id}">${clock(l.t)}</button></p>` : ''}`, h`${say(l.ja)}${starB('lines', id, l.fav)}`); } catch (x) { openDlg('Frase', h`<p class="warn">${x.message}</p>`); }
}
function gramDlg(id) {
  const g = G.get(id), ls = L.filter(l => l.grammar?.includes(id));
  openDlg('Gramática', h`<div class="bd"><p class="bd-ja" lang="ja">${g.form}</p><p class="bd-es">${g.meaning}</p><p>${g.note}</p><h3>Ejemplo</h3><p class="j" lang="ja">${g.ja}</p><p>${g.es}</p></div>${ls.length ? h`<h2>En tu contenido</h2><ul class="rows">${ls.slice(0, 40).map(l => lRow(l, true))}</ul>` : ''}`, h`${say(g.ja)}${starB('grammar', id, GR.find(x => x.id === id)?.fav)}`);
}
function editDlg(id) {
  const v = vOf(id), f = (n, t, ty = 'text') => h`<label>${t}<input name="${n}" type="${ty}" value="${v[n] ?? ''}"></label>`;
  openDlg('Editar datos', h`<form class="ed"><label>Tipo<select name="kind">${opt({ anime: 'Anime', video: 'Video', song: 'Canción', web: 'Página web' }, v.kind)}</select></label>${f('series', 'Anime')}${f('season', 'Temporada', 'number')}${f('episode', 'Capítulo', 'number')}${f('title', 'Nombre del capítulo, video o canción')}${f('channel', 'Canal o youtuber')}${f('artist', 'Artista')}<button class="btn main">Guardar</button></form>`);
  dlg.querySelector('form').onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); for (const k of ['season', 'episode']) d[k] = d[k] === '' ? null : +d[k]; await db.patch('videos', id, { ...d, edited: true }); dlg.close(); await refresh(); render(); };
}
async function go(id) { const l = L.find(x => x.id === id), v = vOf(l?.vid); if (!v || !/^https?:/.test(v.url)) return; await chrome.storage.local.set({ seek: { id: v.id, t: l.t, at: Date.now() } }); chrome.tabs.create({ url: v.url }); }
async function review(items) { ctx.rev = { items, i: 0, ok: 0, bad: [], open: false, back: location.hash }; sel.clear(); drawSel(); location.hash === '#repaso' ? render() : location.hash = '#repaso'; }
async function answer() {
  const R = ctx.rev, x = R.items[R.i];
  try { const b = x.ja ? await call('analyze', { text: x.ja, full: true }).then(a => { if (x.es) a.es = x.es; return breakdown(a); }) : wordCard(await call('word', { k: x.k })); if ($('#ans') && R.items[R.i] === x) $('#ans').innerHTML = b; } catch (e) { if ($('#ans')) $('#ans').textContent = e.message; }
}

/* ---------- Letras ---------- */
const ytSearch = x => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${x.artist} ${x.title}`);
async function lyrSearch(q) {
  ctx.lyr = { q, busy: true }; render();
  try { ctx.lyr = { q, ...(await call('lyricsSearch', { q })) }; } catch (e) { ctx.lyr = { q, err: 'No se pudo buscar. ' + e.message }; }
  if (view === 'letras') render();
}
async function lyrStudy(x, b) {
  b.disabled = true; b.textContent = 'Guardando…';
  const lines = x.synced ? parseSubs(x.text).map(c => ({ ja: c.text, es: '', t: c.t, end: c.end, kind: 'lyric' }))
    : x.text.split('\n').map(s => s.trim()).filter(Boolean).map(ja => ({ ja, es: '', t: 0, end: 0, kind: 'lyric' }));
  const video = { id: 'lrclib:' + x.id, kind: 'song', title: x.title, artist: x.artist, album: x.album, dur: x.dur, site: 'LRCLIB', url: ytSearch(x) };
  try { await call('saveAll', { video, lines }); await refresh(); location.hash = href(video); }
  catch (e) { b.disabled = false; b.textContent = 'Estudiar'; alert('No se pudo guardar la letra. ' + e.message); }
}

/* ---------- Actualizaciones ---------- */
async function updView(msg) {
  const box = $('#upd'); if (!box) return;
  const mine = chrome.runtime.getManifest().version, { upd } = await chrome.storage.local.get('upd'), dir = await savedFolder();
  const fresh = upd?.latest && cmp(upd.latest, mine) > 0;
  box.innerHTML = h`<p>Versión instalada: <b>${mine}</b>${upd?.latest ? h` · en GitHub: <b>${upd.latest}</b>` : ''}${fresh ? h` · <b style="color:var(--signal)">hay una versión nueva</b>` : upd?.latest ? ' · estás al día' : ''}</p>
    <p class="sub">${dir ? `Carpeta de Kotoba: «${dir.name}».` : 'La primera vez que actualices te pediré elegir la carpeta de Kotoba (la que cargaste en la página de extensiones). Si te ofrece «Permitir en cada visita», elígelo para que las actualizaciones automáticas funcionen.'}</p>
    <div class="bar"><button class="btn ${fresh ? 'main' : ''}" data-upd="go">${fresh ? 'Actualizar ahora' : 'Reinstalar la última versión'}</button><button class="btn" data-upd="check">Buscar actualización</button>${dir ? h`<button class="btn" data-upd="pick">Cambiar carpeta</button>` : ''}<a class="btn" style="text-decoration:none" target="_blank" rel="noreferrer" href="https://github.com/${REPO}">Ver en GitHub</a></div>
    <p id="updst" role="status">${msg || ''}</p>`;
}
async function updAct(a) {
  const st = m => { const p = $('#updst'); if (p) p.textContent = m; };
  try {
    if (a === 'check') { st('Buscando…'); const v = await latest(); await chrome.storage.local.set({ upd: { latest: v, at: Date.now() } }); return updView(cmp(v, chrome.runtime.getManifest().version) > 0 ? `La versión ${v} está disponible.` : 'Ya tienes la última versión.'); }
    if (a === 'pick') { await pickFolder(); return updView('Carpeta guardada.'); }
    let dir = await savedFolder();
    if (!dir) dir = await pickFolder();
    if (!(await canWrite(dir, true))) throw new Error('Sin permiso para escribir en la carpeta de Kotoba. Vuelve a intentarlo y acepta el permiso.');
    await apply(dir, st); setTimeout(() => chrome.runtime.reload(), 500);
  } catch (e) { st(e.name === 'AbortError' ? 'Cancelado: no se eligió ninguna carpeta.' : e.message); }
}

/* ---------- Subtítulos ---------- */
async function srtDlg(id) {
  const jid = (await db.get('cues', id))?.jimakuId;
  const v = vOf(id), ls = L.filter(l => l.vid === id && ['sub', 'lyric', 'audio'].includes(l.kind) && l.end > 0).sort((a, b) => a.t - b.t);
  if (!ls.length) return openDlg('Descargar subtítulos', h`<div class="empty"><p>Este contenido todavía no tiene frases con tiempo. Se guardan al verlo con subtítulos o al transcribir el audio.</p></div>`);
  const heard = ls.filter(l => l.kind === 'audio').length;
  openDlg('Descargar subtítulos', h`<div class="bd"><p>${count(ls.length, 'frase', 'frases')} con su tiempo${heard ? `, ${heard} de ellas transcritas del audio` : ''}. El archivo sirve en VLC, mpv, otros reproductores o para cargarlo de nuevo en Kotoba.</p>
    <div class="bar"><button class="btn main" data-srtgo="ja">Solo japonés</button><button class="btn" data-srtgo="both">Japonés y español</button></div>
    ${heard ? h`<p class="sub">Las frases transcritas pueden tener errores: corrígelas con ✎ antes de descargar.</p>` : ''}
    ${v.kind === 'anime' ? h`<h3>Compartir en Jimaku</h3><p>Así otras personas pueden usarlos con Kotoba o cualquier reproductor. Descarga primero «Solo japonés», entra con tu cuenta y súbelo en la página del anime. ${heard ? 'Indica en la descripción que es una transcripción automática (Whisper) y revisa las reglas de Jimaku sobre ese tipo de subtítulos.' : ''}</p>
      <div class="bar"><button class="btn main" data-jup>Subir a Jimaku</button><a class="btn" style="text-decoration:none" target="_blank" rel="noreferrer" href="${jid ? `https://jimaku.cc/entry/${jid}` : `https://jimaku.cc/?query=${encodeURIComponent(v.series || '')}`}">Abrir ${v.series || 'el anime'} en Jimaku</a></div><p id="jupst" role="status"></p>` : ''}</div>`);
  const up = dlg.querySelector('[data-jup]');
  if (up) up.onclick = async () => {
    const st = $('#jupst'), { jimakuKey: key } = await getSettings();
    if (!key) { st.textContent = 'Primero agrega tu clave de Jimaku en «Ayuda y ajustes».'; return; }
    const pad = n => String(n ?? 0).padStart(2, '0'), fname = `${(v.series || 'anime').replace(/[\\/:*?"<>|]+/g, ' ').trim()} - ${pad(v.episode)} [Kotoba${heard ? ' Whisper' : ''}].ja.srt`;
    if (!confirm(`Se subirá «${fname}» (${count(ls.length, 'frase', 'frases')}) a Jimaku, donde quedará público para cualquier persona. ¿Continuar?`)) return;
    up.disabled = true; st.textContent = 'Subiendo…';
    try {
      let id = jid; if (!id) { const r = await call('jimaku', { key, series: v.series, season: v.season, episode: v.episode }); id = r.id; }
      if (!id) throw new Error(`No encontré «${v.series}» en Jimaku. Créalo o súbelo desde jimaku.cc.`);
      await call('jimakuUpload', { key, id, name: fname, text: toSrt(ls, false) });
      st.textContent = `Listo: «${fname}» quedó publicado en Jimaku.`;
    } catch (x) {
      st.textContent = x.message === 'manual' ? 'Jimaku no acepta subidas desde la extensión. Descarga «Solo japonés» y súbelo con el botón «Abrir en Jimaku».' : x.message;
    } finally { up.disabled = false; }
  };
  dlg.querySelectorAll('[data-srtgo]').forEach(b => { b.onclick = () => {
    const a = document.createElement('a'), name = videoLabel(v).replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'kotoba';
    a.href = URL.createObjectURL(new Blob([toSrt(ls, b.dataset.srtgo === 'both')], { type: 'text/plain' })); a.download = `${name}${b.dataset.srtgo === 'both' ? ' ja-es' : ' ja'}.srt`; a.click();
  }; });
}

/* ---------- Anki ---------- */
async function notesOf(items) {
  const out = [];
  for (const x of items) {
    if (x.k) { const l = L.find(y => y.words.includes(x.k)); out.push(noteFields({ ...x, ex: l && { ja: l.ja, es: l.es, src: vOf(l.vid) ? videoLabel(vOf(l.vid)) : '' } })); }
    else { const a = await call('analyze', { text: x.ja }).catch(() => null); out.push(noteFields({ ...x, reading: a?.words.map(w => w.punct ? w.s : w.r || w.s).join(''), src: vOf(x.vid) ? videoLabel(vOf(x.vid)) : '', lv: x.lv < 6 ? x.lv : 0 })); }
  }
  return out;
}
function ankiDlg(items) {
  if (!items?.length) return;
  const nw = items.filter(x => x.k).length;
  openDlg('Crear cartas de Anki', h`<div class="bd"><p>${count(items.length, 'carta', 'cartas')}: ${count(nw, 'palabra', 'palabras')} y ${count(items.length - nw, 'frase', 'frases')}. Cada carta trae lectura, significado, un ejemplo de tus videos y el sonido.</p>
    <form class="ed"><label>Mazo<input name="deck" value="${localStorage.deck || 'Kotoba'}"></label>
    <button class="btn main" name="go" value="send">Enviar a Anki</button><small class="sub">Necesita Anki abierto con el complemento AnkiConnect (código 2055492159). La primera vez Anki pedirá permiso.</small>
    <button class="btn" name="go" value="file">Descargar archivo para importar</button><small class="sub">En Anki: Archivo → Importar. Sirve también en AnkiDroid y AnkiMobile, sin complementos (este archivo no lleva sonido).</small></form><p id="ankist" role="status"></p></div>`);
  const f = dlg.querySelector('form'), st = $('#ankist');
  f.onsubmit = async e => {
    e.preventDefault(); const deck = f.deck.value.trim() || 'Kotoba'; localStorage.deck = deck; f.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try {
      st.textContent = 'Preparando las cartas…'; const notes = await notesOf(items);
      if (e.submitter.value === 'file') {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ankiFile(notes, deck)], { type: 'text/plain' })); a.download = `kotoba-${deck.replace(/[^\p{L}\p{N} _-]/gu, '')}.txt`; a.click();
        st.textContent = `Archivo listo con ${count(notes.length, 'carta', 'cartas')}.`;
      } else {
        const r = await sendToAnki(notes, deck, (i, n) => { st.textContent = `Enviando a Anki: ${i} de ${n}…`; });
        st.textContent = `Listo: ${count(r.added, 'carta nueva', 'cartas nuevas')} en el mazo «${deck}»${r.dup ? `; ${count(r.dup, 'ya estaba', 'ya estaban')}` : ''}.`;
      }
    } catch (x) { st.textContent = x.message; } finally { f.querySelectorAll('button').forEach(b => { b.disabled = false; }); }
  };
}

/* ---------- Eventos ---------- */
function render(focus) {
  ctx.listed = [];
  const [v, id] = location.hash.slice(1).split('/'); view = views[v] ? v : 'historial';
  $('nav').innerHTML = h`${TABS.map(([k, t]) => h`<a href="#${k}" ${raw(view === k || (view === 'ver' && k === 'historial') ? 'aria-current="page"' : '')}>${t}</a>`)}`;
  const a = document.activeElement, key = a?.dataset?.f || a?.id, at = a?.selectionStart;
  main.innerHTML = views[view](id && decodeURIComponent(id));
  if (view === 'repaso' && ctx.rev?.open) answer();
  if (key && !focus) { const n = main.querySelector(`[data-f="${key}"]`) || (key === 'dicq' && $('#dicq')); if (n) { n.focus(); if (n.type === 'search') n.setSelectionRange(at, at); } }
  document.querySelectorAll('.th img').forEach(i => { i.onerror = () => i.remove(); });
}
function drawSel() { const s = $('#sel'); s.hidden = !sel.size; s.innerHTML = h`${count(sel.size, 'seleccionada', 'seleccionadas')}<button class="btn main" data-revsel>Repasar</button><button class="btn" data-ankisel>Crear cartas de Anki</button><button class="btn" data-clear>Quitar selección</button>`; }
document.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-close]'); if (!b) { if (e.target === dlg) dlg.close(); return; }
  const d = b.dataset;
  if (d.chip) { const on = ['dic', 'view', 'hk'].includes(d.chip) ? d.v : F[d.chip] === d.v ? '' : d.v; keep({ [d.chip]: on, ...(d.chip === 'dic' ? { q: '' } : {}) }); shown = 60; render(); }
  else if (d.vt) { ctx.vt = d.vt; shown = 60; render(); } else if (d.w || d.word) wordDlg(d.w || d.word); else if (d.l) lineDlg(d.l); else if (d.g) gramDlg(d.g);
  else if (d.lys) lyrStudy(ctx.lyr.items[d.lys], b);
  else if (d.upd) updAct(d.upd);
  else if (d.srt) srtDlg(d.srt);
  else if (d.go) go(d.go); else if (d.say) speak(d.say); else if ('close' in d) dlg.close(); else if (d.edit) editDlg(d.edit);
  else if (d.fav) { const on = await toggleFav(b); await refresh(); document.querySelectorAll('[data-fav]').forEach(x => { if (x.dataset.id === d.id && x.dataset.fav === d.fav) setStar(x, on); }); if (view === 'favoritos' && !dlg.open) render(); }
  else if (d.del) { if (confirm('¿Eliminar este contenido y sus frases del historial? No se puede deshacer.')) { await db.removeVideo(d.del); await refresh(); location.hash = '#historial'; } }
  else if ('more' in d) { shown += 100; render(); } else if ('selall' in d) { main.querySelectorAll('[data-sel]').forEach(c => pick(c, true)); drawSel(); }
  else if ('review' in d) { const id = decodeURIComponent(location.hash.split('/')[1]); review(ctx.vt === 'palabras' ? W.filter(w => w.vids?.[id]) : L.filter(l => l.vid === id).sort((a, b) => a.t - b.t)); }
  else if (d.ankiall) ankiDlg(ctx.listed[d.ankiall]); else if ('ankisel' in d) ankiDlg([...sel.values()].filter(Boolean));
  else if ('revsel' in d) review([...sel.values()].filter(Boolean)); else if ('clear' in d) { sel.clear(); drawSel(); render(); }
  else if (d.rev) { const R = ctx.rev; if (d.rev === 'open') R.open = true; else if (d.rev === 'exit') return void (location.hash = R.back === '#repaso' ? '#historial' : R.back); else if (d.rev === 'again') return review(R.bad); else { d.rev === 'yes' ? R.ok++ : R.bad.push(R.items[R.i]); R.i++; R.open = false; } render(); }
  else if (b.id === 'theme') { const on = !document.body.classList.contains('dark'); document.body.classList.toggle('dark', on); setSettings({ theme: on ? 'dark' : 'light' }); }
});
function pick(c, on) { c.checked = on; const { sel: t, id } = c.dataset; on ? sel.set(t + id, t === 'w' ? W.find(w => w.k === id) : L.find(l => l.id === id)) : sel.delete(t + id); }
document.addEventListener('submit', e => { if (e.target.id !== 'lyf') return; e.preventDefault(); const q = $('#lyq').value.trim(); if (q) location.hash = '#letras/' + encodeURIComponent(q); });
document.addEventListener('change', e => { if (e.target.dataset.sel) { pick(e.target, e.target.checked); drawSel(); } });
let tmr;
main.addEventListener('input', e => {
  const f = e.target.dataset.f; if (f) { keep({ [f]: e.target.value }); shown = 60; clearTimeout(tmr); tmr = setTimeout(render, e.target.type === 'search' ? 180 : 0); }
  if (e.target.id === 'dicq') { clearTimeout(tmr); const q = ctx.dq = e.target.value; tmr = setTimeout(async () => { try { const r = await call('search', { q }); if (ctx.dq !== q || !$('#dicr')) return; ctx.dr = r.length ? h`<ul class="rows">${r.map(x => { const s = W.find(w => w.k === x.k); return h`<li><button class="open" data-w="${x.k}"><span class="j" lang="ja">${x.w}<small>${x.r[0]} · ${romaji(x.r[0])}</small></span><span>${meaning(x).split('; ').slice(0, 3).join('; ')}</span></button><span class="meta">${freqBand(x.rank)}</span>${lvBadge(x.lv)}${starB('words', x.k, s?.fav)}</li>`; })}</ul>` : h`<p class="sub">Sin resultados para «${q}».</p>`; $('#dicr').innerHTML = ctx.dr; } catch (x) { $('#dicr').textContent = x.message; } }, 250); }
});
dlg.addEventListener('close', () => { if (view === 'favoritos') render(); });
addEventListener('hashchange', async () => { await refresh(); shown = 60; if (dlg.open) dlg.close(); keep({ q: '', sc: '', lv: '', freq: '', src: '', vid: '' }); render(true); scrollTo(0, 0); });
addEventListener('focus', async () => { const n = L.length, m = V.length; await refresh(); if ((L.length !== n || V.length !== m) && !dlg.open && view !== 'repaso') render(); });
document.body.classList.toggle('dark', isDark(await getSettings()));
chrome.storage.onChanged.addListener(c => { if (c.settings) document.body.classList.toggle('dark', isDark({ theme: 'dark', ...c.settings.newValue })); });
await refresh(); render(true);
