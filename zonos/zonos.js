// ZONOS3-Mini (Zyphra, Apache-2.0 weights, MIT engine) tab for smartawaaz.me.
// Runs fully in the visitor's browser on WebGPU. Engine: Zyphra servers/web build (copied unmodified in web-engine/).
import { engine, localFetch } from './web-engine/engine.js';

const MODEL_BASE = 'https://huggingface.co/Zyphra/ZONOS3-Mini/resolve/d78708d60375ab377501bad854bfe111b0b28d63/web/';
const G = (id) => document.getElementById(id);

// ---- Hindi number words (model has no Hindi normalizer) ----
const W = 'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानबे बानबे तिरानबे चौरानबे पचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे'.split(' ');
function num(n) {
  if (n < 100) return W[n];
  const parts = [];
  const add = (v, w) => { if (v) parts.push(num(v) + ' ' + w); };
  add(Math.floor(n / 10000000), 'करोड़'); n %= 10000000;
  add(Math.floor(n / 100000), 'लाख'); n %= 100000;
  add(Math.floor(n / 1000), 'हज़ार'); n %= 1000;
  add(Math.floor(n / 100), 'सौ'); n %= 100;
  if (n) parts.push(W[n]);
  return parts.join(' ');
}
function normalize(t) {
  const dev = '०१२३४५६७८९';
  t = t.replace(/[०-९]/g, (d) => String(dev.indexOf(d)));
  t = t.replace(/₹\s?([\d,]+)/g, '$1 रुपये').replace(/(\d+(?:\.\d+)?)\s?%/g, '$1 प्रतिशत');
  return t.replace(/\d[\d,]*(?:\.\d+)?/g, (m) => {
    const [a, b] = m.replace(/,/g, '').split('.');
    if (a.length > 9 || (a.length > 1 && a[0] === '0')) return a.split('').map((d) => W[+d]).join(' ');
    let s = num(+a);
    if (b) s += ' दशमलव ' + b.split('').map((d) => W[+d]).join(' ');
    return s;
  });
}
function split(t) {
  const s = t.replace(/\s+/g, ' ').match(/[^।!?.]+[।!?.]*/g) || [];
  const out = []; let c = '';
  for (let x of s) {
    x = x.trim(); if (!x) continue;
    while (x.length > 300) { out.push(x.slice(0, 300)); x = x.slice(300); }
    if ((c + ' ' + x).length > 300) { if (c) out.push(c); c = x; } else c = c ? c + ' ' + x : x;
  }
  if (c) out.push(c);
  return out;
}
// WAV -> Float32 mono + rate
function readWav(buf) {
  const v = new DataView(buf); let p = 12, fmt = 1, ch = 1, sr = 44100, bits = 16, data = null;
  while (p + 8 <= v.byteLength) {
    const id = String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3));
    const len = v.getUint32(p + 4, true);
    if (id === 'fmt ') { fmt = v.getUint16(p + 8, true); ch = v.getUint16(p + 10, true); sr = v.getUint32(p + 12, true); bits = v.getUint16(p + 22, true); }
    if (id === 'data') { data = [p + 8, Math.min(len, v.byteLength - p - 8)]; break; }
    p += 8 + len + (len & 1);
  }
  const [o, n] = data; const bps = bits / 8, frames = Math.floor(n / (bps * ch)); const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    const q = o + i * bps * ch;
    out[i] = fmt === 3 ? v.getFloat32(q, true) : bits === 16 ? v.getInt16(q, true) / 32768 : v.getInt32(q, true) / 2147483648;
  }
  return { pcm: out, sr };
}
function lame() {
  return new Promise((ok, no) => {
    if (window.lamejs) return ok();
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';
    s.onload = ok; s.onerror = no; document.head.appendChild(s);
  });
}

let ready = false, busy = false, voices = {};
function msg(h) { G('m18').innerHTML = h; }

async function load() {
  if (ready || busy) return ready;
  if (!('gpu' in navigator) || !(await navigator.gpu.requestAdapter().catch(() => null))) {
    msg('<span class="err">इस ब्राउज़र में WebGPU नहीं है। नया Chrome (Android 12+ या कंप्यूटर) इस्तेमाल करें।</span>'); return false;
  }
  busy = true; G('l18').disabled = true;
  try {
    await engine.init((p) => {
      const pc = p.total ? Math.min(100, Math.round((100 * p.loaded) / p.total)) : 0;
      msg('मॉडल लोड हो रहा है… ' + pc + '% (पहली बार ~1 GB, फिर ब्राउज़र में सेव)');
    }, { base: MODEL_BASE });
    const { speakers } = await (await localFetch('/v2/speakers')).json();
    for (const s of speakers) {
      const n = (s.original_name || s.label || '');
      if (/^Ananya/i.test(n)) voices.Ananya = s.id;
      if (/^Arjun/i.test(n)) voices.Arjun = s.id;
    }
    ready = true; msg('✅ मॉडल तैयार है — सब कुछ आपके फ़ोन/कंप्यूटर पर बनेगा।');
  } catch (e) {
    msg('<span class="err">लोड नहीं हुआ: ' + (e?.message || e) + '</span>'); G('l18').disabled = false;
  } finally { busy = false; }
  return ready;
}

