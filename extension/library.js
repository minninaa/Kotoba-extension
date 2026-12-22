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
var h = (st, ...v) => raw(st.reduce((a, s, i2) => a + out(v[i2 - 1]) + s));

// src/lib/db.js
var STORES = { videos: "id", lines: "id", words: "k", grammar: "id", tr: "k", cues: "id" };
var p;
var open = () => p ||= new Promise((ok, no) => {
  const r = indexedDB.open("kotoba", 1);
  r.onupgradeneeded = () => {
    for (const [s, k] of Object.entries(STORES)) {
      const o = r.result.createObjectStore(s, { keyPath: k });
      if (s === "lines") o.createIndex("vid", "vid");
    }
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
var run = async (store, mode, f) => {
  const tx = (await open()).transaction(store, mode);
  return new Promise((ok, no) => {
    const r = f(tx.objectStore(store));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
};
var get = (s, k) => run(s, "readonly", (o) => o.get(k));
var all = (s) => run(s, "readonly", (o) => o.getAll());
var put = (s, v) => run(s, "readwrite", (o) => o.put(v));
var del = (s, k) => run(s, "readwrite", (o) => o.delete(k));
var linesOf = (vid) => run("lines", "readonly", (o) => o.index("vid").getAll(vid));
async function patch(s, k, f) {
  const v = await get(s, k);
  if (v) {
    Object.assign(v, typeof f === "function" ? f(v) : f);
    await put(s, v);
  }
  return v;
}
async function removeVideo(vid) {
  for (const l of await linesOf(vid)) await del("lines", l.id);
  for (const s of ["words", "grammar"]) for (const w of await all(s)) if (w.vids?.[vid]) {
    w.n -= w.vids[vid];
    delete w.vids[vid];
    if (w.n <= 0 && !w.fav) await del(s, s === "words" ? w.k : w.id);
    else await put(s, w);
  }
  await del("cues", vid);
  await del("videos", vid);
}

// src/lib/meta.js
function videoLabel(v) {
  return v.kind === "anime" ? [v.series || "Anime", v.season != null && `Temporada ${v.season}`, v.episode != null && `Cap\xEDtulo ${v.episode}`, v.title].filter(Boolean).join(", ") : [v.kind === "song" ? v.artist : v.kind === "web" ? v.site : v.channel, v.title].filter(Boolean).join(", ");
}

// src/lib/jp.js
var toHira = (s) => (s || "").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
var hasKanji = (s) => /[一-龯々㐀-䶵〆]/.test(s);
var scriptOf = (s) => hasKanji(s) ? "kanji" : /[ァ-ヶ]/.test(s) ? "katakana" : "hiragana";
var R = {};
"\u3042a \u3044i \u3046u \u3048e \u304Ao \u304Bka \u304Dki \u304Fku \u3051ke \u3053ko \u3055sa \u3057shi \u3059su \u305Bse \u305Dso \u305Fta \u3061chi \u3064tsu \u3066te \u3068to \u306Ana \u306Bni \u306Cnu \u306Dne \u306Eno \u306Fha \u3072hi \u3075fu \u3078he \u307Bho \u307Ema \u307Fmi \u3080mu \u3081me \u3082mo \u3084ya \u3086yu \u3088yo \u3089ra \u308Ari \u308Bru \u308Cre \u308Dro \u308Fwa \u3092o \u3093n \u304Cga \u304Egi \u3050gu \u3052ge \u3054go \u3056za \u3058ji \u305Azu \u305Cze \u305Ezo \u3060da \u3062ji \u3065zu \u3067de \u3069do \u3070ba \u3073bi \u3076bu \u3079be \u307Cbo \u3071pa \u3074pi \u3077pu \u307Ape \u307Dpo \u3094vu \u3041a \u3043i \u3045u \u3047e \u3049o \u3083ya \u3085yu \u3087yo".split(" ").forEach((x2) => {
  R[x2[0]] = x2.slice(1);
});
function romaji(kana) {
  const h2 = toHira(kana);
  let o = "";
  for (let i2 = 0; i2 < h2.length; i2++) {
    const c = h2[i2], n = h2[i2 + 1];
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
      i2++;
    } else if (n && "\u3041\u3043\u3045\u3047\u3049".includes(n) && /[ふてでゔうつしじち]/.test(c)) {
      r = (c === "\u3046" ? "w" : r.replace(/[aiueo]$/, "")) + R[n];
      i2++;
    }
    o += r;
  }
  return o;
}

// src/lib/anki.js
var MODEL = "Kotoba";
var FIELDS = ["Frente", "Lectura", "Significado", "Ejemplo", "Traducci\xF3n", "Fuente", "Nivel", "Audio"];
var CSS = '.card{font-family:"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif;font-size:22px;text-align:center;color:#16202a;background:#fff}.ja{font-size:46px;font-weight:600}.m{font-size:24px;margin:12px 0}.ex{font-size:22px;margin-top:16px}.ex small,.src{font-size:16px;color:#5b6875}.ex b{color:#00875a}';
var BACK = "{{FrontSide}}<hr id=answer><div>{{Lectura}}</div><div class=m>{{Significado}}</div><div class=ex>{{Ejemplo}}<br><small>{{Traducci\xF3n}}</small></div><p class=src>{{Fuente}} {{Nivel}}</p>{{Audio}}";
var esc2 = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
var ttsUrl = (t) => "https://translate.google.com/translate_tts?" + new URLSearchParams({ ie: "UTF-8", tl: "ja", client: "tw-ob", q: t.slice(0, 190) });
function noteFields(x2) {
  if (x2.w) {
    const ex = x2.ex ? esc2(x2.ex.ja).replaceAll(esc2(x2.w), `<b>${esc2(x2.w)}</b>`) : "";
    return { Frente: esc2(x2.w), Lectura: x2.r && x2.r !== x2.w ? `${esc2(x2.r)} \xB7 ${romaji(x2.r)}` : romaji(x2.r || x2.w), Significado: esc2(x2.es || x2.en || ""), Ejemplo: ex, Traducci\u00F3n: esc2(x2.ex?.es || ""), Fuente: esc2(x2.ex?.src || ""), Nivel: x2.lv ? "N" + x2.lv : "", Audio: "", say: x2.w };
  }
  return { Frente: esc2(x2.ja), Lectura: x2.reading ? `${esc2(x2.reading)}<br><small>${romaji(x2.reading)}</small>` : "", Significado: esc2(x2.es || ""), Ejemplo: "", Traducci\u00F3n: "", Fuente: esc2(x2.src || ""), Nivel: x2.lv ? "N" + x2.lv : "", Audio: "", say: x2.ja };
}
function ankiFile(notes, deck) {
  const clean2 = (s) => s.replace(/[\t\n\r]/g, " ");
  const back = (f) => [f.Lectura, `<div style="font-size:1.1em">${f.Significado}</div>`, f.Ejemplo && `${f.Ejemplo}<br><small>${f.Traducci\u00F3n}</small>`, f.Fuente && `<small>${f.Fuente} ${f.Nivel}</small>`].filter(Boolean).join("<br>");
  return ["#separator:tab", "#html:true", `#deck:${deck}`, "#tags column:3", ...notes.map((f) => [f.Frente, back(f), "kotoba"].map(clean2).join("	"))].join("\n");
}
async function ac(action, params = {}) {
  let r;
  try {
    r = await (await fetch("http://127.0.0.1:8765", { method: "POST", body: JSON.stringify({ action, version: 6, params }) })).json();
  } catch {
    throw new Error("No encontr\xE9 Anki. \xC1brelo en tu computador con el complemento AnkiConnect instalado (c\xF3digo 2055492159) y vuelve a intentarlo.");
  }
  if (r.error) throw new Error(r.error);
  return r.result;
}
async function sendToAnki(notes, deck, onStep = () => {
}) {
  const p2 = await ac("requestPermission");
  if (p2?.permission !== "granted") throw new Error("Anki no dio permiso. Acepta el aviso que aparece en Anki y vuelve a intentarlo.");
  if (!(await ac("modelNames")).includes(MODEL)) await ac("createModel", { modelName: MODEL, inOrderFields: FIELDS, css: CSS, isCloze: false, cardTemplates: [{ Name: "Reconocer", Front: "<div class=ja>{{Frente}}</div>", Back: BACK }] });
  await ac("createDeck", { deck });
  let added = 0, dup = 0;
  for (const [i2, { say: say2, ...fields }] of notes.entries()) {
    try {
      await ac("addNote", { note: { deckName: deck, modelName: MODEL, fields, tags: ["kotoba"], options: { allowDuplicate: false, duplicateScope: "deck" }, audio: [{ url: ttsUrl(say2), filename: `kotoba-${encodeURIComponent(say2).replace(/%/g, "").slice(0, 60)}.mp3`, fields: ["Audio"] }] } });
      added++;
    } catch (e) {
      if (/duplicate/i.test(e.message)) dup++;
      else throw e;
    }
    onStep(i2 + 1, notes.length);
  }
  return { added, dup };
}

// src/lib/subs.js
var sec = (s) => {
  const p2 = s.trim().replace(",", ".").split(":").map(Number);
  return p2.reduce((a, b) => a * 60 + b, 0);
};
var clean = (s) => s.replace(/\{[^}]*\}/g, "").replace(/<rt>.*?<\/rt>/g, "").replace(/<[^>]+>/g, "").replace(/\\[Nn]/g, "\n").replace(/\\h/g, " ").replace(/&nbsp;/g, " ").replace(/&lrm;|\u200e|\u202a|\u202c/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
function parseSubs(raw2) {
  const txt = raw2.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), out2 = [];
  if (/^\[Script Info\]/im.test(txt) || /^Dialogue:/m.test(txt)) {
    const ev = txt.split(/\[Events\]/i)[1] || txt;
    const fmt = (/^Format:(.*)$/m.exec(ev)?.[1] || "Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text").split(",").map((x2) => x2.trim().toLowerCase());
    const [a, b, c] = ["start", "end", "text"].map((k) => fmt.indexOf(k));
    for (const m of ev.matchAll(/^Dialogue:(.*)$/gm)) {
      const f = m[1].split(","), body = f.slice(c).join(",");
      if (/\\p[1-9]/.test(body)) continue;
      const text = clean(body);
      if (text) out2.push({ t: sec(f[a]), end: sec(f[b]), text });
    }
  } else if (/^\[\d+:\d+(?:[.:]\d+)?\]/m.test(txt)) {
    const off = +(/^\[offset:\s*([+-]?\d+)/im.exec(txt)?.[1] || 0) / 1e3;
    for (const line of txt.split("\n")) {
      const ts = [...line.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
      if (!ts.length) continue;
      const text = clean(line.replace(/\[[^\]]*\]/g, ""));
      for (const m of ts) out2.push({ t: Math.max(0, m[1] * 60 + +m[2].replace(":", ".") - off), end: Infinity, text });
    }
    out2.sort((a, b) => a.t - b.t);
    return out2.map((c, i2) => ({ ...c, end: Math.min(out2[i2 + 1]?.t ?? c.t + 8, c.t + 15) })).filter((c) => c.text);
  } else {
    for (const blk of txt.split(/\n{2,}/)) {
      const m = /((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/.exec(blk);
      if (m) {
        const text = clean(m[3]);
        if (text) out2.push({ t: sec(m[1]), end: sec(m[2]), text });
      }
    }
  }
  out2.sort((x2, y) => x2.t - y.t);
  return out2.filter((c, i2) => !(i2 && out2[i2 - 1].t === c.t && out2[i2 - 1].text === c.text));
}
function toSrt(lines, withEs) {
  const ts = (s) => {
    const ms = Math.max(0, Math.round(s * 1e3)), p2 = (n, w = 2) => String(n).padStart(w, "0");
    return `${p2(Math.floor(ms / 36e5))}:${p2(Math.floor(ms / 6e4) % 60)}:${p2(Math.floor(ms / 1e3) % 60)},${p2(ms % 1e3, 3)}`;
  };
  return lines.map((l, i2) => `${i2 + 1}
${ts(l.t)} --> ${ts(Math.max(l.end, l.t + 1))}
${l.ja}${withEs && l.es ? "\n" + l.es : ""}
`).join("\n");
}

// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p2, m) {
  var o = p2 / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p2 & 7) & m;
};
var bits16 = function(d, p2) {
  var o = p2 / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p2 & 7);
};
var shft = function(p2) {
  return (p2 + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
  var noBuf = !buf, fst = st.i;
  var resize = noBuf || fst != 2;
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  if (!sl || final && !lm)
    return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final && (resize || bt < buf.length));
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i2 = 0; ; ) {
    var c = d[i2++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i2 + eb > d.length)
      return { s: r, r: slc(d, i2 - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i2 = 0; i2 < dat.length; i2 += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var dzs = function(d, u, c) {
  return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
};
var rzd = function(e) {
  return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
};
var zh = function(d, b, c) {
  var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
  var _a2 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
};
var z64hs = function(d, b, l, sc, su, off) {
  var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
  var nf = nsc + nsu + noff;
  if (nf) {
    for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
      if (b2(d, b) == 1) {
        return [
          nsc ? b8(d, b + 4 + 8 * nsu) : sc,
          nsu ? b8(d, b + 4) : su,
          noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
          1
        ];
      }
    }
  }
  return [sc, su, off, 0];
};
function unzipSync(data, opts) {
  var files = /* @__PURE__ */ Object.create(null);
  var l = data.length;
  var e = l - 22;
  for (; b4(data, e) != 101010256; --e) {
    if (e < 0 || l - e > 65558)
      err(13);
  }
  ;
  var c = b2(data, e + 8);
  var o = b4(data, e + 16);
  if (b4(data, e - 20) == 117853008) {
    var ze = b8(data, e - 12);
    if (b4(data, ze) == 101075792) {
      c = b4(data, ze + 32);
      o = b8(data, ze + 48);
    }
  }
  if (!c)
    return files;
  var fltr = opts && opts.filter;
  var fnd = opts && opts.filenameDecoder;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a2 = zh(data, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data, off);
    o = no;
    if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
      err(13);
    if (!fltr || fltr({
      name: fn,
      compression: c_1,
      mtime: mtm,
      attrs: ea,
      size: sc,
      originalSize: su
    })) {
      if (!c_1)
        files[fn] = slc(data, b, b + sc);
      else if (c_1 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_1);
    }
  }
  return files;
}

// src/lib/update.js
var REPO = "minninaa/Kotoba-extension";
var RAW = `https://raw.githubusercontent.com/${REPO}/main/extension/manifest.json`;
var ZIP = `https://github.com/${REPO}/archive/refs/heads/main.zip`;
var cmp = (a, b) => {
  const x2 = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i2 = 0; i2 < 3; i2++) if ((x2[i2] || 0) !== (y[i2] || 0)) return (x2[i2] || 0) < (y[i2] || 0) ? -1 : 1;
  return 0;
};
async function latest() {
  const r = await fetch(RAW + "?t=" + Date.now(), { cache: "no-store" });
  if (!r.ok) throw new Error(`GitHub respondi\xF3 con error ${r.status}.`);
  return (await r.json()).version;
}
var idb = () => new Promise((ok, no) => {
  const r = indexedDB.open("kotoba-upd", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
var kv = async (k, v) => {
  const d = await idb();
  return new Promise((ok, no) => {
    const t = d.transaction("kv", v === void 0 ? "readonly" : "readwrite"), s = t.objectStore("kv"), q2 = v === void 0 ? s.get(k) : s.put(v, k);
    t.oncomplete = () => ok(q2.result);
    t.onerror = () => no(t.error);
  });
};
var savedFolder = () => kv("dir");
async function kotobaFolder(dir) {
  const read = async (d) => {
    try {
      return JSON.parse(await (await (await d.getFileHandle("manifest.json")).getFile()).text());
    } catch {
      return null;
    }
  };
  let m = await read(dir);
  if (!m) {
    try {
      const sub = await dir.getDirectoryHandle("extension");
      if (m = await read(sub)) dir = sub;
    } catch {
    }
  }
  if (m?.short_name !== "Kotoba") throw new Error("Esa carpeta no es la de Kotoba. Elige la carpeta que cargaste en la p\xE1gina de extensiones (la que tiene manifest.json).");
  return dir;
}
async function pickFolder() {
  const dir = await kotobaFolder(await showDirectoryPicker({ id: "kotoba", mode: "readwrite" }));
  await kv("dir", dir);
  return dir;
}
async function canWrite(dir, ask) {
  const o = { mode: "readwrite" };
  return await dir.queryPermission(o) === "granted" || ask && await dir.requestPermission(o) === "granted";
}
async function apply(dir, step = () => {
}) {
  step("Descargando la versi\xF3n nueva desde GitHub\u2026");
  const r = await fetch(ZIP, { cache: "no-store" });
  if (!r.ok) throw new Error(`No se pudo descargar la actualizaci\xF3n (error ${r.status}).`);
  const all2 = unzipSync(new Uint8Array(await r.arrayBuffer()), { filter: (f) => /^[^/]+\/extension\/.+[^/]$/.test(f.name) });
  const files = Object.entries(all2).map(([n, d]) => [n.replace(/^[^/]+\/extension\//, ""), d]);
  const man = files.find(([n]) => n === "manifest.json");
  if (!man || JSON.parse(new TextDecoder().decode(man[1])).short_name !== "Kotoba" || files.length < 20) throw new Error("El paquete descargado no parece v\xE1lido; no se cambi\xF3 nada.");
  dir = await kotobaFolder(dir);
  let k = 0;
  for (const [path, data] of files) {
    const parts = path.split("/"), name = parts.pop();
    let d = dir;
    for (const p2 of parts) d = await d.getDirectoryHandle(p2, { create: true });
    const w = await (await d.getFileHandle(name, { create: true })).createWritable();
    await w.write(data);
    await w.close();
    if (++k % 10 === 0) step(`Instalando: ${k} de ${files.length} archivos\u2026`);
  }
  step("Listo. Reiniciando Kotoba\u2026");
}

// src/lib/grammar.js
var RAW2 = `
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
var GRAMMAR = RAW2.trim().split("\n").map((line) => {
  const f = line.split("|");
  const [id, level, form, meaning2, note] = f;
  const es = f.pop(), ja = f.pop();
  const pat = f.slice(5).join("|");
  return { id, level: +level, form, meaning: meaning2, note, ja, es, alts: splitAlts(pat) };
});
function splitAlts(p2) {
  return p2.split(/;(?![^/]*\/(?:;|$))/).map((a) => a.startsWith("/") ? new RegExp(a.slice(1, -1)) : a.trim().split(" ").map((el) => el.split("|").map((x2) => x2.split("&"))));
}

// src/lib/conj.js
var ROW = { \u3046: "\u308F\u3044\u3046\u3048\u304A", \u304F: "\u304B\u304D\u304F\u3051\u3053", \u3050: "\u304C\u304E\u3050\u3052\u3054", \u3059: "\u3055\u3057\u3059\u305B\u305D", \u3064: "\u305F\u3061\u3064\u3066\u3068", \u306C: "\u306A\u306B\u306C\u306D\u306E", \u3076: "\u3070\u3073\u3076\u3079\u307C", \u3080: "\u307E\u307F\u3080\u3081\u3082", \u308B: "\u3089\u308A\u308B\u308C\u308D" };
var TE = { \u3046: "\u3063\u3066", \u3064: "\u3063\u3066", \u308B: "\u3063\u3066", \u304F: "\u3044\u3066", \u3050: "\u3044\u3067", \u3059: "\u3057\u3066", \u306C: "\u3093\u3067", \u3076: "\u3093\u3067", \u3080: "\u3093\u3067" };
function conjugate(w, cls) {
  if (/^adj-i/.test(cls)) {
    const s = cls === "adj-ix" || w === "\u3044\u3044" ? w.replace(/(いい|良い|よい)$/, (x2) => x2 === "\u826F\u3044" ? "\u826F" : "\u3088") : w.slice(0, -1);
    return [["Presente o futuro", w], ["Pasado", s + "\u304B\u3063\u305F"], ["Negativo", s + "\u304F\u306A\u3044"], ["Pasado negativo", s + "\u304F\u306A\u304B\u3063\u305F"], ["Presente cort\xE9s", w + "\u3067\u3059"], ["Pasado cort\xE9s", s + "\u304B\u3063\u305F\u3067\u3059"], ["Conexi\xF3n (y\u2026)", s + "\u304F\u3066"], ["Condicional (si\u2026)", s + "\u3051\u308C\u3070"], ["Adverbio (-mente)", s + "\u304F"]];
  }
  let a, i2, e, o, te, pot, pas, cau, imp, vol, r = w.slice(0, -1);
  if (cls === "v1" || cls === "v1-s") {
    a = i2 = r;
    e = r + "\u308C";
    te = r + "\u3066";
    pot = pas = r + "\u3089\u308C\u308B";
    cau = r + "\u3055\u305B\u308B";
    imp = cls === "v1-s" ? r : r + "\u308D";
    vol = r + "\u3088\u3046";
  } else if (cls === "vk") {
    const k = w.endsWith("\u6765\u308B"), p2 = w.slice(0, -2);
    r = k ? p2 + "\u6765" : null;
    const f = (x2) => k ? p2 + "\u6765" : p2 + x2;
    a = f("\u3053");
    i2 = f("\u304D");
    e = f("\u304F") + "\u308C";
    te = f("\u304D") + "\u3066";
    pot = pas = f("\u3053") + "\u3089\u308C\u308B";
    cau = f("\u3053") + "\u3055\u305B\u308B";
    imp = f("\u3053") + "\u3044";
    vol = f("\u3053") + "\u3088\u3046";
  } else if (/^vs/.test(cls)) {
    const p2 = w.endsWith("\u3059\u308B") ? w.slice(0, -2) : w;
    w = p2 + "\u3059\u308B";
    a = i2 = p2 + "\u3057";
    e = p2 + "\u3059\u308C";
    te = p2 + "\u3057\u3066";
    pot = p2 + "\u3067\u304D\u308B";
    pas = p2 + "\u3055\u308C\u308B";
    cau = p2 + "\u3055\u305B\u308B";
    imp = p2 + "\u3057\u308D";
    vol = p2 + "\u3057\u3088\u3046";
  } else if (/^v5/.test(cls)) {
    const u = w.at(-1), R2 = ROW[u];
    if (!R2) return null;
    a = r + R2[0];
    i2 = r + (cls === "v5aru" ? "\u3044" : R2[1]);
    e = r + R2[3];
    te = r + (cls === "v5k-s" ? "\u3063\u3066" : cls === "v5u-s" ? "\u3046\u3066" : TE[u]);
    pot = e + "\u308B";
    pas = a + "\u308C\u308B";
    cau = a + "\u305B\u308B";
    imp = cls === "v5aru" ? i2 : e;
    vol = r + R2[4] + "\u3046";
  } else return null;
  const neg = cls === "v5r-i" ? r.slice(0, -1) + "\u306A\u3044" : a + "\u306A\u3044", ta = te.replace(/て$/, "\u305F").replace(/で$/, "\u3060");
  return [
    ["Presente o futuro", w],
    ["Pasado", ta],
    ["Negativo", neg],
    ["Pasado negativo", neg.slice(0, -1) + "\u304B\u3063\u305F"],
    ["Presente o futuro cort\xE9s", i2 + "\u307E\u3059"],
    ["Pasado cort\xE9s", i2 + "\u307E\u3057\u305F"],
    ["Negativo cort\xE9s", i2 + "\u307E\u305B\u3093"],
    ["Pasado negativo cort\xE9s", i2 + "\u307E\u305B\u3093\u3067\u3057\u305F"],
    ["Conexi\xF3n -te (y\u2026)", te],
    ["En curso (estar \u2026-ando)", te + "\u3044\u308B"],
    ["Deseo (querer\u2026)", i2 + "\u305F\u3044"],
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
function tenses(words2) {
  const fut = words2.find((w) => FUT.test(w.s) || FUT.test(w.base)), hab = words2.find((w) => HAB.test(w.s));
  const out2 = [];
  words2.forEach((w, k) => {
    if (w.punct || !(/^(verbo|adjetivo -i|cópula)/.test(w.pos) || w.parts?.length)) return;
    const c = w.conj.join("|"), neg = /negativo/.test(c), p2 = w.parts || [], last = p2.filter((x2) => x2.note !== "cort\xE9s").at(-1);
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
  \u306F: (p2) => `Marca ${p2} como tema: de eso habla la frase.`,
  \u304C: (p2) => `Marca ${p2} como sujeto: quien hace la acci\xF3n o tiene la cualidad.`,
  \u3092: (p2) => `Marca ${p2} como objeto: recibe la acci\xF3n del verbo.`,
  \u306B: (p2) => `Une ${p2} al verbo como destino, momento, lugar o receptor.`,
  \u3078: (p2) => `Indica direcci\xF3n: hacia ${p2}.`,
  \u3067: (p2) => `Indica que ${p2} es el lugar donde ocurre la acci\xF3n, o el medio con que se hace.`,
  \u3068: (p2) => `Une ${p2} con lo que sigue: \xABy\xBB, \xABcon\xBB o, tras una cita, \xABque\xBB.`,
  \u3082: (p2) => `A\xF1ade ${p2} a lo ya dicho: \xABtambi\xE9n\xBB o, en negativo, \xABtampoco\xBB.`,
  \u306E: (p2) => `Conecta ${p2} con lo que sigue: posesi\xF3n o descripci\xF3n (\xABde\xBB).`,
  \u304B\u3089: (p2) => `Punto de partida: desde ${p2}.`,
  \u307E\u3067: (p2) => `Punto final: hasta ${p2}.`,
  \u3088\u308A: (p2) => `Comparaci\xF3n: m\xE1s que ${p2}.`,
  \u3084: (p2) => `Lista abierta: ${p2}, entre otros.`,
  \u304B: () => "Convierte la frase en pregunta, o expresa \xABo\xBB.",
  \u3060\u3051: (p2) => `Limita: solo ${p2}.`,
  \u3057\u304B: (p2) => `Limita con verbo negativo: nada m\xE1s que ${p2}.`,
  \u3063\u3066: (p2) => `Cita o retoma ${p2}: \xABque\u2026\xBB, \xABeso de\u2026\xBB.`,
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
function role(words2, k) {
  const w = words2[k];
  let i2 = k - 1;
  while (i2 >= 0 && words2[i2].punct) i2--;
  const prev = i2 >= 0 ? q(words2[i2].s) : "lo anterior";
  if (w.pos === "conjunci\xF3n") return { type: "conector", text: LINK[w.s] || "Conector: enlaza esta frase con la anterior." };
  if (w.particle) {
    if (w.d1 === "\u63A5\u7D9A\u52A9\u8A5E" && LINK[w.s]) return { type: "conector", text: LINK[w.s] };
    if (LINK[w.s] && !CASE[w.s]) return { type: "conector", text: LINK[w.s] };
    return { type: "part\xEDcula", text: CASE[w.s]?.(prev) || "" };
  }
  if (/^cópula/.test(w.pos)) return { type: "c\xF3pula", text: `Afirma algo sobre el tema: equivale a \xABser\xBB despu\xE9s de ${prev}.` };
  const link = w.parts?.at(-1), L2 = link && /conexión|condicional|mientras/.test(link.note) && LINK[link.s];
  return { type: w.pos, text: L2 || "" };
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
var setSettings = async (p2) => {
  const s = { ...await getSettings(), ...p2 };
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
  const W2 = a.words, ts = new Map(tenses(W2).map((t) => [t.k, t]));
  return h`<div class="bd">
    <p class="bd-ja" lang="ja">${W2.map((w) => w.punct ? w.s : h`<button class="pt" data-word="${w.k}">${ruby(w.furi)}</button>`)}</p>
    <p class="bd-ro">${W2.filter((w) => !w.punct).map((w) => w.romaji).join(" ")}</p>
    ${a.es ? h`<p class="bd-es">${a.es}</p>` : ""}${a.trError ? h`<p class="warn">No se pudo traducir la frase. ${a.trError}</p>` : ""}
    <h3>Cómo funciona, parte por parte</h3>
    <ul>${W2.map((w, k) => {
    if (w.punct) return "";
    const r = role(W2, k), t = ts.get(k);
    return h`<li class="part"><button class="w" lang="ja" data-word="${w.k}" title="Ver ficha">${ruby(w.furi)}</button>
      <div><p><strong>${w.particle || r.type === "c\xF3pula" ? "" : meaning(w).split("; ").slice(0, 3).join("; ")}</strong>${r.text ? h`${w.particle || r.type === "c\xF3pula" ? "" : " "}${r.text}` : w.particle ? meaning(w) : ""}</p>
      <small>${[r.type, w.romaji].join(" \xB7 ")}</small>
      ${w.parts.length ? h`<div class="steps" lang="ja"><span><b>${w.base}</b><small>forma básica</small></span>${w.parts.map((p2) => h`<i>+</i><span><b>${p2.s}</b><small>${p2.note}</small></span>`)}</div>` : w.base !== w.s && !w.particle ? h`<small class="conj">Viene de <span lang="ja">${w.base}</span>${w.conj.length ? `, en ${w.conj.join(" + ")}` : ""}</small>` : ""}
      ${t ? h`<p class="tense"><b>${t.label}.</b> ${t.why}</p>` : ""}</div>
      <div class="side"><button class="ico" data-say="${w.s}" aria-label="Escuchar ${w.s}">🔊</button>${lvBadge(w.lv)}${starBtn("words", w.k, w.fav)}</div></li>`;
  })}</ul>
    ${a.grammar.length ? h`<h3>Gramática que aparece aquí</h3><ul>${a.grammar.filter((x2) => G.has(x2.id)).map((x2) => {
    const g = G.get(x2.id);
    return h`<li><span class="w" lang="ja">${g.form}</span><div><p>${g.meaning}</p><small>${g.note}</small><small class="conj"><span lang="ja">${g.ja}</span> ${g.es}</small></div><div class="side"><button class="ico" data-say="${g.ja}" aria-label="Escuchar el ejemplo">🔊</button>${lvBadge(g.level)}${starBtn("grammar", g.id, x2.fav)}</div></li>`;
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
    const k = e.kanji.find((x2) => x2.c === c), rd = k ? (k.kun || k.on).split("\u3001")[0].replace(/\..*|-/g, "") : c;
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
  const v = speechSynthesis.getVoices().find((x2) => x2.lang.startsWith("ja"));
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
var control = (s, [k, label, kind, help2]) => h`<label class="${kind === "text" || kind && typeof kind[0][0] === "string" ? "wide" : ""}"><span>${label}</span>${kind === "text" ? h`<input type="text" data-k="${k}" value="${s[k]}" autocomplete="off" spellcheck="false">` : !kind ? h`<input type="checkbox" data-k="${k}" ${raw(s[k] ? "checked" : "")}>` : typeof kind[0] === "number" ? h`<output>${s[k]}${kind[3]}</output><input type="range" data-k="${k}" min="${kind[0]}" max="${kind[1]}" step="${kind[2]}" value="${s[k]}">` : h`<select data-k="${k}">${kind.map(([v, t]) => h`<option value="${v}" ${raw(s[k] === v ? "selected" : "")}>${t}</option>`)}</select>`}${help2 ? h`<small>${help2}</small>` : ""}</label>`;
async function settingsPanel(root, only) {
  const s = await getSettings();
  root.innerHTML = h`${GROUPS.filter(([g]) => !only || g === only).map(([g, items]) => h`<section class="set">${only ? "" : h`<h5 class="grp">${g}</h5>`}${items.map((c) => control(s, c))}</section>`)}`;
  root.oninput = (e) => {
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

// src/library.js
var $ = (s) => document.querySelector(s);
var main = $("main");
var dlg = $("dialog");
var V = [];
var L = [];
var W = [];
var GR = [];
var view = "historial";
var sel = /* @__PURE__ */ new Map();
var shown = 60;
var ctx = {};
var F = JSON.parse(localStorage.f || "{}");
var keep = (o) => {
  Object.assign(F, o);
  localStorage.f = JSON.stringify(F);
};
var TABS = [["historial", "Historial"], ["frases", "Frases"], ["palabras", "Palabras"], ["diccionario", "Diccionario"], ["favoritos", "Favoritos"], ["letras", "Letras"], ["ayuda", "Ayuda y ajustes"]];
var KINDS = { anime: "Anime", video: "Videos", song: "Canciones", web: "P\xE1ginas web" };
var coll = new Intl.Collator("ja");
var day = (t) => new Date(t).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
var vOf = (id) => V.find((v) => v.id === id);
async function refresh() {
  [V, L, W, GR] = await Promise.all(["videos", "lines", "words", "grammar"].map(all));
  V.sort((a, b) => b.seen - a.seen);
  L.sort((a, b) => b.at - a.at);
}
var sorts = { recent: "M\xE1s recientes", common: "M\xE1s comunes", rare: "Menos comunes", times: "M\xE1s repetidas", az: "De la A a la Z", kana: "Orden kana (\u3042\u2013\u3093)", easy: "De N5 a N1", hard: "De N1 a N5" };
var opt = (o, v) => Object.entries(o).map(([k, t]) => h`<option value="${k}" ${raw(k === String(v ?? "") ? "selected" : "")}>${t}</option>`);
function filterBar({ video = true, phrases: phrases2 = false } = {}) {
  const so = phrases2 ? { recent: sorts.recent, time: "Orden del video", easy: sorts.easy, hard: sorts.hard, az: sorts.az } : sorts;
  return h`<div class="bar"><input type="search" data-f="q" value="${F.q || ""}" placeholder="Buscar en japonés, romaji o español" aria-label="Buscar">
    ${video ? h`<select data-f="vid" aria-label="Video, capítulo o canción">${opt({ "": "Todo el contenido", ...Object.fromEntries(V.map((v) => [v.id, videoLabel(v)])) }, F.vid)}</select>` : ""}
    <select data-f="freq" aria-label="Frecuencia">${opt({ "": "Toda frecuencia", com: "M\xE1s comunes", mid: "Intermedias", rar: "Menos comunes" }, F.freq)}</select>
    <select data-f="${phrases2 ? "psort" : "sort"}" aria-label="Orden">${opt(so, phrases2 ? F.psort : F.sort)}</select>${phrases2 ? h`<select data-f="src" aria-label="Origen">${opt({ "": "Todo origen", sub: "Subt\xEDtulos", lyric: "Letras", audio: "Audio escuchado", sign: "Carteles y chats", select: "Texto seleccionado", web: "P\xE1ginas web" }, F.src)}</select>` : ""}</div>
    <div class="bar"><div class="chips" role="group" aria-label="Escritura">${[["hiragana", "Hiragana"], ["katakana", "Katakana"], ["kanji", "Kanji"]].map(([k, t]) => h`<button class="chip" data-chip="sc" data-v="${k}" aria-pressed="${F.sc === k}">${t}</button>`)}</div>
    <div class="chips" role="group" aria-label="Nivel JLPT">${[5, 4, 3, 2, 1].map((n) => h`<button class="chip" data-chip="lv" data-v="${n}" aria-pressed="${F.lv === String(n)}" aria-label="N${n}">${lvBadge(n)}</button>`)}<button class="chip" data-chip="lv" data-v="0" aria-pressed="${F.lv === "0"}">Sin nivel</button></div></div>`;
}
var freqOf = (r) => !r || r > 6e3 ? "rar" : r <= 1500 ? "com" : "mid";
var wordOk = (w) => (!F.sc || (w.sc || scriptOf(w.w)) === F.sc) && (!F.lv || String(w.lv || 0) === F.lv) && (!F.freq || freqOf(w.rank) === F.freq);
var has = (...a) => {
  const q2 = (F.q || "").toLowerCase().trim();
  return !q2 || a.some((x2) => x2 && (x2.toLowerCase().includes(q2) || toHira(x2).includes(toHira(q2))));
};
var SORT = { recent: (a, b) => b.last - a.last, common: (a, b) => (a.rank || 1e6) - (b.rank || 1e6), rare: (a, b) => (b.rank || 1e6) - (a.rank || 1e6), times: (a, b) => b.n - a.n, az: (a, b) => romaji(a.r).localeCompare(romaji(b.r)), kana: (a, b) => coll.compare(toHira(a.r), toHira(b.r)), easy: (a, b) => (b.lv || 0) - (a.lv || 0) || (a.rank || 1e6) - (b.rank || 1e6), hard: (a, b) => (a.lv || 9) - (b.lv || 9) || (a.rank || 1e6) - (b.rank || 1e6) };
function words(list2) {
  const o = list2.filter((w) => (!F.vid || w.vids?.[F.vid]) && wordOk(w) && has(w.w, w.r, romaji(w.r || ""), w.es, w.en));
  return o.sort(SORT[F.sort] || SORT.recent);
}
function phrases(list2) {
  const wm = new Map(W.map((w) => [w.k, w])), any = F.sc || F.freq;
  const o = list2.filter((l) => (!F.vid || l.vid === F.vid) && (!F.src || l.kind === F.src) && (!F.lv || l.words.some((k) => String(wm.get(k)?.lv || 0) === F.lv)) && (!any || l.words.some((k) => {
    const w = wm.get(k);
    return w && wordOk(w);
  })) && has(l.ja, l.es, ...F.q ? l.words.flatMap((k) => {
    const w = wm.get(k);
    return w ? [w.r, romaji(w.r || "")] : [];
  }) : []));
  const s = F.psort;
  const rd = (l) => romaji(wm.get(l.words[0])?.r || l.ja);
  return s === "time" ? o.sort((a, b) => a.vid.localeCompare(b.vid) || a.t - b.t) : s === "easy" ? o.sort((a, b) => hardest(b, wm) - hardest(a, wm)) : s === "hard" ? o.sort((a, b) => hardest(a, wm) - hardest(b, wm)) : s === "az" ? o.sort((a, b) => rd(a).localeCompare(rd(b))) : o;
}
var hardest = (l, wm) => Math.min(6, ...l.words.map((k) => wm.get(k)?.lv || 6));
var thumb = (v) => h`<div class="th"><b lang="ja">${{ anime: "\u30A2\u30CB\u30E1", song: "\u6B4C", video: "\u52D5\u753B", web: "\u30A6\u30A7\u30D6" }[v.kind] || "\u52D5\u753B"}</b>${v.thumb ? h`<img src="${v.thumb}" alt="" loading="lazy">` : ""}${v.dur ? h`<span>${clock(v.dur)}</span><i style="width:${Math.min(100, v.pos / v.dur * 100)}%"></i>` : ""}</div>`;
var href = (v) => "#ver/" + encodeURIComponent(v.id);
var count = (n, a, b) => `${n} ${n === 1 ? a : b}`;
var vCard = (v) => h`<div class="card ${v.kind}"><a href="${href(v)}">${thumb(v)}<h3>${videoLabel(v)}</h3><p>${count(v.lines, "frase", "frases")} · ${day(v.seen)}</p></a></div>`;
var vRow = (v) => h`<li>${thumb(v)}<div class="g"><h3><a href="${href(v)}">${videoLabel(v)}</a></h3><p>${v.site} · ${day(v.seen)}</p></div><span class="meta">${count(v.lines, "frase", "frases")}</span></li>`;
var vList = (vs) => F.view === "fila" ? h`<ul class="rows">${vs.map(vRow)}</ul>` : h`<div class="grid">${vs.map(vCard)}</div>`;
var check = (type, k, label) => h`<input type="checkbox" data-sel="${type}" data-id="${k}" aria-label="Seleccionar ${label}" ${raw(sel.has(type + k) ? "checked" : "")}>`;
var starB = starBtn;
var wRow = (w) => h`<li>${check("w", w.k, w.w)}<button class="open" data-w="${w.k}"><span class="j" lang="ja">${w.w}<small>${w.r !== w.w ? w.r + " \xB7 " : ""}${romaji(w.r || "")}</small></span><span>${meaning(w).split("; ").slice(0, 3).join("; ")}</span></button><span class="meta">${freqBand(w.rank)}<br>${w.n ? `vista ${count(w.n, "vez", "veces")}` : ""}</span>${lvBadge(w.lv)}${starB("words", w.k, w.fav)}</li>`;
var lRow = (l, where) => h`<li>${check("l", l.id, l.ja)}${l.kind === "web" ? h`<button class="time" data-go="${l.id}" title="Abrir la página">Ir</button>` : h`<button class="time" data-go="${l.id}" title="Volver a este momento">${clock(l.t)}</button>`}<button class="open" data-l="${l.id}"><span class="j" lang="ja">${l.ja}</span><span>${l.es || "Sin traducci\xF3n guardada"}</span>${l.tag ? h`<span class="tag">${l.tag}</span>` : ""}${where && vOf(l.vid) ? h`<small class="sub" style="margin:0">${videoLabel(vOf(l.vid))}</small>` : ""}</button>${lvBadge(l.lv < 6 ? l.lv : 0)}${starB("lines", l.id, l.fav)}</li>`;
var list = (items, row, none) => items.length ? h`<p class="sub">${count(items.length, "resultado", "resultados")} <button class="btn" data-selall>Seleccionar visibles</button> <button class="btn" data-ankiall="${ctx.listed.push(items) - 1}">Crear cartas de Anki</button></p><ul class="rows">${items.slice(0, shown).map(row)}</ul>${items.length > shown ? h`<button class="btn more" data-more>Mostrar más</button>` : ""}` : h`<div class="empty"><p>${none}</p></div>`;
var NONE = "Nada coincide con estos filtros. Quita alguno o mira un video con subt\xEDtulos en japon\xE9s.";
var gRow = (g, s) => h`<li class="${s ? "" : "dim"}"><button class="open" data-g="${g.id}"><span class="j" lang="ja">${g.form}</span><span>${g.meaning}</span></button><span class="meta">${s?.n ? `vista ${count(s.n, "vez", "veces")}` : "a\xFAn no vista"}</span>${lvBadge(g.level)}${starB("grammar", g.id, s?.fav)}</li>`;
var views = {
  letras(q2) {
    const S = ctx.lyr || {};
    if (q2 && S.q !== q2) setTimeout(() => lyrSearch(q2));
    const row = (x2, i2) => {
      const id = "lrclib:" + x2.id, have = vOf(id);
      return h`<li><div class="g"><h3 lang="ja">${x2.title}</h3><p><span lang="ja">${x2.artist}</span>${x2.album ? h` · <span lang="ja">${x2.album}</span>` : ""} · ${clock(x2.dur || 0)} · ${x2.synced ? "con tiempos" : "sin tiempos"}</p></div>
        <span class="bar" style="margin:0">${have ? h`<a class="btn main" style="text-decoration:none" href="${href(have)}">Abrir</a>` : h`<button class="btn main" data-lys="${i2}">Estudiar</button>`}<a class="btn" style="text-decoration:none" target="_blank" rel="noreferrer" href="${ytSearch(x2)}">Escuchar en YouTube</a></span></li>`;
    };
    return h`<h1>Letras de canciones</h1><p class="sub">Busca una canción en japonés por título o artista (en japonés o en romaji). «Estudiar» guarda la letra en tu biblioteca con sus frases, palabras y gramática.</p>
      <form class="bar" id="lyf"><input type="search" id="lyq" value="${S.q || q2 || ""}" placeholder="Ej.: YOASOBI 夜に駆ける, Lemon 米津玄師" aria-label="Canción o artista" required><button class="btn main">Buscar</button></form>
      <p role="status" class="sub">${S.busy ? "Buscando\u2026" : S.err || (S.items ? `${count(S.items.length, "letra en japon\xE9s", "letras en japon\xE9s")}${S.other ? ` \xB7 ocult\xE9 ${count(S.other, "resultado", "resultados")} en otros idiomas` : ""}` : "")}</p>
      ${S.items?.length ? h`<ul class="rows">${S.items.map(row)}</ul>` : S.items ? h`<div class="empty"><p>No encontré letras en japonés. Prueba con el nombre en japonés, solo el título, o el artista.</p></div>` : ""}`;
  },
  historial() {
    if (!V.length) return h`<h1>Historial</h1>${raw(welcome)}`;
    const k = F.hk || "", vs = V.filter((v) => (!k || v.kind === k) && has(videoLabel(v)));
    const groups = [];
    for (const kind of Object.keys(KINDS)) {
      const of = vs.filter((v) => v.kind === kind);
      if (!of.length) continue;
      const by = Map.groupBy(of, (v) => kind === "anime" ? `${v.series || "Anime"}${v.season != null ? `, Temporada ${v.season}` : ""}` : (kind === "song" ? v.artist : v.channel) || v.site);
      groups.push(h`<h2>${KINDS[kind]} <small>${of.length}</small></h2>${F.group === "no" ? vList(of) : [...by].map(([n, a]) => h`<h3>${n}</h3>${vList(kind === "anime" ? a.sort((x2, y) => x2.episode - y.episode) : a)}`)}`);
    }
    return h`<h1>Historial</h1><p class="sub">Lo que has visto y escuchado. Entra para repasar sus frases y palabras.</p>
      <div class="bar"><input type="search" data-f="q" value="${F.q || ""}" placeholder="Buscar anime, canal, artista o título" aria-label="Buscar"><div class="chips">${Object.entries({ "": "Todo", ...KINDS }).map(([v, t]) => h`<button class="chip" data-chip="hk" data-v="${v}" aria-pressed="${k === v}">${t}</button>`)}</div><span class="sp"></span>
      <select data-f="group" aria-label="Agrupar">${opt({ "": "Por serie, canal o artista", no: "Sin agrupar" }, F.group)}</select><div class="chips" role="group" aria-label="Forma de ver">${[["", "\u25A6 Cuadr\xEDcula"], ["fila", "\u2630 Fila"]].map(([v, t]) => h`<button class="chip" data-chip="view" data-v="${v}" aria-pressed="${(F.view || "") === v}">${t}</button>`)}</div></div>${groups.length ? groups : h`<div class="empty"><p>Nada coincide con la búsqueda.</p></div>`}`;
  },
  frases: () => h`<h1>Frases</h1><p class="sub">Todo lo que has leído u oído en japonés.</p>${filterBar({ phrases: true })}${list(phrases([...L]), (l) => lRow(l, true), NONE)}`,
  palabras: () => h`<h1>Palabras</h1><p class="sub">Las palabras que aparecieron en tus videos y canciones.</p>${filterBar()}${list(words(W.filter((w) => w.n)), wRow, NONE)}`,
  diccionario() {
    const t = F.dic || "gram", seen = new Map(GR.map((g) => [g.id, g]));
    const tabs = h`<div class="tabs" role="tablist">${[["gram", "Gram\xE1tica"], ["voc", "Vocabulario"], ["kan", "Kanji"], ["all", "Buscar en todo el diccionario"]].map(([k, n]) => h`<button role="tab" data-chip="dic" data-v="${k}" aria-selected="${t === k}">${n}</button>`)}</div>`;
    let body = "";
    if (t === "gram") {
      const gs = [...G.values()].filter((g) => (!F.lv || F.lv === String(g.level)) && (F.gall || seen.has(g.id)) && has(g.form, g.meaning, g.note));
      body = h`<div class="bar"><input type="search" data-f="q" value="${F.q || ""}" placeholder="Buscar gramática" aria-label="Buscar"><div class="chips">${[5, 4, 3, 2, 1].map((n) => h`<button class="chip" data-chip="lv" data-v="${n}" aria-pressed="${F.lv === String(n)}" aria-label="N${n}">${lvBadge(n)}</button>`)}</div><button class="chip" data-chip="gall" data-v="1" aria-pressed="${!!F.gall}">Incluir la que aún no veo</button></div><p class="sub">${seen.size} de ${G.size} formas vistas en tu contenido.</p>${gs.length ? h`<ul class="rows">${gs.map((g) => gRow(g, seen.get(g.id)))}</ul>` : h`<div class="empty"><p>Todavía no hay gramática aquí. Se agrega sola mientras ves videos.</p></div>`}`;
    } else if (t === "voc") body = h`${filterBar()}${list(words([...W]), wRow, NONE)}`;
    else if (t === "kan") {
      body = h`<div class="bar"><div class="chips">${[5, 4, 3, 2, 1].map((n) => h`<button class="chip" data-chip="lv" data-v="${n}" aria-pressed="${F.lv === String(n)}" aria-label="N${n}">${lvBadge(n)}</button>`)}</div></div><div id="kan"><p class="sub">Cargando kanji…</p></div>`;
      kanjiView();
    } else {
      body = h`<div class="bar"><input type="search" id="dicq" placeholder="Palabra en japonés, romaji o español" aria-label="Buscar en el diccionario" value="${ctx.dq || ""}"></div><div id="dicr">${ctx.dr || h`<p class="sub">Más de 100.000 palabras. La búsqueda en español cubre el vocabulario básico; en japonés o romaji, todo.</p>`}</div>`;
    }
    return h`<h1>Diccionario</h1><p class="sub">Todo lo aprendido hasta ahora, reunido en un solo lugar.</p>${tabs}${body}`;
  },
  favoritos() {
    const w = W.filter((x2) => x2.fav), l = L.filter((x2) => x2.fav), g = GR.filter((x2) => x2.fav);
    return h`<h1>Favoritos</h1><p class="sub">Lo que marcaste con la estrella.</p>${w.length + l.length + g.length ? "" : h`<div class="empty"><p>Aún no tienes favoritos. Toca ☆ junto a una palabra, frase o forma gramatical.</p></div>`}
      ${w.length ? h`<h2>Palabras <small>${w.length}</small></h2>${list(w, wRow, "")}` : ""}${l.length ? h`<h2>Frases <small>${l.length}</small></h2>${list(l, (x2) => lRow(x2, true), "")}` : ""}${g.length ? h`<h2>Gramática <small>${g.length}</small></h2><ul class="rows">${g.map((x2) => gRow(G.get(x2.id), x2))}</ul>` : ""}`;
  },
  ayuda(id) {
    setTimeout(() => {
      settingsPanel($("#set"));
      $("#keys").innerHTML = shortcutsHelp();
      updView();
      if (id === "act") $("#act").scrollIntoView();
    });
    return raw(`<h1>Ayuda y ajustes</h1><h2 id="act">Actualizaciones</h2><div id="upd" class="empty"></div>${help}<h2>Ajustes de los subt\xEDtulos</h2><div id="set" class="empty"></div>`);
  },
  ver(id) {
    const v = vOf(id);
    if (!v) return h`<div class="empty"><p>Este contenido ya no está en el historial.</p><a href="#historial">Volver al historial</a></div>`;
    F.vid = "";
    const tab = ctx.vt || "res", ls = L.filter((l) => l.vid === id), ws = W.filter((w) => w.vids?.[id]), gs = GR.filter((g) => g.vids?.[id]);
    const sib = v.kind === "anime" ? V.filter((x2) => x2.kind === "anime" && x2.series === v.series).sort((a, b) => a.season - b.season || a.episode - b.episode) : [], i2 = sib.indexOf(v);
    const st = (x2) => h`<a href="${href(x2)}">${x2 === sib[i2 - 1] ? "\u25C0 " : ""}Capítulo ${x2.episode}${x2.title ? ` ${x2.title}` : ""}${x2 === sib[i2 + 1] ? " \u25B6" : ""}</a>`;
    return h`<div class="head">${thumb(v)}<div><h1>${videoLabel(v)}</h1><p class="sub">${KINDS[v.kind]} en ${v.site}, visto el ${day(v.seen)}</p>
      <div class="bar"><a class="btn main" style="text-decoration:none" href="${/^https?:/.test(v.url) ? v.url : "#"}" target="_blank" rel="noreferrer">Volver a ver</a><button class="btn" data-review>Repasar todo</button><button class="btn" data-srt="${id}">Descargar subtítulos (.srt)</button><button class="btn" data-edit="${id}">Editar datos</button><button class="btn" data-del="${id}">Eliminar</button></div>
      ${sib.length > 1 ? h`<div class="station">${sib[i2 - 1] ? st(sib[i2 - 1]) : h`<span></span>`}${sib[i2 + 1] ? st(sib[i2 + 1]) : h`<span></span>`}</div>` : ""}</div></div>
      <div class="tabs" role="tablist">${[["res", "Resumen"], ["frases", `Frases (${ls.length})`], ["palabras", `Palabras (${ws.length})`], ["gram", `Gram\xE1tica (${gs.length})`]].map(([k, n]) => h`<button role="tab" data-vt="${k}" aria-selected="${tab === k}">${n}</button>`)}</div>
      ${tab === "res" ? ls.length ? h`<p class="sub">${count(ls.length, "frase", "frases")} · ${count(ws.length, "palabra distinta", "palabras distintas")} · ${count(ws.filter((w) => Object.keys(w.vids).length === 1).length, "nueva", "nuevas")} en este contenido</p>
        <h2>Palabras que más se dicen</h2><ul class="rows">${ws.sort((a, b) => b.vids[id] - a.vids[id] || (a.rank || 1e6) - (b.rank || 1e6)).slice(0, 25).map((w) => wRow({ ...w, n: w.vids[id] }))}</ul>
        ${gs.length ? h`<h2>Gramática que más se usa</h2><ul class="rows">${gs.sort((a, b) => b.vids[id] - a.vids[id]).slice(0, 12).map((g) => gRow(G.get(g.id), { ...g, n: g.vids[id] }))}</ul>` : ""}` : h`<div class="empty"><p>Todavía no hay nada guardado de este contenido. En el reproductor, el botón あ tiene «Estudiar el capítulo completo».</p></div>` : tab === "gram" ? h`<ul class="rows">${gs.map((g) => gRow(G.get(g.id), g))}</ul>` : tab === "frases" ? h`${filterBar({ video: false, phrases: true })}${list(phrases(F.psort ? ls : ls.sort((a, b) => a.t - b.t)), (l) => lRow(l), NONE)}` : h`${filterBar({ video: false })}${list(words(ws), wRow, NONE)}`}`;
  },
  repaso() {
    const R2 = ctx.rev;
    if (!R2?.items.length) {
      location.hash = "#historial";
      return "";
    }
    if (R2.i >= R2.items.length) return h`<div class="rev"><h1>Repaso terminado</h1><p class="sub">${R2.ok} de ${R2.items.length} las recordaste.</p>${R2.bad.length ? h`<button class="btn main" data-rev="again">Repetir las ${R2.bad.length} que faltan</button> ` : ""}<button class="btn" data-rev="exit">Volver</button></div>`;
    const x2 = R2.items[R2.i];
    return h`<div class="rev"><p class="sub">${R2.i + 1} de ${R2.items.length}</p><div class="cardf"><p class="q" lang="ja">${x2.ja || x2.w}</p>${R2.open ? h`<div id="ans">Cargando…</div>` : ""}</div>${R2.open ? h`<button class="btn" data-rev="no">No la recordé</button> <button class="btn main" data-rev="yes">La recordé</button>` : h`<button class="btn" data-say="${x2.ja || x2.w}">🔊 Escuchar</button> <button class="btn main" data-rev="open">Ver respuesta</button>`}</div>`;
  }
};
var welcome = `<div class="empty"><h2>Todav\xEDa no hay nada aqu\xED</h2><p>Abre un anime, un video o una canci\xF3n en japon\xE9s. Kotoba mostrar\xE1 el texto con su traducci\xF3n y guardar\xE1 cada frase en esta p\xE1gina.</p><p><a href="#ayuda">Ver c\xF3mo funciona</a></p></div>`;
var help = `<div class="help"><h2>De d\xF3nde sale el japon\xE9s</h2><ul><li><strong>YouTube:</strong> se cargan solos los subt\xEDtulos en japon\xE9s del video, tambi\xE9n los autom\xE1ticos.</li><li><strong>Otros sitios:</strong> si el reproductor ofrece subt\xEDtulos en japon\xE9s, act\xEDvalos y Kotoba los leer\xE1. Tambi\xE9n puedes arrastrar un archivo .srt, .vtt o .ass sobre el video.</li><li><strong>Sin subt\xEDtulos en japon\xE9s:</strong> abre el icono de Kotoba en la barra de ${BROWSER} y pulsa \xABEscuchar el audio en japon\xE9s\xBB. La primera vez se descarga un modelo de voz que luego funciona en tu equipo. Lo transcrito queda sincronizado para la pr\xF3xima vez que lo veas.</li><li><strong>P\xE1ginas en japon\xE9s:</strong> en el icono de Kotoba pulsa \xABLeer esta p\xE1gina\xBB (o Alt+R) y haz clic en cualquier palabra. Alt+clic funciona siempre, tambi\xE9n sobre enlaces.</li><li><strong>Canciones:</strong> en YouTube, YouTube Music, Spotify y Apple Music (versiones web) se busca la letra sincronizada. Tambi\xE9n acepta archivos .lrc.</li></ul><h2>En el reproductor</h2><ul><li>Pasa el mouse por una palabra para ver su significado. Haz clic en ella para la ficha, o en el fondo del subt\xEDtulo para el desglose de la frase.</li><li>Arrastra el subt\xEDtulo para subirlo o bajarlo. El bot\xF3n \u3042 abre tama\xF1os, posici\xF3n y sincron\xEDa.</li><li>Los carteles se traducen en vivo mientras el video avanza (se puede apagar en los ajustes). \xABLeer una zona\xBB o el bot\xF3n del icono te deja marcar con el mouse cualquier parte de la pantalla. Si un texto sali\xF3 mal le\xEDdo, corr\xEDgelo con \u270E.</li><li>Selecciona cualquier texto japon\xE9s con el mouse y pulsa \xABAnalizar selecci\xF3n\xBB.</li><li>Cuando hay subt\xEDtulos o letra, todo el cap\xEDtulo o la canci\xF3n se guarda al empezar; lo que escuches, leas o selecciones se va sumando.</li><li>\xABLeer carteles\xBB traduce letreros, chats, tel\xE9fonos y nombres que aparezcan en pantalla.</li></ul><h2>Estudiar y Anki</h2><ul><li>Cada cap\xEDtulo tiene un Resumen con sus palabras y gram\xE1tica m\xE1s repetidas, y \xABRepasar todo\xBB.</li><li>En Palabras, Frases, Favoritos o un cap\xEDtulo: \xABCrear cartas de Anki\xBB con lo que est\xE1s viendo o lo que seleccionaste.</li></ul><h2>Atajos de teclado y mouse</h2><div id="keys"></div><h2>Privacidad</h2><p>El historial, la voz y la lectura de carteles se quedan en tu equipo. Las frases se env\xEDan a Google Traductor para traducirlas, y el nombre de la canci\xF3n a LRCLIB para buscar su letra.</p><p class="sub">Datos: JMdict y KANJIDIC2 (EDRDG, CC BY-SA 4.0), listas JLPT de tanos.co.uk, frecuencias de FrequencyWords, PP-OCRv5 (Apache 2.0). El JLPT no publica listas oficiales: los niveles son estimaciones de la comunidad.</p></div>`;
var kanT = 0;
async function kanjiView() {
  const me = ++kanT, n = /* @__PURE__ */ new Map();
  for (const w of W) for (const c of new Set(w.w)) if (/[一-龯]/.test(c)) n.set(c, (n.get(c) || 0) + w.n);
  const ks = n.size ? await call("kanji", { text: [...n.keys()].join("") }).catch((e) => ({ e })) : [];
  if (me !== kanT || !$("#kan")) return;
  if (ks.e) {
    $("#kan").innerHTML = h`<p class="warn">${ks.e.message}</p>`;
    return;
  }
  const o = ks.filter((k) => !F.lv || String(k.lv) === F.lv).sort((a, b) => n.get(b.c) - n.get(a.c));
  $("#kan").innerHTML = o.length ? h`<ul class="rows">${o.map((k) => h`<li><span class="j" lang="ja" style="font-size:34px;min-width:44px">${k.c}</span><div class="g">${meaning(k)}<p lang="ja">${[k.on, k.kun].filter(Boolean).join(" \xB7 ")}</p></div><span class="meta">${k.strokes} trazos</span>${lvBadge(k.lv)}</li>`)}</ul>` : h`<div class="empty"><p>Aún no hay kanji de este nivel en tu contenido.</p></div>`;
}
function openDlg(title, body, tools = "") {
  dlg.className = document.body.className;
  dlg.innerHTML = h`<div class="hd"><strong>${title}</strong>${tools}<button class="ico" data-close aria-label="Cerrar">✕</button></div><div class="in">${body}</div>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
var say = (t) => h`<button class="ico" data-say="${t}" aria-label="Escuchar">🔊</button>`;
async function wordDlg(k) {
  openDlg("Palabra", "Cargando\u2026");
  try {
    const e = await call("word", { k }), sv = W.find((w) => w.k === e.k), ls = L.filter((l) => l.words.includes(e.k));
    openDlg("Palabra", h`${wordCard(e)}${ls.length ? h`<h3>Dónde apareció</h3><ul class="rows">${ls.slice(0, 40).map((l) => lRow(l, true))}</ul>` : ""}`, h`${say(e.w)}${starB("words", e.k, sv?.fav)}`);
  } catch (x2) {
    openDlg("Palabra", h`<p class="warn">${x2.message}</p>`);
  }
}
async function lineDlg(id) {
  const l = L.find((x2) => x2.id === id), v = vOf(l.vid);
  openDlg("Frase", "Analizando\u2026");
  try {
    const a = await call("analyze", { text: l.ja, full: true });
    if (l.es) a.es = l.es;
    openDlg("Frase", h`${breakdown(a)}${v ? h`<h3>Origen</h3><p>${videoLabel(v)} <button class="time" data-go="${id}">${clock(l.t)}</button></p>` : ""}`, h`${say(l.ja)}${starB("lines", id, l.fav)}`);
  } catch (x2) {
    openDlg("Frase", h`<p class="warn">${x2.message}</p>`);
  }
}
function gramDlg(id) {
  const g = G.get(id), ls = L.filter((l) => l.grammar?.includes(id));
  openDlg("Gram\xE1tica", h`<div class="bd"><p class="bd-ja" lang="ja">${g.form}</p><p class="bd-es">${g.meaning}</p><p>${g.note}</p><h3>Ejemplo</h3><p class="j" lang="ja">${g.ja}</p><p>${g.es}</p></div>${ls.length ? h`<h2>En tu contenido</h2><ul class="rows">${ls.slice(0, 40).map((l) => lRow(l, true))}</ul>` : ""}`, h`${say(g.ja)}${starB("grammar", id, GR.find((x2) => x2.id === id)?.fav)}`);
}
function editDlg(id) {
  const v = vOf(id), f = (n, t, ty = "text") => h`<label>${t}<input name="${n}" type="${ty}" value="${v[n] ?? ""}"></label>`;
  openDlg("Editar datos", h`<form class="ed"><label>Tipo<select name="kind">${opt({ anime: "Anime", video: "Video", song: "Canci\xF3n", web: "P\xE1gina web" }, v.kind)}</select></label>${f("series", "Anime")}${f("season", "Temporada", "number")}${f("episode", "Cap\xEDtulo", "number")}${f("title", "Nombre del cap\xEDtulo, video o canci\xF3n")}${f("channel", "Canal o youtuber")}${f("artist", "Artista")}<button class="btn main">Guardar</button></form>`);
  dlg.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    for (const k of ["season", "episode"]) d[k] = d[k] === "" ? null : +d[k];
    await patch("videos", id, { ...d, edited: true });
    dlg.close();
    await refresh();
    render();
  };
}
async function go(id) {
  const l = L.find((x2) => x2.id === id), v = vOf(l?.vid);
  if (!v || !/^https?:/.test(v.url)) return;
  await chrome.storage.local.set({ seek: { id: v.id, t: l.t, at: Date.now() } });
  chrome.tabs.create({ url: v.url });
}
async function review(items) {
  ctx.rev = { items, i: 0, ok: 0, bad: [], open: false, back: location.hash };
  sel.clear();
  drawSel();
  location.hash === "#repaso" ? render() : location.hash = "#repaso";
}
async function answer() {
  const R2 = ctx.rev, x2 = R2.items[R2.i];
  try {
    const b = x2.ja ? await call("analyze", { text: x2.ja, full: true }).then((a) => {
      if (x2.es) a.es = x2.es;
      return breakdown(a);
    }) : wordCard(await call("word", { k: x2.k }));
    if ($("#ans") && R2.items[R2.i] === x2) $("#ans").innerHTML = b;
  } catch (e) {
    if ($("#ans")) $("#ans").textContent = e.message;
  }
}
var ytSearch = (x2) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(`${x2.artist} ${x2.title}`);
async function lyrSearch(q2) {
  ctx.lyr = { q: q2, busy: true };
  render();
  try {
    ctx.lyr = { q: q2, ...await call("lyricsSearch", { q: q2 }) };
  } catch (e) {
    ctx.lyr = { q: q2, err: "No se pudo buscar. " + e.message };
  }
  if (view === "letras") render();
}
async function lyrStudy(x2, b) {
  b.disabled = true;
  b.textContent = "Guardando\u2026";
  const lines = x2.synced ? parseSubs(x2.text).map((c) => ({ ja: c.text, es: "", t: c.t, end: c.end, kind: "lyric" })) : x2.text.split("\n").map((s) => s.trim()).filter(Boolean).map((ja) => ({ ja, es: "", t: 0, end: 0, kind: "lyric" }));
  const video = { id: "lrclib:" + x2.id, kind: "song", title: x2.title, artist: x2.artist, album: x2.album, dur: x2.dur, site: "LRCLIB", url: ytSearch(x2) };
  try {
    await call("saveAll", { video, lines });
    await refresh();
    location.hash = href(video);
  } catch (e) {
    b.disabled = false;
    b.textContent = "Estudiar";
    alert("No se pudo guardar la letra. " + e.message);
  }
}
async function updView(msg) {
  const box = $("#upd");
  if (!box) return;
  const mine = chrome.runtime.getManifest().version, { upd } = await chrome.storage.local.get("upd"), dir = await savedFolder();
  const fresh = upd?.latest && cmp(upd.latest, mine) > 0;
  box.innerHTML = h`<p>Versión instalada: <b>${mine}</b>${upd?.latest ? h` · en GitHub: <b>${upd.latest}</b>` : ""}${fresh ? h` · <b style="color:var(--signal)">hay una versión nueva</b>` : upd?.latest ? " \xB7 est\xE1s al d\xEDa" : ""}</p>
    <p class="sub">${dir ? `Carpeta de Kotoba: \xAB${dir.name}\xBB.` : "La primera vez que actualices te pedir\xE9 elegir la carpeta de Kotoba (la que cargaste en la p\xE1gina de extensiones). Si te ofrece \xABPermitir en cada visita\xBB, el\xEDgelo para que las actualizaciones autom\xE1ticas funcionen."}</p>
    <div class="bar"><button class="btn ${fresh ? "main" : ""}" data-upd="go">${fresh ? "Actualizar ahora" : "Reinstalar la \xFAltima versi\xF3n"}</button><button class="btn" data-upd="check">Buscar actualización</button>${dir ? h`<button class="btn" data-upd="pick">Cambiar carpeta</button>` : ""}<a class="btn" style="text-decoration:none" target="_blank" rel="noreferrer" href="https://github.com/${REPO}">Ver en GitHub</a></div>
    <p id="updst" role="status">${msg || ""}</p>`;
}
async function updAct(a) {
  const st = (m) => {
    const p2 = $("#updst");
    if (p2) p2.textContent = m;
  };
  try {
    if (a === "check") {
      st("Buscando\u2026");
      const v = await latest();
      await chrome.storage.local.set({ upd: { latest: v, at: Date.now() } });
      return updView(cmp(v, chrome.runtime.getManifest().version) > 0 ? `La versi\xF3n ${v} est\xE1 disponible.` : "Ya tienes la \xFAltima versi\xF3n.");
    }
    if (a === "pick") {
      await pickFolder();
      return updView("Carpeta guardada.");
    }
    let dir = await savedFolder();
    if (!dir) dir = await pickFolder();
    if (!await canWrite(dir, true)) throw new Error("Sin permiso para escribir en la carpeta de Kotoba. Vuelve a intentarlo y acepta el permiso.");
    await apply(dir, st);
    setTimeout(() => chrome.runtime.reload(), 500);
  } catch (e) {
    st(e.name === "AbortError" ? "Cancelado: no se eligi\xF3 ninguna carpeta." : e.message);
  }
}
async function srtDlg(id) {
  const jid = (await get("cues", id))?.jimakuId;
  const v = vOf(id), ls = L.filter((l) => l.vid === id && ["sub", "lyric", "audio"].includes(l.kind) && l.end > 0).sort((a, b) => a.t - b.t);
  if (!ls.length) return openDlg("Descargar subt\xEDtulos", h`<div class="empty"><p>Este contenido todavía no tiene frases con tiempo. Se guardan al verlo con subtítulos o al transcribir el audio.</p></div>`);
  const heard = ls.filter((l) => l.kind === "audio").length;
  openDlg("Descargar subt\xEDtulos", h`<div class="bd"><p>${count(ls.length, "frase", "frases")} con su tiempo${heard ? `, ${heard} de ellas transcritas del audio` : ""}. El archivo sirve en VLC, mpv, otros reproductores o para cargarlo de nuevo en Kotoba.</p>
    <div class="bar"><button class="btn main" data-srtgo="ja">Solo japonés</button><button class="btn" data-srtgo="both">Japonés y español</button></div>
    ${heard ? h`<p class="sub">Las frases transcritas pueden tener errores: corrígelas con ✎ antes de descargar.</p>` : ""}
    ${v.kind === "anime" ? h`<h3>Compartir en Jimaku</h3><p>Así otras personas pueden usarlos con Kotoba o cualquier reproductor. Descarga primero «Solo japonés», entra con tu cuenta y súbelo en la página del anime. ${heard ? "Indica en la descripci\xF3n que es una transcripci\xF3n autom\xE1tica (Whisper) y revisa las reglas de Jimaku sobre ese tipo de subt\xEDtulos." : ""}</p>
      <div class="bar"><button class="btn main" data-jup>Subir a Jimaku</button><a class="btn" style="text-decoration:none" target="_blank" rel="noreferrer" href="${jid ? `https://jimaku.cc/entry/${jid}` : `https://jimaku.cc/?query=${encodeURIComponent(v.series || "")}`}">Abrir ${v.series || "el anime"} en Jimaku</a></div><p id="jupst" role="status"></p>` : ""}</div>`);
  const up = dlg.querySelector("[data-jup]");
  if (up) up.onclick = async () => {
    const st = $("#jupst"), { jimakuKey: key } = await getSettings();
    if (!key) {
      st.textContent = "Primero agrega tu clave de Jimaku en \xABAyuda y ajustes\xBB.";
      return;
    }
    const pad = (n) => String(n ?? 0).padStart(2, "0"), fname = `${(v.series || "anime").replace(/[\\/:*?"<>|]+/g, " ").trim()} - ${pad(v.episode)} [Kotoba${heard ? " Whisper" : ""}].ja.srt`;
    if (!confirm(`Se subir\xE1 \xAB${fname}\xBB (${count(ls.length, "frase", "frases")}) a Jimaku, donde quedar\xE1 p\xFAblico para cualquier persona. \xBFContinuar?`)) return;
    up.disabled = true;
    st.textContent = "Subiendo\u2026";
    try {
      let id2 = jid;
      if (!id2) {
        const r = await call("jimaku", { key, series: v.series, season: v.season, episode: v.episode });
        id2 = r.id;
      }
      if (!id2) throw new Error(`No encontr\xE9 \xAB${v.series}\xBB en Jimaku. Cr\xE9alo o s\xFAbelo desde jimaku.cc.`);
      await call("jimakuUpload", { key, id: id2, name: fname, text: toSrt(ls, false) });
      st.textContent = `Listo: \xAB${fname}\xBB qued\xF3 publicado en Jimaku.`;
    } catch (x2) {
      st.textContent = x2.message === "manual" ? "Jimaku no acepta subidas desde la extensi\xF3n. Descarga \xABSolo japon\xE9s\xBB y s\xFAbelo con el bot\xF3n \xABAbrir en Jimaku\xBB." : x2.message;
    } finally {
      up.disabled = false;
    }
  };
  dlg.querySelectorAll("[data-srtgo]").forEach((b) => {
    b.onclick = () => {
      const a = document.createElement("a"), name = videoLabel(v).replace(/[^\p{L}\p{N} _-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 90) || "kotoba";
      a.href = URL.createObjectURL(new Blob([toSrt(ls, b.dataset.srtgo === "both")], { type: "text/plain" }));
      a.download = `${name}${b.dataset.srtgo === "both" ? " ja-es" : " ja"}.srt`;
      a.click();
    };
  });
}
async function notesOf(items) {
  const out2 = [];
  for (const x2 of items) {
    if (x2.k) {
      const l = L.find((y) => y.words.includes(x2.k));
      out2.push(noteFields({ ...x2, ex: l && { ja: l.ja, es: l.es, src: vOf(l.vid) ? videoLabel(vOf(l.vid)) : "" } }));
    } else {
      const a = await call("analyze", { text: x2.ja }).catch(() => null);
      out2.push(noteFields({ ...x2, reading: a?.words.map((w) => w.punct ? w.s : w.r || w.s).join(""), src: vOf(x2.vid) ? videoLabel(vOf(x2.vid)) : "", lv: x2.lv < 6 ? x2.lv : 0 }));
    }
  }
  return out2;
}
function ankiDlg(items) {
  if (!items?.length) return;
  const nw = items.filter((x2) => x2.k).length;
  openDlg("Crear cartas de Anki", h`<div class="bd"><p>${count(items.length, "carta", "cartas")}: ${count(nw, "palabra", "palabras")} y ${count(items.length - nw, "frase", "frases")}. Cada carta trae lectura, significado, un ejemplo de tus videos y el sonido.</p>
    <form class="ed"><label>Mazo<input name="deck" value="${localStorage.deck || "Kotoba"}"></label>
    <button class="btn main" name="go" value="send">Enviar a Anki</button><small class="sub">Necesita Anki abierto con el complemento AnkiConnect (código 2055492159). La primera vez Anki pedirá permiso.</small>
    <button class="btn" name="go" value="file">Descargar archivo para importar</button><small class="sub">En Anki: Archivo → Importar. Sirve también en AnkiDroid y AnkiMobile, sin complementos (este archivo no lleva sonido).</small></form><p id="ankist" role="status"></p></div>`);
  const f = dlg.querySelector("form"), st = $("#ankist");
  f.onsubmit = async (e) => {
    e.preventDefault();
    const deck = f.deck.value.trim() || "Kotoba";
    localStorage.deck = deck;
    f.querySelectorAll("button").forEach((b) => {
      b.disabled = true;
    });
    try {
      st.textContent = "Preparando las cartas\u2026";
      const notes = await notesOf(items);
      if (e.submitter.value === "file") {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([ankiFile(notes, deck)], { type: "text/plain" }));
        a.download = `kotoba-${deck.replace(/[^\p{L}\p{N} _-]/gu, "")}.txt`;
        a.click();
        st.textContent = `Archivo listo con ${count(notes.length, "carta", "cartas")}.`;
      } else {
        const r = await sendToAnki(notes, deck, (i2, n) => {
          st.textContent = `Enviando a Anki: ${i2} de ${n}\u2026`;
        });
        st.textContent = `Listo: ${count(r.added, "carta nueva", "cartas nuevas")} en el mazo \xAB${deck}\xBB${r.dup ? `; ${count(r.dup, "ya estaba", "ya estaban")}` : ""}.`;
      }
    } catch (x2) {
      st.textContent = x2.message;
    } finally {
      f.querySelectorAll("button").forEach((b) => {
        b.disabled = false;
      });
    }
  };
}
function render(focus) {
  ctx.listed = [];
  const [v, id] = location.hash.slice(1).split("/");
  view = views[v] ? v : "historial";
  $("nav").innerHTML = h`${TABS.map(([k, t]) => h`<a href="#${k}" ${raw(view === k || view === "ver" && k === "historial" ? 'aria-current="page"' : "")}>${t}</a>`)}`;
  const a = document.activeElement, key = a?.dataset?.f || a?.id, at = a?.selectionStart;
  main.innerHTML = views[view](id && decodeURIComponent(id));
  if (view === "repaso" && ctx.rev?.open) answer();
  if (key && !focus) {
    const n = main.querySelector(`[data-f="${key}"]`) || key === "dicq" && $("#dicq");
    if (n) {
      n.focus();
      if (n.type === "search") n.setSelectionRange(at, at);
    }
  }
  document.querySelectorAll(".th img").forEach((i2) => {
    i2.onerror = () => i2.remove();
  });
}
function drawSel() {
  const s = $("#sel");
  s.hidden = !sel.size;
  s.innerHTML = h`${count(sel.size, "seleccionada", "seleccionadas")}<button class="btn main" data-revsel>Repasar</button><button class="btn" data-ankisel>Crear cartas de Anki</button><button class="btn" data-clear>Quitar selección</button>`;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button,[data-close]");
  if (!b) {
    if (e.target === dlg) dlg.close();
    return;
  }
  const d = b.dataset;
  if (d.chip) {
    const on = ["dic", "view", "hk"].includes(d.chip) ? d.v : F[d.chip] === d.v ? "" : d.v;
    keep({ [d.chip]: on, ...d.chip === "dic" ? { q: "" } : {} });
    shown = 60;
    render();
  } else if (d.vt) {
    ctx.vt = d.vt;
    shown = 60;
    render();
  } else if (d.w || d.word) wordDlg(d.w || d.word);
  else if (d.l) lineDlg(d.l);
  else if (d.g) gramDlg(d.g);
  else if (d.lys) lyrStudy(ctx.lyr.items[d.lys], b);
  else if (d.upd) updAct(d.upd);
  else if (d.srt) srtDlg(d.srt);
  else if (d.go) go(d.go);
  else if (d.say) speak(d.say);
  else if ("close" in d) dlg.close();
  else if (d.edit) editDlg(d.edit);
  else if (d.fav) {
    const on = await toggleFav(b);
    await refresh();
    document.querySelectorAll("[data-fav]").forEach((x2) => {
      if (x2.dataset.id === d.id && x2.dataset.fav === d.fav) setStar(x2, on);
    });
    if (view === "favoritos" && !dlg.open) render();
  } else if (d.del) {
    if (confirm("\xBFEliminar este contenido y sus frases del historial? No se puede deshacer.")) {
      await removeVideo(d.del);
      await refresh();
      location.hash = "#historial";
    }
  } else if ("more" in d) {
    shown += 100;
    render();
  } else if ("selall" in d) {
    main.querySelectorAll("[data-sel]").forEach((c) => pick(c, true));
    drawSel();
  } else if ("review" in d) {
    const id = decodeURIComponent(location.hash.split("/")[1]);
    review(ctx.vt === "palabras" ? W.filter((w) => w.vids?.[id]) : L.filter((l) => l.vid === id).sort((a, b3) => a.t - b3.t));
  } else if (d.ankiall) ankiDlg(ctx.listed[d.ankiall]);
  else if ("ankisel" in d) ankiDlg([...sel.values()].filter(Boolean));
  else if ("revsel" in d) review([...sel.values()].filter(Boolean));
  else if ("clear" in d) {
    sel.clear();
    drawSel();
    render();
  } else if (d.rev) {
    const R2 = ctx.rev;
    if (d.rev === "open") R2.open = true;
    else if (d.rev === "exit") return void (location.hash = R2.back === "#repaso" ? "#historial" : R2.back);
    else if (d.rev === "again") return review(R2.bad);
    else {
      d.rev === "yes" ? R2.ok++ : R2.bad.push(R2.items[R2.i]);
      R2.i++;
      R2.open = false;
    }
    render();
  } else if (b.id === "theme") {
    const on = !document.body.classList.contains("dark");
    document.body.classList.toggle("dark", on);
    setSettings({ theme: on ? "dark" : "light" });
  }
});
function pick(c, on) {
  c.checked = on;
  const { sel: t, id } = c.dataset;
  on ? sel.set(t + id, t === "w" ? W.find((w) => w.k === id) : L.find((l) => l.id === id)) : sel.delete(t + id);
}
document.addEventListener("submit", (e) => {
  if (e.target.id !== "lyf") return;
  e.preventDefault();
  const q2 = $("#lyq").value.trim();
  if (q2) location.hash = "#letras/" + encodeURIComponent(q2);
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.sel) {
    pick(e.target, e.target.checked);
    drawSel();
  }
});
var tmr;
main.addEventListener("input", (e) => {
  const f = e.target.dataset.f;
  if (f) {
    keep({ [f]: e.target.value });
    shown = 60;
    clearTimeout(tmr);
    tmr = setTimeout(render, e.target.type === "search" ? 180 : 0);
  }
  if (e.target.id === "dicq") {
    clearTimeout(tmr);
    const q2 = ctx.dq = e.target.value;
    tmr = setTimeout(async () => {
      try {
        const r = await call("search", { q: q2 });
        if (ctx.dq !== q2 || !$("#dicr")) return;
        ctx.dr = r.length ? h`<ul class="rows">${r.map((x2) => {
          const s = W.find((w) => w.k === x2.k);
          return h`<li><button class="open" data-w="${x2.k}"><span class="j" lang="ja">${x2.w}<small>${x2.r[0]} · ${romaji(x2.r[0])}</small></span><span>${meaning(x2).split("; ").slice(0, 3).join("; ")}</span></button><span class="meta">${freqBand(x2.rank)}</span>${lvBadge(x2.lv)}${starB("words", x2.k, s?.fav)}</li>`;
        })}</ul>` : h`<p class="sub">Sin resultados para «${q2}».</p>`;
        $("#dicr").innerHTML = ctx.dr;
      } catch (x2) {
        $("#dicr").textContent = x2.message;
      }
    }, 250);
  }
});
dlg.addEventListener("close", () => {
  if (view === "favoritos") render();
});
addEventListener("hashchange", async () => {
  await refresh();
  shown = 60;
  if (dlg.open) dlg.close();
  keep({ q: "", sc: "", lv: "", freq: "", src: "", vid: "" });
  render(true);
  scrollTo(0, 0);
});
addEventListener("focus", async () => {
  const n = L.length, m = V.length;
  await refresh();
  if ((L.length !== n || V.length !== m) && !dlg.open && view !== "repaso") render();
});
document.body.classList.toggle("dark", isDark(await getSettings()));
chrome.storage.onChanged.addListener((c) => {
  if (c.settings) document.body.classList.toggle("dark", isDark({ theme: "dark", ...c.settings.newValue }));
});
await refresh();
render(true);
