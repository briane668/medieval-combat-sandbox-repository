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
import {Hero} from '../src/hero.js';
const known=id=>monsters.some(m=>m.id===id);
for(const level of LEVELS){
 assert.deepEqual(faults(level,known),[],level.id);assert(!level.next||LEVELS.some(l=>l.id===level.next),level.id+' leads to a level');
 const m=parse(level),able=new Set(['intro','exit',...(level.map.includes('K')?['key']:[]),...(level.map.includes('R')?['camp']:[]),...Object.keys(level.foes).flatMap(k=>['before'+k,'after'+k]),...m.things.filter(t=>/[a-z]/.test(t.k)).map(t=>t.k)]);
 for(const [id,lines] of Object.entries(STORY[level.id]??{})){assert(able.has(id),`story.js: ${level.id} 沒有地方會用到「${id}」`);assert(lines.every(l=>l.length===2&&l.every(s=>typeof s==='string')),`story.js: ${id} 的每一句要寫成 ['誰','台詞']`)}
}
// What is drawn wrong is told.
const bad=(a,b,foes)=>faults({...LEVELS[0],map:LEVELS[0].map.replace(a,b),foes:foes??LEVELS[0].foes},known).join();
assert(bad('X','#').includes('出口'));assert(bad('E','.').includes('起點'));assert(bad('K','.').includes('鑰匙'));assert(bad('1','9').includes('foes'));assert(bad('#','#',{...LEVELS[0].foes,1:{who:'nobody'}}).includes('nobody'));
{const l=LEVELS[0],f=o=>faults({...l,...o},known).join();assert(f({chests:l.chests.slice(1)}).includes('寶箱'));assert(f({chests:[{gold:1},...l.chests.slice(1)]}).includes('內容'));assert(f({foes:{...l.foes,1:{who:'orc',gives:{arm:'spear'}}}}).includes('gives'));assert(f({foes:{...l.foes,1:{who:'orc',does:'dance'}}}).includes('does'));assert(bad('.1','12').includes('太近'))}
console.log('PASS maps and texts');
// Nobody gets into a wall, a closed gate or a pillar, nor walks off an edge; whoever is thrown does.
{const m=parse(LEVELS[0]),inside=(p,r)=>m.wall(Math.floor(p.x/CELL+m.W/2),Math.floor(p.z/CELL+m.H/2));
 for(let i=0;i<4000;i++){const t=m.rooms[i%m.rooms.length],[c,r]=t.cells[i*7%t.cells.length],p={x:m.X(c)+Math.sin(i)*1.3,z:m.Z(r)+Math.cos(i*1.7)*1.3};if(inside(p))continue;m.confine(p,.27);m.confine(p,.27);assert(!inside(p));if(m.over(p))continue;for(const q of m.things.filter(q=>'P'.includes(q.k)))assert(Math.hypot(q.x-p.x,q.z-p.z)>.5,'clear of '+q.k)}}
{const m=parse(LEVELS[0]);let n=0;for(const room of m.rooms)for(const [c,r] of room.cells){if(!m.pit(c,r)||m.pit(c-1,r)||m.wall(c-1,r))continue;n++;const edge=m.X(c)-CELL/2,p={x:edge-.05,z:m.Z(r)},q={x:edge+.2,z:m.Z(r)};m.confine(p,.3);assert(p.x<edge-.1&&!m.over(p));m.confine(q,.3,true);assert(m.over(q),'over the edge');const d={x:edge-.1,z:m.Z(r)};m.down(d,.1);assert(m.over(d),'down in it')}assert(n>5);
 const [a,b]=[{x:0,z:0},{x:0,z:0}];for(const f of m.foes){const way=m.path(m.start,f);assert(way.every(p=>!m.over(p)),'the way goes round the pits')}assert(!m.sees(m.start,m.exit)&&m.sees(a,b));}
