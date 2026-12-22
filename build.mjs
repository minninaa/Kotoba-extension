import { build } from 'esbuild'; import fs from 'node:fs';
const O = 'extension/', cp = (a, b) => { fs.mkdirSync(O + b.replace(/[^/]*$/, ''), { recursive: true }); fs.cpSync(a, O + b, { recursive: true }); };
const c = { bundle: true, minify: false, target: 'chrome120', outdir: O, logLevel: 'warning', legalComments: 'eof', define: { 'process.env.NODE_ENV': '"production"' } };
await build({ ...c, entryPoints: ['engine', 'background', 'popup', 'library', 'listen'].map(x => `src/${x}.js`), format: 'esm' });
await build({ ...c, entryPoints: ['src/ml.js'], format: 'esm', minify: false });
// El detector de claves de GitHub confunde nombres de modelo como "Mistral3ForConditionalGeneration" con claves de Mistral.
fs.writeFileSync(O + 'ml.js', fs.readFileSync(O + 'ml.js', 'utf8').replace(/"(Mistral\w*?For)(\w+)"/g, '"$1" + "$2"'));
await build({ ...c, entryPoints: ['content', 'page-yt', 'page-media', 'worklet'].map(x => `src/${x}.js`), format: 'iife', loader: { '.css': 'text' } });
for (const f of ['popup.html', 'listen.html', 'library.html', 'library.css', 'shared.css']) cp('src/' + f, f);
fs.writeFileSync(O + 'offscreen.html', '<!doctype html><meta charset="utf-8"><script type="module" src="engine.js"></script>');
for (const w of [400, 600, 700]) cp(`node_modules/@fontsource/barlow/files/barlow-latin-${w}-normal.woff2`, `fonts/${w}.woff2`);
cp('node_modules/@sglkc/kuromoji/dict', 'vendor/kuromoji');
for (const x of ['mjs', 'wasm']) cp(`node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.${x}`, `vendor/ort-wasm-simd-threaded.asyncify.${x}`);
const M = 'node_modules/pdfmarkdown-ppocrv5-models/';
cp(M + 'detection/PP-OCRv5_mobile_det_infer.ort', 'vendor/ocr/det.ort'); cp(M + 'recognition/PP-OCRv5_mobile_rec_infer.onnx', 'vendor/ocr/rec.onnx'); cp(M + 'recognition/ppocrv5_dict.txt', 'vendor/ocr/dict.txt');
const music = ['open.spotify.com', 'music.apple.com', 'beta.music.apple.com', 'music.youtube.com', 'www.deezer.com', 'listen.tidal.com', 'tidal.com', 'soundcloud.com', 'music.amazon.com', 'music.amazon.es', 'music.amazon.com.mx', 'music.amazon.co.jp'].map(x => `https://${x}/*`);
const icons = { 16: 'icons/16.png', 48: 'icons/48.png', 128: 'icons/128.png' };
fs.writeFileSync(O + 'manifest.json', JSON.stringify({
  manifest_version: 3, name: 'Kotoba: japonés con anime, videos y música', short_name: 'Kotoba', version: '1.1.2', minimum_chrome_version: '122',
  description: 'Subtítulos y letras en japonés y español, desglose de cada frase, lectura de carteles y una biblioteca con todo lo que vas aprendiendo.',
  icons, action: { default_popup: 'popup.html', default_icon: icons }, background: { service_worker: 'background.js', type: 'module' },
  permissions: ['alarms', 'webRequest', 'storage', 'unlimitedStorage', 'offscreen', 'tabCapture', 'activeTab'], host_permissions: ['<all_urls>'],
  content_security_policy: { extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" },
  content_scripts: [
    { matches: ['https://www.youtube.com/*', 'https://m.youtube.com/*'], js: ['page-yt.js'], run_at: 'document_start', world: 'MAIN' },
    { matches: music, js: ['page-media.js'], run_at: 'document_start', world: 'MAIN' },
    { matches: ['http://*/*', 'https://*/*'], js: ['content.js'], run_at: 'document_idle', all_frames: true, match_origin_as_fallback: false }],
  commands: { toggle: { suggested_key: { default: 'Alt+J' }, description: 'Mostrar u ocultar subtítulos' }, signs: { suggested_key: { default: 'Alt+C' }, description: 'Leer carteles en pantalla' }, listen: { suggested_key: { default: 'Alt+A' }, description: 'Escuchar el audio en japonés' }, read: { suggested_key: { default: 'Alt+R' }, description: 'Modo lectura: clic en palabras de la página' }, power: { description: 'Encender o apagar Kotoba' } },
}, null, 2));
