import assert from 'node:assert/strict';
import * as T from 'three';
import {initPhysics,partTransform,PARTS,V} from '../src/physics.js';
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
// A rapid kinematic sweep crosses the torso; a sweep high above it cannot damage.
const held=await initPhysics();held.makeTarget(j,SCALE*actor.a.size);
const start=torso.center.clone().add(V(-.75,0,-.65)),finish=start.clone().add(V(1.5,0,0));
held.makeWeapon('sword',start,q,true);
for(let i=0;i<25;i++)held.stepControlled(start,q,false);
for(let i=1;i<=15;i++)held.stepControlled(start.clone().lerp(finish,i/15),q,true);
assert(held.hp<100,'fast constrained sweep must collide');
console.log('PASS fast held sweep collides; HP',held.hp);
