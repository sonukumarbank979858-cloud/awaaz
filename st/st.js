// 🎵 Supertonic 3 tab for smartawaaz.me — runs fully in the visitor's browser (ONNX Runtime Web), no server, no limit.
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.webgpu.min.mjs';
import { Supertonic, chunkText, toInt16 } from './stcore.js';

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
ort.env.wasm.numThreads = (self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1);

const BASE = 'https://huggingface.co/Supertone/supertonic-3/resolve/724fb5abbf5502583fb520898d45929e62f02c0b/';
const CACHE = 'supertonic3-724fb5a';
const $ = (i) => document.getElementById(i);
const MB = (n) => (n / 1048576).toFixed(0);
let TTS = null, BACKEND = '', STY = {}, PCM = [], PCMK = '', MP3 = null;

async function getBuf(path, onProg) {
  const url = BASE + path;
  let c = null; try { c = await caches.open(CACHE); const hit = await c.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (e) {}
  const r = await fetch(url); if (!r.ok) throw 'डाउनलोड नहीं हुआ (' + r.status + ')';
  const total = +r.headers.get('content-length') || 0; const rd = r.body.getReader(); let got = 0;
  let b = new Uint8Array(total || 1 << 20);
  for (;;) { const { done, value } = await rd.read(); if (done) break;
    if (got + value.length > b.length) { const nb = new Uint8Array(Math.max(b.length * 2, got + value.length)); nb.set(b.subarray(0, got)); b = nb; }
    b.set(value, got); got += value.length; onProg && onProg(got, total); }
  if (got !== b.length) b = b.slice(0, got);
  try { c && await c.put(url, new Response(b, { headers: { 'content-type': 'application/octet-stream' } })); } catch (e) {}
  return b;
}
async function getJson(path) { return JSON.parse(new TextDecoder().decode(await getBuf(path))); }

async function load() {
  if (TTS) return TTS;
  const msg = (t) => $('m9').textContent = t;
  const files = [['dp', 'onnx/duration_predictor.onnx', 4], ['enc', 'onnx/text_encoder.onnx', 36], ['vec', 'onnx/vector_estimator.onnx', 257], ['voc', 'onnx/vocoder.onnx', 102]];
  const totalMB = 399; let doneMB = 0; const f = {};
  f.cfg = await getJson('onnx/tts.json'); f.indexer = await getJson('onnx/unicode_indexer.json');
  for (const [k, p, sz] of files) {
    f[k] = await getBuf(p, (g, t) => { const pc = Math.round((doneMB + g / 1048576) * 100 / totalMB); msg(`मॉडल डाउनलोड हो रहा है… ${pc}% (${MB(doneMB * 1048576 + g)} / ${totalMB} MB) · सिर्फ़ पहली बार`); $('pb9').style.width = pc + '%'; });
    doneMB += sz;
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  msg('मॉडल चालू हो रहा है…');
  try { if (!navigator.gpu) throw 0; TTS = await Supertonic.create(ort, f, { executionProviders: ['webgpu'], graphOptimizationLevel: 'all' }); BACKEND = 'WebGPU'; }
  catch (e) { TTS = await Supertonic.create(ort, f, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }); BACKEND = 'CPU'; }
  return TTS;
}
async function style(v) { if (!STY[v]) STY[v] = TTS.style(await getJson('voice_styles/' + v + '.json')); return STY[v]; }

let lameP = null;
function lame() { return lameP || (lameP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js'; s.onload = () => ok(window.lamejs); s.onerror = no; document.head.appendChild(s); })); }
async function toMp3(chunks, sr) {
  const L = await lame(); const enc = new L.Mp3Encoder(1, sr, 96); const out = [];
  for (const c of chunks) for (let i = 0; i < c.length; i += 1152 * 20) { const b = enc.encodeBuffer(c.subarray(i, i + 1152 * 20)); if (b.length) out.push(new Uint8Array(b)); }
  const e = enc.flush(); if (e.length) out.push(new Uint8Array(e));
  return new Blob(out, { type: 'audio/mpeg' });
}

const tick = () => new Promise((z) => setTimeout(z, 0));
window.up9 = () => { const L = $('tx9').value.length; $('n9').textContent = L.toLocaleString('en-IN') + (L > 1500 ? ' · लगभग ' + (L > 56000 ? (L / 56000).toFixed(1) + ' घंटे' : Math.round(L / 930) + ' मिनट') : ''); };

window.gen9 = async (resume) => {
  const t = $('tx9').value.trim(); if (!t) { $('m9').textContent = 'पहले टेक्स्ट लिखें।'; return; }
  const v = $('vc9').value, sp = +$('sp9').value, q = +$('q9').value, key = [v, sp, q, t].join('|');
  $('g9').disabled = true; $('r9').style.display = 'none'; $('a9').pause(); $('a9').hidden = true; $('d9').style.display = 'none'; $('pg9').style.display = 'block';
  let wl = null; try { wl = await navigator.wakeLock.request('screen'); } catch (e) {}
  try {
    await load(); const st = await style(v);
    const parts = chunkText(t, 250);
    if (!resume || key !== PCMK) { PCM = new Array(parts.length); PCMK = key; }
    const gap = new Int16Array(Math.floor(0.25 * TTS.sr)); const t0 = Date.now();
    for (let i = 0; i < parts.length; i++) {
      if (PCM[i]) continue;
      const done = PCM.filter(Boolean).length;
      $('m9').textContent = `बन रहा है… भाग ${done + 1}/${parts.length} (${Math.round(done * 100 / parts.length)}%) · ${BACKEND} · पेज खुला रखें`; $('pb9').style.width = (done * 100 / parts.length) + '%';
      await tick();
      PCM[i] = toInt16(await TTS.infer(parts[i], 'hi', st, q, sp));
    }
    $('m9').textContent = 'MP3 बन रहा है…'; await tick();
    const seq = []; PCM.forEach((p, i) => { seq.push(p); if (i < PCM.length - 1) seq.push(gap); });
    const blob = await toMp3(seq, TTS.sr); const u = URL.createObjectURL(blob);
    $('a9').src = u; $('a9').hidden = false; $('d9').href = u; $('d9').style.display = 'block';
    $('d9').download = 'awaaz-supertonic-' + v + '-' + new Date().toISOString().slice(0, 10) + '.mp3';
    $('pb9').style.width = '100%';
    $('m9').textContent = `✅ तैयार! ${parts.length} भाग · ${(blob.size / 1048576).toFixed(1)} MB · ${Math.round((Date.now() - t0) / 1000)} सेकंड में बना (${BACKEND})`;
  } catch (e) {
    const n = PCM.filter(Boolean).length;
    $('m9').innerHTML = '<span class="err">गड़बड़: ' + (e && e.message ? e.message : e) + (n ? ' · ' + n + ' भाग बन चुके' : '') + ' — फ़ोन की मेमोरी कम हो तो दूसरे ऐप बंद करके "आगे बनाएँ" दबाएँ।</span>';
    if (n) $('r9').style.display = 'block';
  }
  try { wl && wl.release(); } catch (e) {}
  $('g9').disabled = false;
};

window.smp9 = async () => {
  $('g9').disabled = true; $('pg9').style.display = 'block';
  try { await load(); const st = await style($('vc9').value); $('m9').textContent = 'नमूना बन रहा है…'; await tick();
    const w = toInt16(await TTS.infer('नमस्ते! सुनिए मेरी आवाज़, कैसी लगी?', 'hi', st, +$('q9').value, +$('sp9').value));
    const b = await toMp3([w], TTS.sr); new Audio(URL.createObjectURL(b)).play(); $('m9').textContent = '✅ मॉडल तैयार (' + BACKEND + ')'; }
  catch (e) { $('m9').innerHTML = '<span class="err">नमूना नहीं बना: ' + (e && e.message ? e.message : e) + '</span>'; }
  $('g9').disabled = false;
};
