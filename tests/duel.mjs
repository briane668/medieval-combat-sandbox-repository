// Guards, parries and an opponent that fights back, played headless.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {Strike,WAYS,mirrorWay,wayGap} from '../src/strike.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120;
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function make(seed=1,kind='sword'){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const me=new Fighter(A,await initPhysics(),{...KNIGHT,kind}),foe=new Fighter(B,await initPhysics(),ORC);
 return new Duel(me,foe,new Brain(seeded(seed)));
}
const gapTo=(p,q,a,b)=>{let m=9;const d=b.clone().sub(a);for(let i=0;i<=16;i++){const x=p.clone().lerp(q,i/16),t=clampT(x.clone().sub(a).dot(d)/(d.lengthSq()||1));m=Math.min(m,x.distanceTo(a.clone().addScaledVector(d,t)))}return m},clampT=t=>Math.max(0,Math.min(1,t));
// Every blow against every guard: covered sides stop it, the others do not.
const problems=[],want=(ok,m)=>{if(!ok)problems.push(m)};
for(const reverse of [false,true])await Promise.all(WAYS.flatMap((w,k)=>WAYS.map(async(g,j)=>{
 const d=await make(),[att,def]=reverse?[d.me,d.foe]:[d.foe,d.me];d.spar=false;
 att.strike.way=k;att.strike.press();def.strike.guardWay=j;def.strike.guard(true);let out=null,near=9;
 for(let i=0;i<200&&!out;i++){if(i===40)att.strike.release();for(const e of d.step(dt,V()))if(e.type!=='down')out??=e}
 const covered=wayGap(mirrorWay(k),j)<=1,id=(reverse?'orc ':'man ')+'blow '+w.id+' guard '+g.id;
 want(out?.type===(covered?'block':'hit'),id+' -> '+out?.type);
 if(covered&&out?.type==='block')want(d.me.lab.hp===100&&d.foe.lab.hp===100,id+' costs no health');
 if(out?.type==='block')want(att.strike.phase==='stun',id+' throws the attacker back');
})));
assert.deepEqual(problems.sort(),[]);
// The guard itself: bones, no jolts, never through the own head or body, while changing sides at random.
for(const orc of [false,true]){
 const d=await make(3),f=orc?d.foe:d.me,r=seeded(7);d.spar=false;f.strike.guard(true);let last,lastQ,prevV,worst={acc:0,spin:0,head:9,trunk:9,floor:9};
 for(let i=0;i<2400;i++){if(i%40===0)f.strike.guardWay=Math.floor(r()*8);if(i%400===380)f.strike.guard(false);if(i%400===0)f.strike.guard(true);d.step(dt,V());
  const a=f.actor.a,Q=1.3*a.size;assert(Math.abs(bone(a,4).distanceTo(bone(a,6))-.29*a.arm*Q)<1e-4&&Math.abs(bone(a,6).distanceTo(bone(a,8))-.29*a.arm*Q)<1e-4);
  const p=f.pose,root=p.grip.clone().add(V(0,.1,0).applyQuaternion(p.q));
  worst.head=Math.min(worst.head,gapTo(root,p.end,bone(a,2),bone(a,2)),gapTo(p.arm.elbow,p.grip,bone(a,2),bone(a,2)));worst.trunk=Math.min(worst.trunk,gapTo(root,p.end,bone(a,0),bone(a,1)));worst.floor=Math.min(worst.floor,p.end.y);
  const v=last&&p.grip.clone().sub(last).divideScalar(dt);if(prevV)worst.acc=Math.max(worst.acc,v.distanceTo(prevV)/dt);if(lastQ)worst.spin=Math.max(worst.spin,p.q.angleTo(lastQ)/dt);last=p.grip;lastQ=p.q;prevV=v;
 }
 console.log(orc?'orc':'man','guard',Object.entries(worst).map(([k,v])=>k+' '+v.toFixed(2)).join(', '));
 assert(worst.head>.14&&worst.trunk>.15&&worst.floor>.02&&worst.acc<750&&worst.spin<62,'guard motion');
}
// Timing: raised just before the blow is a perfect parry, held for long is a plain block, mashing is not rewarded.
async function timed(raise,mash=false){const d=await make();d.spar=false;d.foe.strike.way=2;d.foe.strike.press();d.me.strike.guardWay=2;
 if(mash){d.me.strike.guard(true)}for(let i=0;i<220;i++){if(i===40)d.foe.strike.release();if(mash&&i===raise-12)d.me.strike.guard(false);if(i===raise)d.me.strike.guard(true);for(const e of d.step(dt,V()))return {...e,i}}}
