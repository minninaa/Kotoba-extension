// Escucha el audio del sistema o del micrófono y manda cada frase a la pestaña del video.
import { segmenter } from './lib/audio.js';
import { call } from './lib/ui.js';
const $ = s => document.querySelector(s), tabId = +new URLSearchParams(location.search).get('tab');
import { getSettings, isDark } from './lib/ui.js';
document.body.classList.toggle('dark', isDark(await getSettings()));
const toTab = m => chrome.tabs.sendMessage(tabId, { op: 'asr', ...m }).catch(() => {});
let run = null, n = 0;
chrome.runtime.onMessage.addListener(m => { if (m.op === 'asr' && m.state === 'loading') $('#st').textContent = m.progress != null ? `Descargando el modelo de voz (una sola vez): ${m.progress} % de ${m.mb} MB` : 'Preparando el modelo de voz…'; });
async function start(kind) {
  stop();
  let stream;
  try {
    stream = kind === 'sys'
      ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, systemAudio: 'include', selfBrowserSurface: 'exclude' })
      : await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch { $('#st').textContent = 'No diste permiso o lo cancelaste. Vuelve a intentarlo.'; return; }
  stream.getVideoTracks().forEach(t => t.stop());
  const tr = stream.getAudioTracks()[0];
  if (!tr) { $('#st').textContent = 'No llegó sonido. Al compartir, elige «Pantalla completa» y marca «Compartir audio del sistema».'; return; }
  const ctx = new AudioContext({ sampleRate: 16000 }), proc = ctx.createScriptProcessor(4096, 1, 1), mute = ctx.createGain();
  mute.gain.value = 0; ctx.createMediaStreamSource(new MediaStream([tr])).connect(proc); proc.connect(mute); mute.connect(ctx.destination);
  let pending = 0;
  const seg = segmenter(async (audio, from, to) => {
    if (pending >= 3) return; pending++;
    try {
      const text = await call('asrChunk', { audio: Array.from(audio) });
      if (text) { toTab({ state: 'line', text, from, to }); n++; $('#st').textContent = `Escuchando: ${n} frases transcritas.`; $('#out').insertAdjacentHTML('afterbegin', '<li></li>'); $('#out li').textContent = text; }
    } catch (e) { $('#st').textContent = e.message; } finally { pending--; }
  });
  proc.onaudioprocess = e => seg(e.inputBuffer.getChannelData(0).slice());
  tr.onended = stop;
  run = { ctx, stream }; toTab({ state: 'on', sys: true });
  $('#st').textContent = 'Escuchando. Dale play al capítulo.'; $('#stop').hidden = false;
}
function stop() { if (!run) return; run.stream.getTracks().forEach(t => t.stop()); run.ctx.close(); run = null; toTab({ state: 'off' }); $('#stop').hidden = true; $('#st').textContent = 'Dejé de escuchar.'; }
$('#sys').onclick = () => start('sys'); $('#mic').onclick = () => start('mic'); $('#stop').onclick = stop;
addEventListener('pagehide', stop);
