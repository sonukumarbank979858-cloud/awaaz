// 🦢 Swan tab (t18): Swan 1.2 (MyJellyLabs, Apache-2.0) deep male Hindi voice on Kaggle GPU server (PIN). Server URL comes from ntfy.
(()=>{const $=id=>document.getElementById(id);const tabs=document.querySelector('.tabs');if(!tabs||$('t18'))return;
const TOPIC='awaaz-swan-8d41c6e2a97f',API='https://sonu-awaaz.vercel.app/api/libra';
const b=document.createElement('button');b.id='tb18';b.textContent='🦢 Swan पुरुष (असीमित)';tabs.appendChild(b);
const V=[['omar','ओमर — गंभीर पुरुष'],['bob','बॉब — कहानीकार पुरुष'],['jon','जॉन — साफ़ पुरुष'],['sam','सैम — पुरुष'],['nina','नीना — गर्म महिला'],['sofia','सोफ़िया — कोमल महिला'],['aliya','आलिया — भारी महिला'],['maya','माया — सहज महिला']];
const S=[['documentary','डॉक्यूमेंट्री'],['','सामान्य'],['calm','शांत'],['serious','गंभीर'],['warm','गर्मजोशी'],['cheerful','खुशमिज़ाज'],['dramatic','नाटकीय'],['tender','कोमल']];
const opt=a=>a.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('');
const st='width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #d9cff5;font-size:16px';
const sec=document.createElement('section');sec.id='t18';sec.hidden=true;
sec.innerHTML=`<div class="card"><p style="margin:0 0 8px;font-size:13px">🦢 <b>Swan 1.2</b> — गहरी, इंसानों जैसी पुरुष हिंदी आवाज़ (Kaggle GPU) · 1 मिनट ऑडियो लगभग 1 मिनट में · कोई अक्षर सीमा नहीं · मॉडल: Swan 1.2 by MyJellyLabs (Apache-2.0)। बना ऑडियो YouTube पर बिना क्रेडिट इस्तेमाल कर सकते हैं।</p>
<p id="s18" style="font-size:13px;margin:4px 0">सर्वर देख रहा हूँ…</p><button id="on18" style="display:none;margin:4px 0">▶ सर्वर चालू करें</button>
<textarea id="tx18" rows="8" style="${st}" placeholder="यहाँ हिंदी टेक्स्ट लिखें या पेस्ट करें"></textarea><small id="n18">0 अक्षर</small>
<div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap"><div style="flex:1;min-width:110px"><b style="font-size:13px">क्वालिटी</b><select id="sy18" style="width:100%"><option value="balanced">अच्छी (सामान्य)</option><option value="fast">तेज़</option><option value="studio">सबसे बढ़िया (धीमी)</option></select></div>
<div style="flex:1;min-width:90px"><b style="font-size:13px">रफ़्तार</b><select id="pc18" style="width:100%"><option value="">सामान्य</option><option value="slow">धीमी</option><option value="fast">तेज़</option></select></div></div>
<input id="pin18" type="password" inputmode="numeric" autocomplete="new-password" placeholder="PIN (सोनू वाला)" style="${st};margin:4px 0">
<button id="g18" class="go" style="width:100%">ऑडियो बनाएँ</button><div id="m18" style="margin:8px 0;font-size:14px"></div>
<audio id="a18" controls hidden style="width:100%"></audio><a id="d18" style="display:none;text-align:center;padding:12px;border-radius:10px;background:#16a34a;color:#fff;text-decoration:none;font-weight:700;margin-top:8px">⬇ MP3 डाउनलोड करें</a></div>`;
const last=[...document.querySelectorAll('section[id^="t"]')].pop();last.after(sec);
const g12=$('g12');if(g12)$('g18').className=g12.className;
let SV=null;
const show=on=>{document.querySelectorAll('section[id^="t"]').forEach(x=>{if(x!==sec)x.hidden=on||x.hidden});sec.hidden=!on;tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('on',on?x===b:x.classList.contains('on')&&x!==b));};
const ot=window.tab;window.tab=function(n){sec.hidden=true;b.classList.remove('on');return ot.apply(this,arguments)};
b.onclick=()=>{document.querySelectorAll('section[id^="t"]').forEach(x=>x.hidden=true);tabs.querySelectorAll('button').forEach(x=>x.classList.remove('on'));sec.hidden=false;b.classList.add('on');if(!SV)find()};
$('pin18').value=localStorage.pin||'';$('tx18').oninput=()=>$('n18').textContent=$('tx18').value.length.toLocaleString('en-IN')+' अक्षर';
async function find(){$('s18').textContent='सर्वर देख रहा हूँ…';SV=null;
 try{const ls=(await (await fetch(`https://ntfy.sh/${TOPIC}/json?poll=1&since=12h`)).text()).trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)).filter(x=>x.event=='message');
  for(const x of ls.reverse()){const d=JSON.parse(x.message);if(!d.url||d.until*1000<Date.now())break;try{const h=await fetch(d.url+'/health');if(h.ok){SV=d.url;break}}catch(e){}break}}catch(e){}
 if(SV){$('s18').textContent='🟢 सर्वर चालू है';$('on18').style.display='none'}else{$('s18').textContent='🔴 सर्वर बंद है। चालू करने पर 5-8 मिनट लगते हैं; 45 मिनट खाली रहने पर अपने-आप बंद हो जाता है।';$('on18').style.display='block'}return SV}
