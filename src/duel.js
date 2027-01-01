import {Matrix4,Quaternion} from 'three';
import {applyArm,bone,V} from './models.js';
import {SCALE} from './castle/pose.js';
import {Swing,READY} from './control.js';
import {Wounds} from './wounds.js';
import {Doll,shorten,remaining} from './ragdoll.js';
import {Strike,WAYS,mirrorWay,wayGap} from './strike.js';

// Two fighters under the same rules. Each one's `lab` carries its own weapon and the other one's body.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ease=(r,dt)=>1-Math.exp(-r*dt);
export const WALK=1.25,GAP=.49,AREA={x:2.6,back:-2.2,front:2.6};
const zone=id=>id.startsWith('head')?'head':/^(shin|thigh|foot)/.test(id)?'leg':id==='torso'?'torso':'arm';

/** Who fights. Only the orc can lose limbs: one slip should not end the game for the player. */
export const KNIGHT={force:.7},ORC={kind:'axe',force:.82,tempo:1.15,maim:true};
export class Fighter{
 constructor(actor,lab,{kind='sword',force=1,tempo=1,maim=false}={}){
  Object.assign(this,{actor,lab,force,swing:new Swing,strike:new Strike,tempo,wounds:new Wounds(maim)});this.reset(kind);
 }
 /** Call again after moving the actor to its starting place. */
 reset(kind=this.kind){
  this.kind=kind;this.swing.reset(kind);this.strike.reset(kind);this.push=V();this.shock=0;this.chain=this.calm=0;this.fallSpeed=0;this.down=false;this.doll=null;this.fling=V();this.bled=0;this.kneel=0;
  this.wounds.reset();this.actor.whole();this.strike.slow=this.tempo;
  Object.assign(this.actor.a,{fall:0,fallDir:-1,ouch:0,stag:0,mv:0,phase:0,knee:0,limp:0,stableCombat:true});
  this.swing.body(this.actor,READY,false,1/120);this.actor.pose();this.place(1/120);
  this.lab.makeWeapon(kind,this.pose.grip,this.pose.q,true);this.lab.reset();
 }
 place(dt){
  const p=this.swing.arm(this.actor,dt),w=this.wounds;applyArm(this.actor,p.arm);
  if(w.armed)this.pose=p;else Object.assign(this.pose,{upperQ:w.state.armR==='broken'?null:p.upperQ,foreQ:null});
  if(w.state.armL==='broken')this.dangle(3,5,7,1);if(w.state.armR==='broken')this.dangle(4,6,8,-1);
 }
 /** A broken arm hangs from the shoulder. */
 dangle(s,e,h,side){
  const a=this.actor.a,l=.29*SCALE*a.size,S=bone(a,s),turn=v=>v.normalize().applyAxisAngle(V(0,1,0),a.yaw).multiplyScalar(l);
  const E=S.add(turn(V(.22*side,-1,-.05+.06*Math.sin(a.phase)))),H=E.clone().add(turn(V(-.05*side,-1,.22)));a.j.set(E.toArray(),e*3);a.j.set(H.toArray(),h*3);
 }
 /** Let go of the weapon. */
 disarm(fling=V()){this.strike.reset(this.kind);this.fling=fling;this.fallSpeed=-1.2}
 /** blow: {point, way, speed} of the last strike, or null when the body just gives in. */
 collapse(blow){
  const a=this.actor.a,Q=SCALE*a.size,cuts=this.wounds.cuts,j=shorten(a.j.slice(),cuts);if(!this.down&&this.wounds.armed)this.disarm(V());
  this.down=true;this.strike.reset(this.kind);a.ouch=0;
  this.doll=new Doll(j,{scale:Q,live:remaining(cuts),stubs:cuts.filter(c=>c.limb!=='head').map(c=>c.bone[1]),brace:blow?.12:.35,velocity:(i,p)=>{
   const v=[this.push.x*.8,0,this.push.z*.8];if(!blow)return v;
   const near=Math.hypot(p[0]-blow.point.x,p[1]-blow.point.y,p[2]-blow.point.z)/Q,w=Math.max(.3,1.35-near)*blow.speed;return [v[0]+blow.way.x*w,v[1]+Math.max(.1,blow.way.y)*w*.6,v[2]+blow.way.z*w];
  }});
 }
 get at(){return V(this.actor.a.x,0,this.actor.a.z)}
 /** True when a cut that the attacker started on `way` meets this fighter's guard. */
 wards(attacker){
  const a=this.actor.a,to=attacker.at.sub(this.at),facing=Math.abs(wrap(Math.atan2(to.x,to.z)-a.yaw))<1.2;
  return !this.down&&this.wounds.armed&&facing&&this.strike.covers(mirrorWay(attacker.strike.way));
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
  if(!me.wounds.armed){ // nothing left to fight with: back away
   const away=me.at.sub(foe.at).normalize();this.attack=null;return foe.down||dist>2.1?V():away.multiplyScalar(.8).add(V(away.z,0,-away.x).multiplyScalar(this.side*.45));
  }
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
 constructor(me,foe,brain=new Brain){Object.assign(this,{me,foe,brain});this.spar=true;this.time=0;this.pieces=[];this.retarget()}
 retarget(){this.pieces.length=0;for(const [a,b] of [[this.me,this.foe],[this.foe,this.me]]){a.lab.limbShare=.6;a.lab.makeTarget(b.actor.a.j,SCALE*b.actor.a.size)}}
 /** walk: player's wish (-1..1). free: {target,active} while the mouse drives the arm directly. Returns what happened. */
 step(dt,walk,free=null){
  const {me,foe}=this,events=[];this.time+=dt;
  const foeWalk=this.spar&&!foe.down?this.brain.step(foe,me,dt):V();
  this.move(me,foe,walk,dt,free);this.move(foe,me,foeWalk,dt,null);this.separate();
  for(const f of [me,foe]){
   const a=f.actor.a;a.t=this.time;if((f.calm-=dt)<=0)f.chain=0;a.ouch=f.shock=Math.max(0,f.shock-dt*2.2);
   const other=f===me?foe:me,w=f.wounds;
   if(w.bleed&&!f.down){f.bled+=w.bleed*dt;while(f.bled>=1){f.bled--;other.lab.hp=Math.max(0,other.lab.hp-1)}if(!other.lab.hp){f.collapse(null);events.push({type:'down',who:f,bled:true})}}
   if(f.down){f.plan=null;f.doll.step();a.j.set(f.doll.p);this.drop(f,dt);continue}
   f.kneel+=((w.kneeling?1:0)-f.kneel)*ease(9,dt);Object.assign(a,{knee:f.kneel,kneeLeft:w.out('legL'),limp:w.pace<1?1:0});f.strike.slow=f.tempo*w.slow;f.strike.low=other.kneel;if(!w.armed)f.strike.release();
   const plan=f.strike.step(f.swing.aim,dt),own=f===me&&free&&f.strike.phase==='ready';
   f.plan=own?free:plan;f.sharp=own?free.active:f.strike.sharp;
   f.swing.body(f.actor,f.plan.target,f.plan.active,dt,f.plan);f.actor.pose();f.place(dt);if(!w.armed)this.drop(f,dt);
  }
  for(const p of this.pieces)p.doll.step();
  for(const [a,b] of [[me,foe],[foe,me]])a.lab.updateTarget(b.actor.a.j,SCALE*b.actor.a.size);
  for(const [a,b] of [[me,foe],[foe,me]])if(!a.down&&a.wounds.armed)this.fight(a,b,dt,events,a===me&&free&&a.strike.phase==='ready');
  return events;
 }
 move(f,other,walk,dt,free){
  const a=f.actor.a,s=f.strike,n=f.wounds.kneeling?0:Math.min(1,walk.length());
  if(!f.down&&n>0){const pace=WALK*f.wounds.pace*(s.guarding||s.phase==='stun'?.6:1),d=walk.clone().normalize().multiplyScalar(n*pace*dt);a.x+=d.x;a.z+=d.z}
  a.x+=f.push.x*dt;a.z+=f.push.z*dt;f.push.multiplyScalar(Math.exp(-9*dt));
  a.x=clamp(a.x,-AREA.x,AREA.x);a.z=clamp(a.z,AREA.back,AREA.front);
  a.mv+=((f.down?0:n)-a.mv)*ease(14,dt);a.phase+=n*dt*10;
  // Face the opponent, but commit to a direction once the cut is on its way.
  const locked=f.down||(free?n>0||free.active:s.cutting);
  if(!locked)a.yaw+=wrap(Math.atan2(other.actor.a.x-a.x,other.actor.a.z-a.z)-a.yaw)*Math.min(1,(f===this.me?12:7)*(f.wounds.kneeling?.3:1)*dt);
 }
 separate(){
  const a=this.me.actor.a,b=this.foe.actor.a,x=a.x-b.x,z=a.z-b.z,d=Math.hypot(x,z);if(d>=GAP||d<1e-6||this.me.down||this.foe.down)return;
  const k=(GAP/d-1)*(this.spar?.5:1);a.x+=x*k;a.z+=z*k;if(this.spar){b.x-=x*k;b.z-=z*k}
 }
 fight(a,b,dt,events,free){
  const tip=a.pose.end.clone(),swingWay=tip.clone().sub(a.lastTip??tip).normalize(),ward=!free&&a.sharp&&b.wards(a),from=p=>p.grip;
  let stop=null;a.lastTip=tip;
  if(ward){const m=bladesMeet(from(a.pose),a.pose.end,from(b.pose),b.pose.end);if(m.gap<.10)stop=m.point}
  a.lab.bite=free?0:a.strike.bite/a.wounds.slow;a.lab.power=a.force*a.wounds.strength*(free?1:a.strike.power*(.5+.5*Math.min(1,a.strike.charge/.5)));// a hurried tap is half a blow
 a.lab.ward=ward;
  const hit=a.lab.stepControlled(a.pose.grip,a.pose.q,a.sharp&&!stop,dt);
  if(hit?.warded)stop=bladesMeet(from(a.pose),a.pose.end,from(b.pose),b.pose.end).point;
  const away=b.at.sub(a.at).normalize();
  if(stop){
   const perfect=b===this.me&&b.strike.fresh,shaky=b.wounds.shaky&&!perfect;
   a.strike.stun(perfect?1.05:shaky?.35:.60,true);if(shaky)b.strike.stun(.28);a.swing.recoil();b.swing.jar(away.clone().multiplyScalar(-1));
   if(perfect)a.push.addScaledVector(away,-2.2);else b.push.addScaledVector(away,1+1.4*a.strike.charge);
   if(b===this.foe)this.brain.warded();
   events.push({type:'block',by:b,perfect,point:stop});
  }else if(hit){
   if(free)a.swing.impact();else{a.strike.impact();a.swing.impact()}
   b.shock=.99;Object.assign(b.actor.a,{ouchAt:zone(hit.id),jolt:.5});b.push.addScaledVector(away,.8);
   const blow={point:hit.point.clone(),way:away.clone().multiplyScalar(.8).add(swingWay.clone().multiplyScalar(.6)).normalize(),speed:1.5+1.3*(free?.3:a.strike.charge)};
   const was=b.wounds.armed,wound=b.wounds.take(hit.id,hit.force,a.kind,{deadly:a.lab.hp===0});hit.wound=wound;
   if(wound?.state==='cut')this.sever(a,b,wound.cut,blow,events);
   else if(wound)events.push({type:wound.state,who:b,limb:wound.limb,point:hit.point});
   if(was&&!b.wounds.armed)b.disarm(blow.way.clone().multiplyScalar(1.6));
   if(b.wounds.legless||b.wounds.beheaded)a.lab.hp=0;
   if(a.lab.hp===0)b.collapse(blow);
   else if(wound&&wound.state!=='hurt'){b.strike.stun(.95);b.chain=2;b.calm=1.4}
   else if((b===this.me||this.spar)&&!this.steady(b,free?0:a.strike.charge)){
    // Each further blow in a row staggers less, so nobody is locked down.
    b.strike.stun((.38+.15*(free?0:a.strike.charge))*.62**b.chain*b.wounds.daze);b.chain=Math.min(3,b.chain+1);b.calm=1.4;
   }
   if(b===this.foe)this.brain.struck(a.strike.way);
   Object.assign(hit,{kind:a.kind,blade:[a.pose.grip.clone(),a.pose.end.clone()],way:blow.way,swing:swingWay});events.unshift({type:'hit',by:a,who:b,hit,way:blow.way});if(b.down)events.push({type:'down',who:b});
  }
 }
 /** A limb comes off: the body keeps a stump, the rest flies on its own. */
 sever(a,b,cut,blow,events){
  const A=b.actor.a,j=A.j.slice(),[n,m]=cut.bone,at=V(...[0,1,2].map(k=>j[n*3+k]+(j[m*3+k]-j[n*3+k])*cut.at)),out=bone(A,m).sub(bone(A,n)).normalize();
  const left=bone(A,3).sub(bone(A,4)).normalize();j.set(at.toArray(),cut.piece[0]*3);b.actor.lose(cut);a.lab.detach(cut.parts);
  const spin=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(7),leg=cut.limb[0]==='l',up=leg?.9:2.3,go=leg?1.1:2;
  const doll=new Doll(j,{scale:SCALE*A.size,live:new Set(cut.piece),velocity:(i,p)=>{const o=V(...p).sub(at).cross(spin);return [blow.way.x*go+o.x,up+o.y,blow.way.z*go+o.z]}});
  const piece={owner:b,cut,doll,left};this.pieces.push(piece);events.push({type:'cut',who:b,limb:cut.limb,cut,piece,point:at,out,way:blow.way});
 }
 /** A light blow does not stop a wind-up that is nearly ready, or a cut under way. */
 steady(b,charge){const s=b.strike;return charge<.25&&(s.cutting||s.phase==='wind'&&s.charge>.12)}
 /** A fallen fighter lets go: the weapon drops and settles flat. */
 drop(f,dt){
  const p=f.pose;f.fallSpeed+=9*dt;p.grip=p.grip.clone().addScaledVector(f.fling,dt);f.fling.multiplyScalar(Math.exp(-(p.grip.y<=.05?9:.5)*dt));p.grip.y=Math.max(.04,p.grip.y-f.fallSpeed*dt);if(p.grip.y<=.04)f.fallSpeed=0;
  const blade=V(0,1,0).applyQuaternion(p.q),flat=blade.clone().setY(0);if(flat.lengthSq()<1e-4)flat.set(1,0,0);
  flat.normalize();// the flat of the blade comes to lie on the floor
  const x=V(0,V(1,0,0).applyQuaternion(p.q).y<0?-1:1,0);p.q=p.q.clone().slerp(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,flat,V().crossVectors(x,flat))),ease(7,dt));
  p.end=p.grip.clone().add(V(0,f.swing.reach,0).applyQuaternion(p.q));p.upperQ=p.foreQ=null;f.lab.stepControlled(p.grip,p.q,false,dt);
 }
}
export {WAYS};
