import {applyArm,bone,V} from './models.js';
import {SCALE} from './castle/pose.js';
import {Swing,READY} from './control.js';
import {Strike,WAYS,mirrorWay,wayGap} from './strike.js';

// Two fighters under the same rules. Each one's `lab` carries its own weapon and the other one's body.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(r,dt)=>1-Math.exp(-r*dt);
export const WALK=1.25,GAP=.49,AREA={x:2.6,back:-2.2,front:2.6};
const zone=id=>id.startsWith('head')?'head':/^(shin|thigh|foot)/.test(id)?'leg':id==='torso'?'torso':'arm';

export class Fighter{
 constructor(actor,lab,{kind='sword',force=1,tempo=1}={}){
  Object.assign(this,{actor,lab,force,swing:new Swing,strike:new Strike});this.strike.slow=tempo;this.reset(kind);
 }
 /** Call again after moving the actor to its starting place. */
 reset(kind=this.kind){
  this.kind=kind;this.swing.reset(kind);this.strike.reset(kind);this.push=V();this.shock=0;this.chain=this.calm=0;this.fallSpeed=0;this.down=false;
  Object.assign(this.actor.a,{fall:0,fallDir:-1,ouch:0,stag:0,mv:0,phase:0,stableCombat:true});
  this.swing.body(this.actor,READY,false,1/120);this.actor.pose();this.place(1/120);
  this.lab.makeWeapon(kind,this.pose.grip,this.pose.q,true);this.lab.reset();
 }
 place(dt){this.pose=this.swing.arm(this.actor,dt);applyArm(this.actor,this.pose.arm)}
 get at(){return V(this.actor.a.x,0,this.actor.a.z)}
 /** True when a cut that the attacker started on `way` meets this fighter's guard. */
 wards(attacker){
  const a=this.actor.a,to=attacker.at.sub(this.at),facing=Math.abs(wrap(Math.atan2(to.x,to.z)-a.yaw))<1.2;
  return !this.down&&facing&&this.strike.covers(mirrorWay(attacker.strike.way));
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
 reset(){this.rest=1.6;this.side=1;this.sideTime=0;this.attack=null;this.seen=null;this.guardTime=0;this.hurt=0;this.cover=null;this.repeats=0;this.lastWay=-1}
 pick(me,foe){ // prefer a side the other one is not guarding
  let way=Math.floor(this.random()*8);
  if(foe.strike.guarding&&this.random()<.65)for(let i=0;i<6&&wayGap(mirrorWay(way),foe.strike.guardWay)<=1;i++)way=Math.floor(this.random()*8);
  return way;
 }
 step(me,foe,dt){
  const r=this.random,s=me.strike,o=foe.strike,dist=me.at.distanceTo(foe.at);
  this.hurt=Math.max(0,this.hurt-dt*.35);this.sideTime-=dt;if(this.sideTime<=0){this.sideTime=.8+r()*1.6;this.side=r()<.25?0:r()<.5?-1:1}
  // Watch the opponent: every new wind-up, or change of side, has to be read again. That is what feints beat.
  const danger=!foe.down&&(o.phase==='wind'||o.cutting)&&dist<1.75;
  if(!danger)this.seen=null;
  else if(!this.seen||(this.seen.way!==o.way&&!o.cutting)){
   const fresh=!this.seen;if(fresh){this.repeats=o.way===this.lastWay?this.repeats+1:0;this.lastWay=o.way}
   const will=fresh?r()<Math.min(.9,.38+.14*this.repeats+.35*this.hurt):this.seen.will;
   this.seen={way:o.way,wait:(.20+r()*.16)/(1+.6*this.hurt),will};
  }
  if(this.seen)this.seen.wait-=dt;
  const ward=this.seen&&this.seen.will&&this.seen.wait<=0&&!this.attack&&!s.cutting&&this.guardTime<1.5;
  // Just hit: cover up on a guess instead of waiting to read the next blow.
  if(this.cover&&(this.cover.time-=dt)<=0)this.cover=null;
  if(ward){s.guardWay=mirrorWay(this.seen.way);s.guard(true)}else if(this.cover&&!this.attack&&!s.cutting){if(!s.guardHeld)s.guardWay=this.cover.way;s.guard(true)}else if(s.guardHeld&&!(danger&&this.guardTime<1.5))s.guard(false);
  this.guardTime=s.guardHeld?this.guardTime+dt:danger?this.guardTime:0;
  // Attack: a readable wind-up, sometimes a change of side half way.
  this.rest-=dt;
  if(this.attack){
   const a=this.attack;a.time+=dt;
   if(s.phase==='stun'){this.attack=null;s.release();this.rest=.35+r()*.5}
   else if(a.feint&&a.time>a.hold*.5){s.way=a.feint.way;a.feint=null;a.hold+=.22}
   else if(a.time>=a.hold&&(dist<1.34||a.time>a.hold+.9)){s.release();this.attack=null;this.rest=.75+r()*1.25}
  }else if(this.rest<=0&&!foe.down&&s.phase==='ready'&&!s.guardHeld&&dist<1.55){
   s.way=this.pick(me,foe);s.press();
   const answer=o.phase==='stun'; // a quick riposte while the other one is thrown back
   this.attack={time:0,hold:answer?.32:.55+r()*.35,feint:!answer&&r()<.18?{way:(s.way+3+Math.floor(r()*3))%8}:null};
  }
  // Footwork: close in to strike, otherwise circle just outside.
  const want=this.attack?1.06:this.rest<.35?1.25:1.45,to=foe.at.sub(me.at).normalize(),walk=V();
  if(foe.down||s.cutting||s.phase==='stun')return walk;
  if(Math.abs(dist-want)>.06)walk.addScaledVector(to,clamp((dist-want)*3,-.75,.8));
  if(!this.attack)walk.add(V(to.z,0,-to.x).multiplyScalar(this.side*.38));
  return walk;
 }
 struck(way){this.hurt=Math.min(2,this.hurt+1);if(this.random()<.25+.3*this.hurt)this.cover={way:mirrorWay((way+7+Math.floor(this.random()*3))%8),time:.9};else this.rest=Math.min(this.rest,.1)}
 /** Having stopped a blow it often answers at once. */
 warded(){if(this.random()<.8){this.rest=0;this.cover=null;this.hurt=Math.max(0,this.hurt-.5)}}
}

export class Duel{
 constructor(me,foe,brain=new Brain){Object.assign(this,{me,foe,brain});this.spar=true;this.time=0;this.retarget()}
 retarget(){for(const [a,b] of [[this.me,this.foe],[this.foe,this.me]])a.lab.makeTarget(b.actor.a.j,SCALE*b.actor.a.size)}
 /** walk: player's wish (-1..1). free: {target,active} while the mouse drives the arm directly. Returns what happened. */
 step(dt,walk,free=null){
  const {me,foe}=this,events=[];this.time+=dt;
  const foeWalk=this.spar&&!foe.down?this.brain.step(foe,me,dt):V();
  this.move(me,foe,walk,dt,free);this.move(foe,me,foeWalk,dt,null);this.separate();
  for(const f of [me,foe]){
   const a=f.actor.a;a.t=this.time;if((f.calm-=dt)<=0)f.chain=0;a.ouch=f.shock=Math.max(0,f.shock-dt*2.2);
   if(f.down){a.fall=Math.min(1,a.fall+dt*2);f.plan=null;f.actor.pose();this.drop(f,dt);continue}
   const plan=f.strike.step(f.swing.aim,dt),own=f===me&&free&&f.strike.phase==='ready';
   f.plan=own?free:plan;f.sharp=own?free.active:f.strike.sharp;
   f.swing.body(f.actor,f.plan.target,f.plan.active,dt,f.plan);f.actor.pose();f.place(dt);
  }
  for(const [a,b] of [[me,foe],[foe,me]])a.lab.updateTarget(b.actor.a.j,SCALE*b.actor.a.size);
  for(const [a,b] of [[me,foe],[foe,me]])if(!a.down)this.fight(a,b,dt,events,a===me&&free&&a.strike.phase==='ready');
  return events;
 }
 move(f,other,walk,dt,free){
  const a=f.actor.a,s=f.strike,n=Math.min(1,walk.length());
  if(!f.down&&n>0){const pace=WALK*(s.guarding||s.phase==='stun'?.6:1),d=walk.clone().normalize().multiplyScalar(n*pace*dt);a.x+=d.x;a.z+=d.z}
  a.x+=f.push.x*dt;a.z+=f.push.z*dt;f.push.multiplyScalar(Math.exp(-9*dt));
  a.x=clamp(a.x,-AREA.x,AREA.x);a.z=clamp(a.z,AREA.back,AREA.front);
  a.mv+=((f.down?0:n)-a.mv)*ease(14,dt);a.phase+=n*dt*10;
  // Face the opponent, but commit to a direction once the cut is on its way.
  const locked=f.down||(free?n>0||free.active:s.cutting);
  if(!locked)a.yaw+=wrap(Math.atan2(other.actor.a.x-a.x,other.actor.a.z-a.z)-a.yaw)*Math.min(1,(f===this.me?12:7)*dt);
 }
 separate(){
  const a=this.me.actor.a,b=this.foe.actor.a,x=a.x-b.x,z=a.z-b.z,d=Math.hypot(x,z);if(d>=GAP||d<1e-6||this.me.down||this.foe.down)return;
  const k=(GAP/d-1)*(this.spar?.5:1);a.x+=x*k;a.z+=z*k;if(this.spar){b.x-=x*k;b.z-=z*k}
 }
 fight(a,b,dt,events,free){
  const ward=!free&&a.sharp&&b.wards(a),from=p=>p.grip;
  let stop=null;
  if(ward){const m=bladesMeet(from(a.pose),a.pose.end,from(b.pose),b.pose.end);if(m.gap<.10)stop=m.point}
  a.lab.power=a.force*(free?1:a.strike.power*(.5+.5*Math.min(1,a.strike.charge/.5)));// a hurried tap is half a blow
 a.lab.ward=ward;
  const hit=a.lab.stepControlled(a.pose.grip,a.pose.q,a.sharp&&!stop,dt);
  if(hit?.warded)stop=bladesMeet(from(a.pose),a.pose.end,from(b.pose),b.pose.end).point;
  const away=b.at.sub(a.at).normalize();
  if(stop){
   const perfect=b===this.me&&b.strike.fresh;
   a.strike.stun(perfect?1.05:.60,true);a.swing.recoil();b.swing.jar(away.clone().multiplyScalar(-1));
   if(perfect)a.push.addScaledVector(away,-2.2);else b.push.addScaledVector(away,1+1.4*a.strike.charge);
   if(b===this.foe)this.brain.warded();
   events.push({type:'block',by:b,perfect,point:stop});
  }else if(hit){
   if(free)a.swing.impact();else{a.strike.impact();a.swing.impact()}
   b.shock=.99;Object.assign(b.actor.a,{ouchAt:zone(hit.id),jolt:.5});b.push.addScaledVector(away,.8);
   if(a.lab.hp===0){b.down=true;b.strike.reset(b.kind);b.actor.a.ouch=0}
   else if((b===this.me||this.spar)&&!this.steady(b,free?0:a.strike.charge)){
    // Each further blow in a row staggers less, so nobody is locked down.
    b.strike.stun((.38+.15*(free?0:a.strike.charge))*.62**b.chain);b.chain=Math.min(3,b.chain+1);b.calm=1.4;
   }
   if(b===this.foe)this.brain.struck(a.strike.way);
   events.push({type:'hit',by:a,hit});if(b.down)events.push({type:'down',who:b});
  }
 }
 /** A light blow does not stop a wind-up that is nearly ready, or a cut under way. */
 steady(b,charge){const s=b.strike;return charge<.25&&(s.cutting||s.phase==='wind'&&s.charge>.12)}
 /** A fallen fighter lets go: the weapon drops and settles flat. */
 drop(f,dt){
  const p=f.pose;f.fallSpeed+=9*dt;p.grip=p.grip.clone();p.grip.y=Math.max(.04,p.grip.y-f.fallSpeed*dt);if(p.grip.y<=.04)f.fallSpeed=0;
  const blade=V(0,1,0).applyQuaternion(p.q),flat=blade.clone().setY(0);if(flat.lengthSq()<1e-4)flat.set(1,0,0);
  const turn=p.q.clone().setFromUnitVectors(blade,flat.normalize());p.q=p.q.clone().slerp(turn.multiply(p.q),ease(7,dt));
  p.end=p.grip.clone().add(V(0,f.swing.reach,0).applyQuaternion(p.q));p.upperQ=p.foreQ=null;f.lab.stepControlled(p.grip,p.q,false,dt);
 }
}
export {WAYS};
