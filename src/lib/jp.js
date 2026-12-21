// Utilidades de japonés puras (sin navegador): kana, romaji, furigana y agrupación de tokens.
export const toHira = s => (s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
export const hasKanji = s => /[一-龯々㐀-䶵〆]/.test(s);
export const hasKana = s => /[ぁ-んァ-ヶ]/.test(s);
export const isJa = s => hasKana(s) || hasKanji(s);
/** 'kanji' | 'katakana' | 'hiragana' */
export const scriptOf = s => hasKanji(s) ? 'kanji' : /[ァ-ヶ]/.test(s) ? 'katakana' : 'hiragana';

const R = {};
'あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ゔvu ぁa ぃi ぅu ぇe ぉo ゃya ゅyu ょyo'
  .split(' ').forEach(x => { R[x[0]] = x.slice(1); });
export function romaji(kana) {
  const h = toHira(kana); let o = '';
  for (let i = 0; i < h.length; i++) {
    const c = h[i], n = h[i + 1];
    if (c === 'っ') { const r = R[n] || ''; o += r.startsWith('ch') ? 't' : (r[0] || ''); continue; }
    if (c === 'ー') { o += o.slice(-1); continue; }
    let r = R[c];
    if (r === undefined) { o += c; continue; }
    if (n && 'ゃゅょ'.includes(n) && r.endsWith('i')) { const y = R[n]; r = r.slice(0, -1) + (/(sh|ch|j)$/.test(r.slice(0, -1)) ? y.slice(1) : y); i++; }
    else if (n && 'ぁぃぅぇぉ'.includes(n) && /[ふてでゔうつしじち]/.test(c)) { r = (c === 'う' ? 'w' : r.replace(/[aiueo]$/, '')) + R[n]; i++; }
    o += r;
  }
  return o;
}

/** Furigana: [[texto, lectura|'']] alineando los tramos de kanji con la lectura. */
export function furigana(surface, reading) {
  const rd = toHira(reading);
  if (!hasKanji(surface) || !rd) return [[surface, '']];
  const runs = surface.match(/[一-龯々㐀-䶵〆0-9０-９ヶ]+|[^一-龯々㐀-䶵〆0-9０-９ヶ]+/g);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp('^' + runs.map(r => hasKanji(r) || /[0-9０-９]/.test(r) ? '(.+?)' : esc(toHira(r))).join('') + '$').exec(rd);
  if (!m) return [[surface, rd]];
  let k = 1;
  return runs.map(r => hasKanji(r) || /[0-9０-９]/.test(r) ? [r, m[k++]] : [r, '']);
}

const POS = { 動詞: 'verbo', 形容詞: 'adjetivo -i', 名詞: 'sustantivo', 助詞: 'partícula', 助動詞: 'auxiliar', 副詞: 'adverbio', 連体詞: 'determinante', 接続詞: 'conjunción', 感動詞: 'interjección', 接頭詞: 'prefijo', フィラー: 'muletilla' };
function posName(t) {
  if (t.pos === '名詞') {
    const d = t.pos_detail_1, e = t.pos_detail_2;
    if (d === '固有名詞') return e === '人名' ? 'nombre de persona' : e === '地域' ? 'nombre de lugar' : 'nombre propio';
    if (d === '代名詞') return 'pronombre';
    if (d === '形容動詞語幹') return 'adjetivo -na';
    if (d === '数') return 'número';
    if (d === '接尾') return 'sufijo';
    if (d === '副詞可能') return 'sustantivo de tiempo';
    if (d === 'サ変接続') return 'sustantivo (verbo con する)';
  }
  return POS[t.pos] || 'expresión';
}
// Qué aporta cada auxiliar dentro de un verbo conjugado.
const AUX = { ます: 'cortés', た: 'pasado', だ: 'pasado', ない: 'negativo', ん: 'negativo', ぬ: 'negativo (arcaico)', たい: 'querer hacer', れる: 'pasiva o potencial', られる: 'pasiva o potencial', せる: 'causativo', させる: 'causativo', て: 'conexión -te', で: 'conexión -te', ば: 'condicional', う: 'propuesta o intención', よう: 'propuesta o intención', いる: 'acción en curso o estado', てる: 'acción en curso', でる: 'acción en curso', しまう: 'por completo / lamentablemente', ちゃう: 'por completo / lamentablemente', じゃう: 'por completo / lamentablemente', おく: 'de antemano', とく: 'de antemano', みる: 'probar a', くれる: 'favor hacia mí', もらう: 'recibir un favor', あげる: 'favor hacia otro', やる: 'hacer por alguien', くる: 'venir a / empezar a', 来る: 'venir a / empezar a', いく: 'ir …-ando', 行く: 'ir …-ando', ある: 'estado resultante', すぎる: 'demasiado', 過ぎる: 'demasiado', なさる: 'orden suave', くださる: 'por favor', ちゃ: 'si… (contracción)', ながら: 'mientras', たり: 'entre otras cosas', たら: 'si / cuando', らしい: 'al parecer', やがる: 'desprecio', まい: 'negación de intención', そう: 'parece que' };
const FORM = { 命令: 'imperativo', 仮定: 'condicional' };

const isPunct = t => t.pos === '記号' || /^[\s\p{P}\p{S}ー〜～]+$/u.test(t.surface_form);
const base = t => t.basic_form && t.basic_form !== '*' ? t.basic_form : t.surface_form;

/** Agrupa tokens de kuromoji en palabras para enseñar. inDict(texto) permite unir expresiones. */
export function groupTokens(tokens, inDict = () => false) {
  const out = []; let i = 0;
  const read = t => toHira(t.reading && t.reading !== '*' ? t.reading : hasKanji(t.surface_form) ? '' : t.surface_form);
  while (i < tokens.length) {
    const t = tokens[i];
    if (isPunct(t)) { out.push({ s: t.surface_form, punct: true }); i++; continue; }
    let j = i + 1, dictForm = null;
    // Expresiones y compuestos: se prefiere la coincidencia más larga del diccionario.
    if (t.pos !== '助詞' && t.pos !== '助動詞' && t.pos_detail_1 !== '固有名詞') for (let n = Math.min(6, tokens.length - i); n > 1; n--) {
      const part = tokens.slice(i, i + n);
      if (part.some(isPunct)) continue;
      const s = part.slice(0, -1).map(x => x.surface_form).join(''), last = part[n - 1];
      const isInfl = last.pos === '動詞' || last.pos === '形容詞';
      if (last.pos === '助動詞' && last.surface_form !== 'ない') continue;
      const cand = s + (isInfl ? base(last) : last.surface_form);
      if ((hasKanji(cand) || /[ァ-ヶ]/.test(cand) || cand.length >= 4) && inDict(cand)) { j = i + n; dictForm = cand; break; }
    }
    const headEnd = j, head = tokens[j - 1];
    const infl = head.pos === '動詞' || head.pos === '形容詞' || (t.pos === '助動詞' && ['だ', 'です'].includes(base(t)));
    const parts = [];
    if (infl) while (j < tokens.length) {
      const x = tokens[j], b = base(x), prev = tokens[j - 1];
      const afterTe = ['て', 'で'].includes(prev.surface_form) && prev.pos === '助詞';
      const ok = (x.pos === '助動詞' && !['だ', 'です'].includes(b)) || (x.pos === '助動詞' && x.surface_form === 'だ' && head.pos === '動詞' && x.conjugated_type === '特殊・タ')
        || (x.pos === '動詞' && x.pos_detail_1 === '接尾') || (x.pos === '動詞' && x.pos_detail_1 === '非自立' && (afterTe || head.pos === '動詞'))
        || (x.pos === '助詞' && x.pos_detail_1 === '接続助詞' && ['て', 'で', 'ば', 'ちゃ', 'じゃ', 'ながら'].includes(x.surface_form))
        || (x.pos === '助詞' && ['たり', 'だり'].includes(x.surface_form));
      if (!ok) break;
      parts.push({ s: x.surface_form, note: AUX[b] || AUX[x.surface_form] || (x.pos_detail_1 === '非自立' ? 'verbo auxiliar ' + b : 'auxiliar') });
      j++;
    }
    const all = tokens.slice(i, j), s = all.map(x => x.surface_form).join('');
    const heads = tokens.slice(i, headEnd);
    const f = Object.keys(FORM).find(k => (head.conjugated_form || '').startsWith(k));
    const conj = [...(f && !(f === '仮定' && parts.length) ? [FORM[f]] : []), ...parts.map(p => p.note)].filter((x, k, a) => a.indexOf(x) === k);
    if (/なけれ(ば)?(なら|いけ)|なきゃ|なくちゃ/.test(s)) conj.splice(0, conj.length, 'obligación: tener que');
    const furi = all.flatMap(x => furigana(x.surface_form, read(x)));
    const r = all.map(read).join('');
    const particle = t.pos === '助詞';
    const single = heads.length === 1;
    out.push({
      s, base: dictForm || (single ? base(t) : heads.map(x => x.surface_form).join('')), r, furi,
      romaji: particle && ['は', 'へ', 'を'].includes(s) ? { は: 'wa', へ: 'e', を: 'o' }[s] : romaji(r || s),
      // lectura del lema, para elegir entre homógrafos (solo fiable si el lema aparece sin conjugar)
      br: single && t.surface_form === base(t) ? read(t) : '',
      pos: t.pos === '助動詞' && ['だ', 'です'].includes(base(t)) ? 'cópula (ser)' : single ? posName(t) : head.pos === '名詞' ? 'sustantivo' : 'expresión',
      name: t.pos_detail_1 === '固有名詞', particle, d1: t.pos_detail_1, stem: infl && parts.length ? heads.map(x => x.surface_form).join('') : '', parts, conj,
    });
    i = j;
  }
  return out;
}