// No arenas: nowhere is a fight locked in, there is more than one way, and something to use in every level.
for(const level of LEVELS){const m=parse(level),n=k=>m.things.filter(t=>t.k===k).length;assert(m.foes.length>=5&&n('B')>=6&&n('J')>=1&&n('^')>=3&&level.map.includes('_')&&level.map.includes('='));assert(n('B')+n('J')<=24)}
// It is built in real numbers and stays light; three lamps whatever happens.
for(const level of LEVELS){const m=parse(level),d=raiseDungeon(m);let n=0;d.group.traverse(o=>{const p=o.geometry?.attributes.position;if(p){n+=(o.geometry.index?.count??p.count)/3;assert(p.array.every(Number.isFinite))}});assert(n<120000,Math.round(n)+' triangles');for(const t of [m.start,m.exit,m.start])for(let i=0;i<60;i++)d.step(1/30,t);assert.equal(d.spec.lamps.length,3);assert(d.spec.lamps[0][1]>5,'light at the start')}
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const parts=buildParts(),scene=new T.Scene,A=makeActor(scene,parts,false),B=makeActor(scene,parts,true),dt=1/120;
const spec=id=>monsters.find(m=>m.id===id);
// Who has not noticed anybody, who sleeps, who runs after whom, and who gives up.
{
 const level={id:'t',next:null,foes:{1:{who:'orc',does:'watch'}},map:'\n######################\n#....................#\n#.X#...1.............#\n#....................#\n#########+############\n#########.############\n#..................E.#\n######################'.replace('#.X#','#.##').replace('#....................#\n#.##','#X...................#\n#.##')};level.map=level.map.replace('#X..','X...');
 const go=does=>{level.foes[1].does=does;const me=new Fighter(A,labs[0],{...KNIGHT,kind:'sword'}),foe=new Fighter(B,labs[1],ORC),duel=new Duel(me,foe,new Brain(seeded(3))),hooks=Object.fromEntries(['note','save','camp','show','settle','clear','moved','ready','sound','finish'].map(k=>[k,()=>{}]));Object.assign(hooks,{say:(l,t)=>t(),dress:id=>{const s=spec(id);B.dress(s);Object.assign(foe,{species:s,force:s.force,tempo:s.tempo});return s}});const q=new Quest(level,{duel,hooks,health:()=>100});q.begin();
  return {q,duel,me,foe,m:q.maze,at(c,r){Object.assign(A.a,{x:q.maze.X(c),z:q.maze.Z(r)});q.stand()},run(n,w=()=>V()){for(let i=0;i<n;i++){for(const e of duel.step(dt,w()))if(e.type==='down')q.down(e.who);q.step(dt)}}}};
 const labs=[await initPhysics(),await initPhysics()];
 {const t=go('sleep');assert.equal(t.q.host,null,'too far away to matter');t.at(12,2);t.run(60);assert.equal(t.q.host?.key,'1');assert(t.foe.dozing&&t.foe.kneel>.9);t.at(10,2);t.run(200);assert.equal(t.q.state,'walk','it sleeps on');
  t.at(7.62,2);B.a.yaw=-Math.PI/2;const hp=t.me.lab.hp;A.a.yaw=-Math.PI/2;t.me.strike.press();t.run(40);if(t.q.state==='walk'){t.me.strike.release();t.run(70)}assert(t.q.state==='fight'&&t.me.lab.hp<hp-25,'caught asleep '+t.me.lab.hp)}
 {const t=go('watch');t.at(11,2);t.run(2);B.a.yaw=-Math.PI/2;t.foe.gaze={x:B.a.x-3,z:B.a.z};t.q.pause=9;t.run(150);assert.equal(t.q.state,'walk','behind its back');t.foe.gaze={x:B.a.x+3,z:B.a.z};t.run(240);assert.equal(t.q.state,'fight');assert(t.duel.roam,'still running');t.run(420);assert(!t.duel.roam,'and there it is');
  // Off and away: it follows through the door, and loses the trail.
  t.at(14,6);t.run(60);assert(t.duel.roam&&t.q.state==='fight');const z0=B.a.z;t.run(500);assert(B.a.z>z0,'through the gate');assert(t.q.maze.doors[0].open>.9)}
 {const t=go('watch');t.at(13,2);t.run(2);const said=[];t.q.story={before1:[['','x']]};t.q.hooks.note=s=>said.push(s);t.q.hooks.say=()=>assert.fail('no speeches when caught off guard');t.foe.stung=true;t.run(5);assert.equal(t.q.state,'fight');assert.deepEqual(said,['x']);t.at(19,6);B.a.x=t.m.X(2);t.q.chase=9;t.q.toward=()=>null;t.run(5);assert.equal(t.q.state,'walk','it gives up')}
 {const t=go('patrol');let far=0;t.at(14,6);t.run(2);const h={...t.q.host.home};for(let i=0;i<30;i++){t.at(14,6);t.run(120);far=Math.max(far,Math.hypot(B.a.x-h.x,B.a.z-h.z))}assert(far>1.5&&far<7,'it walks its round '+far)}
 console.log('PASS asleep, on watch, on patrol, the hunt');
}
// One level only: node tests/quest.mjs mine
const only=process.argv[2];assert(!only||LEVELS.some(l=>l.id===only));
for(const level of LEVELS.filter(l=>!only||l.id===only)){
 const hero=new Hero;let saves=0,camps=0;
 const me=new Fighter(A,await initPhysics(),{...KNIGHT,kind:'sword'}),foe=new Fighter(B,await initPhysics(),ORC),duel=new Duel(me,foe,new Brain(seeded(4))),r=seeded(9),said=[],met=[];let end=null,left=0,shown=null;
 // Weak enemies: this is about the way, not about who is stronger.
 const hooks={say(l,then){said.push(l);then()},note(){},save(){saves++;JSON.stringify(hero.data)},camp(first){camps+=first},dress(id){const s=monsters.find(m=>m.id===id);B.dress(s);Object.assign(foe,{species:{...s,health:20},force:s.force,tempo:s.tempo});met.push(id);return {...s,health:20}},show(v){shown=v},settle(){const g=remains(B,new T.Mesh(parts.swordLong,new T.MeshStandardMaterial),[]);assert(g.children.length>10);left++},clear(){},moved(){},ready(){},sound(){},finish(e){end=e}};
 const q=new Quest(level,{duel,story:STORY[level.id],hooks,hero,health:()=>me.tech.health}),load=()=>new Quest(level,{duel:new Duel(me,foe),story:STORY[level.id],hooks,hero:new Hero(JSON.parse(JSON.stringify(hero.data))),health:()=>100}),m=q.maze;q.begin();assert(duel.roam&&said.length===1);
 const near=(t,d)=>Math.hypot(t.x-A.a.x,t.z-A.a.z)<d;let hold=0,died=false;
 const fight=()=>{const s=me.strike,f=foe.strike,gap=Math.hypot(A.a.x-B.a.x,A.a.z-B.a.z),danger=(f.phase==='wind'||f.cutting)&&gap<2.2&&!foe.down;
  if(danger&&!s.cutting){hold=0;if(s.phase==='wind')s.cancel();s.guardWay=f.way===THRUST?1:mirrorWay(f.way);s.guard(true)}else{if(s.guardHeld)s.guard(false);if(hold>0){if((hold-=dt)<=0){hold=0;s.release()}}else if(s.phase==='ready'&&gap<1.5&&!foe.down){s.way=r()*8|0;s.press();hold=.3}}
  return foe.down?V():foe.at.sub(me.at).setY(0).normalize().multiplyScalar(gap>1.25?1.3:gap<1?-.8:0)};
 // `to`: where one wants to be. Gates in between have to open by themselves.
 const walk=(to,until,limit=150)=>{for(let i=0;i<limit/dt;i++){
  if(until())return;let w=V();
  if(died)foe.lab.hp=Math.max(foe.lab.hp,60);
  if(q.state==='fight'&&!duel.roam){w=fight()}
  else if(q.state==='walk'||q.state==='fight'&&!foe.down){hold=0;if(me.strike.guardHeld)me.strike.guard(false);if(me.strike.phase==='wind')me.strike.cancel();const way=m.path(A.a,to,d=>!d.locked||q.key),n=way?.[Math.min(1,way.length-1)]??to;w=V(n.x-A.a.x,0,n.z-A.a.z);if(way?.length<2)w=V(to.x-A.a.x,0,to.z-A.a.z);if(w.length()>.05)w.normalize()}
  for(const e of duel.step(dt,w))if(e.type==='down')q.down(e.who);q.step(dt);
  assert([A.a.x,A.a.z].every(Number.isFinite));
 }assert.fail('never got there: '+JSON.stringify({state:q.state,at:[A.a.x,A.a.z],foe:[B.a.x,B.a.z],to:[to.x,to.z],hp:me.lab.hp,mine:foe.lab.hp,phase:me.strike.phase}))};
 const key=m.things.find(t=>t.k==='K'),camp=m.things.find(t=>t.k==='R'),lock=m.doors.find(d=>d.lock),first=m.foes.find(f=>f.key==='1');
 // Fall once in the first fight: back at the start, the enemy is where it was. No gate shuts for a fight.
 walk(first.home,()=>q.state==='fight'&&!duel.roam);assert(shown);foe.lab.hp=1;
 walk(first.home,()=>{if(me.down)return true;foe.lab.hp=Math.min(foe.lab.hp,1);me.strike.guard(false);return q.state==='dead'},90);assert.equal(q.state,'dead');q.retry();assert(!me.down&&near(m.start,.1)&&foe.lab.hp===me.tech.health&&!first.done&&first.x===first.home.x);assert.equal(q.falls,1);
 died=true;
 if(lock){walk(lock,()=>near(lock,1.3)||q.state==='walk'&&!m.path(A.a,lock,d=>!d.locked));assert(lock.open===0&&lock.locked)}
 for(const f of m.foes)if(m.path(m.start,f.home,d=>!d.locked))walk(f.home,()=>f.done,240);
 if(key)walk(key,()=>q.key);
 if(camp){if(!q.rested)foe.lab.hp=40;walk({x:camp.x,z:camp.z+CELL},()=>q.rested);assert.equal(foe.lab.hp,me.tech.health);assert.equal(camps,1);
  // A flask: it takes its time, a blow in between stops it, and then it heals.
  foe.lab.hp=20;const full=me.tech.flasks,sip=n=>{for(let i=0;i<n;i++)for(const e of duel.step(dt,V()))if(e.type==='drink')q.drunk()};assert(me.tech.command('x',me,foe,V()));sip(40);me.strike.stun(.2);sip(90);assert.equal(foe.lab.hp,20);assert.equal(me.tech.flasks,full);assert(me.tech.command('x',me,foe,V()));sip(120);assert.equal(foe.lab.hp,65);assert.equal(me.tech.flasks,full-1);
  // The page is closed and opened again: same rest, same rooms, same gates, and nothing is told or given twice.
  const again=load(),won=x=>x.maze.foes.filter(f=>f.done).map(f=>f.key);assert(again.resumed&&again.rested&&again.key===q.key);assert.deepEqual(won(again),won(q));assert(q.known.some(Boolean)&&!q.known.every(Boolean));assert.deepEqual([...again.known],[...q.known],'the map is kept');assert(hero.stock.length===5);assert(won(q).length>0);assert.deepEqual([...again.told],[...q.told]);assert.deepEqual(again.mark,q.mark);assert.deepEqual(again.chests.map(t=>!!t.taken),q.chests.map(t=>!!t.taken));assert(again.hero.earned===hero.earned&&hero.earned>0);
  const map=hero.run.map;hero.run.map=1;const other=load();hero.run.map=map;assert(!other.resumed&&!won(other).length&&other.hero.earned===hero.earned,'a redrawn map begins anew')}
 for(const chest of q.chests)walk(chest,()=>chest.taken,250);
 for(const f of m.foes)walk(f.home,()=>f.done,240);for(const t of m.things.filter(t=>/[a-z]/.test(t.k)))walk(t,()=>q.told.has(t.k)||!STORY[level.id][t.k]);
 walk({x:m.exit.x+m.exit.way[0]*CELL*.6,z:m.exit.z+m.exit.way[1]*CELL*.6},()=>!!end,200);
 assert(hero.cleared.has(level.id)&&!hero.run&&hero.at===level.next&&end.chests[0]===end.chests[1]&&saves>6);for(const f of Object.values(level.foes))if(f.gives)assert(hero.arms.includes(f.gives.arm));
 assert.equal(hero.earned,level.chests.reduce((n,g)=>n+(g.point??0),Object.keys(level.foes).length));assert(hero.bag.items.length+q.ground.length>=5,'something to wear was found');assert.equal(hero.silver,level.chests.reduce((n,g)=>n+(g.silver??0),Object.values(level.foes).reduce((n,f)=>n+(f.gives?.silver??0)+4,0)));
 const second=new Quest(level,{duel:new Duel(me,foe),hooks,hero,health:()=>100});assert(!second.resumed&&second.chests.every(t=>t.taken)&&second.maze.foes.every(f=>!f.done),'once more: the enemies, but not the chests');
 assert(m.foes.every(f=>f.done));assert.equal(left,m.foes.length,'each of the fallen stays');assert.equal(end.falls,1);
 const known_=Object.keys(STORY[level.id]);assert.equal(q.told.size,known_.length,'every text was told');assert(said.length<=known_.length,'and only once');
 console.log('PASS',level.id,'walked through in',Math.round(end.time),'s, met',[...new Set(met)].join(),'· silver',hero.silver,'points',hero.earned);
}
