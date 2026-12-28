/* Inaya (Indus-Pocket-TTS) tab for smartawaaz.me - free, own server, no limit */
(function(){
const G=id=>document.getElementById(id);
function boot(){
const b2=G('tb2');if(!b2||G('tb17'))return;
const b=document.createElement('button');b.id='tb17';b.textContent='🌸 इनाया (असीमित)';b2.parentNode.insertBefore(b,b2);
const s=document.createElement('section');s.id='t17';s.hidden=true;
s.innerHTML='<div class="card"><p class="small">🌸 <b>इनाया</b> (Indus-Pocket-TTS) — साफ़ हिंदी/हिंग्लिश महिला आवाज़ · रकम, तारीख, OTP अपने-आप सही पढ़ती है · हमारे अपने सर्वर पर बनती है · <b>पूरी तरह मुफ़्त, कोई सीमा नहीं, कोई PIN नहीं</b> (CC-BY-4.0)। बनते समय पेज खुला रखें।</p>'+
'<textarea id="tx17" maxlength="100000" placeholder="यहाँ हिंदी या हिंग्लिश टेक्स्ट लिखें या पेस्ट करें…"></textarea><div class="cnt"><span id="n17">0 / 1,00,000</span></div>'+
'<button class="go" id="g17">🌸 इनाया की आवाज़ में बनाएँ</button><div class="msg" id="m17">सर्वर देख रहे हैं…</div>'+
'<audio id="a17" controls hidden></audio><a class="dl" id="d17" download="inaya.mp3">⬇️ पूरा MP3 डाउनलोड</a></div>';
const t1=G('t1');t1.parentNode.insertBefore(s,t1);
b.onclick=()=>{document.querySelectorAll('section[id^="t"]').forEach(x=>{if(/^t\d+$/.test(x.id))x.hidden=x.id!='t17'});
document.querySelectorAll('button[id^="tb"]').forEach(x=>{if(/^tb\d+$/.test(x.id))x.className=x.id=='tb17'?'on':''});if(!window.F17){window.F17=1;find()}};
document.querySelectorAll('button[id^="tb"]').forEach(x=>{if(x.id!='tb17')x.addEventListener('click',()=>{s.hidden=true;b.className=''})});
G('tx17').oninput=()=>G('n17').textContent=G('tx17').value.length.toLocaleString('en-IN')+' / 1,00,000';
G('g17').onclick=gen;
}
let IV=null;const T='https://ntfy.sh/awaaz-inaya-7f3c91d2a4/json?poll=1&since=2h';
async function find(){IV=null;try{const r=await fetch(T);const ls=(await r.text()).trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)).filter(x=>x.event=='message');
for(const x of ls.reverse()){try{const d=JSON.parse(x.message);if(d.url&&d.until*1000>Date.now()){const h=await fetch(d.url+'/health');if(h.ok){IV=d.url;break}}}catch(e){}}}catch(e){}
G('m17').innerHTML=IV?'✅ सर्वर तैयार है':'<span class="err">सर्वर अभी बंद है, कुछ मिनट बाद पेज फिर खोलें।</span>';return IV}
function split(t){const s=t.replace(/\s+/g,' ').match(/[^।!?.]+[।!?.]*/g)||[];const out=[];let c='';
for(let x of s){x=x.trim();if(!x)continue;while(x.length>400){out.push(x.slice(0,400));x=x.slice(400)}if((c+' '+x).length>400){if(c)out.push(c);c=x}else c=c?c+' '+x:x}if(c)out.push(c);return out}
function lame(){return new Promise((ok,no)=>{if(window.lamejs)return ok();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function gen(){const t=G('tx17').value.trim();if(!t){G('m17').innerHTML='<span class="err">पहले टेक्स्ट लिखें।</span>';return}
G('g17').disabled=true;G('d17').style.display='none';G('a17').hidden=true;
if(!IV&&!(await find())){G('g17').disabled=false;return}
const parts=split(t),pcm=[];let sr=24000;const t0=Date.now();
for(let k=0;k<parts.length;k++){G('m17').textContent='बन रहा है… '+(k+1)+'/'+parts.length;let ok=false,er='';
for(let a=0;a<4&&!ok;a++){if(a)await new Promise(z=>setTimeout(z,3000*a));
try{const r=await fetch(IV+'/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:parts[k]})});
if(r.ok){const buf=await r.arrayBuffer();sr=new DataView(buf).getUint32(24,true);pcm.push(new Int16Array(buf.slice(44)));ok=true}
else er=(await r.json().catch(()=>({}))).error||('सर्वर '+r.status)}catch(e){er='कनेक्शन टूटा';await find();if(!IV)break}}
if(!ok){G('m17').innerHTML='<span class="err">भाग '+(k+1)+' नहीं बना ('+er+')। फिर से दबाएँ।</span>';G('g17').disabled=false;return}}
const n=pcm.reduce((s,a)=>s+a.length,0),all=new Int16Array(n);let o=0;for(const a of pcm){all.set(a,o);o+=a.length}
let blob,ext='mp3';
try{await lame();const enc=new lamejs.Mp3Encoder(1,sr,64),mp=[];for(let i=0;i<all.length;i+=1152){const m=enc.encodeBuffer(all.subarray(i,i+1152));if(m.length)mp.push(new Uint8Array(m))}const f=enc.flush();if(f.length)mp.push(new Uint8Array(f));blob=new Blob(mp,{type:'audio/mpeg'})}
catch(e){ext='wav';const h=new ArrayBuffer(44),v=new DataView(h),w=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);blob=new Blob([h,all],{type:'audio/wav'})}
const u=URL.createObjectURL(blob);G('a17').src=u;G('a17').hidden=false;G('d17').href=u;G('d17').download='inaya-'+new Date().toISOString().slice(0,10)+'.'+ext;G('d17').style.display='block';
G('m17').textContent='✅ तैयार! '+Math.round(n/sr)+' सेकंड ऑडियो · '+Math.round((Date.now()-t0)/1000)+' सेकंड में बना';G('g17').disabled=false}
if(document.readyState=='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
