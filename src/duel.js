import {opening,lastStand} from './monsters.js';
import {FAINT,REEL,Reel} from './stagger.js';
import {Techniques} from './techniques.js';
import {Footwork} from './footwork.js';
import {Balance} from './balance.js';
import {Matrix4,Quaternion} from 'three';
import {applyArm,armSolution,bone,V} from './models.js';
import {SCALE} from './castle/pose.js';
import {Swing,READY,reachLeft,holdLeft} from './control.js';
import {WEAPONS,manner} from './physics.js';
import {Wounds} from './wounds.js';
import {Pain} from './pain.js';
import {Drive} from './drive.js';
import {Heft} from './heft.js';
import {BONES,Doll,HALVES,shorten,remaining} from './ragdoll.js';
import {FIRE,MIGHT} from './arena.js';
import {DEPTH} from './maze.js';
import {Strike,WAYS,THRUST,STUCK,PARRY,mirrorWay,wayGap} from './strike.js';

// Two fighters under the same rules. Each one's `lab` carries its own weapon and the other one's body.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(r,dt)=>1-Math.exp(-r*dt),soft=t=>t*t*(3-2*t);
export const WALK=1.25,GAP=.49,AREA={x:2.6,back:-2.2,front:2.6};

/** How hard a blow shoves the one it hits, m/s; about a ninth of it in metres. */
const SHOVE={sword:.85,axe:1.1,mace:1.35,maul:1.9,spear:.8,dagger:.55,great:1.15,halberd:1.15,scythe:.9};
export const knock=(kind,force)=>Math.min(4,.8+.08*force*SHOVE[kind]);
/** Who fights. Only the orc can lose limbs: one slip should not end the game for the player. */
export const KNIGHT={force:.7,both:true,chargeRate:1.5},ORC={kind:'axe',force:.82,tempo:1.15,maim:true,feels:true};
/** Nobody about: the arm hangs, the point is ahead and low. */
const CARRY={blade:[-.10,-.62,.78],pole:[-.35,-.15,-.9]};
/** How wide fire bursts out of the floor (monsters.js says how far ahead), and what it costs. */
const BLAST={wide:1.0,damage:9},HOOK={wind:.62,fly:.26,back:.34,far:3.1,wide:.34,damage:6};
/** On the floor and up again. lie: seconds until it gets up, rise: how long that takes. */
const MEND=10,SPRAWL={lie:1.5,quick:.72,rise:.85},
/** Against a wall, onto spikes, down a pit: what it costs. wall: m/s from which a wall hurts. */
 HARM={wall:2.1,thud:5,spike:60,spikeMe:34,fall:40};