const plain=await timed(5);assert.equal(plain.type,'block');assert(!plain.perfect);
const sharp=await timed(plain.i-18);assert(sharp.perfect,'late guard is perfect');assert(!(await timed(plain.i-18,true)).perfect,'mashing is not');
// Full charge includes the original wind-up. Only the knight gains the bonus.
{
 const d=await make();
 for(const [kind,seconds] of [['sword',.58],['axe',.75],['mace',.28+.85/1.5]]){
  const s=d.me.strike;
  s.reset(kind);s.press();
  const aim=WAYS[s.way].from;
  s.step(aim,seconds-.01);assert(s.charge<1&&s.charge>.95);
  s.step(aim,.011);assert.equal(s.charge,1);
  s.release();s.step(aim,dt);assert(s.cutting&&s.charge===1);
 }
 const orc=d.foe.strike;
 orc.press();orc.step(WAYS[orc.way].from,.75);assert(Math.abs(orc.charge-2/3)<1e-6);
}
// A guard decision needs reaction time, even when ready to attack.
// A successful block opens a counter that still gives time to defend.
{
 const d=await make(),brain=d.brain,s=d.foe.strike;
 brain.random=()=>.3;brain.rest=0;d.me.strike.press();
 for(let i=0;i<12;i++)d.step(dt,V());
 assert(!s.guarding&&!s.held);
 for(let i=0;i<30;i++)d.step(dt,V());
 assert(s.guarding&&s.guardWay===mirrorWay(d.me.strike.way));
 d.me.strike.release();
 let blocked=false;
 for(let i=0;i<120&&!blocked;i++)blocked=d.step(dt,V()).some(e=>e.type==='block'&&e.by===d.foe);
 assert(blocked);d.step(dt,V());
 assert(s.phase==='wind'&&[1,2,3].includes(s.way));
 assert(brain.attack.hold>=.5&&!brain.attack.feint);
}
// Whole fights with different players.
async function bout(seed,play,kind){
 const d=await make(seed,kind),r=seeded(seed+99),log={blocks:0,foeBlocks:0,hits:0,foeHits:0,foeCuts:0,lost:[],ways:new Set};let was='';
 for(let i=0;i<120*90;i++){
  const walk=play(d,i,r)??V();for(const e of d.step(dt,walk)){if(e.type==='block')e.by===d.me?log.blocks++:log.foeBlocks++;if(e.type==='hit')e.by===d.me?log.hits++:log.foeHits++;if(['cut','broken'].includes(e.type)){assert(e.who===d.foe,'only the orc loses limbs');log.lost.push(e.limb)}if(e.bled)log.bled=1}
  const p=d.foe.strike.phase;if(p==='cut'&&was!=='cut'){log.foeCuts++;log.ways.add(d.foe.strike.way)}was=p;
  for(const f of [d.me,d.foe])for(const v of [f.pose.grip,f.pose.end])assert(Number.isFinite(v.x+v.y+v.z));
  if(d.me.down||d.foe.down){log.end=d.foe.down?'win':'loss';log.time=i*dt;for(let k=0;k<200;k++)d.step(dt,V());const f=d.me.down?d.me:d.foe;assert(f.pose.end.y<.3,'the weapon falls');break}
 }
 return log;
}
const idle=()=>{};
const react=(skill,charge=30)=>{let seen=-1,at=0,read=0,hold=0,cool=0;return (d,i,r)=>{const s=d.me.strike,o=d.foe.strike;
 if(o.phase==='wind'||o.cutting){if(seen!==o.way){seen=o.way;at=i+30+Math.floor(r()*12);read=r()<skill?mirrorWay(o.way):Math.floor(r()*8)}if(i>=at){s.release();if(!s.guardHeld&&!s.cutting){s.guard(true)}s.guardWay=read}}
 else{seen=-1;if(s.guardHeld)s.guard(false);if(s.phase==='ready'&&!s.held&&i>cool){s.way=Math.floor(r()*8);s.press();hold=i+charge}if(s.held&&i>hold){s.release();cool=i+50+r()*60}}
 const g=d.foe.at.sub(d.me.at);return g.length()>1.15?g.normalize():V()}};
const mash=()=>(d,i,r)=>{const s=d.me.strike;if(i%50===0){s.way=Math.floor(r()*8);s.press()}if(i%50===10)s.release();const g=d.foe.at.sub(d.me.at);return g.length()>1.15?g.normalize():V()};
const report=(name,L)=>{const n=L.length,sum=k=>L.reduce((a,l)=>a+l[k],0)/n;console.log(name.padEnd(9),'wins',L.filter(l=>l.end==='win').length+'/'+n,'undecided',L.filter(l=>!l.end).length,'time',(L.reduce((a,l)=>a+(l.time??90),0)/n).toFixed(0)+'s','my hits',sum('hits').toFixed(1),'blocked by foe',sum('foeBlocks').toFixed(1),'foe cuts',sum('foeCuts').toFixed(1),'foe hits',sum('foeHits').toFixed(1),'I blocked',sum('blocks').toFixed(1),'| lost',L.map(l=>l.lost.join('+')||'-').join(' '),'bled out',L.filter(l=>l.bled).length)};
const seeds=[1,2,3,4,5,6,7,8,9,10],all=async f=>Promise.all(seeds.map(s=>bout(s,f())));
const I=await all(()=>idle),S=await all(()=>react(1)),M=await Promise.all(Array.from({length:60},(_,i)=>bout(i+1,mash())));report('idle',I);report('defender',S);report('masher',M);const C=await all(()=>react(1,80));report('patient',C);const Z=await all(()=>react(.45,60));report('sloppy',Z);
assert(I.every(l=>l.end==='loss'),'standing still loses');assert(S.filter(l=>l.end==='win').length>=7,'reading the opponent wins');
assert(M.some(l=>l.end==='loss'),'unprotected attacks can be punished');
console.log('mashing wins',M.filter(l=>l.end==='win').length,'of 60');assert(new Set(I.concat(S).flatMap(l=>[...l.ways])).size===8,'the orc uses all eight sides');
assert(S.reduce((a,l)=>a+l.foeBlocks,0)>=5,'the orc guards itself');
console.log('PASS duel: 128 blow/guard pairs, guard motion, parry timing, full fights');
