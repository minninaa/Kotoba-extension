// Lectores de subtítulos .srt, .vtt, .ass/.ssa, .lrc → [{t, end, text}] en segundos.
const sec = s => { const p = s.trim().replace(',', '.').split(':').map(Number); return p.reduce((a, b) => a * 60 + b, 0); };
const clean = s => s.replace(/\{[^}]*\}/g, '').replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '').replace(/\\[Nn]/g, '\n').replace(/\\h/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&lrm;|\u200e|\u202a|\u202c/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

export function parseSubs(raw) {
  const txt = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), out = [];
  if (/^\[Script Info\]/im.test(txt) || /^Dialogue:/m.test(txt)) {
    const ev = txt.split(/\[Events\]/i)[1] || txt;
    const fmt = (/^Format:(.*)$/m.exec(ev)?.[1] || 'Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text').split(',').map(x => x.trim().toLowerCase());
    const [a, b, c] = ['start', 'end', 'text'].map(k => fmt.indexOf(k));
    for (const m of ev.matchAll(/^Dialogue:(.*)$/gm)) {
      const f = m[1].split(','), body = f.slice(c).join(',');
      if (/\\p[1-9]/.test(body)) continue; // dibujos vectoriales
      const text = clean(body); if (text) out.push({ t: sec(f[a]), end: sec(f[b]), text });
    }
  } else if (/^\[\d+:\d+(?:[.:]\d+)?\]/m.test(txt)) { // letras .lrc
    const off = +(/^\[offset:\s*([+-]?\d+)/im.exec(txt)?.[1] || 0) / 1000;
    for (const line of txt.split('\n')) {
      const ts = [...line.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)]; if (!ts.length) continue;
      const text = clean(line.replace(/\[[^\]]*\]/g, ''));
      for (const m of ts) out.push({ t: Math.max(0, m[1] * 60 + +m[2].replace(':', '.') - off), end: Infinity, text });
    }
    out.sort((a, b) => a.t - b.t);
    // Las líneas vacías marcan el final de la anterior.
    return out.map((c, i) => ({ ...c, end: Math.min(out[i + 1]?.t ?? c.t + 8, c.t + 15) })).filter(c => c.text);
  } else {
    for (const blk of txt.split(/\n{2,}/)) {
      const m = /((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/.exec(blk);
      if (m) { const text = clean(m[3]); if (text) out.push({ t: sec(m[1]), end: sec(m[2]), text }); }
    }
  }
  out.sort((x, y) => x.t - y.t);
  // Une líneas simultáneas idénticas en tiempo (capas de .ass) sin duplicar texto.
  return out.filter((c, i) => !(i && out[i - 1].t === c.t && out[i - 1].text === c.text));
}

/** Decodifica UTF-8, UTF-16 o Shift_JIS (frecuente en subtítulos japoneses antiguos). */
export function decodeSubs(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('shift_jis').decode(b); }
}

/** Última línea activa en el instante t. */
export function cueAt(cues, t) {
  let lo = 0, hi = cues.length - 1, k = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (cues[m].t <= t) { k = m; lo = m + 1; } else hi = m - 1; }
  for (let i = k; i >= 0 && i > k - 4; i--) if (t < cues[i].end) return i;
  return -1;
}

/** Desfase (s) que alinea los inicios de ja con los de es, o null si no hay coincidencia clara. */
export function alignOffset(ja, es, range = 60) {
  const st = es.map(c => c.t).sort((a, b) => a - b);
  const near = t => { let lo = 0, hi = st.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; st[m] < t ? lo = m + 1 : hi = m; } return Math.min(Math.abs(st[lo] - t), lo ? Math.abs(st[lo - 1] - t) : 1e9); };
  let best = 0, bs = 0;
  for (let o = -range; o <= range + 1e-9; o += 0.1) { let s = 0; for (const c of ja) { const d = near(c.t + o); if (d < 0.35) s += 1 - d / 0.7; } if (s > bs) { bs = s; best = o; } }
  return bs >= Math.max(3, Math.min(ja.length, es.length) * 0.25) ? Math.round(best * 10) / 10 : null;
}

/** Número de capítulo en el nombre de un archivo de subtítulos, o null. */
export function episodeOf(name) {
  const n = name.replace(/\.[^.]+$/, '').replace(/\[[^\]]*\]|\([^)]*\)|\{[^}]*\}/g, ' ')
    .replace(/\b(2160|1080|720|480)p\b|\bx26[45]\b|\bHEVC\b|\bAAC[\d.]*\b/gi, ' ').replace(/(\d)v\d\b/g, '$1');
  const m = /S\d{1,2}\s*E(\d{1,4})/i.exec(n) || /第\s*(\d{1,4})\s*[話话回]/.exec(n) || /\b(?:E|EP|Episode|Episodio|Cap[ií]tulo)\s*\.?\s*(\d{1,4})\b/i.exec(n);
  if (m) return +m[1];
  const nums = n.match(/(?<![\dA-Za-z])\d{1,3}(?![\dA-Za-z])/g); // el último número suelto: «Serie 2 - 04» → 4
  return nums ? +nums.at(-1) : null;
}

/** Archivo .srt con japonés (y español debajo, si se pide). */
export function toSrt(lines, withEs) {
  const ts = s => { const ms = Math.max(0, Math.round(s * 1000)), p = (n, w = 2) => String(n).padStart(w, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
  return lines.map((l, i) => `${i + 1}\n${ts(l.t)} --> ${ts(Math.max(l.end, l.t + 1))}\n${l.ja}${withEs && l.es ? '\n' + l.es : ''}\n`).join('\n');
}
