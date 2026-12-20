// Murli V1.5 (ViuAI, Apache-2.0) in-browser pipeline for smartawaaz.me
export function makeEncoder(T){
  const tid=T.token_to_id,C=T.hi_consonants,IV=T.hi_indep_vowels,M=T.hi_matras,VN=T.varga_nasal;
  const HAL='\u094D',NUK='\u093C',MV=new Set(Object.values(M)),IVV=new Set(Object.values(IV));
  const vow=q=>q==='ə@'||MV.has(q)||IVV.has(q)||q==='ə'||q==='aː';
  function word(w){
    w=w.normalize('NFC');const ch=[...w],n=ch.length;let ph=[],i=0;
    while(i<n){let c=ch[i];
      if(i+1<n&&ch[i+1]===NUK&&C[c+NUK]){c=c+NUK;i++}
      if(C[c]){ph.push(...C[c]);const j=i+1;
        if(j<n&&M[ch[j]]){ph.push(M[ch[j]]);i=j+1;continue}
        if(j<n&&ch[j]===HAL){i=j+1;continue}
        ph.push('ə@');i=j;continue}
      if(IV[c]){ph.push(IV[c]);i++;continue}
      if(c==='ं'||c==='ँ'){const nx=i+1<n?ch[i+1]:'';ph.push(c==='ं'&&VN[nx]?VN[nx]:'\u0303');i++;continue}
      if(c==='ः'){ph.push('ɦ');i++;continue}
      i++}
    if(ph.length>2&&ph[ph.length-1]==='ə@')ph.pop();
    const out=[];
    for(let k=0;k<ph.length;k++){const p=ph[k];
      if(p==='ə@'){if(k>0&&k<ph.length-2&&vow(k>=2?ph[k-2]:'x')&&!vow(ph[k+1])&&vow(ph[k+2]))continue;out.push('ə')}
      else out.push(p)}
    return out}
  return function encode(text){
    const ids=[tid['<bos>'],tid['<hi>']];
    const toks=text.match(/[\u0900-\u0963\u0966-\u097F]+|[\u0964,.!?;:]/g)||[];
    for(const t of toks){
      if(/^[\u0964,.!?;:]$/.test(t)){ids.push(tid['<brk>']);continue}
      if(ids.length>2&&ids[ids.length-1]!==tid['<brk>'])ids.push(tid['<sp>']);
      for(const p of word(t)){if(p in tid)ids.push(tid[p]);else for(const q of [...p])ids.push(tid[q]??3)}}
    ids.push(tid['<eos>']);return ids}
}
function randn(n,seed){let s=seed>>>0||1;const r=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return (s+0.5)/4294967296};
  const o=new Float32Array(n);for(let i=0;i<n;i+=2){const u=r(),v=r(),m=Math.sqrt(-2*Math.log(u));o[i]=m*Math.cos(2*Math.PI*v);if(i+1<n)o[i+1]=m*Math.sin(2*Math.PI*v)}return o}
export async function synth(ort,S,T,ids,{steps=16,cfg=1.3,temp=0.9,speed=0.92,emo=0,sway=-1,seed=7}={}){
  const tk=new ort.Tensor('int64',BigInt64Array.from(ids.map(BigInt)),[1,ids.length]);
  const fo=await S.F.run({token_ids:tk,emotion_id:new ort.Tensor('int64',BigInt64Array.from([BigInt(emo)]),[1]),speed:new ort.Tensor('float32',Float32Array.from([speed]),[1])});
  const cond=fo.cond,dims=fo.prior_mel.dims,L=dims[2],N=100*L,CN=cond.data.length;
  const x=randn(N,seed);for(let i=0;i<N;i++)x[i]*=temp;
  const cb=new Float32Array(CN*2);cb.set(cond.data,0);
  const tt=[];for(let k=0;k<=steps;k++){const u=k/steps;tt.push(u+sway*(Math.cos(Math.PI/2*u)-1+u))}
  for(let k=0;k<steps;k++){const dt=tt[k+1]-tt[k];let v;
    if(cfg!==1){const xb=new Float32Array(N*2);xb.set(x,0);xb.set(x,N);
      const r=await S.S.run({x:new ort.Tensor('float32',xb,[2,100,L]),t:new ort.Tensor('float32',Float32Array.from([tt[k],tt[k]]),[2]),cond:new ort.Tensor('float32',cb,[2,cond.dims[1],L])});
      const d=r.velocity.data;for(let i=0;i<N;i++){const vu=d[N+i];x[i]+=dt*(vu+cfg*(d[i]-vu))}}
    else{const r=await S.S.run({x:new ort.Tensor('float32',x,[1,100,L]),t:new ort.Tensor('float32',Float32Array.from([tt[k]]),[1]),cond});
      const d=r.velocity.data;for(let i=0;i<N;i++)x[i]+=dt*d[i]}}
  for(let i=0;i<N;i++)x[i]=x[i]*T.mel_std+T.mel_mean;
  const a=await S.V.run({mel:new ort.Tensor('float32',x,[1,100,L])});return Float32Array.from(a.audio.data)}
export function chunks(text,max=180){
  const s=text.replace(/\s+/g,' ').split(/(?<=[\u0964.!?])\s*/).filter(z=>z.trim());const out=[];
  for(const p of s){if(p.length<=max){out.push(p);continue}let cur='';for(const w of p.split(/(?<=,)\s*|\s+/)){if((cur+' '+w).length>max&&cur){out.push(cur);cur=w}else cur=cur?cur+' '+w:w}if(cur)out.push(cur)}
  return out}
