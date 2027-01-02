import * as T from 'three';
import {bone,V} from './models.js';
import {SCALE} from './castle/pose.js';
import {WEAPONS} from './physics.js';

// The mouse moves a point in a 2D "guard space" (sweep: right -> left, raise: low -> high).
// Three layers turn that point into a swing:
//   1. GUARDS   where hand, blade and elbow belong, interpolated between real sword guards
//   2. arm      a sprung mass per weapon: it accelerates, carries through and settles
//   3. blade    a pendulum driven by the hand: it lags on the way in and whips through
// All local vectors are body space: +x is the character's LEFT, +y up, +z forward.
// A left-handed fighter (actor.left) is worked out as a right-handed one and mirrored when leaving body space.
export const READY={sweep:-.54,raise:.36};
export const LIMITS={sweep:1.20,low:-1.36,high:1.02};
const MID=(LIMITS.low+LIMITS.high)/2,HALF=(LIMITS.high-LIMITS.low)/2,UP=V(0,1,0),BONE=.29;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=(rate,dt)=>1-Math.exp(-rate*dt),smooth=T.MathUtils.smoothstep;

/** freq/damp: arm spring. accel: strength limit. wrist: blade spring. lag: how much hand acceleration drags the blade. */
export const HANDLING={
 sword:{freq:15.5,damp:.86,accel:115,wrist:19,lag:1.15},
 axe:{freq:13.5,damp:.84,accel:92,wrist:16.5,lag:1.3},
 mace:{freq:12.5,damp:.82,accel:78,wrist:15.5,lag:1.4},
 maul:{freq:9,damp:.86,accel:48,wrist:12,lag:1.1},
 spear:{freq:13,damp:.88,accel:90,wrist:17,lag:.7},
 dagger:{freq:17.5,damp:.86,accel:140,wrist:22,lag:.8},
 great:{freq:12.5,damp:.86,accel:84,wrist:16,lag:1.1},
 halberd:{freq:11.5,damp:.86,accel:74,wrist:15,lag:1.0},
 scythe:{freq:11.5,damp:.86,accel:74,wrist:15,lag:1.0}
};

// [hand relative to the right shoulder, blade direction, elbow pole] (unscaled skeleton metres).
const g=(hand,blade,pole)=>({hand:V(...hand),blade:V(...blade).normalize(),pole:V(...pole).normalize()});
const GUARDS=[ // rows: low, middle, high; columns: right, centre, left
 [g([-.21,-.46,-.10],[-.42,-.38,-.80],[-.5,.10,-.85]),g([.10,-.38,.36],[.08,-.48,.87],[-.75,-.55,-.35]),g([.36,-.38,.28],[.80,-.36,.28],[-.70,-.60,-.10])],
 [g([-.30,-.08,.14],[-.75,.38,-.52],[-.45,-.75,-.45]),g([.09,-.05,.52],[.04,.24,.97],[-.65,-.75,-.10]),g([.38,-.08,.34],[.88,.26,-.10],[-.55,-.80,.05])],
 [g([-.17,.15,.10],[-.22,.72,-.66],[-.85,-.45,.10]),g([.02,.44,.16],[-.10,.42,-.90],[-.80,.05,.60]),g([.33,.24,.32],[.62,.52,-.59],[-.55,-.50,.70])]
];
// A fast sideways swing with a raised arm is a high cut through the target, not a wave above the head.
const HIGH_CUT=g([.09,.14,.51],[.04,.20,.98],[-.75,-.60,.15]);
/** Guards against a blow from each side, in the order of strike.js WAYS. The blade stands across the line of attack. */
const BLOCKS=[
 g([-.10,-.18,.36],[-.14,.96,.22],[-.60,-.75,-.20]),g([-.08,.06,.38],[-.05,.90,.42],[-.70,-.65,0]),
 g([-.06,.26,.36],[.93,.22,.28],[-.85,-.35,.15]),g([.30,.04,.38],[.10,.92,.36],[-.60,-.75,.10]),
 g([.36,-.16,.34],[.14,.96,.22],[-.60,-.75,0]),g([.32,-.06,.38],[.38,-.86,.34],[-.75,-.45,.20]),
 g([-.04,-.26,.42],[.90,-.24,.36],[-.70,-.65,-.20]),g([-.12,-.10,.38],[-.22,-.90,.36],[-.85,-.35,-.10])
];
/** Turn a towards b. Opposite directions swing round the front, never through the hand. */
function turnTo(a,b,t){
 const angle=a.angleTo(b),axis=V().crossVectors(a,b);if(axis.lengthSq()<1e-4)axis.crossVectors(a,V(0,0,1)).addScalar(1e-6);
 return a.clone().applyAxisAngle(axis.normalize(),angle*t);
}
const weights=x=>[x*(x-1)/2,1-x*x,x*(x+1)/2];
// A chop is drawn in to the centre line, where the target is, before the arm recovers to its own side.
function guard(aim,commit=0,chop=0){
 const u=clamp(aim.sweep/LIMITS.sweep,-1.12,1.12)*(1-.85*chop),v=clamp((aim.raise-MID)/HALF,-1.12,1.12),wu=weights(u),wv=weights(v);
 const out={u,v,hand:V(),blade:V(),pole:V()};
 for(const k of ['hand','blade','pole'])for(let r=0;r<3;r++)for(let c=0;c<3;c++){
  const w=wv[r]*wu[c];
  if(r===2&&c===1){out[k].addScaledVector(GUARDS[r][c][k],w*(1-commit)).addScaledVector(HIGH_CUT[k],w*commit)}
  else out[k].addScaledVector(GUARDS[r][c][k],w);
 }
 out.blade.normalize();out.pole.normalize();return out;
}

