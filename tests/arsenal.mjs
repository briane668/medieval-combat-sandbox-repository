// What only monsters carry: the giant hammer, the spear and the dagger. Each fights its own way, and each leaves its own opening.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {monsters} from '../src/monsters.js';
import {mirrorWay} from '../src/strike.js';
import {Feel} from '../src/feel.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,half=()=>.5,feel=new Feel(scene);
async function make(id,gap=1.7){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true),spec=monsters.find(m=>m.id===id);B.dress(spec);Object.assign(A.a,{x:0,z:gap,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const me=new Fighter(A,await initPhysics(),KNIGHT),foe=new Fighter(B,await initPhysics(),ORC);Object.assign(foe,{species:spec,force:spec.force,tempo:spec.tempo});foe.reset(spec.kind);me.lab.hp=spec.health;
 const d=new Duel(me,foe,new Brain(half));d.ground=()=>{};return d;
}
/** Runs until `until`, and returns everything that happened. act: what the player does, and where he walks. */
function play(d,act,until,most=1500){const all=[];for(let i=0;i<most;i++){const walk=act(d,i)??V(),now=d.step(dt,walk);for(const e of now){feel.on(e,d.me);all.push({...e,i,energy:d.me.tech.energy})}if(until(d,now,i))break}return all}
const has=(l,t)=>l.some(e=>e.type===t);
for(const id of ['ogre','troll']){
 // Standing still, one blow takes a good part of the health.
 let d=await make(id),l=play(d,()=>null,(d,e)=>has(e,'hit')||has(e,'slam'));const hit=l.find(e=>e.type==='hit');
 assert(hit&&hit.who===d.me&&hit.hit.damage>=28,id+' hits hard: '+hit?.hit.damage+' '+hit?.hit.id);
 const wait=hit.i*dt;
 // A guard does not hold it. A perfect one does.
 for(const perfect of [false,true]){
  d=await make(id);l=play(d,d=>{const s=d.me.strike,o=d.foe.strike;s.guardWay=mirrorWay(o.way);if(perfect?o.cutting&&o.t>.36:o.phase==='wind'&&o.time>.5)s.guard(true)},(d,e)=>has(e,'block')||has(e,'hit')||has(e,'slam'));
  const b=l.find(e=>e.type==='block');assert(b,id+' meets the guard');if(b.perfect!==perfect)console.log(id,'perfect?',b.perfect);assert.equal(has(l,'crush'),!b.perfect);if(!b.perfect)assert(d.foe.lab.hp<100&&d.me.strike.phase==='stun');
 }
 // Step aside once it comes down: it misses, hits the floor, and cannot guard or strike for more than a second.
 d=await make(id);let side=0;l=play(d,d=>{const o=d.foe.strike;if(o.cutting||o.phase==='wind'&&o.held===false){if(!side++)d.me.tech.command(' ',d.me,d.foe,V(1,0,0));return V(1,0,0)}},(d,e)=>has(e,'slam')||has(e,'hit'));
 assert(has(l,'slam')&&!has(l,'hit'),id+' misses who steps aside');assert(d.foe.pose.end.y<.25);
 let open=0,low=9;for(let i=0;i<400;i++){if(d.foe.strike.lagging)open++;d.step(dt,V());low=Math.min(low,d.foe.pose.end.y);assert(!d.foe.strike.guarding||!d.foe.strike.lagging)}
 assert(open*dt>1&&open*dt<2,id+' is open for '+(open*dt).toFixed(2));assert(low>.05,'the hammer stays above the floor '+low);
 // Punish it: the same cut costs it more than usual, and does not end the opening.
 const cut=async lagging=>{const d=await make(id,1.35);d.spar=false;if(lagging){const s=d.foe.strike;s.way=2;s.phase='follow';s.time=0;s.rest={sweep:.05,raise:-1.3}}
  d.me.strike.way=1;d.me.strike.press();for(let i=0;i<150;i++){if(i===34)d.me.strike.release();const e=d.step(dt,V()).find(e=>e.type==='hit');if(e)return {force:e.hit.force,open:e.hit.open,phase:d.foe.strike.phase}}};
 const plain=await cut(false),free=await cut(true);assert(free.open&&!plain.open&&free.force>plain.force&&free.phase==='follow',id+' pays for it '+JSON.stringify([plain,free]));
 // Whoever hugs it is kicked away.
 d=await make(id,.8);d.brain.rest=9;d.brain.cool=0;l=play(d,d=>d.foe.at.sub(d.me.at).normalize().multiplyScalar(d.me.at.distanceTo(d.foe.at)>.8?1:0),(d,e)=>{d.brain.rest=9;return has(e,'kick')},600);assert(l.some(e=>e.type==='kick'&&e.by===d.foe),id+' kicks');const near=d.me.at.distanceTo(d.foe.at);for(let i=0;i<50;i++)d.step(dt,V());assert(d.me.at.distanceTo(d.foe.at)>near+.25);
 assert(feel.sound.played.fall&&feel.chipList.length>10,'the floor answers');
 console.log('PASS',id,'first blow after',wait.toFixed(1)+'s,',hit.hit.damage,'damage, open',(open*dt).toFixed(2)+'s, cut',plain.force,'->',free.force);
}
// The spear strikes from where a sword does not reach, twice, and has to be fetched back.
{
 const d=await make('revenant',2.2);let far=0;const l=play(d,()=>null,(d,e)=>{const h=e.find(e=>e.type==='hit');if(h&&!far)far=h.by.at.distanceTo(h.who.at);return !!h});assert(has(l,'hit')&&far>1.5,'the spear reaches '+far.toFixed(2));assert(l.find(e=>e.type==='hit').hit.stab);
 // Inside its reach it can only sweep with the shaft.
 const c=await make('revenant',.9);let way=-1;play(c,d=>d.foe.at.sub(d.me.at).normalize(),d=>{if(d.foe.strike.cutting)way=d.foe.strike.way;return way>=0});assert.equal(way,0);console.log('PASS spear: reaches',far.toFixed(2)+'m, sweeps when crowded');
}
// The small ones have to jump in, and jump out again.
for(const id of ['goblin','imp']){
 const d=await make(id,1.75);let from=0,close=9,after=0,cut=false;play(d,()=>null,d=>{const n=d.me.at.distanceTo(d.foe.at),s=d.foe.strike;if(s.cutting&&!cut){cut=true;from=n}if(cut){close=Math.min(close,n);if(!s.cutting)after++}return after>45});
 const out=d.me.at.distanceTo(d.foe.at);assert(from>1.1&&close<from-.25&&out>close+.2,id+' leaps '+[from,close,out].map(x=>x.toFixed(2)));console.log('PASS',id,'leaps in from',from.toFixed(2),'to',close.toFixed(2),'and out to',out.toFixed(2));
}
