// IndexedDB mínima. Solo la usan páginas de la extensión.
const STORES = { videos: 'id', lines: 'id', words: 'k', grammar: 'id', tr: 'k', cues: 'id' };
let p;
const open = () => p ||= new Promise((ok, no) => {
  const r = indexedDB.open('kotoba', 1);
  r.onupgradeneeded = () => { for (const [s, k] of Object.entries(STORES)) { const o = r.result.createObjectStore(s, { keyPath: k }); if (s === 'lines') o.createIndex('vid', 'vid'); } };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async (store, mode, f) => { const tx = (await open()).transaction(store, mode); return new Promise((ok, no) => { const r = f(tx.objectStore(store)); tx.oncomplete = () => ok(r?.result); tx.onerror = tx.onabort = () => no(tx.error); }); };
export const get = (s, k) => run(s, 'readonly', o => o.get(k));
export const all = s => run(s, 'readonly', o => o.getAll());
export const put = (s, v) => run(s, 'readwrite', o => o.put(v));
export const del = (s, k) => run(s, 'readwrite', o => o.delete(k));
export const linesOf = vid => run('lines', 'readonly', o => o.index('vid').getAll(vid));
export async function patch(s, k, f) { const v = await get(s, k); if (v) { Object.assign(v, typeof f === 'function' ? f(v) : f); await put(s, v); } return v; }
/** Borra un video, sus frases y su aporte a los contadores. */
export async function removeVideo(vid) {
  for (const l of await linesOf(vid)) await del('lines', l.id);
  for (const s of ['words', 'grammar']) for (const w of await all(s)) if (w.vids?.[vid]) {
    w.n -= w.vids[vid]; delete w.vids[vid];
    if (w.n <= 0 && !w.fav) await del(s, s === 'words' ? w.k : w.id); else await put(s, w);
  }
  await del('cues', vid); await del('videos', vid);
}
