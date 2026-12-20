// Native smartawaaz UI for Oomni Mithi (Apache-2.0) workers
const HN={satvik:'सात्विक',charvi:'चार्वी',anirban:'अनिर्बान',ahana:'अहाना',nakul:'नकुल',vaidehi:'वैदेही',vasant:'वसंत',malini:'मालिनी',siddhant:'सिद्धांत',jahnavi:'जाह्नवी'};
const MALE=new Set(['satvik','anirban','nakul','vasant','siddhant']);
const LANG=[['hi','हिंदी'],['en','English'],['bn','বাংলা'],['gu','ગુજરાતી'],['kn','ಕನ್ನಡ'],['ml','മലയാളം'],['mr','मराठी'],['or','ଓଡ଼ିଆ'],['pa','ਪੰਜਾਬੀ'],['ta','தமிழ்'],['te','తెలుగు']];
function wav(a){const n=a.length,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,s)=>{for(let i=0;i<s.length;i++)b.setUint8(o+i,s.charCodeAt(i))};
 w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,24000,true);b.setUint32(28,48000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)b.setInt16(44+i*2,Math.max(-1,Math.min(1,a[i]))*32767,true);return new Blob([b],{type:'audio/wav'})}
async function mp3(a){if(!window.lamejs)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
 const e=new lamejs.Mp3Encoder(1,24000,128),i16=new Int16Array(a.length),out=[];for(let i=0;i<a.length;i++)i16[i]=Math.max(-1,Math.min(1,a[i]))*32767;
 for(let i=0;i<i16.length;i+=1152){const d=e.encodeBuffer(i16.subarray(i,i+1152));if(d.length)out.push(new Uint8Array(d))}const f=e.flush();if(f.length)out.push(new Uint8Array(f));return new Blob(out,{type:'audio/mpeg'})}
export function mount(box,{k,worker,base,voices,intro,size}){
 const q=s=>box.querySelector('#'+k+s);
 box.innerHTML=`<p style="margin:0 0 8px;font-size:13px">${intro}</p>
<textarea id="${k}t" rows="7" placeholder="यहाँ टेक्स्ट लिखें या पेस्ट करें…" style="width:100%;box-sizing:border-box"></textarea>
<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;margin:8px 0">
<label>आवाज़<select id="${k}v" style="width:100%">${voices.map(v=>`<option value="${v}">${MALE.has(v)?'👨':'👩'} ${HN[v]||v}</option>`).join('')}</select></label>
<label>भाषा<select id="${k}l" style="width:100%">${LANG.map(([c,n])=>`<option value="${c}">${n}</option>`).join('')}</select></label>
<label>रफ़्तार<select id="${k}s" style="width:100%"><option value="0.9">धीमी</option><option value="1" selected>सामान्य</option><option value="1.15">तेज़</option></select></label></div>
<button id="${k}b" style="width:100%">ऑडियो बनाएँ</button>
<p id="${k}m" style="font-size:13px;margin:8px 0"></p><audio id="${k}a" controls style="width:100%;display:none"></audio>
<div id="${k}d" style="display:none;margin-top:8px"><a id="${k}w" download="${k}.mp3">⬇ MP3 डाउनलोड</a> &nbsp; <a id="${k}x" download="${k}.wav">⬇ WAV</a></div>`;
 let W=null,ready=null,job=null,seq=0;
 function start(){if(ready)return ready;ready=new Promise((ok,no)=>{W=new Worker(worker,{type:'module'});
  W.onmessage=e=>{const m=e.data;
   if(m.type==='progress'){const p=m.total?Math.round(m.loaded*100/m.total):0;q('m').textContent=(m.stage.startsWith('Download')?'मॉडल डाउनलोड हो रहा है (पहली बार, '+size+')… ':'तैयार हो रहा है… ')+p+'%'}
   else if(m.type==='ready')ok();
   else if(m.type==='plan'&&job&&m.id===job.id){job.n=m.pieces}
   else if(m.type==='chunk'&&job&&m.id===job.id){job.parts.push(m.audio);q('m').textContent='बन रहा है… '+(m.piece+1)+'/'+(job.n||1)+' भाग'}
   else if(m.type==='done'&&job&&m.id===job.id){const j=job;job=null;j.ok()}
   else if(m.type==='error'){if(job&&(m.id===job.id||m.id==null)){const j=job;job=null;j.no(m.message)}else no(m.message)}};
  W.onerror=e=>no(e.message||'worker');W.postMessage({type:'init',base,threads:1})});return ready}
 q('b').onclick=async()=>{const t=q('t').value.trim();if(!t){q('m').textContent='पहले टेक्स्ट लिखें।';return}
  const b=q('b');b.disabled=true;q('a').style.display='none';q('d').style.display='none';const t0=performance.now();
  try{await start();const id=++seq;let parts;
   await new Promise((ok,no)=>{job={id,parts:[],ok:()=>{ok()},no,n:0};parts=job.parts;W.postMessage({type:'synth',id,text:t,lang:q('l').value,voice:q('v').value,opts:{speed:+q('s').value,writer_temp:0.7,pitch_shift:0.6,seed:42}})});
   const n=parts.reduce((x,y)=>x+y.length,0),a=new Float32Array(n);let p=0;for(const x of parts){a.set(x,p);p+=x.length}
   const u=URL.createObjectURL(wav(a));q('a').src=u;q('a').style.display='block';q('x').href=u;
   q('m').textContent='MP3 बन रहा है…';q('w').href=URL.createObjectURL(await mp3(a));q('d').style.display='block';
   q('m').textContent='✅ तैयार: '+(n/24000).toFixed(1)+' सेकंड ऑडियो, '+((performance.now()-t0)/1000).toFixed(0)+' सेकंड में बना।'}
  catch(e){q('m').textContent='❌ गड़बड़: '+(e&&e.message||e)}finally{b.disabled=false}};
}
