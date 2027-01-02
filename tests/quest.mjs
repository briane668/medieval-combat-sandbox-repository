// Dungeons: every map can be played, every text has its place, and somebody really walks and fights from the way in to the way out.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {monsters} from '../src/monsters.js';
import {mirrorWay,THRUST} from '../src/strike.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
import {LEVELS} from '../src/levels.js';
import {STORY} from '../src/story.js';
import {parse,faults,CELL} from '../src/maze.js';
import {raiseDungeon,remains} from '../src/dungeon.js';
import {Quest} from '../src/quest.js';
const known=id=>monsters.some(m=>m.id===id);
for(const level of LEVELS){
 assert.deepEqual(faults(level,known),[],level.id);assert(!level.next||LEVELS.some(l=>l.id===level.next),level.id+' leads to a level');
 const m=parse(level),able=new Set(['intro','exit',...(level.map.includes('K')?['key']:[]),...(level.map.includes('R')?['camp']:[]),...Object.keys(level.foes).flatMap(k=>['before'+k,'after'+k]),...m.things.filter(t=>/[a-z]/.test(t.k)).map(t=>t.k)]);
 for(const [id,lines] of Object.entries(STORY[level.id]??{})){assert(able.has(id),`story.js: ${level.id} 沒有地方會用到「${id}」`);assert(lines.every(l=>l.length===2&&l.every(s=>typeof s==='string')),`story.js: ${id} 的每一句要寫成 ['誰','台詞']`)}
}
// What is drawn wrong is told.
const bad=(a,b,foes)=>faults({...LEVELS[0],map:LEVELS[0].map.replace(a,b),foes:foes??LEVELS[0].foes},known).join();
assert(bad('X','#').includes('出口'));assert(bad('E','.').includes('起點'));assert(bad('K','.').includes('鑰匙'));assert(bad('.1.','.9.').includes('foes'));assert(bad('#','#',{...LEVELS[0].foes,1:{who:['nobody']}}).includes('nobody'));
console.log('PASS maps and texts');
// Nobody gets into a wall, a closed gate or a pillar.
{const m=parse(LEVELS[0]),inside=(p,r)=>m.wall(Math.floor(p.x/CELL+m.W/2),Math.floor(p.z/CELL+m.H/2));
 for(let i=0;i<4000;i++){const t=m.rooms[i%m.rooms.length],[c,r]=t.cells[i*7%t.cells.length],p={x:m.X(c)+Math.sin(i)*1.3,z:m.Z(r)+Math.cos(i*1.7)*1.3};if(inside(p))continue;m.confine(p,.27);m.confine(p,.27);assert(!inside(p));for(const q of m.things.filter(q=>'PB'.includes(q.k)))assert(Math.hypot(q.x-p.x,q.z-p.z)>.5,'clear of '+q.k)}}
