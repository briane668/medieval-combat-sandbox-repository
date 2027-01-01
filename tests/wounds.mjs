// Limbs: where each direction lands, wounding before losing, what a loss does, and how bodies and pieces fall.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics,WEAPONS} from '../src/physics.js';
import {WAYS} from '../src/strike.js';
import {Fighter,Duel,Brain,KNIGHT,ORC} from '../src/duel.js';
import {Wounds,LIMBS,CUTS,limbOf} from '../src/wounds.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,way=id=>WAYS.findIndex(w=>w.id===id);
const seeded=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function make(kind='sword',seed=1,spar=false,z=1.12){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const d=new Duel(new Fighter(A,await initPhysics(),{...KNIGHT,kind}),new Fighter(B,await initPhysics(),ORC),new Brain(seeded(seed)));d.spar=spar;return d;
}
/** Full cuts on `ways` in turn until one of `until` happens. */
function beat(d,ways,until,limit=12,hold=110){const log=[];for(let n=0;n<limit;n++){const s=d.me.strike;s.way=ways[n%ways.length];s.press();for(let i=0;i<hold+110;i++){if(i===hold)s.release();const g=d.foe.at.sub(d.me.at);for(const e of d.step(dt,g.length()>1.15&&s.phase!=='cut'?g.normalize():V())){log.push(e);if(until.includes(e.type)){log.blows=n+1;return log}}}}return log}

// Rules.
{const w=new Wounds(true);assert.equal(w.take('foreR',40).state,'hurt','never lost at the first blow');assert(w.armed&&w.slow>1&&w.strength<1);
 const c=w.take('handR',40);assert.equal(c.state,'cut');assert.equal(c.cut,CUTS.foreR);assert(!w.armed&&w.bleed>0);assert.equal(w.take('upperR',40),null);
 const m=new Wounds(true);m.take('shinL',40,'mace');assert.equal(m.take('shinL',40,'mace').state,'broken');assert(m.kneeling&&!m.bleed);assert.equal(m.take('shinL',9,'sword').state,'cut','an edge takes off a broken limb');
 const p=new Wounds(false);for(let i=0;i<9;i++)for(const k of ['foreR','thighL','head'])assert(p.take(k,40)?.state!=='cut');assert(p.armed&&!p.kneeling&&!p.beheaded&&p.pace<1,'the player is only weakened');
 assert.equal(w.take('torso',50),null);p.reset();assert(p.pace===1&&p.slow===1)}

// Every direction has its own target, with every weapon and from every distance.
const aimed={right:['armL'],upRight:['armL','head','torso'],up:['head','torso'],upLeft:['head','armR','torso'],left:['armR','torso'],downLeft:['legR','torso'],down:['legL','legR','torso'],downRight:['legL']};
const table={},bad=[];
await Promise.all(Object.keys(WEAPONS).flatMap(kind=>WAYS.flatMap((w,k)=>[1.0,1.12,1.3].map(async z=>{const d=await make(kind,1,false,z),e=beat(d,[k],['hit'],1).find(e=>e.type==='hit'),l=e&&(limbOf(e.hit.id)??'torso');(table[kind+' '+w.id]??=[]).push(l+' '+e?.hit.force);if(!aimed[w.id].includes(l)||e.hit.force<7)bad.push(kind+' '+w.id+' '+z+' '+l+' '+e?.hit.force)}))));
if(process.env.VERBOSE)console.log(table);assert.deepEqual(bad,[]);

