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
// V0.6: the hand position is independent of weapon length, and always reachable.
const {weaponPose,followAim,dragAim,constrainWrist,READY,LIMITS}=await import('../src/control.js');
let maxError=0;
const poses=[{...READY},{side:-.4,reach:.28,lift:-.14},{side:.4,reach:.38,lift:-.14},{side:-.08,reach:.08,lift:.4},{side:.02,reach:.55,lift:-.4}];
for(const kind of Object.keys(WEAPONS)){
 const lab=await initPhysics(),a=makeActor(scene,parts,false);a.a.yaw=Math.PI;a.a.z=1.12;a.pose();
 let aim={...READY},pose=weaponPose(a,kind,aim);lab.makeWeapon(kind,pose.grip,pose.q,true);
 for(const raw of [...poses,...poses.slice().reverse()]){
  const target=constrainWrist({...raw});
  for(let i=0;i<30;i++){
   a.pose();followAim(aim,target,1/120,true);pose=weaponPose(a,kind,aim);
   lab.stepControlled(pose.grip,pose.q,true);const wrist=pose.arm.wrist,error=wrist.distanceTo(pose.grip);maxError=Math.max(maxError,error);
   assert(error<.002,kind+' wrist must stay attached');
   assert(lab.endPoint().distanceTo(pose.end)<.003,kind+' physical end and visual end agree');
   assert(V(0,0,1).applyQuaternion(pose.q).distanceTo(pose.forearm)<1e-6,kind+' neutral wrist aligns with forearm');
   assert(Math.abs(V(0,1,0).applyQuaternion(pose.q).dot(pose.forearm))<1e-6,kind+' shaft remains perpendicular to forearm');
  }
 }
}
const left={side:0,reach:.32,lift:0},right={...left};
for(let i=0;i<8;i++){followAim(left,{...left,side:-.30},1/120,true);followAim(right,{...right,side:.30},1/120,true)}
assert(Math.abs(left.side+right.side)<1e-9);assert(right.side>.24,'fast response');
const cameraQ=new T.Quaternion(),edge={...READY};
dragAim(edge,-2000,0,.006,Math.PI,cameraQ,false);const limit=edge.side;
dragAim(edge,10,0,.006,Math.PI,cameraQ,false);assert(edge.side<limit,'reversing from limit responds immediately');
// A rapid kinematic sweep crosses the torso; a sweep high above it cannot damage.
const held=await initPhysics();held.makeTarget(j,SCALE*actor.a.size);
const start=torso.center.clone().add(V(-.75,0,-.65)),finish=start.clone().add(V(1.5,0,0));
held.makeWeapon('sword',start,q,true);
for(let i=0;i<25;i++)held.stepControlled(start,q,false);
for(let i=1;i<=15;i++)held.stepControlled(start.clone().lerp(finish,i/15),q,true);
assert(held.hp<100,'fast constrained sweep must collide');
console.log('PASS held weapon, fast sweep, symmetric tracking, immediate reversal; max wrist error',maxError,'HP',held.hp);

// Locomotion does not drag or rotate the weapon relative to the held stance.
for(const kind of Object.keys(WEAPONS)){
 const a=makeActor(scene,parts,false);Object.assign(a.a,{yaw:Math.PI,stableCombat:true,x:.4,z:1.3});a.pose();
 const wind=constrainWrist({side:-.08,reach:.08,lift:.43}),p=weaponPose(a,kind,wind);
 const delta=V(.42,0,-.27);Object.assign(a.a,{x:a.a.x+delta.x,z:a.a.z+delta.z,mv:1,phase:4.5,t:2.4});a.pose();
 const moved=weaponPose(a,kind,wind);
 assert(moved.end.clone().sub(p.end).distanceTo(delta)<.002,kind+' end follows translation');
 assert(moved.grip.clone().sub(p.grip).distanceTo(delta)<.002,kind+' grip follows translation');
 assert(moved.q.angleTo(p.q)<.001);
 assert(p.end.y>bone(a.a,2).y+.1,kind+' overhead end above head');
 const front=weaponPose(a,kind,{side:-.08,reach:.48,lift:-.31});
 const f=V(0,0,-1);
 assert(p.end.clone().sub(p.grip).dot(f)<-.1,kind+' reachable rear wind-up');
 assert(front.end.clone().sub(front.grip).dot(f)>.2,kind+' forward strike');
}
const viewCam=new T.PerspectiveCamera();viewCam.position.set(0,10,7);viewCam.lookAt(0,0,0);
const wind={...READY};dragAim(wind,0,250,.00675,Math.PI,viewCam.quaternion,false);
assert(wind.lift>.3,'rearward drag raises the wrist');
dragAim(wind,0,-260,.00675,Math.PI,viewCam.quaternion,false);assert(wind.lift<0,'forward push lowers weapon');
const handActor=makeActor(scene,parts,false);handActor.pose();
const gripPositions=Object.keys(WEAPONS).map(kind=>weaponPose(handActor,kind,READY).grip);
for(const g of gripPositions)assert(g.distanceTo(gripPositions[0])<1e-8,'identical wrist for all weapons');
console.log('PASS same wrist target for all weapons; translation, overhead wind-up and forward slash');

// Nearby wrist positions must not flip the elbow/forearm frame at the edge of reach.
for(let x=-.4;x<=.401;x+=.05)for(let y=-.4;y<=.431;y+=.05)for(let z=.08;z<=.551;z+=.05){
 const w={side:x,reach:z,lift:y},p=weaponPose(handActor,'sword',w);
 for(const axis of ['side','reach','lift']){
  const next=weaponPose(handActor,'sword',{...w,[axis]:w[axis]+.01});
  assert(p.q.angleTo(next.q)<.25,'a small hand displacement must not flip the grip');
 }
}
console.log('PASS forearm frame continuity across wrist workspace');