export function dragAim(aim,dx,dy,units,bodyYaw,cameraQ,shift){
 // Project the body axes on the screen, so the feel does not change with the camera angle.
 const right=V(1,0,0).applyQuaternion(cameraQ),up=V(0,1,0).applyQuaternion(cameraQ);
 const along=(x,z)=>{const d=V(x,0,z),a=d.dot(right),b=-d.dot(up),n=Math.hypot(a,b)||1;return (dx*a+dy*b)/n};
 const lateral=shift?dx*Math.sign(right.dot(V(Math.cos(bodyYaw),0,-Math.sin(bodyYaw)))||1):along(Math.cos(bodyYaw),-Math.sin(bodyYaw));
 const depth=along(Math.sin(bodyYaw),Math.cos(bodyYaw)),gain=units*2.1;
 aim.sweep=clamp(aim.sweep+lateral*gain,-LIMITS.sweep,LIMITS.sweep);
 // Pulling back winds up, pushing at the enemy cuts down. Shift: plain up/down.
 aim.raise=clamp(aim.raise+(shift?-dy:-depth)*gain,LIMITS.low,LIMITS.high);
}

/** Rotation whose +z is the bone and whose -y is the side the elbow folds towards (matches the limb meshes). */
function limbFrame(dir,flex){
 const z=dir.clone().normalize(),y=flex.clone().negate();y.addScaledVector(z,-y.dot(z));
 if(y.lengthSq()<1e-8)y.set(0,1,0).addScaledVector(z,-z.y);y.normalize();
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y,z),y,z));
}
function twoBone(from,to,pole,l){
 const D=to.clone().sub(from),d=clamp(D.length(),.12*l,1.985*l),dir=D.normalize(),p=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();
 const elbow=from.clone().addScaledVector(dir,d/2).addScaledVector(p,Math.sqrt(l*l-d*d/4));
 return {elbow,wrist:from.clone().addScaledVector(dir,d),pole:p,flex:Math.PI-2*Math.asin(clamp(d/2/l,0,1))};
}
const unit=actor=>SCALE*actor.a.size;
/** Arm in body space for a guard. The shoulder girdle rises and reaches with the arm. */
function solveArm(actor,G){
 const a=actor.a,Q=unit(actor),inv=-a.yaw;
 const S=bone(a,actor.left?3:4).sub(V(a.x,a.y,a.z)).applyAxisAngle(UP,inv);if(actor.left)S.x*=-1;
 S.addScaledVector(V(0,.045*smooth(G.v,.1,1),.03*(1-G.u*G.u)),Q);
 return {S,...twoBone(S,G.hand.clone().multiplyScalar(Q).add(S),G.pole,BONE*a.arm*Q)};
}
/** Cutting edge at rest: in line with the knuckles, i.e. the forearm seen across the blade. */
function restEdge(blade,forearm){
 const e=forearm.clone().add(V(0,-.35,0));e.addScaledVector(blade,-e.dot(blade));
 if(e.lengthSq()<1e-6)e.set(0,0,1).addScaledVector(blade,-blade.z);return e.normalize();
}
function toWorld(actor,kind,arm,blade,edge){
 const a=actor.a,yaw=new T.Quaternion().setFromAxisAngle(UP,a.yaw),flip=V(actor.left?-1:1,1,1),turn=d=>d.clone().multiply(flip).applyQuaternion(yaw),at=p=>turn(p).add(V(a.x,a.y,a.z));
 const y=blade.clone().multiply(flip).normalize(),z=edge.clone().multiply(flip).addScaledVector(y,-edge.dot(y)).normalize();
 const q=yaw.clone().multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y,z),y,z)));
 const shoulder=at(arm.S),elbow=at(arm.elbow),grip=at(arm.wrist),flexSide=turn(arm.pole).negate();
 const upper=elbow.clone().sub(shoulder).normalize(),forearm=grip.clone().sub(elbow).normalize();
 return {grip,q,arm:{shoulder,elbow,wrist:grip},upperQ:limbFrame(upper,flexSide),foreQ:limbFrame(forearm,flexSide),forearm,flex:arm.flex,
  end:grip.clone().add(V(...WEAPONS[kind].end).applyQuaternion(q))};
}
/** Bend the left arm so that its hand gets to `hand` (world). `like`: an arm pose whose elbow side is taken over by `share`. */
export function reachLeft(actor,hand,like=null,share=0){
 const a=actor.a,Q=unit(actor),S=bone(a,3),yaw=new T.Quaternion().setFromAxisAngle(UP,a.yaw),pole=V(.75,-.6,-.3).applyQuaternion(yaw);
 if(like){const p=like.elbow.clone().sub(like.shoulder),d=like.wrist.clone().sub(like.shoulder).normalize();p.addScaledVector(d,-p.dot(d)).normalize();pole.lerp(p,share)}
 if(like)S.lerp(like.shoulder,share);
 const s=twoBone(S,hand,pole.normalize(),BONE*a.arm*Q),flex=s.pole.clone().negate();
 return {arm:{shoulder:S,elbow:s.elbow,wrist:s.wrist},upperQ:limbFrame(s.elbow.clone().sub(S),flex),foreQ:limbFrame(s.wrist.clone().sub(s.elbow),flex)};
}
/** The left hand takes hold at `hand` (world); its shoulder comes forward as far as it has to. share: how much it has let go of its own place. */
export function holdLeft(actor,hand,share){
 const a=actor.a,Q=unit(actor),S=bone(a,3),d=hand.clone().sub(S),far=d.length()-1.9*BONE*a.arm*Q;if(far>0)S.addScaledVector(d.normalize(),Math.min(far,GIRDLE*Q)*share);
 // Reaching across, the arm goes round the breastplate.
 const front=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),side=V(front.z,0,-front.x),across=smooth(-hand.clone().sub(S).dot(side)/(BONE*a.arm*Q),.5,1.5);S.addScaledVector(front,.06*Q*across*share);
 // The elbow keeps to its side: where the arm points along the pole it would otherwise flip over.
 const to=bone(a,7).lerp(hand,share),way=to.clone().sub(S).normalize(),flat=v=>v.addScaledVector(way,-v.dot(way)),want=flat(V(.80,-.62,.05).applyAxisAngle(UP,a.yaw));
 const was=actor.elbowSide&&flat(actor.elbowSide.clone().applyAxisAngle(UP,a.yaw));const pole=was&&was.lengthSq()>.01?was.normalize().addScaledVector(want,.16).normalize():want.normalize();actor.elbowSide=pole.clone().applyAxisAngle(UP,-a.yaw);
 const s=twoBone(S,to,pole,BONE*a.arm*Q),flex=s.pole.clone().negate();
 a.j.set(S.toArray(),9);a.j.set(s.elbow.toArray(),15);a.j.set(s.wrist.toArray(),21);
 return {upperQ:limbFrame(s.elbow.clone().sub(S),flex),foreQ:limbFrame(s.wrist.clone().sub(s.elbow),flex)};
}
/** Resting pose for an aim, without any momentum. */
export function weaponPose(actor,kind,aim){
 const G=guard(aim),arm=solveArm(actor,G),f=arm.wrist.clone().sub(arm.elbow).normalize();
 return toWorld(actor,kind,arm,G.blade,restEdge(G.blade,f));
}

