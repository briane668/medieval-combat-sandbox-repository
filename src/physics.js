import RAPIER from '@dimforge/rapier3d-compat';
import * as T from 'three';
export const V=(...a)=>new T.Vector3(...a), Q=(q)=>new T.Quaternion(q.x,q.y,q.z,q.w);
/** second: how far below the first hand the left one holds on. like: wounds, marks and sounds are those of this one (see manner). two: takes both hands. */
export const WEAPONS={
 sword:{key:'swordLong',second:.155,end:[0,1.02,0],length:1.02,mass:1.45,stiff:14,rotate:13,shape:[{half:[.017,.45,.031],at:[0,.55,0]}]},
 axe:{key:'axeBeard',second:.27,end:[0,.69,.17],length:.75,mass:2.2,stiff:11,rotate:10,shape:[{half:[.027,.13,.11],at:[0,.65,.085]},{half:[.018,.30,.018],at:[0,.35,0]}]},
 mace:{key:'maceFlange',second:.25,end:[0,.60,0],length:.62,mass:3,stiff:9,rotate:8,shape:[{half:[.06,.10,.06],at:[0,.53,0]},{half:[.018,.20,.018],at:[0,.25,0]}]},
 // Only the monsters carry these.
 maul:{key:'maulIron',like:'mace',two:true,second:.36,end:[0,1.12,0],length:1.26,mass:6,stiff:9,rotate:8,shape:[{half:[.13,.13,.19],at:[0,1.10,0]},{half:[.022,.46,.022],at:[0,.48,0]}]},
 spear:{key:'spearRust',like:'sword',two:true,second:.42,end:[0,1.44,0],length:1.44,mass:2.1,stiff:12,rotate:11,shape:[{half:[.016,.15,.035],at:[0,1.28,0]},{half:[.016,.55,.016],at:[0,.56,0]}]},
 dagger:{key:'daggerBone',like:'sword',second:.10,end:[0,.56,0],length:.56,mass:.85,stiff:15,rotate:14,shape:[{half:[.015,.23,.028],at:[0,.32,0]}]},
 great:{key:'greatBlack',like:'sword',two:true,second:.24,end:[0,1.32,0],length:1.32,mass:1.9,stiff:12,rotate:11,shape:[{half:[.018,.58,.038],at:[0,.72,0]}]},
 halberd:{key:'halberdGoat',like:'axe',two:true,second:.42,end:[0,1.26,.20],length:1.46,mass:2.2,stiff:11,rotate:10,shape:[{half:[.025,.17,.13],at:[0,1.16,.10]},{half:[.018,.50,.018],at:[0,.52,0]}]},
 scythe:{key:'scythePale',like:'axe',two:true,second:.40,end:[0,1.06,.46],length:1.20,mass:1.9,stiff:11,rotate:10,shape:[{half:[.018,.05,.24],at:[0,1.12,.24]},{half:[.016,.50,.016],at:[0,.54,0]}]}
};
/** The plain weapon that one counts as when it comes to wounds and sounds. */
export const manner=kind=>WEAPONS[kind].like??kind;
const UP=V(0,1,0), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const PARTS=[
 ['head','頭部',2,2,.13,1.25],['torso','軀幹',0,1,.18,1],
 ['upperL','左上臂',3,5,.065,.72],['upperR','右上臂',4,6,.065,.72],
 ['foreL','左前臂',5,7,.052,.7],['foreR','右前臂',6,8,.052,.7],
 ['handL','左手',7,7,.052,.55],['handR','右手',8,8,.052,.55],
 ['thighL','左大腿',9,11,.091,.76],['thighR','右大腿',10,12,.091,.76],
 ['shinL','左小腿',11,13,.07,.65],['shinR','右小腿',12,14,.07,.65],
 ['footL','左腳',13,13,.07,.52],['footR','右腳',14,14,.07,.52],
 ['shoulderL','左肩',1,3,.075,.85],['shoulderR','右肩',1,4,.075,.85]
];
// Initialise once: a second init swaps the WASM memory underneath existing worlds.
let ready;
export async function initPhysics(){await (ready??=RAPIER.init());return new LabPhysics()}
export function partTransform(j,part,scale=1){const [id,label,i,k,r,mul]=part,A=V(j[i*3],j[i*3+1],j[i*3+2]),B=V(j[k*3],j[k*3+1],j[k*3+2]),D=B.clone().sub(A);
return {id,label,center:A.clone().add(B).multiplyScalar(.5),rotation:D.lengthSq()>1e-9?new T.Quaternion().setFromUnitVectors(UP,D.clone().normalize()):new T.Quaternion(),half:D.length()/2,r:r*scale,mul};}
export function damageFor(speed,mass,mul){return Math.round(clamp(speed*speed*mass*.04*mul,3,42))}
export class LabPhysics{
 constructor(){this.world=new RAPIER.World({x:0,y:0,z:0});this.world.timestep=1/120;this.queue=new RAPIER.EventQueue(true);this.parts=new Map;this.weaponColliders=new Set;this.weapon=null;this.kind='sword';this.contacts=new Set;this.cooldown=0;this.hp=100;this.hits=0;this.lastHit=null;this.tipSpeed=0;this.power=1;this.bite=0;this.thrust=this.pushed=false;/* share of a blow on arm or leg that costs health */this.limbShare=1;this.ward=false;}
 makeTarget(j,scale,bulk=1){for(const p of this.parts.values())this.world.removeRigidBody(p.body);this.parts.clear();
 for(const spec of PARTS){const t=partTransform(j,spec,scale),body=this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...t.center.toArray()).setRotation(t.rotation));
 let desc=t.half>0?RAPIER.ColliderDesc.capsule(t.half,t.r*(/upper|fore|shoulder/.test(spec[0])?bulk:1)):RAPIER.ColliderDesc.ball(t.r);let col=this.world.createCollider(desc.setFriction(.6).setRestitution(.08).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),body);this.parts.set(col.handle,{...t,body,col,spec});}}
 updateTarget(j,scale){for(const p of this.parts.values()){let t=partTransform(j,p.spec,scale);p.body.setNextKinematicTranslation(t.center);p.body.setNextKinematicRotation(t.rotation);Object.assign(p,t)}}
 /** Limbs that came off can no longer be hit. */
 detach(ids){for(const p of this.parts.values())if(ids.includes(p.id)&&!p.gone){p.gone=true;p.col.setEnabled(false)}}
 makeWeapon(kind,position,rotation,controlled=false){if(this.anchor){this.world.removeRigidBody(this.anchor);this.anchor=null;}if(this.weapon)this.world.removeRigidBody(this.weapon);this.kind=kind;this.weaponColliders.clear();this.contacts.clear();this.cooldown=.15;this.lastTip=null;const w=WEAPONS[kind];
 this.weapon=this.world.createRigidBody((controlled?RAPIER.RigidBodyDesc.kinematicPositionBased():RAPIER.RigidBodyDesc.dynamic()).setTranslation(...position.toArray()).setRotation(rotation).setGravityScale(0).setCcdEnabled(true).setLinearDamping(2).setAngularDamping(2).setCanSleep(false));
 for(const box of w.shape){let desc=RAPIER.ColliderDesc.cuboid(...box.half).setTranslation(...box.at).setMass(w.mass/w.shape.length).setRestitution(.12).setFriction(.4).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);if(controlled)desc.setSensor(true).setActiveCollisionTypes(RAPIER.ActiveCollisionTypes.ALL);let c=this.world.createCollider(desc,this.weapon);this.weaponColliders.add(c.handle);}
 }
 endPoint(){let b=this.weapon;return V(b.translation().x,b.translation().y,b.translation().z).add(V(...WEAPONS[this.kind].end).applyQuaternion(Q(b.rotation())))}
 /** Rigidly held weapon: constrained IK pose is authoritative. Sample a 3D sweep in Rapier to avoid thin-limb tunneling. */
 stepControlled(grip,rotation,active,dt=1/120){
  const b=this.weapon,w=WEAPONS[this.kind],p=b.translation(),from=V(p.x,p.y,p.z),q=Q(b.rotation()),local=V(...w.end);
  const travel=from.distanceTo(grip)+q.angleTo(rotation)*local.length();
  const steps=Math.max(1,Math.ceil(travel/.035)),sub=dt/steps;
  let previous=this.endPoint(),hit=null,peak=0;
  for(let i=1;i<=steps;i++){
   const f=i/steps,g=from.clone().lerp(grip,f),r=q.clone().slerp(rotation,f),next=g.clone().add(local.clone().applyQuaternion(r));
   const speed=next.distanceTo(previous)/sub;previous=next;peak=Math.max(peak,speed);
   b.setNextKinematicTranslation(g);b.setNextKinematicRotation(r);
   this.cooldown=Math.max(0,this.cooldown-sub);hit=this.advance(active&&!hit,speed,sub)||hit;
  }
  this.tipSpeed=peak;return hit;
 }
 reset(){this.hp=100;this.ward=false;this.hits=0;this.lastHit=null;this.tipSpeed=0;this.cooldown=.15;this.contacts.clear();this.lastTip=null;}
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
 let began=[];this.queue.drainCollisionEvents((a,b,started)=>{let part=this.weaponColliders.has(a)?this.parts.get(b):this.weaponColliders.has(b)?this.parts.get(a):null;if(!part||part.gone)return;let key=a+':'+b;if(started){this.contacts.add(key);began.push(part)}else this.contacts.delete(key)});
 if(this.thrust&&active){/* at close quarters the point is there already when the arm starts to push */if(!this.pushed)for(const key of this.contacts){const [a,b]=key.split(':').map(Number),p=this.parts.get(a)??this.parts.get(b);if(p&&!p.gone)began.push(p)}this.pushed=true;began.sort((a,b)=>(b.id==='torso')-(a.id==='torso'))}else this.pushed=false;
 if(active&&this.hp>0&&this.cooldown<=0&&speed>1.25&&began.length){if(this.ward){this.cooldown=.22;return {warded:true}}let part=began[0],d=Math.round(damageFor(Math.max(speed,this.bite),w.mass,part.mul)*this.power),force=d;if(part.id!=='head'&&part.id!=='torso')d=Math.max(1,Math.round(d*this.limbShare));this.hp=Math.max(0,this.hp-d);this.hits++;this.cooldown=.22;this.lastHit={id:part.id,label:part.label,damage:d,force,point:part.center.clone(),speed};return this.lastHit}
 return null;
 }
}
