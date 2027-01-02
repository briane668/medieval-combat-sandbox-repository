// Every suit can be put on at any moment: nothing is missing, left over or lost, and no leg comes through a skirt.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {SUITS} from '../src/suits.js';
import {initPhysics} from '../src/physics.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,A=makeActor(scene,parts,false),B=makeActor(scene,parts,true),dt=1/120;
Object.assign(A.a,{x:0,z:3.4,yaw:Math.PI});const me=new Fighter(A,await initPhysics(),KNIGHT),foe=new Fighter(B,await initPhysics(),ORC),d=new Duel(me,foe);d.spar=false;
for(const s of SUITS)for(const p of s.parts)assert(parts[p.key],s.id+' has '+p.key);
// Real harnesses only, in the order of their years; the gear of the enemy is not for the player.
assert(SUITS.every((s,i)=>s.year&&s.lore&&(!i||s.year>SUITS[i-1].year)));assert(SUITS.filter(s=>s.year>=1410).length>=8);assert(!SUITS.some(s=>s.arms||s.side));
const draw=()=>{A.draw(me.pose.q,me.pose.upperQ,me.pose.foreQ,me.pose.off);for(const o of A.meshes)o.m.updateMatrixWorld(true)},plain=A.meshes.length-A.suit.parts.length,ray=new T.Raycaster;
A.meshes.find(o=>o.layer==='skin'&&o.i===0).holes.add({at:V(0,.5,.1),along:V(1,0,0),long:.1,wide:.05});
for(const s of [...SUITS,SUITS[0]]){
 const orc=B.meshes.length;A.wear(s.id);assert.equal(A.suit,s);assert.equal(A.meshes.length,plain+s.parts.length);assert.equal(A.group.children.length,A.meshes.length,'the old suit is gone');assert.equal(B.meshes.length,orc);
 assert(A.meshes.filter(o=>o.i===0&&o.j===1).every(o=>o.holes.list.length===1),s.id+' keeps the wound');
 let out=0,all=0,worst=0;
 for(let i=0;i<120;i++){d.step(dt,V(0,0,i<60?-.9:.9));if(i%20)continue;draw();
  for(const o of A.meshes)assert([...o.m.matrixWorld.elements].every(Number.isFinite),s.id+' '+o.key);
  // Seen from outside, half way down the thigh, the skirt comes first.
  const skirts=A.meshes.filter(o=>o.place==='hip'),longest=Math.max(0,...skirts.map(o=>o.long));if(longest<.7)continue;
  const legs=A.meshes.filter(o=>(o.i===9||o.i===10)&&!o.key.startsWith('tasset')).map(o=>o.m),tassets=A.meshes.filter(o=>o.key.startsWith('tasset')).map(o=>o.m);/* worn over the skirt, and they cover the leg as well */
  for(const k of [0,1])for(const t of [.15,.35,.55])for(let n=0;n<8;n++){const a=n*Math.PI/4,c=bone(A.a,9+k).lerp(bone(A.a,11+k),t),dir=V(Math.sin(a),0,Math.cos(a)),far=m=>{ray.set(c.clone().addScaledVector(dir,1),dir.clone().negate());ray.far=1;const h=ray.intersectObjects(m,false)[0];return h?1-h.distance:0},cover=far([...skirts.map(o=>o.m),...tassets]),gap=far(legs)-cover;if(!cover&&longest<.9)continue;all++;/* below the hem of a short one */if(gap>.004){out++;worst=Math.max(worst,gap)}}
 }
 if(all)console.log(s.id.padEnd(10),'leg outside the skirt at',out,'of',all,'places, worst',(worst*100).toFixed(1)+'cm');assert(out<=all*.03,s.id+' legs come through');
}
assert(A.meshes.every(o=>!o.off),'the norman has his shoes back');
me.reset();me.collapse(null);for(let i=0;i<60;i++)d.step(dt,V());A.drawLimp();for(const o of A.meshes)assert([...o.m.position].every(Number.isFinite)&&Number.isFinite(o.m.quaternion.w),'falls in armour '+o.key);
console.log('PASS suits:',SUITS.length,'suits change at any time, wounds stay, skirts cover the stride');
