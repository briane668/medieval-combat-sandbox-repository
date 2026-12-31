import assert from 'node:assert/strict';
import * as T from 'three';
import {initPhysics,partTransform,PARTS,V,WEAPONS} from '../src/physics.js';
import {pose,SCALE} from '../src/castle/pose.js';
import {buildParts,makeActor,solveArm,bone} from '../src/models.js';
const scene=new T.Scene,parts=buildParts(),actor=makeActor(scene,parts,true);
actor.pose();const j=actor.a.j;
assert.equal(j.length,45);assert.equal(PARTS.length,14);
assert(parts.f_orc0&&parts.swordLong&&parts.axeBeard&&parts.maceFlange&&parts.cuirass);
const lab=await initPhysics();lab.makeTarget(j,SCALE*actor.a.size);
assert.equal(lab.parts.size,14);
const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),V(0,0,1));
const torso=partTransform(j,PARTS[1],SCALE*actor.a.size);
const hand=torso.center.clone().add(V(0,0,-1.55));
lab.makeWeapon('sword',hand,q);
// First pass: blade passes horizontally far ABOVE every collider despite overlapping in x/z.
for(let i=0;i<180;i++)lab.step(V(0,5,-1.6+i*.008),q,true);
assert.equal(lab.hp,100,'height separation must prevent contact');
lab.makeWeapon('sword',hand,q);
for(let i=0;i<30;i++)lab.step(hand,q,false);
for(let i=0;i<90;i++)lab.step(hand.clone().add(V(0,0,Math.min(1,i*.025))),q,true);
assert(lab.hp<100,'3D collision should reduce HP');assert(lab.lastHit.id,'part must be identified');
console.log('3D collision:',lab.lastHit.id,lab.lastHit.damage,'HP; target remaining',lab.hp);
const p=makeActor(scene,parts,false);p.pose();let S=bone(p.a,4),E=bone(p.a,6),H=bone(p.a,8),l1=S.distanceTo(E),l2=E.distanceTo(H);
solveArm(p,S.clone().add(V(.04,.1,.45)));assert(Math.abs(S.distanceTo(bone(p.a,6))-l1)<1e-4);assert(Math.abs(bone(p.a,6).distanceTo(bone(p.a,8))-l2)<1e-4);
console.log('PASS 14 colliders, 3D height separation, collision HP, imported geometry and arm IK.');
async function aimedPass(id){
 const x=await initPhysics();x.makeTarget(j,SCALE*actor.a.size);
 const p=partTransform(j,PARTS.find(v=>v[0]===id),SCALE*actor.a.size);
 const grip=p.center.clone().add(V(0,id==='head'?.13:0,-1.55));
 x.makeWeapon('sword',grip,q);
 for(let i=0;i<30;i++)x.step(grip,q,false);
 for(let i=0;i<95;i++)x.step(grip.clone().add(V(0,0,Math.min(1.12,i*.027))),q,true);
 assert(x.lastHit,'aimed pass must collide: '+id);return x.lastHit.id;
}
const high=await aimedPass('head'),low=await aimedPass('shinL');
assert.equal(high,'head');assert(low.startsWith('shin')||low.startsWith('foot'),'low pass: '+low);
console.log('PASS independent high/low collision:',high,low);
// V0.8: shoulder-driven FK. Verify every pose preserves both bone lengths and fixed grip.
const {weaponPose,followAim,dragAim,READY,LIMITS}=await import('../src/control.js');
let maxError=0;
const poses=[{...READY},{sweep:-1.2,raise:-.9},{sweep:1.2,raise:-.9},{sweep:-.25,raise:1.02},{sweep:.02,raise:-1.36}];
for(const kind of Object.keys(WEAPONS)){
 const lab=await initPhysics(),a=makeActor(scene,parts,false);a.a.yaw=Math.PI;a.a.z=1.12;a.pose();
 let aim={...READY},pose=weaponPose(a,kind,aim);lab.makeWeapon(kind,pose.grip,pose.q,true);
 for(const target of [...poses,...poses.slice().reverse()]){
  for(let i=0;i<30;i++){
   a.pose();followAim(aim,target,1/120,true);pose=weaponPose(a,kind,aim);
   const s=bone(a.a,4),e=bone(a.a,6),h=bone(a.a,8),l1=s.distanceTo(e),l2=e.distanceTo(h);
   assert(Math.abs(pose.arm.elbow.distanceTo(s)-l1)<1e-6);
   assert(Math.abs(pose.arm.wrist.distanceTo(pose.arm.elbow)-l2)<1e-6);
   assert(pose.arm.elbow.clone().sub(s).normalize().distanceTo(V(0,0,1).applyQuaternion(pose.upperQ))<1e-6);
   lab.stepControlled(pose.grip,pose.q,true);
   const error=lab.endPoint().distanceTo(pose.end);maxError=Math.max(maxError,error);
   assert(error<.003,kind+' physical end and visual end agree');
   assert(V(0,0,1).applyQuaternion(pose.q).distanceTo(pose.forearm)<1e-6);
   assert(Math.abs(V(0,1,0).applyQuaternion(pose.q).dot(pose.forearm))<1e-6);
  }
 }
}
const left={sweep:0,raise:-.9},right={...left};
for(let i=0;i<8;i++){followAim(left,{sweep:-1,raise:-.9},1/120,true);followAim(right,{sweep:1,raise:-.9},1/120,true)}
assert(Math.abs(left.sweep+right.sweep)<1e-9);assert(right.sweep>.8,'fast response');
const cameraQ=new T.Quaternion(),edge={...READY};
dragAim(edge,-2000,0,.006,Math.PI,cameraQ,false);const limit=edge.sweep;
dragAim(edge,10,0,.006,Math.PI,cameraQ,false);assert(edge.sweep<limit,'reversing from limit responds immediately');
// A rapid kinematic sweep crosses the torso; a sweep high above it cannot damage.
const held=await initPhysics();held.makeTarget(j,SCALE*actor.a.size);
const start=torso.center.clone().add(V(-.75,0,-.65)),finish=start.clone().add(V(1.5,0,0));
held.makeWeapon('sword',start,q,true);
for(let i=0;i<25;i++)held.stepControlled(start,q,false);
for(let i=1;i<=15;i++)held.stepControlled(start.clone().lerp(finish,i/15),q,true);
assert(held.hp<100,'fast constrained sweep must collide');
console.log('PASS held weapon, fast sweep, symmetric tracking, immediate reversal; max wrist error',maxError,'HP',held.hp);

