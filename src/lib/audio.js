/** Corta el audio en frases usando pausas; con música continua, corta en el punto más silencioso. */
export function segmenter(emit, rate = 16000, clock = Date.now) {
  let buf = [], lv = [], quiet = 0, floor = 0.01, voiced = 0;
  const flush = n => {
    const part = buf.slice(0, n), len = part.reduce((a, b) => a + b.length, 0), a = new Float32Array(len); let o = 0;
    for (const p of part) { a.set(p, o); o += p.length; }
    buf = buf.slice(n); lv = lv.slice(n);
    const rest = buf.reduce((x, b) => x + b.length, 0) / rate * 1000, to = clock() - rest;
    if (voiced * a.length / Math.max(1, len) > 4) emit(a, to - len / rate * 1000, to);
    voiced = 0; quiet = 0;
  };
  return f => {
    let e = 0; for (const x of f) e += x * x; e = Math.sqrt(e / f.length);
    floor = e < floor ? floor * 0.9 + e * 0.1 : floor * 0.999 + e * 0.001;
    const loud = e > Math.max(0.006, floor * 1.8);
    if (!loud && !voiced) { buf.push(f); lv.push(e); if (buf.length > 3) { buf.shift(); lv.shift(); } return; }
    buf.push(f); lv.push(e); loud ? (voiced++, quiet = 0) : quiet++;
    const dt = f.length / rate, dur = buf.length * dt;
    if (dur > 1 && quiet * dt >= 0.4) flush(buf.length);
    else if (dur >= 7) { const s = Math.floor(lv.length * 0.6); let k = s; for (let i = s; i < lv.length; i++) if (lv[i] < lv[k]) k = i; flush(k + 1); }
  };
}

