
// आवाज़ें 140+ (t3) — 2026-12-21: Supertonic se hata kar yahan; pehle Supertonic (t9): PIN se bina login (Sonu) — PIN sahi hone par hi login-gate hat-ta hai
(()=>{const s=document.getElementById('t3'),g=document.getElementById('g3');if(!s||!g)return;
 const w=document.createElement('div');w.innerHTML='<label style="display:block;margin-top:10px">PIN (सोनू वाला, बिना लॉगिन के लिए)</label><input id="sa9code" type="tel" autocomplete="off" placeholder="PIN" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #d9cff5;font-size:16px;-webkit-text-security:disc"><small id="sa9m"></small>';
 g.parentNode.insertBefore(w,g);const inp=document.getElementById('sa9code'),m=document.getElementById('sa9m');
 const set=ok=>{let k=document.getElementById('pin9ok');if(ok&&!k){k=document.createElement('span');k.id='pin9ok';k.hidden=true;s.appendChild(k)}if(!ok&&k)k.remove()};
 const chk=async()=>{const p=inp.value.trim();set(false);if(!p){m.textContent='';return}
  try{const r=await fetch('https://rypdlwistramwltrekgt.supabase.co/functions/v1/chirp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'status',pin:p})});
   if(r.ok){set(true);localStorage.pin=p;m.textContent='✅ PIN सही — बिना लॉगिन बनेगा'}else m.textContent='❌ PIN ग़लत है'}catch(e){m.textContent='PIN जाँच नहीं पाई'}};
 inp.value=localStorage.pin||'';let tm;inp.oninput=()=>{set(false);clearTimeout(tm);tm=setTimeout(chk,500)};chk()})();