// Locomotion preserves the whole arm pose.
for(const kind of Object.keys(WEAPONS)){
 const a=makeActor(scene,parts,false);Object.assign(a.a,{yaw:Math.PI,stableCombat:true,x:.4,z:1.3});a.pose();
 const wind={sweep:-.25,raise:LIMITS.high},p=weaponPose(a,kind,wind);
 const delta=V(.42,0,-.27);Object.assign(a.a,{x:a.a.x+delta.x,z:a.a.z+delta.z,mv:1,phase:4.5,t:2.4});a.pose();
 const moved=weaponPose(a,kind,wind);
 for(const [before,after] of [[p.arm.elbow,moved.arm.elbow],[p.grip,moved.grip],[p.end,moved.end]])assert(after.clone().sub(before).distanceTo(delta)<.002);
 assert(moved.q.angleTo(p.q)<.001);
 assert(p.grip.y>bone(a.a,2).y+.1,kind+' upper arm raises the hand above head');
 const front=weaponPose(a,kind,{sweep:0,raise:-1.25}),f=V(0,0,-1);
 assert(p.end.clone().sub(p.grip).dot(f)<-.1,kind+' reachable rear wind-up');
 assert(front.end.clone().sub(front.grip).dot(f)>.2,kind+' forward strike');
 assert(p.flex>front.flex,'elbow flexes during wind-up');
}
const viewCam=new T.PerspectiveCamera();viewCam.position.set(0,10,7);viewCam.lookAt(0,0,0);
const wind={...READY};dragAim(wind,0,250,.00675,Math.PI,viewCam.quaternion,false);
assert(wind.raise>.8,'rearward drag raises entire upper arm');
dragAim(wind,0,-260,.00675,Math.PI,viewCam.quaternion,false);assert(wind.raise<-.9,'forward push lowers arm');
const handActor=makeActor(scene,parts,false);handActor.pose();
const gripPositions=Object.keys(WEAPONS).map(kind=>weaponPose(handActor,kind,READY).grip);
for(const g of gripPositions)assert(g.distanceTo(gripPositions[0])<1e-8,'identical arm pose for all weapons');
for(let x=-1.2;x<=1.201;x+=.05)for(let y=-1.36;y<=1.021;y+=.05){
 const w={sweep:x,raise:y},p=weaponPose(handActor,'sword',w);
 for(const axis of ['sweep','raise']){
  const next=weaponPose(handActor,'sword',{...w,[axis]:w[axis]+.01});
  assert(p.q.angleTo(next.q)<.05,'small shoulder movement must not flip the arm');
 }
}
console.log('PASS shoulder FK, fixed wrist, elbow articulation, movement and continuity');
