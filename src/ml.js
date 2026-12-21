// Worker de modelos: lectura de texto en imágenes (PP-OCRv5) y transcripción de voz (Whisper).
import { pipeline, env } from '@huggingface/transformers';
import * as ort from 'onnxruntime-web/webgpu';

const base = self.location.href.replace(/[^/]*$/, '');
const wasmPaths = { mjs: base + 'vendor/ort-wasm-simd-threaded.asyncify.mjs', wasm: base + 'vendor/ort-wasm-simd-threaded.asyncify.wasm' };
ort.env.wasm.wasmPaths = wasmPaths; ort.env.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths = wasmPaths; env.backends.onnx.wasm.numThreads = 1;
env.useWasmCache = false; // evita cargar el módulo desde blob:, que la CSP de extensiones bloquea
env.allowLocalModels = false;

/* ---------- OCR ---------- */
let ocr;
const loadOcr = () => ocr ||= (async () => {
  const o = { executionProviders: ['wasm'] };
  const [det, rec, dict] = await Promise.all([
    ort.InferenceSession.create(base + 'vendor/ocr/det.ort', o), ort.InferenceSession.create(base + 'vendor/ocr/rec.onnx', o),
    fetch(base + 'vendor/ocr/dict.txt').then(r => r.text())]);
  return { det, rec, chars: dict.split('\n') };
})().catch(e => { ocr = null; throw e; });

const canvas = (w, h) => { const c = new OffscreenCanvas(w, h); return [c, c.getContext('2d', { willReadFrequently: true })]; };

// Imagen → tensor BGR normalizado, como espera PaddleOCR.
function tensor(ctx, w, h, mean, std) {
  const px = ctx.getImageData(0, 0, w, h).data, n = w * h, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) out[c * n + i] = (px[i * 4 + 2 - c] / 255 - mean[c]) / std[c];
  return new ort.Tensor('float32', out, [1, 3, h, w]);
}

// shortcut: cajas rectas; un cartel muy inclinado se lee peor. Pasar a rectángulos rotados si hace falta.
async function detect(m, img, max = 1280) {
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(32, Math.round(img.width * s / 32) * 32), h = Math.max(32, Math.round(img.height * s / 32) * 32);
  const [, ctx] = canvas(w, h); ctx.drawImage(img, 0, 0, w, h);
  const res = await m.det.run({ [m.det.inputNames[0]]: tensor(ctx, w, h, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]) });
  const map = res[m.det.outputNames[0]].data, seen = new Uint8Array(w * h), stack = [], boxes = [];
  for (let p = 0; p < map.length; p++) {
    if (seen[p] || map[p] < 0.3) continue;
    let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, sum = 0; stack.push(p); seen[p] = 1;
    while (stack.length) {
      const q = stack.pop(), x = q % w, y = (q / w) | 0; n++; sum += map[q];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const r of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, y > 0 ? q - w : -1, y < h - 1 ? q + w : -1])
        if (r >= 0 && !seen[r] && map[r] >= 0.3) { seen[r] = 1; stack.push(r); }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (n < 16 || sum / n < 0.5 || Math.min(bw, bh) < 4) continue;
    const d = bw * bh * 1.6 / (2 * (bw + bh));
    const X0 = Math.max(0, x0 - d), Y0 = Math.max(0, y0 - d), X1 = Math.min(w, x1 + 1 + d), Y1 = Math.min(h, y1 + 1 + d);
    boxes.push({ x: X0 / w * img.width, y: Y0 / h * img.height, w: (X1 - X0) / w * img.width, h: (Y1 - Y0) / h * img.height });
  }
  return boxes.slice(0, 60);
}

async function recognize(m, img, b, rot) {
  const [bw, bh] = rot ? [b.h, b.w] : [b.w, b.h], w = Math.min(1600, Math.max(48, Math.round(48 * bw / bh)));
  const [, ctx] = canvas(w, 48);
  if (rot) { ctx.translate(0, 48); ctx.rotate(-Math.PI / 2); ctx.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, 48, w); }
  else ctx.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, w, 48);
  return decode(m, tensor(ctx, w, 48, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]));
}
async function decode(m, t) {
  const r = (await m.rec.run({ [m.rec.inputNames[0]]: t }))[m.rec.outputNames[0]], [, T, C] = r.dims, d = r.data;
  let s = '', last = 0, sc = 0, n = 0;
  for (let i = 0; i < T; i++) {
    let k = 0, v = -1; for (let c = 0, o = i * C; c < C; c++) if (d[o + c] > v) { v = d[o + c]; k = c; }
    if (k && k !== last) { s += m.chars[k] ?? ''; sc += v; n++; }
    last = k;
  }
  return { text: s.trim(), score: n ? sc / n : 0 };
}

