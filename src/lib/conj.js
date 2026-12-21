// Conjugaciones, tiempos verbales y función de partículas y conectores.
const ROW = { う: 'わいうえお', く: 'かきくけこ', ぐ: 'がぎぐげご', す: 'さしすせそ', つ: 'たちつてと', ぬ: 'なにぬねの', ぶ: 'ばびぶべぼ', む: 'まみむめも', る: 'らりるれろ' };
const TE = { う: 'って', つ: 'って', る: 'って', く: 'いて', ぐ: 'いで', す: 'して', ぬ: 'んで', ぶ: 'んで', む: 'んで' };
/** Tabla de formas de un lema. cls = categoría JMdict (v1, v5k, vk, vs-i, adj-i…). Devuelve null si no se conjuga. */
export function conjugate(w, cls) {
  if (/^adj-i/.test(cls)) {
    const s = cls === 'adj-ix' || w === 'いい' ? w.replace(/(いい|良い|よい)$/, x => x === '良い' ? '良' : 'よ') : w.slice(0, -1);
    return [['Presente o futuro', w], ['Pasado', s + 'かった'], ['Negativo', s + 'くない'], ['Pasado negativo', s + 'くなかった'], ['Presente cortés', w + 'です'], ['Pasado cortés', s + 'かったです'], ['Conexión (y…)', s + 'くて'], ['Condicional (si…)', s + 'ければ'], ['Adverbio (-mente)', s + 'く']];
  }
  let a, i, e, o, te, pot, pas, cau, imp, vol, r = w.slice(0, -1);
  if (cls === 'v1' || cls === 'v1-s') { a = i = r; e = r + 'れ'; te = r + 'て'; pot = pas = r + 'られる'; cau = r + 'させる'; imp = cls === 'v1-s' ? r : r + 'ろ'; vol = r + 'よう'; }
  else if (cls === 'vk') { const k = w.endsWith('来る'), p = w.slice(0, -2); r = k ? p + '来' : null; const f = x => k ? p + '来' : p + x; a = f('こ'); i = f('き'); e = f('く') + 'れ'; te = f('き') + 'て'; pot = pas = f('こ') + 'られる'; cau = f('こ') + 'させる'; imp = f('こ') + 'い'; vol = f('こ') + 'よう'; }
  else if (/^vs/.test(cls)) { const p = w.endsWith('する') ? w.slice(0, -2) : w; w = p + 'する'; a = i = p + 'し'; e = p + 'すれ'; te = p + 'して'; pot = p + 'できる'; pas = p + 'される'; cau = p + 'させる'; imp = p + 'しろ'; vol = p + 'しよう'; }
  else if (/^v5/.test(cls)) {
    const u = w.at(-1), R = ROW[u]; if (!R) return null;
    a = r + R[0]; i = r + (cls === 'v5aru' ? 'い' : R[1]); e = r + R[3]; te = r + (cls === 'v5k-s' ? 'って' : cls === 'v5u-s' ? 'うて' : TE[u]);
    pot = e + 'る'; pas = a + 'れる'; cau = a + 'せる'; imp = cls === 'v5aru' ? i : e; vol = r + R[4] + 'う';
  } else return null;
  const neg = cls === 'v5r-i' ? r.slice(0, -1) + 'ない' : a + 'ない', ta = te.replace(/て$/, 'た').replace(/で$/, 'だ');
  return [['Presente o futuro', w], ['Pasado', ta], ['Negativo', neg], ['Pasado negativo', neg.slice(0, -1) + 'かった'], ['Presente o futuro cortés', i + 'ます'], ['Pasado cortés', i + 'ました'], ['Negativo cortés', i + 'ません'], ['Pasado negativo cortés', i + 'ませんでした'],
    ['Conexión -te (y…)', te], ['En curso (estar …-ando)', te + 'いる'], ['Deseo (querer…)', i + 'たい'], ['Propuesta (hagamos…)', vol], ['Imperativo (¡haz…!)', imp], ['Poder hacer', pot], ['Pasiva (ser …-ado)', pas], ['Causativa (hacer que…)', cau], ['Condicional (si…)', e + 'ば'], ['Condicional -tara (si… / cuando…)', ta + 'ら']];
}

