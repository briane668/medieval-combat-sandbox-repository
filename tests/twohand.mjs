// Both of the knight's hands stay on the weapon: in every cut and guard, with every weapon, without stretched arms or jolts.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {SCALE} from '../src/castle/pose.js';
import {initPhysics,WEAPONS} from '../src/physics.js';
import {ARMS} from '../src/hero.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,bad=[],top={gap:0,jump:0,bone:0,head:9};
const make=async(kind,z)=>{const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z,yaw:Math.PI});const d=new Duel(new Fighter(A,await initPhysics(),{...KNIGHT,kind}),new Fighter(B,await initPhysics(),ORC));d.spar=false;return d};
const low=f=>f.pose.grip.clone().add(V(0,-WEAPONS[f.kind].second,0).applyQuaternion(f.pose.q));
await Promise.all(ARMS.flatMap(kind=>[0,1,2,3,4,5,6,7].flatMap(way=>['air','flesh','guard'].map(async how=>{
 const d=await make(kind,how==='flesh'?1.12:3.4),f=d.me,a=f.actor.a,l=.29*SCALE*a.size,id=[kind,way,how].join(' '),m={gap:0,jump:0,bone:0,head:9};let last=null,hit=0;
 for(let i=0;i<20;i++)d.step(dt,V());
 if(how==='guard'){f.strike.guard(true);f.strike.guardWay=way}else{f.strike.way=way;f.strike.press()}
 for(let i=0;i<230;i++){
  if(how!=='guard'&&i===90)f.strike.release();if(how==='guard'){f.strike.guardWay=way;if(i===120)f.strike.guard(false)}for(const e of d.step(dt,V()))if(e.type==='hit')hit=1;
  const h=bone(a,7),e=bone(a,5),s=bone(a,3),p=bone(a,2);m.gap=Math.max(m.gap,h.distanceTo(low(f)));m.bone=Math.max(m.bone,Math.abs(s.distanceTo(e)-l),Math.abs(e.distanceTo(h)-l));
  if(last)m.jump=Math.max(m.jump,e.distanceTo(last[0]),h.distanceTo(last[1]));last=[e,h];for(const q of [e,h,bone(a,8)])m.head=Math.min(m.head,q.distanceTo(p));assert(f.pose.off&&[...a.j].every(Number.isFinite));
 }
 if(process.env.VERBOSE)console.log(id.padEnd(16),Object.entries(m).map(([k,v])=>k+' '+v.toFixed(3)).join('  '));
 for(const k in m)top[k]=Math[k==='head'?'min':'max'](top[k],m[k]);if(how==='flesh'&&!hit)bad.push(id+' must reach the orc');if(m.gap>.03)bad.push(id+' left hand off the haft '+m.gap.toFixed(3));if(m.bone>.004)bad.push(id+' arm stretched '+m.bone.toFixed(3));if(m.jump>.15)bad.push(id+' left arm jumps '+m.jump.toFixed(3));if(m.head<.13)bad.push(id+' hand in the own head '+m.head.toFixed(2));
}))));
console.log('worst: off the haft',(top.gap*100).toFixed(1)+'cm, moves',(top.jump*100).toFixed(1)+'cm a step, nearest to the head',(top.head*100).toFixed(0)+'cm');
assert.deepEqual(bad.sort(),[]);
// A broken left arm lets go without a jump, and the right one fights on. The orc holds its axe in one hand.
{const d=await make('sword',3.4),f=d.me;for(let i=0;i<20;i++)d.step(dt,V());assert(f.pose.off&&!d.foe.pose.off);f.wounds.state.armL='broken';let last=bone(f.actor.a,7);for(let i=0;i<60;i++){d.step(dt,V());last=bone(f.actor.a,7)}assert(!f.pose.off&&f.grip==='armR'&&last.distanceTo(low(f))>.1)}
console.log('PASS twohand: both hands hold on through every cut, blow and guard; a broken arm lets go');