$('on18').onclick=async()=>{const p=$('pin18').value.trim();if(!p){$('m18').textContent='पहले PIN डालें।';return}localStorage.pin=p;$('on18').disabled=true;$('s18').textContent='चालू कर रहा हूँ…';
 try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','x-pin':p},body:JSON.stringify({action:'start',srv:'swan',pin:p})});const d=await r.json().catch(()=>({}));if(!r.ok)throw d.error||'चालू नहीं हुआ';
  $('s18').textContent='⏳ सर्वर चालू हो रहा है (5-8 मिनट)…';for(let i=0;i<40&&!SV;i++){await new Promise(z=>setTimeout(z,15000));await find();if(!SV)$('s18').textContent='⏳ सर्वर चालू हो रहा है… '+Math.round((i+1)/4)+' मिनट'}
  if(!SV)$('s18').textContent='सर्वर अभी नहीं मिला, थोड़ी देर बाद पेज रिफ़्रेश करें।'}catch(e){$('s18').textContent='❌ '+e}$('on18').disabled=false};
function split(t,n=600){const out=[];let cur='';t.replace(/\r/g,'').split(/\n+/).forEach(p=>{p=p.trim();if(!p)return;(p.match(/[^।.!?॥]+[।.!?॥]*/g)||[p]).forEach(s=>{s=s.trim();if(!s)return;if(cur&&(cur+' '+s).length>n){out.push(cur);cur=''}while(s.length>n){out.push(s.slice(0,n));s=s.slice(n)}cur=cur?cur+' '+s:s});cur+='\n'});if(cur.trim())out.push(cur.trim());return out}
$('g18').onclick=async()=>{const t=$('tx18').value.trim(),p=$('pin18').value.trim();if(!t)return $('m18').textContent='पहले टेक्स्ट लिखें।';if(!p)return $('m18').textContent='पहले PIN डालें।';localStorage.pin=p;
 if(!SV&&!(await find()))return $('m18').textContent='सर्वर बंद है, पहले "सर्वर चालू करें" दबाएँ।';
 $('g18').disabled=true;$('a18').hidden=true;$('d18').style.display='none';const parts=split(t),bufs=[];const t0=Date.now();let wl=null;try{wl=await navigator.wakeLock.request('screen')}catch(e){}
 try{let nx=0,done=0;const one=async i=>{let ok=0;
   for(let a=0;a<3&&!ok;a++){if(a)await new Promise(z=>setTimeout(z,3000*a));try{const r=await fetch(SV+'/tts',{method:'POST',headers:{'Content-Type':'application/json','x-pin':p},body:JSON.stringify({text:parts[i],mode:$('sy18').value,pace:$('pc18').value,pin:p})});
    if(r.status==403)throw 'STOP:गलत PIN';if(r.ok){bufs[i]=await r.arrayBuffer();ok=1}}catch(e){if(String(e).startsWith('STOP:'))throw e}}
   if(!ok)throw 'भाग '+(i+1)+' नहीं बना, सर्वर व्यस्त या बंद। दोबारा दबाएँ।';done++;$('m18').textContent=`बन रहा है… ${done}/${parts.length} भाग (${Math.round(done*100/parts.length)}%) · पेज खुला रखें`};
  $('m18').textContent=`बन रहा है… 0/${parts.length} भाग · पेज खुला रखें`;await Promise.all([0,1].map(async()=>{while(nx<parts.length)await one(nx++)}));
  const u=URL.createObjectURL(new Blob(bufs,{type:'audio/mpeg'}));$('a18').src=u;$('a18').hidden=false;$('d18').href=u;$('d18').download='awaaz-swan-'+new Date().toISOString().slice(0,10)+'.mp3';$('d18').style.display='block';
  $('m18').textContent=`✅ तैयार! ${parts.length} भाग · ${Math.round((Date.now()-t0)/1000)} सेकंड में बना`}catch(e){$('m18').innerHTML='<span class="err">'+String(e).replace('STOP:','')+'</span>'}
 try{wl&&wl.release()}catch(e){}$('g18').disabled=false};
})();