// Texto vertical: se separan los caracteres por espacios en blanco y se recomponen en una fila.
async function recognizeVertical(m, img, b) {
  const W = 48, H = Math.round(48 * b.h / b.w), [, c] = canvas(W, H); c.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, W, H);
  const n = Math.max(1, Math.round(b.h / b.w)), step = H / n;
  const px = c.getImageData(0, 0, W, H).data, ink = new Float32Array(H);
  for (let y = 0; y < H; y++) { let a = 255, z = 0; for (let x = 6; x < 42; x++) { const g = px[(y * W + x) * 4 + 1]; if (g < a) a = g; if (g > z) z = g; } ink[y] = z - a; }
  const cuts = [0];
  for (let i = 1; i < n; i++) { let best = Math.round(i * step), v = 1e9; for (let y = Math.round((i - 0.3) * step); y < (i + 0.3) * step; y++) if (ink[y] < v) { v = ink[y]; best = y; } cuts.push(best); }
  cuts.push(H);
  const [, o] = canvas(n * 50 + 4, 48); o.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`; o.fillRect(0, 0, n * 50 + 4, 48);
  for (let i = 0; i < n; i++) o.drawImage(img, b.x, b.y + cuts[i] / H * b.h, b.w, (cuts[i + 1] - cuts[i]) / H * b.h, 2 + i * 50, 0, 48, 48);
  return decode(m, tensor(o, n * 50 + 4, 48, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]));
}

async function runOcr({ blob, crop, max }) {
  const m = await loadOcr();
  let img = await createImageBitmap(blob);
  if (crop) img = await createImageBitmap(img, Math.round(crop.x * img.width), Math.round(crop.y * img.height), Math.max(1, Math.round(crop.w * img.width)), Math.max(1, Math.round(crop.h * img.height)));
  const [, t] = canvas(32, 18); t.drawImage(img, 0, 0, 32, 18);
  if (t.getImageData(0, 0, 32, 18).data.every((v, i) => i % 4 === 3 || v < 6)) return { black: true, lines: [] };
  const lines = [];
  for (const b of await detect(m, img, max)) {
    let r;
    if (b.h > b.w * 1.5) { const a = await recognize(m, img, b, true), v = await recognizeVertical(m, img, b); r = v.score >= a.score ? v : a; }
    else r = await recognize(m, img, b, false);
    if (r.text && r.score > 0.6) lines.push({ ...r, vertical: b.h > b.w * 1.5, x: b.x / img.width, y: b.y / img.height, w: b.w / img.width, h: b.h / img.height, ar: img.width / img.height });
  }
  return { lines };
}

/* ---------- Voz ---------- */
let asr, asrId;
async function loadAsr({ model, host }) {
  if (asr && asrId === model) return asr;
  await asr?.dispose?.(); asr = null;
  if (host) env.remoteHost = host;
  const gpu = !!(await self.navigator.gpu?.requestAdapter().catch(() => null));
  // Si falta un repositorio o un formato, se prueba el siguiente antes de rendirse.
  const tries = [model, model.replace(/^onnx-community/, 'Xenova')].filter((x, i, l) => l.indexOf(x) === i)
    .flatMap(id => [...(gpu ? [[id, 'webgpu', { encoder_model: 'fp16', decoder_model_merged: 'q4' }]] : []), [id, 'wasm', 'q8']]);
  let err;
  for (const [id, device, dtype] of tries) try {
    const files = {};
    asr = await pipeline('automatic-speech-recognition', id, { device, dtype, progress_callback: p => {
      if (p.status !== 'progress' || !p.total) return;
      files[p.file] = [p.loaded, p.total];
      const [x, y] = Object.values(files).reduce((m, n) => [m[0] + n[0], m[1] + n[1]], [0, 0]);
      self.postMessage({ progress: Math.round(x / y * 100), mb: Math.round(y / 1e6) });
    } });
    break;
  } catch (e) { err ||= e; }
  if (!asr) throw err;
  asrId = model; return asr;
}
// Whisper inventa estas frases cuando solo hay música o silencio.
const GHOST = /ご(視聴|清聴)|チャンネル登録|字幕|最後まで(ご覧|見て)/;
async function runAsr({ audio, model, host, language = 'japanese' }) {
  const r = await (await loadAsr({ model, host }))(audio, { language, task: 'transcribe', max_new_tokens: 100, no_repeat_ngram_size: 6 });
  const text = r.text.trim();
  return { text: GHOST.test(text) || /^[\s\p{P}\p{S}]*$/u.test(text) || /^\(.*\)$|^\[.*\]$|^（.*）$/.test(text) ? '' : text };
}

let q = Promise.resolve();
self.onmessage = ({ data: { id, op, arg } }) => {
  q = q.then(async () => {
    try { self.postMessage({ id, ok: await (op === 'ocr' ? runOcr(arg) : op === 'asr' ? runAsr(arg) : loadAsr(arg).then(() => true)) }); }
    catch (e) { self.postMessage({ id, err: String(e?.message || e) }); }
  });
};
