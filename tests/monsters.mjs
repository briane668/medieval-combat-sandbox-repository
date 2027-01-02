// Exercise real weapon contacts and restore the original face after each duel.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,V} from '../src/models.js';
import {initPhysics,WEAPONS} from '../src/physics.js';
import {monsters,opening,lastStand} from '../src/monsters.js';
import {Rend} from '../src/rend.js';
import {THRUST} from '../src/strike.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120;
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function make(seed=1,kind='sword'){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const me=new Fighter(A,await initPhysics(),{...KNIGHT,kind}),foe=new Fighter(B,await initPhysics(),ORC);
 return new Duel(me,foe,new Brain(seeded(seed)));
}
// Shaping one creature leaves the shared parts as they were, whatever the order they are looked at.
{
 const print=()=>Object.keys(parts).filter(k=>!/^(creature|torn)_/.test(k)).map(k=>k+['position','color'].map(n=>parts[k].attributes[n].array.reduce((h,v)=>(h*31+v*1e4|0),7))).join();
 const before=print(),B=makeActor(scene,parts,true);for(const spec of monsters)B.dress(spec);
 assert.equal(print(),before,'shared parts are untouched');
}
const of=id=>monsters.find(m=>m.id===id);
// Chains rest after the last blow only; the wight never winds up for the same time twice running.
assert.deepEqual([0,1,2,3].map(i=>opening(of('warorc'),i,false).rest<.5),[true,true,false,true]);
assert(new Set([0,1,2,3].map(i=>opening(of('wight'),i,false).hold)).size===4);
assert(opening(of('tyrant'),0,false).feint&&!opening(of('tyrant'),0,true).feint);
assert(opening(of('outlaw'),0,false).feint&&!opening(of('outlaw'),1,false).feint);
assert(lastStand({species:of('butcher')},90)&&!lastStand({species:of('butcher')},120)&&lastStand({species:of('fiend')},120));
assert(!lastStand({species:of('troll')},1)&&!lastStand({},1));
// A light cut stops an ordinary wind-up that is further on than a flinch, never that of the troll. A full one stops both.
{
 const d=await make(),foe=d.foe;foe.strike.phase='wind';foe.strike.charge=.5;
 assert(!d.steady(foe,.5));foe.species=of('troll');assert(d.steady(foe,.5)&&!d.steady(foe,1));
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
 if(spec.id==='revenant')assert.equal(strikes[0],THRUST);
 if(spec.weapon){
  // What you see reaches as far as what hits (physics.js), and has room for both hands.
  const g=parts[spec.weapon];assert(g,spec.weapon+' is forged');g.computeBoundingBox();const b=g.boundingBox;
  assert(Math.abs(b.max.y-WEAPONS[spec.kind].length)<.16&&b.min.y<-(WEAPONS[spec.kind].second+.05)&&b.max.z<Math.max(.3,...WEAPONS[spec.kind].shape.map(s=>s.at[2]+s.half[2]+.06)),spec.weapon+' matches the '+spec.kind);
 }
 if(spec.id==='warorc')assert.deepEqual(strikes.slice(0,3),[1,4,2]);
 if(spec.id==='tyrant')assert.equal(strikes[0],6);
 if(spec.id==='outlaw')assert.equal(strikes[0],5);
 if(spec.id==='goat')assert.deepEqual(strikes.slice(0,2),[2,0]);
 if(spec.id==='butcher')assert.equal(strikes[0],1);
 if(spec.id==='fiend')assert.deepEqual(strikes.slice(0,2),[2,0]);
 if(spec.id==='goblin')assert.deepEqual(strikes.slice(0,2),[0,4]);
 if(spec.id==='knight'){
  const boss=await make();
  boss.foe.species=spec;boss.foe.reset(spec.kind);boss.me.lab.hp=85;
  boss.brain.pattern=3;boss.brain.rest=0;
  boss.step(dt,V());
  assert(!boss.brain.enraged);
  boss.me.lab.hp=84;
  boss.step(dt,V());
  assert(boss.brain.enraged);
  assert.equal(boss.brain.pattern,0);
  assert(!lastStand(foe,85)&&lastStand(foe,84));
  assert(opening(spec,0,true).hold<opening(spec,0,false).hold);
  assert(opening(spec,0,true).rest<opening(spec,1,true).rest);
 }
 const way=V(1,0,0);
 const piece=foe.split({way,speed:9},{mode:'waist',f:.5,slope:0});
 const rend=new Rend(scene,{spray(){}});
 rend.part({piece,half:piece.half,who:foe,point:V(0,1,0),way});
 foe.actor.drawLimp();
 const skirts=foe.actor.meshes.filter(o=>o.place==='hip');
 assert(skirts.length&&skirts.every(o=>!o.m.visible));
 assert.equal(piece.taken.filter(o=>o.place==='hip'&&!o.open).length,skirts.length);
 foe.reset(spec.kind);
 foe.actor.dress(monsters[0]);
 const head=foe.actor.meshes.find(o=>o.key==='f_orc0').m;
 assert.equal(head.geometry,parts.creature_orc.head);
 assert.equal(foe.actor.suit.id,'orc');
 assert(!foe.actor.meshes.some(o=>o.key==='great'||o.key==='nasal'));
 assert.equal(head.morphTargetInfluences.length,2);
 console.log('PASS',spec.id,(i/120).toFixed(1),strikes.join(),hits.join())
}
