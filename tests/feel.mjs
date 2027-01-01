// Impact: frozen moments, camera, trails, chips and shoving follow the force of a blow, end again, and never touch the fight.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {WAYS} from '../src/strike.js';
import {Fighter,Duel,Brain,KNIGHT,ORC,knock} from '../src/duel.js';
import {Feel,FEEL} from '../src/feel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120;
async function make(kind='sword',spar=false){const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const d=new Duel(new Fighter(A,await initPhysics(),{...KNIGHT,kind}),new Fighter(B,await initPhysics(),ORC),new Brain(()=>.4));d.spar=spar;return d}
const look=new T.PerspectiveCamera;look.position.set(0,8,5);look.lookAt(0,.72,.45);const base={position:look.position.clone(),look:V(0,.72,.45)};
/** One blow, watched as the page does it. */
async function blow(way,hold,kind='sword',calm=false,prepare=()=>{}){
 const d=await make(kind),f=new Feel(scene,{calm}),out={trail:0,still:0,camera:0,zoom:1,events:[]},meshes=[d.me,d.foe].map(()=>new T.Object3D);prepare(d);const from=d.foe.at;
 d.me.strike.way=WAYS.findIndex(w=>w.id===way);d.me.strike.press();let acc=0,i=0;
 for(let t=0;t<9;t+=1/60){
  acc+=f.speed/60;if(f.stop>0)out.still+=1/60;f.tick(1/60);
  while(acc>=dt){acc-=dt;const ran=f.stop;if(i++===hold)d.me.strike.release();for(const e of d.step(dt,V())){f.on(e,d.me);out.events.push(e.type);if(e.type==='hit'&&e.by===d.me)out.force??=e.hit.force}f.step(dt,[d.me,d.foe]);if(f.stop>ran)acc=Math.min(acc,dt*.99)}
  [d.me,d.foe].forEach((p,k)=>{meshes[k].position.copy(p.pose.grip);meshes[k].quaternion.copy(p.pose.q)});f.draw([d.me,d.foe],meshes);f.camera(look,base,f.finish?bone(d.foe.actor.a,1):null);
  const m=f.trails[0];if(d.me.strike.phase!=='cut'&&d.me.strike.phase!=='follow'&&f.time-(m.marks.at(-1)?.t??-9)>(m.marks.at(-1)?.blood?FEEL.blood:FEEL.trail)+.01)assert(!m.mesh.visible,'no trail without a cut');
  if(m.mesh.visible){out.trail=Math.max(out.trail,m.marks.length);if(out.events.includes('hit'))out.met??=f.time;for(const k of m.marks){out[k.blood?'red':'white']=true;assert(!k.blood||k.t>=out.met-.02,'what the blade swept before it met flesh stays pale')}for(const a of ['position','color'])for(const x of m.mesh.geometry.attributes[a].array)assert(Number.isFinite(x))}
  if(!f.zoom)out.camera=Math.max(out.camera,look.position.distanceTo(base.position));out.zoom=Math.max(out.zoom,look.zoom);for(const c of f.chipList)assert(c.p.y>0);out.chips=Math.max(out.chips??0,f.chipList.length);out.sparks=Math.max(out.sparks??0,f.sparkList.length);
 }
 assert(f.speed===1&&f.shake===0&&f.light.intensity===0&&!f.chipList.length&&!f.sparkList.length,'everything ends');assert(look.position.distanceTo(base.position)<.01&&look.zoom===1,'camera goes home');assert(d.foe.actor.group.position.length()===0);
 out.shove=d.foe.at.distanceTo(from);out.played=f.sound.played;f.reset();return out;
}
const light=await blow('upRight',25),heavy=await blow('upRight',110),mace=await blow('upRight',115,'mace'),calm=await blow('upRight',110,'sword',true);
const line=(n,o)=>console.log(n.padEnd(7),'force',o.force,'frozen',(o.still*1000).toFixed(0)+'ms','camera',(o.camera*100).toFixed(1)+'cm','shoved',(o.shove*100).toFixed(0)+'cm','trail',o.trail,Object.keys(o.played).join(' '));
line('light',light);line('heavy',heavy);line('mace',mace);line('calm',calm);
assert(heavy.force>light.force&&heavy.still>light.still&&heavy.camera>light.camera&&heavy.shove>light.shove*1.2,'grows with force');
for(const o of [light,heavy,mace]){assert(o.still>=.03&&o.still<.2);assert(o.camera>.004&&o.camera<.25);assert(o.shove<.5);assert(o.trail>4);assert(o.played.whoosh===1)}assert(heavy.played.flesh===1&&mace.played.blunt===1);
assert(calm.camera===0&&calm.still>0,'less motion on request');assert(knock('mace',99)<=4&&knock('axe',20)>knock('sword',20));
// Guards throw sparks; the last blow slows down and moves closer; a severed limb crunches.
const guard=await blow('up',60,'sword',false,d=>{d.foe.strike.guardWay=2;d.foe.strike.guard(true)});assert(guard.events.includes('block')&&guard.sparks>=20&&guard.played.block===1&&!guard.played.flesh&&guard.chips>0);
assert(heavy.red&&heavy.white&&!mace.red&&!guard.red&&guard.white,'the trail turns red in flesh, never on a guard or behind a mace');
const last=await blow('up',110,'axe',false,d=>{d.me.lab.hp=5});assert(last.events.includes('down')&&last.zoom>1.25&&last.played.finish===1&&last.played.fall===1&&last.played.drop===1);
const limb=await blow('downRight',110,'axe',false,d=>d.foe.wounds.take('shinL',30,'axe'));assert(limb.events.includes('cut')&&limb.played.cut===1&&limb.chips>0);
// Watching changes nothing: the same fight with and without.
{const run=async watch=>{const d=await make('sword',true),f=new Feel(scene);for(let i=0;i<1500;i++){if(i%200===0){d.me.strike.way=i/200%8;d.me.strike.press()}if(i%200===90)d.me.strike.release();for(const e of d.step(dt,V()))if(watch)f.on(e,d.me);if(watch){f.step(dt,[d.me,d.foe]);f.tick(dt)}}return [d.me.lab.hp,d.foe.lab.hp,...d.foe.at.toArray()]};assert.deepEqual(await run(true),await run(false))}
console.log('PASS feel: freeze, camera, trail, chips, shove scale with force and end; guard, limb and last blow; fight unchanged');

