// Player techniques use real simulated poses and collisions against a training dummy.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {profile} from '../src/techniques.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120;
async function practice(kind='sword'){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);
 Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});
 const me=new Fighter(A,await initPhysics(),{...KNIGHT,kind}),foe=new Fighter(B,await initPhysics(),ORC);
 const d=new Duel(me,foe);
 d.spar=false;
 return d;
}
const tick=(d,n)=>Array.from({length:n},()=>d.step(dt,V())).flat();
{
 const d=await practice(),{me,foe}=d,k=me.tech,go=(key,v=V())=>k.command(key,me,foe,v);
 assert(!go('f'));assert(!go('q'));
 assert(go('z')&&k.stance.power>1);assert(go('z')&&k.stance.speed>1);assert(go('z'));
 assert(go(' ',V(1,0,0)));assert(!go('e'));tick(d,36);
 assert(me.at.x>.65&&me.at.x<.8);assert.equal(k.energy,76);
 tick(d,200);assert.equal(k.energy,k.max);
 const before=me.at.distanceTo(foe.at);assert(go(' '));tick(d,36);assert(me.at.distanceTo(foe.at)>before+.7);
 tick(d,60);assert(go('e'));assert(!tick(d,90).some(e=>e.type==='kick'),'out of reach');
 k.energy=0;assert(!go(' '));assert(!go('e'));
 k.block(me.strike,false);assert.equal(me.strike.phase,'stun');
}
for(const kind of ['sword','axe','mace']){
 const d=await practice(kind),{me,foe}=d,k=me.tech;
 foe.strike.guard(true);tick(d,20);
 assert(k.command('e',me,foe,V()));
 const events=tick(d,40);
 assert.equal(events.filter(e=>e.type==='kick').length,1);
 assert(!foe.strike.guarding&&foe.balance.value>=60&&foe.at.z<0);
 tick(d,44);d.pressure(60,[],false);tick(d,29);
 assert(foe.balance.broken>0);
 assert(!k.command('f',me,foe,V()),'close the distance after kicking');
 for(let i=0;i<104&&!k.canFinish(me,foe);i++)d.step(dt,V(0,0,-1));
 assert(k.command('f',me,foe,V()));
 const finish=tick(d,140);
 assert(foe.down&&finish.some(e=>e.hit?.execution)&&finish.some(e=>e.type==='down'),kind+' execution');
}
{
 const d=await practice(),{me,foe}=d,k=me.tech,s=me.strike;
 me.actor.a.z=2.5;s.way=0;s.press();tick(d,80);s.release();
 const cuts=[];
 for(let i=0;i<350;i++){
  d.step(dt,V());
  if(s.cutting&&s.t<.04&&cuts.at(-1)!==s.way){
   cuts.push(s.way);assert.equal(k.command('q',me,foe,V()),cuts.length<3);
  }
 }
 assert.deepEqual(cuts,[0,4,0]);assert.equal(s.phase,'ready');
 assert.equal(k.combo,0);
}
{
 const d=await practice(),k=d.me.tech,s=d.me.strike;
 k.energy=0;s.press();tick(d,95);s.release();tick(d,2);
 assert(s.cutting&&s.charge===0&&k.effort<1,'fatigue weakens the blow');
 assert(!k.command('q',d.me,d.foe,V()),'cannot queue without stamina');
}
{
 const p=profile({wins:30,stats:{agility:-5,strength:10,skill:1.2}});
 assert.equal(p.left,20);assert.equal(p.stats.agility,0);
 const d=await practice(),k=d.me.tech;
 k.stats=profile({stats:{strength:1,agility:1,vitality:1,endurance:1,skill:1}}).stats;
 d.me.reset();tick(d,2);
 assert.equal(k.max,110);assert.equal(k.health,108);assert.equal(k.energy,110);
 assert(d.me.strike.chargeRate>1.5&&d.me.strike.parryBonus>0&&d.me.strike.recovery>1);
}
console.log('PASS techniques: steps, fatigue, stances, kick, executions, combo and character stats');
