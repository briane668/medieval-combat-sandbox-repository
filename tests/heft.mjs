// A blow on one arm takes the whole body along: shoulder first, then trunk and head, and the feet step after it.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
import {BONES} from '../src/ragdoll.js';
const parts=buildParts(),scene=new T.Scene;
async function blow(force,way=V(-1,0,0)){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:2.4,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const d=new Duel(new Fighter(A,await initPhysics(),KNIGHT),new Fighter(B,await initPhysics(),ORC));d.spar=false;for(let i=0;i<60;i++)d.step(1/120,V());
 const j=B.a.j,rest=j.slice(),at=(a,i)=>V(a[i*3],a[i*3+1],a[i*3+2]),far=Array(15).fill(0);let stretch=0,last=j.slice(),jump=0;
 d.foe.heft.hit(at(j,3).lerp(at(j,5),.6),way,force);
 for(let i=0;i<360;i++){d.step(1/120,V());for(let k=0;k<15;k++){const v=at(j,k).sub(at(rest,k));far[k]=Math.max(far[k],v.dot(way));jump=Math.max(jump,at(j,k).distanceTo(at(last,k)));assert(v.y+rest[k*3+1]>0,'above the floor')}for(const [a,b] of BONES)if(a!==0||b>1)stretch=Math.max(stretch,Math.abs(at(j,a).distanceTo(at(j,b))/at(rest,a).distanceTo(at(rest,b))-1));last=j.slice()}
 let left=0;for(let k=0;k<15;k++)left=Math.max(left,at(j,k).distanceTo(at(rest,k)));return {far,stretch,jump,left,awake:d.foe.heft.awake,hand:d.foe.pose.grip.distanceTo(bone(B.a,8))};
}
const hard=await blow(35),soft=await blow(8);
console.log('hard blow, cm:',hard.far.map(v=>Math.round(v*100)).join(' '),'| soft:',soft.far.map(v=>Math.round(v*100)).join(' '),'| stretch',hard.stretch.toFixed(3),'jump',hard.jump.toFixed(3));
for(const [i,n] of [[0,'pelvis'],[1,'neck'],[2,'head'],[4,'the other shoulder']])assert(hard.far[i]>.06,n+' is taken along');
assert(hard.far[5]>hard.far[0]&&hard.far[0]>soft.far[0]*1.3,'most where it lands, more the harder it is');assert(hard.stretch<.06&&hard.jump<.09);
assert(!hard.awake&&hard.left<.02&&hard.hand<.02,'finds its stance again, weapon in hand');
console.log('PASS heft');

// Actual cuts, with the simulated joints and stumble animation both active.
for(const way of [2,0,4]){
 const knight=makeActor(scene,parts,false),orc=makeActor(scene,parts,true);
 Object.assign(knight.a,{z:1.12,yaw:Math.PI});
 const d=new Duel(new Fighter(knight,await initPhysics(),KNIGHT),new Fighter(orc,await initPhysics(),ORC));
 d.spar=false;
 const s=d.me.strike,a=orc.a;
 s.way=way;s.press();
 let contact,held=0;
 for(let i=0;i<240;i++){
  if(i===90)s.release();
  const hit=d.step(1/120,V()).find(e=>e.type==='hit');
  if(hit){
   contact=i;
   if(way===2)assert.equal(hit.hit.id,'head');
  }
  if(i-contact>=10&&i-contact<=20){
   const offset=bone(a,2).sub(bone(a,0));
   if(way===2?a.nod<-.55&&offset.z<-.35:offset.x*(way===0?-1:1)>.19)held++;
  }
 }
 assert(held>=9,'visible recoil persists after contact, way '+way);
 assert(a.z<-.36&&a.z>-.5,'retreat within follow-up range');
 assert(Math.abs(a.tilt)<.1&&Math.abs(a.nod)<.1,'the head returns to guard');
}
console.log('PASS cuts: head snaps back, opposing swings lean opposite ways, recovery');