for(const calm of [false,true]){
 const f=new Feel(scene,{calm}),actor={group:new T.Group},me={kind:'sword'};
 const hit={force:28,point:V(),swing:V(-1,0,0)};
 const event={type:'hit',by:me,who:{actor,pain:{agony:0}},hit,way:V(0,0,1)};
 f.on(event,me);
 const duration=f.stop;
 assert(duration>0&&duration<=FEEL.stop.orc);
 f.tick(duration/2);
 const offset=actor.group.position;
 assert(calm?offset.length()===0:offset.x<-.03&&offset.z===0,'follow the blade during contact');
 f.tick(duration/2);
 assert.equal(offset.length(),0,'no render offset after release');
 f.on(event,me);
 assert.equal(f.sound.played.pain,1,'no repeated voice on a rapid second hit');
 f.reset();f.on(event,me);
 assert.equal(f.sound.played.pain,2,'fresh fight clears voice cooldown');
}

// A strike on the player's suit must not also play the exposed flesh hit.
{
 const f=new Feel(scene),me={actor:{group:new T.Group}};
 f.on({type:'hit',by:{kind:'axe'},who:me,hit:{force:30,point:V()},way:V(0,0,1)},me);
 assert.equal(f.sound.played.plate,1);
 assert(!f.sound.played.flesh&&!f.sound.played.blunt);
}

// Resolve the contact burst while the fighters are still in hit stop.
for(const perfect of [false,true]){
 const f=new Feel(scene),point=V(.1,1,.3);
 f.on({type:'block',point,perfect,by:{}},{});
 assert.equal(f.flare.ring.visible,perfect);
 assert(f.flare.core.visible&&f.flare.core.position.equals(point));
 assert(f.sparkList.length>=(perfect?100:60));
 f.tick(.032);
 assert(f.stop>0&&f.sparkList.some(o=>o.p.distanceTo(point)>.04));
 f.tick(.3);assert(!f.flare.core.visible&&!f.flare.ring.visible);
 f.clash(point,true);f.reset();assert(!f.flare.core.visible&&!f.sparkList.length);
}

// One burst per unguarded crossing, never on a near miss.
{
 const d=await make(),f=new Feel(scene,{calm:true}),pair=[d.me,d.foe];
 d.step(dt,V());
 for(const fighter of pair)fighter.sharp=true;
 d.me.pose.grip.set(-.5,1,0);d.me.pose.end.set(.5,1,0);
 d.foe.pose.grip.set(0,1.2,-.5);d.foe.pose.end.set(0,1.2,.5);
 f.step(dt,pair);assert(!f.flare.core.visible);
 d.foe.pose.grip.y=d.foe.pose.end.y=1;
 f.step(dt,pair);assert(f.flare.core.visible&&f.flare.core.position.distanceTo(V(0,1,0))<.001);
 f.tick(.4);f.step(dt,pair);assert(!f.flare.core.visible);
 f.clash(V(),true);assert(!f.flare.ring.visible&&f.flare.core.material.opacity<.5);
}
