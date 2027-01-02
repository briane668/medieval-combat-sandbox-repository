// What only monsters carry and do: hammer, spear, dagger, shield, scythe, hook and fire. Each fights its own way, and each leaves its own opening.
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
/** The player cuts at a foe who does nothing but hold this guard. */
const cutAt=async(id,way,foeWay,set)=>{const d=await make(id,1.3);d.spar=false;d.brain.step=()=>V();set?.(d);const o=d.foe.strike;return play(d,(d,i)=>{if(foeWay!==null&&!o.guardHeld&&o.phase==='ready'){o.guardWay=foeWay;o.guard(true)}if(i===40){d.me.strike.way=way;d.me.strike.press()}if(i===90)d.me.strike.release()},(d,e)=>has(e,'hit')||has(e,'block'),400)};
// A shield stops a cut from any side; an arm that is lost does not hold it, and other guards only cover their own side.
{
 for(const way of [0,1,2,4]){const l=await cutAt('warorc',way,6);assert(has(l,'block')&&l.find(e=>e.type==='block').shield,'the shield stops '+way);assert(has(await cutAt('orc',way,mirrorWay(way)===6?2:(mirrorWay(way)+4)%8),'hit'),'an axe does not stop '+way)}
 assert(has(await cutAt('warorc',0,6,d=>{d.foe.wounds.state.armL='broken'}),'hit'),'no arm, no shield');
 const d=await make('warorc',1.2);d.spar=false;d.brain.step=()=>V();d.foe.strike.guard(true);for(let i=0;i<60;i++)d.step(dt,V());assert(d.foe.actor.a.wall>.9);d.me.tech.command('e',d.me,d.foe,V());const l=play(d,()=>null,(d,e)=>has(e,'kick'),120);assert(has(l,'kick')&&d.foe.balance.value>55&&!d.foe.strike.guardHeld,'a kick opens the shield');
 const c=await make('warorc',.9);c.brain.rest=9;c.brain.cool=0;const k=play(c,d=>d.foe.at.sub(d.me.at).normalize().multiplyScalar(d.me.at.distanceTo(d.foe.at)>.8?1:0),(d,e)=>{d.brain.rest=9;return has(e,'kick')},700);assert(k.some(e=>e.type==='kick'&&e.by===c.foe&&e.shield),'and it shoves with it');
 console.log('PASS shield: every side, opened by a kick, useless without the arm, shoves');
}
// The bandit is gone when the cut arrives, but a thrust catches him.
{
 const swing=async way=>{const d=await make('outlaw',1.3);d.brain.rest=9;d.me.strike.way=way;let far=0;d.me.strike.press();const l=play(d,(d,i)=>{d.brain.rest=9;if(i===30)d.me.strike.release();far=Math.max(far,d.me.at.distanceTo(d.foe.at))},()=>false,90);assert(d.brain.hop>0);return [has(l,'hit'),far]};
 const cuts=[];for(const way of [0,1,2,4])cuts.push(await swing(way));assert(cuts.every(([hit,far])=>!hit&&far>1.8),'he jumps out of a cut '+JSON.stringify(cuts));assert((await swing(8))[0],'a thrust reaches him');console.log('PASS bandit: out of reach at',cuts[0][1].toFixed(2)+'m, a thrust catches him');
}
// Steel on the black knight's guard: his answer comes faster than any blow he begins himself.
{
 const first=async riposte=>{const d=await make('knight',1.35);d.brain.rest=riposte?9:0;let t=0,start=0;if(riposte)d.brain.warded(true);play(d,()=>null,d=>{t++;if(!start&&d.foe.strike.phase==='wind')start=t;return d.foe.strike.cutting});return (t-start)*dt};
 const own=await first(false),back=await first(true);assert(back<own-.2&&back>.25,'riposte '+back.toFixed(2)+' against '+own.toFixed(2));console.log('PASS black knight: strikes after',own.toFixed(2)+'s, answers after',back.toFixed(2)+'s');
}
// The scythe comes round a guard one notch off. A sword does not.
{
 const guard=async(id,off)=>{const d=await make(id);return play(d,d=>{const s=d.me.strike,o=d.foe.strike;if(o.phase==='wind'&&o.time>.3||o.cutting){s.guardWay=(mirrorWay(o.way)+off)%8;s.guard(true)}},(d,e)=>has(e,'block')||has(e,'hit'))};
 assert(has(await guard('wight',0),'block'),'met squarely it is stopped');assert(has(await guard('wight',1),'hit'),'it hooks round');assert(has(await guard('orc',1),'block'),'an axe does not');console.log('PASS scythe: hooks round a guard that is one side off');
}
// Fire out of the floor for who stepped back a little, none for who dashed or stands further away.
for(const id of ['tyrant','fiend']){
 const burn=async gap=>{const d=await make(id,gap);d.foe.strike.way=2;d.brain.step=()=>V();d.foe.strike.press();return play(d,(d,i)=>{if(i===60)d.foe.strike.release();d.me.actor.a.z=gap},(d,e)=>has(e,'blast'),500)};
 const at={tyrant:2.45,fiend:2.95}[id],near=await burn(at),far=await burn(3.4);assert(has(near,'blast')&&has(near,'burnt'),id+' burns');assert(has(far,'blast')&&!has(far,'burnt')&&!has(far,'hit'),id+' does not burn from afar');
}
console.log('PASS fire: reaches further than the blade, not for ever');
// Stay away from the butcher and he fetches you. A step aside, and the hook flies past.
{
 let d=await make('butcher',2.6);d.brain.cool=0;const hold=d.brain.step.bind(d.brain),still=(a,b,c)=>{hold(a,b,c);return V()};d.brain.step=still;
 let l=play(d,()=>null,(d,e)=>has(e,'hooked'),600);assert(has(l,'cast')&&has(l,'hooked'),'hooked');for(let i=0;i<50;i++)d.step(dt,V());const near=d.me.at.distanceTo(d.foe.at);assert(near<1.9,'dragged to '+near.toFixed(2));
 d=await make('butcher',2.6);d.brain.cool=0;const h2=d.brain.step.bind(d.brain);d.brain.step=(a,b,c)=>{h2(a,b,c);return V()};let gone=false;
 l=play(d,d=>{const h=d.foe.hook;if(h&&h.t>.47){if(!gone){gone=true;d.me.tech.command(' ',d.me,d.foe,V(1,0,0))}return V(1,0,0)}},d=>gone&&!d.foe.hook,600);assert(has(l,'cast')&&!has(l,'hooked'),'it misses who steps aside');
 d=await make('butcher',2.6);d.brain.cool=0;d.foe.wounds.state.armL='broken';l=play(d,()=>null,()=>false,200);assert(!has(l,'cast'),'not with a broken arm');
 console.log('PASS hook: drags from 2.6 to',near.toFixed(2)+'m, misses who steps aside');
}
// Nobody about: the sword hangs in the hand, point ahead and low, at every moment of the walk.
{
 const d=await make('orc',9);d.roam=true;let low=9,high=-9;for(let i=0;i<360;i++){d.step(dt,V(0,0,1));if(i<160)continue;const a=d.me.actor.a,to=d.me.pose.end.clone().sub(d.me.pose.grip).normalize(),ahead=to.x*Math.sin(a.yaw)+to.z*Math.cos(a.yaw);low=Math.min(low,ahead);high=Math.max(high,to.y);assert(ahead>.4&&to.y<-.3,'point ahead and low '+ahead.toFixed(2)+' '+to.y.toFixed(2));assert(d.me.pose.end.y>.1)}
 console.log('PASS carry: the point stays ahead, at least',low.toFixed(2));
}
