// Actualización desde GitHub para la extensión instalada desde una carpeta.
import { unzipSync } from 'fflate';
export const REPO = 'minninaa/Kotoba-extension';
const RAW = `https://raw.githubusercontent.com/${REPO}/main/extension/manifest.json`, ZIP = `https://github.com/${REPO}/archive/refs/heads/main.zip`;

/** -1, 0 o 1 según a < b, a == b, a > b ("1.2.0"). */
export const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0) ? -1 : 1; return 0; };
export async function latest() {
  const r = await fetch(RAW + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error(`GitHub respondió con error ${r.status}.`);
  return (await r.json()).version;
}

// La carpeta elegida se guarda en una base aparte para pedirla una sola vez.
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('kotoba-upd', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (k, v) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('kv', v === undefined ? 'readonly' : 'readwrite'), s = t.objectStore('kv'), q = v === undefined ? s.get(k) : s.put(v, k); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }); };
export const savedFolder = () => kv('dir');

/** Comprueba que la carpeta sea la de Kotoba; acepta también la carpeta del repositorio (usa su subcarpeta extension). */
export async function kotobaFolder(dir) {
  const read = async d => { try { return JSON.parse(await (await (await d.getFileHandle('manifest.json')).getFile()).text()); } catch { return null; } };
  let m = await read(dir);
  if (!m) { try { const sub = await dir.getDirectoryHandle('extension'); if ((m = await read(sub))) dir = sub; } catch { /* no es el repositorio */ } }
  if (m?.short_name !== 'Kotoba') throw new Error('Esa carpeta no es la de Kotoba. Elige la carpeta que cargaste en la página de extensiones (la que tiene manifest.json).');
  return dir;
}
export async function pickFolder() {
  const dir = await kotobaFolder(await showDirectoryPicker({ id: 'kotoba', mode: 'readwrite' }));
  await kv('dir', dir); return dir;
}
export async function canWrite(dir, ask) {
  const o = { mode: 'readwrite' };
  return (await dir.queryPermission(o)) === 'granted' || (ask && (await dir.requestPermission(o)) === 'granted');
}

/** Descarga la versión de GitHub, la escribe sobre la carpeta y reinicia la extensión. */
export async function apply(dir, step = () => {}) {
  step('Descargando la versión nueva desde GitHub…');
  const r = await fetch(ZIP, { cache: 'no-store' }); if (!r.ok) throw new Error(`No se pudo descargar la actualización (error ${r.status}).`);
  const all = unzipSync(new Uint8Array(await r.arrayBuffer()), { filter: f => /^[^/]+\/extension\/.+[^/]$/.test(f.name) });
  const files = Object.entries(all).map(([n, d]) => [n.replace(/^[^/]+\/extension\//, ''), d]);
  const man = files.find(([n]) => n === 'manifest.json');
  if (!man || JSON.parse(new TextDecoder().decode(man[1])).short_name !== 'Kotoba' || files.length < 20) throw new Error('El paquete descargado no parece válido; no se cambió nada.');
  dir = await kotobaFolder(dir);
  // Todo se descargó y verificó antes de escribir el primer archivo.
  // shortcut: los archivos que una versión nueva elimine quedan en la carpeta; sin efecto, porque el manifiesto ya no los usa.
  let k = 0;
  for (const [path, data] of files) {
    const parts = path.split('/'), name = parts.pop(); let d = dir;
    for (const p of parts) d = await d.getDirectoryHandle(p, { create: true });
    const w = await (await d.getFileHandle(name, { create: true })).createWritable(); await w.write(data); await w.close();
    if (++k % 10 === 0) step(`Instalando: ${k} de ${files.length} archivos…`);
  }
  step('Listo. Reiniciando Kotoba…');
}
