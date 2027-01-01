import assert from 'node:assert/strict';
import {Scene} from 'three';
import {Balance} from '../src/balance.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
import {buildParts,makeActor,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';

const dt=1/120,scene=new Scene,parts=buildParts();
const meter=new Balance;
assert.equal(meter.add(26),undefined);
assert.equal(meter.add(26),'stumble');
assert.equal(meter.add(10),undefined);
for(let i=0;i<200;i++)meter.step(dt);
assert.equal(meter.value,62);
for(let i=0;i<360;i++)meter.step(dt);
assert.equal(meter.value,0);

const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);
Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});
Object.assign(B.a,{x:0,z:0,yaw:0});
const me=new Fighter(A,await initPhysics(),KNIGHT),foe=new Fighter(B,await initPhysics(),ORC);
const d=new Duel(me,foe);d.spar=false;
function swing(){
 me.strike.way=2;me.strike.press();
 for(let i=0;i<220;i++){
  if(i===95)me.strike.release();
  const events=d.step(dt,V());
  if(events.length)return events.map(e=>e.type);
 }
 throw Error('missed');
}
foe.strike.guardWay=2;foe.strike.guard(true);
foe.balance.add(80);
assert.deepEqual(swing(),['block','break']);
assert.equal(me.lab.hp,100);
assert.equal(foe.strike.guardHeld,false);
assert.equal(foe.strike.phase,'stun');
d.spar=true;
for(let i=0;i<100;i++)d.step(dt,V());
assert(foe.kneel>.95&&!foe.strike.guarding&&!foe.sharp);
const left=foe.balance.broken;
assert.equal(d.pressure(100,[],false),false);
assert.equal(foe.balance.broken,left);
for(let i=0;i<95;i++)d.step(dt,V());
assert(foe.kneel<.05&&foe.strike.phase!=='stun'&&foe.balance.grace>0);
d.pressure(100,[],false);assert.equal(foe.balance.value,0);
for(let i=0;i<230;i++)foe.balance.step(dt);
assert.equal(foe.balance.grace,0);
foe.balance.add(90);foe.reset();assert.equal(foe.balance.value,0);
console.log('PASS balance: accumulation, decay, blocked strike, kneel, recovery, immunity and reset');

// Two committed diagonal cuts with a step to close the distance after the first.
function resetFight(){
 Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});
 Object.assign(B.a,{x:0,z:0,yaw:0});
 me.reset();foe.reset();d.retarget();d.spar=false;
}
function cut(dx,hold,advance){
 const events=[],s=me.strike;
 s.press();s.drag(dx,-50);
 for(let i=0;i<300;i++){
  if(i===hold)s.release();
  const walk=advance&&i<hold&&me.at.distanceTo(foe.at)>1.1?foe.at.sub(me.at).normalize():V();
  events.push(...d.step(dt,walk));
  if(i>hold&&s.phase==='ready')break;
 }
 return events.map(e=>e.type);
}
resetFight();
assert(cut(50,20,false).includes('hit'));
assert(foe.balance.value>0&&foe.balance.value<15);
resetFight();
assert(cut(50,110,false).includes('stumble'));
assert(cut(-50,110,true).includes('break'));
assert(foe.balance.broken>0&&foe.kneel>.9&&!foe.down);
console.log('PASS balance: taps and consecutive heavy hits');
