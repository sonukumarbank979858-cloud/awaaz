// Indic Tiny TTS (Hindi) browser/Node engine — port of indic_tiny_tts/export/onnx_infer.py (MIT, Sulabh Katiyar).
// Model weights: sulabhkatiyar/indic-tiny-tts-hindi, CC-BY-4.0 (trained on AI4Bharat Rasa, CC-BY-4.0); vocoder: Vocos (MIT).
export function makeRng(seed){let s=(seed>>>0)||0x9e3779b9;const u=()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 let spare=null;return()=>{if(spare!==null){const v=spare;spare=null;return v}let a=0,b=0;while(a<=1e-12)a=u();b=u();const r=Math.sqrt(-2*Math.log(a));spare=r*Math.sin(2*Math.PI*b);return r*Math.cos(2*Math.PI*b)}}
function fftInPlace(re,im,inv){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let len=2;len<=n;len<<=1){const ang=2*Math.PI/len*(inv?1:-1),wr=Math.cos(ang),wi=Math.sin(ang);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const a=i+k,b=a+len/2,xr=re[b]*cr-im[b]*ci,xi=re[b]*ci+im[b]*cr;re[b]=re[a]-xr;im[b]=im[a]-xi;re[a]+=xr;im[a]+=xi;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
export function istft(real,imag,F,T,nfft,hop){// real/imag: Float32Array [F*T] row-major [F][T]
 const win=new Float64Array(nfft);for(let i=0;i<nfft;i++)win[i]=0.5-0.5*Math.cos(2*Math.PI*i/nfft);
 const total=nfft+hop*(T-1),y=new Float64Array(total),env=new Float64Array(total),re=new Float64Array(nfft),im=new Float64Array(nfft);
 for(let t=0;t<T;t++){for(let k=0;k<F;k++){re[k]=real[k*T+t];im[k]=imag[k*T+t]}for(let k=1;k<F-1;k++){re[nfft-k]=re[k];im[nfft-k]=-im[k]}im[0]=0;im[F-1]=0;
  fftInPlace(re,im,true);const o=t*hop;for(let i=0;i<nfft;i++){y[o+i]+=re[i]/nfft*win[i];env[o+i]+=win[i]*win[i]}}
 const pad=nfft>>1,n=total-2*pad,out=new Float32Array(n);for(let i=0;i<n;i++){const e=env[i+pad];out[i]=e>1e-11?y[i+pad]/e:0}return out}
export class TinyEngine{
 constructor(ort,sessions,cfg){this.ort=ort;this.s=sessions;this.cfg=cfg;this.sr=cfg.sample_rate;const sy=cfg.synthesis;this.nt=sy.n_timesteps;this.temp=sy.temperature;
  this.mean=cfg.mel_stats[0];this.std=cfg.mel_stats[1];this.lang=cfg.ids.language;this.spk=cfg.ids.speakers;this.style=cfg.ids.styles[sy.style];this.voices=cfg.voices}
 async chunk(ids,voice,speed,rng){const O=this.ort;
  const spk=this.voices[voice],ls=(this.cfg.synthesis.length_scale[spk]||1)/speed;
  const enc=await this.s.text_encoder.run({tokens:new O.Tensor('int64',BigInt64Array.from(ids.map(BigInt)),[1,ids.length]),token_lengths:new O.Tensor('int64',BigInt64Array.from([BigInt(ids.length)]),[1]),
   language:new O.Tensor('int64',BigInt64Array.from([BigInt(this.lang)]),[1]),speaker:new O.Tensor('int64',BigInt64Array.from([BigInt(this.spk[spk])]),[1]),style:new O.Tensor('int64',BigInt64Array.from([BigInt(this.style)]),[1])});
  const mux=enc.mu_x.data,logw=enc.logw.data,cond=enc.cond,Tx=ids.length,C=100;
  const w=new Float32Array(Tx);let sum=0;for(let i=0;i<Tx;i++){w[i]=Math.fround(Math.ceil(Math.exp(logw[i]))*ls);sum+=w[i]}
  const yl=Math.floor(Math.max(sum,1)),yp=Math.ceil(yl/2)*2;if(yl<2)return null;
  const cum=new Float64Array(Tx);let c=0;for(let i=0;i<Tx;i++){c+=w[i];cum[i]=Math.fround(c)}
  const mu=new Float32Array(C*yp),mask=new Float32Array(yp);let tok=0;
  for(let j=0;j<yp;j++){while(tok<Tx&&cum[tok]<=j)tok++;if(tok<Tx&&j<yl){mask[j]=1;for(let k=0;k<C;k++)mu[k*yp+j]=mux[k*Tx+tok]}}
  let x=new Float32Array(C*yp);for(let i=0;i<x.length;i++)x[i]=rng()*this.temp;
  const dt=1/this.nt,muT=new O.Tensor('float32',mu,[1,C,yp]),mT=new O.Tensor('float32',mask,[1,1,yp]);
  for(let st=0;st<this.nt;st++){const v=(await this.s.flow_decoder.run({x:new O.Tensor('float32',x,[1,C,yp]),mask:mT,mu:muT,t:new O.Tensor('float32',Float32Array.from([st*dt]),[1]),cond})).v.data;
   const nx=new Float32Array(x.length);for(let i=0;i<x.length;i++)nx[i]=x[i]+dt*v[i];x=nx}
  const mel=new Float32Array(C*yl);for(let k=0;k<C;k++)for(let j=0;j<yl;j++)mel[k*yl+j]=x[k*yp+j]*this.std+this.mean;
  const vo=await this.s.vocoder.run({mel:new O.Tensor('float32',mel,[1,C,yl])});const F=vo.real.dims[1],T=vo.real.dims[2];
  const wav=istft(vo.real.data,vo.imag.data,F,T,1024,256);for(let i=0;i<wav.length;i++)wav[i]=Math.max(-1,Math.min(1,wav[i]));return wav}
}