export class Fighter{
 constructor(actor,lab,{kind='sword',force=1,chargeRate=1,tempo=1,maim=false,feels=false,both=false}={}){
  Object.assign(this,{actor,lab,force,pair:both,both,swing:new Swing,strike:new Strike(chargeRate),tempo,wounds:new Wounds(maim),pain:new Pain(feels),heft:new Heft,tech:both?new Techniques(chargeRate):null,feet:new Footwork,drive:new Drive,reel:new Reel});this.reset(kind);
 }
 /** Call again after moving the actor to its starting place. */
 reset(kind=this.kind){
  this.kind=kind;this.both=this.pair||!!WEAPONS[kind].two;this.boot=this.hook=null;this.floored=this.hold=null;this.arms=this.heave=this.burn=this.dazed=0;this.unaware=this.dozing=this.chopped=false;this.safe=null;this.sink=0;this.slammed=false;this.reel.reset();/* too weak to fight, and how far that has gone; sag: on a knee */this.failing=this.sag=false;this.weary=0;this.swing.reset(kind);this.strike.reset(kind);this.push=V();this.shock=0;this.chain=this.calm=0;this.fallSpeed=0;this.down=false;this.doll=null;this.fling=V();this.bled=0;this.kneel=0;/* what its blade is stuck in, see skewer() */this.skew=null;this.clutch=0;this.half=null;
  /* grip: arm that holds the weapon. bend: 0..1 down to the weapon on the floor. lifting: it is on its way up. */
  this.grip='armR';this.bend=this.dip=0;this.stoop=this.lifting=false;this.strike.left=false;
  this.balance=new Balance;this.pain.reset();this.heft.reset();this.drive.reset();this.idle=0;this.lowGuard=0;this.tech?.reset();this.feet.reset(this.actor.a);this.actor.a.drive=null;this.actor.elbowSide=null;this.strike.heavy=1;
  this.wounds.reset();this.actor.whole();this.strike.slow=this.tempo;
  Object.assign(this.actor.a,{fall:0,fallDir:-1,ouch:0,stag:0,mv:0,phase:0,knee:0,nod:0,tilt:0,rack:0,limp:0,droop:0,easy:0,stableCombat:true});
  this.swing.body(this.actor,READY,false,1/120);this.actor.pose();this.place(1/120);
  this.lab.makeWeapon(kind,this.pose.grip,this.pose.q,true);this.lab.reset();
 }
 place(dt){
  const w=this.wounds,two=this.both&&this.grip==='armR'&&w.state.armL!=='broken'&&!w.out('armL')&&!(this.actor.a.easy>.02)&&!this.reel.on?1:0;this.swing.both=this.pose?clamp(this.swing.both+Math.sign(two-this.swing.both)*dt/.25,0,1):two;
  const p=this.swing.arm(this.actor,dt),main=this.actor.left?'armL':'armR',t=soft(this.bend);applyArm(this.actor,p.arm);
  if(this.grip)this.pose=p;
  else if(this.lifting){
   const grip=p.grip.clone().lerp(this.floor.grip,t),r=reachLeft(this.actor,grip,p.arm,1-t),q=this.floor.q.clone().slerp(p.q,1-t/this.floor.t);this.floor.q=q;this.floor.t=Math.max(t,1e-6);applyArm(this.actor,r.arm);
   // The hand may stop just short of the floor: the weapon keeps that gap and closes it on the way up.
   this.floor.gap??=grip.clone().sub(r.arm.wrist);grip.copy(r.arm.wrist).addScaledVector(this.floor.gap,t);
   this.pose={...p,...r,grip,q,end:grip.clone().add(p.end.clone().sub(p.grip).applyQuaternion(p.q.clone().invert()).applyQuaternion(q))};
  }else{
   Object.assign(this.pose,{upperQ:w.state[main]==='broken'?null:p.upperQ,foreQ:null});
   if(this.bend>0){const a=this.actor.a,r=reachLeft(this.actor,bone(a,7).lerp(this.pose.grip,t));a.j.set(r.arm.elbow.toArray(),15);a.j.set(r.arm.wrist.toArray(),21)}
  }
  if(w.state.armL==='broken')this.dangle(3,5,7,1);if(w.state.armR==='broken')this.dangle(4,6,8,-1);
  this.carry(dt);const s=this.swing.both;
  this.pose.off=s&&this.grip?holdLeft(this.actor,this.pose.grip.clone().add(V(0,-WEAPONS[this.kind].second,0).applyQuaternion(this.pose.q)),soft(s)):null;
 }
 /** Where the blows have moved the body, and with it what it holds. */
 carry(dt){
  const j=this.actor.a.j,held=this.grip||this.lifting,from=this.heft.awake?j.slice():null,s=this.actor.left?0:1,w=this.wounds;
  if(!this.heft.step(j,dt,{weak:this.pain.agony,planted:!this.balance.broken&&!w.kneeling&&!w.legless&&this.bend===0}))return;
  const arm=Heft.turn(from,j,3+s,5+s),fore=Heft.turn(from,j,5+s,7+s),p=this.pose={...this.pose};
  if(p.upperQ)p.upperQ=arm.clone().multiply(p.upperQ);if(p.foreQ)p.foreQ=fore.clone().multiply(p.foreQ);if(!held)return;
  const n=(7+s)*3;p.grip=p.grip.clone().add(V(j[n]-from[n],j[n+1]-from[n+1],j[n+2]-from[n+2]));p.q=fore.clone().multiply(p.q);p.end=p.grip.clone().add(V(...WEAPONS[this.kind].end).applyQuaternion(p.q));
 }
 /** A broken arm hangs from the shoulder. */
 dangle(s,e,h,side){
  const a=this.actor.a,l=.29*a.arm*SCALE*a.size,S=bone(a,s),turn=v=>v.normalize().applyAxisAngle(V(0,1,0),a.yaw).multiplyScalar(l);
  const E=S.add(turn(V(.22*side,-1,-.05+.06*Math.sin(a.phase)))),H=E.clone().add(turn(V(-.05*side,-1,.22)));a.j.set(E.toArray(),e*3);a.j.set(H.toArray(),h*3);
 }
 /** Nothing left but the head. */
 get rams(){return !this.grip&&!this.wounds.hand}
 /** Bend down to the weapon and come up with it in the left hand. @returns true when it is ready to fight */
 fetch(dt){
  if(this.lifting){this.bend=Math.max(0,this.bend-dt/.68);if(this.bend)return false;this.lifting=false;this.grip='armL';return true}
  this.bend=clamp(this.bend+(this.stoop?dt/.69:-dt/.3),0,1);
  if(this.bend===1){this.lifting=true;this.stoop=false;this.floor={grip:this.pose.grip.clone(),q:this.pose.q.clone(),t:1};this.actor.left=this.strike.left=true;this.swing.change()}
  return false;
 }
 /** Let go of the weapon. */
 disarm(fling=V()){this.grip=null;this.lifting=this.stoop=false;this.strike.reset(this.kind);this.fling=fling;this.fallSpeed=-1.2}
 /** blow: {point, way, speed} of the last strike, or null when the body just gives in. */
 collapse(blow){
  const a=this.actor.a,Q=SCALE*a.size,cuts=this.wounds.cuts,j=shorten(a.j.slice(),cuts);if(this.grip||this.lifting)this.disarm();
  this.down=true;this.floored=null;this.hold=null;this.burn=0;this.strike.reset(this.kind);a.ouch=0;
  this.doll=new Doll(j,{scale:Q,live:remaining(cuts),stubs:cuts.filter(c=>c.limb!=='head').map(c=>c.bone[1]),brace:blow?.12:.35,velocity:(i,p)=>{
   const v=[this.push.x*.8,0,this.push.z*.8];if(!blow)return v;
   const near=Math.hypot(p[0]-blow.point.x,p[1]-blow.point.y,p[2]-blow.point.z)/Q,w=Math.max(.3,1.35-near)*blow.speed;return [v[0]+blow.way.x*w,v[1]+Math.max(.1,blow.way.y)*w*.6,v[2]+blow.way.z*w];
  }});
 }
 /** Cut in two. plan: {mode:'waist'|'length', f: how far up the trunk, slope}. The fighter keeps the upper, or the left half. @returns the other one */
 split(blow,plan){
  const a=this.actor.a,Q=SCALE*a.size,cuts=this.wounds.cuts,j=shorten(a.j.slice(),cuts),spec=HALVES[plan.mode],live=remaining(cuts),left=bone(a,3).sub(bone(a,4)).normalize();if(this.grip||this.lifting)this.disarm(blow.way.clone().multiplyScalar(1.3).add(V(0,0,0)));
  const P=bone(a,0),N=bone(a,1),long=P.distanceTo(N),C=P.clone().lerp(N,plan.f),waist=plan.mode==='waist',stubs=cuts.filter(c=>c.limb!=='head').map(c=>c.bone[1]),push=[this.push.x*.6,0,this.push.z*.6];
  const n=waist?V(-plan.slope,1,0).normalize():V(1,0,0),d=waist?n.y*plan.f*long:0;
  this.down=true;this.floored=null;this.hold=null;this.burn=0;this.strike.reset(this.kind);this.skew=null;a.ouch=0;
  const dolls=['own','far'].map((side,i)=>{
   const p=j.slice(),s=i?-1:1;if(waist)p.set(C.toArray(),i?3:0);
   return new Doll(p,{scale:Q,live:new Set(spec[side].filter(k=>live.has(k))),links:spec.links[i],stubs:[...stubs,...(waist?[spec.ends[i]]:[])],brace:waist?(i?.55:0):.30,velocity:(k,q)=>{
    // The upper half flies on with the blade and turns over; the legs still stand for a moment. Lengthwise both sides fall open.
    if(!waist)return [push[0]+left.x*s*(.5+.8*q[1]),.1,push[2]+left.z*s*(.5+.8*q[1])];
    if(i)return [push[0]*.6+blow.way.x*.25,0,push[2]*.6+blow.way.z*.25];
    const up=(q[1]-C.y)/Q;return [push[0]+blow.way.x*(.5+1.5*up)*blow.speed*.7,1.5+.5*up,push[2]+blow.way.z*(.5+1.5*up)*blow.speed*.7];
   }});
  });
  this.doll=dolls[0];this.half={mode:plan.mode,f:plan.f,long,n,d,far:new Set(spec.far)};const taken=this.actor.halve(this.half,spec);
  return {owner:this,half:this.half,doll:dolls[1],taken,left,cut:{label:waist?'下半身':'右半身',piece:spec.far}};
 }
 get shielded(){return !!this.species?.shield&&this.wounds.state.armL==='ok'&&!this.actor.left}
 /** Off its feet, but not dead. */
 topple(way,speed){
  if(this.down||this.floored?.phase==='fall')return false;const a=this.actor.a,Q=SCALE*a.size;if(this.lifting){this.lifting=false;this.grip='armL'}
  this.reel.reset();this.tech?.cancel();this.boot=this.hook=this.skew=null;this.stoop=false;this.bend=0;this.strike.guard(false);this.strike.cancel();this.strike.stun(.3);this.push.set(0,0,0);a.ouch=0;
  // Struck high: the feet stay behind and it goes over.
  this.floored={phase:'fall',t:0,r:0,doll:new Doll(a.j.slice(),{scale:Q,live:remaining(this.wounds.cuts),velocity:(i,p)=>{const k=speed*(.45+.62*clamp(p[1]/Q,0,1.3));return [way.x*k,.55+.16*speed,way.z*k]}})};return true;
 }
 /** What the hand holds goes where the hand goes. from: the joints before. */
 trail(from,settle=0){
  const j=this.actor.a.j,s=this.actor.left?0:1,n=(7+s)*3,p=this.pose={...this.pose},q=Heft.turn(from,j,5+s,7+s);p.upperQ=p.foreQ=null;p.off=null;
  p.grip=p.grip.clone().add(V(j[n]-from[n],j[n+1]-from[n+1],j[n+2]-from[n+2]));p.q=q.multiply(p.q);
  if(settle){/* on the floor the hand gives way under the weight */const b=V(0,1,0).applyQuaternion(p.q),flat=Math.hypot(b.x,b.z);if(flat>.02){const to=V(b.x/flat,.02,b.z/flat).normalize();p.q=new Quaternion().slerp(new Quaternion().setFromUnitVectors(b,to),settle).multiply(p.q)}}
  const low=(this.land?.over(p.grip)?-9:.03),end=V(...WEAPONS[this.kind].end),e=p.grip.clone().add(end.clone().applyQuaternion(p.q));
  if(p.grip.y<low+.02)p.grip.y=low+.02;if(e.y<low){const b=V(0,1,0).applyQuaternion(p.q),far=WEAPONS[this.kind].end[1],y=clamp((low-p.grip.y)/far,-1,1),flat=Math.hypot(b.x,b.z)||1,k=Math.sqrt(1-y*y)/flat;p.q=new Quaternion().setFromUnitVectors(b,V(b.x*k,y,b.z*k)).multiply(p.q)}
  p.end=p.grip.clone().add(end.applyQuaternion(p.q));
 }
 /** From the floor to the knees: between how it lay and the living pose. */
 rise(dt){
  const o=this.floored,a=this.actor.a,j=a.j,s=this.actor.left?0:1,n=(7+s)*3;o.r=Math.min(1,o.r+dt/SPRAWL.rise);const e=soft(o.r),long=BONES.map(([p,q])=>Math.hypot(j[p*3]-j[q*3],j[p*3+1]-j[q*3+1],j[p*3+2]-j[q*3+2]));
  for(let i=0;i<45;i++)j[i]=o.from[i]+(j[i]-o.from[i])*e;for(let i=1;i<45;i+=3)j[i]+=.10*Math.sin(Math.PI*e);
  for(let k=0;k<8;k++)BONES.forEach(([p,q],i)=>{const x=j[q*3]-j[p*3],y=j[q*3+1]-j[p*3+1],z=j[q*3+2]-j[p*3+2],d=Math.hypot(x,y,z)||1e-5,u=(d-long[i])/d*.5;for(const [m,v] of [[0,x],[1,y],[2,z]]){j[p*3+m]+=v*u;j[q*3+m]-=v*u}});for(let i=1;i<45;i+=3)j[i]=Math.max(.06,j[i]);
  if(this.grip){const p=this.pose={...this.pose,off:null,upperQ:null,foreQ:null},off=o.off.clone().lerp(p.grip.clone().sub(V(...o.hand)),e);p.q=o.q.clone().slerp(p.q,e);p.grip=V(j[n],j[n+1],j[n+2]);p.end=p.grip.clone().add(V(...WEAPONS[this.kind].end).applyQuaternion(p.q))}
  if(o.r===1)this.floored=null;
 }
 get at(){return V(this.actor.a.x,0,this.actor.a.z)}
 /** True when a cut that the attacker started on `way` meets this fighter's guard. */
 wards(attacker){
  const a=this.actor.a,to=attacker.at.sub(this.at),facing=Math.abs(wrap(Math.atan2(to.x,to.z)-a.yaw))<1.2;
  if(this.down||this.floored||this.hold||!this.grip||!facing)return false;const s=this.strike,way=mirrorWay(attacker.strike.way);
  // A shield stops a blow from any side. A scythe reaches round a guard that is not exactly where it comes from.
  if(this.shielded&&s.guarding&&s.guardAge>=PARRY.up)return true;
  return s.covers(way)&&(attacker.kind!=='scythe'||s.guardWay===way||s.fresh);
 }
}

/** Closest points of two blades. */
export function bladesMeet(p,q,r,s){
 const u=q.clone().sub(p),v=s.clone().sub(r),w=p.clone().sub(r),a=u.dot(u),b=u.dot(v),c=v.dot(v),d=u.dot(w),e=v.dot(w),D=a*c-b*b;
 let x=D>1e-9?clamp((b*e-c*d)/D,0,1):0;const y=clamp((b*x+e)/c,0,1);x=clamp((b*y-d)/a,0,1);
 const A=p.clone().addScaledVector(u,x),B=r.clone().addScaledVector(v,y);return {gap:A.distanceTo(B),point:A.add(B).multiplyScalar(.5)};
}