const FUT = /^(明日|あした|明後日|あさって|来週|来月|来年|今度|これから|もうすぐ|いつか|将来|未来|後で|あとで|次|今夜|今晩)$/, PAST = /^(昨日|きのう|一昨日|先週|先月|去年|昔|さっき|この前|昨夜)$/, HAB = /^(毎日|毎朝|毎晩|毎週|毎月|毎年|いつも|よく|時々)$/;
/** Tiempo de cada verbo, adjetivo o cópula de la frase: {k: índice, label, why}. */
export function tenses(words) {
  const fut = words.find(w => FUT.test(w.s) || FUT.test(w.base)), hab = words.find(w => HAB.test(w.s));
  const out = [];
  words.forEach((w, k) => {
    if (w.punct || !(/^(verbo|adjetivo -i|cópula)/.test(w.pos) || w.parts?.length)) return;
    const c = w.conj.join('|'), neg = /negativo/.test(c), p = w.parts || [], last = p.filter(x => x.note !== 'cortés').at(-1);
    const past = /pasado/.test(c) || /^(だった|でした)$/.test(w.s) || (/^(verbo|adjetivo)/.test(w.pos) && last?.note === 'pasado');
    const cont = /en curso/.test(c), n = neg ? ' negativo' : '';
    let label, why;
    if (/obligación/.test(c)) { label = 'Obligación'; why = 'Dice lo que hay que hacer, ahora o más adelante.'; }
    else if (/propuesta/.test(c)) { label = 'Futuro como intención'; why = 'La forma en -う / -よう propone algo o anuncia lo que se va a hacer.'; }
    else if (/imperativo/.test(c)) { label = 'Orden'; why = 'No tiene tiempo: pide que la acción ocurra ya.'; }
    else if (past && cont) { label = 'Pasado en curso' + n; why = 'ていた cuenta lo que estaba pasando en un momento anterior.'; }
    else if (past) { label = 'Pasado' + n; why = `${/だ$/.test(w.s) && w.pos === 'verbo' ? 'La terminación だ' : 'La terminación た'} indica que ya ocurrió.`; }
    else if (cont) { label = 'Presente en curso' + n; why = 'ている indica que está pasando ahora o que el resultado sigue vigente.'; }
    else if (last && /conexión|condicional|mientras/.test(last.note)) { label = 'Sin tiempo propio'; why = 'Es una forma de enlace. El tiempo lo marca el último verbo de la frase.'; }
    else if (fut) { label = 'Futuro' + n; why = `El verbo está en presente; «${fut.s}» sitúa la acción en el futuro. El japonés no tiene una terminación de futuro.`; }
    else if (hab) { label = 'Presente habitual' + n; why = `«${hab.s}» muestra que es una costumbre.`; }
    else if (w.pos === 'verbo' && !/^(ある|いる|できる|わかる|分かる)$/.test(w.base)) { label = 'Presente o futuro' + n; why = 'La misma forma sirve para «hago» y «haré»; decide el contexto.'; }
    else { label = 'Presente' + n; why = 'Describe cómo es o está algo ahora.'; }
    out.push({ k, label, why });
  });
  return out;
}

