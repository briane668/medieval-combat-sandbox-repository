// Every sound is made on the spot from noise and a few ringing tones, so there are no files to load.
// A layer: noise {n:[filter,from Hz,to Hz,Q]} or a tone {f:[from Hz,to Hz]}, v loudness, d seconds, a attack, at start.
const steel=(base,v,d)=>[1,1.47,2.09,2.76,3.61].map((k,i)=>({f:[base*k*1.004,base*k],v:v/(1+i*.7),d:d/(1+i*.45),a:.001}));
const SOUNDS={
 flesh:[{n:['lowpass',1900,260,.7],v:.9,d:.11,a:.002},{f:[135,48],v:.85,d:.15,a:.002},{n:['bandpass',900,420,1.6],v:.5,d:.17,a:.025,at:.03}],
 blunt:[{n:['lowpass',900,160,.7],v:.9,d:.13,a:.002},{f:[105,36],v:1.05,d:.22,a:.002},{n:['bandpass',1500,700,2],v:.35,d:.05,a:.001}],
 plate:[{n:['highpass',2600,1800,.7],v:.4,d:.06,a:.001},{f:[150,60],v:.7,d:.13,a:.002},...steel(540,.24,.3)],
 block:[{n:['highpass',3200,2400,.7],v:.5,d:.045,a:.001},{f:[210,110],v:.45,d:.08,a:.001},...steel(820,.25,.5)],
 parry:[{n:['highpass',4200,3000,.7],v:.5,d:.05,a:.001},{f:[190,80],v:.5,d:.12,a:.001},...steel(1270,.25,1.1)],
 cut:[{n:['bandpass',2600,500,.9],v:.9,d:.16,a:.003},{n:['bandpass',700,260,1.4],v:.9,d:.30,a:.02,at:.05},{f:[120,40],v:.9,d:.2,a:.002}],
 crack:[{n:['bandpass',2300,1500,1.2],v:1.1,d:.035,a:.001},{n:['bandpass',1500,800,1.5],v:.9,d:.06,a:.001,at:.045},{f:[170,45],v:.9,d:.18,a:.001}],
 fall:[{n:['lowpass',420,90,.7],v:.9,d:.24,a:.004},{f:[72,32],v:1,d:.3,a:.004}],
 drop:[{n:['bandpass',1400,900,1],v:.45,d:.04,a:.001},...steel(430,.13,.22),...steel(470,.07,.18).map(l=>({...l,at:.11}))],
 finish:[{f:[64,27],v:1.1,d:.9,a:.004},{n:['lowpass',300,60,.7],v:.55,d:.7,a:.01}]
};
export const SOUND_NAMES=Object.keys(SOUNDS);
/** Put one sound into an audio graph. Also works offline, for the tests. */
export function lay(ctx,out,noise,layers,when,{gain=1,pitch=1}={}){
 for(const l of layers){
  const t=when+(l.at??0),g=ctx.createGain(),end=t+l.d;let src;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,l.v*gain),t+l.a);g.gain.exponentialRampToValueAtTime(.0001,end);
  if(l.n){
   const [type,from,to,q]=l.n,f=ctx.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from*pitch,t);
   if(l.mid){f.frequency.exponentialRampToValueAtTime(l.mid*pitch,t+l.a);f.frequency.exponentialRampToValueAtTime(to*pitch,end)}else f.frequency.exponentialRampToValueAtTime(to*pitch,end);
   src=ctx.createBufferSource();src.buffer=noise;src.loop=true;src.connect(f);f.connect(g);src.start(t,Math.random()*.5);
  }else{src=ctx.createOscillator();src.frequency.setValueAtTime(l.f[0]*pitch,t);src.frequency.exponentialRampToValueAtTime(l.f[1]*pitch,end);src.connect(g);src.start(t)}
  g.connect(out);src.stop(end+.02);
 }
}
export function noiseBuffer(ctx){const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
/** A weapon through the air: loudest when it is fastest. */
const whoosh=seconds=>[{n:['bandpass',260,320,1.1],mid:1050,v:1.3,d:seconds*.95,a:seconds*.58}];
export const layersOf=(name,o={})=>name==='whoosh'?whoosh(o.seconds??.4):SOUNDS[name];

export class Sound{
 constructor(){this.on=true;this.played={}}
 /** Browsers only allow sound after a click or a key. */
 wake(){
  const A=globalThis.AudioContext??globalThis.webkitAudioContext;if(!A)return;
  try{if(!this.ctx){const c=this.ctx=new A,limit=c.createDynamicsCompressor();limit.threshold.value=-14;limit.ratio.value=6;limit.attack.value=.002;limit.release.value=.12;this.out=c.createGain();this.out.gain.value=.5;this.out.connect(limit);limit.connect(c.destination);this.noise=noiseBuffer(c)}
   if(this.ctx.state==='suspended')this.ctx.resume()?.catch?.(()=>{})}catch{this.ctx=null}
 }
 /** pan: -1 left .. 1 right */
 play(name,{gain=1,pitch=1,pan=0,seconds}={}){
  this.played[name]=(this.played[name]??0)+1;const c=this.ctx;if(!this.on||!c||c.state!=='running')return;
  const p=c.createStereoPanner?.();let out=this.out;if(p){p.pan.value=Math.max(-.7,Math.min(.7,pan));p.connect(out);out=p}
  lay(c,out,this.noise,layersOf(name,{seconds}),c.currentTime,{gain,pitch:pitch*(.95+Math.random()*.1)});
 }
}
