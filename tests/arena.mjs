// The world that everybody shares: barrels that fly, bodies that fall and get up again, walls, spikes, fire and the deep.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,V,bone} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {monsters} from '../src/monsters.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
import {parse,CELL,DEPTH} from '../src/maze.js';
import {Arena} from '../src/arena.js';
import {Props} from '../src/props.js';
const parts=buildParts(),scene=new T.Scene,A=makeActor(scene,parts,false),B=makeActor(scene,parts,true),dt=1/120;
const MAP=`
#############
#...........#
#..B........#
#...........#
#.....__....#
#.....__....#
#...........^
#F..........^
#.....E.....#
#############`;
const labs=[await initPhysics(),await initPhysics()];
/** where: [me, foe] as cells. */
function set(id='orc',where=[[3,4],[3,3]],map=MAP){
 const spec=monsters.find(m=>m.id===id),maze=parse({map,foes:{}}),me=new Fighter(A,labs[0],KNIGHT),foe=new Fighter(B,labs[1],{...ORC,kind:spec.kind,force:spec.force,tempo:spec.tempo});foe.species=spec;B.dress(spec);
 const put=(f,[c,r])=>{Object.assign(f.actor.a,{x:maze.X(c),z:maze.Z(r)})};put(me,where[0]);put(foe,where[1]);const to=(a,b)=>Math.atan2(b.actor.a.x-a.actor.a.x,b.actor.a.z-a.actor.a.z);A.a.yaw=to(me,foe);B.a.yaw=to(foe,me);me.reset('sword');foe.reset(spec.kind);me.lab.hp=spec.health;foe.lab.hp=100;
 const d=new Duel(me,foe,new Brain(()=>.5));d.spar=false;d.maze=maze;d.about=true;d.ground=(p,r,l)=>maze.confine(p,r,l);d.arena=new Arena(maze);return {d,me,foe,maze,spec};
}
const run=(d,n,walk=V(),each=()=>{})=>{const out=[];for(let i=0;i<n;i++){out.push(...d.step(dt,walk));each(i);for(const f of [d.me,d.foe])assert(f.actor.a.j.every(Number.isFinite)&&f.pose.grip.toArray().every(Number.isFinite),'finite')}return out},has=(e,t)=>e.filter(x=>x.type===t).length;

// A barrel stands, is walked against, and never goes through a wall.
{const {d,me}=set('orc',[[3,3.1],[11,8]]),p=d.arena.props[0];run(d,60);assert(p.at.y>.31&&p.at.y<.33,'it stands');const z=p.at.z;run(d,230,V(0,0,-1));assert(p.at.z<z-.25,'pushed along');run(d,500,V(0,0,-1));assert(p.at.z>d.maze.Z(1)-.8+.2,'the wall holds it');assert(me.at.distanceTo(p.at.clone().setY(0))>.35,'and the barrel holds the walker '+[me.at.toArray(),p.at.toArray()].join(' | '))}
// Kicked at somebody: damage, and off his feet.
for(const id of ['orc','ogre']){
 const {d,me,foe}=set(id,[[3,3],[6,1]]),p=d.arena.props[0];p.body.setTranslation({x:me.at.x+.6,y:.322,z:me.at.z-.4},true);run(d,10);const hp=me.lab.hp;assert(me.tech.command('e',me,foe,V()));const e=run(d,150);
 assert.equal(has(e,'punt'),1);assert.equal(has(e,'struck'),1,id+' is hit');assert(me.lab.hp<=hp-8);assert.equal(has(e,'toppled'),id==='orc'?1:0,'a giant stays up');assert(p.gone&&has(e,'smash')===1&&d.arena.planks.length>=5);
 if(id==='orc'){run(d,360);assert(!foe.floored&&!foe.down,'up again')}
}
// Lifted, carried, thrown; no blow and no guard in the meantime; a hit makes one drop it.
{const {d,me,foe}=set('orc',[[3,2.5],[8,2]]),p=d.arena.props[0];A.a.yaw=Math.PI;assert.equal(d.handle(),'lift');run(d,60);assert(me.hold===p&&p.at.y>1.2);me.strike.press();run(d,5);assert.equal(me.strike.phase,'ready');
 for(const s of [7,8]){const to=p.at.distanceTo(bone(A.a,s));assert(to<.36,'in both hands '+to)}
 assert(!me.tech.command('e',me,foe,V()));assert.equal(d.handle(),'throw');const e=run(d,140);assert.equal(has(e,'struck'),1);assert.equal(has(e,'toppled'),1);
 const q=set('orc',[[3,2.5],[8,2]]);A.a.yaw=Math.PI;q.d.handle();run(q.d,40);q.me.strike.stun(.3);run(q.d,2);assert(!q.me.hold&&!q.d.arena.props[0].held)}