/** The opponent's head. Everything it does goes through the same Strike as the player's mouse. */
export class Brain{
 constructor(random=Math.random){this.random=random;this.reset()}
 reset(){this.enraged=false;this.tired=0;this.near=this.away=this.hop=0;this.cool=1.5;this.answer=this.leapt=false;this.pattern=0;this.rest=1.05;this.side=1;this.sideTime=0;this.attack=null;this.seen=null;this.guardTime=0;this.hurt=0;this.cover=null;this.repeats=0;this.lastWay=-1}
 /** The weapon arm is gone: get the weapon back with the other hand. */
 fetch(me,foe){
  this.attack=this.cover=this.seen=null;this.rest=.3;me.stoop=false;if(me.lifting||me.strike.phase==='stun')return V();
  const to=me.pose.grip.clone().setY(0).sub(me.at),far=to.length();to.normalize();
  if(far<(me.bend>0?.75:.52)){me.stoop=me.pose.grip.y<.06;return V()}
  // Somebody in the way: round them.
  const by=foe.at.sub(me.at),block=!foe.down&&by.length()<.8&&by.normalize().dot(to)>.5;return block?to.multiplyScalar(.4).add(V(to.z,0,-to.x).multiplyScalar(.9*(by.x*to.z-by.z*to.x>0?-1:1))):to;
 }
 /** No fight left in it: it backs away in small, crooked steps, and now and then a knee gives way. */
 faint(me,foe,dt){
  this.attack=this.cover=this.seen=null;me.stoop=false;if(me.strike.phase==='wind')me.strike.cancel();this.tired=(this.tired??0)+dt;me.sag=foe.tech?.automatic==='finish'||this.tired%FAINT.cycle>FAINT.cycle-FAINT.knee;
  const back=me.at.sub(foe.at),dist=back.length();if(me.sag||me.strike.phase==='stun'||foe.down||dist>FAINT.near)return V();back.normalize();
  return back.add(V(back.z,0,-back.x).multiplyScalar(.5*Math.sin(this.tired*1.7))).multiplyScalar(FAINT.pace*(.55+.45*Math.sin(this.tired*5.2)));
 }
 pick(me,foe){ // prefer a side the other one is not guarding
  let way=Math.floor(this.random()*8);
  if(foe.strike.guarding&&this.random()<.82)for(let i=0;i<6&&wayGap(mirrorWay(way),foe.strike.guardWay)<=1;i++)way=Math.floor(this.random()*8);
  return way;
 }
 step(me,foe,dt){
  const r=this.random,s=me.strike,o=foe.strike,dist=me.at.distanceTo(foe.at);
  // Nobody strikes at somebody who lies there; it takes a step back and waits.
  if(foe.floored){this.attack=this.cover=this.seen=null;if(s.guardHeld)s.guard(false);s.cancel();this.rest=Math.max(this.rest,.5);return dist<1.45&&!s.lagging?me.at.sub(foe.at).normalize().multiplyScalar(.6):V()}
  if(me.failing)return this.faint(me,foe,dt);
  if(!me.grip&&!me.rams)return this.fetch(me,foe);
  const style=me.grip&&me.species?.moves?me.species:null;
  const rage=lastStand(me,foe.lab.hp);
  if(rage&&!this.enraged){this.enraged=true;this.pattern=0}
  // Whoever stands between its feet gets the boot.
  if(style?.boot&&me.grip&&!me.wounds.kneeling){
   this.cool-=dt;this.near=dist<1.12?this.near+dt:0;
   if(me.boot)return V();
   if(this.near>.55&&this.cool<=0&&s.phase==='ready'&&!this.attack&&!foe.down){s.guard(false);this.near=0;this.cool=3.4;this.rest=Math.max(this.rest,.35);me.boot={t:0};return V()}
  }
  // Too far away for the cleaver: the other hand has a hook on a chain.
  if(style?.hook&&me.grip&&!me.wounds.kneeling&&me.wounds.state.armL==='ok'){
   if(me.hook)return V();this.cool-=dt;this.away=dist>1.72&&dist<HOOK.far-.3?this.away+dt:0;
   if(this.away>.35&&this.cool<=0&&s.phase==='ready'&&!this.attack&&!foe.down){s.guard(false);this.away=0;this.cool=4.2;this.rest=.1;me.hook={t:0};return V()}
  }
  if(s.lagging)return V();
  // This one does not parry, it is simply not there any more.
  this.hop-=dt;
  if(style?.dodge&&o.cutting&&o.t>.03&&dist<1.75&&this.hop<=0&&!this.attack&&s.phase==='ready'&&!foe.down){
   this.hop=1.5+r();if(r()<style.dodge){const back=me.at.sub(foe.at).normalize(),across=V(back.z,0,-back.x).multiplyScalar(r()<.5?-1:1);me.push.addScaledVector(back,10.5).addScaledVector(across,2.6);this.rest=Math.min(this.rest,.22)}
  }
  // After a leap it springs back out of reach.
  if(this.leapt&&s.phase==='follow'){this.leapt=false;if(dist<1.2)me.push.addScaledVector(me.at.sub(foe.at).normalize(),style.leap*.9)}
  this.hurt=Math.max(0,this.hurt-dt*.35);this.sideTime-=dt;if(this.sideTime<=0){this.sideTime=.8+r()*1.6;this.side=r()<.25?0:r()<.5?-1:1}
  // Watch the opponent: every new wind-up, or change of side, has to be read again. That is what feints beat.
  const danger=!foe.down&&(o.phase==='wind'||o.cutting)&&dist<1.75;
  if(!danger)this.seen=null;
  else if(!this.seen||(this.seen.way!==o.way&&!o.cutting)){
   const fresh=!this.seen;if(fresh){this.repeats=o.way===this.lastWay?this.repeats+1:0;this.lastWay=o.way}
   const will=fresh?r()<Math.min(.94,(style?.guard??.64)+.15*this.repeats+.23*this.hurt):this.seen.will;
   this.seen={way:o.way,side:r()<.5?0:4,wait:(.17+r()*.13)*me.pain.slow/(1+.22*this.hurt),will};
  }
  if(this.seen)this.seen.wait-=dt;
  const ward=me.grip&&this.seen&&this.seen.will&&this.seen.wait<=0&&!this.attack&&!s.cutting&&this.guardTime<1.5;
  // Just hit: cover up on a guess instead of waiting to read the next blow.
  if(this.cover&&((this.cover.time-=dt)<=0||!me.grip))this.cover=null;
  if(ward){s.guardWay=this.seen.way===THRUST?this.seen.side:mirrorWay(this.seen.way);s.guard(true)}else if(this.cover&&!this.attack&&!s.cutting){if(!s.guardHeld)s.guardWay=this.cover.way;s.guard(true)}else if(s.guardHeld&&!(danger&&this.guardTime<1.5))s.guard(false);
  this.guardTime=s.guardHeld?this.guardTime+dt:danger?this.guardTime:0;
  // Attack: a readable wind-up, sometimes a change of side half way.
  this.rest-=dt;
  if(this.attack){
   const a=this.attack;a.time+=dt;
   if(s.phase==='stun'){this.attack=null;s.release();this.rest=.2+r()*.3}
   else if(a.feint&&a.time>a.hold*.5){s.way=a.feint.way;a.feint=null;a.hold+=.22}
   else if(a.time>=a.hold&&(dist<(me.rams?1.3:Math.max(1.34,(style?.reach??0)+.16)+(style?.leap??0)/9)||a.time>a.hold+.9)){s.release();if(style?.leap&&dist>.95){me.push.addScaledVector(foe.at.sub(me.at).normalize(),Math.min(style.leap,(dist-.8)*9));this.leapt=true}this.attack=null;this.rest=(a.rest??(.61+r()*.56))*me.pain.slow}
  }else if(this.rest<=0&&!(me.grip&&this.seen?.will&&this.guardTime<1.5)&&!foe.down&&s.phase==='ready'&&!s.guardHeld&&dist<Math.max(1.55,style?.range??0)){
   if(style){
    // Straight out of a parry it strikes back, without winding up for long.
    const next=this.answer?{way:[1,4,2,0][Math.floor(r()*4)],hold:.30,rest:style.rest}:opening(style,this.pattern++,rage);this.answer=false;
    s.flow=!!style.flow&&next.rest<.2;
    // Too close for the point: sweep with the shaft.
    if(style.close!==undefined&&dist<1.15){next.way=style.close;next.feint=null}
    s.way=next.way;s.press();
    this.attack={...next,time:0,hold:next.hold*me.pain.slow};
   }else{
    // After a block, use the opening for a direct upper-body cut.
    const answer=o.phase==='stun';
    s.way=me.rams?2:answer?1+Math.floor(r()*3):this.pick(me,foe);s.press();
    this.attack={time:0,hold:(answer?.64:.52+r()*.30)*me.pain.slow,feint:!answer&&!me.rams&&r()<.18?{way:(s.way+3+Math.floor(r()*3))%8}:null};
   }
  }
  // Footwork: close in to strike, otherwise circle just outside.
  const want=this.attack?(style?.leap?1.48:style?.reach??(style?.kind==='mace'?.91:1.06)):this.rest<.45?1.18:(style?.range??1.40),to=foe.at.sub(me.at).normalize(),walk=V();
  if(foe.down||s.cutting||s.phase==='stun')return walk;
  if(Math.abs(dist-want)>.06)walk.addScaledVector(to,clamp((dist-want)*3,-.75,.8));
  if(!this.attack)walk.add(V(to.z,0,-to.x).multiplyScalar(this.side*(style?.circle??.38)));
  return walk;
 }
 struck(way){this.hurt=Math.min(2,this.hurt+1);if(this.random()<.25+.3*this.hurt)this.cover={way:mirrorWay((way+7+Math.floor(this.random()*3))%8),time:.9};else this.rest=Math.min(this.rest,.1)}
 /** Having stopped a blow it often answers at once. */
 warded(riposte=false){if(this.random()<.92){this.rest=0;this.cover=null;this.hurt=Math.max(0,this.hurt-.5)}if(riposte){this.rest=0;this.answer=true}}
}