// Keep hitting one limb and it goes; then the fight is different.
async function lose(kind,ways,limb){const d=await make(kind),log=beat(d,ways.map(way),['cut','broken']),last=log.at(-1);assert.equal(last.limb,limb,kind+' '+ways);assert.equal(last.type,kind==='mace'?'broken':'cut');assert(log.some(e=>e.type==='hurt'&&e.limb===limb),'first hurt, then lost');console.log(kind,ways.join('/'),'->',limb,last.type,'after',log.blows,'full cuts, health',d.me.lab.hp);return {d,last}}
for(const kind of Object.keys(WEAPONS)){
 const {d,last}=await lose(kind,['left'],'armR'),f=d.foe;assert(!f.wounds.armed);d.spar=true;let most=0;
 for(let i=0;i<600;i++){for(const e of d.step(dt,V()))assert(e.by!==f,'no weapon, no blows');assert(f.strike.phase!=='wind'&&f.strike.phase!=='cut'&&!f.strike.guarding);most=Math.max(most,f.at.distanceTo(d.me.at))}
 assert(f.pose.end.y<.12&&Math.abs(V(0,0,1).applyQuaternion(f.pose.q).y)<.1,'the weapon falls flat');assert(most>1.5,'it backs away');if(kind!=='mace'){assert(d.me.lab.hp<100-15);assert(d.pieces.length===1&&last.piece.cut.limb==='armR')}
 const leg=await lose(kind,['downRight'],'legL');for(let i=0;i<120;i++)leg.d.step(dt,V());
 const b=leg.d.foe;if(!b.down){assert(b.kneel>.95);const from=b.at;leg.d.spar=true;leg.d.me.actor.a.z=1.05;let cuts=0,was='';for(let i=0;i<700&&!b.down&&!leg.d.me.down;i++){leg.d.step(dt,V());if(b.strike.phase==='cut'&&was!=='cut')cuts++;was=b.strike.phase}assert(cuts>0,'still fights on its knees');assert(b.at.distanceTo(from)<.35,'but cannot walk')}
}
await lose('sword',['right'],'armL');
// On its knees it can still be reached from all eight sides.
const miss=[];await Promise.all(Object.keys(WEAPONS).flatMap(kind=>WAYS.flatMap((w,k)=>['legL','legR'].map(async limb=>{const d=await make(kind);d.foe.wounds.state[limb]='broken';for(let i=0;i<90;i++)d.step(dt,V());if(!beat(d,[k],['hit'],1).some(e=>e.type==='hit'))miss.push(kind+' '+w.id+' '+limb)}))));
assert.deepEqual(miss,[]);
// Both legs or the head end it. A wound that is left alone bleeds out.
{const d=await make(),log=beat(d,[way('up')],['down']);assert(log.some(e=>e.type==='cut'&&e.limb==='head'));assert(d.foe.down)}
{const d=await make();d.foe.wounds.take('foreR',40);d.foe.wounds.take('foreR',40);d.foe.actor.lose(CUTS.foreR);let end;for(let i=0;i<120*60&&!end;i++)end=d.step(dt,V()).find(e=>e.type==='down');assert(end.bled&&end.who===d.foe)}

// Bodies and pieces: bones keep their length, nothing sinks, everything comes to rest. R makes whole again.
await Promise.all(Object.keys(WEAPONS).flatMap(kind=>[['upRight'],['downRight','downLeft'],['left','right'],['up']].map(async ways=>{
 const d=await make(kind);beat(d,ways.map(way),['down'],30);assert(d.foe.down,kind+' '+ways);
 const dolls=[d.foe.doll,...d.pieces.map(p=>p.doll)];let high=0;
 for(let i=0;i<1100;i++){d.step(dt,V());for(const o of dolls){for(const k of o.live){for(let a=0;a<3;a++)assert(Number.isFinite(o.p[k*3+a]));assert(o.p[k*3+1]>.02);high=Math.max(high,o.p[k*3+1])}if(i%60===0)for(const b of o.bones)assert(Math.abs(o.gap(b[0],b[1])-b[2])<.035+.06*(i<60),kind+' '+ways+' bone '+b.slice(0,2)+' '+(o.gap(b[0],b[1])-b[2]).toFixed(3)+' step '+i)}}
 assert(high<3);for(const o of dolls)assert(o.asleep,'comes to rest');for(const o of d.pieces)for(const k of o.doll.live)assert(o.doll.p[k*3+1]<.25,'a limb lies down '+o.cut.label);assert(bone(d.foe.actor.a,1).y<.75,'lies down '+bone(d.foe.actor.a,1).y);
 const m=d.foe.actor;if(d.foe.wounds.cuts.length)assert(m.lost.size);d.foe.reset();d.me.reset();d.retarget();assert(!m.lost.size&&!d.pieces.length&&d.foe.wounds.armed&&m.meshes.every(o=>o.m.visible===(o.layer!=='flesh')&&!o.holes?.list.length)&&[...d.me.lab.parts.values()].every(p=>!p.gone));
 assert(beat(d,[way('left')],['hit'],1).some(e=>e.type==='hit'));
})));
console.log('PASS wounds: '+Object.keys(LIMBS).length+' limbs, 8 directions x 3 weapons aim where they say, losses, kneeling, bleeding, falling');