// Off balance, a kick sends it over; the joints move smoothly all the way down and up; on the ground it can be finished.
{const {d,me,foe}=set('orc',[[6,7.5],[6,6.9]],MAP.replaceAll('_','.'));run(d,5);foe.balance.value=60;foe.balance.delay=2;assert(me.tech.command('e',me,foe,V()));let was=null,most=0,low=9,lay=0;
 const e=run(d,520,V(),()=>{const j=B.a.j;if(was)for(let i=0;i<45;i++)most=Math.max(most,Math.abs(j[i]-was[i]));was=Float64Array.from(j);if(foe.floored){low=Math.min(low,bone(B.a,1).y);lay++}});
 assert.equal(has(e,'toppled'),1);assert(low<.45,'flat on the floor');assert(most<.11,'no jump between two steps: '+most);assert(!foe.floored&&bone(B.a,2).y>1.6,'it stands');assert(foe.grip&&foe.pose.grip.distanceTo(bone(B.a,B.left?7:8))<.02);console.log('PASS over and up in',(lay*dt).toFixed(1),'s, fastest joint',(most/dt).toFixed(1),'m/s')}
{let done=0;for(const gap of [.52,.72]){const {d,me,foe}=set('orc',[[6,7.5],[6,7.5-gap]],MAP.replaceAll('_','.'));run(d,5);foe.balance.value=60;foe.balance.delay=2;me.tech.command('e',me,foe,V());run(d,125,V(0,0,-1));for(let i=0;i<90&&!me.tech.canFinish(me,foe);i++)run(d,1,V(0,0,-1));const hp=me.lab.hp;assert(me.tech.command('f',me,foe,V()),'within reach');run(d,170);if(me.lab.hp<=hp-45)done++}assert.equal(done,2,'the blow finds it on the ground')}
{const {d,me,foe}=set('ogre',[[6,7.5],[6,6.9]],MAP.replaceAll('_','.'));foe.balance.value=60;foe.balance.delay=2;me.tech.command('e',me,foe,V());assert.equal(has(run(d,80),'toppled'),0,'not a giant')}
// Spikes, pits, walls, fire.
{const {d,me,foe}=set('orc',[[9.7,6],[10.4,6]]);foe.balance.value=60;foe.balance.delay=2;run(d,3);foe.balance.value=60;me.tech.command('e',me,foe,V());const e=run(d,260);assert.equal(has(e,'impaled'),1);assert(me.lab.hp<=40);
 me.lab.hp=20;for(let i=0;i<300&&foe.floored;i++)run(d,1);d.topple(foe,V(1,0,0),6,[]);const f=run(d,200);if(!foe.down){assert.fail('nailed')}assert(bone(B.a,1).y>.8,'it hangs there')}
{const {d,me,foe}=set('knight',[[5,7],[6.3,6.3]]);foe.balance.value=60;foe.balance.delay=2;Object.assign(A.a,{x:B.a.x-.2,z:B.a.z+.75});run(d,3);foe.balance.value=60;me.tech.command('e',me,foe,V());const e=run(d,330);assert.equal(has(e,'plunge'),1);assert(foe.down&&me.lab.hp===0);assert(bone(B.a,0).y<-DEPTH+.5,'at the bottom');for(const k of [0,1,2,13,14]){const p=bone(B.a,k);assert(d.maze.pit(Math.floor(p.x/CELL+d.maze.W/2),Math.floor(p.z/CELL+d.maze.H/2)),'between the sides')}}
{const {d,me}=set('orc',[[6,6.1],[11,8]]);run(d,200,V(0,0,-1));assert(me.at.z>d.maze.Z(5)+.9,'nobody walks into a pit');me.push.set(0,0,-7);const e=run(d,100);assert.equal(has(e,'plunge'),1);assert(!me.down&&d.foe.lab.hp===60&&!d.maze.over(A.a),'he climbs out');d.foe.lab.hp=30;me.push.set(0,0,-7);run(d,200);assert(me.down)}
{const {d,me,foe}=set('orc',[[2.6,7],[1.55,7]]);foe.push.set(-6.5,0,0);const e=run(d,240);assert(has(e,'ablaze')===1&&has(e,'thud')===1);assert(me.lab.hp<86&&foe.burn<2.5);me.burn=3;me.tech.command(' ',me,foe,V(1,0,0));assert.equal(has(run(d,5),'quenched'),1)}
// Oil goes up against a wall, sets fire to who is near, and to the next one.
{const {d,me,foe}=set('orc',[[3,3],[3,1]],MAP.replace('.B.','.J.').replace('#...........#','#.JJ........#'));run(d,5);assert.equal(d.arena.props.length,3);const p=d.arena.ahead(me,2);d.arena.fling(p,me,8,2,foe.at.setY(1));const e=run(d,100);assert(has(e,'burst')===3,'one after the other');assert(foe.burn>0||foe.down);assert(d.arena.fires.length===3);run(d,720);assert.equal(d.arena.fires.length,0);d.arena.reset();assert(d.arena.props.every(p=>!p.gone&&p.at.y>.3))}
// A blade breaks a barrel.
{const {d,me}=set('orc',[[3,2.75],[11,8]]),p=d.arena.props[0];me.roam=false;A.a.yaw=Math.PI;d.spar=false;let e=[];for(let n=0;n<4&&!p.gone;n++){B.a.x=A.a.x;B.a.z=A.a.z-3;me.strike.way=n%2?0:4;me.strike.press();e.push(...run(d,50));me.strike.release();e.push(...run(d,110));Object.assign(A.a,{x:p.at.x,z:p.at.z+.95})}assert(has(e,'chop')>=2&&p.gone,'two blows')}
// What is drawn.
{const {d,me,foe}=set(),p=new Props(d.arena,{value:0});let n=0;p.group.traverse(o=>{if(o.geometry){n++;assert(o.geometry.attributes.position.array.every(Number.isFinite))}});assert(n>5);d.arena.smash(d.arena.props[0],d,[]);d.arena.burst(V(1,0,1),d,[]);p.step(dt);p.draw(.5,[me,foe]);assert(p.staves.length===7&&p.pools[0].fire.visible);p.dispose()}
console.log('PASS barrels, falls, spikes, pits, fire');