// It is built in real numbers and stays light; three lamps whatever happens.
for(const level of LEVELS){const m=parse(level),d=raiseDungeon(m);let n=0;d.group.traverse(o=>{const p=o.geometry?.attributes.position;if(p){n+=(o.geometry.index?.count??p.count)/3;assert(p.array.every(Number.isFinite))}});assert(n<120000,Math.round(n)+' triangles');for(const t of [m.start,m.exit,m.start])for(let i=0;i<60;i++)d.step(1/30,t);assert.equal(d.spec.lamps.length,3);assert(d.spec.lamps[0][1]>5,'light at the start')}
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const parts=buildParts(),scene=new T.Scene,A=makeActor(scene,parts,false),B=makeActor(scene,parts,true),dt=1/120;
for(const level of LEVELS){
 const me=new Fighter(A,await initPhysics(),{...KNIGHT,kind:'sword'}),foe=new Fighter(B,await initPhysics(),ORC),duel=new Duel(me,foe,new Brain(seeded(4))),r=seeded(9),said=[],met=[];let end=null,left=0,shown=null;
 // Weak enemies: this is about the way, not about who is stronger.
 const hooks={say(l,then){said.push(l);then()},note(){},dress(id){const s=monsters.find(m=>m.id===id);B.dress(s);Object.assign(foe,{species:s,force:s.force,tempo:s.tempo});met.push(id);return {...s,health:20}},show(v){shown=v},settle(){const g=remains(B,new T.Mesh(parts.swordLong,new T.MeshStandardMaterial),[]);assert(g.children.length>10);left++},clear(){},moved(){},ready(){},sound(){},finish(e){end=e}};
 const q=new Quest(level,{duel,story:STORY[level.id],hooks,health:()=>me.tech.health}),m=q.maze;q.begin();assert(duel.roam&&said.length===1);
 const near=(t,d)=>Math.hypot(t.x-A.a.x,t.z-A.a.z)<d;let hold=0,died=false;
 const fight=()=>{const s=me.strike,f=foe.strike,gap=Math.hypot(A.a.x-B.a.x,A.a.z-B.a.z),danger=(f.phase==='wind'||f.cutting)&&gap<2.2&&!foe.down;
  if(danger&&!s.cutting){hold=0;if(s.phase==='wind')s.cancel();s.guardWay=f.way===THRUST?1:mirrorWay(f.way);s.guard(true)}else{if(s.guardHeld)s.guard(false);if(hold>0){if((hold-=dt)<=0){hold=0;s.release()}}else if(s.phase==='ready'&&gap<1.5&&!foe.down){s.way=r()*8|0;s.press();hold=.3}}
  return foe.down?V():foe.at.sub(me.at).setY(0).normalize().multiplyScalar(gap>1.25?1.3:gap<1?-.8:0)};
 // `to`: where one wants to be. Gates in between have to open by themselves.
 const walk=(to,until,limit=150)=>{for(let i=0;i<limit/dt;i++){
  if(until())return;let w=V();
  if(q.state==='fight'&&!duel.roam){w=fight();if(died)foe.lab.hp=Math.max(foe.lab.hp,60)}
  else if(q.state==='walk'){hold=0;const way=m.path(A.a,to,d=>!d.locked||q.key),n=way?.[Math.min(1,way.length-1)]??to;w=V(n.x-A.a.x,0,n.z-A.a.z);if(way?.length<2)w=V(to.x-A.a.x,0,to.z-A.a.z);if(w.length()>.05)w.normalize()}
  for(const e of duel.step(dt,w))if(e.type==='down')q.down(e.who);q.step(dt);
  assert([A.a.x,A.a.z].every(Number.isFinite));
 }assert.fail('never got there: '+JSON.stringify({state:q.state,at:[A.a.x,A.a.z],foe:[B.a.x,B.a.z],to:[to.x,to.z],hp:me.lab.hp,mine:foe.lab.hp,phase:me.strike.phase}))};
 const key=m.things.find(t=>t.k==='K'),camp=m.things.find(t=>t.k==='R'),lock=m.doors.find(d=>d.lock),first=m.rooms.find(t=>t.foe?.key==='1');
 // Fall once in the first fight: back at the start, the room still has to be won.
 if(first){walk(first.foe,()=>q.state==='fight'&&!duel.roam);assert(shown);for(let i=0;i<120;i++){duel.step(dt,V());q.step(dt)}assert(first.doors.every(d=>d.open===0),'the gates are shut');foe.lab.hp=1;
  walk(first.foe,()=>{if(me.down)return true;foe.lab.hp=Math.min(foe.lab.hp,1);me.strike.guard(false);return q.state==='dead'},60);assert.equal(q.state,'dead');q.retry();assert(!me.down&&near(m.start,.1)&&foe.lab.hp===me.tech.health&&!first.foe.done);assert.equal(q.falls,1)}
 died=true;
 if(lock){walk(lock,()=>near(lock,1.3)||q.state==='walk'&&!m.path(A.a,lock,d=>!d.locked));assert(lock.open===0&&lock.locked)}
 if(key)walk(key,()=>q.key);
 if(camp){foe.lab.hp=40;walk({x:camp.x,z:camp.z+CELL},()=>q.rested);assert.equal(foe.lab.hp,me.tech.health)}
 walk({x:m.exit.x+m.exit.way[0]*CELL*.6,z:m.exit.z+m.exit.way[1]*CELL*.6},()=>!!end,200);
 const all=m.rooms.filter(t=>t.foe);assert(all.every(t=>t.foe.done));assert.equal(left,all.reduce((n,t)=>n+t.foe.who.length,0),'each of the fallen stays');assert.equal(end.falls,1);
 const known_=Object.keys(STORY[level.id]);assert.equal(said.length,known_.length,'every text was told once');
 console.log('PASS',level.id,'walked through in',Math.round(end.time),'s, met',[...new Set(met)].join());
}