/** Call body() -> actor.pose() -> arm() once per fixed step. */
export class Swing{
 constructor(){this.kind='sword';this.reset()}
 /** both: 0..1, how firmly the left hand holds on below the right. */
 reset(kind=this.kind){this.both=0;
  this.kind=kind;this.aim={...READY};this.vel={sweep:0,raise:0};this.commit=this.chop=this.cocked=0;this.numb=this.brace=this.braceSoft=0;this.stand=null;
  this.twist=this.lean=null;this.blade=this.lastHand=this.lastRest=null;
 }
 /** The weapon is in the other hand now; the body carries on. */
 change(){this.aim={...READY};this.vel={sweep:0,raise:0};this.commit=this.chop=this.cocked=this.numb=this.brace=this.braceSoft=0;this.stand=this.blade=null}
 /** A body was struck: the weapon bites, loses speed, and the arm needs a moment to drive again. */
 impact(){this.vel.sweep*=.35;this.vel.raise*=.35;this.omega?.multiplyScalar(.3);this.numb=.09}
 /** The own cut was stopped by a guard: the weapon springs back. */
 recoil(){this.vel.sweep*=-.35;this.vel.raise*=-.35;this.omega?.multiplyScalar(-.45)}
 /** A blow landed on the own guard. */
 jar(away){this.vel.sweep+=3;this.omega?.add(V(away.z,0,-away.x).multiplyScalar(4))}
 get reach(){return WEAPONS[this.kind].length}
 /** Advance the arm, and lead with hips and torso. A planned cut passes its own `path`; `drive` overrides the spring. */
 body(actor,target,active,dt,{path=null,drive:spring=null,cock=null,hold=0,block=null,form=null,quick=34,stuck=false,slow=false}={}){
  this.stuck=stuck;
  // Raise or lower a guard; changing sides moves the raised guard across.
  const held=block!==null||form;
  if(held){
   const to=form?g(form.hand,form.blade,form.pole):BLOCKS[block],copy=()=>({hand:to.hand.clone(),blade:to.blade.clone(),pole:to.pole.clone()}),t=ease(quick,dt);
   if(!this.stand||this.brace<.02){this.stand=copy();this.standSoft=copy()}
   for(const [a,b] of [[this.standSoft,to],[this.stand,this.standSoft]]){a.hand.lerp(b.hand,t);a.pole.lerp(b.pole,t).normalize();a.blade=turnTo(a.blade,b.blade,t)}
  }
  // slow: no guard, only a way to carry the weapon. It is taken up, and given up, without haste.
  if(held)this.slack=slow;const firm=path?60:this.slack&&!active?9:32;
  this.braceSoft+=((held?1:0)-this.braceSoft)*ease(firm,dt);this.brace+=(this.braceSoft-this.brace)*ease(firm,dt);
  // A planned cut may keep the blade cocked behind the hand until it is released.
  if(cock)this.cockBlade=V(...cock).normalize();const cocked=cock?hold:0;this.cocked+=(cocked-this.cocked)*ease(path&&cocked<this.cocked?60:11,dt);
  const h=spring??HANDLING[this.kind],n=8,s=dt/n;this.numb=Math.max(0,this.numb-dt);
  const drive=this.numb>0?.35:1,freq=(active?h.freq:9.5)*drive,damp=active?h.damp:1,limit=(active?h.accel:60)*drive*(this.control??1);
  if(path)for(const k of ['sweep','raise']){const v=(path[k]-this.aim[k])/dt;this.vel[k]=v;this.aim[k]=path[k]}
  else for(let i=0;i<n;i++){
   let ax=freq*freq*(target.sweep-this.aim.sweep)-2*damp*freq*this.vel.sweep,ay=freq*freq*(target.raise-this.aim.raise)-2*damp*freq*this.vel.raise;
   // Muscles brake a swing harder than they can start one, so it settles instead of hitting a wall.
   const braking=ax*this.vel.sweep+ay*this.vel.raise<0,k=Math.min(1,limit*(braking?1.9:1)/(Math.hypot(ax,ay*1.6)||1));this.vel.sweep+=ax*k*s;this.vel.raise+=ay*k*s;
   this.aim.sweep+=this.vel.sweep*s;this.aim.raise+=this.vel.raise*s;
  }
  for(const [k,lo,hi] of [['sweep',-LIMITS.sweep*1.12,LIMITS.sweep*1.12],['raise',LIMITS.low-.14,LIMITS.high+.14]])
   if(this.aim[k]<lo||this.aim[k]>hi){this.aim[k]=clamp(this.aim[k],lo,hi);this.vel[k]=0}
  this.commit+=(smooth(Math.abs(this.vel.sweep),2,8)-this.commit)*ease(24,dt);
  const speed=Math.hypot(this.vel.sweep,this.vel.raise)||1,down=Math.max(0,-this.vel.raise),chop=smooth(down,1.5,6)*(down/speed)**2;
  this.chop+=(chop-this.chop)*ease(chop>this.chop?30:7,dt);
  // Hips and torso answer the intention, the arm follows: that order is what reads as effort.
  const u=(target.sweep*.75+this.aim.sweep*.25)/LIMITS.sweep,v=((target.raise*.6+this.aim.raise*.4)-MID)/HALF;
  const sink=.10+.10*smooth(-v,.1,1),twist=u*(actor.left?.46:-.46-(u<0?.26*this.both:0)),lean=.05-.09*v+.07*Math.max(0,1-u*u)*(1-Math.abs(v)),r=ease(active?17:7,dt);
  if(this.twist===null){this.twist=this.twistSoft=twist;this.lean=this.leanSoft=lean;this.crouch=this.crouchSoft=sink}
  this.twistSoft+=(twist-this.twistSoft)*ease(active?45:14,dt);this.twist+=(this.twistSoft-this.twist)*r*1.3;
  this.leanSoft+=(lean-this.leanSoft)*ease(active?45:14,dt);this.lean+=(this.leanSoft-this.lean)*r;
  this.crouchSoft+=(sink-this.crouchSoft)*ease(18,dt);this.crouch+=(this.crouchSoft-this.crouch)*ease(12,dt);
  Object.assign(actor.a,{aimTwist:this.twist,lean:this.lean,crouch:this.crouch,stance:1});
 }
 /** Place both arms, then let the blade swing from the moving hand. */
 arm(actor,dt){
  const h=HANDLING[this.kind],G=guard(this.aim,this.commit,this.chop);
  if(this.brace>.001){G.hand.lerp(this.stand.hand,this.brace);G.pole.lerp(this.stand.pole,this.brace).normalize()}
  const arm=this.together(actor,G,solveArm(actor,G)),f=arm.wrist.clone().sub(arm.elbow).normalize();
  // Late release: the wrist stays cocked while the arm speeds up, and opens as it slows down.
  const held={sweep:this.aim.sweep-this.vel.sweep*RELEASE,raise:this.aim.raise-this.vel.raise*RELEASE},pointed=guard(held,this.commit,this.chop).blade,rest=this.brace>.001?turnTo(pointed,this.stand.blade,this.brace):pointed;
  if(this.cocked>.001)rest.lerp(this.cockBlade,this.cocked).normalize();
  if(!this.blade){this.blade=rest.clone();this.omega=V();this.edge=restEdge(rest,f);this.lastHand=arm.wrist.clone();this.lastRest=rest.clone();this.handVel=V();this.pull=V()}
  const vel=arm.wrist.clone().sub(this.lastHand).divideScalar(dt),accel=vel.clone().sub(this.handVel).divideScalar(dt).clampLength(0,170);
  this.handVel.copy(vel);this.lastHand.copy(arm.wrist);this.pull.lerp(accel,ease(90,dt));
  const restSpin=V().crossVectors(this.lastRest,rest).divideScalar(dt).clampLength(0,40),n=4,s=dt/n,k=h.wrist*h.wrist;
  for(let i=0;i<n;i++){
   const goal=this.lastRest.clone().lerp(rest,(i+1)/n).normalize(),b=this.blade;
   const torque=V().crossVectors(b,goal).multiplyScalar(k).addScaledVector(restSpin.clone().sub(this.omega),2*.72*h.wrist).add(V().crossVectors(b,this.pull).multiplyScalar(-h.lag/(this.control??1)));
   torque.addScaledVector(b,-torque.dot(b));this.omega.addScaledVector(torque,s);this.omega.addScaledVector(b,-this.omega.dot(b));
   const w=this.omega.length();if(w>1e-7){const r=new T.Quaternion().setFromAxisAngle(this.omega.clone().divideScalar(w),w*s);b.applyQuaternion(r).normalize();this.edge.applyQuaternion(r)}
   // The wrist only bends so far away from the guard.
   const off=b.angleTo(goal);if(off>WRIST){const axis=V().crossVectors(goal,b).normalize();b.copy(goal).applyAxisAngle(axis,WRIST);const out=this.omega.dot(axis)-restSpin.dot(axis);if(out>0)this.omega.addScaledVector(axis,-out)}
  }
  if(this.kind==='maul'){ // the floor stops the head of a hammer
   const b=this.blade,low=Math.max(-1,(.15-arm.wrist.y)/WEAPONS.maul.end[1]);
   if(b.y<low){const flat=Math.hypot(b.x,b.z),n=Math.sqrt(1-low*low);if(flat<.05)b.set(0,low,n);else b.set(b.x/flat*n,low,b.z/flat*n);this.omega.multiplyScalar(.3);this.edge.addScaledVector(b,-this.edge.dot(b)).normalize()}
  }
  if(this.stuck)this.blade.copy(turnTo(this.blade,rest,ease(40,dt))); // held by what it is stuck in
  this.lastRest.copy(rest);
  // Roll the grip so the edge leads the cut; at rest it lines up with the knuckles.
  const b=this.blade,e=this.edge,path=V().crossVectors(this.omega,b).multiplyScalar(WEAPONS[this.kind].length*.7).add(vel);path.addScaledVector(b,-path.dot(b));
  const speed=path.length(),want=restEdge(b,f);if(speed>1e-4)want.addScaledVector(path.divideScalar(speed),2.2*smooth(speed,1.5,6));
  want.addScaledVector(b,-want.dot(b));e.addScaledVector(b,-e.dot(b)).normalize();
  if(want.lengthSq()>1e-4){const roll=Math.atan2(V().crossVectors(e,want).dot(b),e.dot(want));e.applyAxisAngle(b,clamp(roll*ease(26,dt),-28*dt,28*dt))}
  this.offHand(actor,G);
  return toWorld(actor,this.kind,arm,b,e);
 }
 /** With both hands on the haft, the weapon stays where the left one can hold it too. */
 together(actor,G,arm){
  if(!this.both)return arm;const a=actor.a,Q=unit(actor),l=BONE*a.arm*Q,S=bone(a,3).sub(V(a.x,a.y,a.z)).applyAxisAngle(UP,-a.yaw);
  const d=arm.wrist.clone().addScaledVector(this.blade??G.blade,-WEAPONS[this.kind].second).sub(S),n=d.length(),soft=1.5*l,most=1.93*l+GIRDLE*Q,room=most-soft;if(n<soft)return arm;
  const hand=arm.wrist.clone().addScaledVector(d.divideScalar(n),(soft+room*Math.tanh((n-soft)/room)-n)*this.both);return {S:arm.S,...twoBone(arm.S,hand,G.pole,l)};
 }
 /** The free arm guards the chest and counterbalances the swing. */
 offHand(actor,G){
  const a=actor.a,m=actor.left?-1:1,k=actor.left?1:0,Q=unit(actor),yaw=new T.Quaternion().setFromAxisAngle(UP,a.yaw),S=bone(a,3+k);
  const hand=(a.orc?V((.105+.06*G.u)*m,-.36-.05*G.v-(a.droop||0),.21-.12*G.u-(a.drive?.counter||0)*m):V((.05+.09*G.u)*m,-.22-.05*G.v-(a.droop||0),.27-.17*G.u).lerp(V(.13*m,-.51,.07-1.15*(a.drive?.counter||0)*m),a.easy||0)/* hangs and swings with the walk */).lerp(V((.40+.03*Math.sin((a.t||0)*61))*m,-.10,.14),a.rack||0).lerp(V(-.02*m,-.13,.42),a.wall||0)/* behind the shield */.lerp(a.cast<0?V(.34*m,-.06,-.20):V(.04*m,.02,.52),Math.abs(a.cast||0)).multiplyScalar(Q).applyQuaternion(yaw).add(S);
  const s=twoBone(S,hand,V(.75*m,-.6,-.3).applyQuaternion(yaw),BONE*a.arm*Q);
  a.j.set(s.elbow.toArray(),(5+k)*3);a.j.set(s.wrist.toArray(),(7+k)*3);
 }
}
const WRIST=.80,RELEASE=.034,GIRDLE=.07;
