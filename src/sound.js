// Recordings come from Castle Builder (assets/audio). The rest, and everything until they are loaded, is made on the spot
// from noise and a few ringing tones.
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

const TEARS=['flesh_tear_01','flesh_tear_02','flesh_tear_03'];
const SLASHES=['sword_slash_1','sword_slash_2','sword_slash_3','sword_slash_4'];
const PIERCES=['sword_pierce_1','sword_pierce_2','sword_pierce_3'];
const GUARDS=['guard_1','guard_2','guard_3','guard_4'];
const FILES=['blood_spray',...SLASHES,...PIERCES,...GUARDS,'armor_struck','guard_perfect',...TEARS,'blade_slice','orc_hurt_01','orc_hurt_02','orc_hurt_03','orc_attack','orc_roar','orc_death','orc_footstep','arrow_flesh_impact','arrow_shield_impact','metal_clash','sword_swing'];
/** What a blow sounds like: [recording, loudness, speed, delay, cut after]. `synth` adds the made-up sound of that name. */
const HITS={
 flesh:{r:[[TEARS,1,1]]},
 blunt:{r:[['orc_footstep',1.3,.8],['arrow_flesh_impact',1,.6],['arrow_shield_impact',.35,.7]]},
 plate:{r:[['armor_struck',1.15,1.04]]},
 block:{r:[['metal_clash',1.2,.95],['arrow_shield_impact',.6,.75]]},
 parry:{r:[['metal_clash',1.3,1.2]],synth:.5},
 cut:{r:[[TEARS,.83,.72,.047],['blade_slice',.42,.85,.024]]},
 crack:{r:[['arrow_shield_impact',1.4,.8],['arrow_shield_impact',.9,1.3,.06],['arrow_flesh_impact',1,.6]],synth:.5},
 fall:{r:[['orc_footstep',1.6,.6]]},drop:{r:[['metal_clash',.35,.7,0,.25],['arrow_shield_impact',.4,1.1]]},
 whoosh:{r:[['sword_swing',1.5,1]]}
};
/** The voice of the monster, always deeper than recorded. Lines with more weight cut off the others. */
const HURT=['orc_hurt_01','orc_hurt_02','orc_hurt_03'];
const VOICE={
 breath:{weight:0,r:[['orc_roar',.5,.52,0,.9]]},attack:{weight:1,r:[['orc_attack',1,.74]]},snarl:{weight:1,r:[['orc_attack',1.1,.6],['orc_roar',.5,.7]]},
 pain:{weight:2,r:[[HURT,1.5,.76]]},agony:{weight:3,r:[[HURT,1.6,.64],['orc_attack',1,.58,.05]]},
 howl:{weight:4,r:[['orc_roar',1.9,.74],['orc_death',.9,.66,.04]]},death:{weight:5,r:[['orc_death',1.5,.62],['orc_roar',.8,.5,.25]]},
 man:{weight:0,man:true,r:[[HURT,.7,1.28]]}
};
export class Sound{
 constructor(){this.on=true;this.played={};this.samples={};this.turn=0;this.tear=0;this.slash=0;this.pierce=0;this.guard=0}
 /** Fetch the recordings. Without them the game still sounds, only plainer. */
 load(){
  const Off=globalThis.OfflineAudioContext??globalThis.webkitOfflineAudioContext;if(!Off)return Promise.resolve();const dec=new Off(2,1,48000);
  return Promise.all(FILES.map(async name=>{try{const r=await fetch(new URL(`../assets/audio/${name}.wav`,import.meta.url));if(r.ok)this.samples[name]=await dec.decodeAudioData(await r.arrayBuffer())}catch{}}));
 }
 /** A cellar of a throat: some grit, an echo of stone. */
 throat(c){
  const grit=c.createWaveShaper(),n=512,curve=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;curve[i]=Math.tanh(x*3.2)/Math.tanh(3.2)}grit.curve=curve;
  const body=c.createBiquadFilter();body.type='lowshelf';body.frequency.value=190;body.gain.value=6;const dark=c.createBiquadFilter();dark.type='lowpass';dark.frequency.value=4200;
  const hall=c.createConvolver(),len=c.sampleRate*1.1|0,ir=c.createBuffer(2,len,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let low=0;for(let i=0;i<len;i++){low+=(Math.random()*2-1-low)*.22;d[i]=low*Math.exp(-i/len*5.5)}}hall.buffer=ir;
  const wet=c.createGain();wet.gain.value=.35;grit.connect(body);body.connect(dark);dark.connect(hall);hall.connect(wet);
  // Recordings and echo may peak together: above 1.5 the sum is rounded off, and it never passes 2.3.
  const into=c.createGain(),cap=c.createWaveShaper(),back=c.createGain(),span=6,top=new Float32Array(4097);into.gain.value=1/span;back.gain.value=span;
  for(let i=0;i<top.length;i++){const x=(i/2048-1)*span,m=Math.abs(x);top[i]=Math.sign(x)*(m<1.5?m:1.5+.8*Math.tanh((m-1.5)/.8))/span}
  cap.curve=top;dark.connect(into);wet.connect(into);into.connect(cap);cap.connect(back);back.connect(this.out);return grit;
 }
 /** One recording. @returns its gain node, to cut it off */
 take([name,v,speed,delay=0,len=0,rise=0],out,gain,pitch){
  const list=[name].flat().filter(k=>this.samples[k]),c=this.ctx;if(!list.length)return null;const b=this.samples[list[(name===TEARS?this.tear++:this.turn++)%list.length]],s=c.createBufferSource(),g=c.createGain(),t=c.currentTime+delay;
  s.buffer=b;s.playbackRate.value=speed*pitch*(.96+Math.random()*.08);g.gain.value=v*gain;if(rise){g.gain.setValueAtTime(v*gain*.04,t);g.gain.linearRampToValueAtTime(v*gain,t+rise)}s.connect(g);g.connect(out);s.start(t);if(len){g.gain.setTargetAtTime(0,t+len*.6,len*.13);s.stop(t+len*1.4)}return g;
 }
 side(out,pan){const p=this.ctx.createStereoPanner?.();if(!p)return out;p.pan.value=Math.max(-.7,Math.min(.7,pan));p.connect(out);return p}
 /** Something the throat does. weary 0..1: the worse it is hurt, the deeper and slower. */
 say(name,{gain=1,pan=0,weary=0,after=0}={}){
  this.played[name]=(this.played[name]??0)+1;const c=this.ctx,line=VOICE[name];if(!this.on||!c||c.state!=='running')return;
  const now=c.currentTime,who=line.man?'man':'orc',old=(this.voice??={})[who];if(old&&now<old.until){if(line.weight<old.weight)return;for(const g of old.nodes){g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(0,now+after,.02)}}
  const out=this.side(line.man?this.out:this.mouth??=this.throat(c),pan),pitch=(line.man?1:this.enemyPitch??1)*(1-.14*weary);
  const nodes=line.r.map(([n,v,sp,d=0,l])=>this.take([n,v,sp,d+after,l],out,gain,pitch)).filter(Boolean);this.voice[who]={weight:line.weight,until:now+after+(line.weight>3?1.3:.5),nodes};
 }
 /** Browsers only allow sound after a click or a key. */
 wake(){
  const A=globalThis.AudioContext??globalThis.webkitAudioContext;if(!A)return;
  try{if(!this.ctx){const c=this.ctx=new A,limit=c.createDynamicsCompressor();limit.threshold.value=-14;limit.ratio.value=6;limit.attack.value=.002;limit.release.value=.12;this.out=c.createGain();this.out.gain.value=.5;this.out.connect(limit);limit.connect(c.destination);this.noise=noiseBuffer(c)}
   if(this.ctx.state==='suspended')this.ctx.resume()?.catch?.(()=>{})}catch{this.ctx=null}
 }
 /** pan: -1 left .. 1 right */
 play(name,{gain=1,pitch=1,pan=0,seconds,weapon,stab=false,force=.5}={}){
  this.played[name]=(this.played[name]??0)+1;const c=this.ctx;if(!this.on||!c||c.state!=='running')return;
  const p=c.createStereoPanner?.();let out=this.out;if(p){p.pan.value=Math.max(-.7,Math.min(.7,pan));p.connect(out);out=p}
  // Let the edge cut through before the spray. Stabs already have a wet attack.
  if(name==='flesh'&&(weapon==='sword'||weapon==='axe')){
   this.take(['blood_spray',stab?.38:.2+.52*force,1.16-.19*force,.075,.32+.52*force],out,gain,1);
  }
  // Separate rotations keep blocks and thrusts from repeating the last slash.
  if(name==='flesh'&&weapon==='sword'){
   const ready=(stab?PIERCES:SLASHES).filter(key=>this.samples[key]);
   if(ready.length){
    const key=ready[(stab?this.pierce++:this.slash++)%ready.length];
    this.take([key,stab?.95:1.03,1],out,gain,.94+.12*(1-force));
    return;
   }
  }
  // Steel through the air: the slide of the edge without its first click, loudest when the blade is fastest.
  if(name==='whoosh'&&weapon==='sword'&&this.take(['blade_slice',.95,.82,(seconds??.4)*.22,0,(seconds??.4)*.20],out,gain,pitch))return;
  if(name==='block'){
   const ready=GUARDS.filter(key=>this.samples[key]);
   if(ready.length){
    this.take([ready[this.guard++%ready.length],.94,.96],out,gain,pitch);
    return;
   }
  }
  if(name==='parry'&&this.take(['guard_perfect',.91,1.05],out,gain,pitch))return;
  // Fallback for missing sword clips and the regular axe mix.
  // The edge leads the wet impact by a few milliseconds. Keep the steel
  // short on a thrust and let the body of the axe hit lower than the sword.
  if(name==='flesh'&&(weapon==='sword'||weapon==='axe')){
   const axe=weapon==='axe';
   this.take(['blade_slice',stab?.29:axe?.46:.74,axe?.91:1,0,stab?.058:0],out,gain,pitch);
   const wet=this.take([TEARS,.88+.29*force,stab?.79:.92,.006],out,gain,pitch);
   if(wet)return;
  }
  const real=HITS[name];
  if(real){
   const recorded=real.r.map(r=>this.take(r,out,gain,pitch)).some(Boolean);
   if(recorded&&!real.synth)return;
   if(recorded)gain*=real.synth;
  }
  lay(c,out,this.noise,layersOf(name,{seconds}),c.currentTime,{gain,pitch:pitch*(.95+Math.random()*.1)});
 }
}
