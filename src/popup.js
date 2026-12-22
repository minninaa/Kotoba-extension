import { call, settingsPanel, shortcutsHelp, getSettings, isDark } from './lib/ui.js';
import { cmp, latest } from './lib/update.js';
const $ = s => document.querySelector(s); document.body.classList.toggle('dark', isDark(await getSettings()));
chrome.storage.onChanged.addListener(c => { if (c.settings) document.body.classList.toggle('dark', isDark({ theme: 'dark', ...c.settings.newValue })); });
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
settingsPanel($('#set'));
// Versión instalada, estado frente a GitHub y botón para actualizar a mano.
const mine = chrome.runtime.getManifest().version, vt = $('#vtxt');
async function showVer(note) {
  const { upd } = await chrome.storage.local.get('upd'), fresh = upd?.latest && cmp(upd.latest, mine) > 0;
  vt.innerHTML = `Versión <b>${mine}</b> · ${!upd?.latest ? 'aún sin revisar' : fresh ? `<b style="color:var(--signal)">hay una nueva: ${upd.latest}</b>` : 'actualizada'}${note ? `<br>${note}` : ''}`;
  $('#vgo').classList.toggle('main', !!fresh);
}
$('#vchk').onclick = async () => { vt.textContent = 'Buscando en GitHub…'; try { const v = await latest(); await chrome.storage.local.set({ upd: { latest: v, at: Date.now() } }); showVer(); } catch (e) { showVer('No se pudo revisar: ' + e.message); } };
$('#vgo').onclick = async () => {
  vt.textContent = 'Actualizando desde GitHub…';
  try { if (await call('autoUpdate') === 'ok') return chrome.runtime.reload(); } catch (e) { return showVer('No se pudo actualizar: ' + e.message); }
  call('library', { hash: '#ayuda/act' }); close(); // falta elegir la carpeta o dar permiso: se hace en la biblioteca
};
showVer();
const pw = $('#power'), S0 = await getSettings();
const showPower = on => { pw.checked = on; document.body.classList.toggle('off', !on); $('.power span').textContent = on ? 'Kotoba encendido' : 'Kotoba apagado'; };
showPower(S0.enabled !== false);
pw.onchange = async () => { const s = await getSettings(); await chrome.storage.local.set({ settings: { ...s, enabled: pw.checked } }); showPower(pw.checked); if (!pw.checked) $('#s').textContent = 'Kotoba está apagado en todas las páginas. Enciéndelo aquí cuando quieras.'; };
$('#keys').innerHTML = shortcutsHelp();
$('#help').onclick = () => { const k = $('#keys'); k.hidden = !k.hidden; $('#help').setAttribute('aria-expanded', !k.hidden); };
const st = await chrome.tabs.sendMessage(tab.id, { op: 'status' }).catch(() => null);
$('#t').textContent = st?.label || 'Kotoba';
if ((await getSettings()).enabled === false) setTimeout(() => { $('#s').textContent = 'Kotoba está apagado en todas las páginas. Enciéndelo aquí cuando quieras.'; });
if (st?.prog) setTimeout(() => { $('#s').textContent = st.prog; });
$('#s').textContent = st?.label ? st.src || 'Sin texto en japonés todavía. Escucha el audio o carga un archivo desde el botón あ del reproductor.' : 'Abre un video o una canción. Si la página ya estaba abierta al instalar, recárgala. «Leer carteles» sirve en cualquier página.';
document.querySelector('[data-a=read]').textContent = st?.read ? 'Salir del modo lectura' : 'Modo lectura: clic en palabras';
const site = await chrome.tabs.sendMessage(tab.id, { op: 'site' }, { frameId: 0 }).catch(() => null);
const sb = $('#site');
if (site) { sb.hidden = false; sb.textContent = `${site.off ? 'Activar' : 'Desactivar'} Kotoba en ${site.host.replace(/^www\./, '')}`; if (site.off) { $('#s').textContent = 'Kotoba está desactivado en este sitio.'; document.querySelectorAll('.a .btn:not(#site):not([data-a=lib])').forEach(b => { b.disabled = true; }); } }
sb.onclick = async () => { const { off = [] } = await chrome.storage.local.get('off'); await chrome.storage.local.set({ off: site.off ? off.filter(x => x !== site.host) : [...new Set([...off, site.host])] }); if (site.off) chrome.tabs.reload(tab.id); close(); };
let on = !!st?.asr; const lab = () => { $('[data-a=listen]').textContent = on ? 'Dejar de escuchar' : 'Escuchar el audio'; }; lab();
document.querySelectorAll('.a').forEach(x => { x.onclick = e => act(e); });
async function act(e) {
  const a = e.target.dataset.a; if (!a) return;
  try {
    if ((a === 'listen' || a === 'bgrun') && st?.black && !on) { await call('sysListen', { tabId: tab.id }); return close(); }
    if (a === 'listen') { if (on) { await call('asrStop'); chrome.tabs.sendMessage(tab.id, { op: 'asr', state: 'off' }).catch(() => {}); } else await call('listen', { tabId: tab.id }); on = !on; lab(); if (on) close(); }
    else if (a === 'bgrun') { if (!st?.label) throw new Error('Abre primero un capítulo con video en esta pestaña.'); await call('bgrun', { tabId: tab.id }); close(); }
    else if (a === 'lib') await call('library', { hash: st?.id ? '#ver/' + encodeURIComponent(st.id) : '' });
    else { await chrome.tabs.sendMessage(tab.id, { op: 'command', cmd: a }); if (['signs', 'read', 'region'].includes(a)) close(); }
  } catch (x) { $('#s').textContent = /establish connection|Receiving end/.test(x.message) ? 'Recarga esta página para que Kotoba pueda trabajar en ella.' : x.message; }
};