async function gen() {
  const raw = G('tx18').value.trim();
  if (!raw) { msg('<span class="err">पहले टेक्स्ट लिखें।</span>'); return; }
  if (!ready && !(await load())) return;
  const spk = voices[G('v18').value];
  if (!spk) { msg('<span class="err">आवाज़ नहीं मिली।</span>'); return; }
  busy = true; G('g18').disabled = true; G('d18').style.display = 'none'; G('a18').hidden = true;
  const parts = split(normalize(raw)), pcm = []; let sr = 44100; const t0 = Date.now();
  try {
    for (let k = 0; k < parts.length; k++) {
      msg('बन रहा है… ' + (k + 1) + '/' + parts.length);
      const r = await localFetch('/v2/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: parts[k], language: 'hi', speaker_mode: 'embedding', speaker_embedding_id: spk, stream: false, format: 'wav' }),
      });
      if (!r.ok) throw new Error('भाग ' + (k + 1) + ' नहीं बना (' + r.status + ')');
      const w = readWav(await r.arrayBuffer()); sr = w.sr; pcm.push(w.pcm);
      pcm.push(new Float32Array(Math.round(sr * 0.25)));
    }
    const n = pcm.reduce((s, a) => s + a.length, 0), i16 = new Int16Array(n); let o = 0;
    for (const a of pcm) { for (let i = 0; i < a.length; i++) i16[o + i] = Math.max(-1, Math.min(1, a[i])) * 32767; o += a.length; }
    let blob, ext = 'mp3';
    try {
      await lame(); const enc = new lamejs.Mp3Encoder(1, sr, 96), mp = [];
      for (let i = 0; i < i16.length; i += 1152) { const m = enc.encodeBuffer(i16.subarray(i, i + 1152)); if (m.length) mp.push(new Uint8Array(m)); }
      const f = enc.flush(); if (f.length) mp.push(new Uint8Array(f)); blob = new Blob(mp, { type: 'audio/mpeg' });
    } catch (e) {
      ext = 'wav'; const h = new ArrayBuffer(44), v = new DataView(h), w = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      blob = new Blob([h, i16], { type: 'audio/wav' });
    }
    const u = URL.createObjectURL(blob); G('a18').src = u; G('a18').hidden = false; G('d18').href = u;
    G('d18').download = 'zonos-' + G('v18').value.toLowerCase() + '-' + new Date().toISOString().slice(0, 10) + '.' + ext; G('d18').style.display = 'block';
    msg('✅ तैयार! ' + Math.round(n / sr) + ' सेकंड ऑडियो · ' + Math.round((Date.now() - t0) / 1000) + ' सेकंड में बना');
  } catch (e) {
    msg('<span class="err">' + (e?.message || e) + ' — फिर से दबाएँ।</span>');
  } finally { busy = false; G('g18').disabled = false; }
}

function boot() {
  const b2 = G('tb2'); if (!b2 || G('tb18')) return;
  const b = document.createElement('button'); b.id = 'tb18'; b.textContent = '🎙️ अनन्या/अर्जुन (मुफ़्त)';
  b2.parentNode.insertBefore(b, b2);
  const s = document.createElement('section'); s.id = 't18'; s.hidden = true;
  s.innerHTML = '<div class="card"><p class="small">🎙️ <b>ZONOS3-Mini</b> (Zyphra, Apache-2.0) — हिंदी <b>अनन्या (महिला)</b> और <b>अर्जुन (पुरुष)</b> · आपके अपने फ़ोन/कंप्यूटर पर बनती है, कोई सर्वर नहीं, <b>पूरी तरह मुफ़्त, कोई सीमा नहीं</b>। पहली बार ~1 GB मॉडल डाउनलोड होगा (Wi-Fi अच्छा)। नया Chrome चाहिए (WebGPU)। YouTube के लिए ठीक; डिस्क्रिप्शन में "Voice: ZONOS3-Mini by Zyphra" लिखें।</p>' +
    '<select id="v18"><option value="Ananya">👩 अनन्या (महिला)</option><option value="Arjun">👨 अर्जुन (पुरुष)</option></select>' +
    '<textarea id="tx18" maxlength="50000" placeholder="यहाँ हिंदी टेक्स्ट लिखें या पेस्ट करें…"></textarea><div class="cnt"><span id="n18">0 / 50,000</span></div>' +
    '<button class="go" id="l18">⬇️ मॉडल लोड करें</button> <button class="go" id="g18">🎙️ आवाज़ बनाएँ</button><div class="msg" id="m18">पहले "मॉडल लोड करें" दबाएँ।</div>' +
    '<audio id="a18" controls hidden></audio><a class="dl" id="d18" download="zonos.mp3">⬇️ पूरा MP3 डाउनलोड</a></div>';
  const t1 = G('t1'); t1.parentNode.insertBefore(s, t1);
  b.onclick = () => {
    document.querySelectorAll('section[id^="t"]').forEach((x) => { if (/^t\d+$/.test(x.id)) x.hidden = x.id != 't18'; });
    document.querySelectorAll('button[id^="tb"]').forEach((x) => { if (/^tb\d+$/.test(x.id)) x.className = x.id == 'tb18' ? 'on' : ''; });
  };
  document.querySelectorAll('button[id^="tb"]').forEach((x) => { if (x.id != 'tb18') x.addEventListener('click', () => { s.hidden = true; b.className = ''; }); });
  G('tx18').oninput = () => (G('n18').textContent = G('tx18').value.length.toLocaleString('en-IN') + ' / 50,000');
  G('l18').onclick = load; G('g18').onclick = gen;
}
if (document.readyState == 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
