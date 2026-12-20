import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.mjs';
import {makeEncoder,synth,chunks} from './mcore.js?v=1';
ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;
const B='https://huggingface.co/ViuAI/Murli-V1.5/resolve/3eef76212bfee2c4e4ddcd314b6a0ebf09f67eaf/',VB='https://huggingface.co/ViuAI/Murli-V1.0/resolve/71c30da93b23bd1d98d646c1f14447dab8d66df4/';
const FILES=[[B+'murli_v15_frontend.onnx',51275954],[B+'murli_v15_cfm_step.onnx',51840440],[VB+'vocos_24khz.onnx',58366077]];
const CACHE='murli-v15-1',q=id=>document.getElementById(id);
const box=q('t15card');
box.innerHTML=`<p style="margin:0 0 8px">🪈 <b>मुरली</b> — कहानी/नैरेशन के लिए बनी साफ़ पुरुष हिंदी आवाज़। आपके फ़ोन/ब्राउज़र में ही बनती है, <b>कोई सीमा नहीं</b>, और YouTube पर इस्तेमाल के लिए कहीं क्रेडिट लिखने की ज़रूरत नहीं (Apache-2.0)। पहली बार ~155MB मॉडल डाउनलोड होगा (Wi-Fi बेहतर), फिर फ़ोन में सेव रहेगा।</p>
<textarea id="mt15" rows="7" placeholder="यहाँ हिंदी (देवनागरी) में टेक्स्ट लिखें…" style="width:100%;box-sizing:border-box"></textarea>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center">
<label>रफ़्तार <select id="ms15"><option value="1.05">धीमी</option><option value="0.92" selected>सामान्य</option><option value="0.8">तेज़</option></select></label>
<label>गुणवत्ता <select id="mq15"><option value="16" selected>बेहतरीन</option><option value="8">जल्दी</option></select></label></div>
<button id="mb15" style="width:100%">🪈 ऑडियो बनाएँ</button>
<p id="mm15" style="font-size:13px;margin:8px 0"></p><audio id="ma15" controls style="width:100%;display:none"></audio>
<div id="md15" style="display:none;gap:8px;margin-top:8px"><a id="mw15" download="murli.mp3">⬇ MP3</a> &nbsp; <a id="mx15" download="murli.wav">⬇ WAV</a></div>`;
let S=null,T=null,enc=null;
async function get(url,size,onp){let c=null;try{c=await caches.open(CACHE)}catch(e){}
 const hit=c&&await c.match(url);if(hit){onp(size);return new Uint8Array(await hit.arrayBuffer())}
 const r=await fetch(url);if(!r.ok)throw 'डाउनलोड नहीं हुआ ('+r.status+')';const rd=r.body.getReader(),parts=[];let got=0;
 for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onp(got)}
 const b=new Uint8Array(got);let p=0;for(const x of parts){b.set(x,p);p+=x.length}
 try{c&&await c.put(url,new Response(b))}catch(e){}return b}
async function load(){if(S)return;const tot=FILES.reduce((a,f)=>a+f[1],0),got=FILES.map(()=>0);
 const show=()=>q('mm15').textContent='मॉडल लोड हो रहा है… '+Math.round(got.reduce((a,b)=>a+b,0)*100/tot)+'%';
 T=await (await fetch(B+'tokenizer_v15.json')).json();enc=makeEncoder(T);
 const bufs=await Promise.all(FILES.map((f,i)=>get(f[0],f[1],n=>{got[i]=n;show()})));
 q('mm15').textContent='मॉडल तैयार किया जा रहा है…';const o={executionProviders:['wasm'],graphOptimizationLevel:'all'};
 S={F:await ort.InferenceSession.create(bufs[0],o),S:await ort.InferenceSession.create(bufs[1],o),V:await ort.InferenceSession.create(bufs[2],o)}}
function wav(a){const n=a.length,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,s)=>{for(let i=0;i<s.length;i++)b.setUint8(o+i,s.charCodeAt(i))};
 w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,24000,true);b.setUint32(28,48000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)b.setInt16(44+i*2,Math.max(-1,Math.min(1,a[i]))*32767,true);return new Blob([b],{type:'audio/wav'})}
async function mp3(a){if(!window.lamejs)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
 const e=new lamejs.Mp3Encoder(1,24000,128),i16=new Int16Array(a.length),out=[];for(let i=0;i<a.length;i++)i16[i]=Math.max(-1,Math.min(1,a[i]))*32767;
 for(let i=0;i<i16.length;i+=1152){const d=e.encodeBuffer(i16.subarray(i,i+1152));if(d.length)out.push(new Uint8Array(d))}const f=e.flush();if(f.length)out.push(new Uint8Array(f));return new Blob(out,{type:'audio/mpeg'})}
q('mb15').onclick=async()=>{const t=q('mt15').value.trim();if(!t){q('mm15').textContent='पहले टेक्स्ट लिखें।';return}
 const btn=q('mb15');btn.disabled=true;q('ma15').style.display='none';q('md15').style.display='none';
 try{await load();const cs=chunks(t),out=[],gap=new Float32Array(5280),t0=performance.now();
  const opt={speed:+q('ms15').value,steps:+q('mq15').value};
  for(let i=0;i<cs.length;i++){q('mm15').textContent='बन रहा है… '+(i+1)+'/'+cs.length+' भाग'+(cs.length>3?' · पेज खुला रखें':'');
   const ids=enc(cs[i]);if(ids.length<=4)continue;out.push(await synth(ort,S,T,ids,{...opt,seed:7+i}),gap)}
  const n=out.reduce((a,b)=>a+b.length,0),a=new Float32Array(n);let p=0;for(const x of out){a.set(x,p);p+=x.length}
  let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(a[i]));if(pk>0.95)for(let i=0;i<n;i++)a[i]*=0.95/pk;
  const w=wav(a),u=URL.createObjectURL(w);q('ma15').src=u;q('ma15').style.display='block';q('mx15').href=u;
  q('mm15').textContent='MP3 बन रहा है…';q('mw15').href=URL.createObjectURL(await mp3(a));q('md15').style.display='flex';
  q('mm15').textContent='✅ तैयार: '+(n/24000).toFixed(1)+' सेकंड ऑडियो, '+((performance.now()-t0)/1000).toFixed(0)+' सेकंड में बना।'}
 catch(e){console.error(e);q('mm15').textContent='❌ गड़बड़: '+(e&&e.message||e)}finally{btn.disabled=false}};
