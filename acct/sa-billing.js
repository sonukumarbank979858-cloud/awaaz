// smartawaaz.me account + plans (Google login, free minutes, Razorpay)
(()=>{const FN='https://rypdlwistramwltrekgt.supabase.co/functions/v1/sa';
const call=(a,o={})=>fetch(FN,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:a,token:localStorage.sa_tok,...o})}).then(async r=>{const d=await r.json().catch(()=>({}));if(r.status==401&&a!=='login'){delete localStorage.sa_tok;ME=null;draw()}if(!r.ok)throw d.error||'गड़बड़';return d});
let C=null,ME=null,LASTCLICK={},SEEN=new Set();
const css=`#sab{max-width:900px;margin:10px auto 0;padding:10px 14px;border-radius:14px;background:#fff;box-shadow:0 2px 10px #0001;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px}
#sab img{width:30px;height:30px;border-radius:50%}#sab .g{flex:1;min-width:180px}#sab .bar{height:6px;background:#eee;border-radius:3px;margin-top:4px;overflow:hidden}#sab .bar i{display:block;height:100%;background:linear-gradient(90deg,#7c3aed,#db2777)}
.sab-btn{border:0;border-radius:10px;padding:8px 14px;color:#fff;background:linear-gradient(90deg,#7c3aed,#db2777);font-weight:600;cursor:pointer}.sab-out{background:#eee;color:#333}
#sam{position:fixed;inset:0;background:#0007;display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px}#sam .box{background:#fff;border-radius:16px;max-width:440px;width:100%;padding:18px;font-size:15px}
#sam .pl{border:2px solid #eee;border-radius:12px;padding:12px;margin:10px 0;display:flex;justify-content:space-between;align-items:center;gap:8px}#sam .pl b{font-size:20px}`;
function el(h){const d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');const fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function draw(){let b=document.getElementById('sab');if(!b){b=el('<div id="sab"></div>');const h=document.querySelector('header');(h&&h.parentNode?h.parentNode.insertBefore(b,h.nextSibling):document.body.prepend(b))}
 if(!ME){b.innerHTML='<div class="g">🔐 <b>Google से लॉगिन करें</b> — हर महीने '+C.free_minutes+' मिनट ऑडियो मुफ़्त · <a href="/pro.html">⭐ Premium प्लान देखें</a></div><div id="sab-g"></div>';gbtn(document.getElementById('sab-g'));return}
 const pct=Math.min(100,ME.used*100/ME.limit),until=ME.plan_until?new Date(ME.plan_until).toLocaleDateString('hi-IN'):'';
 b.innerHTML=(ME.picture?'<img src="'+esc(ME.picture)+'" alt="">':'')+'<div class="g"><b>'+(ME.name||ME.email)+'</b><br>'+(ME.pro?'⭐ Pro — असीमित ('+until+' तक)':'मुफ़्त: '+fmt(ME.used)+' / '+fmt(ME.limit)+' मिनट इस महीने<div class="bar"><i style="width:'+pct+'%"></i></div>')+'</div>'+(ME.pro?'':'<button class="sab-btn" id="sab-up">⭐ Pro लें</button>')+'<button class="sab-btn sab-out" id="sab-lo">लॉगआउट</button>';
 const u=document.getElementById('sab-up');if(u)u.onclick=()=>location.href='/pro.html';document.getElementById('sab-lo').onclick=()=>{delete localStorage.sa_tok;ME=null;draw()}}