const q = s => `«${s}»`;
const CASE = {
  は: p => `Marca ${p} como tema: de eso habla la frase.`, が: p => `Marca ${p} como sujeto: quien hace la acción o tiene la cualidad.`, を: p => `Marca ${p} como objeto: recibe la acción del verbo.`,
  に: p => `Une ${p} al verbo como destino, momento, lugar o receptor.`, へ: p => `Indica dirección: hacia ${p}.`, で: p => `Indica que ${p} es el lugar donde ocurre la acción, o el medio con que se hace.`,
  と: p => `Une ${p} con lo que sigue: «y», «con» o, tras una cita, «que».`, も: p => `Añade ${p} a lo ya dicho: «también» o, en negativo, «tampoco».`, の: p => `Conecta ${p} con lo que sigue: posesión o descripción («de»).`,
  から: p => `Punto de partida: desde ${p}.`, まで: p => `Punto final: hasta ${p}.`, より: p => `Comparación: más que ${p}.`, や: p => `Lista abierta: ${p}, entre otros.`, か: () => 'Convierte la frase en pregunta, o expresa «o».',
  だけ: p => `Limita: solo ${p}.`, しか: p => `Limita con verbo negativo: nada más que ${p}.`, って: p => `Cita o retoma ${p}: «que…», «eso de…».`, ね: () => 'Cierra la frase buscando acuerdo: «¿verdad?».', よ: () => 'Cierra la frase con seguridad: «te lo digo».', な: () => 'Al final expresa emoción; tras un verbo en forma básica, prohíbe.', ぞ: () => 'Cierra la frase con fuerza.', さ: () => 'Énfasis informal.', わ: () => 'Énfasis suave.',
};
const LINK = {
  て: 'Enlaza con la acción siguiente: «y», «y entonces».', で: 'Enlaza con la acción siguiente: «y», «y entonces».', から: 'Conector de causa: lo anterior es el motivo («porque», «así que»).', ので: 'Conector de causa suave: «como…», «ya que…».', が: 'Conector de contraste: «pero», «aunque».', けど: 'Conector de contraste informal: «pero», «aunque».', けれど: 'Conector de contraste: «pero», «aunque».', けれども: 'Conector de contraste: «pero», «aunque».', のに: 'Conector de contraste con sorpresa: «a pesar de que».', と: 'Conector de condición: «cuando», «si».', ば: 'Conector de condición: «si».', し: 'Conector que suma razones: «y además».', ながら: 'Conector de simultaneidad: «mientras».', たり: 'Conector de ejemplos: «cosas como…».', つつ: 'Conector formal: «mientras», «aunque».', なら: 'Conector de condición: «si es el caso».',
  しかし: 'Conector: opone esta frase a la anterior («sin embargo»).', でも: 'Conector: «pero», «aun así».', だから: 'Conector: saca una consecuencia («por eso»).', そして: 'Conector: añade («y», «y luego»).', それから: 'Conector: secuencia («después»).', だって: 'Conector: justifica («es que…»).', じゃあ: 'Conector: reacciona a lo dicho («entonces…»).', では: 'Conector: pasa a otro punto («bien, entonces»).', それで: 'Conector: «así que», «y por eso».', また: 'Conector: «además».', つまり: 'Conector: reformula («es decir»).', ところで: 'Conector: cambia de tema («por cierto»).',
};
/** Tipo y función de cada parte dentro de esta frase. */
export function role(words, k) {
  const w = words[k]; let i = k - 1; while (i >= 0 && words[i].punct) i--;
  const prev = i >= 0 ? q(words[i].s) : 'lo anterior';
  if (w.pos === 'conjunción') return { type: 'conector', text: LINK[w.s] || 'Conector: enlaza esta frase con la anterior.' };
  if (w.particle) {
    if (w.d1 === '接続助詞' && LINK[w.s]) return { type: 'conector', text: LINK[w.s] };
    if (LINK[w.s] && !CASE[w.s]) return { type: 'conector', text: LINK[w.s] };
    return { type: 'partícula', text: CASE[w.s]?.(prev) || '' };
  }
  if (/^cópula/.test(w.pos)) return { type: 'cópula', text: `Afirma algo sobre el tema: equivale a «ser» después de ${prev}.` };
  const link = w.parts?.at(-1), L = link && /conexión|condicional|mientras/.test(link.note) && LINK[link.s];
  return { type: w.pos, text: L || '' };
}
