import {wayOf} from './strike.js';
// Where a cut gets its power: from the ground up. Winding up, the weight sinks onto the rear leg and hips and shoulders
// coil away from the target. In the cut the rear foot drives and steps through, the hips open first, the shoulders
// follow, and the arm comes last (control.js). Everything is in body space: +x left, +z forward, skeleton metres.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),soft=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
/** hip: how far the hips turn (rad), coil: what the shoulders turn on top of the arm's own share, back/fore: weight shift, step: where the driving foot lands. */
export const DRIVE={hip:.75,coil:.38,back:.17,fore:.20,rear:-.34,front:.16,step:.44,bank:.24};
const CHANNELS=['hip','twist','x','y','z','lean','bank'],BASE=[.15,-.15];
export class Drive{
 constructor(){this.reset()}
 reset(){for(const k of CHANNELS)this[k]=0;this.speed=Object.fromEntries(CHANNELS.map(k=>[k,0]));this.out=0;this.feet=BASE.map(z=>({z,from:z,to:z,t:1,time:.2,lift:0,high:.05}));this.pose=null}
 /** s: the strike. mirrored: the weapon is in the left hand. legs 0..1: how much the legs can do. aim: the arm when the mouse drives it directly. */
 step(s,dt,{mirrored=false,legs=1,moving=0,crouch=.1,aim=null}={}){
  const w=wayOf(s.own(s.way)),m=mirrored?-1:1,D=DRIVE,g={hip:0,twist:0,x:0,y:0,z:0,lean:0,bank:0};let feet=BASE,rate=9,time=.26,high=.045;
  // from: +1 the blow comes from the right, -1 from the left, 0 straight down or up. over: from above (+) or below (-).
  const across=clamp(-w.from.sweep/1.1,-1,1)*m,over=clamp((w.from.raise+.17)/1.0,-1,1),side=Math.abs(across)<.3?m:Math.sign(across),turn=Math.abs(across)<.3?.45*side:across;
  const behind=side>0?1:0,stance=(rear,front)=>behind?[front,rear]:[rear,front];
  if(s.phase==='wind'){
   const k=.72+.28*s.charge;rate=12;time=.19;high=.05;
   g.hip=D.hip*turn*k;g.twist=D.coil*turn*k;g.z=-D.back*k;g.x=-.055*side*k;g.y=(over>0?.015:-.075)*k;g.lean=(over>.5?-.16:-.07)*k;g.bank=D.bank*over*side*k;
   feet=stance(D.rear,D.front);
  }else if(s.cutting||s.phase==='follow'){
   // The hips are through before the blade arrives.
   const t=s.cutting?s.t:1,k=.72+.28*s.charge,hips=soft(t,0,.42),trunk=soft(t,.08,.72),weight=soft(t,0,.62);rate=s.cutting?30:10;time=clamp(.52*(s.length||.4),.22,.34);high=.085;/* a heavy weapon takes a slower stride */
   g.hip=D.hip*turn*k*mix(1,-.85,hips);g.twist=D.coil*turn*k*mix(1,-.9,trunk);g.z=mix(-D.back,D.fore,weight)*k;g.x=.055*side*k*mix(-1,.7,weight);
   g.y=mix(over>0?.015:-.075,over>0?-.13:-.005,weight)*k;g.lean=mix(over>.5?-.16:-.07,over>0?.17:.05,trunk)*k;g.bank=D.bank*over*side*k*mix(1,-1,trunk);
   feet=t>.03?stance(D.step*k+.03,D.front):stance(D.rear,D.front);
   if(w.form){g.z*=1.25;g.lean=mix(-.05,.16,trunk)*k;g.y=mix(-.04,-.11,weight)*k} // behind the point with all its weight
  }else if(s.stuck){ // braced, and hauling
   const {x,y}=s.haul;rate=13;g.hip=-.30*x*m;g.twist=-.25*x*m;g.z=.05+.16*y;g.x=-.06*x*m;g.y=-.10+.05*y;g.lean=.05+.15*y;g.bank=-.10*x*m;feet=[.20,-.26];if(s.kick){g.z=-.12;g.lean=-.22}
  }else if(s.guarding){g.z=-.05;g.y=-.045;rate=14}
  else if(s.phase==='stun'){g.z=-.10;g.lean=-.06;rate=14}
  else if(aim){g.hip=-.40*aim.sweep*m;rate=14}
  this.out+=(legs-this.out)*(1-Math.exp(-10*dt));const on=this.out;
  for(const k of CHANNELS){const v=this.speed[k]+=(rate*rate*(g[k]-this[k])-2*rate*this.speed[k])*dt;this[k]+=v*dt}
  this.feet.forEach((f,i)=>{
   if(f.t>=1&&Math.abs(feet[i]-f.z)>.03&&(s.phase!=='ready'||this.feet[1-i].t>=1))Object.assign(f,{from:f.z,t:0,time,high:high*clamp(Math.abs(feet[i]-f.z)/.25,.5,1)});
   if(f.t<1){f.t=Math.min(1,f.t+dt/f.time);if(f.t<.5)f.to=feet[i];const u=f.t*f.t*(3-2*f.t);f.z=f.from+(f.to-f.from)*u;f.lift=f.high*Math.sin(Math.PI*f.t)}else f.lift=0;
  });
  const still=(1-moving)*on,carry=(1-.5*moving)*on,out={hip:this.hip*on,twist:this.twist*on,bank:this.bank*on,lean:this.lean*on,x:this.x*carry,z:this.z*carry,y:this.y*on,feet:[]};
  // Legs are only so long: the wider the stance, the deeper the hips.
  let top=9;this.feet.forEach((f,i)=>{
   const z=(f.z-BASE[i])*still,at=BASE[i]*(1-moving)+z,far=Math.hypot(at-out.z,out.x*.8),trail=clamp((out.z-at-.20)/.25,0,1)*still,lift=f.lift*still+.055*trail;
   out.feet.push({z,lift,turn:(i?-.14:.14)-out.hip*.65*(1-moving),tip:.55*trail+(f.t<.6?.5*Math.sin(Math.PI*f.t/.6)*still*(f.to>f.from?1:-.3):0)});top=Math.min(top,.06+lift+Math.sqrt(Math.max(.1,.865**2-far*far)));
  });
  const boot=s.stuck&&s.kick?Math.sin(Math.PI*clamp(s.kick/.24,0,1))*on:0;if(boot){const f=out.feet[1];f.z+=.72*boot;f.lift+=.50*boot;f.tip=-.9*boot}
  out.y=Math.min(out.y,top-(.93-.36*crouch));return this.pose=out;
 }
}