function gis(){return window.google?.accounts?.id?Promise.resolve():new Promise(ok=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;document.head.appendChild(s)})}
async function gbtn(box){await gis();google.accounts.id.initialize({client_id:C.google_client_id,callback:async r=>{try{const d=await call('login',{credential:r.credential});localStorage.sa_tok=d.token;ME=d.me;draw();closeM()}catch(e){alert(e)}}});google.accounts.id.renderButton(box,{theme:'filled_blue',size:'large',text:'signin_with',shape:'pill'})}
function closeM(){document.getElementById('sam')?.remove()}
function modal(h){closeM();const m=el('<div id="sam"><div class="box">'+h+'<p style="text-align:center;margin:10px 0 0"><a href="#" id="sam-x">बंद करें</a></p></div></div>');document.body.appendChild(m);m.querySelector('#sam-x').onclick=e=>{e.preventDefault();closeM()};m.onclick=e=>{if(e.target===m)closeM()};return m}
function needLogin(){const m=modal('<h3 style="margin:0 0 8px">पहले लॉगिन करें</h3><p>ऑडियो बनाने के लिए Google से लॉगिन करें। हर महीने '+C.free_minutes+' मिनट मुफ़्त।</p><div id="sam-g"></div>');gbtn(m.querySelector('#sam-g'))}
function plans(){const lim=ME&&!ME.pro&&ME.used>=ME.limit;const m=modal('<h3 style="margin:0 0 6px">'+(lim?'इस महीने के मुफ़्त '+C.free_minutes+' मिनट पूरे हो गए':'⭐ Pro लें — असीमित ऑडियो')+'</h3><p style="margin:0;font-size:14px">Pro में सभी असीमित आवाज़ों से जितना चाहें उतना ऑडियो बनाएँ।</p>'
 +'<div class="pl"><div>📅 <b>₹'+C.price_month+'</b> / महीना</div><button class="sab-btn" data-p="month">लें</button></div>'
 +'<div class="pl"><div>🗓️ <b>₹'+C.price_year+'</b> / साल<br><small>सिर्फ़ ₹'+Math.round(C.price_year/12)+' महीना</small></div><button class="sab-btn" data-p="year">लें</button></div><p id="sam-m" style="font-size:13px"></p><p style="font-size:13px;margin:0"><a href="/pro.html">पूरा Premium पेज खोलें →</a></p>');
 m.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>buy(b.dataset.p,m))}
async function buy(plan,m){const msg=m.querySelector('#sam-m');try{msg.textContent='पेमेंट खुल रहा है…';
 if(!window.Razorpay)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
 const o=await call('order',{plan});msg.textContent='';
 new Razorpay({key:o.key_id,amount:o.amount,currency:'INR',order_id:o.order_id,name:'SmartAwaaz',description:plan==='year'?'Pro — 1 साल':'Pro — 1 महीना',prefill:{email:ME?.email||''},theme:{color:'#7c3aed'},
  handler:async r=>{try{const d=await call('verify',r);ME=d.me;draw();modal('<h3>✅ Pro चालू हो गया!</h3><p>अब असीमित ऑडियो बनाइए।</p>')}catch(e){alert(e)}}}).open()}catch(e){msg.textContent='❌ '+e}}
function gated(btn){const s=btn.closest('section[id^="t"]');if(!s)return null;if(s.querySelector('input[type=password],[id*="pin" i]'))return null;
 const t=(btn.textContent||'').trim();if(!/बनाएँ|Speak/.test(t)||/नमूना|सुनें/.test(t))return null;return s}
document.addEventListener('click',e=>{if(!C||!C.google_client_id)return;const b=e.target.closest&&e.target.closest('button');if(!b)return;const s=gated(b);if(!s)return;
 if(!ME){e.preventDefault();e.stopImmediatePropagation();needLogin();return}
 if(!ME.pro&&ME.used>=ME.limit){e.preventDefault();e.stopImmediatePropagation();plans();return}
 LASTCLICK[s.id]=Date.now()},true);
document.addEventListener('loadedmetadata',e=>{const a=e.target;if(!C||!ME||ME.pro||!(a instanceof HTMLMediaElement))return;const src=a.currentSrc||a.src;if(!src||!src.startsWith('blob:')||SEEN.has(src))return;
 const s=a.closest('section[id^="t"]');if(!s||!LASTCLICK[s.id]||Date.now()-LASTCLICK[s.id]>3600e3)return;SEEN.add(src);const d=a.duration;if(!isFinite(d)||d<=0)return;
 call('use',{seconds:d}).then(r=>{ME=r.me;draw()}).catch(()=>{})},true);
(async()=>{try{C=await call('config')}catch(e){return}if(!C.google_client_id)return;
 if(localStorage.sa_tok){try{ME=(await call('me')).me}catch(e){}}draw()})();})();
