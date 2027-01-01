// 🪶 हल्की आवाज़ worker: Pyodide (Hindi text frontend, MIT) + onnxruntime-web + Indic Tiny TTS Hindi (CC-BY-4.0).
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs';
import {loadPyodide} from 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs';
import {TinyEngine,makeRng} from './core.js?v=1';
ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;
const REPO='https://huggingface.co/sulabhkatiyar/indic-tiny-tts-hindi/resolve/0ec944736087f6815201c3efc6403e58b24ae091/';
const FILES=[['text_encoder',17695838],['flow_decoder',19169253],['vocoder',54150036]];
let E=null,FR=null,ready=null;
const post=(o,t)=>self.postMessage(o,t||[]);
async function fetchCached(url,size,onp){let cache=null;try{cache=await caches.open('awaaz-tiny-v1');const hit=await cache.match(url);if(hit)return new Uint8Array(await hit.arrayBuffer())}catch(e){}
 const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);const rd=r.body.getReader(),chunks=[];let got=0;
 for(;;){const {done,value}=await rd.read();if(done)break;chunks.push(value);got+=value.length;onp(value.length)}
 const buf=new Uint8Array(got);let o=0;for(const c of chunks){buf.set(c,o);o+=c.length}
 try{if(cache)await cache.put(url,new Response(buf.slice(),{headers:{'content-type':'application/octet-stream'}}))}catch(e){}return buf}
async function init(){
 const total=FILES.reduce((a,f)=>a+f[1],0);let done=0;const onp=n=>{done+=n;post({t:'p',p:Math.min(99,Math.round(done*100/total))})};
 const pyP=(async()=>{const py=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'});
  const z=new Uint8Array(await (await fetch('./front.zip?v=1')).arrayBuffer());py.unpackArchive(z,'zip',{extractDir:'/home/pyodide/itt'});
  py.runPython("import sys;sys.path.insert(0,'/home/pyodide/itt');import itt_front");return py})();
 const cfgText=await (await fetch('./config.json?v=1')).text(),cfg=JSON.parse(cfgText);
 const S={};await Promise.all(FILES.map(async([g,sz])=>{const b=await fetchCached(REPO+'onnx/'+g+'.onnx',sz,onp);S[g]=await ort.InferenceSession.create(b,{executionProviders:['wasm'],graphOptimizationLevel:'all'})}));
 const py=await pyP;FR=py.globals.get('itt_front');FR.init(cfgText);E=new TinyEngine(ort,S,cfg);post({t:'ready'})}
function i16(f){const o=new Int16Array(f.length);for(let i=0;i<f.length;i++){const x=f[i];o[i]=x<0?x*32768:x*32767}return o}
function trim(x){let s=0,e=x.length-1;while(s<e&&Math.abs(x[s])<250)s++;while(e>s&&Math.abs(x[e])<250)e--;return x.slice(Math.max(0,s-480),Math.min(x.length,e+1200))}
self.onmessage=async ev=>{const m=ev.data;try{
 if(!ready)ready=init();await ready;if(m.t!=='gen')return;
 const paras=JSON.parse(FR.run(m.text)),tot=paras.reduce((a,p)=>a+p.length,0),sr=24000,pz=Math.round(sr*m.pause),rng=makeRng(m.seed||1);let k=0;
 if(!tot){post({t:'err',e:'empty'});return}
 for(let pi=0;pi<paras.length;pi++){for(const ids of paras[pi]){const w=await E.chunk(ids,m.voice,m.speed,rng);k++;
   const parts=[];if(w)parts.push(trim(i16(w)));parts.push(new Int16Array(pz));post({t:'c',k,tot,parts},parts.map(p=>p.buffer))}
  if(pi<paras.length-1){const g=new Int16Array(pz);post({t:'c',k,tot,parts:[g]},[g.buffer])}}
 post({t:'done'})}catch(e){post({t:'err',e:String(e&&e.message||e)})}};
