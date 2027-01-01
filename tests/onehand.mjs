// Without its weapon arm the orc fetches the axe and fights on left-handed; without arms it uses its head.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {WAYS,mirrorWay,wayGap} from '../src/strike.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
import {CUTS} from '../src/wounds.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,Q=1.3*.95;
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function make(seed=1,lost=['upperR'],fling=V(.6,0,-1.4)){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const d=new Duel(new Fighter(A,await initPhysics(),KNIGHT),new Fighter(B,await initPhysics(),ORC),new Brain(seeded(seed)));
 for(const p of lost){const c=CUTS[p];d.foe.wounds.state[c.limb]='cut';if(c.limb[0]==='a'){d.foe.actor.lose(c);d.me.lab.detach(c.parts)}}
 if(d.foe.wounds.out('armR'))d.foe.disarm(fling);return d;
}
/** Let it pick the axe up, then line both up again. */
async function lefty(seed){const d=await make(seed);d.me.actor.a.z=2.6;let i=0;while(!d.foe.grip&&i++<1200)d.step(dt,V());assert.equal(d.foe.grip,'armL');d.spar=false;for(i=0;i<240;i++)d.step(dt,V());Object.assign(d.me.actor.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(d.foe.actor.a,{x:0,z:0,yaw:0});d.me.push.set(0,0,0);for(i=0;i<20;i++)d.step(dt,V());return d}

// Picking up: from all sides, standing or on one knee. Nothing jumps, bones keep their length, the hand is where the axe is.
const took=[];
await Promise.all([V(.6,0,-1.4),V(-1.4,0,0),V(1.5,0,.4),V(0,0,1.6),V(0,0,-3),V(3,0,-3)].flatMap((fling,n)=>[['upperR'],['foreR'],['foreR','shinL']].map(async lost=>{
 const d=await make(n+1,lost,fling.clone()),f=d.foe,id=n+' '+lost,far=V(0,0,1);let i=0,hand,axe,tip,low=9;
 while(!f.grip&&i++<2400){const events=d.step(dt,i<300?far:V());if(f.down)break;
  const h=bone(f.actor.a,7),g=f.pose.grip,e=f.pose.end;
  for(const [p,q] of [[3,5],[5,7]])assert(Math.abs(bone(f.actor.a,p).distanceTo(bone(f.actor.a,q))-.29*f.actor.a.arm*Q)<.002,id+' arm length');
  if(hand&&i>1){assert(h.distanceTo(hand)<.085*f.actor.a.arm,id+' hand jumps '+h.distanceTo(hand).toFixed(3)+' bend '+f.bend.toFixed(2)+f.lifting);assert(g.distanceTo(axe)<.06*f.actor.a.arm&&e.distanceTo(tip)<.16,id+' axe jumps '+g.distanceTo(axe).toFixed(3)+' '+e.distanceTo(tip).toFixed(3)+' bend '+f.bend.toFixed(2)+f.lifting)}
  if(f.lifting){low=Math.min(low,h.y);assert(h.distanceTo(g)<.10,id+' hand on the axe '+h.distanceTo(g).toFixed(3)+' bend '+f.bend.toFixed(2)+' '+h.toArray().map(x=>x.toFixed(2))+' / '+g.toArray().map(x=>x.toFixed(2)))}
  hand=h;axe=g.clone();tip=e.clone();if(f.grip)assert(events.some(e=>e.type==='armed'));
 }
 assert(f.grip==='armL'||f.down,id+' picks it up');if(f.grip){assert(low<.25);took.push(i*dt)}
})));
console.log('picked up after',Math.min(...took).toFixed(1),'to',Math.max(...took).toFixed(1),'s,',took.length,'of 18');assert(took.length>=15);

// Left-handed blows come from all eight sides, and the same guards stop them. Weaker than with the right hand.
const problems=[],force={left:0,right:0};
await Promise.all(WAYS.flatMap((w,k)=>[k,(k+4)%8,null].map(async g=>{
 const way=g===null?null:mirrorWay(g),d=await lefty(k+1),s=d.foe.strike;s.way=k;s.press();if(way!==null){d.me.strike.guardWay=way;d.me.strike.guard(true)}let out=null;
 for(let i=0;i<280&&!out;i++){if(i===90)s.release();for(const e of d.step(dt,V()))if(e.type!=='down')out??=e}
 const covered=way!==null&&wayGap(mirrorWay(k),way)<=1;if(out?.type!==(covered?'block':'hit'))problems.push(w.id+' guard '+way+' -> '+out?.type);if(g===null&&out?.hit)force.left+=out.hit.force;
})));
await Promise.all(WAYS.map(async(w,k)=>{const d=await make(1,[]),s=d.foe.strike;d.spar=false;s.way=k;s.press();for(let i=0;i<280;i++){if(i===90)s.release();for(const e of d.step(dt,V()))if(e.type==='hit')force.right+=e.hit.force}}));
assert.deepEqual(problems,[]);console.log('force of eight blows, right hand',force.right,'left hand',force.left);assert(force.left<force.right*.85&&force.left>force.right*.35);
// It also guards with the left hand.
await Promise.all(WAYS.map(async(w,k)=>{const d=await lefty(k+1);d.foe.strike.guardWay=mirrorWay(k);d.foe.strike.guard(true);d.me.strike.way=k;d.me.strike.press();let out;for(let i=0;i<260&&!out;i++){if(i===90)d.me.strike.release();out=d.step(dt,V()).find(e=>e.type==='block'||e.type==='hit')}assert.equal(out?.type,'block','left-handed guard '+w.id)}));
// A mirror image: bones, blade and head clearance as on the right.
{const d=await lefty(3),f=d.foe,r=seeded(5);let near=9;for(let i=0;i<1600;i++){if(i%160===0){f.strike.way=Math.floor(r()*8);f.strike.press()}if(i%160===80)f.strike.release();d.step(dt,V());const h=bone(f.actor.a,7);assert(h.distanceTo(f.pose.grip)<1e-4);const a=f.pose.grip,b=f.pose.end,H=bone(f.actor.a,2);for(let k=2;k<=8;k++)near=Math.min(near,a.clone().lerp(b,k/8).distanceTo(H))}assert(near>.13,'clear of the own head '+near.toFixed(2))}

// Without arms: butts the head, and a guard on top stops that.
for(const guard of [null,2,6]){const d=await make(2,['upperR','upperL']),seen=[];assert(d.foe.rams);if(guard!==null){d.me.strike.guardWay=guard;d.me.strike.guard(true)}
 for(let i=0;i<120*9;i++)for(const e of d.step(dt,V()))if(e.type==='hit'||e.type==='block'){assert(e.type==='block'||e.by===d.foe&&e.hit.ram);const H=bone(d.foe.actor.a,2),P=d.me.actor.a;for(let k=0;k<=8;k++)assert(H.distanceTo(bone(P,0).lerp(bone(P,1),k/8))>.3,'the head stops at the body');seen.push(e.type)}
 assert(seen.length>1&&seen.every(t=>t===(guard===2?'block':'hit')),'butts against guard '+guard+': '+seen);assert.equal(d.me.strike.guardHeld,guard!==null);assert(guard===2?d.foe.lab.hp===100:d.foe.lab.hp<90)}

// Whole fights: an idle player can still lose, a decent one wins more easily than against a healthy orc.
async function bout(seed,lost,play){const d=await make(seed,lost);for(let i=0;i<120*80;i++){d.step(dt,play?.(d,i)??V());for(const f of [d.me,d.foe])assert(Number.isFinite(f.pose.grip.y+f.actor.a.x+f.actor.a.j[21]));if(d.me.down||d.foe.down){const r={win:d.foe.down,time:i*dt,hp:d.foe.lab.hp};for(let k=0;k<60;k++)d.step(dt,V());return r}}return {win:null,time:80,hp:d.foe.lab.hp}}
const sloppy=seed=>{const r=seeded(seed+50);let read=0,at=0,seen=-1,cool=0,hold=0;return (d,i)=>{const s=d.me.strike,o=d.foe.strike;if(o.phase==='wind'||o.cutting){if(seen!==o.way){seen=o.way;at=i+36;read=r()<.45?mirrorWay(o.way):Math.floor(r()*8)}if(i>=at){s.release();if(!s.cutting)s.guard(true);s.guardWay=read}}else{seen=-1;s.guard(false);if(s.phase==='ready'&&!s.held&&i>cool){s.way=Math.floor(r()*8);s.press();hold=i+50}if(s.held&&i>hold){s.release();cool=i+50}}const g=d.foe.at.sub(d.me.at);return g.length()>1.15?g.normalize():V()}};
for(const [name,lost] of [['healthy',[]],['one arm',['upperR']],['no arms',['upperR','upperL']]]){
 const seeds=[1,2,3,4,5,6,7,8],still=await Promise.all(seeds.map(s=>bout(s,lost))),play=await Promise.all(seeds.map(s=>bout(s,lost,sloppy(s)))),sum=(L,k)=>(L.reduce((a,l)=>a+l[k],0)/L.length).toFixed(0);
 console.log(name.padEnd(8),'| idle player: wins',still.filter(l=>l.win).length+'/8 health left',sum(still,'hp'),'time',sum(still,'time')+'s','| sloppy player: wins',play.filter(l=>l.win).length+'/8 health left',sum(play,'hp'),'time',sum(play,'time')+'s');
 assert([...still,...play].every(l=>l.win!==null));if(name==='one arm')assert(still.filter(l=>!l.win).length>=5,'still dangerous');
}
console.log('PASS onehand: picks up the axe, fights with the left hand, butts its head, weaker but dangerous');
