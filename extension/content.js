(() => {
  // src/lib/html.js
  var E = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => E[c]);
  var Raw = class {
    constructor(s) {
      this.s = s;
    }
    toString() {
      return this.s;
    }
  };
  var raw = (s) => new Raw(s);
  var out = (v) => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join("") : v === false || v == null ? "" : esc(v);
  var h = (st, ...v) => raw(st.reduce((a, s, i) => a + out(v[i - 1]) + s));

  // src/lib/jp.js
  var toHira = (s) => (s || "").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
  var hasKanji = (s) => /[一-龯々㐀-䶵〆]/.test(s);
  var hasKana = (s) => /[ぁ-んァ-ヶ]/.test(s);
  var isJa = (s) => hasKana(s) || hasKanji(s);
  var R = {};
  "\u3042a \u3044i \u3046u \u3048e \u304Ao \u304Bka \u304Dki \u304Fku \u3051ke \u3053ko \u3055sa \u3057shi \u3059su \u305Bse \u305Dso \u305Fta \u3061chi \u3064tsu \u3066te \u3068to \u306Ana \u306Bni \u306Cnu \u306Dne \u306Eno \u306Fha \u3072hi \u3075fu \u3078he \u307Bho \u307Ema \u307Fmi \u3080mu \u3081me \u3082mo \u3084ya \u3086yu \u3088yo \u3089ra \u308Ari \u308Bru \u308Cre \u308Dro \u308Fwa \u3092o \u3093n \u304Cga \u304Egi \u3050gu \u3052ge \u3054go \u3056za \u3058ji \u305Azu \u305Cze \u305Ezo \u3060da \u3062ji \u3065zu \u3067de \u3069do \u3070ba \u3073bi \u3076bu \u3079be \u307Cbo \u3071pa \u3074pi \u3077pu \u307Ape \u307Dpo \u3094vu \u3041a \u3043i \u3045u \u3047e \u3049o \u3083ya \u3085yu \u3087yo".split(" ").forEach((x) => {
    R[x[0]] = x.slice(1);
  });
  function romaji(kana) {
    const h2 = toHira(kana);
    let o = "";
    for (let i = 0; i < h2.length; i++) {
      const c = h2[i], n = h2[i + 1];
      if (c === "\u3063") {
        const r2 = R[n] || "";
        o += r2.startsWith("ch") ? "t" : r2[0] || "";
        continue;
      }
      if (c === "\u30FC") {
        o += o.slice(-1);
        continue;
      }
      let r = R[c];
      if (r === void 0) {
        o += c;
        continue;
      }
      if (n && "\u3083\u3085\u3087".includes(n) && r.endsWith("i")) {
        const y = R[n];
        r = r.slice(0, -1) + (/(sh|ch|j)$/.test(r.slice(0, -1)) ? y.slice(1) : y);
        i++;
      } else if (n && "\u3041\u3043\u3045\u3047\u3049".includes(n) && /[ふてでゔうつしじち]/.test(c)) {
        r = (c === "\u3046" ? "w" : r.replace(/[aiueo]$/, "")) + R[n];
        i++;
      }
      o += r;
    }
    return o;
  }

  // src/lib/audio.js
  function segmenter(emit, rate = 16e3, clock2 = Date.now) {
    let buf = [], lv = [], quiet = 0, floor = 0.01, voiced = 0;
    const flush = (n) => {
      const part = buf.slice(0, n), len = part.reduce((a2, b) => a2 + b.length, 0), a = new Float32Array(len);
      let o = 0;
      for (const p of part) {
        a.set(p, o);
        o += p.length;
      }
      buf = buf.slice(n);
      lv = lv.slice(n);
      const rest = buf.reduce((x, b) => x + b.length, 0) / rate * 1e3, to = clock2() - rest;
      if (voiced * a.length / Math.max(1, len) > 4) emit(a, to - len / rate * 1e3, to);
      voiced = 0;
      quiet = 0;
    };
    return (f) => {
      let e = 0;
      for (const x of f) e += x * x;
      e = Math.sqrt(e / f.length);
      floor = e < floor ? floor * 0.9 + e * 0.1 : floor * 0.999 + e * 1e-3;
      const loud = e > Math.max(6e-3, floor * 1.8);
      if (!loud && !voiced) {
        buf.push(f);
        lv.push(e);
        if (buf.length > 3) {
          buf.shift();
          lv.shift();
        }
        return;
      }
      buf.push(f);
      lv.push(e);
      loud ? (voiced++, quiet = 0) : quiet++;
      const dt = f.length / rate, dur = buf.length * dt;
      if (dur > 1 && quiet * dt >= 0.4) flush(buf.length);
      else if (dur >= 7) {
        const s = Math.floor(lv.length * 0.6);
        let k = s;
        for (let i = s; i < lv.length; i++) if (lv[i] < lv[k]) k = i;
        flush(k + 1);
      }
    };
  }

  // src/lib/subs.js
  var sec = (s) => {
    const p = s.trim().replace(",", ".").split(":").map(Number);
    return p.reduce((a, b) => a * 60 + b, 0);
  };
  var clean = (s) => s.replace(/\{[^}]*\}/g, "").replace(/<rt>.*?<\/rt>/g, "").replace(/<[^>]+>/g, "").replace(/\\[Nn]/g, "\n").replace(/\\h/g, " ").replace(/&nbsp;/g, " ").replace(/&lrm;|\u200e|\u202a|\u202c/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
  function parseSubs(raw2) {
    const txt2 = raw2.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), out2 = [];
    if (/^\[Script Info\]/im.test(txt2) || /^Dialogue:/m.test(txt2)) {
      const ev = txt2.split(/\[Events\]/i)[1] || txt2;
      const fmt = (/^Format:(.*)$/m.exec(ev)?.[1] || "Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text").split(",").map((x) => x.trim().toLowerCase());
      const [a, b, c] = ["start", "end", "text"].map((k) => fmt.indexOf(k));
      for (const m of ev.matchAll(/^Dialogue:(.*)$/gm)) {
        const f = m[1].split(","), body = f.slice(c).join(",");
        if (/\\p[1-9]/.test(body)) continue;
        const text = clean(body);
        if (text) out2.push({ t: sec(f[a]), end: sec(f[b]), text });
      }
    } else if (/^\[\d+:\d+(?:[.:]\d+)?\]/m.test(txt2)) {
      const off = +(/^\[offset:\s*([+-]?\d+)/im.exec(txt2)?.[1] || 0) / 1e3;
      for (const line of txt2.split("\n")) {
        const ts = [...line.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
        if (!ts.length) continue;
        const text = clean(line.replace(/\[[^\]]*\]/g, ""));
        for (const m of ts) out2.push({ t: Math.max(0, m[1] * 60 + +m[2].replace(":", ".") - off), end: Infinity, text });
      }
      out2.sort((a, b) => a.t - b.t);
      return out2.map((c, i) => ({ ...c, end: Math.min(out2[i + 1]?.t ?? c.t + 8, c.t + 15) })).filter((c) => c.text);
    } else {
      for (const blk of txt2.split(/\n{2,}/)) {
        const m = /((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/.exec(blk);
        if (m) {
          const text = clean(m[3]);
          if (text) out2.push({ t: sec(m[1]), end: sec(m[2]), text });
        }
      }
    }
    out2.sort((x, y) => x.t - y.t);
    return out2.filter((c, i) => !(i && out2[i - 1].t === c.t && out2[i - 1].text === c.text));
  }
  function decodeSubs(buf) {
    const b = new Uint8Array(buf);
    if (b[0] === 255 && b[1] === 254) return new TextDecoder("utf-16le").decode(b);
    if (b[0] === 254 && b[1] === 255) return new TextDecoder("utf-16be").decode(b);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(b);
    } catch {
      return new TextDecoder("shift_jis").decode(b);
    }
  }
  function cueAt(cues2, t) {
    let lo = 0, hi = cues2.length - 1, k = -1;
    while (lo <= hi) {
      const m = lo + hi >> 1;
      if (cues2[m].t <= t) {
        k = m;
        lo = m + 1;
      } else hi = m - 1;
    }
    for (let i = k; i >= 0 && i > k - 4; i--) if (t < cues2[i].end) return i;
    return -1;
  }
  function alignOffset(ja2, es2, range = 60) {
    const st = es2.map((c) => c.t).sort((a, b) => a - b);
    const near = (t) => {
      let lo = 0, hi = st.length - 1;
      while (lo < hi) {
        const m = lo + hi >> 1;
        st[m] < t ? lo = m + 1 : hi = m;
      }
      return Math.min(Math.abs(st[lo] - t), lo ? Math.abs(st[lo - 1] - t) : 1e9);
    };
    let best = 0, bs = 0;
    for (let o = -range; o <= range + 1e-9; o += 0.1) {
      let s = 0;
      for (const c of ja2) {
        const d = near(c.t + o);
        if (d < 0.35) s += 1 - d / 0.7;
      }
      if (s > bs) {
        bs = s;
        best = o;
      }
    }
    return bs >= Math.max(3, Math.min(ja2.length, es2.length) * 0.25) ? Math.round(best * 10) / 10 : null;
  }

  // src/lib/meta.js
  var SITE = /\s*[-|–—·•]\s*(YouTube|Netflix|Crunchyroll|Prime Video|Amazon Prime Video|Disney\+|Max|HBO Max|Bilibili|Anime Onegai|Hulu|HIDIVE)\s*$/i;
  var trim = (s) => (s || "").replace(/^[\s\-–—|:·,]+|[\s\-–—|:·,]+$/g, "").trim();
  function parseTitle(raw2) {
    let t = trim((raw2 || "").replace(/^\(\d+\)\s*/, "").replace(/^(ver|watch)\s+/i, "").replace(SITE, ""));
    t = trim(t.replace(/\b(sub(titulado)?\s*(al\s*)?(español|latino)?|online|gratis|en hd|full hd|audio latino)\b.*$/i, (m2) => /\d/.test(m2) ? m2 : ""));
    let season = null, episode = null, a = "", b = "";
    let m = /\b[ST](\d{1,2})\s*[:.\-]?\s*E(?:p)?\.?\s*(\d{1,4})\b/i.exec(t);
    if (m) {
      season = +m[1];
      episode = +m[2];
      a = t.slice(0, m.index);
      b = t.slice(m.index + m[0].length);
    } else {
      const e = /(?:\b(?:episodio|episode|cap[ií]tulo|cap|ep|e)\.?\s*#?(\d{1,4})\b|第\s*(\d{1,4})\s*話|#(\d{1,4})\b)/i.exec(t);
      if (e) {
        episode = +(e[1] || e[2] || e[3]);
        a = t.slice(0, e.index);
        b = t.slice(e.index + e[0].length);
      } else a = t;
      const s = /(?:\b(?:temporada|season)\s*(\d{1,2})\b|\b(\d{1,2})(?:ª|a|st|nd|rd|th)?\s*(?:temporada|season)\b|第\s*(\d{1,2})\s*期)/i.exec(a);
      if (s && episode != null) {
        season = +(s[1] || s[2] || s[3]);
        a = a.replace(s[0], "");
      }
    }
    a = trim(a);
    b = trim(b);
    if (episode == null) return { kind: "video", series: "", season: null, episode: null, title: t };
    if (!a && b.includes(" | ")) {
      const p = b.split(" | ");
      b = trim(p[0]);
      a = trim(p[1]);
    }
    return { kind: "anime", series: a || b, season: season ?? 1, episode, title: a ? b : "" };
  }
  function parseSong(raw2, channel = "") {
    const noise = /[(（\[【][^)）\]】]*(official|music video|\bm\/?v\b|lyric|audio|visuali[sz]er|live|歌詞|公式|full|feat\.?|ft\.?|sub|cover|opening|ending)[^)）\]】]*[)）\]】]|\b(official|music video|lyric video|lyrics?|m\/v|mv)\b/gi;
    const t = raw2.replace(noise, " ").replace(/\s+/g, " ").trim(), ch = channel.replace(/\s*-\s*Topic$|\s+(official|公式).*$|VEVO$/gi, "").trim();
    const q2 = /[「『]([^」』]+)[」』]/.exec(t);
    if (q2) return { title: q2[1].trim(), artist: trim(t.slice(0, q2.index)).replace(/[-–—/／]\s*$/, "").trim() || ch };
    const p = t.split(/\s+[-–—]\s+|\s*[/／]\s*/).map(trim).filter(Boolean);
    if (p.length > 1) return p[1].toLowerCase() === ch.toLowerCase() ? { title: p[0], artist: p[1] } : { artist: p[0], title: p[1] };
    return { title: trim(t), artist: ch };
  }
  function videoLabel(v) {
    return v.kind === "anime" ? [v.series || "Anime", v.season != null && `Temporada ${v.season}`, v.episode != null && `Cap\xEDtulo ${v.episode}`, v.title].filter(Boolean).join(", ") : [v.kind === "song" ? v.artist : v.kind === "web" ? v.site : v.channel, v.title].filter(Boolean).join(", ");
  }

  // src/lib/grammar.js
  var RAW = `
desu|5|\uFF5E\u3067\u3059|es / soy / son (cort\xE9s)|C\xF3pula cort\xE9s. Va despu\xE9s de un sustantivo o adjetivo.|#\u540D\u8A5E \u3067\u3059;#\u5F62\u5BB9\u8A5E \u3067\u3059|\u79C1\u306F\u5B66\u751F\u3067\u3059\u3002|Soy estudiante.
da|5|\uFF5E\u3060|es / soy / son (informal)|C\xF3pula informal. En femenino o lenguaje suave a menudo se omite.|#\u540D\u8A5E \u3060&=\u3060 $;#\u540D\u8A5E \u3060&=\u3060 #\u52A9\u8A5E|\u3053\u308C\u306F\u5922\u3060\u3002|Esto es un sue\xF1o.
masu|5|\uFF5E\u307E\u3059|presente o futuro cort\xE9s|Se une a la ra\xEDz del verbo para hablar con cortes\xEDa.|#\u52D5\u8A5E =\u307E\u3059|\u6BCE\u65E5\u672C\u3092\u8AAD\u307F\u307E\u3059\u3002|Leo libros todos los d\xEDas.
masen|5|\uFF5E\u307E\u305B\u3093|negaci\xF3n cort\xE9s|Negativo de \uFF5E\u307E\u3059.|#\u52D5\u8A5E =\u307E\u305B =\u3093|\u304A\u9152\u306F\u98F2\u307F\u307E\u305B\u3093\u3002|No bebo alcohol.
mashita|5|\uFF5E\u307E\u3057\u305F|pasado cort\xE9s|Pasado de \uFF5E\u307E\u3059.|#\u52D5\u8A5E =\u307E\u3057 =\u305F|\u6628\u65E5\u6620\u753B\u3092\u898B\u307E\u3057\u305F\u3002|Ayer vi una pel\xEDcula.
mashou|5|\uFF5E\u307E\u3057\u3087\u3046|hagamos\u2026 / vamos a\u2026|Invitaci\xF3n o propuesta cort\xE9s.|=\u307E\u3057\u3087 =\u3046|\u4E00\u7DD2\u306B\u884C\u304D\u307E\u3057\u3087\u3046\u3002|Vamos juntos.
masenka|5|\uFF5E\u307E\u305B\u3093\u304B|\xBFno quieres\u2026? (invitaci\xF3n)|Invitaci\xF3n cort\xE9s, m\xE1s suave que \uFF5E\u307E\u3057\u3087\u3046.|=\u307E\u305B =\u3093 =\u304B|\u304A\u8336\u3092\u98F2\u307F\u307E\u305B\u3093\u304B\u3002|\xBFNo quieres tomar un t\xE9?
nai|5|\uFF5E\u306A\u3044|negaci\xF3n informal|Convierte el verbo en negativo: \u884C\u304F \u2192 \u884C\u304B\u306A\u3044.|#\u52D5\u8A5E =\u306A\u3044|\u4ECA\u65E5\u306F\u5B66\u6821\u306B\u884C\u304B\u306A\u3044\u3002|Hoy no voy a la escuela.
janai|5|\uFF5E\u3058\u3083\u306A\u3044 / \u3067\u306F\u306A\u3044|no es\u2026|Negaci\xF3n de la c\xF3pula. En anime tambi\xE9n se usa como \xAB\xBFno es as\xED?\xBB.|\u3058\u3083 =\u306A\u3044;=\u3067 \u306F =\u306A\u3044;=\u3058\u3083\u3042 =\u306A\u3044|\u5F7C\u306F\u60AA\u3044\u4EBA\u3058\u3083\u306A\u3044\u3002|\xC9l no es mala persona.
ta|5|\uFF5E\u305F|pasado informal|Pasado del verbo o adjetivo: \u98DF\u3079\u308B \u2192 \u98DF\u3079\u305F.|#\u52D5\u8A5E \u305F&=\u305F;#\u52D5\u8A5E =\u3060;#\u5F62\u5BB9\u8A5E =\u305F|\u3082\u3046\u98DF\u3079\u305F\u3002|Ya com\xED.
te-iru|5|\uFF5E\u3066\u3044\u308B / \uFF5E\u3066\u308B|estar haciendo; estado resultante|Acci\xF3n en curso (\u98DF\u3079\u3066\u3044\u308B, est\xE1 comiendo) o resultado que contin\xFAa (\u7D50\u5A5A\u3057\u3066\u3044\u308B, est\xE1 casado). Al hablar se contrae en \uFF5E\u3066\u308B.|\u3066|\u3067 \u3044\u308B;\u3066\u308B;\u3067\u308B&#\u52D5\u8A5E&@\u57FA\u672C $|\u4ECA\u3001\u672C\u3092\u8AAD\u3093\u3067\u3044\u308B\u3002|Ahora estoy leyendo un libro.
te-kudasai|5|\uFF5E\u3066\u304F\u3060\u3055\u3044|por favor, haz\u2026|Petici\xF3n cort\xE9s.|\u3066|\u3067 \u304F\u3060\u3055\u3044|\u304F\u3060\u3055\u308B|\u3061\u3087\u3063\u3068\u5F85\u3063\u3066\u304F\u3060\u3055\u3044\u3002|Espera un momento, por favor.
naide|5|\uFF5E\u306A\u3044\u3067|no hagas\u2026 / sin hacer\u2026|Petici\xF3n negativa. Con \u304F\u3060\u3055\u3044 es m\xE1s cort\xE9s.|=\u306A\u3044 =\u3067|\u5FC3\u914D\u3057\u306A\u3044\u3067\u3002|No te preocupes.
te-req|5|\uFF5E\u3066 (al final)|haz\u2026 (petici\xF3n informal)|La forma \u3066 al final de la frase pide algo de manera cercana.|#\u52D5\u8A5E =\u3066|=\u3067 $|\u65E9\u304F\u6765\u3066\u3002|Ven r\xE1pido.
te-seq|5|\uFF5E\u3066\u3001\uFF5E|y luego\u2026 / al\u2026|Une acciones en orden o indica causa.|#\u52D5\u8A5E =\u3066|=\u3067 =\u3001|\u5BB6\u306B\u5E30\u3063\u3066\u3001\u5BDD\u307E\u3059\u3002|Vuelvo a casa y duermo.
te-mo-ii|5|\uFF5E\u3066\u3082\u3044\u3044|se puede\u2026 / \xBFpuedo\u2026?|Permiso.|\u3066|\u3067 \u3082 \u3044\u3044|\u826F\u3044|\u3088\u3044;\u3066|\u3067 \u3082 \u3088\u308D\u3057\u3044|\u3053\u3053\u306B\u5EA7\u3063\u3066\u3082\u3044\u3044\u3067\u3059\u304B\u3002|\xBFPuedo sentarme aqu\xED?
te-wa-ikenai|5|\uFF5E\u3066\u306F\u3044\u3051\u306A\u3044|no se debe\u2026 / est\xE1 prohibido|Prohibici\xF3n. Tambi\xE9n \uFF5E\u3061\u3083\u3044\u3051\u306A\u3044 y \uFF5E\u3061\u3083\u30C0\u30E1.|\u3066|\u3067 \u306F \u3044\u3051\u308B =\u306A\u3044;\u3066|\u3067 \u306F \u3044\u3051\u308B =\u307E\u305B;\u3061\u3083 \u3044\u3051\u308B;\u3061\u3083 \u3060\u3081|\u30C0\u30E1;\u3066|\u3067 \u306F \u3060\u3081|\u30C0\u30E1|\u3053\u3053\u3067\u6CF3\u3044\u3067\u306F\u3044\u3051\u306A\u3044\u3002|No se debe nadar aqu\xED.
tai|5|\uFF5E\u305F\u3044|querer hacer\u2026|Expresa deseo propio. Se conjuga como adjetivo: \u305F\u304F\u306A\u3044, \u305F\u304B\u3063\u305F.|#\u52D5\u8A5E \u305F\u3044|\u6D77\u306B\u884C\u304D\u305F\u3044\u3002|Quiero ir al mar.
ga-hoshii|5|\uFF5E\u304C\u6B32\u3057\u3044|querer (algo)|Deseo de tener un objeto.|\u304C \u6B32\u3057\u3044|\u307B\u3057\u3044|\u65B0\u3057\u3044\u9774\u304C\u6B32\u3057\u3044\u3002|Quiero zapatos nuevos.
kara|5|\uFF5E\u304B\u3089|porque / as\xED que|La causa va antes de \u304B\u3089.|#\u52D5\u8A5E|#\u52A9\u52D5\u8A5E|#\u5F62\u5BB9\u8A5E \u304B\u3089&#\u52A9\u8A5E|\u5371\u306A\u3044\u304B\u3089\u3001\u6765\u306A\u3044\u3067\u3002|Es peligroso, as\xED que no vengas.
kara-made|5|\uFF5E\u304B\u3089\uFF5E\u307E\u3067|desde\u2026 hasta\u2026|Punto de inicio y final en tiempo o espacio.|/\u304B\u3089.{1,10}\u307E\u3067/|\u671D\u304B\u3089\u6669\u307E\u3067\u50CD\u304F\u3002|Trabajo de la ma\xF1ana a la noche.
kedo|5|\uFF5E\u3051\u3069 / \uFF5E\u304C|pero / aunque|Contraste. A menudo queda al final para suavizar.|\u3051\u3069;\u3051\u308C\u3069;\u3051\u308C\u3069\u3082;\u3051\u3069\u3082|\u9AD8\u3044\u3051\u3069\u3001\u8CB7\u3044\u305F\u3044\u3002|Es caro, pero quiero comprarlo.
ga-suki|5|\uFF5E\u304C\u597D\u304D|gustar|Lo que gusta lleva \u304C, no \u3092.|\u304C \u597D\u304D;\u304C \u5927\u597D\u304D|\u732B\u304C\u597D\u304D\u3067\u3059\u3002|Me gustan los gatos.
koto-ga-dekiru|5|\uFF5E\u3053\u3068\u304C\u3067\u304D\u308B|poder / saber hacer\u2026|Capacidad o posibilidad, algo m\xE1s formal que la forma potencial.|\u3053\u3068 \u304C \u3067\u304D\u308B;\u3053\u3068 \u304C \u51FA\u6765\u308B|\u6CF3\u3050\u3053\u3068\u304C\u3067\u304D\u308B\u3002|Puedo nadar.
ta-koto-ga-aru|5|\uFF5E\u305F\u3053\u3068\u304C\u3042\u308B|haber hecho\u2026 alguna vez|Experiencia pasada.|=\u305F|=\u3060 \u3053\u3068 \u304C|\u3082|\u306F \u3042\u308B;=\u305F|=\u3060 \u3053\u3068 \u304C|\u3082|\u306F =\u306A\u3044|\u65E5\u672C\u306B\u884C\u3063\u305F\u3053\u3068\u304C\u3042\u308B\u3002|He estado en Jap\xF3n.
mae-ni|5|\uFF5E\u524D\u306B|antes de\u2026|Verbo en forma diccionario + \u524D\u306B.|#\u52D5\u8A5E \u524D \u306B;\u306E \u524D \u306B|\u5BDD\u308B\u524D\u306B\u6B6F\u3092\u78E8\u304F\u3002|Me lavo los dientes antes de dormir.
ta-ato|5|\uFF5E\u305F\u5F8C\u3067|despu\xE9s de\u2026|Verbo en pasado + \u5F8C.|=\u305F|=\u3060 \u5F8C;\u306E \u5F8C \u3067|\u306B|\u98DF\u3079\u305F\u5F8C\u3067\u3001\u52C9\u5F37\u3059\u308B\u3002|Estudio despu\xE9s de comer.
yori|5|\uFF5E\u3088\u308A|m\xE1s que\u2026|Comparaci\xF3n: A \u306F B \u3088\u308A\uFF5E.|\u3088\u308A&#\u52A9\u8A5E|\u5F1F\u306F\u79C1\u3088\u308A\u80CC\u304C\u9AD8\u3044\u3002|Mi hermano menor es m\xE1s alto que yo.
hou-ga-ii|5|\uFF5E\u307B\u3046\u304C\u3044\u3044|es mejor\u2026|Consejo. Con pasado: \u305F\u307B\u3046\u304C\u3044\u3044.|\u307B\u3046|\u65B9 \u304C \u3044\u3044|\u3088\u3044|\u826F\u3044|\u65E9\u304F\u5BDD\u305F\u307B\u3046\u304C\u3044\u3044\u3002|Es mejor que te acuestes temprano.
deshou|5|\uFF5E\u3067\u3057\u3087\u3046 / \uFF5E\u3060\u308D\u3046|probablemente / \xBFverdad?|Suposici\xF3n. \u3060\u308D\u3046 es informal.|=\u3067\u3057\u3087 =\u3046;=\u3060\u308D =\u3046;=\u3067\u3057\u3087 $|\u660E\u65E5\u306F\u96E8\u3067\u3057\u3087\u3046\u3002|Ma\xF1ana probablemente llueva.
no-q|5|\uFF5E\u306E\uFF1F / \uFF5E\u3093\u3067\u3059\u304B|\xBFes que\u2026?|Pide o da una explicaci\xF3n.|=\u3093|\u306E \u3067\u3059;=\u3093|\u306E \u3060|\u3069\u3046\u3057\u3066\u6CE3\u3044\u3066\u3044\u308B\u3093\u3067\u3059\u304B\u3002|\xBFPor qu\xE9 est\xE1s llorando?
ka-q|5|\uFF5E\u304B|\xBF\u2026?|Convierte la frase en pregunta.|=\u304B $|\u3053\u308C\u306F\u4F55\u3067\u3059\u304B\u3002|\xBFQu\xE9 es esto?
ne|5|\uFF5E\u306D|\xBFverdad?, \xBFno?|Busca que el otro est\xE9 de acuerdo.|=\u306D&#\u52A9\u8A5E $|\u3044\u3044\u5929\u6C17\u3067\u3059\u306D\u3002|Hace buen tiempo, \xBFno?
yo|5|\uFF5E\u3088|(\xE9nfasis) te lo digo|Da informaci\xF3n nueva o insiste.|=\u3088&#\u52A9\u8A5E $|\u5927\u4E08\u592B\u3067\u3059\u3088\u3002|Est\xE1 bien, tranquilo.
ni-iku|5|\uFF5E\u306B\u884C\u304F / \uFF5E\u306B\u6765\u308B|ir / venir a hacer\u2026|Prop\xF3sito del movimiento: ra\xEDz del verbo + \u306B.|#\u52D5\u8A5E&@\u9023\u7528 \u306B \u884C\u304F|\u6765\u308B|\u6620\u753B\u3092\u898B\u306B\u884C\u304F\u3002|Voy a ver una pel\xEDcula.
naru|5|\uFF5E\u306B\u306A\u308B / \uFF5E\u304F\u306A\u308B|volverse, llegar a ser|Cambio de estado.|\u306B \u306A\u308B;#\u5F62\u5BB9\u8A5E&@\u9023\u7528 \u306A\u308B|\u6625\u306B\u306A\u308B\u3068\u6696\u304B\u304F\u306A\u308B\u3002|Cuando llega la primavera, hace m\xE1s calor.
sugiru|4|\uFF5E\u3059\u304E\u308B|demasiado\u2026|Exceso. Se une a la ra\xEDz del verbo o adjetivo.|\u3059\u304E\u308B;\u904E\u304E\u308B&#\u52D5\u8A5E&@\u9023\u7528|\u98DF\u3079\u3059\u304E\u305F\u3002|Com\xED demasiado.
nagara|4|\uFF5E\u306A\u304C\u3089|mientras\u2026|Dos acciones simult\xE1neas de la misma persona.|#\u52D5\u8A5E \u306A\u304C\u3089|\u97F3\u697D\u3092\u805E\u304D\u306A\u304C\u3089\u6B69\u304F\u3002|Camino mientras escucho m\xFAsica.
tsumori|4|\uFF5E\u3064\u3082\u308A|tener la intenci\xF3n de\u2026|Plan o intenci\xF3n personal.|\u3064\u3082\u308A|\u660E\u65E5\u51FA\u304B\u3051\u308B\u3064\u3082\u308A\u3060\u3002|Ma\xF1ana tengo la intenci\xF3n de salir.
you-to-omou|4|\uFF5E\u3088\u3046\u3068\u601D\u3046|pienso hacer\u2026|Forma volitiva + \u3068\u601D\u3046.|\u3046 \u3068 \u601D\u3046|\u65E5\u672C\u3078\u884C\u3053\u3046\u3068\u601D\u3046\u3002|Pienso ir a Jap\xF3n.
volitional|4|\uFF5E\u3088\u3046 / \uFF5E\u304A\u3046|hagamos\u2026 / voy a\u2026|Forma volitiva informal: \u884C\u304F \u2192 \u884C\u3053\u3046.|#\u52D5\u8A5E&@\u672A\u7136\u30A6 =\u3046;#\u52D5\u8A5E =\u3088\u3046&#\u52A9\u52D5\u8A5E|\u3055\u3042\u3001\u884C\u3053\u3046\uFF01|\xA1Bueno, vamos!
potential|4|\uFF5E\u3089\u308C\u308B / \uFF5E\u3048\u308B|poder hacer\u2026 / ser hecho|Con verbos en -eru/-iru, \u3089\u308C\u308B puede ser potencial o pasiva.|#\u52D5\u8A5E \u3089\u308C\u308B|\u3053\u306E\u9B5A\u306F\u98DF\u3079\u3089\u308C\u308B\u3002|Este pescado se puede comer.
passive|4|\uFF5E\u308C\u308B (pasiva)|ser \u2026-ado / me hicieron\u2026|Voz pasiva. A veces indica que algo molest\xF3 al hablante.|#\u52D5\u8A5E \u308C\u308B&#\u52D5\u8A5E|\u5148\u751F\u306B\u53F1\u3089\u308C\u305F\u3002|El profesor me rega\xF1\xF3.
causative|4|\uFF5E\u305B\u308B / \uFF5E\u3055\u305B\u308B|hacer o dejar que alguien haga\u2026|Causativa: obligar o permitir.|#\u52D5\u8A5E \u305B\u308B;#\u52D5\u8A5E \u3055\u305B\u308B;\u3059\u308B&=\u3055 \u305B\u308B|\u5B50\u4F9B\u306B\u91CE\u83DC\u3092\u98DF\u3079\u3055\u305B\u308B\u3002|Hago que mi hijo coma verduras.
te-shimau|4|\uFF5E\u3066\u3057\u307E\u3046 / \uFF5E\u3061\u3083\u3046|hacer por completo / lamentablemente\u2026|Acci\xF3n terminada o con arrepentimiento. Contracciones: \u3061\u3083\u3046, \u3058\u3083\u3046.|\u3066|\u3067 \u3057\u307E\u3046;\u3061\u3083\u3046;\u3058\u3083\u3046;\u3061\u307E\u3046|\u5BBF\u984C\u3092\u5FD8\u308C\u3066\u3057\u307E\u3063\u305F\u3002|Se me olvid\xF3 la tarea.
te-miru|4|\uFF5E\u3066\u307F\u308B|probar a hacer\u2026|Hacer algo para ver qu\xE9 pasa.|\u3066|\u3067 \u307F\u308B|\u898B\u308B|\u3053\u306E\u670D\u3092\u7740\u3066\u307F\u308B\u3002|Voy a probarme esta ropa.
te-oku|4|\uFF5E\u3066\u304A\u304F / \uFF5E\u3068\u304F|dejar hecho\u2026|Preparar algo de antemano o dejarlo as\xED.|\u3066|\u3067 \u304A\u304F;\u3068\u304F&#\u52D5\u8A5E|\u6C34\u3092\u8CB7\u3063\u3066\u304A\u304F\u3002|Dejo comprada el agua.
te-kureru|4|\uFF5E\u3066\u304F\u308C\u308B|hacer algo por m\xED|Alguien me hace un favor.|\u3066|\u3067 \u304F\u308C\u308B;\u3066|\u3067 \u304F\u308C $|\u53CB\u9054\u304C\u52A9\u3051\u3066\u304F\u308C\u305F\u3002|Un amigo me ayud\xF3.
te-ageru|4|\uFF5E\u3066\u3042\u3052\u308B / \uFF5E\u3066\u3084\u308B|hacer algo por alguien|Yo hago un favor. \uFF5E\u3066\u3084\u308B es brusco y muy usado en anime.|\u3066|\u3067 \u3042\u3052\u308B;\u3066|\u3067 \u3084\u308B|\u6559\u3048\u3066\u3042\u3052\u308B\u3002|Te lo ense\xF1o.
te-morau|4|\uFF5E\u3066\u3082\u3089\u3046|conseguir que alguien haga\u2026|Recibir un favor.|\u3066|\u3067 \u3082\u3089\u3046;\u3066|\u3067 \u3044\u305F\u3060\u304F|\u5148\u751F\u306B\u898B\u3066\u3082\u3089\u3046\u3002|Le pido al profesor que lo vea.
te-kuru|4|\uFF5E\u3066\u304F\u308B / \uFF5E\u3066\u3044\u304F|empezar a\u2026 / ir \u2026-ando|Cambio o movimiento hacia el hablante (\u304F\u308B) o alej\xE1ndose (\u3044\u304F).|\u3066|\u3067 \u304F\u308B|\u6765\u308B;\u3066|\u3067 \u3044\u304F|\u884C\u304F|\u5BD2\u304F\u306A\u3063\u3066\u304D\u305F\u3002|Est\xE1 empezando a hacer fr\xEDo.
te-ta|4|\uFF5E\u3066\u3044\u305F|estaba haciendo\u2026|Pasado de \uFF5E\u3066\u3044\u308B.|\u3066|\u3067 =\u3044 =\u305F;=\u3066|=\u3067 \u305F&=\u305F|\u5F7C\u3092\u5F85\u3063\u3066\u3044\u305F\u3002|Lo estaba esperando.
nakereba|4|\uFF5E\u306A\u3051\u308C\u3070\u306A\u3089\u306A\u3044|tener que\u2026|Obligaci\xF3n. Tambi\xE9n \uFF5E\u306A\u304D\u3083 y \uFF5E\u306A\u304F\u3061\u3083 al hablar.|=\u306A\u3051\u308C \u3070;\u306A\u304D\u3083;=\u306A\u304F \u3061\u3083;/\u306A\u304F\u3066\u306F(\u3044\u3051|\u306A\u3089)/|\u3082\u3046\u5E30\u3089\u306A\u3051\u308C\u3070\u306A\u3089\u306A\u3044\u3002|Ya tengo que irme a casa.
nakutemoii|4|\uFF5E\u306A\u304F\u3066\u3082\u3044\u3044|no hace falta\u2026|Ausencia de obligaci\xF3n.|=\u306A\u304F \u3066 \u3082 \u3044\u3044|\u6025\u304C\u306A\u304F\u3066\u3082\u3044\u3044\u3002|No hace falta que te apures.
tara|4|\uFF5E\u305F\u3089|si\u2026 / cuando\u2026|Condici\xF3n o momento en que algo se cumple.|=\u305F\u3089;=\u3060\u3089|\u96E8\u304C\u964D\u3063\u305F\u3089\u3001\u884C\u304B\u306A\u3044\u3002|Si llueve, no voy.
ba|4|\uFF5E\u3070|si\u2026 (condici\xF3n)|Condici\xF3n general: \u884C\u304F \u2192 \u884C\u3051\u3070.|#\u52D5\u8A5E&@\u4EEE\u5B9A \u3070;#\u5F62\u5BB9\u8A5E&@\u4EEE\u5B9A \u3070;=\u306A\u3089 =\u3070|\u6025\u3052\u3070\u9593\u306B\u5408\u3046\u3002|Si te apuras, llegas a tiempo.
nara|4|\uFF5E\u306A\u3089|si es el caso de\u2026|Retoma lo dicho y aconseja u opina.|#\u540D\u8A5E =\u306A\u3089;#\u52D5\u8A5E&@\u57FA\u672C =\u306A\u3089|\u541B\u306A\u3089\u3001\u3067\u304D\u308B\u3002|Si eres t\xFA, puedes.
to-cond|4|\uFF5E\u3068|cuando\u2026 / si\u2026 (siempre)|Resultado autom\xE1tico o habitual.|#\u52D5\u8A5E&@\u57FA\u672C \u3068&#\u63A5\u7D9A\u52A9\u8A5E|\u30DC\u30BF\u30F3\u3092\u62BC\u3059\u3068\u3001\u958B\u304F\u3002|Si presionas el bot\xF3n, se abre.
noni|4|\uFF5E\u306E\u306B|aunque\u2026 / a pesar de que\u2026|Contraste con sorpresa o frustraci\xF3n.|\u306E\u306B|\u7D04\u675F\u3057\u305F\u306E\u306B\u3001\u6765\u306A\u304B\u3063\u305F\u3002|Aunque lo prometi\xF3, no vino.
node|4|\uFF5E\u306E\u3067|porque\u2026 / como\u2026|Causa expresada con suavidad.|\u306E\u3067|\u71B1\u304C\u3042\u308B\u306E\u3067\u3001\u4F11\u307F\u307E\u3059\u3002|Como tengo fiebre, descansar\xE9.
kamo|4|\uFF5E\u304B\u3082\u3057\u308C\u306A\u3044|puede que\u2026 / quiz\xE1s\u2026|Posibilidad. Al hablar se acorta a \uFF5E\u304B\u3082.|\u304B\u3082|\u5F7C\u306F\u6765\u306A\u3044\u304B\u3082\u3057\u308C\u306A\u3044\u3002|Puede que \xE9l no venga.
hazu|4|\uFF5E\u306F\u305A|deber\xEDa\u2026 / se supone que\u2026|Expectativa basada en razones.|\u306F\u305A|\u3082\u3046\u7740\u3044\u305F\u306F\u305A\u3060\u3002|Ya deber\xEDa haber llegado.
sou-look|4|\uFF5E\u305D\u3046|parece que\u2026 (a simple vista)|Impresi\xF3n visual: ra\xEDz + \u305D\u3046.|#\u52D5\u8A5E&@\u9023\u7528 =\u305D\u3046;#\u5F62\u5BB9\u8A5E&@\u30AC\u30EB =\u305D\u3046|\u3053\u306E\u30B1\u30FC\u30AD\u306F\u7F8E\u5473\u3057\u305D\u3046\u3002|Este pastel se ve rico.
sou-hear|4|\uFF5E\u305D\u3046\u3060|dicen que\u2026|Informaci\xF3n o\xEDda: forma simple + \u305D\u3046\u3060.|#\u52D5\u8A5E&@\u57FA\u672C =\u305D\u3046;=\u305F =\u305D\u3046;#\u5F62\u5BB9\u8A5E&@\u57FA\u672C =\u305D\u3046|\u660E\u65E5\u306F\u96EA\u304C\u964D\u308B\u305D\u3046\u3060\u3002|Dicen que ma\xF1ana nieva.
you-da|4|\uFF5E\u3088\u3046\u3060 / \uFF5E\u307F\u305F\u3044|parece que\u2026 / como\u2026|Suposici\xF3n o comparaci\xF3n. \u307F\u305F\u3044 es m\xE1s informal.|/(?<![\u304C\u3092])\u307F\u305F\u3044/;\u3088\u3046&#\u540D\u8A5E \u3060|\u3067\u3059|\u306B|\u306A|\u5922\u307F\u305F\u3044\u3060\u3002|Es como un sue\xF1o.
rashii|4|\uFF5E\u3089\u3057\u3044|al parecer\u2026 / t\xEDpico de\u2026|Informaci\xF3n indirecta o cualidad t\xEDpica.|\u3089\u3057\u3044|\u5F7C\u306F\u75C5\u6C17\u3089\u3057\u3044\u3002|Al parecer est\xE1 enfermo.
you-ni-naru|4|\uFF5E\u3088\u3046\u306B\u306A\u308B|llegar a poder\u2026 / empezar a\u2026|Cambio gradual de capacidad o h\xE1bito.|\u3088\u3046 \u306B \u306A\u308B|\u6F22\u5B57\u304C\u8AAD\u3081\u308B\u3088\u3046\u306B\u306A\u3063\u305F\u3002|Llegu\xE9 a poder leer kanji.
you-ni-suru|4|\uFF5E\u3088\u3046\u306B\u3059\u308B|procurar\u2026|Esfuerzo por mantener un h\xE1bito.|\u3088\u3046 \u306B \u3059\u308B|\u65E9\u304F\u8D77\u304D\u308B\u3088\u3046\u306B\u3059\u308B\u3002|Procuro levantarme temprano.
tame-ni|4|\uFF5E\u305F\u3081\u306B|para\u2026 / por\u2026|Objetivo o beneficiario.|\u305F\u3081 \u306B|\u5BB6\u65CF\u306E\u305F\u3081\u306B\u50CD\u304F\u3002|Trabajo por mi familia.
nasai|4|\uFF5E\u306A\u3055\u3044|haz\u2026 (orden suave)|Orden de padres o profesores.|#\u52D5\u8A5E \u306A\u3055\u3044|\u306A\u3055\u308B|\u65E9\u304F\u5BDD\u306A\u3055\u3044\u3002|Acu\xE9state ya.
imperative|4|Imperativo (\uFF5E\u308D / \uFF5E\u3048)|\xA1haz\u2026!|Orden directa y fuerte. Muy com\xFAn en peleas de anime.|#\u52D5\u8A5E&@\u547D\u4EE4|\u65E9\u304F\u9003\u3052\u308D\uFF01|\xA1Huye r\xE1pido!
na-prohib|4|\uFF5E\u306A (prohibici\xF3n)|\xA1no hagas\u2026!|Forma diccionario + \u306A: prohibici\xF3n brusca.|#\u52D5\u8A5E&@\u57FA\u672C =\u306A $|\u3053\u3053\u306B\u6765\u308B\u306A\uFF01|\xA1No vengas aqu\xED!
to-iu|4|\uFF5E\u3068\u3044\u3046|llamado\u2026 / que dice\u2026|Da nombre o contenido.|\u3068 \u3044\u3046|\u8A00\u3046;\u3068\u3044\u3046|\u7530\u4E2D\u3068\u3044\u3046\u4EBA\u3002|Una persona llamada Tanaka.
to-omou|4|\uFF5E\u3068\u601D\u3046|creo que\u2026|Opini\xF3n propia.|\u3068 \u601D\u3046|\u305D\u308C\u306F\u6B63\u3057\u3044\u3068\u601D\u3046\u3002|Creo que eso es correcto.
shi|4|\uFF5E\u3057|y adem\xE1s\u2026|Enumera razones o caracter\xEDsticas.|=\u3057&#\u52A9\u8A5E|\u5B89\u3044\u3057\u3001\u7F8E\u5473\u3057\u3044\u3057\u3001\u6700\u9AD8\u3060\u3002|Es barato, rico, es lo mejor.
kadouka|4|\uFF5E\u304B\u3069\u3046\u304B|si\u2026 o no|Pregunta indirecta.|/\u304B\u3069\u3046\u304B/|\u884C\u304F\u304B\u3069\u3046\u304B\u5206\u304B\u3089\u306A\u3044\u3002|No s\xE9 si ir o no.
yasui|4|\uFF5E\u3084\u3059\u3044 / \uFF5E\u306B\u304F\u3044|f\xE1cil / dif\xEDcil de\u2026|Se une a la ra\xEDz del verbo.|#\u52D5\u8A5E&@\u9023\u7528 \u3084\u3059\u3044|\u306B\u304F\u3044|\u3065\u3089\u3044|\u3053\u306E\u672C\u306F\u8AAD\u307F\u3084\u3059\u3044\u3002|Este libro es f\xE1cil de leer.
hajimeru|4|\uFF5E\u59CB\u3081\u308B / \uFF5E\u51FA\u3059|empezar a\u2026|Inicio de una acci\xF3n.|#\u52D5\u8A5E&@\u9023\u7528 \u59CB\u3081\u308B|\u51FA\u3059|\u306F\u3058\u3081\u308B|\u3060\u3059|\u96E8\u304C\u964D\u308A\u59CB\u3081\u305F\u3002|Empez\xF3 a llover.
owaru|4|\uFF5E\u7D42\u308F\u308B|terminar de\u2026|Fin de una acci\xF3n.|#\u52D5\u8A5E&@\u9023\u7528 \u7D42\u308F\u308B|\u304A\u308F\u308B|\u672C\u3092\u8AAD\u307F\u7D42\u308F\u3063\u305F\u3002|Termin\xE9 de leer el libro.
dake|4|\uFF5E\u3060\u3051|solo\u2026|L\xEDmite, en frases afirmativas.|\u3060\u3051|\u4E00\u3064\u3060\u3051\u304F\u3060\u3055\u3044\u3002|Deme solo uno.
shika|4|\uFF5E\u3057\u304B\uFF5E\u306A\u3044|nada m\xE1s que\u2026|Siempre con verbo negativo.|\u3057\u304B|\u767E\u5186\u3057\u304B\u306A\u3044\u3002|No tengo m\xE1s que cien yenes.
tokoro|4|\uFF5E\u3068\u3053\u308D|estar a punto de / justo ahora|Con diccionario: a punto de; con \u3066\u3044\u308B: en medio de; con \u305F: acabar de.|#\u52D5\u8A5E&@\u57FA\u672C \u3068\u3053\u308D \u3060|\u3067\u3059;=\u305F \u3068\u3053\u308D \u3060|\u3067\u3059|\u4ECA\u51FA\u304B\u3051\u308B\u3068\u3053\u308D\u3060\u3002|Estoy a punto de salir.
bakari|3|\uFF5E\u3070\u304B\u308A|reci\xE9n\u2026 / solo hacer\u2026|Con \u305F: acaba de ocurrir. Con \u3066\u3044\u308B: solo hace eso.|\u3070\u304B\u308A;\u3070\u3063\u304B\u308A|\u65E5\u672C\u306B\u6765\u305F\u3070\u304B\u308A\u3060\u3002|Acabo de llegar a Jap\xF3n.
te-hoshii|3|\uFF5E\u3066\u307B\u3057\u3044|quiero que (t\xFA)\u2026|Deseo de que otra persona haga algo.|\u3066|\u3067 \u307B\u3057\u3044|\u6B32\u3057\u3044|\u3082\u3046\u6CE3\u304B\u306A\u3044\u3067\u307B\u3057\u3044\u3002|Quiero que ya no llores.
koto-ni-suru|3|\uFF5E\u3053\u3068\u306B\u3059\u308B|decidir\u2026|Decisi\xF3n propia.|\u3053\u3068 \u306B \u3059\u308B|\u4F1A\u793E\u3092\u8F9E\u3081\u308B\u3053\u3068\u306B\u3057\u305F\u3002|Decid\xED dejar la empresa.
koto-ni-naru|3|\uFF5E\u3053\u3068\u306B\u306A\u308B|se decidi\xF3 que\u2026 / acaba siendo\u2026|Resultado que no depende solo del hablante.|\u3053\u3068 \u306B \u306A\u308B|\u6765\u6708\u5F15\u3063\u8D8A\u3059\u3053\u3068\u306B\u306A\u3063\u305F\u3002|Se decidi\xF3 que me mudo el pr\xF3ximo mes.
koto-da|3|\uFF5E\u3053\u3068\u306F\u306A\u3044|no hace falta\u2026|No hay necesidad de hacerlo.|#\u52D5\u8A5E&@\u57FA\u672C \u3053\u3068 \u306F =\u306A\u3044|\u5FC3\u914D\u3059\u308B\u3053\u3068\u306F\u306A\u3044\u3002|No hace falta preocuparse.
wake-ga-nai|3|\uFF5E\u308F\u3051\u304C\u306A\u3044|es imposible que\u2026|Negaci\xF3n fuerte de una posibilidad.|\u308F\u3051|\u8A33 \u304C|\u306F|\u3082 =\u306A\u3044;\u308F\u3051|\u8A33 =\u306A\u3044|\u8CA0\u3051\u308B\u308F\u3051\u304C\u306A\u3044\u3002|Es imposible que pierda.
wake-da|3|\uFF5E\u308F\u3051\u3060|con raz\xF3n\u2026 / es decir\u2026|Conclusi\xF3n l\xF3gica.|\u308F\u3051|\u8A33 \u3060|\u3067\u3059;\u308F\u3051 $|\u3060\u304B\u3089\u5BD2\u3044\u308F\u3051\u3060\u3002|Con raz\xF3n hace fr\xEDo.
ni-chigainai|3|\uFF5E\u306B\u9055\u3044\u306A\u3044|sin duda\u2026|Certeza por deducci\xF3n.|\u306B \u9055\u3044 =\u306A\u3044;\u306B \u3061\u304C\u3044 =\u306A\u3044;/\u306B(\u9055\u3044|\u3061\u304C\u3044)(\u306A\u3044|\u3042\u308A\u307E\u305B\u3093)/|\u5F7C\u304C\u72AF\u4EBA\u306B\u9055\u3044\u306A\u3044\u3002|Sin duda \xE9l es el culpable.
te-tamaranai|3|\uFF5E\u3066\u305F\u307E\u3089\u306A\u3044 / \uFF5E\u3066\u3057\u3087\u3046\u304C\u306A\u3044|much\xEDsimo / no aguantar de\u2026|Sensaci\xF3n muy intensa.|\u3066|\u3067 \u305F\u307E\u3089\u306A\u3044;/[\u3066\u3067]\u3057(\u3087\u3046|\u304B\u305F)\u304C?\u306A\u3044/|\u6691\u304F\u3066\u305F\u307E\u3089\u306A\u3044\u3002|No aguanto el calor.
toori|3|\uFF5E\u3068\u304A\u308A|tal como\u2026|De acuerdo con lo dicho o visto.|\u3068\u304A\u308A|\u901A\u308A|\u3069\u304A\u308A&#\u540D\u8A5E|\u79C1\u306E\u8A00\u3046\u3068\u304A\u308A\u306B\u3057\u3066\u3002|Haz tal como digo.
uchi-ni|3|\uFF5E\u3046\u3061\u306B|mientras\u2026 / antes de que\u2026|Aprovechar un estado antes de que cambie.|\u3046\u3061 \u306B|\u71B1\u3044\u3046\u3061\u306B\u98DF\u3079\u3066\u3002|C\xF3melo mientras est\xE1 caliente.
okage|3|\uFF5E\u304A\u304B\u3052\u3067|gracias a\u2026|Causa con buen resultado.|\u304A\u304B\u3052|\u304A\u852D|\u304A\u9670|\u541B\u306E\u304A\u304B\u3052\u3067\u52DD\u3063\u305F\u3002|Ganamos gracias a ti.
sei|3|\uFF5E\u305B\u3044\u3067|por culpa de\u2026|Causa con mal resultado.|\u305B\u3044 \u3067|\u3060|\u306B|\u4FFA\u306E\u305B\u3044\u3067\u8CA0\u3051\u305F\u3002|Perdimos por mi culpa.
ni-tsuite|3|\uFF5E\u306B\u3064\u3044\u3066|sobre\u2026, acerca de\u2026|Tema del que se habla.|\u306B\u3064\u3044\u3066;\u306B \u3064\u3044|\u3064\u304F \u3066|\u65E5\u672C\u306E\u6B74\u53F2\u306B\u3064\u3044\u3066\u8A71\u3059\u3002|Hablo sobre la historia de Jap\xF3n.
ni-yotte|3|\uFF5E\u306B\u3088\u3063\u3066|seg\xFAn\u2026 / por medio de\u2026|Medio, causa o variaci\xF3n.|\u306B\u3088\u3063\u3066;\u306B \u3088\u308B \u3066;\u306B\u3088\u308A;/\u306B\u3088(\u3063\u3066|\u308A|\u308C\u3070|\u308B\u3068)/|\u4EBA\u306B\u3088\u3063\u3066\u9055\u3046\u3002|Es distinto seg\xFAn la persona.
toshite|3|\uFF5E\u3068\u3057\u3066|como, en calidad de\u2026|Rol o funci\xF3n.|\u3068\u3057\u3066|\u53CB\u9054\u3068\u3057\u3066\u8A00\u3046\u3002|Te lo digo como amigo.
ni-totte|3|\uFF5E\u306B\u3068\u3063\u3066|para\u2026 (desde su punto de vista)|Valoraci\xF3n desde una persona.|\u306B\u3068\u3063\u3066;/\u306B\u3068\u3063\u3066/|\u79C1\u306B\u3068\u3063\u3066\u5927\u5207\u306A\u4EBA\u3002|Una persona importante para m\xED.
hodo|3|\uFF5E\u307B\u3069|tanto que\u2026 / tanto como\u2026|Grado o comparaci\xF3n.|\u307B\u3069|\u6B7B\u306C\u307B\u3069\u75B2\u308C\u305F\u3002|Estoy muerto de cansancio.
sae|3|\uFF5E\u3055\u3048|incluso\u2026 / con tal de que\u2026|Ejemplo extremo. Con \u3070: basta con.|\u3055\u3048|\u541B\u3055\u3048\u3044\u308C\u3070\u3044\u3044\u3002|Basta con que est\xE9s t\xFA.
kuse|3|\uFF5E\u304F\u305B\u306B|a pesar de que\u2026 (reproche)|Cr\xEDtica al comportamiento.|\u304F\u305B \u306B|\u77E5\u3063\u3066\u3044\u308B\u304F\u305B\u306B\u8A00\u308F\u306A\u3044\u3002|Lo sabe, y aun as\xED no lo dice.
teki|3|\uFF5E\u3063\u3051|\xBFera que\u2026?|El hablante intenta recordar.|\u3063\u3051|\u4ECA\u65E5\u306F\u4F55\u66DC\u65E5\u3060\u3063\u3051\u3002|\xBFQu\xE9 d\xEDa era hoy?
tte|3|\uFF5E\u3063\u3066|dicen que\u2026 / eso de\u2026|Cita o tema, informal.|=\u3063\u3066&#\u52A9\u8A5E|\u5F7C\u306F\u6765\u306A\u3044\u3063\u3066\u3002|Dice que no viene.
nante|3|\uFF5E\u306A\u3093\u3066|algo como\u2026 (sorpresa o desprecio)|Muestra emoci\xF3n ante lo dicho.|\u306A\u3093\u3066;=\u306A\u3093\u304B&#\u52A9\u8A5E|\u8CA0\u3051\u308B\u306A\u3093\u3066\u4FE1\u3058\u3089\u308C\u306A\u3044\u3002|No puedo creer que haya perdido.
mama|3|\uFF5E\u307E\u307E|tal como estaba\u2026|Un estado se mantiene sin cambios.|\u307E\u307E|\u96FB\u6C17\u3092\u3064\u3051\u305F\u307E\u307E\u5BDD\u305F\u3002|Me dorm\xED con la luz encendida.
zu-ni|3|\uFF5E\u305A\u306B|sin hacer\u2026|Equivale a \uFF5E\u306A\u3044\u3067, m\xE1s formal.|#\u52D5\u8A5E =\u305A \u306B;#\u52D5\u8A5E =\u305A|\u4F55\u3082\u8A00\u308F\u305A\u306B\u5E30\u3063\u305F\u3002|Se fue sin decir nada.
beki|3|\uFF5E\u3079\u304D|deber (moral)|Lo correcto seg\xFAn el hablante.|\u3079\u304D;=\u3079\u304D|\u7D04\u675F\u306F\u5B88\u308B\u3079\u304D\u3060\u3002|Las promesas deben cumplirse.
mono-ka|2|\uFF5E\u3082\u306E\u304B / \uFF5E\u3082\u3093\u304B|\xA1jam\xE1s\u2026!|Negaci\xF3n emocional fuerte.|\u3082\u306E|\u3082\u3093 =\u304B|\u8CA0\u3051\u308B\u3082\u306E\u304B\uFF01|\xA1Jam\xE1s perder\xE9!
mono|2|\uFF5E\u3082\u306E / \uFF5E\u3082\u3093|es que\u2026 (excusa)|Da una raz\xF3n con tono personal o infantil.|#\u52A9\u52D5\u8A5E|#\u5F62\u5BB9\u8A5E =\u3082\u3093|=\u3082\u306E $|\u3060\u3063\u3066\u3001\u6016\u3044\u3093\u3060\u3082\u3093\u3002|Es que me da miedo.
shikanai|2|\uFF5E\u3057\u304B\u306A\u3044|no queda m\xE1s que\u2026|\xDAnica opci\xF3n.|#\u52D5\u8A5E&@\u57FA\u672C \u3057\u304B =\u306A\u3044|\u3084\u308B\u3057\u304B\u306A\u3044\u3002|No queda m\xE1s que hacerlo.
kagiri|2|\uFF5E\u9650\u308A|mientras\u2026 / hasta donde\u2026|L\xEDmite o condici\xF3n.|\u9650\u308A|\u304B\u304E\u308A|\u751F\u304D\u3066\u3044\u308B\u9650\u308A\u3001\u8AE6\u3081\u306A\u3044\u3002|Mientras viva, no me rendir\xE9.
nuku|2|\uFF5E\u629C\u304F / \uFF5E\u304D\u308B|hacer hasta el final\u2026|Completar algo por completo.|#\u52D5\u8A5E&@\u9023\u7528 \u629C\u304F|\u5207\u308B|\u304D\u308B|\u6700\u5F8C\u307E\u3067\u6226\u3044\u629C\u304F\u3002|Luchar\xE9 hasta el final.
kakeru|2|\uFF5E\u304B\u3051\u308B|estar a medio\u2026|Acci\xF3n empezada o a punto de ocurrir.|/(\u6B7B\u306B|\u8A00\u3044|\u3084\u308A|\u98DF\u3079|\u98F2\u307F|\u8AAD\u307F|\u58CA\u308C|\u5FD8\u308C)\u304B\u3051(\u305F|\u3066|\u308B|\u306E)/|\u6B7B\u306B\u304B\u3051\u305F\u3002|Casi me muero.
eru|2|\uFF5E\u5F97\u308B / \uFF5E\u5F97\u306A\u3044|puede / no puede ocurrir|Posibilidad en estilo formal.|#\u52D5\u8A5E&@\u9023\u7528 \u5F97\u308B;/\u3042\u308A(\u5F97|\u3048)(\u308B|\u306A\u3044)/|\u305D\u3093\u306A\u3053\u3068\u306F\u3042\u308A\u5F97\u306A\u3044\u3002|Eso es imposible.
dokoroka|2|\uFF5E\u3069\u3053\u308D\u304B|lejos de\u2026 / ni siquiera\u2026|La realidad es lo opuesto o peor.|\u3069\u3053\u308D\u304B;\u3069\u3053\u308D|\u4F11\u3080\u3069\u3053\u308D\u304B\u3001\u5BDD\u308B\u6642\u9593\u3082\u306A\u3044\u3002|Lejos de descansar, ni tengo tiempo de dormir.
ni-kansuru|2|\uFF5E\u306B\u95A2\u3059\u308B|relacionado con\u2026|Versi\xF3n formal de \u306B\u3064\u3044\u3066.|\u306B\u95A2\u3059\u308B;\u306B\u95A2\u3057\u3066;/\u306B\u95A2(\u3059\u308B|\u3057\u3066)/|\u4E8B\u4EF6\u306B\u95A2\u3059\u308B\u60C5\u5831\u3002|Informaci\xF3n relacionada con el caso.
ippou|2|\uFF5E\u4E00\u65B9|por un lado\u2026 / cada vez m\xE1s\u2026|Contraste o tendencia.|\u4E00\u65B9|\u7269\u4FA1\u306F\u4E0A\u304C\u308B\u4E00\u65B9\u3060\u3002|Los precios no dejan de subir.
sue-ni|2|\uFF5E\u672B\u306B|despu\xE9s de mucho\u2026|Resultado tras un proceso largo.|\u672B \u306B|\u60A9\u3093\u3060\u672B\u306B\u6C7A\u3081\u305F\u3002|Lo decid\xED despu\xE9s de pensarlo mucho.
ijou|2|\uFF5E\u4EE5\u4E0A\uFF08\u306F\uFF09|ya que\u2026|Como es un hecho, corresponde actuar.|#\u52D5\u8A5E|#\u52A9\u52D5\u8A5E \u4EE5\u4E0A|\u7D04\u675F\u3057\u305F\u4EE5\u4E0A\u3001\u5B88\u308B\u3002|Ya que lo promet\xED, lo cumplo.
zaru-o-enai|2|\uFF5E\u3056\u308B\u3092\u5F97\u306A\u3044|no tener m\xE1s remedio que\u2026|Obligaci\xF3n por las circunstancias.|/\u3056\u308B\u3092(\u5F97|\u3048)/|\u8A8D\u3081\u3056\u308B\u3092\u5F97\u306A\u3044\u3002|No tengo m\xE1s remedio que admitirlo.
mai|1|\uFF5E\u307E\u3044|no pienso\u2026 / seguramente no\u2026|Voluntad o suposici\xF3n negativa, literario.|=\u307E\u3044|\u4E8C\u5EA6\u3068\u884C\u304F\u307E\u3044\u3002|No pienso ir nunca m\xE1s.
ga-hayai-ka|1|\uFF5E\u304C\u65E9\u3044\u304B / \uFF5E\u3084\u5426\u3084|apenas\u2026 / en cuanto\u2026|Una acci\xF3n sigue de inmediato a otra.|/\u304C\u65E9\u3044\u304B|\u3084\u5426\u3084|\u3084\u3044\u306A\u3084/|\u5F7C\u306F\u5E30\u308B\u3084\u5426\u3084\u5BDD\u305F\u3002|En cuanto lleg\xF3, se durmi\xF3.
nagara-mo|1|\uFF5E\u306A\u304C\u3089\u3082|aunque\u2026|Contraste, literario.|\u306A\u304C\u3089 \u3082|\u72ED\u3044\u306A\u304C\u3089\u3082\u697D\u3057\u3044\u5BB6\u3002|Una casa peque\xF1a, pero alegre.
nakushite|1|\uFF5E\u306A\u304F\u3057\u3066|sin\u2026|Sin A no es posible B.|/\u306A\u304F\u3057\u3066/|\u52AA\u529B\u306A\u304F\u3057\u3066\u6210\u529F\u306F\u306A\u3044\u3002|Sin esfuerzo no hay \xE9xito.
taru-mono|1|\uFF5E\u305F\u308B\u8005|alguien que se precie de ser\u2026|Posici\xF3n que exige cierta conducta.|/\u305F\u308B(\u8005|\u3082\u306E)/|\u9A0E\u58EB\u305F\u308B\u8005\u3001\u9003\u3052\u3066\u306F\u306A\u3089\u306C\u3002|Un caballero no debe huir.
gotoki|1|\uFF5E\u3054\u3068\u304D / \uFF5E\u3054\u3068\u304F|como\u2026 / alguien como\u2026|Comparaci\xF3n literaria. Despectivo sobre personas.|\u3054\u3068\u304D|\u5982\u304D|\u3054\u3068\u304F|\u5982\u304F|\u3054\u3068\u3057|\u8CB4\u69D8\u3054\u3068\u304D\u306B\u8CA0\u3051\u306A\u3044\u3002|No perder\xE9 contra alguien como t\xFA.
nu|1|\uFF5E\u306C|no\u2026 (arcaico)|Negaci\xF3n antigua. La usan samur\xE1is y villanos.|#\u52D5\u8A5E =\u306C|\u8A31\u3055\u306C\uFF01|\xA1No lo perdonar\xE9!
kiwamarinai|1|\uFF5E\u6975\u307E\u308A\u306A\u3044|extremadamente\u2026|Grado m\xE1ximo, en general negativo.|/(\u6975|\u304D\u308F)\u307E\u308A\u306A\u3044/|\u5931\u793C\u6975\u307E\u308A\u306A\u3044\u3002|Es extremadamente grosero.
tokoro-de|1|\uFF5E\u305F\u3068\u3053\u308D\u3067|aunque\u2026, no sirve|Hacerlo no cambiar\xEDa el resultado.|=\u305F|=\u3060 \u3068\u3053\u308D \u3067|\u3068\u3053\u308D\u3067|\u4ECA\u66F4\u8B1D\u3063\u305F\u3068\u3053\u308D\u3067\u9045\u3044\u3002|Aunque te disculpes ahora, es tarde.
de-are|1|\uFF5E\u3067\u3042\u308C|sea\u2026 lo que sea|Concesi\xF3n formal.|=\u3067 =\u3042\u308C|\u8AB0\u3067\u3042\u308C\u3001\u8A31\u3055\u306A\u3044\u3002|Sea quien sea, no lo perdonar\xE9.
`;
  var GRAMMAR = RAW.trim().split("\n").map((line) => {
    const f = line.split("|");
    const [id, level, form, meaning2, note] = f;
    const es2 = f.pop(), ja2 = f.pop();
    const pat = f.slice(5).join("|");
    return { id, level: +level, form, meaning: meaning2, note, ja: ja2, es: es2, alts: splitAlts(pat) };
  });
  function splitAlts(p) {
    return p.split(/;(?![^/]*\/(?:;|$))/).map((a) => a.startsWith("/") ? new RegExp(a.slice(1, -1)) : a.trim().split(" ").map((el) => el.split("|").map((x) => x.split("&"))));
  }

  // src/lib/conj.js
  var ROW = { \u3046: "\u308F\u3044\u3046\u3048\u304A", \u304F: "\u304B\u304D\u304F\u3051\u3053", \u3050: "\u304C\u304E\u3050\u3052\u3054", \u3059: "\u3055\u3057\u3059\u305B\u305D", \u3064: "\u305F\u3061\u3064\u3066\u3068", \u306C: "\u306A\u306B\u306C\u306D\u306E", \u3076: "\u3070\u3073\u3076\u3079\u307C", \u3080: "\u307E\u307F\u3080\u3081\u3082", \u308B: "\u3089\u308A\u308B\u308C\u308D" };
  var TE = { \u3046: "\u3063\u3066", \u3064: "\u3063\u3066", \u308B: "\u3063\u3066", \u304F: "\u3044\u3066", \u3050: "\u3044\u3067", \u3059: "\u3057\u3066", \u306C: "\u3093\u3067", \u3076: "\u3093\u3067", \u3080: "\u3093\u3067" };
  function conjugate(w, cls) {
    if (/^adj-i/.test(cls)) {
      const s = cls === "adj-ix" || w === "\u3044\u3044" ? w.replace(/(いい|良い|よい)$/, (x) => x === "\u826F\u3044" ? "\u826F" : "\u3088") : w.slice(0, -1);
      return [["Presente o futuro", w], ["Pasado", s + "\u304B\u3063\u305F"], ["Negativo", s + "\u304F\u306A\u3044"], ["Pasado negativo", s + "\u304F\u306A\u304B\u3063\u305F"], ["Presente cort\xE9s", w + "\u3067\u3059"], ["Pasado cort\xE9s", s + "\u304B\u3063\u305F\u3067\u3059"], ["Conexi\xF3n (y\u2026)", s + "\u304F\u3066"], ["Condicional (si\u2026)", s + "\u3051\u308C\u3070"], ["Adverbio (-mente)", s + "\u304F"]];
    }
    let a, i, e, o, te, pot, pas, cau, imp, vol, r = w.slice(0, -1);
    if (cls === "v1" || cls === "v1-s") {
      a = i = r;
      e = r + "\u308C";
      te = r + "\u3066";
      pot = pas = r + "\u3089\u308C\u308B";
      cau = r + "\u3055\u305B\u308B";
      imp = cls === "v1-s" ? r : r + "\u308D";
      vol = r + "\u3088\u3046";
    } else if (cls === "vk") {
      const k = w.endsWith("\u6765\u308B"), p = w.slice(0, -2);
      r = k ? p + "\u6765" : null;
      const f = (x) => k ? p + "\u6765" : p + x;
      a = f("\u3053");
      i = f("\u304D");
      e = f("\u304F") + "\u308C";
      te = f("\u304D") + "\u3066";
      pot = pas = f("\u3053") + "\u3089\u308C\u308B";
      cau = f("\u3053") + "\u3055\u305B\u308B";
      imp = f("\u3053") + "\u3044";
      vol = f("\u3053") + "\u3088\u3046";
    } else if (/^vs/.test(cls)) {
      const p = w.endsWith("\u3059\u308B") ? w.slice(0, -2) : w;
      w = p + "\u3059\u308B";
      a = i = p + "\u3057";
      e = p + "\u3059\u308C";
      te = p + "\u3057\u3066";
      pot = p + "\u3067\u304D\u308B";
      pas = p + "\u3055\u308C\u308B";
      cau = p + "\u3055\u305B\u308B";
      imp = p + "\u3057\u308D";
      vol = p + "\u3057\u3088\u3046";
    } else if (/^v5/.test(cls)) {
      const u = w.at(-1), R2 = ROW[u];
      if (!R2) return null;
      a = r + R2[0];
      i = r + (cls === "v5aru" ? "\u3044" : R2[1]);
      e = r + R2[3];
      te = r + (cls === "v5k-s" ? "\u3063\u3066" : cls === "v5u-s" ? "\u3046\u3066" : TE[u]);
      pot = e + "\u308B";
      pas = a + "\u308C\u308B";
      cau = a + "\u305B\u308B";
      imp = cls === "v5aru" ? i : e;
      vol = r + R2[4] + "\u3046";
    } else return null;
    const neg = cls === "v5r-i" ? r.slice(0, -1) + "\u306A\u3044" : a + "\u306A\u3044", ta = te.replace(/て$/, "\u305F").replace(/で$/, "\u3060");
    return [
      ["Presente o futuro", w],
      ["Pasado", ta],
      ["Negativo", neg],
      ["Pasado negativo", neg.slice(0, -1) + "\u304B\u3063\u305F"],
      ["Presente o futuro cort\xE9s", i + "\u307E\u3059"],
      ["Pasado cort\xE9s", i + "\u307E\u3057\u305F"],
      ["Negativo cort\xE9s", i + "\u307E\u305B\u3093"],
      ["Pasado negativo cort\xE9s", i + "\u307E\u305B\u3093\u3067\u3057\u305F"],
      ["Conexi\xF3n -te (y\u2026)", te],
      ["En curso (estar \u2026-ando)", te + "\u3044\u308B"],
      ["Deseo (querer\u2026)", i + "\u305F\u3044"],
      ["Propuesta (hagamos\u2026)", vol],
      ["Imperativo (\xA1haz\u2026!)", imp],
      ["Poder hacer", pot],
      ["Pasiva (ser \u2026-ado)", pas],
      ["Causativa (hacer que\u2026)", cau],
      ["Condicional (si\u2026)", e + "\u3070"],
      ["Condicional -tara (si\u2026 / cuando\u2026)", ta + "\u3089"]
    ];
  }
  var FUT = /^(明日|あした|明後日|あさって|来週|来月|来年|今度|これから|もうすぐ|いつか|将来|未来|後で|あとで|次|今夜|今晩)$/;
  var HAB = /^(毎日|毎朝|毎晩|毎週|毎月|毎年|いつも|よく|時々)$/;
  function tenses(words) {
    const fut = words.find((w) => FUT.test(w.s) || FUT.test(w.base)), hab = words.find((w) => HAB.test(w.s));
    const out2 = [];
    words.forEach((w, k) => {
      if (w.punct || !(/^(verbo|adjetivo -i|cópula)/.test(w.pos) || w.parts?.length)) return;
      const c = w.conj.join("|"), neg = /negativo/.test(c), p = w.parts || [], last = p.filter((x) => x.note !== "cort\xE9s").at(-1);
      const past = /pasado/.test(c) || /^(だった|でした)$/.test(w.s) || /^(verbo|adjetivo)/.test(w.pos) && last?.note === "pasado";
      const cont = /en curso/.test(c), n = neg ? " negativo" : "";
      let label, why;
      if (/obligación/.test(c)) {
        label = "Obligaci\xF3n";
        why = "Dice lo que hay que hacer, ahora o m\xE1s adelante.";
      } else if (/propuesta/.test(c)) {
        label = "Futuro como intenci\xF3n";
        why = "La forma en -\u3046 / -\u3088\u3046 propone algo o anuncia lo que se va a hacer.";
      } else if (/imperativo/.test(c)) {
        label = "Orden";
        why = "No tiene tiempo: pide que la acci\xF3n ocurra ya.";
      } else if (past && cont) {
        label = "Pasado en curso" + n;
        why = "\u3066\u3044\u305F cuenta lo que estaba pasando en un momento anterior.";
      } else if (past) {
        label = "Pasado" + n;
        why = `${/だ$/.test(w.s) && w.pos === "verbo" ? "La terminaci\xF3n \u3060" : "La terminaci\xF3n \u305F"} indica que ya ocurri\xF3.`;
      } else if (cont) {
        label = "Presente en curso" + n;
        why = "\u3066\u3044\u308B indica que est\xE1 pasando ahora o que el resultado sigue vigente.";
      } else if (last && /conexión|condicional|mientras/.test(last.note)) {
        label = "Sin tiempo propio";
        why = "Es una forma de enlace. El tiempo lo marca el \xFAltimo verbo de la frase.";
      } else if (fut) {
        label = "Futuro" + n;
        why = `El verbo est\xE1 en presente; \xAB${fut.s}\xBB sit\xFAa la acci\xF3n en el futuro. El japon\xE9s no tiene una terminaci\xF3n de futuro.`;
      } else if (hab) {
        label = "Presente habitual" + n;
        why = `\xAB${hab.s}\xBB muestra que es una costumbre.`;
      } else if (w.pos === "verbo" && !/^(ある|いる|できる|わかる|分かる)$/.test(w.base)) {
        label = "Presente o futuro" + n;
        why = "La misma forma sirve para \xABhago\xBB y \xABhar\xE9\xBB; decide el contexto.";
      } else {
        label = "Presente" + n;
        why = "Describe c\xF3mo es o est\xE1 algo ahora.";
      }
      out2.push({ k, label, why });
    });
    return out2;
  }
  var q = (s) => `\xAB${s}\xBB`;
  var CASE = {
    \u306F: (p) => `Marca ${p} como tema: de eso habla la frase.`,
    \u304C: (p) => `Marca ${p} como sujeto: quien hace la acci\xF3n o tiene la cualidad.`,
    \u3092: (p) => `Marca ${p} como objeto: recibe la acci\xF3n del verbo.`,
    \u306B: (p) => `Une ${p} al verbo como destino, momento, lugar o receptor.`,
    \u3078: (p) => `Indica direcci\xF3n: hacia ${p}.`,
    \u3067: (p) => `Indica que ${p} es el lugar donde ocurre la acci\xF3n, o el medio con que se hace.`,
    \u3068: (p) => `Une ${p} con lo que sigue: \xABy\xBB, \xABcon\xBB o, tras una cita, \xABque\xBB.`,
    \u3082: (p) => `A\xF1ade ${p} a lo ya dicho: \xABtambi\xE9n\xBB o, en negativo, \xABtampoco\xBB.`,
    \u306E: (p) => `Conecta ${p} con lo que sigue: posesi\xF3n o descripci\xF3n (\xABde\xBB).`,
    \u304B\u3089: (p) => `Punto de partida: desde ${p}.`,
    \u307E\u3067: (p) => `Punto final: hasta ${p}.`,
    \u3088\u308A: (p) => `Comparaci\xF3n: m\xE1s que ${p}.`,
    \u3084: (p) => `Lista abierta: ${p}, entre otros.`,
    \u304B: () => "Convierte la frase en pregunta, o expresa \xABo\xBB.",
    \u3060\u3051: (p) => `Limita: solo ${p}.`,
    \u3057\u304B: (p) => `Limita con verbo negativo: nada m\xE1s que ${p}.`,
    \u3063\u3066: (p) => `Cita o retoma ${p}: \xABque\u2026\xBB, \xABeso de\u2026\xBB.`,
    \u306D: () => "Cierra la frase buscando acuerdo: \xAB\xBFverdad?\xBB.",
    \u3088: () => "Cierra la frase con seguridad: \xABte lo digo\xBB.",
    \u306A: () => "Al final expresa emoci\xF3n; tras un verbo en forma b\xE1sica, proh\xEDbe.",
    \u305E: () => "Cierra la frase con fuerza.",
    \u3055: () => "\xC9nfasis informal.",
    \u308F: () => "\xC9nfasis suave."
  };
  var LINK = {
    \u3066: "Enlaza con la acci\xF3n siguiente: \xABy\xBB, \xABy entonces\xBB.",
    \u3067: "Enlaza con la acci\xF3n siguiente: \xABy\xBB, \xABy entonces\xBB.",
    \u304B\u3089: "Conector de causa: lo anterior es el motivo (\xABporque\xBB, \xABas\xED que\xBB).",
    \u306E\u3067: "Conector de causa suave: \xABcomo\u2026\xBB, \xABya que\u2026\xBB.",
    \u304C: "Conector de contraste: \xABpero\xBB, \xABaunque\xBB.",
    \u3051\u3069: "Conector de contraste informal: \xABpero\xBB, \xABaunque\xBB.",
    \u3051\u308C\u3069: "Conector de contraste: \xABpero\xBB, \xABaunque\xBB.",
    \u3051\u308C\u3069\u3082: "Conector de contraste: \xABpero\xBB, \xABaunque\xBB.",
    \u306E\u306B: "Conector de contraste con sorpresa: \xABa pesar de que\xBB.",
    \u3068: "Conector de condici\xF3n: \xABcuando\xBB, \xABsi\xBB.",
    \u3070: "Conector de condici\xF3n: \xABsi\xBB.",
    \u3057: "Conector que suma razones: \xABy adem\xE1s\xBB.",
    \u306A\u304C\u3089: "Conector de simultaneidad: \xABmientras\xBB.",
    \u305F\u308A: "Conector de ejemplos: \xABcosas como\u2026\xBB.",
    \u3064\u3064: "Conector formal: \xABmientras\xBB, \xABaunque\xBB.",
    \u306A\u3089: "Conector de condici\xF3n: \xABsi es el caso\xBB.",
    \u3057\u304B\u3057: "Conector: opone esta frase a la anterior (\xABsin embargo\xBB).",
    \u3067\u3082: "Conector: \xABpero\xBB, \xABaun as\xED\xBB.",
    \u3060\u304B\u3089: "Conector: saca una consecuencia (\xABpor eso\xBB).",
    \u305D\u3057\u3066: "Conector: a\xF1ade (\xABy\xBB, \xABy luego\xBB).",
    \u305D\u308C\u304B\u3089: "Conector: secuencia (\xABdespu\xE9s\xBB).",
    \u3060\u3063\u3066: "Conector: justifica (\xABes que\u2026\xBB).",
    \u3058\u3083\u3042: "Conector: reacciona a lo dicho (\xABentonces\u2026\xBB).",
    \u3067\u306F: "Conector: pasa a otro punto (\xABbien, entonces\xBB).",
    \u305D\u308C\u3067: "Conector: \xABas\xED que\xBB, \xABy por eso\xBB.",
    \u307E\u305F: "Conector: \xABadem\xE1s\xBB.",
    \u3064\u307E\u308A: "Conector: reformula (\xABes decir\xBB).",
    \u3068\u3053\u308D\u3067: "Conector: cambia de tema (\xABpor cierto\xBB)."
  };
  function role(words, k) {
    const w = words[k];
    let i = k - 1;
    while (i >= 0 && words[i].punct) i--;
    const prev = i >= 0 ? q(words[i].s) : "lo anterior";
    if (w.pos === "conjunci\xF3n") return { type: "conector", text: LINK[w.s] || "Conector: enlaza esta frase con la anterior." };
    if (w.particle) {
      if (w.d1 === "\u63A5\u7D9A\u52A9\u8A5E" && LINK[w.s]) return { type: "conector", text: LINK[w.s] };
      if (LINK[w.s] && !CASE[w.s]) return { type: "conector", text: LINK[w.s] };
      return { type: "part\xEDcula", text: CASE[w.s]?.(prev) || "" };
    }
    if (/^cópula/.test(w.pos)) return { type: "c\xF3pula", text: `Afirma algo sobre el tema: equivale a \xABser\xBB despu\xE9s de ${prev}.` };
    const link = w.parts?.at(-1), L = link && /conexión|condicional|mientras/.test(link.note) && LINK[link.s];
    return { type: w.pos, text: L || "" };
  }

  // src/lib/ui.js
  var BROWSER = globalThis.navigator?.brave ? "Brave" : /OPR\//.test(navigator.userAgent) ? "Opera" : /Edg\//.test(navigator.userAgent) ? "Edge" : /Vivaldi/.test(navigator.userAgent) ? "Vivaldi" : "Chrome";
  var PAGES = { Brave: "brave", Opera: "opera", Edge: "edge", Vivaldi: "vivaldi", Chrome: "chrome" }[BROWSER];
  var G = new Map(GRAMMAR.map((g) => [g.id, g]));
  async function call(op, m = {}) {
    let r;
    try {
      r = await chrome.runtime.sendMessage({ to: "bg", op, ...m });
    } catch (e) {
      throw new Error(/context invalidated/i.test(e.message) ? "La extensi\xF3n se actualiz\xF3. Recarga la p\xE1gina." : e.message);
    }
    if (!r) throw new Error("Sin respuesta de la extensi\xF3n");
    if (r.err) throw new Error(r.err);
    return r.ok;
  }
  var DEFAULTS = { enabled: true, autoUpdate: true, on: true, mode: "replace", showEs: true, furigana: true, romaji: false, colors: true, size: 100, sizeEs: 100, pos: 8, bg: 45, autoSigns: false, posTop: 78, theme: "dark", liveSigns: true, autoListen: true, bgRate: "1", jimakuKey: "", hoverPause: true, model: "onnx-community/whisper-small" };
  var getSettings = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get("settings")).settings });
  var setSettings = async (p) => {
    const s = { ...await getSettings(), ...p };
    await chrome.storage.local.set({ settings: s });
    return s;
  };
  var ruby = (f) => f.map(([t, r]) => r ? h`<ruby>${t}<rt>${r}</rt></ruby>` : h`${t}`);
  var lvBadge = (lv) => lv ? h`<span class="lv l${lv}" title="Nivel JLPT N${lv}">N${lv}</span>` : "";
  function freqBand(rank) {
    return !rank ? "Rara" : rank <= 1500 ? "Muy com\xFAn" : rank <= 6e3 ? "Com\xFAn" : rank <= 2e4 ? "Poco com\xFAn" : "Rara";
  }
  var meaning = (w) => w.es || w.en || "Sin significado en el diccionario";
  var starBtn = (store, k, on) => h`<button class="ico ${on ? "on" : ""}" data-fav="${store}" data-id="${k}" aria-label="${on ? "Quitar de favoritos" : "Guardar en favoritos"}" aria-pressed="${!!on}">${on ? "\u2605" : "\u2606"}</button>`;
  async function toggleFav(b) {
    const { fav, id } = b.dataset, on = await call(fav === "words" ? "favWord" : fav === "grammar" ? "favGram" : "fav", { k: id, store: fav });
    setStar(b, on);
    return on;
  }
  function setStar(b, on) {
    b.textContent = on ? "\u2605" : "\u2606";
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-label", on ? "Quitar de favoritos" : "Guardar en favoritos");
  }
  function breakdown(a) {
    const W = a.words, ts = new Map(tenses(W).map((t) => [t.k, t]));
    return h`<div class="bd">
    <p class="bd-ja" lang="ja">${W.map((w) => w.punct ? w.s : h`<button class="pt" data-word="${w.k}">${ruby(w.furi)}</button>`)}</p>
    <p class="bd-ro">${W.filter((w) => !w.punct).map((w) => w.romaji).join(" ")}</p>
    ${a.es ? h`<p class="bd-es">${a.es}</p>` : ""}${a.trError ? h`<p class="warn">No se pudo traducir la frase. ${a.trError}</p>` : ""}
    <h3>Cómo funciona, parte por parte</h3>
    <ul>${W.map((w, k) => {
      if (w.punct) return "";
      const r = role(W, k), t = ts.get(k);
      return h`<li class="part"><button class="w" lang="ja" data-word="${w.k}" title="Ver ficha">${ruby(w.furi)}</button>
      <div><p><strong>${w.particle || r.type === "c\xF3pula" ? "" : meaning(w).split("; ").slice(0, 3).join("; ")}</strong>${r.text ? h`${w.particle || r.type === "c\xF3pula" ? "" : " "}${r.text}` : w.particle ? meaning(w) : ""}</p>
      <small>${[r.type, w.romaji].join(" \xB7 ")}</small>
      ${w.parts.length ? h`<div class="steps" lang="ja"><span><b>${w.base}</b><small>forma básica</small></span>${w.parts.map((p) => h`<i>+</i><span><b>${p.s}</b><small>${p.note}</small></span>`)}</div>` : w.base !== w.s && !w.particle ? h`<small class="conj">Viene de <span lang="ja">${w.base}</span>${w.conj.length ? `, en ${w.conj.join(" + ")}` : ""}</small>` : ""}
      ${t ? h`<p class="tense"><b>${t.label}.</b> ${t.why}</p>` : ""}</div>
      <div class="side"><button class="ico" data-say="${w.s}" aria-label="Escuchar ${w.s}">🔊</button>${lvBadge(w.lv)}${starBtn("words", w.k, w.fav)}</div></li>`;
    })}</ul>
    ${a.grammar.length ? h`<h3>Gramática que aparece aquí</h3><ul>${a.grammar.filter((x) => G.has(x.id)).map((x) => {
      const g = G.get(x.id);
      return h`<li><span class="w" lang="ja">${g.form}</span><div><p>${g.meaning}</p><small>${g.note}</small><small class="conj"><span lang="ja">${g.ja}</span> ${g.es}</small></div><div class="side"><button class="ico" data-say="${g.ja}" aria-label="Escuchar el ejemplo">🔊</button>${lvBadge(g.level)}${starBtn("grammar", g.id, x.fav)}</div></li>`;
    })}</ul>` : ""}
    ${a.kanji?.length ? h`<h3>Kanji</h3><ul>${a.kanji.map((k) => h`<li><span class="w" lang="ja">${k.c}</span><div><p>${meaning(k)}</p><small lang="ja">${[k.on && `on: ${k.on}`, k.kun && `kun: ${k.kun}`].filter(Boolean).join(" \xB7 ")}</small></div>${lvBadge(k.lv)}</li>`)}</ul>` : ""}
  </div>`;
  }
  function wordCard(e) {
    const table = conjugate(e.w, e.cls || "");
    return h`<div class="bd"><p class="bd-ja" lang="ja">${e.w}</p>
    <p class="bd-ro" lang="ja">${e.r.slice(0, 3).join("\u3001")}${e.alt.length ? ` \xB7 tambi\xE9n ${e.alt.slice(0, 4).join("\u3001")}` : ""}</p>
    <p class="bd-es">${meaning(e)}</p>${e.auto ? h`<p class="bd-ro">Significado traducido automáticamente del inglés.</p>` : ""}
    <p style="display:flex;gap:10px;align-items:center;margin:12px 0">${lvBadge(e.lv)}<span>${freqBand(e.rank)}${e.rank ? ` (puesto ${e.rank})` : ""}</span></p>
    <h3>Sonido de cada carácter</h3><div class="chars">${[...e.w].map((c) => {
      const k = e.kanji.find((x) => x.c === c), rd = k ? (k.kun || k.on).split("\u3001")[0].replace(/\..*|-/g, "") : c;
      return h`<button class="ch" data-say="${rd}" aria-label="Escuchar ${c}"><b lang="ja">${c}</b><small>${k ? rd : romaji(c)}</small></button>`;
    })}</div>
    ${e.kanji.length ? h`<h3>Kanji que la forman</h3><ul>${e.kanji.map((k) => h`<li><button class="w" lang="ja" data-say="${(k.kun || k.on).split("\u3001")[0].replace(/\..*|-/g, "")}" title="Escuchar">${k.c}</button><div><p>${meaning(k)}</p><small lang="ja">${[k.on, k.kun].filter(Boolean).join(" \xB7 ")}</small></div>${lvBadge(k.lv)}</li>`)}</ul>` : ""}
    ${table ? h`<h3>Conjugación</h3><table class="cj">${table.map(([n, f]) => h`<tr><th scope="row">${n}</th><td lang="ja">${f}</td></tr>`)}</table>` : ""}</div>`;
  }
  async function speak(t) {
    try {
      return await call("tts", { text: t });
    } catch {
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "ja-JP";
    u.rate = 0.85;
    const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("ja"));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  var isDark = (s) => s.theme === "dark" || s.theme === "auto" && matchMedia("(prefers-color-scheme:dark)").matches;
  var MODELS = [["onnx-community/whisper-base", "R\xE1pido (base)"], ["onnx-community/whisper-small", "Equilibrado (small)"], ["onnx-community/whisper-large-v3-turbo", "Preciso (large v3 turbo, pide buena GPU)"]];
  var GROUPS = [
    ["Apariencia", [
      ["theme", "Tema de Kotoba", [["dark", "Oscuro"], ["light", "Claro"], ["auto", "Igual que el sistema"]]],
      ["size", "Tama\xF1o del japon\xE9s", [50, 250, 5, "%"]],
      ["sizeEs", "Tama\xF1o del espa\xF1ol", [50, 250, 5, "%"]],
      ["pos", "Altura en pantalla", [0, 88, 1, "%"], "Tambi\xE9n puedes arrastrar los subt\xEDtulos."],
      ["bg", "Fondo oscuro detr\xE1s del texto", [0, 100, 5, "%"]]
    ]],
    ["Subt\xEDtulos", [
      ["mode", "D\xF3nde va el japon\xE9s", [["replace", "Japon\xE9s arriba, espa\xF1ol abajo"], ["above", "Encima del subt\xEDtulo del sitio"]], "La primera opci\xF3n oculta sola la traducci\xF3n del sitio cuando el reproductor lo permite."],
      ["showEs", "Mostrar espa\xF1ol"],
      ["furigana", "Mostrar furigana"],
      ["romaji", "Mostrar romaji"],
      ["colors", "Subrayar por nivel JLPT"],
      ["hoverPause", "Pausar al pasar el mouse por una palabra"]
    ]],
    ["Audio y voz", [
      ["autoListen", "Escuchar el audio autom\xE1ticamente", void 0, "Si el video no trae subt\xEDtulos en japon\xE9s, lo transcribe solo: entero de antemano si el sitio lo permite, o mientras lo ves."],
      ["model", "Modelo de voz", MODELS, "Se descarga una vez y funciona en tu equipo."],
      ["bgRate", "Velocidad al transcribir sin mirar", [["1", "Normal (m\xE1s preciso)"], ["1.25", "1,25\xD7"], ["1.5", "1,5\xD7 (m\xE1s r\xE1pido, algo menos preciso)"]]]
    ]],
    ["Carteles", [
      ["liveSigns", "Traducir carteles en vivo", void 0, "Lee la imagen cada uno o dos segundos mientras se reproduce. Desact\xEDvalo si el video va lento."],
      ["autoSigns", "Leer carteles al pausar"]
    ]],
    ["Actualizaciones", [
      ["autoUpdate", "Actualizar autom\xE1ticamente desde GitHub", void 0, "Solo si ya elegiste la carpeta de Kotoba con permiso permanente. Se actualiza cuando no est\xE1s escuchando nada."]
    ]],
    ["Jimaku", [
      ["jimakuKey", "Clave de Jimaku", "text", "Opcional. Crea una cuenta gratis en jimaku.cc y copia tu clave de API: los cap\xEDtulos de anime traen el japon\xE9s completo desde el inicio, tambi\xE9n en Crunchyroll."]
    ]]
  ];
  var control = (s, [k, label, kind, help]) => h`<label class="${kind === "text" || kind && typeof kind[0][0] === "string" ? "wide" : ""}"><span>${label}</span>${kind === "text" ? h`<input type="text" data-k="${k}" value="${s[k]}" autocomplete="off" spellcheck="false">` : !kind ? h`<input type="checkbox" data-k="${k}" ${raw(s[k] ? "checked" : "")}>` : typeof kind[0] === "number" ? h`<output>${s[k]}${kind[3]}</output><input type="range" data-k="${k}" min="${kind[0]}" max="${kind[1]}" step="${kind[2]}" value="${s[k]}">` : h`<select data-k="${k}">${kind.map(([v, t]) => h`<option value="${v}" ${raw(s[k] === v ? "selected" : "")}>${t}</option>`)}</select>`}${help ? h`<small>${help}</small>` : ""}</label>`;
  async function settingsPanel(root2, only) {
    const s = await getSettings();
    root2.innerHTML = h`${GROUPS.filter(([g]) => !only || g === only).map(([g, items]) => h`<section class="set">${only ? "" : h`<h5 class="grp">${g}</h5>`}${items.map((c) => control(s, c))}</section>`)}`;
    root2.oninput = (e) => {
      const el = e.target, k = el.dataset.k;
      if (!k) return;
      const v = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value;
      if (el.type === "range") el.previousElementSibling.textContent = v + "%";
      setSettings({ [k]: v });
    };
  }
  var clock = (t) => {
    t = Math.max(0, Math.floor(t || 0));
    const s = String(t % 60).padStart(2, "0"), m = Math.floor(t / 60) % 60, hh = Math.floor(t / 3600);
    return hh ? `${hh}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  };
  var KEYS = [
    ["Alt + J", "Mostrar u ocultar los subt\xEDtulos"],
    ["Alt + C", "Leer los carteles de la pantalla"],
    ["Alt + A", "Escuchar el audio en japon\xE9s"],
    ["Alt + R", "Modo lectura en p\xE1ginas web: clic en palabras"],
    ["Alt + clic", "Consultar una palabra en cualquier p\xE1gina, tambi\xE9n dentro de un enlace"],
    ["Esc", "Cerrar el panel de Kotoba"]
  ];
  var MOUSE = [
    ["Pasar el mouse por una palabra", "Ver su significado (el video se pausa; se puede apagar en los ajustes)"],
    ["Clic en una palabra", "Ficha completa: lectura, kanji, conjugaci\xF3n y sonido"],
    ["Clic en el fondo del subt\xEDtulo", "Desglose de la frase parte por parte"],
    ["Arrastrar el subt\xEDtulo", "Subirlo o bajarlo en la pantalla"],
    ["Seleccionar texto japon\xE9s", "Bot\xF3n \xABAnalizar selecci\xF3n\xBB"],
    ["Arrastrar un archivo .srt, .ass, .vtt o .lrc al video", "Cargar esos subt\xEDtulos o esa letra"],
    ["Bot\xF3n \u3042 sobre el video", "Panel con sincron\xEDa, carteles, Jimaku y ajustes"]
  ];
  var shortcutsHelp = () => h`<div class="keys"><h3>Teclado</h3><table class="cj">${KEYS.map(([k, t]) => h`<tr><th scope="row"><kbd>${k}</kbd></th><td>${t}</td></tr>`)}</table>
  <p class="bd-ro">En Mac, Alt es la tecla ⌥ Option. Puedes cambiar los atajos en ${PAGES}://extensions/shortcuts.</p>
  <h3>Mouse</h3><table class="cj">${MOUSE.map(([k, t]) => h`<tr><th scope="row">${k}</th><td>${t}</td></tr>`)}</table></div>`;

  // src/shared.css
  var shared_default = '/* Color por nivel: insignias como los c\xF3digos de l\xEDnea del metro de Tokio. */\n.kt{--n5:#6fae2e;--n4:#0095c8;--n3:#e0a800;--n2:#e8590c;--n1:#c2255c;--n0:#7b8794;--signal:#00875a;--ink:#16202a;--soft:#5b6875;--paper:#fff;--ground:#eceff1;--line:#d5dbe0;\n --ui:"Barlow","Segoe UI",system-ui,sans-serif;--ja:"Hiragino Sans","Yu Gothic UI","Yu Gothic","Noto Sans CJK JP","Noto Sans JP","Meiryo",sans-serif;font-family:var(--ui),var(--ja);color:var(--ink);line-height:1.45}\n.kt.dark{--ink:#eef2f5;--soft:#9fadb9;--paper:#1c252d;--ground:#12181d;--line:#33404b;--signal:#2fbf8a;--n5:#8fd14b;--n4:#3cc0ee;--n3:#ffd23f;--n2:#ff8a4c;--n1:#ff6b9a}\n.kt,.kt *{box-sizing:border-box}\n.kt [lang=ja],.kt ruby{font-family:var(--ja)}\n.kt rt{font-size:.5em;font-weight:400;opacity:.85;user-select:none}\n.kt button,.kt select,.kt input{font:inherit;color:inherit}\n.kt button{cursor:pointer}\n.kt :focus-visible{outline:3px solid var(--signal);outline-offset:2px}\n.kt .lv{display:inline-grid;place-items:center;min-width:27px;height:27px;border:3px solid var(--c,var(--n0));border-radius:6px;background:#fff;color:#16202a;font:700 11px/1 var(--ui);flex:none}\n.kt .lv.l5{--c:var(--n5)}.kt .lv.l4{--c:var(--n4)}.kt .lv.l3{--c:var(--n3)}.kt .lv.l2{--c:var(--n2)}.kt .lv.l1{--c:var(--n1)}\n.kt .btn{border:1px solid var(--line);background:var(--paper);border-radius:7px;padding:7px 12px;min-height:36px;font-weight:600}\n.kt .btn:hover{border-color:var(--signal)}\n.kt .btn.on,.kt .btn.main{background:var(--signal);border-color:var(--signal);color:#fff}\n.kt.dark .btn.on,.kt.dark .btn.main{color:#0b1510}\n.kt .ico{border:0;background:none;padding:4px;min-width:32px;min-height:32px;font-size:19px;line-height:1;color:var(--soft);border-radius:6px}\n.kt .ico:hover{color:var(--ink);background:var(--ground)}.kt .ico.on{color:#e0a800}\n.kt .bd-ja{font-size:25px;line-height:2;font-weight:600;margin:0}\n.kt .bd-es{font-size:18px;margin:2px 0 0}\n.kt .bd-ro{color:var(--soft);margin:0;font-size:14px}\n.kt .bd h3{font-size:15px;margin:22px 0 4px;font-weight:700}\n.kt .bd ul{list-style:none;margin:0;padding:0}\n.kt .bd li{display:grid;grid-template-columns:auto 1fr auto;gap:2px 12px;align-items:start;padding:10px 0;border-top:1px solid var(--line)}\n.kt .bd li .w{font-size:19px;font-weight:600;line-height:1.7;text-align:left;border:0;background:none;padding:0}\n.kt .bd li button.w:hover{color:var(--signal)}\n.kt .bd li p{margin:0}.kt .bd small{color:var(--soft);font-size:13px}\n.kt .bd .conj{display:block;margin-top:3px}\n.kt .warn{border-left:4px solid var(--n3);padding:6px 10px;background:var(--ground);margin:8px 0;font-size:14px}\n.kt .set{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}\n.kt .set label{display:grid;grid-template-columns:1fr auto;gap:4px 12px;align-items:center;font-size:15px}\n.kt .set label small{grid-column:1/-1;color:var(--soft);font-size:13px}\n.kt .set input[type=range]{margin:2px 0;min-width:0;grid-column:1/-1;width:100%;accent-color:var(--signal)}\n.kt .set input[type=checkbox]{width:20px;height:20px;accent-color:var(--signal)}\n.kt .set input[type=text]{background:var(--paper);border:1px solid var(--line);border-radius:7px;padding:7px;width:100%}\n.kt .set select{background:var(--paper);border:1px solid var(--line);border-radius:7px;padding:7px;max-width:100%}\n.kt .set .wide{grid-template-columns:1fr}\n.kt .bd li.part{grid-template-columns:clamp(74px,26%,140px) minmax(0,1fr) auto}\n.kt .bd .pt{border:0;background:none;padding:0 1px;font:inherit;line-height:inherit;border-radius:4px}.kt .bd .pt:hover{background:var(--ground);color:var(--signal)}\n.kt .bd .side{display:flex;align-items:center;gap:2px}\n.kt .bd .steps{display:flex;flex-wrap:wrap;align-items:flex-start;gap:4px 7px;margin:7px 0 2px}.kt .bd .steps span{display:grid}.kt .bd .steps b{font-size:16px}.kt .bd .steps i{font-style:normal;color:var(--soft)}\n.kt .bd .tense{font-size:14px;margin-top:5px;padding-left:9px;border-left:3px solid var(--signal)}\n.kt .chars{display:flex;flex-wrap:wrap;gap:8px}.kt .ch{display:grid;justify-items:center;min-width:56px;border:1px solid var(--line);border-radius:8px;background:var(--paper);padding:6px 10px}.kt .ch b{font-size:26px;line-height:1.3}.kt .ch small{color:var(--soft);font-size:12px}.kt .ch:hover{border-color:var(--signal)}\n.kt kbd{display:inline-block;border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;padding:1px 6px;font:600 13px var(--ui);background:var(--ground);white-space:nowrap}.kt .keys .cj td{font-weight:400}.kt .keys .cj th{color:var(--ink);font-weight:600;padding-right:12px;width:45%}.kt .keys h3{font-size:15px;margin:16px 0 4px}\n.kt .cj{width:100%;border-collapse:collapse;font-size:15px}.kt .cj th{font-weight:400;color:var(--soft);text-align:left}.kt .cj td{font-weight:600}.kt .cj th,.kt .cj td{border-top:1px solid var(--line);padding:7px 6px 7px 0}\n.kt .grp{margin:18px 0 2px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--soft)}.kt .set+.set{margin-top:6px}\n.kt details.sec{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}.kt details.sec>summary{cursor:pointer;font-weight:700;font-size:15px;list-style-position:inside}\n';

  // src/content.css
  var content_default = ":host{all:initial}\n.root{position:fixed;inset:0;pointer-events:none;z-index:1}\n.subs{position:absolute;left:0;width:100%;text-align:center;padding:0 4%;color:#fff;line-height:1.35;font-weight:600}\n.box{display:inline-block;max-width:100%;pointer-events:auto;border-radius:.3em;padding:.08em .5em .16em;background:rgba(8,12,16,var(--bg));cursor:grab;touch-action:none;text-shadow:0 0 3px #000,0 1px 4px #000,0 0 1px #000}\n.box:active{cursor:grabbing}\n.ja{font-size:var(--fs);font-family:var(--ja);line-height:1.75;margin:0}.ja.plain{line-height:1.4}\n.ro{font-size:calc(var(--fs)*.45);margin:0;font-weight:500;opacity:.9}\n.es{font-size:var(--fs2);margin:0;font-weight:600}\n.w{cursor:pointer;border-radius:.15em;border-bottom:.09em solid transparent}\n.w:hover{background:rgba(255,255,255,.28)}\n.colors .l5{border-color:#8fd14b}.colors .l4{border-color:#3cc0ee}.colors .l3{border-color:#ffd23f}.colors .l2{border-color:#ff8a4c}.colors .l1{border-color:#ff6b9a}\n.tip{position:absolute;transform:translate(-50%,-100%);background:#16202a;color:#fff;border:1px solid #44525e;border-radius:8px;padding:7px 11px;font-size:15px;max-width:280px;text-align:center}\n.tip b{display:block;font-size:13px;font-weight:500;color:#b7c3cd}\n.kt .fab{top:-99px;position:absolute;pointer-events:auto;width:42px;height:42px;border:3px solid #fff;border-radius:9px;background:#00875a;color:#fff;font:700 19px/1 var(--ja);opacity:0;transition:opacity .2s}\n.root.awake .fab,.kt .fab:focus-visible,.kt .fab[aria-expanded=true]{opacity:1}\n.panel{position:absolute;pointer-events:auto;width:min(390px,94%);overflow:auto;background:var(--paper);color:var(--ink);border-radius:10px;box-shadow:0 8px 40px rgba(0,0,0,.5);padding:14px 18px 20px;font-size:15px}\n.panel header{display:flex;align-items:center;gap:4px;position:sticky;top:-14px;background:var(--paper);margin:-14px -18px 8px;padding:9px 12px 9px 18px;border-bottom:1px solid var(--line);z-index:1}\n.panel header strong{flex:1;font-size:15px}\n.acts{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 18px}\n.panel h4{margin:20px 0 10px;font-size:15px}\n.all{list-style:none;margin:0;padding:0}.all button{display:grid;grid-template-columns:44px 1fr;gap:10px;width:100%;text-align:left;border:0;border-top:1px solid var(--line);background:none;padding:9px 4px}\n.all button:hover{background:var(--ground)}.all .now button{background:var(--ground);box-shadow:inset 4px 0 var(--signal)}.all small{color:var(--soft)}.all span small{display:block}\n.toast{position:absolute;left:50%;transform:translateX(-50%);background:#16202a;color:#fff;border-radius:8px;padding:10px 16px;font-size:15px;max-width:80%;pointer-events:auto;border:1px solid #44525e}\n.sign{position:absolute;border:2px solid #2fbf8a;border-radius:4px;pointer-events:auto;cursor:pointer;background:none;padding:0}\n.sign:hover{background:rgba(47,191,138,.2)}\n.kt .lab{position:absolute;pointer-events:auto;cursor:pointer;background:#fff;color:#16202a;border:0;border-radius:6px;padding:3px 9px 4px;font:600 15px/1.25 var(--ui);box-shadow:0 2px 10px rgba(0,0,0,.45);text-align:left;max-width:300px;width:max-content}\n.lab small{display:block;font-size:12px;font-weight:600;color:#00704b}\n\n.st8{width:100%;border-collapse:collapse;font-size:14px;margin:0 0 6px}.st8 th{font-weight:600;text-align:left;color:var(--soft);padding:3px 10px 3px 0;white-space:nowrap;vertical-align:top}.st8 td{padding:3px 0}.st8 td.ok{color:var(--signal)}\n.pick{position:absolute;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(8,12,16,.3);outline:0}\n.pick p{position:absolute;left:50%;top:16px;transform:translateX(-50%);margin:0;background:#16202a;color:#fff;border-radius:8px;padding:9px 15px;font:600 15px var(--ui)}\n.pick i{display:none;position:absolute;border:2px dashed #2fbf8a;background:rgba(47,191,138,.18)}\n.kt .selb{position:absolute;pointer-events:auto;border:0;border-radius:7px;background:#00875a;color:#fff;padding:7px 12px;font:600 14px var(--ui);box-shadow:0 3px 12px rgba(0,0,0,.35)}\n.fix textarea{width:100%;font:20px var(--ja);border:1px solid var(--line);border-radius:7px;padding:8px;background:var(--ground);color:var(--ink);margin-top:5px}\n.fix label{display:block;font-weight:600;margin-top:8px}\n\n.prog{position:absolute;height:26px;background:rgba(8,12,16,.85);color:#fff;font:600 13px/26px var(--ui);overflow:hidden;pointer-events:none}\n.prog span{position:relative;z-index:1;padding:0 12px}\n.prog i{position:absolute;left:0;top:0;bottom:0;background:#00875a;transition:width .3s}\n.prog.busy i{width:30%!important;animation:kslide 1.4s ease-in-out infinite}\n@keyframes kslide{from{left:-30%}to{left:100%}}\n.drop{border:2px dashed var(--line);border-radius:9px;padding:18px;text-align:center;color:var(--soft);margin:12px 0;cursor:text}.drop:focus{border-color:var(--signal);color:var(--ink);outline:0}\n.pic{position:relative;margin:10px 0}.pic img{width:100%;display:block;border-radius:6px}.hit{position:absolute;border:2px solid #00875a;background:rgba(0,135,90,.12);border-radius:3px;padding:0}.hit:hover{background:rgba(0,135,90,.3)}\n@media (prefers-reduced-motion:reduce){.fab{transition:none}.prog.busy i{animation:none;width:100%!important;opacity:.5}}\n";

  // src/content.js
  var TOP = window === window.top;
  var YT = /(^|\.)youtube\.com$/.test(location.hostname) && location.hostname !== "music.youtube.com";
  var MUSIC = /^(open\.spotify\.com|(beta\.)?music\.apple\.com|music\.youtube\.com|(www\.)?deezer\.com|(listen\.)?tidal\.com|soundcloud\.com|music\.amazon\.[a-z.]+)$/.test(location.hostname);
  var NATIVE = [".ytp-caption-window-container", ".player-timedtext", ".hive-subtitle-renderer-cue-window", ".dss-subtitle-renderer-wrapper", ".atvwebplayersdk-captions-overlay", '[class*="CaptionWindow"]', '[data-testid="cueBoxRowTextCue"]', ".vjs-text-track-display", ".jw-captions", ".plyr__captions", ".shaka-text-container", ".bmpui-ui-subtitle-overlay", ".art-subtitle", ".fp-captions", ".bpx-player-subtitle-wrap", ".libassjs-canvas-parent", "#velocity-canvas"].join(",");
  var S;
  var host;
  var root;
  var $;
  var media = null;
  var vid = null;
  var rect = null;
  var ja = [];
  var es = [];
  var heard = [];
  var jaOff = 0;
  var plain = null;
  var esOf = /* @__PURE__ */ new Map();
  var src = "";
  var cur = null;
  var curKey = "";
  var flash = null;
  var signs = [];
  var panel = null;
  var asr = "";
  var hist = [];
  var hidden = /* @__PURE__ */ new Set();
  var resume = false;
  var noteT = 0;
  var touched = null;
  for (const t of ["seeked", "play", "pause", "ratechange", "volumechange"]) document.addEventListener(t, (e) => {
    if (e.target instanceof HTMLVideoElement && e.isTrusted && (t !== "play" || navigator.userActivation?.isActive)) touched = e.target;
  }, true);
  var isPreview = (v) => v !== touched && (v.loop || v.muted && v.autoplay && !v.controls || v.duration > 0 && v.duration < 90 && v.muted);
  function findVideo() {
    let best = null, top = 0;
    const scan = (r) => r.querySelectorAll("video").forEach((v) => {
      const b = v.getBoundingClientRect(), a = Math.min(b.width, innerWidth) * Math.min(b.height, innerHeight);
      if (a < 200 * 110 || v.readyState < 1 || b.bottom <= 0 || b.top >= innerHeight || isPreview(v)) return;
      const s = a * (v === touched ? 8 : 1) * (v.duration >= 300 ? 3 : 1) * (v.paused ? 1 : 2);
      if (s > top) {
        best = v;
        top = s;
      }
    });
    scan(document);
    if (!best) {
      for (const e of document.querySelectorAll("*")) if (e.shadowRoot) scan(e.shadowRoot);
    }
    return best;
  }
  var song = null;
  var songAt = 0;
  var spPos = null;
  addEventListener("message", (e) => {
    if (e.source !== window || e.data?.kotoba !== "playing") return;
    song = e.data.ok;
    songAt = Date.now();
  });
  var secs = (t) => t ? t.trim().split(":").reduce((a, b) => a * 60 + +b, 0) : null;
  var txt = (q2) => document.querySelector(q2)?.textContent?.trim() || "";
  var musicMedia = {
    music: true,
    el: null,
    get time() {
      if (location.hostname === "open.spotify.com") {
        const p = secs(txt('[data-testid="playback-position"]'));
        if (p == null) return song?.time || 0;
        if (!spPos || spPos.p !== p) spPos = { p, at: Date.now() };
        return p + (this.paused ? 0 : Math.min(1, (Date.now() - spPos.at) / 1e3));
      }
      return (song?.time || 0) + (song?.paused ? 0 : (Date.now() - songAt) / 1e3);
    },
    get dur() {
      return secs(txt('[data-testid="playback-duration"]')?.replace("-", "")) || song?.dur || 0;
    },
    get paused() {
      return song?.paused ?? true;
    },
    rect: () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight }),
    act: (act2, t) => postMessage({ kotoba: "media", act: act2, t }, location.origin),
    pause() {
      this.act("pause");
    },
    play() {
      this.act("play");
    },
    seek(t) {
      location.hostname === "open.spotify.com" ? toast("Spotify no permite saltar a una l\xEDnea desde fuera de su reproductor.") : this.act("seek", t);
    }
  };
  var videoMedia = (el) => ({ el, get time() {
    return el.currentTime;
  }, get dur() {
    return Number.isFinite(el.duration) ? el.duration : 0;
  }, get paused() {
    return el.paused;
  }, rect: () => el.getBoundingClientRect(), pause: () => el.pause(), play: () => el.play().catch(() => {
  }), seek: (t) => {
    el.currentTime = t;
  } });
  var ytSeq = 0;
  var yt = (op, url) => new Promise((ok) => {
    const id = ++ytSeq, f = (e) => {
      if (e.source === window && e.data?.kotoba === "answer" && e.data.id === id) {
        removeEventListener("message", f);
        ok(e.data.ok);
      }
    };
    addEventListener("message", f);
    setTimeout(() => {
      removeEventListener("message", f);
      ok(null);
    }, 15e3);
    postMessage({ kotoba: "ask", id, op, url }, location.origin);
  });
  var metaTag = (p) => document.querySelector(`meta[property="${p}"],meta[name="${p}"]`)?.content || "";
  function pageMeta() {
    const u = new URL(location.href);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|t$|si$|feature|fbclid|ref)/.test(k)) u.searchParams.delete(k);
    const v = { id: u.host + u.pathname + u.search, url: u.href, site: location.hostname.replace(/^(www|open|music)\./, ""), thumb: metaTag("og:image") };
    for (const s of document.querySelectorAll('script[type="application/ld+json"]')) try {
      const d = [JSON.parse(s.textContent)].flat().find((x) => /Episode/.test(x["@type"]));
      if (!d) continue;
      const at = d["@id"] || d.url || "";
      if (at && !at.includes(location.pathname.split("/").filter(Boolean).at(-1))) continue;
      return { ...v, kind: "anime", series: d.partOfSeries?.name || "", season: +(d.partOfSeason?.seasonNumber ?? d.partOfSeason?.position) || 1, episode: +d.episodeNumber || null, title: d.name || "" };
    } catch {
    }
    const cr = /^(?:S(\d+)\s*)?E(\d+)\s*[-–]\s*(.*)$/.exec(txt("h1.title,.erc-current-media-info h1")), show2 = txt(".show-title-link h4,a.show-title-link");
    if (cr && show2) return { ...v, kind: "anime", series: show2, season: +cr[1] || 1, episode: +cr[2], title: cr[3] };
    const nf = document.querySelector('[data-uia="video-title"]');
    if (nf?.querySelector("h4")) {
      const sp = [...nf.querySelectorAll("span")].map((x) => x.textContent), n = /(\d+)/.exec(sp[0] || "");
      return { ...v, id: u.host + u.pathname, kind: "anime", series: nf.querySelector("h4").textContent, season: null, episode: n ? +n[1] : null, title: sp[1] || "" };
    }
    const label = location.hostname.replace(/^www\./, "").split(".")[0], clean2 = (document.title || metaTag("og:title")).replace(new RegExp(`\\s*[-|\u2013\u2014\xB7\u2022]\\s*[^-|\u2013\u2014\xB7\u2022]*${label.replace(/[^\w]/g, "")}[^-|\u2013\u2014\xB7\u2022]*$`, "i"), "");
    const p = parseTitle(clean2);
    return { ...v, ...p, channel: p.kind === "video" ? v.site : "" };
  }
  async function identify() {
    if (MUSIC) {
      if (!song) return null;
      const o = { title: song.title, artist: song.artist };
      return { id: `${location.hostname}|${o.artist}|${o.title}`, url: location.href, site: location.hostname, kind: "song", ...o, album: song.album, thumb: song.art };
    }
    if (YT && TOP) {
      const i = await yt("info");
      if (!i) return null;
      const p = parseTitle(i.title), b = { id: "yt:" + i.id, url: "https://www.youtube.com/watch?v=" + i.id, site: "youtube.com", channel: i.channel, thumb: `https://i.ytimg.com/vi/${i.id}/mqdefault.jpg`, tracks: i.tracks };
      const music = document.querySelector('meta[itemprop="genre"]')?.content === "Music" || /music video|\bMV\b|M\/V|lyric|歌ってみた|- Topic$/i.test(i.title + " " + i.channel);
      return music ? { ...b, kind: "song", ...parseSong(i.title, i.channel) } : { ...b, ...p, title: p.kind === "anime" ? p.title : i.title };
    }
    return TOP ? pageMeta() : await call("meta").catch(() => null) || pageMeta();
  }
  var vidRecord = () => {
    const { tracks, ...v } = vid;
    return { ...v, pos: media?.time || 0, dur: media?.dur || 0 };
  };
  async function load(v) {
    stopAl();
    loadedAt = Date.now();
    fullState = "";
    jimakuState = "";
    jimakuId = null;
    alState = "";
    vid = v;
    nojaWarned = false;
    ja = [];
    es = [];
    heard = [];
    plain = null;
    jaOff = 0;
    esOf = /* @__PURE__ */ new Map();
    cur = null;
    curKey = "";
    flash = null;
    src = "";
    signs = [];
    hist = [];
    spPos = null;
    draw();
    drawSigns();
    if (panel === "lines") openPanel("menu");
    const mine = () => vid?.id === v.id;
    heard = await call("heard", { id: v.id }).catch(() => []);
    if (!mine()) return;
    const c = await call("getCues", { id: v.id }).catch(() => null);
    if (!mine()) return;
    if (c) {
      jimakuId = c.jimakuId || null;
      ja = c.ja || [];
      es = c.es || [];
      jaOff = c.off || 0;
      userOff = !!c.uoff;
      esSrc = c.esSrc || "";
      plain = c.plain || null;
      src = c.src || "Archivo guardado";
    }
    if (!ja.length && v.tracks?.length) {
      const J = v.tracks.filter((t) => /^ja/.test(t.lang)).sort((a2, b2) => a2.auto - b2.auto)[0], E2 = v.tracks.find((t) => /^es/.test(t.lang) && !t.auto);
      const [a, b] = [J && await yt("grab", J.url), E2 && await yt("grab", E2.url)];
      if (!mine()) return;
      if (a?.length && !(v.kind === "song" && J.auto)) {
        ja = a;
        es = b || [];
        src = J.auto ? "Subt\xEDtulos autom\xE1ticos de YouTube" : "Subt\xEDtulos japoneses de YouTube";
      }
    }
    if (!ja.length && !plain && v.kind === "song") await findLyrics(false);
    if (!es.length && lastSiteEs && Date.now() - lastSiteEs.at < 3e4) es = lastSiteEs.c;
    if (!ja.length && v.kind === "anime" && v.episode && S.jimakuKey && mine()) await findJimaku(false);
    autoAlign();
    loadedAt = Date.now();
    const { seek } = await chrome.storage.local.get("seek");
    if (mine() && seek?.id === v.id && Date.now() - seek.at < 3e5) {
      chrome.storage.local.remove("seek");
      setTimeout(() => media?.seek(seek.t), 800);
    }
  }
  async function findLyrics(loud) {
    const v = vid;
    try {
      const r = await call("lyrics", { title: v.title, artist: v.artist, album: v.album, dur: media?.dur });
      if (vid?.id !== v.id) return;
      if (r.none) return toast(r.other ? "La letra encontrada no est\xE1 en japon\xE9s. Puedes cargar un archivo .lrc o escuchar el audio." : "No encontr\xE9 la letra de esta canci\xF3n. Pulsa \xABBuscar otra letra\xBB para buscarla a mano, carga un archivo .lrc o escucha el audio.");
      if (r.synced) {
        ja = parseSubs(r.text);
        src = "Letra sincronizada (LRCLIB)";
      } else {
        plain = r.text.split("\n").map((x) => x.trim()).filter(Boolean);
        src = "Letra sin sincronizar (LRCLIB)";
        toast("Solo hay letra sin tiempos. \xC1brela en \xABVer todas las l\xEDneas\xBB.");
      }
      saveCues();
      if (loud) openPanel("lines");
    } catch (e) {
      toast("No se pudo buscar la letra. " + e.message);
    }
  }
  var saveCues = () => call("putCues", { id: vid.id, data: { ja, es, off: jaOff, uoff: userOff, esSrc, plain, src, jimakuId } }).catch((e) => toast(e.message));
  var siteSubs = /* @__PURE__ */ new Set();
  var pendingSubs = [];
  var lastSiteEs = null;
  var userOff = false;
  async function onSubfile(url) {
    if (!media) return void pendingSubs.push(url);
    if (siteSubs.has(url)) return;
    siteSubs.add(url);
    try {
      const c = parseSubs(await call("fetchText", { url }));
      if (c.length < 5) return;
      if (c.filter((x) => hasKana(x.text)).length > c.length * 0.3) {
        if (!ja.length) {
          ja = c;
          src = "Subt\xEDtulos japoneses del sitio";
          curKey = "";
        }
      } else {
        es = c;
        esSrc = "sitio";
        lastSiteEs = { at: Date.now(), c };
        curKey = "";
      }
      autoAlign();
      if (vid) saveCues();
    } catch {
    }
  }
  var siteEs = () => es.length > 0 && es === lastSiteEs?.c || /sitio|reproductor/.test(esSrc);
  var esSrc = "";
  var offLabel = () => jaOff === 0 ? "sin desfase" : `${jaOff > 0 ? "+" : ""}${jaOff.toFixed(1).replace(".", ",")} s ${jaOff > 0 ? "(m\xE1s tarde)" : "(m\xE1s temprano)"}`;
  function setOff(o, why) {
    jaOff = Math.round(o * 10) / 10;
    curKey = "";
    saveCues();
    const out2 = $(".panel .off");
    if (out2) out2.textContent = offLabel();
    toast(`${why}: japon\xE9s ${offLabel()}.`);
  }
  function syncNow() {
    if (!es.length) return toast("No tengo subt\xEDtulos en espa\xF1ol del sitio para comparar. Usa \xABElegir la frase que se oye ahora\xBB.");
    const o = alignOffset(ja, es, 300);
    if (o == null) return toast("No encontr\xE9 una coincidencia clara con el espa\xF1ol. Usa \xABElegir la frase que se oye ahora\xBB.");
    userOff = true;
    setOff(o, "Sincronizado autom\xE1ticamente");
  }
  function autoAlign() {
    if (userOff || !ja.length || !es.length) return;
    const o = alignOffset(ja, es, 300);
    if (o == null || o === jaOff) return;
    setOff(o, "Sincronic\xE9 con los subt\xEDtulos del sitio");
  }
  var fullFailed = "";
  var hardHosts = [];
  chrome.storage.local.get("hardsub").then((r) => {
    hardHosts = r.hardsub || [];
  });
  var hard = () => !!vid && hardHosts.includes(vid.site);
  var posKey = () => hard() ? "posTop" : "pos";
  function toggleHard() {
    const s = vid.site, on = !hardHosts.includes(s);
    hardHosts = on ? [...hardHosts, s] : hardHosts.filter((x) => x !== s);
    chrome.storage.local.set({ hardsub: hardHosts });
    draw();
    toast(on ? "Listo: en este sitio muestro solo el japon\xE9s, arriba. Puedes arrastrarlo." : "Vuelvo a mostrar japon\xE9s y espa\xF1ol abajo.");
  }
  var prog = null;
  var bgRun = false;
  var jimakuTried = "";
  var stall = [0, 0];
  var sysAsr = false;
  var presaved = "";
  var nojaWarned = false;
  var al = null;
  var alFailed = null;
  var fullAsked = "";
  var fullState = "";
  var loadedAt = 0;
  function addHeard(t, end, text) {
    if (heard.some((x) => Math.min(x.end, end) - Math.max(x.t, t) > 0.4 * (end - t))) return;
    const c = { t, end, text };
    heard = [...heard.filter((x) => x.end <= t || x.t >= end), c].sort((a, b) => a.t - b.t);
    if (media && Math.abs(media.time - end) < 6) flash = { ...c, ja: text, kind: "audio", until: Date.now() + Math.max(3500, text.length * 220) };
  }
  var direct = () => /^https?:/.test(media?.el?.currentSrc || "") && media.dur > 0 && media.dur < 10800;
  function transcribeAll() {
    fullAsked = vid.id;
    call("transcribeFile", { url: media.el.currentSrc, video: { ...vidRecord(), thumb: vid.thumb || shot(320) } }).catch((e) => toast(e.message));
  }
  function autoListen() {
    if (al || alFailed === media.el || media.paused) return;
    let tr;
    try {
      tr = media.el.captureStream().getAudioTracks()[0];
    } catch {
      alFailed = media.el;
      return alFail();
    }
    if (!tr) {
      alState = "el video todav\xEDa no entrega sonido";
      return;
    }
    const el = media.el, ctx = new AudioContext({ sampleRate: 16e3 }), proc = ctx.createScriptProcessor(4096, 1, 1), mute = ctx.createGain();
    mute.gain.value = 0;
    ctx.createMediaStreamSource(new MediaStream([tr])).connect(proc);
    proc.connect(mute);
    mute.connect(ctx.destination);
    ctx.resume();
    let pending = 0, last = media.time, heardFor = 0, loud = 0;
    const mk = () => segmenter(async (audio, from, to) => {
      if (pending >= 2) return;
      pending++;
      try {
        const text = await call("asrChunk", { audio: Array.from(audio) });
        if (text && media?.el === el) addHeard(from / 1e3, to / 1e3, text);
      } catch (e) {
        alState = "error del modelo de voz: " + e.message;
        toast(e.message);
      } finally {
        pending--;
      }
    }, 16e3, () => el.currentTime * 1e3);
    let seg = mk();
    proc.onaudioprocess = (e) => {
      if (el.paused) return;
      const d = e.inputBuffer.getChannelData(0);
      if (Math.abs(el.currentTime - last) > 2) seg = mk();
      last = el.currentTime;
      heardFor += d.length / 16e3;
      for (const x of d) if (Math.abs(x) > 2e-3) {
        loud++;
        break;
      }
      if (heardFor > 12 && !loud) {
        stopAl();
        alFailed = el;
        return alFail();
      }
      seg(d.slice());
    };
    al = { ctx, proc, el };
    toast("Escuchando el audio del video. Cada frase aparece un momento despu\xE9s de o\xEDrse.");
  }
  function stopAl() {
    if (!al) return;
    al.proc.onaudioprocess = null;
    al.proc.disconnect();
    al.ctx.close();
    al = null;
  }
  function alFail() {
    alState = "no puedo o\xEDr este video directamente (protegido o de otro servidor): usa la ventana de audio del sistema o Alt+A";
    toast("Este video est\xE1 protegido y no puedo o\xEDrlo directamente. Pulsa Alt+A o \xABEscuchar el audio en japon\xE9s\xBB en el icono: seguir\xE9 escuchando mientras la pesta\xF1a siga abierta.");
  }
  function onFull(m) {
    if (m.vid !== vid?.id) return;
    if (m.state === "download") {
      prog = { label: "Descargando el audio del cap\xEDtulo\u2026" };
      fullState = "Descargando el audio\u2026";
      toast("Descargando el audio del cap\xEDtulo para transcribirlo entero\u2026");
    } else if (m.state === "start") {
      prog = { label: `Transcribiendo el cap\xEDtulo: 0 de ${m.total} frases`, pct: 0 };
      fullState = `Transcribiendo 0 de ${m.total}`;
      toast(`Transcribiendo ${m.total} frases habladas en segundo plano. Puedes seguir viendo.`);
    } else if (m.state === "progress") {
      prog = { label: `Transcribiendo el cap\xEDtulo: ${m.done} de ${m.total} frases`, pct: m.done / m.total * 100 };
      fullState = `Transcribiendo ${m.done} de ${m.total}`;
      if (m.line) addHeard(m.line.t, m.line.end, m.line.text);
    } else if (m.state === "done") {
      prog = null;
      fullState = "Cap\xEDtulo completo transcrito";
      toast("Cap\xEDtulo completo transcrito: todas las frases y palabras ya est\xE1n en tu biblioteca.");
    } else if (m.state === "error") {
      prog = null;
      fullState = "";
      fullFailed = vid.id;
      alState = "no se pudo descargar el audio; escucho mientras lo ves";
      toast(m.error + " Lo transcribo mientras lo ves.");
    }
  }
  function startBg() {
    if (!media?.el) return toast("No encontr\xE9 el video en esta p\xE1gina.");
    bgRun = true;
    media.el.currentTime = 0;
    media.el.playbackRate = +S.bgRate || 1;
    media.el.play().catch(() => {
    });
    toast("Transcribiendo sin mirar: puedes cambiar de pesta\xF1a. El sonido queda en silencio hasta que termine.");
  }
  function endBg(done) {
    bgRun = false;
    prog = null;
    if (media?.el) media.el.playbackRate = 1;
    call("asrStop").catch(() => {
    });
    asr = "";
    if (done) {
      media?.pause();
      toast("Listo: el cap\xEDtulo completo qued\xF3 transcrito y guardado en tu biblioteca.");
    }
  }
  async function findJimaku(loud) {
    const v = vid;
    jimakuTried = v.id;
    if (!S.jimakuKey) return loud && openPanel("jimaku");
    prog = { label: "Buscando subt\xEDtulos japoneses en Jimaku\u2026" };
    jimakuState = `buscando \xAB${v.series}\xBB, temporada ${v.season || 1}, cap\xEDtulo ${v.episode}\u2026`;
    try {
      const r = await call("jimaku", { key: S.jimakuKey.trim(), series: v.series, season: v.season, episode: v.episode });
      if (vid?.id !== v.id) return;
      if (r.id) {
        jimakuId = r.id;
        saveCues();
      }
      if (r.none) {
        jimakuState = r.none;
        if (loud) toast(r.none);
        return;
      }
      const c = parseSubs(r.text);
      if (!c.length) return loud && toast("El archivo de Jimaku vino vac\xEDo.");
      jimakuState = "cargado: " + r.name;
      ja = c;
      jaOff = 0;
      userOff = false;
      plain = null;
      src = "Jimaku: " + r.name;
      curKey = "";
      autoAlign();
      saveCues();
      stopAl();
      toast(`Cargu\xE9 ${c.length} ${c.length === 1 ? "l\xEDnea" : "l\xEDneas"} en japon\xE9s desde Jimaku.`);
    } catch (e) {
      jimakuState = "error: " + e.message;
      if (loud) toast(e.message);
    } finally {
      prog = null;
    }
  }
  var jimakuState = "";
  var alState = "";
  var jimakuId = null;
  function statusRows() {
    const listen = asr === "on" ? ["escuchando con la ventana o Alt+A", 1] : al ? ["escuchando el video", 1] : fullState ? [fullState, 1] : !S.autoListen ? ["apagada en los ajustes"] : alState ? [alState] : media?.paused ? ["esperando que des play con sonido"] : ["preparando\u2026"];
    return [
      ["Video detectado", `${clock(media?.time)} de ${clock(media?.dur)}`, 1],
      ["Japon\xE9s", src ? `${src.split(":")[0]} \xB7 ${(plain || ja).length} l\xEDneas` : heard.length ? `${heard.length} frases escuchadas` : "todav\xEDa ninguno", !!(src || heard.length)],
      ...vid?.kind === "anime" ? [["Jimaku", !S.jimakuKey ? "falta tu clave" : jimakuState || "sin buscar todav\xEDa", /^cargado/.test(jimakuState)]] : [],
      ["Escucha del audio", ...listen],
      ...prog ? [["Ahora", prog.label, 1]] : []
    ];
  }
  function study() {
    if (ja.length || plain) {
      presaved = "";
      preSave();
      toast("Guard\xE9 todo el cap\xEDtulo en tu biblioteca.");
      return call("library", { hash: "#ver/" + encodeURIComponent(vid.id) });
    }
    if (direct() && fullFailed !== vid.id) return transcribeAll();
    if (!al && media.el) {
      alFailed = null;
      alState = "";
      autoListen();
    }
    if (!al) openPanel("bg");
  }
  function preSave() {
    const n = plain ? plain.length : ja.length;
    if (!n || presaved === vid.id + n + src) return;
    presaved = vid.id + n + src;
    const kind = vid.kind === "song" ? "lyric" : "sub";
    const L = plain ? plain.map((text) => ({ ja: text, es: "", t: 0, end: 0, kind })) : ja.map((c) => ({ ja: c.text.replace(/\s*\n\s*/g, " "), es: spanish({ t: c.t + jaOff, end: c.end + jaOff }), t: c.t + jaOff, end: c.end + jaOff, kind }));
    call("saveAll", { video: { ...vidRecord(), thumb: vid.thumb || shot(320) }, lines: L }).catch(() => {
    });
  }
  function native() {
    const v = media?.el;
    if (!v) return { text: "", rect: null };
    let text = "", r = null;
    for (const t of v.textTracks || []) {
      if (t.kind !== "subtitles" && t.kind !== "captions" || !t.cues?.length) continue;
      const isJ = /^ja/.test(t.language) || hasKana(t.cues[0].text || "");
      if (isJ && !ja.length) {
        ja = cues(t);
        src = "Subt\xEDtulos japoneses del reproductor";
      }
      if ((/^es/.test(t.language) || t.mode === "showing" && !isJ) && !es.length) es = cues(t);
      if (t.mode === "showing") {
        if (S.on && S.mode === "replace" && ja.length) {
          t.mode = "hidden";
          hidden.add(t);
        } else if (t.activeCues?.length) {
          const b = rect;
          r = { top: b.bottom - b.height * 0.2 };
        }
      }
    }
    for (const e of document.querySelectorAll(NATIVE)) {
      if (e.matches("canvas,.libassjs-canvas-parent")) {
        r ||= { top: rect.bottom - rect.height * 0.2 };
        continue;
      }
      const s = e.innerText?.trim();
      if (!s) continue;
      text = s;
      const b = [...e.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim()).map((x) => x.getBoundingClientRect()).filter((x) => x.height);
      const top = Math.min(...b.map((x) => x.top));
      if (Number.isFinite(top) && top > rect.top + rect.height * 0.4) r = { top };
      break;
    }
    return { text, rect: r };
  }
  var cues = (t) => [...t.cues].map((c) => ({ t: c.startTime, end: c.endTime, text: c.text.replace(/<rt>.*?<\/rt>|<[^>]+>/g, "").trim() })).filter((c) => c.text);
  var hideStyle = document.createElement("style");
  hideStyle.textContent = NATIVE.split(",").map((s) => s + "{opacity:0!important}").join("");
  function overlayCanvases() {
    const v = media?.el?.getBoundingClientRect();
    if (!v?.width) return [];
    return [...document.querySelectorAll("canvas")].filter((c) => {
      const r = c.getBoundingClientRect();
      return Math.max(0, Math.min(r.right, v.right) - Math.max(r.left, v.left)) * Math.max(0, Math.min(r.bottom, v.bottom) - Math.max(r.top, v.top)) > v.width * v.height * 0.7;
    });
  }
  function hideNative(on) {
    for (const cv of overlayCanvases()) cv.style.opacity = on ? "0" : "";
    if (on) {
      if (!hideStyle.isConnected) (document.head || document.documentElement).append(hideStyle);
    } else {
      hideStyle.remove();
      for (const t of hidden) t.mode = "showing";
      hidden.clear();
    }
  }
  function spanish(c) {
    const o = es.filter((e) => Math.min(e.end, c.end) - Math.max(e.t, c.t) > 0.35 * Math.min(e.end - e.t, c.end - c.t));
    return o.map((e) => e.text).join(" ").replace(/\s*\n\s*/g, " ");
  }
  function current(nat) {
    const t = media.time;
    if (ja.length) {
      const i2 = cueAt(ja, t - jaOff);
      return i2 < 0 ? null : { ...ja[i2], i: i2, ja: ja[i2].text, es: spanish({ t: ja[i2].t + jaOff, end: ja[i2].end + jaOff }), kind: vid.kind === "song" ? "lyric" : "sub" };
    }
    if (nat.text && isJa(nat.text) && hasKana(nat.text)) return { t, end: t + 3, ja: nat.text, kind: "sub" };
    if (flash && flash.until > Date.now()) return flash;
    const i = cueAt(heard, t);
    return i < 0 ? null : { ...heard[i], ja: heard[i].text, es: spanish(heard[i]), kind: "audio" };
  }
  var fetching = false;
  async function prefetch(i) {
    if (fetching || !ja.length || !S.showEs) return;
    const need = ja.slice(i, i + 14).filter((c) => !esOf.has(c.text) && !spanish({ t: c.t + jaOff, end: c.end + jaOff }));
    if (!need.length || i && need.length < 5 && esOf.has(ja[i].text)) return;
    fetching = true;
    const id = vid.id;
    try {
      const r = await call("translate", { texts: need.map((c) => c.text) });
      if (vid?.id === id) {
        need.forEach((c, k) => esOf.set(c.text, r[k]));
        if (cur && !cur.es && esOf.has(cur.ja)) {
          cur.es = esOf.get(cur.ja);
          drawEs();
          remember(cur);
        }
      }
    } catch (e) {
      warnTr(e);
      await new Promise((r) => setTimeout(r, 8e3));
    } finally {
      fetching = false;
    }
  }
  var warned = 0;
  var warnTr = (e) => {
    if (Date.now() - warned > 6e4) {
      warned = Date.now();
      toast("No se pudo traducir. " + e.message);
    }
  };
  var remember = (c) => call("save", { video: { ...vidRecord(), thumb: vid.thumb || shot(320) }, line: { ja: c.ja.replace(/\s*\n\s*/g, " "), es: c.es || "", t: c.t + (c.i != null ? jaOff : 0), end: c.end + (c.i != null ? jaOff : 0), kind: c.kind } }).catch((e) => toast(e.message));
  async function show(c) {
    cur = c;
    if (!c) return draw();
    c.es ||= esOf.get(c.ja) || "";
    draw();
    if (c.i != null) prefetch(c.i);
    const a = await call("analyze", { text: c.ja }).catch((e) => {
      toast(e.message);
      return null;
    });
    if (cur === c && a) {
      c.words = a.words;
      draw();
    }
    if (!c.es && S.showEs && c.i == null) try {
      [c.es] = await call("translate", { texts: [c.ja] });
      esOf.set(c.ja, c.es);
      if (cur === c) drawEs();
    } catch (e) {
      warnTr(e);
    }
    remember(c);
  }
  function build() {
    host = document.createElement("kotoba-overlay");
    host.popover = "manual";
    host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;border:0!important;padding:0!important;background:none!important;pointer-events:none!important;overflow:visible!important;z-index:2147483647!important;display:block!important";
    root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>${shared_default}${content_default}</style><div class="root kt"><div class="signs"></div><div class="subs"></div><div class="tips" role="status"></div><button class="fab" aria-label="Abrir Kotoba" aria-expanded="false">\u3042</button><div class="pn"></div><div class="prog" role="progressbar" aria-label="Progreso" hidden><span></span><i></i></div><div class="ts" role="status"></div><input type="file" hidden accept=".srt,.vtt,.ass,.ssa,.lrc"><input type="file" class="img" hidden accept="image/*"></div>`;
    $ = (q2) => root.querySelector(q2);
    document.documentElement.append(host);
    lift();
    document.addEventListener("fullscreenchange", () => {
      lift();
      checkFsClicks();
    });
    for (const t of ["keydown", "keyup", "keypress"]) host.addEventListener(t, (e) => {
      e.stopPropagation();
      if (e.key === "Escape" && t === "keydown") closePanel();
    });
    $(".fab").onclick = () => panel ? closePanel() : openPanel("menu");
    addEventListener("mousemove", (e) => {
      const r = rect;
      if (r && (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)) {
        $(".root").classList.add("awake");
        clearTimeout(noteT);
        noteT = setTimeout(() => $(".root").classList.remove("awake"), 2600);
      }
    }, true);
    const subs = $(".subs");
    subs.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".box") || e.button) return;
      const y = e.clientY, k = posKey(), p = S[k];
      let moved = false;
      e.preventDefault();
      const mv = (ev) => {
        if (Math.abs(ev.clientY - y) > 4) moved = true;
        if (moved) {
          S[k] = Math.max(0, Math.min(88, p - (ev.clientY - y) / rect.height * 100));
          place(lastNat);
        }
      };
      const up = (ev) => {
        removeEventListener("pointermove", mv, true);
        removeEventListener("pointerup", up, true);
        if (moved) setSettings({ [k]: Math.round(S[k]) });
        else {
          const w = root.elementFromPoint(ev.clientX, ev.clientY)?.closest?.(".w");
          openPanel("line", { line: cur, k: w?.dataset.k });
        }
      };
      addEventListener("pointermove", mv, true);
      addEventListener("pointerup", up, true);
    });
    subs.addEventListener("mouseover", (e) => {
      const w = e.target.closest(".w");
      if (w) tip(w);
    });
    subs.addEventListener("mouseleave", () => {
      $(".tips").innerHTML = "";
      if (resume && !panel) {
        resume = false;
        media.play();
      }
    });
    $("input.img").onchange = (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (f) readImage(f);
    };
    $("input[type=file]").onchange = async (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (f) loadFile(f);
    };
  }
  function playerBox() {
    const v = media.el.getBoundingClientRect();
    let best = media.el.parentElement, el = best;
    while (el && el !== document.body && el !== document.documentElement) {
      const r = el.getBoundingClientRect();
      if (r.width > v.width * 1.3 || r.height > v.height * 1.5) break;
      best = el;
      el = el.parentElement;
    }
    return best;
  }
  function kotobaFullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    playerBox()?.requestFullscreen().catch((e) => toast("No se pudo poner en pantalla completa: " + e.message));
  }
  var fsWarned = 0;
  function checkFsClicks() {
    const fs = document.fullscreenElement;
    if (!fs || !media?.el) return;
    setTimeout(() => {
      const f = $(".fab").getBoundingClientRect(), hit = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2);
      if ((hit !== host || fs instanceof HTMLMediaElement) && Date.now() - fsWarned > 6e4) {
        fsWarned = Date.now();
        toast("Esta pantalla completa del sitio no me deja recibir clics. Sal con Esc y usa \xABPantalla completa con Kotoba\xBB en el panel \u3042.");
      }
    }, 400);
  }
  var lift = () => {
    const fs = document.fullscreenElement, parent2 = fs && !(fs instanceof HTMLMediaElement) && !(fs instanceof HTMLIFrameElement) ? fs : document.documentElement;
    if (host.parentNode !== parent2) parent2.append(host);
    try {
      if (host.matches(":popover-open")) host.hidePopover();
      host.showPopover();
    } catch {
    }
  };
  async function tip(w) {
    if (S.hoverPause && !media.paused) {
      resume = true;
      media.pause();
    }
    const x = cur?.words?.find((a) => a.k === w.dataset.k);
    if (!x) return;
    const b = w.getBoundingClientRect();
    const put = (m) => {
      $(".tips").innerHTML = `<div class="tip" style="left:${Math.max(150, Math.min(innerWidth - 150, b.left + b.width / 2))}px;top:${b.top - 6}px"><b>${esc(x.romaji)} \xB7 ${esc(x.pos)}</b>${esc(m)}</div>`;
    };
    put(x.es || "\u2026");
    if (!x.es) {
      const e = await call("word", { k: x.k }).catch(() => x);
      x.es = e.es;
      if (w.matches(":hover")) put(meaning(x.es ? x : e).split("; ").slice(0, 3).join("; "));
    }
  }
  function theme() {
    $(".root")?.classList.toggle("dark", isDark(S));
  }
  function draw() {
    theme();
    const box = $(".subs");
    if (!cur || !S.on) {
      box.innerHTML = "";
      return;
    }
    const ws = cur.words;
    box.className = "subs" + (S.colors ? " colors" : "");
    box.innerHTML = h`<div class="box"><p class="ja ${ws && S.furigana ? "" : "plain"}" lang="ja">${ws ? ws.map((w) => w.punct ? w.s : h`<span class="w l${w.lv}" data-k="${w.k}">${S.furigana ? ruby(w.furi) : w.s}</span>`) : cur.ja}</p>${S.romaji && ws ? h`<p class="ro">${ws.filter((w) => !w.punct).map((w) => w.romaji).join(" ")}</p>` : ""}<p class="es"></p></div>`;
    drawEs();
    place(lastNat);
  }
  function drawEs() {
    const p = $(".es");
    if (p) {
      const on = S.showEs && !hard() && !(S.mode === "above" && lastNat?.rect);
      p.textContent = on ? cur.es || "" : "";
      p.hidden = !on || !cur.es;
    }
  }
  var lastNat = null;
  function place(nat) {
    if (!rect) {
      const p2 = $(".panel");
      if (p2) p2.style.cssText = `top:14px;right:14px;max-height:${innerHeight - 28}px`;
      return;
    }
    const b = $(".subs"), k = Math.max(13, Math.min(rect.height * 0.055, rect.width * 0.042)), song2 = media?.music;
    let bottom = innerHeight - rect.bottom + rect.height * S[posKey()] / 100 + (song2 ? 90 : 0);
    if (S.mode === "above" && nat?.rect) bottom = innerHeight - nat.rect.top + 6 + (S.pos - DEFAULTS.pos) / 100 * rect.height;
    b.style.cssText = `left:${rect.left}px;width:${rect.width}px;bottom:${Math.max(0, Math.min(innerHeight - 40, bottom))}px;--fs:${k * S.size / 100}px;--fs2:${k * 0.72 * S.sizeEs / 100}px;--bg:${S.bg / 100}`;
    const f = $(".fab"), top = Math.max(0, rect.top) + 14, right = Math.max(0, innerWidth - rect.right) + 14;
    f.style.top = top + "px";
    f.style.right = right + "px";
    const p = $(".panel");
    if (p) p.style.cssText = `top:${top + 50}px;right:${right}px;max-height:${Math.max(240, Math.min(innerHeight, rect.bottom) - top - 64)}px`;
  }
  function drawProg() {
    const p = $(".prog");
    if (!p) return;
    if (bgRun && media) prog = { label: `Transcribiendo sin mirar: ${clock(media.time)} de ${clock(media.dur)}`, pct: media.time / (media.dur || 1) * 100 };
    p.hidden = !prog;
    if (!prog) return;
    const r = rect || VIEW();
    p.style.cssText = `left:${Math.max(0, r.left)}px;top:${Math.max(0, r.top)}px;width:${Math.min(innerWidth, r.width)}px`;
    p.querySelector("span").textContent = prog.label;
    p.querySelector("i").style.width = (prog.pct ?? 100) + "%";
    p.classList.toggle("busy", prog.pct == null);
    p.setAttribute("aria-valuenow", Math.round(prog.pct ?? 0));
  }
  var toastT;
  function toast(m) {
    if (!root) return;
    const y = rect ? Math.max(0, rect.top) + 18 : 18;
    $(".ts").innerHTML = `<div class="toast" style="top:${y}px">${esc(m)}</div>`;
    clearTimeout(toastT);
    toastT = setTimeout(() => {
      $(".ts").innerHTML = "";
    }, 7e3);
  }
  function closePanel() {
    CSS.highlights?.delete("kotoba");
    panel = null;
    $(".pn").innerHTML = "";
    $(".fab").setAttribute("aria-expanded", "false");
    $(".fab").focus({ preventScroll: true });
    if (resume) {
      resume = false;
      media?.play();
    }
  }
  async function openPanel(kind, arg) {
    panel = kind;
    $(".fab").setAttribute("aria-expanded", "true");
    $(".tips").innerHTML = "";
    if (kind === "line" && media && !media.paused) {
      resume = true;
      media.pause();
    }
    const frame = (title, body, tools = "") => {
      $(".pn").innerHTML = h`<section class="panel" aria-label="${title}"><header><strong>${title}</strong>${tools}${kind === "help" ? "" : h`<button class="ico" data-a="help" aria-label="Ayuda y atajos de teclado" title="Ayuda y atajos">?</button>`}<button class="ico" data-a="close" aria-label="Cerrar">✕</button></header>${body}</section>`;
      place(lastNat);
      const p = $(".panel");
      p.onclick = (e) => {
        const b = e.target.closest("[data-a],[data-word],[data-t],[data-fav],[data-say],[data-shot]");
        if (b) act(b, arg);
      };
      return p;
    };
    if (kind === "help") return void frame("Ayuda y atajos", h`${shortcutsHelp()}<div class="acts"><button class="btn" data-a="lib">Guía completa en la biblioteca</button></div>`);
    if (kind === "menu") {
      const song2 = vid?.kind === "song", anime = vid?.kind === "anime", site = SITE_HOST.replace(/^www\./, "");
      const p = frame(vid ? videoLabel(vid) : "Kotoba", h`<table class="st8">${statusRows().map(([k, v, ok]) => h`<tr><th scope="row">${k}</th><td class="${ok ? "ok" : ""}">${v}</td></tr>`)}</table>
      <h4>Subtítulos</h4>
      <div class="acts"><button class="btn main" data-a="on">${S.on ? "Ocultar subt\xEDtulos" : "Mostrar subt\xEDtulos"}</button><button class="btn" data-a="lines">Ver todas las líneas</button>${song2 ? "" : h`<button class="btn" data-a="hard">${hard() ? "Mostrar tambi\xE9n el espa\xF1ol" : "El video ya trae espa\xF1ol"}</button>`}</div>
      <div class="acts">${anime ? h`<button class="btn" data-a="jimaku">${S.jimakuKey ? "Buscar en Jimaku" : "Agregar clave de Jimaku"}</button>` : ""}${song2 ? h`<button class="btn" data-a="lyrics">Buscar letra</button><button class="btn" data-a="lyrsearch">Buscar otra letra</button>` : ""}<button class="btn" data-a="file">Cargar ${song2 ? "letra .lrc" : "archivo de subt\xEDtulos"}</button></div>
      ${ja.length ? h`<details class="sec" ${raw(userOff || !siteEs() ? "open" : "")}><summary>Sincronía: <output class="off">${offLabel()}</output></summary>
        <p style="margin:8px 0;color:var(--soft)">Español: ${siteEs() ? `subt\xEDtulos de ${location.hostname.replace(/^(www|static)\./, "")} (${es.length} l\xEDneas)` : "traducci\xF3n autom\xE1tica"}</p>
        <div class="acts"><button class="btn main" data-a="autosync">Sincronizar automáticamente</button><button class="btn" data-a="pick">Elegir la frase que se oye ahora</button></div>
        <p style="margin:0 0 6px;color:var(--soft)">Si el japonés aparece antes de que hablen, pulsa «Más tarde».</p>
        <div class="acts">${[-5, -1, -0.5].map((d) => h`<button class="btn" data-a="off" data-d="${d}">−${String(-d).replace(".", ",")} s</button>`)}<button class="btn" data-a="off" data-d="0">0</button>${[0.5, 1, 5].map((d) => h`<button class="btn" data-a="off" data-d="${d}">+${String(d).replace(".", ",")} s</button>`)}</div></details>` : ""}
      ${media?.music ? "" : h`<h4>Leer la pantalla</h4><div class="acts"><button class="btn" data-a="signs">Leer carteles</button><button class="btn" data-a="region">Leer una zona</button></div>`}
      <h4>Estudiar</h4><div class="acts"><button class="btn" data-a="study">${song2 ? "Guardar la canci\xF3n completa" : "Estudiar el cap\xEDtulo completo"}</button><button class="btn" data-a="lib">Abrir en la biblioteca</button></div>
      <h4>Pantalla y sitio</h4><div class="acts">${media?.el ? h`<button class="btn" data-a="fs">${document.fullscreenElement ? "Salir de pantalla completa" : "Pantalla completa con Kotoba"}</button>` : ""}<button class="btn" data-a="siteoff">Desactivar en ${site}</button></div>
      <details class="sec"><summary>Ajustes</summary><div class="st"></div></details>`);
      settingsPanel(p.querySelector(".st"));
    } else if (kind === "lines") {
      const listOf = (L2) => h`<ul class="all">${L2.map((c, i) => h`<li data-i="${i}"><button data-t="${i}"><small>${c.t != null ? clock(c.t + jaOff) : i + 1}</small><span lang="ja">${c.text}<small lang="es">${esOf.get(c.text) || c.es || ""}</small></span></button></li>`)}</ul>`;
      const L = plain ? plain.map((text) => ({ text })) : ja.length ? ja : heard;
      const pick = arg?.pick;
      const p = frame(pick ? "Toca la frase que se oye ahora" : "Todas las l\xEDneas", pick ? h`<p style="margin:0 0 8px">El video está en pausa en ${clock(media?.time)}. Toca la frase japonesa que se dice en este momento y el resto queda alineado.</p>${listOf(L)}` : L.length ? h`<ul class="all">${L.map((c, i) => h`<li data-i="${i}"><button data-t="${i}"><small>${c.t != null ? clock(c.t + jaOff) : i + 1}</small><span lang="ja">${c.text}<small lang="es">${esOf.get(c.text) || c.es || ""}</small></span></button></li>`)}</ul>` : h`<p>Todavía no hay líneas guardadas para este contenido.</p>`);
      if (pick) {
        const near = L.reduce((k, c, i) => Math.abs(c.t + jaOff - media.time) < Math.abs(L[k].t + jaOff - media.time) ? i : k, 0);
        p.querySelectorAll("li")[near]?.scrollIntoView({ block: "center" });
      }
      if (!L.length) return;
      arg = { L, pick };
      for (let i = 0; i < L.length && panel === "lines"; i += 20) {
        const n = L.slice(i, i + 20).filter((c) => !esOf.has(c.text));
        if (!n.length) continue;
        try {
          const r = await call("translate", { texts: n.map((c) => c.text) });
          n.forEach((c, k) => esOf.set(c.text, r[k]));
          if (panel !== "lines") return;
          p.querySelectorAll("li").forEach((li) => {
            const c = L[li.dataset.i];
            if (c) li.querySelector("span small").textContent = esOf.get(c.text) || "";
          });
        } catch (e) {
          warnTr(e);
          break;
        }
      }
    } else if (kind === "bg") {
      frame("Estudiar este cap\xEDtulo completo", h`<p>Este sitio protege su video, así que no puedo descargar el audio. Tienes dos caminos:</p>
      <h4>1. Subtítulos japoneses de Jimaku</h4><p>Lo más rápido para anime: trae todo el capítulo de una vez.</p><div class="acts"><button class="btn main" data-a="jimaku">Buscar en Jimaku</button></div>
      <h4>2. Escuchar el audio del sistema</h4><p>Si el sitio frena el video al capturarlo (Crunchyroll lo hace), usa esta opción mientras ves el capítulo.</p><div class="acts"><button class="btn" data-a="sysopen">Abrir la ventana para escuchar</button></div>
      <h4>3. Transcribir sin mirar</h4><p>Abre el icono de Kotoba en la barra de ${BROWSER} y pulsa «Transcribir el capítulo completo». El video vuelve al inicio y avanza en silencio mientras lo transcribo; puedes cambiar de pestaña. Una barra muestra el avance. ${BROWSER} exige pulsar el icono por seguridad: no se puede iniciar desde aquí.</p>`);
    } else if (kind === "jimaku") {
      frame("Subt\xEDtulos de Jimaku", h`<p>Jimaku es un sitio gratuito con subtítulos japoneses de anime hechos por la comunidad. Necesitas una clave:</p><ol><li>Crea una cuenta en jimaku.cc.</li><li>En tu perfil, genera una clave de API y cópiala.</li><li>Pégala en «Clave de Jimaku», aquí abajo, y vuelve a pulsar «Subtítulos de Jimaku».</li></ol><div class="st"></div>`);
      settingsPanel($(".panel .st"), "Jimaku");
    } else if (kind === "hw") {
      frame("El video sale en negro", h`<p>Este sitio protege el video y ${BROWSER} lo dibuja con la tarjeta gráfica, así que la captura sale negra y no puedo leer los carteles.</p>
      <p><strong>Para solucionarlo:</strong></p><ol><li>Pulsa el botón de abajo para abrir los ajustes del sistema de ${BROWSER}.</li><li>Desactiva «Usar aceleración por hardware cuando esté disponible».</li><li>Pulsa «Reiniciar» y vuelve a este video.</li></ol>
      <p style="color:var(--soft)">Puede que el video se vea algo menos fluido o use más batería. Puedes volver a activarla cuando quieras.</p>
      <div class="acts"><button class="btn main" data-a="hwopen">Abrir ajustes de ${BROWSER}</button><button class="btn" data-a="paste">Ya la desactivé y sigue negro</button></div>`);
    } else if (kind === "sys") {
      frame("Este sitio frena el video al capturarlo", h`<p>El sitio detecta cuando una extensión graba la pestaña y detiene la reproducción. Si sigue quieto, recarga la página.</p>
      <p><strong>Lo que sí funciona:</strong> escuchar el audio de tu computador desde una ventanita de Kotoba, sin tocar la pestaña del video. Las frases aparecen igual en el reproductor y se guardan en el capítulo.</p>
      <div class="acts"><button class="btn main" data-a="sysopen">Abrir la ventana para escuchar</button>${vid?.kind === "anime" ? h`<button class="btn" data-a="jimaku">Mejor buscar en Jimaku</button>` : ""}</div>
      <p style="color:var(--soft)">Esto va al ritmo del video: el capítulo queda completo cuando terminas de verlo una vez.</p>`);
    } else if (kind === "paste") {
      if (media && !media.paused) media.pause();
      const p = frame("Leer una captura de pantalla", h`<p>Este sitio bloquea la imagen del video para cualquier extensión, aunque la aceleración esté desactivada. La captura de pantalla de tu sistema sí la ve:</p>
      <ol><li>Deja el video en pausa en la escena.</li><li>Pulsa <b>Win + Shift + S</b> (Windows) o <b>Cmd + Ctrl + Shift + 4</b> (Mac) y marca la zona con el texto.</li><li>Vuelve aquí y pulsa <b>Ctrl + V</b> (o Cmd + V).</li></ol>
      <div class="drop" tabindex="0" role="button" aria-label="Pega aquí la captura">Pega aquí la captura (Ctrl + V) o arrastra una imagen</div>
      <div class="acts"><button class="btn" data-a="pickimg">Elegir una imagen</button></div><div class="shot"></div>`);
      const d = p.querySelector(".drop");
      d.focus();
      p.onpaste = (e) => {
        const f = [...e.clipboardData?.files || []].find((x) => x.type.startsWith("image/"));
        if (f) {
          e.preventDefault();
          readImage(f);
        } else toast("El portapapeles no tiene una imagen. Haz primero la captura.");
      };
      d.ondragover = (e) => e.preventDefault();
      d.ondrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const f = e.dataTransfer.files[0];
        if (f?.type.startsWith("image/")) readImage(f);
      };
    } else if (kind === "hw") {
    } else if (kind === "line") {
      const { line, k } = arg;
      if (!line) return closePanel();
      const tools = h`<button class="ico" data-a="say" aria-label="Escuchar">🔊</button>${k ? "" : h`<button class="ico" data-a="fix" aria-label="Corregir el texto">✎</button>`}<button class="ico" data-a="fav" aria-label="Guardar en favoritos">☆</button>`;
      frame(k ? "Palabra" : "Frase", "Analizando\u2026", tools);
      try {
        const body = k ? h`${wordCard(arg.e = await call("word", { k }))}<p><button class="btn" data-a="whole">Ver la frase completa</button></p>` : breakdown(await call("analyze", { text: line.ja, full: true }));
        if (panel !== "line") return;
        const p = frame(k ? "Palabra" : "Frase", body, tools);
        if (arg.e?.saved?.fav) setStar(p.querySelector("[data-a=fav]"), true);
      } catch (e) {
        frame("Kotoba", h`<p class="warn">${e.message}</p>`);
      }
    }
  }
  async function act(b, arg) {
    const a = b.dataset.a;
    if (b.dataset.fav) return toggleFav(b).catch((e) => toast(e.message));
    if (b.dataset.say) return speak(b.dataset.say);
    if (b.dataset.word) return openPanel("line", { line: arg.line, k: b.dataset.word });
    if (b.dataset.t != null && !a && arg?.pick) {
      const c = ja[b.dataset.t];
      userOff = true;
      setOff(media.time - c.t, "Sincronizado con la frase elegida");
      closePanel();
      media.play();
      return;
    }
    if (b.dataset.t != null && !a) {
      const c = (plain ? plain.map((text) => ({ text })) : ja.length ? ja : heard)[b.dataset.t];
      if (c.t != null) media.seek(c.t + (ja.length ? jaOff : 0) + 0.02);
      return openPanel("line", { line: { ...c, ja: c.text, t: c.t ?? 0, end: c.end ?? 0, kind: vid.kind === "song" ? "lyric" : "sub", es: esOf.get(c.text) } });
    }
    if (a === "close") closePanel();
    else if (a === "on") {
      S = await setSettings({ on: !S.on });
      closePanel();
    } else if (a === "signs") {
      closePanel();
      readSigns();
    } else if (a === "file") $("input[type=file]").click();
    else if (a === "lines") openPanel("lines");
    else if (a === "lib") call("library", { hash: panel === "help" ? "#ayuda" : vid ? "#ver/" + encodeURIComponent(vid.id) : "" });
    else if (a === "help") openPanel("help");
    else if (a === "siteoff") {
      offHosts = [.../* @__PURE__ */ new Set([...offHosts, SITE_HOST])];
      chrome.storage.local.set({ off: offHosts });
      sleep();
    } else if (a === "fs") {
      closePanel();
      kotobaFullscreen();
    } else if (a === "hard") {
      toggleHard();
      openPanel("menu");
    } else if (a === "paste") openPanel("paste");
    else if (a === "sysopen") {
      closePanel();
      call("sysListen").catch((e) => toast(e.message));
    } else if (a === "pickimg") $("input.img").click();
    else if (b.dataset.shot != null) openPanel("line", { line: shotLines[b.dataset.shot] });
    else if (a === "hwopen") {
      call("openSettings").catch((e) => toast(e.message));
      closePanel();
    } else if (a === "lyrics") findLyrics(true);
    else if (a === "lyrsearch") call("library", { hash: "#letras/" + encodeURIComponent(`${vid.artist || ""} ${vid.title || ""}`.trim()) });
    else if (a === "whole") openPanel("line", { line: arg.line });
    else if (a === "off") {
      const d = +b.dataset.d;
      userOff = !!d;
      setOff(d ? jaOff + d : 0, d ? "Ajustado" : "Restablecido");
    } else if (a === "autosync") syncNow();
    else if (a === "pick") {
      if (media && !media.paused) media.pause();
      openPanel("lines", { pick: true });
    } else if (a === "fix") {
      const p = $(".panel");
      p.querySelector(".bd, .warn")?.remove();
      p.insertAdjacentHTML("beforeend", h`<form class="fix"><label>Texto correcto<textarea lang="ja" rows="3">${arg.line.ja}</textarea></label><div class="acts"><button class="btn main">Guardar corrección</button></div></form>`.s);
      const f = p.querySelector(".fix");
      f.querySelector("textarea").focus();
      f.onsubmit = async (e) => {
        e.preventDefault();
        const nt = f.querySelector("textarea").value.replace(/\s+/g, " ").trim(), old = arg.line.ja;
        if (!nt || nt === old) return openPanel("line", { line: arg.line });
        const line = { ...arg.line, ja: nt, es: "" };
        try {
          [line.es] = await call("translate", { texts: [nt] });
        } catch {
        }
        if (line.i != null && ja[line.i]) {
          ja[line.i] = { ...ja[line.i], text: nt };
          esOf.set(nt, line.es);
          saveCues();
          curKey = "";
        }
        for (const s of signs) if (s.text === old) {
          s.text = nt;
          s.es = line.es;
        }
        drawSigns();
        for (const x of heard) if (x.text === old) x.text = nt;
        if (!media || !vid) vid = vid || webVid();
        await call("fixLine", { video: vidRecord(), old: old.replace(/\s*\n\s*/g, " "), line: lineRec(line) }).catch((x) => toast(x.message));
        openPanel("line", { line });
      };
    } else if (b.dataset.say) speak(b.dataset.say);
    else if (a === "jimaku") {
      closePanel();
      findJimaku(true);
    } else if (a === "study") {
      closePanel();
      study();
    } else if (a === "region") {
      closePanel();
      pickRegion();
    } else if (a === "say") speak(arg.k ? arg.e?.w || arg.k : arg.line.ja);
    else if (a === "fav") {
      try {
        if (!vid) vid = webVid();
        setStar(b, await (arg.k ? call("favWord", { k: arg.k }) : call("favLine", { video: vidRecord(), line: lineRec(arg.line) })));
      } catch (e) {
        toast(e.message);
      }
    }
  }
  async function loadFile(f) {
    const c = parseSubs(decodeSubs(await f.arrayBuffer()));
    if (!c.length) return toast("No pude leer l\xEDneas en ese archivo. Usa .srt, .vtt, .ass o .lrc.");
    if (c.filter((x) => hasKana(x.text)).length > c.length * 0.3) {
      ja = c;
      jaOff = 0;
      plain = null;
      src = f.name;
      toast(`${c.length} l\xEDneas en japon\xE9s cargadas.`);
    } else {
      es = c;
      toast(`${c.length} l\xEDneas en espa\xF1ol cargadas.`);
    }
    curKey = "";
    saveCues();
    closePanel();
  }
  function shot(max) {
    const v = media?.el;
    if (!v?.videoWidth) return "";
    const k = Math.min(1, max / v.videoWidth), c = document.createElement("canvas");
    c.width = v.videoWidth * k;
    c.height = v.videoHeight * k;
    try {
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", max > 400 ? 0.92 : 0.7);
    } catch {
      return "";
    }
  }
  var frameOffset = () => TOP ? Promise.resolve({ x: 0, y: 0, W: innerWidth, H: innerHeight }) : new Promise((ok) => {
    const f = (e) => {
      if (e.data?.kotoba === "offset" && e.source === parent) {
        removeEventListener("message", f);
        ok(e.data);
      }
    };
    addEventListener("message", f);
    setTimeout(() => {
      removeEventListener("message", f);
      ok(null);
    }, 1e3);
    parent.postMessage({ kotoba: "where" }, "*");
  });
  addEventListener("message", async (e) => {
    if (e.data?.kotoba !== "where") return;
    const f = [...document.querySelectorAll("iframe")].find((x) => x.contentWindow === e.source);
    if (!f) return;
    const r = f.getBoundingClientRect(), o = await frameOffset();
    if (o) e.source.postMessage({ kotoba: "offset", x: o.x + r.left, y: o.y + r.top, W: o.W, H: o.H }, "*");
  });
  var reading = false;
  var lastSig = null;
  var liveT = 0;
  var liveGap = 1500;
  var blackHosts = [];
  chrome.storage.local.get("black").then((r) => {
    blackHosts = r.black || [];
  });
  var isBlack = () => blackHosts.includes(location.hostname);
  var markBlack = (on) => {
    blackHosts = on ? [.../* @__PURE__ */ new Set([...blackHosts, location.hostname])] : blackHosts.filter((x) => x !== location.hostname);
    chrome.storage.local.set({ black: blackHosts });
  };
  var VIEW = () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight });
  function sig(el) {
    try {
      const c = document.createElement("canvas");
      c.width = 16;
      c.height = 9;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(el, 0, 0, 16, 9);
      return x.getImageData(0, 0, 16, 9).data;
    } catch {
      return null;
    }
  }
  var changed = (a, b) => {
    if (!a || !b) return true;
    let d = 0;
    for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]);
    return d / (a.length / 2) > 4;
  };
  async function readSigns(opt = {}) {
    const live = !!opt.live || !!opt.auto;
    if (reading) return;
    if (!root) build();
    const el = opt.region ? null : media?.el, r = opt.region || rect || VIEW();
    reading = true;
    if (!live) {
      signs = [];
      drawSigns();
    }
    const t0 = performance.now();
    let area = r;
    if (el?.videoWidth) {
      const k = Math.min(r.width / el.videoWidth, r.height / el.videoHeight), w = el.videoWidth * k, hh = el.videoHeight * k;
      area = { left: r.left + (r.width - w) / 2, top: r.top + (r.height - hh) / 2, width: w, height: hh };
    }
    try {
      if (live && el) {
        const f = sig(el);
        if (f && !changed(f, lastSig)) {
          signs.forEach((s) => {
            s.at = media.time;
          });
          return;
        }
        lastSig = f;
      }
      const url = el && shot(live ? 1280 : 1600);
      let m = { url, max: live ? 960 : 1280 };
      if (!url) {
        const o = await frameOffset();
        if (!o) throw new Error("No pude ubicar el reproductor dentro de la p\xE1gina. Prueba en pantalla completa.");
        const L = Math.max(0, area.left), T = Math.max(0, area.top), R2 = Math.min(innerWidth, area.left + area.width), B = Math.min(innerHeight, area.top + area.height);
        area = { left: L, top: T, width: R2 - L, height: B - T };
        if (!live) {
          host.style.setProperty("visibility", "hidden", "important");
          await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          await new Promise((ok) => setTimeout(ok, 60));
        }
        m = { ...m, url: "", crop: { x: (o.x + L) / o.W, y: (o.y + T) / o.H, w: (R2 - L) / o.W, h: (B - T) / o.H } };
      }
      const p = call("ocr", m);
      if (!url) setTimeout(() => host.style.setProperty("visibility", "visible", "important"), 350);
      if (!live) toast("Leyendo\u2026");
      const x = await p;
      host.style.setProperty("visibility", "visible", "important");
      if (x.black) {
        $(".ts").innerHTML = "";
        const first = !isBlack();
        markBlack(true);
        if (!live) openPanel(first ? "hw" : "paste");
        else if (first) toast("Este sitio entrega el video en negro, as\xED que no leo carteles solo. Si quieres leer uno, usa \xABLeer carteles\xBB en el panel \u3042.");
        return;
      }
      if (isBlack() && !live) markBlack(false);
      let items = x.items;
      if (live && !url) {
        const ours = [...root.querySelectorAll(".box,.lab,.selb")].map((e) => e.getBoundingClientRect());
        items = items.filter((s) => {
          const bx = area.left + s.x * area.width, by = area.top + s.y * area.height, bw = s.w * area.width, bh = s.h * area.height;
          return !ours.some((o) => Math.max(0, Math.min(bx + bw, o.right) - Math.max(bx, o.left)) * Math.max(0, Math.min(by + bh, o.bottom) - Math.max(by, o.top)) > bw * bh * 0.5);
        });
      }
      if (!items.length) {
        signs = [];
        drawSigns();
        return live ? null : toast("No encontr\xE9 texto en japon\xE9s aqu\xED.");
      }
      $(".ts").innerHTML = "";
      signs = items.map((s) => ({ ...s, area, at: media?.time }));
      drawSigns();
      if (x.error) warnTr(new Error(x.error));
      if (opt.region) openPanel("line", { line: { ja: items.map((s) => s.text).join(" "), es: "", t: media?.time || 0, end: (media?.time || 0) + 3, kind: "sign", tag: "Zona elegida" } });
      if (!vid || !media) vid = vid && media ? vid : await identify() || webVid();
      const rec = { ...vidRecord(), thumb: vid.thumb || (live ? "" : shot(320)) };
      for (const s of signs) if (isJa(s.text)) await call("save", { video: rec, line: { ja: s.text, es: s.es || "", t: media?.time || 0, end: (media?.time || 0) + 3, kind: "sign", tag: s.kind } });
    } catch (e) {
      if (!live) toast(e.message);
    } finally {
      reading = false;
      host.style.setProperty("visibility", "visible", "important");
      if (live) liveGap = Math.max(1200, (performance.now() - t0) * 2.5);
    }
  }
  var picking = false;
  function pickRegion() {
    if (!root) build();
    if (picking) return;
    picking = true;
    const o = document.createElement("div");
    o.className = "pick";
    o.tabIndex = -1;
    o.innerHTML = "<p>Arrastra para marcar la zona que quieres leer. Esc para cancelar.</p><i></i>";
    $(".root").append(o);
    o.focus();
    const box = o.querySelector("i"), end = () => {
      o.remove();
      picking = false;
    };
    let s0 = null;
    o.onkeydown = (e) => {
      if (e.key === "Escape") end();
    };
    o.onpointerdown = (e) => {
      s0 = [e.clientX, e.clientY];
      o.setPointerCapture(e.pointerId);
    };
    o.onpointermove = (e) => {
      if (!s0) return;
      box.style.cssText = `display:block;left:${Math.min(s0[0], e.clientX)}px;top:${Math.min(s0[1], e.clientY)}px;width:${Math.abs(e.clientX - s0[0])}px;height:${Math.abs(e.clientY - s0[1])}px`;
    };
    o.onpointerup = () => {
      const b = box.getBoundingClientRect();
      end();
      if (s0 && b.width > 8 && b.height > 8) readSigns({ region: { left: b.left, top: b.top, width: b.width, height: b.height, right: b.right, bottom: b.bottom } });
    };
  }
  addEventListener("scroll", () => {
    if (!media && signs.length) {
      signs = [];
      drawSigns();
    }
  }, { passive: true });
  function drawSigns() {
    const box = $(".signs");
    box.innerHTML = "";
    const at = (s) => {
      const a = s.area;
      return { x: a.left + s.x * a.width, y: a.top + s.y * a.height, w: s.w * a.width, h: s.h * a.height };
    };
    const boxes = signs.map(at), taken = [...boxes], hits = (r) => taken.filter((p) => r.x < p.x + p.w && p.x < r.x + r.w && r.y < p.y + p.h && p.y < r.y + r.h).length + (r.x < 2 || r.y < 2 || r.x + r.w > innerWidth - 2 || r.y + r.h > innerHeight - 2 ? 3 : 0);
    signs.forEach((s, i) => {
      const B = boxes[i], open = () => openPanel("line", { line: { ja: s.text, es: s.es, t: s.at || 0, end: (s.at || 0) + 3, kind: "sign", tag: s.kind } });
      const b = document.createElement("button");
      b.className = "sign";
      b.style.cssText = `left:${B.x}px;top:${B.y}px;width:${B.w}px;height:${B.h}px`;
      b.setAttribute("aria-label", `${s.kind}: ${s.text}`);
      b.onclick = open;
      const l = document.createElement("button");
      l.className = "lab";
      l.innerHTML = h`<small>${s.kind}</small>${s.es || s.text}`;
      l.onclick = open;
      box.append(b, l);
      const w = l.offsetWidth, hh = l.offsetHeight, mid = B.y + (B.h - hh) / 2;
      const r = [[B.x, B.y + B.h + 4], [B.x, B.y - hh - 4], [B.x + B.w + 5, mid], [B.x - w - 5, mid], [B.x + B.w - w, B.y + B.h + 4], [B.x + B.w - w, B.y - hh - 4]].map(([x, y]) => ({ x, y, w, h: hh })).reduce((m, c) => hits(c) < hits(m) ? c : m);
      r.x = Math.max(4, Math.min(innerWidth - w - 4, r.x));
      r.y = Math.max(4, Math.min(innerHeight - hh - 4, r.y));
      taken.push(r);
      l.style.left = r.x + "px";
      l.style.top = r.y + "px";
    });
  }
  var readMode = false;
  var webVid = () => ({ id: "web:" + location.host + location.pathname, url: location.href, site: location.hostname.replace(/^www\./, ""), kind: "web", title: document.title || location.hostname, thumb: metaTag("og:image") });
  var BLOCK = "p,li,h1,h2,h3,h4,h5,h6,td,th,dd,dt,blockquote,figcaption,caption,label,summary,article,section,div,body";
  function sentenceAt(node, offset) {
    const block = node.parentElement.closest(BLOCK), out2 = [], map = [];
    let pos = -1;
    const tw = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, { acceptNode: (t) => t.parentElement.closest("rt,rp,script,style,noscript") ? 2 : 1 });
    for (let t; t = tw.nextNode(); ) for (let i = 0; i < t.data.length; i++) {
      if (t === node && i === offset) pos = out2.length;
      const ch = t.data[i];
      if (/\s/.test(ch)) {
        if (!out2.length || out2.at(-1) === " ") continue;
        out2.push(" ");
      } else out2.push(ch);
      map.push([t, i]);
    }
    if (pos < 0) return null;
    let a = pos, b = pos;
    while (a > 0 && pos - a < 150 && !/[。！？!?]/.test(out2[a - 1])) a--;
    while (b < out2.length && b - pos < 150 && !/[。！？!?]/.test(out2[b])) b++;
    if (b < out2.length) b++;
    while (out2[a] === " ") a++;
    while (b > a && out2[b - 1] === " ") b--;
    return { text: out2.slice(a, b).join(""), at: pos - a, map: map.slice(a, b) };
  }
  function wordAt(x, y) {
    const r = document.caretRangeFromPoint?.(x, y), n = r?.startContainer;
    if (!n || n.nodeType !== 3 || !isJa(n.data)) return null;
    const all = document.createRange();
    all.selectNodeContents(n);
    if (![...all.getClientRects()].some((b) => x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2)) return null;
    return sentenceAt(n, Math.min(r.startOffset, n.data.length - 1));
  }
  var mark = document.createElement("style");
  mark.textContent = "::highlight(kotoba){background:rgba(255,210,63,.55);color:inherit}";
  var lineRec = (l) => {
    const { words, i, until, text, site, ...r } = l;
    return { ...r, ja: r.ja.replace(/\s*\n\s*/g, " "), es: r.es || "" };
  };
  function keepLine(line) {
    if (!media || !vid) vid = webVid();
    const v = vidRecord();
    call("translate", { texts: [line.ja] }).then(([es2]) => {
      line.es = es2;
    }, () => {
    }).finally(() => call("save", { video: v, line: lineRec(line) }).catch(() => {
    }));
  }
  document.addEventListener("mouseup", (e) => {
    if (isOff()) return;
    if (host && e.composedPath().includes(host)) return;
    setTimeout(() => {
      root?.querySelector(".selb")?.remove();
      const s = getSelection(), t = s?.toString().replace(/\s+/g, " ").trim();
      if (!t || t.length > 300 || !isJa(t) || !s.rangeCount) return;
      if (!root) build();
      const r = s.getRangeAt(0).getBoundingClientRect(), b = document.createElement("button");
      b.className = "selb";
      b.textContent = "\u3042 Analizar selecci\xF3n";
      b.style.cssText = `left:${Math.max(4, r.left)}px;top:${r.top > 48 ? r.top - 42 : r.bottom + 6}px`;
      b.onclick = () => {
        b.remove();
        const line = { ja: t, es: "", t: media?.time || 0, end: (media?.time || 0) + 3, kind: "select" };
        openPanel("line", { line });
        keepLine(line);
      };
      $(".root").append(b);
    }, 10);
  }, true);
  async function lookupWeb(hit) {
    if (!root) build();
    if (!media) vid = webVid();
    try {
      const a = await call("analyze", { text: hit.text });
      let o = 0;
      const w = a.words.find((x) => {
        const s = o;
        o += x.s.length;
        return hit.at >= s && hit.at < o;
      });
      if (w && !w.punct && hit.map.length) {
        const s = o - w.s.length, [n0, i0] = hit.map[s], [n1, i1] = hit.map[Math.min(o, hit.map.length) - 1], r = new Range();
        r.setStart(n0, i0);
        r.setEnd(n1, i1 + 1);
        if (globalThis.Highlight) {
          if (!mark.isConnected) document.head?.append(mark);
          CSS.highlights.set("kotoba", new Highlight(r));
        }
      }
      const line = { ja: hit.text, es: "", t: 0, end: 0, kind: "web" };
      openPanel("line", { line, k: w && !w.punct ? w.k : void 0 });
      keepLine(line);
    } catch (e) {
      toast(e.message);
    }
  }
  document.addEventListener("click", (e) => {
    if (isOff()) return;
    if (!(readMode || e.altKey) || e.button || host && e.composedPath().includes(host) || getSelection().toString().trim()) return;
    if (!e.altKey && e.target.closest?.("a,button,input,textarea,select,[contenteditable],[role=button]")) return;
    const hit = wordAt(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    lookupWeb(hit);
  }, true);
  var shotLines = [];
  async function readImage(file) {
    const url = await new Promise((ok) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.readAsDataURL(file);
    });
    const box = $(".panel .shot");
    if (!box) return;
    box.innerHTML = h`<p>Leyendo la captura…</p>`;
    try {
      const x = await call("ocr", { url });
      if (!x.items.length) {
        box.innerHTML = h`<p class="warn">No encontré texto japonés en la captura. Prueba marcando una zona más ajustada al texto.</p>`;
        return;
      }
      const t = media?.time || 0;
      shotLines = x.items.map((s) => ({ ja: s.text, es: s.es || "", t, end: t + 3, kind: "sign", tag: s.kind }));
      box.innerHTML = h`<div class="pic"><img src="${url}" alt="Tu captura">${x.items.map((s, i) => h`<button class="hit" data-shot="${i}" style="left:${s.x * 100}%;top:${s.y * 100}%;width:${s.w * 100}%;height:${s.h * 100}%" aria-label="${s.text}"></button>`)}</div>
      <ul class="all">${shotLines.map((l, i) => h`<li><button data-shot="${i}"><small>${l.tag}</small><span lang="ja">${l.ja}<small lang="es">${l.es}</small></span></button></li>`)}</ul>`;
      box.scrollIntoView({ block: "start" });
      if (x.error) warnTr(new Error(x.error));
      if (!vid) vid = await identify() || webVid();
      for (const l of shotLines) await call("save", { video: vidRecord(), line: l });
    } catch (e) {
      box.innerHTML = h`<p class="warn">${e.message}</p>`;
    }
  }
  var ident = 0;
  var busyId = false;
  var wasPaused = true;
  var lastPos = 0;
  var missing = 0;
  var SITE_HOST = (() => {
    const a = location.ancestorOrigins;
    try {
      return new URL(a?.length ? a[a.length - 1] : location.origin).hostname;
    } catch {
      return location.hostname;
    }
  })();
  var offHosts = [];
  var isOff = () => S?.enabled === false || offHosts.includes(SITE_HOST);
  chrome.storage.local.get("off").then((r) => {
    offHosts = r.off || [];
  });
  function sleep() {
    if (asr === "on") {
      call("asrStop").catch(() => {
      });
      asr = "";
    }
    if (bgRun) {
      bgRun = false;
      if (media?.el) media.el.playbackRate = 1;
    }
    if (!root) return;
    stopAl();
    hideNative(false);
    closePanel();
    cur = null;
    curKey = "";
    signs = [];
    drawSigns();
    draw();
    $(".fab").style.top = "-99px";
    $(".prog").hidden = true;
    CSS.highlights?.delete("kotoba");
    rect = null;
  }
  async function tick() {
    if (isOff()) return;
    if (MUSIC) {
      postMessage({ kotoba: "media" }, location.origin);
      media = song ? musicMedia : null;
    } else {
      const el = media?.el;
      if (!el?.isConnected || !el.offsetWidth || touched && touched !== el || Date.now() % 3e3 < 160) {
        const v = findVideo();
        if (v !== el) {
          if (v || ++missing > 20) {
            media = v ? videoMedia(v) : null;
            missing = 0;
          }
        }
      }
    }
    if (!media) {
      if (root && rect) {
        rect = null;
        cur = null;
        draw();
        $(".fab").style.top = "-99px";
      }
      return;
    }
    if (!root) build();
    if (!host.isConnected) lift();
    rect = media.rect();
    if (Date.now() - ident > 1500 && !busyId) {
      ident = Date.now();
      busyId = true;
      identify().then((v) => {
        if (v && v.id !== vid?.id) load(v);
        else if (v && vid) {
          const { id, ...r } = v;
          Object.assign(vid, r);
        }
      }, () => {
      }).finally(() => {
        busyId = false;
      });
    }
    if (!vid) return;
    preSave();
    drawProg();
    if (pendingSubs.length) pendingSubs.splice(0).forEach(onSubfile);
    if ((bgRun || asr === "on") && !sysAsr && media.el) {
      if (media.time !== stall[0]) stall = [media.time, Date.now()];
      else if (Date.now() - stall[1] > 6e3 && (bgRun || !media.paused || media.el.error)) {
        call("asrStop").catch(() => {
        });
        bgRun = false;
        asr = "";
        prog = null;
        media.el.playbackRate = 1;
        markBlack(true);
        openPanel("sys");
      }
    }
    if (bgRun && (media.el?.ended || media.time >= media.dur - 0.5)) endBg(true);
    const needAudio = !ja.length && !plain && vid.kind !== "song" && Date.now() - loadedAt > 4e3;
    if (ja.length || plain || !S.autoListen) stopAl();
    else if (needAudio && asr !== "on") {
      if (direct() && fullFailed !== vid?.id) {
        if (fullAsked !== vid.id) transcribeAll();
      } else if (media.el) autoListen();
    }
    if (!nojaWarned && !ja.length && !plain && !heard.length && !S.autoListen && asr !== "on" && asr !== "load" && !media.paused && media.time > 8 && vid.kind !== "song") {
      nojaWarned = true;
      toast("Este video no trae subt\xEDtulos en japon\xE9s. Abre el icono de Kotoba y pulsa \xABEscuchar el audio en japon\xE9s\xBB para transcribirlo.");
    }
    hist.push([Date.now(), media.time, media.paused]);
    if (hist.length > 400) hist.shift();
    const had = !!lastNat?.rect, nat = lastNat = native();
    if (had !== !!nat.rect) drawEs();
    hideNative(S.on && S.mode === "replace" && !!cur && !media.music);
    const c = S.on ? current(nat) : null, key = c ? c.ja + "|" + (c.i ?? "") : "";
    if (key !== curKey) {
      curKey = key;
      show(c);
    } else place(nat);
    if (cur && nat.text && !isJa(nat.text) && cur.es !== nat.text && cur.kind !== "lyric" && !cur.site) {
      cur.es = nat.text.replace(/\s*\n\s*/g, " ");
      cur.site = true;
      drawEs();
    }
    if (panel === "lines" && c?.i != null) root.querySelectorAll(".all li").forEach((li, i) => {
      const on = i === c.i;
      if (on && !li.classList.contains("now")) li.scrollIntoView({ block: "nearest" });
      li.classList.toggle("now", on);
    });
    if (signs.length && signs[0].at != null && Math.abs(media.time - signs[0].at) > (S.liveSigns && !media.paused ? liveGap / 1e3 + 2 : 0.4)) {
      signs = [];
      drawSigns();
    }
    if (S.liveSigns && !isBlack() && media.el && !media.paused && !reading && !panel && !picking && Date.now() - liveT > liveGap) {
      liveT = Date.now();
      readSigns({ live: true });
    }
    if (media.paused && !wasPaused && S.autoSigns && !isBlack() && media.el && !resume && !panel) readSigns({ auto: true });
    wasPaused = media.paused;
    if (Math.abs(media.time - lastPos) > 10) {
      lastPos = media.time;
      call("progress", { id: vid.id, pos: media.time, dur: media.dur }).catch(() => {
      });
    }
  }
  function onAsr(m) {
    if (!media || !vid) return;
    if (m.state === "loading") {
      if (asr !== "on") asr = "load";
      prog = m.progress != null ? { label: `Descargando el modelo de voz (una sola vez): ${m.progress} % de ${m.mb} MB`, pct: m.progress } : { label: "Preparando el modelo de voz\u2026" };
    } else if (m.state === "on") {
      asr = "on";
      sysAsr = !!m.sys;
      stall = [media.time, Date.now()];
      prog = null;
      stopAl();
      toast("Escuchando. Cada frase aparece un momento despu\xE9s de o\xEDrse.");
    } else if (m.state === "off") {
      asr = "";
      prog = null;
      if (bgRun) endBg(false);
      toast("Dej\xE9 de escuchar.");
    } else if (m.state === "error") {
      prog = null;
      toast(m.error);
    } else if (m.state === "slow") toast("Tu equipo no alcanza a transcribir en vivo. Prueba el modelo \xABR\xE1pido\xBB en los ajustes.");
    else if (m.state === "line") {
      const at = (w) => hist.reduce((a, b) => Math.abs(b[0] - w) < Math.abs(a[0] - w) ? b : a, hist[0] || [0, media.time])[1], t = at(m.from), end = Math.max(t + 1, at(m.to));
      addHeard(t, end, m.text);
    }
  }
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (m.op === "meta") {
      reply(TOP ? pageMeta() : null);
      return;
    }
    if (m.op === "asr") return void onAsr(m);
    if (m.op === "full") return void onFull(m);
    if (m.op === "subfile") return void onSubfile(m.url);
    if (m.op === "site") {
      if (TOP) reply({ host: SITE_HOST, off: isOff() });
      return;
    }
    if (isOff() && m.op !== "status") return;
    if (m.op === "status") {
      if (!media && TOP) {
        setTimeout(() => reply({ read: readMode }), 400);
        return true;
      }
      if (vid && media) reply({ read: readMode, label: videoLabel(vid), id: vid.id, kind: vid.kind, src, asr, prog: prog?.label, bg: bgRun, black: isBlack() });
      return;
    }
    if (m.op === "command") {
      if (m.cmd === "signs" && (media ? media.el : TOP && !document.querySelector("iframe[allowfullscreen]"))) readSigns();
      if (m.cmd === "toggle" && TOP) getSettings().then((s) => setSettings({ on: !s.on }));
      if (m.cmd === "region" && TOP) pickRegion();
      if (m.cmd === "bgrun" && media) startBg();
      if (m.cmd === "read") {
        readMode = !readMode;
        document.documentElement.classList.toggle("kotoba-read", readMode);
        if (!readMode) CSS.highlights?.delete("kotoba");
        if (TOP) {
          if (!root) build();
          toast(readMode ? "Modo lectura activado: haz clic en una palabra japonesa para aprenderla. En enlaces usa Alt+clic." : "Modo lectura desactivado. Alt+clic sigue funcionando.");
        }
      }
      if (m.cmd === "file" && media) {
        openPanel("menu");
        toast("Pulsa \xABCargar\xBB en el panel para elegir el archivo.");
      }
    }
  });
  chrome.storage.onChanged.addListener((c) => {
    if (c.off) {
      offHosts = c.off.newValue || [];
      if (isOff()) sleep();
    }
    if (c.settings) {
      S = { ...DEFAULTS, ...c.settings.newValue };
      if (isOff()) return sleep();
      if (root) {
        if (!S.on) hideNative(false);
        curKey = S.on ? curKey : "";
        draw();
      }
    }
  });
  addEventListener("drop", (e) => {
    const f = e.dataTransfer?.files?.[0];
    if (f && media && vid && /\.(srt|vtt|ass|ssa|lrc)$/i.test(f.name)) {
      e.preventDefault();
      e.stopPropagation();
      loadFile(f);
    }
  }, true);
  addEventListener("dragover", (e) => {
    if (media && e.dataTransfer?.types?.includes("Files")) e.preventDefault();
  }, true);
  getSettings().then((s) => {
    S = s;
    const loop = async () => {
      try {
        await tick();
      } catch (e) {
        if (!chrome.runtime?.id) return host?.remove();
        console.warn("Kotoba", e);
      }
      setTimeout(loop, 150);
    };
    loop();
  });
})();
