import RAPIER from '@dimforge/rapier3d-compat';
import * as T from 'three';
export const V=(...a)=>new T.Vector3(...a), Q=(q)=>new T.Quaternion(q.x,q.y,q.z,q.w);
export const WEAPONS={
 sword:{key:'swordLong',end:[0,1.02,0],length:1.02,mass:1.45,stiff:14,rotate:13,shape:[{half:[.031,.45,.017],at:[0,.55,0]}]},
 axe:{key:'axeBeard',end:[0,.69,.17],length:.75,mass:2.2,stiff:11,rotate:10,shape:[{half:[.027,.13,.11],at:[0,.65,.085]},{half:[.018,.30,.018],at:[0,.35,0]}]},
 mace:{key:'maceFlange',end:[0,.60,0],length:.62,mass:3,stiff:9,rotate:8,shape:[{half:[.06,.10,.06],at:[0,.53,0]}]}
};
const UP=V(0,1,0), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const PARTS=[
 ['head','頭部',2,2,.13,1.25],['torso','軀幹',0,1,.18,1],
 ['upperL','左上臂',3,5,.065,.72],['upperR','右上臂',4,6,.065,.72],
 ['foreL','左前臂',5,7,.052,.7],['foreR','右前臂',6,8,.052,.7],
 ['handL','左手',7,7,.052,.55],['handR','右手',8,8,.052,.55],
 ['thighL','左大腿',9,11,.091,.76],['thighR','右大腿',10,12,.091,.76],
 ['shinL','左小腿',11,13,.07,.65],['shinR','右小腿',12,14,.07,.65],
 ['footL','左腳',13,13,.07,.52],['footR','右腳',14,14,.07,.52]
];
export async function initPhysics(){await RAPIER.init();return new LabPhysics()}
export function partTransform(j,part,scale=1){const [id,label,i,k,r,mul]=part,A=V(j[i*3],j[i*3+1],j[i*3+2]),B=V(j[k*3],j[k*3+1],j[k*3+2]),D=B.clone().sub(A);
return {id,label,center:A.clone().add(B).multiplyScalar(.5),rotation:D.lengthSq()>1e-9?new T.Quaternion().setFromUnitVectors(UP,D.clone().normalize()):new T.Quaternion(),half:D.length()/2,r:r*scale,mul};}
export function damageFor(speed,mass,mul){return Math.round(clamp(speed*speed*mass*.22*mul,3,42))}
export class LabPhysics{
 constructor(){this.world=new RAPIER.World({x:0,y:0,z:0});this.world.timestep=1/120;this.queue=new RAPIER.EventQueue(true);this.parts=new Map;this.weaponColliders=new Set;this.weapon=null;this.kind='sword';this.contacts=new Set;this.cooldown=0;this.hp=100;this.hits=0;this.lastHit=null;this.tipSpeed=0;}
 makeTarget(j,scale){for(const p of this.parts.values())this.world.removeRigidBody(p.body);this.parts.clear();
 for(const spec of PARTS){const t=partTransform(j,spec,scale),body=this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...t.center.toArray()).setRotation(t.rotation));
 let desc=t.half>0?RAPIER.ColliderDesc.capsule(t.half,t.r):RAPIER.ColliderDesc.ball(t.r);let col=this.world.createCollider(desc.setFriction(.6).setRestitution(.08).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),body);this.parts.set(col.handle,{...t,body,col,spec});}}
 updateTarget(j,scale){for(const p of this.parts.values()){let t=partTransform(j,p.spec,scale);p.body.setNextKinematicTranslation(t.center);p.body.setNextKinematicRotation(t.rotation);Object.assign(p,t)}}
 makeWeapon(kind,position,rotation,endControl=false){if(this.anchor){this.world.removeRigidBody(this.anchor);this.anchor=null;}if(this.weapon)this.world.removeRigidBody(this.weapon);this.kind=kind;this.weaponColliders.clear();this.contacts.clear();this.cooldown=.15;this.lastTip=null;const w=WEAPONS[kind];
 this.weapon=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...position.toArray()).setRotation(rotation).setGravityScale(0).setCcdEnabled(true).setLinearDamping(2).setAngularDamping(2).setCanSleep(false));
 for(const box of w.shape){let desc=RAPIER.ColliderDesc.cuboid(...box.half).setTranslation(...box.at).setMass(w.mass/w.shape.length).setRestitution(.12).setFriction(.4).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);let c=this.world.createCollider(desc,this.weapon);this.weaponColliders.add(c.handle);}
 if(endControl){
  const end=position.clone().add(V(...w.end).applyQuaternion(rotation));
  this.anchor=this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...end.toArray()));
  this.world.createImpulseJoint(RAPIER.JointData.spherical(V(),V(...w.end)),this.anchor,this.weapon,true);
 }
 }
 endPoint(){let b=this.weapon;return V(b.translation().x,b.translation().y,b.translation().z).add(V(...WEAPONS[this.kind].end).applyQuaternion(Q(b.rotation())))}
 /** The cursor pulls the striking end via a spherical joint; the orientation servo keeps the grip near the hand. */
 stepEnd(target,desiredRotation,active,dt=1/120){
  if(!this.anchor||!this.weapon)throw new Error('End control needs an anchor');
  const w=WEAPONS[this.kind],b=this.weapon,q=Q(b.rotation()),p=this.anchor.translation(),a=V(p.x,p.y,p.z);
  this.cooldown=Math.max(0,this.cooldown-dt);
  const maxSpeed=active?4.5:2.8;
  const delta=target.clone().sub(a).multiplyScalar(1-Math.exp(-(active?25:13)*dt)).clampLength(0,maxSpeed*dt);
  this.anchor.setNextKinematicTranslation(a.add(delta));
  b.setAngularDamping(active?2.7:5.2);
  // Guide the grip toward the arm without teleporting the physical weapon.
  {let err=desiredRotation.clone().multiply(q.clone().invert()).normalize();if(err.w<0)err.set(-err.x,-err.y,-err.z,-err.w);const theta=2*Math.acos(clamp(err.w,-1,1)),s=Math.sqrt(Math.max(0,1-err.w*err.w));let axis=s<1e-5?V():V(err.x/s,err.y/s,err.z/s);let desired=axis.multiplyScalar(theta*(active?18:5)).clampLength(0,active?14:5),av=b.angvel();b.setAngvel(V(av.x,av.y,av.z).lerp(desired,1-Math.exp(-(active?22:6)*dt)),true);}
  // Measure contact speed using actual COM and angular velocity, not cursor speed.
  const lv=b.linvel(),av=b.angvel(),com=b.worldCom(),pos=b.translation();
  const tip=V(...w.end).applyQuaternion(q).add(V(pos.x,pos.y,pos.z));
  const speed=V(lv.x,lv.y,lv.z).add(V(av.x,av.y,av.z).cross(tip.sub(V(com.x,com.y,com.z)))).length();
  this.tipSpeed=speed;return this.advance(active,speed,dt);
 }
 reset(){this.hp=100;this.hits=0;this.lastHit=null;this.tipSpeed=0;this.cooldown=.15;this.contacts.clear();this.lastTip=null;}
 step(grip,rotation,active,dt=1/120){this.cooldown=Math.max(0,this.cooldown-dt);const w=WEAPONS[this.kind],b=this.weapon;if(!b)return null;
 // Rapier owns the real weapon pose. Bounded velocity servos act as the player's hand, and contacts are resolved by the rigid-body solver.
 let position=V(b.translation().x,b.translation().y,b.translation().z),q=Q(b.rotation()),lv=V(b.linvel().x,b.linvel().y,b.linvel().z),av=V(b.angvel().x,b.angvel().y,b.angvel().z);
 let desired=grip.clone().sub(position).multiplyScalar(w.stiff).clampLength(0,5);
 lv.lerp(desired,1-Math.exp(-15*dt));b.setLinvel(lv,true);
 let err=rotation.clone().multiply(q.clone().invert()).normalize();if(err.w<0)err.set(-err.x,-err.y,-err.z,-err.w);let theta=2*Math.acos(clamp(err.w,-1,1)),s=Math.sqrt(Math.max(0,1-err.w*err.w));let axis=s<.00001?V(0,0,0):V(err.x/s,err.y/s,err.z/s);
 let omega=axis.multiplyScalar(theta*w.rotate).clampLength(0,15);av.lerp(omega,1-Math.exp(-12*dt));b.setAngvel(av,true);
 let tip=V(0,w.length,0).applyQuaternion(q).add(position),speed=lv.clone().add(av.clone().cross(V(0,w.length,0).applyQuaternion(q))).length();this.tipSpeed=speed;
 return this.advance(active,speed,dt);
 }
 advance(active,speed,dt){const w=WEAPONS[this.kind];this.world.timestep=dt;this.world.step(this.queue);
 let began=[];this.queue.drainCollisionEvents((a,b,started)=>{let part=this.weaponColliders.has(a)?this.parts.get(b):this.weaponColliders.has(b)?this.parts.get(a):null;if(!part)return;let key=a+':'+b;if(started){this.contacts.add(key);began.push(part)}else this.contacts.delete(key)});
 if(active&&this.hp>0&&this.cooldown<=0&&speed>1.25&&began.length){let part=began[0],d=damageFor(speed,w.mass,part.mul);this.hp=Math.max(0,this.hp-d);this.hits++;this.cooldown=.22;this.lastHit={id:part.id,label:part.label,damage:d,point:part.center.clone(),speed};return this.lastHit}
 return null;
 }
}
