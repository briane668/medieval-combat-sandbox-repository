// The point: in, held there, hauled about, kicked off. And bodies that part in two.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {WAYS,THRUST} from '../src/strike.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,row=[],VB=process.env.VERBOSE;
async function make(z=1.12,kind='sword',hp=100){const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z,yaw:Math.PI});const d=new Duel(new Fighter(A,await initPhysics(),{...KNIGHT,kind}),new Fighter(B,await initPhysics(),ORC));d.spar=false;d.me.lab.hp=hp;for(let i=0;i<60;i++)d.step(dt,V());return d}
function stab(d,hold=70){const s=d.me.strike,log=[];s.press(true);assert.equal(s.way,THRUST);for(let i=0;i<hold;i++)log.push(...d.step(dt,V()));s.release();for(let i=0;i<80&&!s.stuck&&!d.foe.down;i++)log.push(...d.step(dt,V()));return log}
// A pull to one side is still a cut, back in the middle it is a thrust again. Other weapons keep their last side.
{const d=await make(),s=d.me.strike;s.press(true);s.drag(50,50);assert.equal(s.way,1);s.drag(-50,-50);assert.equal(s.way,THRUST);s.drag(-50,0);assert.equal(s.way,4);s.cancel();const x=(await make(1.12,'axe')).me.strike;x.way=3;x.press(true);assert.equal(x.way,3)}
for(const z of [.95,1.12,1.35]){
 const d=await make(z),log=stab(d),{me,foe}=d,s=me.strike;assert(log.some(e=>e.type==='stab'),'goes in from '+z+' m: '+log.map(e=>e.type+' '+(e.hit?.id??'')));assert(log.filter(e=>e.type==='hit').length===1&&me.lab.hp<95&&me.lab.hp>40,'health '+me.lab.hp);
 // Haul it about: it comes along, the wound stays on the blade, nothing jumps.
 s.press(true);assert(s.stuck);let miss=0,jump=0,last=null,events=[],far=0,from=foe.at;
 for(let i=0;i<260;i++){if(i>20)s.drag(Math.cos(i/16)*9,Math.sin(i/16)*-4);me.lab.hp=Math.max(me.lab.hp,60);events.push(...d.step(dt,V()));const E=bone(foe.actor.a,0).lerp(bone(foe.actor.a,1),me.skew.f),g=me.pose.grip,w=me.pose.end.clone().sub(g).normalize(),t=E.clone().sub(g),off=t.clone().addScaledVector(w,-t.dot(w)).length();if(i>30)miss=Math.max(miss,off);
  const j=[...Array(15).keys()].map(k=>bone(foe.actor.a,k)).concat([...Array(15).keys()].map(k=>bone(me.actor.a,k)),me.pose.end);if(last)jump=Math.max(jump,...j.map((p,k)=>p.distanceTo(last[k])));last=j;far=Math.max(far,foe.at.distanceTo(from));assert(foe.strike.phase==='stun')}
 const n=events.filter(e=>e.type==='wrench').length;row.push([z,'wrenches',n,'blade off the wound',miss.toFixed(3),'most in a step',jump.toFixed(3),'hauled',far.toFixed(2),'gap',me.at.distanceTo(foe.at).toFixed(2)].join(' '));
 assert(n>=3&&far>.12,'hauled '+n+' '+far);assert(miss<.13,'blade stays in the wound '+miss);assert(jump<.17,'nothing jumps '+jump);
 const at=me.at.distanceTo(foe.at);if(z===1.12){s.guard(true);s.guard(false)}else s.release();const out=[];for(let i=0;i<110;i++)out.push(...d.step(dt,V()));const rip=out.find(e=>e.type==='rip');assert(rip&&!me.skew&&!s.stuck&&rip.boot===(z===1.12));if(rip.boot)assert(me.at.distanceTo(foe.at)>at+.25,'kicked off '+at+' '+me.at.distanceTo(foe.at));assert.equal(s.phase,'ready');
}
{const d=await make(),log=stab(d);assert(log.some(e=>e.type==='stab'));let out;for(let i=0;i<200&&!out;i++)out=d.step(dt,V()).find(e=>e.type==='rip');assert(out,'left alone it comes out by itself')}
// A deadly blow to the trunk parts it, along the blow. Thrusts and maces do not; the player stays whole.
for(const kind of ['sword','axe','mace'])for(const [way,w] of WAYS.entries()){
 const d=await make(1.12,kind,100),foe=d.foe,s=d.me.strike;let ev=[];for(let n=0;n<14&&!foe.down;n++){s.way=way;s.press();for(let i=0;i<215&&!foe.down;i++){if(i===110)s.release();const g=foe.at.sub(d.me.at);d.me.lab.limbShare=.05;if(d.me.lab.hp>1)d.me.lab.hp=Math.min(d.me.lab.hp,6);for(const k in foe.wounds.left)foe.wounds.left[k]=99;ev.push(...d.step(dt,g.length()>1.15&&s.phase!=='cut'?g.normalize():V()))}}
 assert(foe.down);const last=ev.findLast(e=>e.type==='hit').hit.id,half=ev.find(e=>e.type==='halved'),mode=half?.half.mode??'whole';row.push(kind+' '+w.id+' '+last+' '+mode);
 if(kind==='mace')assert(!half);else if(last==='torso')assert.equal(mode,way%4===2?'length':'waist',kind+w.id);if(!half)continue;
 assert.equal(ev.filter(e=>e.type==='down').length,1);const dolls=[foe.doll,...d.pieces.map(p=>p.doll)];assert(half.piece.taken.some(o=>o.i===0)&&half.piece.taken.length>5);
 let most=0;for(let i=0;i<1000;i++){const was=dolls.map(o=>o.p.slice());d.step(dt,V());dolls.forEach((o,n)=>{for(const k of o.live)for(let c=0;c<3;c++){assert(Number.isFinite(o.p[k*3+c]));most=Math.max(most,Math.abs(o.p[k*3+c]-was[n][k*3+c]))}})}
 assert(dolls.every(o=>o.asleep),'both halves come to rest');assert(most<.16,'flies '+most);for(const o of dolls)for(const k of o.live)assert(o.p[k*3+1]>.02&&o.p[k*3+1]<.55,kind+w.id+' lies down '+k+' '+o.p[k*3+1]);
 foe.actor.drawLimp();for(const o of foe.actor.meshes)if(o.m.visible)assert(o.m.position.length()<9&&o.m.position.y<.9);foe.reset();assert(!foe.half&&!foe.actor.half&&!foe.actor.lost.size);d.retarget();assert(!d.pieces.length);
}
if(VB)console.log(row.join('\n'));assert(row.filter(r=>/length/.test(r)).length>=2&&row.filter(r=>/waist/.test(r)).length>=5,row.join('\n'));
console.log('PASS thrust: in, hauled, kicked off or ripped out; deadly cuts part the body');
