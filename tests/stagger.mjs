// Kicked it stumbles and cannot fight; nearly dead it has no fight left and can be ended.
import * as T from 'three';import assert from 'node:assert/strict';
import {bone,buildParts,makeActor} from '../src/models.js';import {initPhysics} from '../src/physics.js';
import {Brain,Duel,Fighter,KNIGHT,ORC} from '../src/duel.js';import {monsters} from '../src/monsters.js';import {FAINT} from '../src/stagger.js';
const dt=1/120,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),parts=buildParts();let seed=3;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
async function make(id='orc',gap=1.05){
 const A=makeActor(new T.Scene,parts,false),B=makeActor(new T.Scene,parts,true),s=monsters.find(m=>m.id===id);Object.assign(A.a,{x:0,z:gap,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});B.dress(s);
 const me=new Fighter(A,await initPhysics(),{...KNIGHT,kind:'sword'}),foe=new Fighter(B,await initPhysics(),{...ORC,kind:s.kind,force:s.force,tempo:s.tempo});foe.species=s;me.lab.hp=s.health;const d=new Duel(me,foe,new Brain(random));d.ground=()=>{};return d;
}
const run=(d,n,w=()=>V(),f=()=>{})=>{const out=[];for(let i=0;i<n;i++){out.push(...d.step(dt,w()));f(i);assert([d.foe.actor.a.x,d.foe.actor.a.z,d.foe.pose.grip.y,...d.foe.actor.a.j].every(Number.isFinite))}return out};
const back=f=>{const u=bone(f.actor.a,1).sub(bone(f.actor.a,0)),a=f.actor.a;return Math.atan2(u.x*Math.sin(a.yaw)+u.z*Math.cos(a.yaw),u.y)*180/Math.PI};
// Backwards over its own feet: bent over first, then doubled up, several steps, and no blow until it stands again.
const went={};
for(const id of ['orc','troll']){
 const d=await make(id),{me,foe}=d;d.spar=false;run(d,5);assert(me.tech.command('e',me,foe,V()));let on=0,least=99,most=-99,steps=0,was=null,side=[9,-9];
 run(d,260,()=>V(),()=>{if(!foe.reel.on)return;on++;assert(!foe.strike.cutting&&foe.strike.phase==='stun'&&!foe.strike.guarding);const b=back(foe);least=Math.min(least,b);most=Math.max(most,b);side=[Math.min(side[0],foe.actor.a.x),Math.max(side[1],foe.actor.a.x)];const s=foe.feet.swing;if(s&&s!==was)steps++;was=s});
 went[id]={far:-foe.at.z,time:on*dt,least,most,steps};went[id].swerve=side[1]-side[0];
}
console.log(Object.entries(went).map(([k,o])=>k+' '+Object.entries(o).map(([n,v])=>n+' '+v.toFixed(2)).join(', ')).join(' | '));
assert(went.orc.swerve>.03,'not in a straight line');assert(went.orc.far>.9&&went.orc.time>1&&went.orc.steps>=3&&went.orc.least<-12&&went.orc.most-went.orc.least>30);assert(went.troll.far<went.orc.far*.65&&went.troll.time<went.orc.time,'a giant hardly minds');
console.log('PASS kicked: it reels');
// Nearly dead: whoever it is, it never strikes, parries or kicks again, and it is slow.
await Promise.all(monsters.map(async m=>{
 const d=await make(m.id,1.5),{me,foe}=d,ev=[];run(d,20);me.lab.hp=Math.floor(m.health*FAINT.at);foe.strike.press();const z=foe.at.clone();let sag=0;
 ev.push(...run(d,120*9,()=>foe.at.sub(me.at).length()>1.1?foe.at.sub(me.at).normalize().multiplyScalar(.5):V(),()=>{assert(foe.failing&&!foe.strike.cutting&&foe.strike.phase!=='wind'&&!foe.strike.guarding&&!foe.boot&&!foe.hook,m.id);sag+=foe.sag}));
 assert.equal(ev.filter(e=>e.type==='failing').length,1);assert(!ev.some(e=>e.type==='hit'||e.type==='block'||e.type==='kick'));assert.equal(foe.lab.hp,100,m.id+' does no harm');
 const far=foe.at.distanceTo(z);assert(far>.1&&far/9<.35,m.id+' drags itself away '+far);assert(sag>120&&sag<120*7);
}));
// Ended with one command, and that gives something back. A kick always sends it over.
{const d=await make(),{me,foe}=d;run(d,5);assert(!me.tech.canFinish(me,foe));me.lab.hp=18;foe.lab.hp=50;run(d,60);assert(me.tech.canFinish(me,foe)&&me.tech.command('f',me,foe,V()));const e=run(d,200);assert(foe.down&&e.some(x=>x.hit?.execution&&x.hit.mend===10));assert.equal(foe.lab.hp,60)}
{const d=await make('troll'),{me,foe}=d;run(d,5);me.lab.hp=20;run(d,30,()=>V(0,0,-1));assert(me.tech.command('e',me,foe,V()));assert(run(d,60).some(e=>e.type==='toppled'))}
console.log('PASS nearly dead: no fight left in any of',monsters.length);
