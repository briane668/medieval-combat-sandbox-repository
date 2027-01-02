// Exercise real weapon contacts and restore the original face after each duel.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {monsters,opening,eclipsed} from '../src/monsters.js';
import {THRUST} from '../src/strike.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120;
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function make(seed=1,kind='sword'){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const me=new Fighter(A,await initPhysics(),{...KNIGHT,kind}),foe=new Fighter(B,await initPhysics(),ORC);
 return new Duel(me,foe,new Brain(seeded(seed)));
}
for(const spec of monsters){
 const d=await make();const {me,foe}=d;foe.actor.dress(spec);foe.species=spec;foe.force=spec.force;foe.tempo=spec.tempo;foe.reset(spec.kind);me.lab.hp=spec.health;d.retarget();
 const strikes=[],hits=[];let i=0;
 for(;i<3600&&!me.down;i++){
 const cutting=foe.strike.cutting;
 for(const e of d.step(dt,V()))if(e.type==='hit')hits.push(e.hit.id)
 if(!cutting&&foe.strike.cutting)strikes.push(foe.strike.way)
 }
 assert(me.down&&hits.length,spec.name+' can defeat a stationary knight');
 if(spec.id==='stag')assert.equal(strikes[0],THRUST);
 if(spec.id==='angler')assert.equal(strikes[0],5);
 if(spec.id==='raven')assert.deepEqual(strikes.slice(0,2),[0,4]);
 if(spec.id==='eclipse'){
  const boss=await make();
  boss.foe.species=spec;boss.foe.reset(spec.kind);boss.me.lab.hp=85;
  boss.brain.pattern=3;boss.brain.rest=0;
  boss.step(dt,V());
  assert(!boss.brain.enraged);
  boss.me.lab.hp=84;
  boss.step(dt,V());
  assert(boss.brain.enraged);
  assert.equal(boss.brain.pattern,0);
  assert(!eclipsed(foe,85)&&eclipsed(foe,84));
  assert(opening(spec,0,true).hold<opening(spec,0,false).hold);
  assert(opening(spec,0,true).rest<opening(spec,1,true).rest);
 }
 foe.actor.dress(monsters[0]);
 const head=foe.actor.meshes.find(o=>o.key==='f_orc0').m;
 assert.equal(head.geometry,parts.f_orc0);
 assert.equal(head.morphTargetInfluences.length,2);
 console.log(spec.id,foe.lab.hp,(i/120).toFixed(1),strikes.join(),hits.join())
}