/** The plain fighting ground. */
export const arena=p=>{p.x=clamp(p.x,-AREA.x,AREA.x);p.z=clamp(p.z,AREA.back,AREA.front)};
export class Duel{
 constructor(me,foe,brain=new Brain){Object.assign(this,{me,foe,brain});/* ground: keeps somebody {x, z} where one can stand. roam: nobody to fight, the player walks about */this.ground=arena;/* maze: where the pits and the walls are, for bodies. arena: barrels and fire (arena.js). prowl, haste: where the foe walks while nobody fights; about: it is really there */this.maze=this.arena=null;this.prowl=V();this.haste=1;this.about=false;this.roam=false;this.spar=true;this.time=0;this.pieces=[];this.retarget()}
 retarget(){this.pieces.length=0;for(const [a,b] of [[this.me,this.foe],[this.foe,this.me]]){a.lab.limbShare=.6;a.lab.makeTarget(b.actor.a.j,SCALE*b.actor.a.size,b.actor.a.orc?1.08:1)}}
 /** walk: player's wish (-1..1). free: {target,active} while the mouse drives the arm directly. Returns what happened. */
 step(dt,walk,free=null){
  const {me,foe}=this,events=[];this.time+=dt;
  // Once the execution starts the victim stays down until the blade passes.
  if(!foe.down&&me.tech?.automatic!=='finish')foe.balance.step(dt);
  this.wane(events);me.tech?.step(this,dt,events);
  if(me.tech?.action||me.tech?.automatic==='finish')walk=V();
  const foeWalk=foe.down||foe.floored||foe.balance.broken?V():this.roam?this.prowl.clone():this.spar?this.brain.step(foe,me,dt):V();if(me.floored)walk=V();
  this.move(me,foe,walk,dt,free);this.move(foe,me,foeWalk,dt,null);this.separate();if(this.ground!==arena)for(const f of [me,foe])if(!this.absent(f)&&!f.down&&f.floored?.phase!=='fall')this.footing(f,dt,events);
  for(const f of [me,foe]){
   const a=f.actor.a;a.t=this.time;if((f.calm-=dt)<=0)f.chain=0;f.shock=Math.max(0,f.shock-dt*2.2);
   const other=f===me?foe:me,w=f.wounds;
   if(w.bleed&&!f.down){f.bled+=w.bleed*dt;while(f.bled>=1){f.bled--;other.lab.hp=Math.max(0,other.lab.hp-1)}if(!other.lab.hp){f.collapse(null);events.push({type:'down',who:f,bled:true})}}
   if(f.burn>0&&!f.down)this.scorch(f,dt,events);f.land=this.maze;
   f.pain.step(dt,{pinned:other.skew?.who===f,health:other.lab.hp*100/(f.species?.health??100),cutting:f.strike.cutting,winding:f.strike.phase==='wind',down:f.down});
   if(f.down){f.plan=null;f.doll.step(this.maze);a.j.set(f.doll.p);this.drop(f,dt);continue}
   if(f.floored?.phase==='fall'){this.sprawl(f,other,dt,events);continue}
   f.kneel+=((w.kneeling||f.balance.broken>.32||f.floored||f.dozing||f.sag?1:0)-f.kneel)*ease(9,dt);if(!f.balance.broken&&!f.grip&&w.hand&&f.fetch(dt))events.push({type:'armed',who:f});Object.assign(a,{knee:Math.max(f.kneel,soft(f.bend)),kneeLeft:w.out('legL'),limp:w.pace<1?(w.state.legR==='hurt'?-1:1):0});f.strike.slow=f.tempo*w.slow*f.pain.slow;f.strike.heavy=f.pain.slow;if(f.floored){f.strike.phase='stun';f.strike.stunned=.12;f.strike.time=0}/* at somebody on the floor, or at a barrel when nobody else is near */const wood=f===me&&f.strike.phase!=='ready'&&!!this.arena&&(this.absent(other)||other.down||f.at.distanceTo(other.at)>1.9)&&!!this.arena.ahead(f,1.4);f.strike.low=other.floored||wood?1:Math.max(other.kneel,soft(other.bend));
   if(f===foe&&lastStand(f,me.lab.hp))f.strike.slow*=.85;
   f.strike.high=f.pose.grip.y;f.sink+=((f.strike.sunk?1:0)-f.sink)*ease(f.strike.sunk?15:6,dt);
   f.weary+=((f.failing?1:0)-f.weary)*ease(2.6,dt);
   const plan=f.strike.step(f.swing.aim,dt,f.tech),own=f===me&&free&&f.strike.phase==='ready';
   if(f.strike.phase==='ready'&&!own){
    const breathing=Math.sin(a.t*(2.5+f.pain.agony*1.9)+a.seed);
    // Nobody to fight: the sword hangs at the side, in one hand.
    a.easy=clamp((a.easy??0)+((this.roam&&f===me||f.failing)&&!f.strike.guardHeld?dt/.45:-dt/.22),0,1);const easy=soft(a.easy);
    plan.target={sweep:a.orc?-.68:READY.sweep,raise:(f.tech?.stance.raise??f.species?.raise??.24)+.028*breathing-.13*(w.slow-1)};
    if(easy){plan.target.sweep+=(-.25-plan.target.sweep)*easy;plan.target.raise+=(-.10-plan.target.raise)*easy}
    if(easy>.02&&this.roam&&f===me)Object.assign(plan,{form:{...CARRY,hand:[-.05,-.50,.07+.55*(a.drive?.counter??0)]},slow:true});
    // The weapon has become too heavy: it hangs, and its end drags over the floor.
    else if(f.failing){plan.target.raise-=.30*f.weary;Object.assign(plan,{form:{blade:[-.16,-.93,.34],pole:CARRY.pole,hand:[-.04,-.47,.16]},slow:true})}
   }else a.easy=Math.max(0,(a.easy??0)-dt/.16);
   // Arms out for balance, whatever they were doing.
   if(f.reel.on&&f.strike.phase==='stun')plan.target={sweep:-1.05+.7*f.reel.sway,raise:.75*Math.max(0,1-f.reel.t/.45)-.45*Math.min(1,f.reel.t/.5)+.55*f.reel.sway};
   f.plan=own?free:plan;f.sharp=own?free.active:f.strike.sharp;
   f.swing.body(f.actor,f.plan.target,f.plan.active,dt,f.plan);
   {const own=f===me&&free&&f.strike.phase==='ready',o=a.drive=f.drive.step(f.strike,dt,{mirrored:f.actor.left,legs:f.grip&&!f.balance.broken&&!w.kneeling&&!w.legless&&!f.bend?w.pace<1?.6:1:0,moving:Math.min(1,a.mv),crouch:a.crouch,aim:own&&free.active?f.swing.aim:null});a.aimTwist+=o.twist;a.lean+=o.lean}
   // Bent down to the floor; or the head thrown back and then forward.
   if(a.easy){const easy=soft(a.easy);a.crouch-=.11*easy;a.lean-=.09*easy}
   const s=f.strike,nod=!f.rams?0:s.phase==='wind'?-.3*s.charge:s.cutting&&!s.spent&&s.t>.05&&s.t<.75?.7:0;f.dip+=(nod-f.dip)*ease(nod>0?18:9,dt);a.lean+=(a.orc?1.23:1.05)*soft(f.bend)+f.dip;a.nod=1.35*soft(f.bend)+Math.max(0,f.dip)*1.3;
   const h=f.pain.pose,up=1-soft(f.bend);a.drive.roll=h.roll*up;a.drive.neck=h.neck*up;a.drive.bank+=h.bank*up;a.lean+=h.lean*up;a.aimTwist+=h.twist*up;a.crouch+=h.crouch*up;a.nod+=h.nod*up;a.tilt=h.tilt*up;a.rack=h.rack*up;
   if(f.balance.stumble){
    const buckle=Math.sin(Math.PI*f.balance.stumble/.55)*up;
    // Do not bow into the blow while the head is still snapping back.
    const recover=buckle*clamp(1+h.nod*2,0,1);
    a.crouch+=.16*buckle;a.lean+=.14*recover;a.nod+=.24*recover;
   }
   const idle=f.strike.phase==='ready'&&!own;
   const breath=Math.sin(a.t*(2.5+f.pain.agony*1.9)+a.seed);
   f.idle+=((idle?1:0)-f.idle)*ease(12,dt);
   f.lowGuard+=((f.tech?.index===2?.13:0)-f.lowGuard)*ease(10,dt);
   a.crouch+=f.idle*((a.orc?.055:.035)+.016*breath+f.lowGuard);
   a.lean+=f.idle*((a.orc?.078:.018)+.06*f.pain.agony);
   // A giant has to bend down to what it is hitting.
   const reach=(other.floored||wood)&&!f.floored&&(f.strike.phase==='wind'||f.strike.cutting||f.strike.phase==='follow')?1:0;f.reach=(f.reach??0)+(reach-(f.reach??0))*ease(9,dt);
   const bow=(f.species?.stoop??0)*up+.30*f.reach;a.crouch+=bow;a.lean+=.55*bow;
   a.droop=f.idle*(w.state[f.actor.left?'armR':'armL']==='hurt'?.12:0);
   a.drive.x+=f.idle*.01*Math.sin(a.t*1.65+a.seed);
   a.drive.bank+=f.idle*.055*((w.state.armL==='hurt')-(w.state.armR==='hurt'));
   if(f.sink>.001){a.lean+=.30*f.sink;a.crouch+=.30*f.sink;a.nod-=.16*f.sink}
   a.wall=clamp((a.wall??0)+(f.shielded&&(f.strike.guarding||f.strike.phase==='ready'&&!f.boot)?(f.strike.guarding?dt/.10:(.35-(a.wall??0))*dt*8):-dt/.16),0,1);a.cast=0;
   if(f.dozing)a.nod+=.55;this.load(f,dt,a);f.reel.pose(a);
   if(f.weary>.01){const w=f.weary,slow=Math.sin(a.t*1.15+a.seed),gasp=Math.sin(a.t*4.3+a.seed);a.lean+=w*(.30+.045*gasp);a.crouch+=w*(.10+.02*gasp);a.nod+=w*(.34+.07*gasp);a.aimTwist+=.10*w*slow;a.drive.bank+=.07*w*slow;a.drive.x+=.035*w*slow;a.wall*=1-w}
   f.tech?.pose(a);if(f.boot)this.stamp(f,other,dt,events);if(f.hook)this.throwHook(f,other,dt,events);
   f.feet.step(a,dt,own&&free.active);
   f.actor.pose();f.place(dt);if(f.floored)f.rise(dt);if(f.arms>0)this.clasp(f);this.flail(f);this.grasp(f,other,dt);if(s.cutting&&s.thrusting&&!f.lunged&&f.at.distanceTo(other.at)>.95)f.push.add(V(Math.sin(a.yaw),0,Math.cos(a.yaw)).multiplyScalar(2));f.lunged=s.cutting;if(f.lifting)f.lab.stepControlled(f.pose.grip,f.pose.q,false,dt);else if(!f.grip)this.drop(f,dt);
  }
  for(const f of [me,foe]){ // the hammer comes down on the floor
   const s=f.strike,burst=f.species?.blast&&!f.down&&f.grip&&s.phase==='follow'&&f.ended===false&&[1,2,3].includes(s.way);f.ended=s.cutting?false:null;if(burst)this.blast(f,f===me?foe:me,events);
   if(!f.strike.sunk){f.slammed=false;continue}
   if(f.down||!f.grip||f.slammed||f.pose.end.y>.24)continue;f.slammed=true;events.push({type:'slam',who:f,point:f.pose.end.clone().setY(.02)});
  }
  for(const p of this.pieces)p.doll.step(this.maze);
  this.arena?.step(this,dt,events);
  for(const [a,b] of [[me,foe],[foe,me]])a.lab.updateTarget(b.actor.a.j,SCALE*b.actor.a.size);
  for(const [a,b] of [[me,foe],[foe,me]])if(!a.down&&!a.floored&&!a.hold&&(a.grip||a.rams))this.fight(a,b,dt,events,a===me&&free&&a.strike.phase==='ready');
  for(const [a,b] of [[me,foe],[foe,me]])if(a.skew)this.skewer(a,b,dt,events);
  return events;
 }
 move(f,other,walk,dt,free){
  const a=f.actor.a,s=f.strike,crawl=f.wounds.kneeling&&!f.grip&&!f.rams,n=f.bend>0||f.wounds.kneeling&&!crawl?0:Math.min(1,walk.length());
  if(!f.down&&n>0){const pace=WALK*(this.roam&&f===this.me?1.85:1)*(f.tech?f.tech.stance.speed*(1+.04*f.tech.stats.agility):1)*f.pain.walk*(crawl?.4:f.wounds.pace)*(s.guarding||s.stuck||s.phase==='stun'?.6:1)*(f.hold?.72:1)*(other.floored&&!this.roam?1.55:f===this.me&&(other.reel.on||other.failing)?1.35:1)*(f!==this.me&&this.roam?this.haste:1),d=walk.clone().normalize().multiplyScalar(n*pace*dt);a.x+=d.x;a.z+=d.z}
  a.x+=f.push.x*dt;a.z+=f.push.z*dt;f.push.multiplyScalar(Math.exp(-9*dt));if(f.reel.on){if(f.down||f.floored||f.strike.phase!=='stun')f.reel.reset();else{const [x,z]=f.reel.step(dt);a.x+=x*dt;a.z+=z*dt;f.trip=V(x,0,z)}}else f.trip=null;
  // Shoved back: the feet have to follow.
  const slide=f.wounds.kneeling?0:Math.min(.8,f.push.length()*.4),stride=f.down?0:Math.max(n,slide);a.mv+=(stride-a.mv)*ease(14,dt);a.phase+=(n||-slide)*dt*10;
  // Face the opponent, but commit to a direction once the cut is on its way.
  const locked=f.down||(free?n>0||free.active:s.cutting||s.lagging);
  const look=f.floored?null:this.roam?n>0?{x:a.x+walk.x,z:a.z+walk.z}:f!==this.me&&f.gaze||null:!f.grip&&!f.rams&&!f.lifting?f.pose.grip:other.at;
  if(!locked&&look){const most=(f.skew?3.2:f===this.me?40:8)*dt;/* nobody that heavy spins round in a blink */a.yaw+=clamp(wrap(Math.atan2(look.x-a.x,look.z-a.z)-a.yaw)*Math.min(1,(f===this.me?12:7)*(f.wounds.kneeling?.3:1)*f.pain.walk*dt),-most,most)}
 }
 separate(){
  const a=this.me.actor.a,b=this.foe.actor.a,x=a.x-b.x,z=a.z-b.z,d=Math.hypot(x,z);if(d>=GAP||d<1e-6||this.me.down||this.foe.down||this.me.floored||this.foe.floored)return;
  const k=(GAP/d-1)*(this.spar?.5:1);a.x+=x*k;a.z+=z*k;if(this.spar){b.x-=x*k;b.z-=z*k}
 }
 /** Its blow from above opens the floor: fire, in a ring, for whoever only stepped back a little. */
 blast(f,other,events){
  const a=f.actor.a,point=f.at.add(V(Math.sin(a.yaw),0,Math.cos(a.yaw)).multiplyScalar(f.species.blast)),way=other.at.sub(point),far=way.length();events.push({type:'blast',who:f,point});
  if(f.strike.spent||other.down||other.floored||far>BLAST.wide||other.tech?.action?.name==='dash')return;
  const out=other.at.sub(f.at).normalize();f.lab.hp=Math.max(1,f.lab.hp-BLAST.damage);other.push.addScaledVector(out,3);other.strike.guard(false);other.strike.stun(.35);other.heft.hit(other.at.setY(.9),out,14);events.push({type:'burnt',who:other,way:out,point,damage:BLAST.damage});
 }
 /** A hook on a chain, thrown straight at where the other one stood a moment ago. It drags him in. */
 throwHook(f,other,dt,events){
  const h=f.hook,a=f.actor.a;if(f.strike.phase!=='ready'||f.down||f.balance.broken||f.wounds.state.armL!=='ok'){f.hook=null;return}
  h.t+=dt;const hand=bone(a,7),t=h.t-HOOK.wind;h.hand=hand;
  if(t<0){a.cast=-soft(clamp(h.t/.25,0,1));a.aimTwist-=.35*a.cast;if(t<-.16)h.way=other.at.sub(f.at).normalize();return}
  if(!h.out){h.out=true;events.push({type:'cast',who:f})}
  a.cast=1;const reach=HOOK.far*(t<HOOK.fly?t/HOOK.fly:Math.max(0,1-(t-HOOK.fly)/HOOK.back)),from=f.at;
  if(!h.caught&&t<HOOK.fly&&!other.down&&!other.floored){
   const to=other.at.sub(from),along=to.dot(h.way),off=Math.abs(to.x*h.way.z-to.z*h.way.x);
   if(along>0&&along<reach&&off<HOOK.wide&&other.tech?.action?.name!=='dash'){
    h.caught=true;h.t=HOOK.wind+HOOK.fly+HOOK.back*(1-along/HOOK.far);const way=h.way.clone().negate();
    other.push.addScaledVector(way,Math.max(0,along-1.0)*9);other.strike.guard(false);other.strike.stun(.5);other.heft.hit(other.at.setY(1.25),way,18);f.lab.hp=Math.max(1,f.lab.hp-HOOK.damage);events.push({type:'hooked',by:f,who:other,way,point:other.at.setY(1.25),damage:HOOK.damage});
   }
  }
  h.tip=h.caught?other.at.setY(1.25):from.clone().addScaledVector(h.way,Math.max(.4,reach)).setY(1.25);
  if(t>HOOK.fly+HOOK.back)f.hook=null;
 }
 /** A heavy boot to the chest, for whoever keeps too close. */
 stamp(f,other,dt,events){
  const b=f.boot,a=f.actor.a;if(f.strike.phase!=='ready'||f.down||f.balance.broken){f.boot=null;return}
  b.t+=dt/.78;const u=Math.sin(Math.PI*clamp(b.t,0,1))**2,foot=a.drive.feet[1];
  if(f.shielded){a.cast=u;a.drive.z+=.20*u;a.lean+=.14*u;a.aimTwist+=.45*u}else{foot.z+=.90*u;foot.lift+=.62*u;foot.tip-=1.0*u;a.drive.z+=.10*u;a.drive.x+=.085*u;a.lean-=.24*u;a.aimTwist+=.3*u}
  if(!b.spent&&b.t>=.47){
   b.spent=true;const way=other.at.sub(f.at),far=way.length();way.normalize();
   if(far<1.22&&!other.down&&!other.floored&&way.dot(V(Math.sin(a.yaw),0,Math.cos(a.yaw)))>.7){
    other.push.addScaledVector(way,4.6);other.strike.guard(false);other.strike.stun(.42);other.heft.hit(other.at.setY(1.2),way,20);f.lab.hp=Math.max(1,f.lab.hp-5);events.push({type:'kick',way,who:other,by:f,shield:f.shielded});
   }
  }
  if(b.t>=1)f.boot=null;
 }
 /** Nearly dead is out of the fight, for good. */
 wane(events){
  const f=this.foe,hp=this.me.lab.hp,full=f.species?.health??100;if(f.down)return;
  if(f.failing){if(hp>full*.5)f.failing=f.sag=false;return}if(hp<=0||hp>full*FAINT.at)return;
  f.failing=true;f.boot=f.hook=null;f.strike.guard(false);f.strike.held=false;if(f.strike.phase!=='stun')f.strike.cancel();f.sharp=false;this.brain.attack=this.brain.cover=this.brain.seen=null;this.brain.tired=0;events.push({type:'failing',who:f});
 }
 /** The free hand: in the air while it reels, on the wound when it is nearly over. */
 flail(f){
  const r=f.reel,w=soft(f.weary)*(1-r.k),k=r.on?soft(Math.min(1,r.t/.12,r.left/.25)):w;if(k<.01||f.down||f.floored||f.skew||f.clutch>0||f.actor.left||['cut','broken'].includes(f.wounds.state.armL))return;
  const a=f.actor.a,q=a.size,front=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),left=V(front.z,0,-front.x);
  const to=r.on?bone(a,3).addScaledVector(left,.42*q).addScaledVector(front,(.10+.34*Math.cos(Math.PI*r.t/REEL.step))*q).add(V(0,(.10+.30*Math.sin(Math.PI*r.t/REEL.step))*q,0)):bone(a,0).lerp(bone(a,1),.42).addScaledVector(front,.19*q).addScaledVector(left,.03);
  const s=reachLeft(f.actor,bone(a,7).lerp(to,k*(1-f.swing.both)));a.j.set(s.arm.elbow.toArray(),15);a.j.set(s.arm.wrist.toArray(),21);
 }
 /** It takes hold of the steel in its belly with its free hand. */
 grasp(f,other,dt){
  const on=other.skew&&!f.down&&f.wounds.state.armL==='ok'&&!f.actor.left&&!f.both;f.clutch=clamp(f.clutch+(on?dt/.22:-dt/.3),0,1);if(!f.clutch||f.down||f.wounds.out('armL'))return;
  const a=f.actor.a,p=other.pose,to=on?f.seize=p.grip.clone().lerp(p.end,clamp(.42+.03*Math.sin(this.time*31),0,1)):f.seize,r=reachLeft(f.actor,bone(a,7).lerp(to,soft(f.clutch)));a.j.set(r.arm.elbow.toArray(),15);a.j.set(r.arm.wrist.toArray(),21);
 }
 /** a's blade is in b. Where the hand goes, b has to go too; every wrench tears the wound further. */
 skewer(a,b,dt,events){
  const k=a.skew,s=a.strike,A=a.actor.a,B=b.actor.a,belly=()=>bone(B,0).lerp(bone(B,1),k.f);if(a.down||b.down||!a.grip){a.skew=null;if(s.stuck)s.phase='ready';return}
  const E=belly(),grip=a.pose.grip,dir=E.clone().sub(grip).normalize();
  if(!s.stuck){ // out again, the way it was hauled
   a.skew=null;const side=Math.abs(k.tug.x)>.5&&k.wrenches>0,boot=k.kick>0,away=b.at.sub(a.at).normalize(),across=V(-Math.cos(A.yaw),0,Math.sin(A.yaw)).multiplyScalar(Math.sign(k.tug.x)),way=side?across:dir.clone().negate();
   const damage=boot?9:5+3*Math.min(3,k.wrenches)+(side?14:0);this.hurt(a,damage);
   if(boot){if((b.species?.poise??0)>=.7||!this.topple(b,away,3.9,events)){b.push.addScaledVector(away,4.2);b.heft.hit(E,away.clone().add(V(0,.25,0)),45);b.strike.stun(.95)}}else{b.push.addScaledVector(way,side?1.6:1.1);b.heft.hit(E,way,side?34:22);b.strike.stun(.6)}
   b.chain=2;b.calm=1.4;b.pain.hit(damage*2,Math.sign(k.tug.x)||1,'torso');events.push({type:'rip',by:a,who:b,point:E,way,side,boot,wrenches:k.wrenches,out:away.clone().negate()});
   if(a.lab.hp===0)this.finish(a,b,{point:E,way:boot?away:way,speed:boot?2.6:1.8},side?{mode:'waist',f:clamp(k.f,.28,.5),slope:0}:null,events);return;
  }
  k.tug={...s.tug};k.kick=s.kick;k.time+=dt;
  // The wound stays at its place on the blade: haul the body there.
  const at=grip.clone().addScaledVector(V(0,1,0).applyQuaternion(a.pose.q),k.deep),off=at.sub(E),flat=off.clone().setY(0),far=flat.length();
  if(far>1e-4&&!s.kick){const go=Math.min(far*(1-Math.exp(-22*dt)),4*dt);B.x+=flat.x/far*go;B.z+=flat.z/far*go;this.ground(B,.25)}
  b.heft.haul(off.clone().multiplyScalar(160).clampLength(0,42),dt);b.push.multiplyScalar(Math.exp(-20*dt));b.strike.stun(.25);b.chain=2;b.calm=1.4;
  s.wedge=E.clone().sub(grip).normalize().applyAxisAngle(V(0,1,0),-A.yaw).toArray();if(a.actor.left)s.wedge[0]*=-1;
  if(s.work>=STUCK.work&&k.time-(k.last??-1)>.26){
   k.last=k.time;
   s.work=0;k.wrenches++;const way=V(-Math.cos(A.yaw)*s.tug.x,s.tug.y*.6,Math.sin(A.yaw)*s.tug.x).addScaledVector(dir,s.tug.y*.6);if(way.lengthSq()<.01)way.copy(dir);way.normalize();
   this.hurt(a,4);b.heft.hit(E,way,16);b.pain.hit(26,Math.sign(s.tug.x)||1,'torso');events.push({type:'wrench',by:a,who:b,point:E,way,out:dir.clone().negate(),wrenches:k.wrenches});
   if(a.lab.hp===0){const side=Math.abs(s.tug.x)>.5;a.skew=null;s.phase='follow';s.time=0;this.finish(a,b,{point:E,way,speed:1.8},side?{mode:'waist',f:clamp(k.f,.28,.5),slope:0}:null,events)}
  }
 }
 hurt(a,damage){a.lab.hp=Math.max(0,a.lab.hp-damage)}
 /** b dies: in one piece, or in two. */
 finish(a,b,blow,plan,events){
  if(plan&&b.wounds.maim){const piece=b.split(blow,plan);this.pieces.push(piece);events.push({type:'halved',by:a,who:b,piece,half:b.half,point:blow.point,way:blow.way})}else b.collapse(blow);
  events.push({type:'down',who:b});
 }
 /** How a deadly blow parts the body, or null. Level blows take the waist, slanting ones go across, straight ones from head to groin. */
 parting(a,b,hit){
  const way=a.strike.way,trunk=hit.id==='torso'||hit.id.startsWith('shoulder'),line=way%4===2;if(!b.wounds.maim||manner(a.kind)==='mace'||hit.ram||way===THRUST||!(trunk||way%4===0&&/upper|fore|hand/.test(hit.id)/* through the arm and on */||line&&hit.id==='head'&&!b.wounds.beheaded))return null;
  if(line&&!b.wounds.beheaded)return {mode:'length',f:.5,slope:0};
  const A=b.actor.a,P=bone(A,0),N=bone(A,1),m=bladesMeet(a.pose.grip,a.pose.end,P,N).point,f=m.sub(P).dot(N.clone().sub(P))/N.distanceToSquared(P);
  const facing=Math.sign(V(Math.cos(A.yaw),0,-Math.sin(A.yaw)).dot(V(-Math.cos(a.actor.a.yaw),0,Math.sin(a.actor.a.yaw))))||1;
  return {mode:'waist',f:clamp(f,.30,way%2?.50:.55),slope:way%2?(way%4===1?.62:-.62)*facing:0};
 }
 /** Head first into the other one. @returns what a weapon would: null, a hit or {warded} */
 ram(a,b,dt,ward){
  const s=a.strike,to=b.at.sub(a.at),far=to.length(),A=a.actor.a;if(!s.cutting||s.spent||s.t<.12||s.t>.72)return null;
  const way=V(Math.sin(A.yaw),0,Math.cos(A.yaw));if(far>.6)a.push.copy(way.clone().multiplyScalar(a.wounds.kneeling?1:2.6));
  const head=bone(A,2),gap=bladesMeet(head,head.clone().add(V(0,.01,0)),bone(b.actor.a,0),bone(b.actor.a,1)).gap;
  if(gap>.44||to.normalize().dot(way)<.6||b.down)return null;s.spent=true;a.push.multiplyScalar(-.25);if(ward)return {warded:true};
  const damage=Math.round(8+7*s.charge);a.lab.hp=Math.max(0,a.lab.hp-damage);a.lab.hits++;return a.lab.lastHit={id:'torso',label:'軀幹',damage,force:damage,point:bone(A,2).lerp(bone(b.actor.a,1),.5),speed:3,ram:true};
 }
 fight(a,b,dt,events,free){
  const tip=a.pose.end.clone(),swingWay=tip.clone().sub(a.lastTip??tip).normalize(),ward=!free&&a.sharp&&b.wards(a),from=p=>p.grip;
  // Struck while the weapon is not back yet: no guard, no footing, and it hurts more.
  const open=b.strike.lagging;let stop=null;a.lastTip=tip;
  if(ward&&a.grip){const m=bladesMeet(from(a.pose),a.pose.end,from(b.pose),b.pose.end);if(m.gap<.10)stop=m.point}
  a.lab.bite=free?0:a.strike.bite/a.wounds.slow;a.lab.power=(open||b.floored?1.35:1)*(b.unaware?2:1)*(a.tech?a.tech.stance.power*(free?1:a.tech.effort):1)*a.force*(b.hide??1)*a.wounds.strength*(free?1:a.strike.power*(.5+.5*Math.min(1,a.strike.charge/.5)));// a hurried tap is half a blow
 a.lab.ward=ward;a.lab.thrust=!free&&a.strike.thrusting;
  const stab=!free&&a.strike.thrusting&&manner(a.kind)==='sword';
  const hit=a.grip?a.lab.stepControlled(a.pose.grip,a.pose.q,a.sharp&&!stop,dt):this.ram(a,b,dt,b.wards(a));
  if(hit?.warded)stop=a.rams?bone(a.actor.a,2).lerp(b.pose.grip,.5):bladesMeet(from(a.pose),a.pose.end,from(b.pose),b.pose.end).point;
  const away=b.at.sub(a.at).normalize();
  if(stop){
   const perfect=b===this.me&&b.strike.fresh,shaky=b.wounds.shaky&&!perfect;
   b.tech?.block(b.strike,perfect);
   events.push({type:'block',by:b,perfect,point:stop,shield:b.shielded});
   const broken=b===this.foe&&this.pressure(3+33*a.strike.charge,events,true);
   a.strike.stun(broken?.18:perfect?1.05:shaky?.35:.60,true);if(shaky&&!broken)b.strike.stun(.28);a.swing.recoil();b.swing.jar(away.clone().multiplyScalar(-1));
   if(a.kind==='maul'&&!perfect&&b===this.me){ // nobody stops that with a sword: it goes through the guard
    const dealt=Math.round(11*a.force*a.strike.power);a.lab.hp=Math.max(1,a.lab.hp-dealt);b.strike.guard(false);b.strike.stun(.62);b.push.addScaledVector(away,2.6);a.strike.stun(.75,true);events.push({type:'crush',who:b,way:away,point:stop,damage:dealt});
   }
   if(perfect)a.push.addScaledVector(away,-2.2);else b.push.addScaledVector(away,1+1.4*a.strike.charge);
   b.heft.hit(stop,away.clone().multiplyScalar(.6).addScaledVector(swingWay,.6),5+8*a.strike.charge);if(b===this.foe&&!broken)this.brain.warded(!!b.species?.riposte);
  }else if(hit){
   if(a.tech?.automatic==='finish'&&(b.balance.broken&&b.kneel>.5||b.floored||b.failing)){
    // On its knees it is over. Somebody who was only kicked over may live through it.
    const more=b.floored&&!b.balance.broken&&!b.failing?Math.min(a.lab.hp,45):a.lab.hp;hit.damage+=more;a.lab.hp-=more;hit.execution=a.lab.hp===0;
    // Ending it cleanly steadies the nerves.
    if(hit.execution){const was=b.lab.hp;b.lab.hp=Math.min(Math.max(was,a.tech.health),was+MEND+(a.gifts?.mend??0));a.tech.energy=Math.min(a.tech.max,a.tech.energy+40);hit.mend=b.lab.hp-was}
   }
   if(a.gifts?.leech&&!free)b.lab.hp=Math.min(Math.max(b.lab.hp,a.tech.health),b.lab.hp+a.gifts.leech);
   if(free)a.swing.impact();else{a.strike.impact();a.swing.impact()}
   b.shock=.99;b.stung=true;hit.stab=stab;const plan=a.lab.hp===0&&!free?this.parting(a,b,hit):null;
   // Driven the way the weapon was going, not just backwards.
   const drive=away.clone().multiplyScalar(.45).addScaledVector(swingWay,.85).normalize(),flat=drive.clone().setY(0);if(b.floored?.phase==='fall')b.floored.doll.shove((i,p)=>{const k=.06*hit.force*Math.exp(-3*Math.hypot(p[0]-hit.point.x,p[1]-hit.point.y,p[2]-hit.point.z));return [drive.x*k,.2*k,drive.z*k]});else b.heft.hit(hit.point,drive,hit.force);
   const shove=Math.max(.55,flat.length())*knock(a.kind,hit.force);
   const recoil=b.pain.feels&&!stab&&!b.wounds.kneeling;
   const strength=a.tech?.stats.strength??0;
   if(recoil)flat.addScaledVector(away,.24);
   b.push.addScaledVector(flat.normalize(),(recoil?Math.min(4.24+.24*strength,shove*1.12*(1+.07*strength)):shove)*(b.wounds.kneeling?.5:1));
   const blow={point:hit.point.clone(),way:away.clone().multiplyScalar(.8).add(swingWay.clone().multiplyScalar(.6)).normalize(),speed:1.5+1.3*(free?.3:a.strike.charge)};
   const wound=plan&&!/upper|fore|hand/.test(hit.id)?null:b.wounds.take(hit.id,(1-.06*(b.tech?.stats.vitality??0))*(1+(a.gifts?.limb??0)/100)*hit.force*(stab?.6:1)/* a hole, not a cut *//(b.species?.tough??1),manner(a.kind),{deadly:a.lab.hp===0&&!stab});hit.wound=wound;
   if(wound?.state==='cut')this.sever(a,b,wound.cut,blow,events);
   else if(wound)events.push({type:wound.state,who:b,limb:wound.limb,point:hit.point});
   if(b.grip?b.wounds.out(b.grip):b.lifting&&!b.wounds.hand)b.disarm(blow.way.clone().multiplyScalar(1.6));
   if(b.wounds.legless||b.wounds.beheaded)a.lab.hp=0;
   const side=swingWay.dot(V(Math.cos(b.actor.a.yaw),0,-Math.sin(b.actor.a.yaw)));
   const burst=b.pain.hit(hit.force,side,hit.id,{vertical:swingWay.y,lost:!!wound&&wound.state!=='hurt'});
   if(burst&&a.lab.hp>0)events.push({type:'roar',who:b});
   const ends=[];if(a.lab.hp===0)this.finish(a,b,blow,plan,ends);
   else if(a===this.me&&stab&&hit.id==='torso'&&a.strike.cutting&&!b.floored){ // in to the hilt, and there it stays
    const A=b.actor.a,P=bone(A,0),N=bone(A,1),p=bladesMeet(a.pose.grip,a.pose.end,P,N).point;a.skew={who:b,f:clamp(p.sub(P).dot(N.clone().sub(P))/N.distanceToSquared(P),.22,.62),deep:.52,time:0,wrenches:0,tug:{x:0,y:0}};
    a.strike.stick();b.push.set(0,0,0);b.strike.stun(.3);ends.push({type:'stab',by:a,who:b,point:hit.point});
   }
   else if(wound&&wound.state!=='hurt'){b.strike.stun(Math.max(.95,b.balance.broken));b.chain=2;b.calm=1.4}
   else if(open&&b.strike.lag-b.strike.time>.45)b.chain=Math.min(3,b.chain+1); // it cannot even flinch away: the opening lasts
   else if(!b.balance.broken&&(b===this.me||this.spar)&&!this.steady(b,free?0:a.strike.charge)){
    // Each further blow in a row staggers less, so nobody is locked down.
    b.strike.stun(Math.max(b.reel.left,(.38+.15*(free?0:a.strike.charge))*.62**b.chain*b.wounds.daze));b.chain=Math.min(3,b.chain+1);b.calm=1.4;
   }
   if(a.kind==='maul'&&b===this.me&&!b.down&&a.strike.charge>.5)this.topple(b,away,3.4,events);
   if(b===this.foe&&!b.down&&!a.skew){
    if(!wound||wound.state==='hurt'){
     const weight=a.kind==='mace'?1.35:a.kind==='axe'?1.2:1;
     const commitment=free?1:.2+.8*a.strike.charge;
     this.pressure(Math.min(64,hit.force*1.45*weight)*commitment*(open?1.3:1),events,false);
    }
    if(!b.balance.broken&&!b.floored)this.brain.struck(a.strike.way);
   }
   Object.assign(hit,{kind:manner(a.kind),open,blade:[a.pose.grip.clone(),a.pose.end.clone()],way:blow.way,swing:swingWay});events.unshift({type:'hit',by:a,who:b,hit,way:blow.way,halved:!!plan});events.push(...ends);
  }
 }
 // A blocked blow still costs balance, but only a full break opens the guard.
 pressure(amount,events,blocked){
  const f=this.foe,s=f.strike;
  if(f.wounds.kneeling||f.lifting||!f.grip||f.floored||f.down)return false;
  const effect=f.balance.add(amount);
  if(!effect)return false;
  events.push({type:effect,who:f,blocked});
  if(effect==='stumble'){
   if(!blocked){s.stun(Math.max(.58,f.reel.left));f.sharp=false}
   return false;
  }
  this.brain.attack=this.brain.cover=this.brain.seen=null;
  this.brain.guardTime=0;this.brain.rest=.2;f.reel.reset();
  s.cancel();s.guard(false);s.stun(f.balance.broken);f.sharp=false;
  f.chain=3;f.calm=2;
  return true;
 }
 /** A limb comes off: the body keeps a stump, the rest flies on its own. */
 sever(a,b,cut,blow,events){
  const A=b.actor.a,j=A.j.slice(),[n,m]=cut.bone,at=V(...[0,1,2].map(k=>j[n*3+k]+(j[m*3+k]-j[n*3+k])*cut.at)),out=bone(A,m).sub(bone(A,n)).normalize();
  const left=bone(A,3).sub(bone(A,4)).normalize();j.set(at.toArray(),cut.piece[0]*3);b.actor.lose(cut);a.lab.detach(cut.parts);
  const spin=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(7),leg=cut.limb[0]==='l',up=leg?.9:2.3,go=leg?1.1:2;
  const doll=new Doll(j,{scale:SCALE*A.size,live:new Set(cut.piece),velocity:(i,p)=>{const o=V(...p).sub(at).cross(spin);return [blow.way.x*go+o.x,up+o.y,blow.way.z*go+o.z]}});
  const piece={owner:b,cut,doll,left};this.pieces.push(piece);events.push({type:'cut',who:b,limb:cut.limb,cut,piece,point:at,out,way:blow.way});
 }
 /** Nobody there: the foe of a dungeon that has not been met yet. */
 absent(f){return f===this.foe&&(this.maze?!this.about:this.roam)}
 /** Health goes, and if it was the last of it, so does the fighter. cause: for whoever shows it. least: what it cannot fall below. */
 harm(f,damage,blow,events,cause,least=0){
  const by=f===this.me?this.foe:this.me;if(f.down||damage<=0)return;by.lab.hp=Math.max(least,by.lab.hp-damage);events.push({type:'harm',who:f,damage,cause,point:blow.point});if(f===this.foe)f.stung=true;
  if(!by.lab.hp)this.finish(by,f,blow,null,events);
 }
 /** Kicked, thrown or blown off its feet. @returns false when it stays on them */
 topple(f,way,speed,events){if(f.hold)this.release(f);if(f.floored?.phase==='fall'){f.floored.doll.shove((i,p)=>[way.x*speed*.5,.9,way.z*speed*.5]);f.floored.t=Math.min(f.floored.t,.3);return true}if(!f.topple(way,speed))return false;if(f===this.foe){this.brain.attack=this.brain.cover=this.brain.seen=null;f.stung=true}events.push({type:'toppled',who:f,way});return true}
 ignite(f,events){if(f.down||f.species?.blast||f.species?.id==='imp')return;if(f.burn<=0){events.push({type:'ablaze',who:f});f.singe=0}f.burn=Math.max(f.burn,FIRE.burn);if(f===this.foe)f.stung=true}
 /** Burning. To roll away puts it out. */
 scorch(f,dt,events){
  f.burn-=dt;if(f.tech?.action?.name==='dash'){f.burn=0;events.push({type:'quenched',who:f});return}
  f.singe+=dt*FIRE.bite*(f===this.me?.6:1);if(f.singe>=3){f.singe-=3;this.harm(f,3,{point:f.at.setY(1),way:V(0,0,0),speed:.5},events,'fire')}
 }
 /** Something heavy and wooden hits somebody. */
 bowled(f,way,speed,point,events){
  const giant=(f.species?.poise??0)>=.7;this.harm(f,Math.round(clamp(speed*1.9,4,17)),{point,way,speed:2.2},events,'barrel');if(f.down)return;
  f.strike.guard(false);if(speed>4.2&&(!giant||f.balance.broken)&&this.topple(f,way,clamp(speed*.5,2.4,4.2),events))return;
  f.push.addScaledVector(way,speed*(giant?.25:.5));f.heft.hit(point,way,clamp(speed*5,12,45));f.strike.cancel();f.strike.stun(.6);if(f===this.foe)this.pressure(clamp(speed*11,20,85),events,false);
 }
 /** Where the feet are, after the walk and the shove: walls that stop it, edges that do not. */
 footing(f,dt,events){
  const a=f.actor.a,go=f.trip?f.push.clone().add(f.trip):f.push,speed=go.length(),x=a.x,z=a.z,loose=speed>1.5;this.ground(a,.3*a.size,loose);f.dazed=Math.max(0,f.dazed-dt);if(!this.maze)return;
  const n=V(a.x-x,0,a.z-z),into=n.length()>1e-4?-go.dot(n.normalize()):0;
  if(into>HARM.wall&&!f.dazed){f.dazed=.5;if(f.trip)f.reel.start(n,f.reel.power*.45);f.push.addScaledVector(n,into*1.15);this.crash(f,V(a.x,1,a.z),n,into,events)}
  if(this.maze.over(a))this.plunge(f,go.clone(),events);else if(!loose)f.safe={x:a.x,z:a.z};
 }
 /** Against a wall. n: out of it. */
 crash(f,at,n,speed,events){
  const what=this.maze.what({x:at.x-n.x*(.3*f.actor.a.size+.25),z:at.z-n.z*(.3*f.actor.a.size+.25)}),way=n.clone().negate(),foe=f===this.foe,point=at.clone().addScaledVector(way,.22);
  if(what==='^'){
   const damage=foe?HARM.spike:HARM.spikeMe;events.push({type:'impaled',who:f,point,way});this.harm(f,damage,{point,way,speed:1},events,'spike');
   if(f.down&&f.doll){const p=f.doll.p;f.doll.pins=[0,1].map(k=>[k,p[k*3]+way.x*.12,Math.max(p[k*3+1],k?1.15:.72),p[k*3+2]+way.z*.12])}else{f.strike.guard(false);f.strike.stun(1);if(foe)this.pressure(60,events,false)}
   return;
  }
  if(what==='F')this.ignite(f,events);
  events.push({type:'thud',who:f,point,speed});this.harm(f,HARM.thud+Math.round(Math.max(0,speed-3)),{point,way,speed:1},events,'wall',foe?0:1);if(!f.down){f.strike.stun(Math.max(.45,f.reel.left));if(foe)this.pressure(34,events,false)}
 }
 /** Over the edge. Monsters do not come back; the player gets hold of the rim, if there is enough left of him. */
 plunge(f,go,events){
  events.push({type:'plunge',who:f,point:f.at});if(f.hold)this.release(f);const mine=this.foe.lab.hp;
  if(f===this.me&&mine>HARM.fall){const p=f.safe??f.at;f.floored=null;Object.assign(f.actor.a,{x:p.x,z:p.z});f.push.set(0,0,0);f.strike.stun(.7);this.harm(f,HARM.fall,{point:f.at,way:V(),speed:0},events,'fall');return}
  const way=go.setY(0);if(way.length()<.5)way.copy(f.at.sub(V(f.safe?.x??f.at.x,0,f.safe?.z??f.at.z)));if(way.lengthSq()<1e-4)way.set(0,0,1);way.normalize();if(f.floored)f.floored=null;
  this.harm(f,999,{point:f.at.setY(1),way:way.clone().setY(-.3),speed:1.6},events,'fall');
 }
 /** Flying and lying. */
 sprawl(f,other,dt,events){
  const o=f.floored,a=f.actor.a,d=o.doll,from=a.j.slice();o.t+=dt;d.step(this.maze);a.j.set(d.p);f.strike.phase='stun';f.strike.stunned=.3;f.strike.time=0;f.plan=null;f.sharp=false;a.ouch=0;
  if(f.grip)f.trail(from,d.landed?ease(6,dt):0);const p=bone(a,0);a.x=p.x;a.z=p.z;if(f.grip)f.lab.stepControlled(f.pose.grip,f.pose.q,false,dt);else this.drop(f,dt);
  if(p.y<-.55){this.plunge(f,V(p.x-from[0],0,p.z-from[2]).divideScalar(dt),events);return}
  if(d.knock){const k=d.knock;d.knock=null;if(!f.dazed&&k.speed>HARM.wall){f.dazed=.6;const n=V(k.way[0],0,k.way[1]);this.crash(f,V(...k.point).addScaledVector(n,.1),n,k.speed,events);if(f.down)return}}f.dazed=Math.max(0,f.dazed-dt);
  if(o.t<(f===this.me?SPRAWL.quick:SPRAWL.lie)||!d.landed&&o.t<2.4||other.tech?.automatic==='finish'&&o.t<3.2)return;
  // Up: where the hips and the feet are, looking the way the body faced.
  const u=bone(a,1).sub(p),front=bone(a,3).sub(bone(a,4)).cross(u),s=front.y>0?-1:1,feet=bone(a,13).add(bone(a,14)).multiplyScalar(.5);o.phase='rise';o.from=Float64Array.from(a.j);o.q=f.pose.q.clone();const n=(7+(f.actor.left?0:1))*3;o.hand=[a.j[n],a.j[n+1],a.j[n+2]];o.off=V();
  a.x=p.x+(feet.x-p.x)*.4;a.z=p.z+(feet.z-p.z)*.4;this.ground(a,.3*a.size);if(Math.hypot(u.x,u.z)>.05)a.yaw=Math.atan2(u.x*s,u.z*s);f.heft.reset();f.feet.reset(a);f.drive.reset();f.kneel=1;f.swing.twist=null;a.mv=0;
 }
 /** Take hold of the barrel in front, or throw the one in hand. @returns what was done */
 handle(events=[]){
  const f=this.me,p=f.hold;if(f.down||f.floored)return null;
  if(p){const foe=this.foe,aim=!foe.down&&!this.absent(foe)&&foe.at.distanceTo(f.at)<9&&(!this.maze||this.maze.sees(f.actor.a,foe.actor.a));f.hold=null;f.heave=1;this.arena.fling(p,f,MIGHT.throw*(1+.03*(f.tech?.stats.strength??0)),2.1,aim?foe.at.setY(foe.floored?.3:1.0):null);return 'throw'}
  if(!this.arena||f.strike.phase!=='ready'||f.tech?.busy||f.strike.guardHeld||!f.grip||f.skew||f.wounds.state.armL!=='ok'&&f.wounds.state.armL!=='hurt')return null;
  const q=this.arena.ahead(f,1.0,.1);if(!q)return null;this.arena.take(q,f);f.hold=q;f.liftFrom=q.at.clone();return 'lift';
 }
 release(f){const p=f.hold;if(!p)return;f.hold=null;this.arena.drop(p)}
 /** Back and knees of whoever carries something. */
 load(f,dt,a){
  if(f.hold&&(f.strike.phase==='stun'||f.balance.broken))this.release(f);if(f.hold){f.strike.guard(false);f.strike.cancel()}
  f.arms=clamp(f.arms+(f.hold?dt/.34:-dt/.20),0,1);f.heave=Math.max(0,f.heave-dt/.38);const low=f.hold?Math.sin(Math.PI*f.arms):0;a.crouch+=.34*low+.04*f.arms;a.lean+=.42*low-.10*f.arms+.50*Math.sin(Math.PI*f.heave);
 }
 /** Both hands round it. */
 clasp(f){
  const a=f.actor.a,p=f.hold,k=soft(f.arms),front=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),left=V(front.z,0,-front.x),chest=bone(a,3).add(bone(a,4)).multiplyScalar(.5);
  const at=chest.clone().addScaledVector(front,.40*a.size).add(V(0,.05,0));if(p){const c=(f.liftFrom??at).clone().lerp(at,k);this.arena.carry(p,c,new Quaternion().setFromAxisAngle(V(0,1,0),a.yaw).multiply(new Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2*k)));f.grasped=c}
  const c=p?f.grasped:at,L=c.clone().addScaledVector(left,.22).add(V(0,-.14,0)),R=c.clone().addScaledVector(left,-.22).add(V(0,-.14,0)),r=reachLeft(f.actor,bone(a,7).lerp(L,k));
  a.j.set(r.arm.elbow.toArray(),15);a.j.set(r.arm.wrist.toArray(),21);const s=armSolution(f.actor,bone(a,8).lerp(R,k),V(-.75,-.6,-.3).applyAxisAngle(V(0,1,0),a.yaw));applyArm(f.actor,s);
  f.pose={...f.pose,off:null,upperQ:null,foreQ:null,loaded:k>.15};
 }
 /** A light blow does not stop a wind-up that is nearly ready, or a cut under way. */
 steady(b,charge){const s=b.strike;return !s.lagging&&charge<(b.species?.poise??.25)&&(s.cutting||s.phase==='wind'&&s.charge>.12)}
 /** A fallen fighter lets go: the weapon drops and settles flat. */
 drop(f,dt){
  const p=f.pose;f.fallSpeed+=9*dt;p.grip=p.grip.clone().addScaledVector(f.fling,dt);f.fling.multiplyScalar(Math.exp(-(p.grip.y<=.05?9:.5)*dt));this.ground(p.grip,.06,true);const low=this.maze?.over(p.grip)?-DEPTH+.04:.04;if(p.grip.y<-.05&&low>0)this.maze.down(p.grip,.06);p.grip.y=Math.max(low<0||p.grip.y<-.05?-DEPTH+.04:.04,p.grip.y-f.fallSpeed*dt);if(p.grip.y<=low)f.fallSpeed=0;
  const blade=V(0,1,0).applyQuaternion(p.q),flat=blade.clone().setY(0);if(flat.lengthSq()<1e-4)flat.set(1,0,0);
  flat.normalize();// the flat of the blade comes to lie on the floor
  const x=V(0,V(1,0,0).applyQuaternion(p.q).y<0?-1:1,0);p.q=p.q.clone().slerp(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,flat,V().crossVectors(x,flat))),ease(7,dt));
  p.end=p.grip.clone().add(V(...WEAPONS[f.kind].end).applyQuaternion(p.q));p.upperQ=p.foreQ=null;f.lab.stepControlled(p.grip,p.q,false,dt);
 }
}
export {WAYS};
