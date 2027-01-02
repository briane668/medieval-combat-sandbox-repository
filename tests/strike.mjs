// Eight planned cuts: every direction is distinct, readable, reaches the target and flows back to guard.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,applyArm,bone,V} from '../src/models.js';
import {initPhysics,WEAPONS} from '../src/physics.js';
import {ARMS} from '../src/hero.js';
import {SCALE} from '../src/castle/pose.js';
import {Swing} from '../src/control.js';
import {Strike,WAYS} from '../src/strike.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,enemy=makeActor(scene,parts,true);enemy.pose();
const gap=(p,q,a,b)=>{let m=9;const d=b.clone().sub(a);for(let i=0;i<=24;i++){const x=p.clone().lerp(q,i/24),t=Math.max(0,Math.min(1,x.clone().sub(a).dot(d)/(d.lengthSq()||1)));m=Math.min(m,x.distanceTo(a.clone().addScaledVector(d,t)))}return m};
const pull=k=>[Math.cos(k*Math.PI/4)*50,Math.sin(k*Math.PI/4)*50];
async function run(kind,k,hold,target){
 const lab=await initPhysics();if(target)lab.makeTarget(enemy.a.j,SCALE*enemy.a.size);
 const p=makeActor(scene,parts,false);Object.assign(p.a,{yaw:Math.PI,z:1.12,stableCombat:true});
 const s=new Swing,c=new Strike;s.reset(kind);c.reset(kind);const log=[];
 for(let i=0;i<Math.round((hold+2.2)/dt);i++){
  if(i===12){c.press();c.drag(...pull(k))}if(i===12+Math.round(hold/dt))c.release();
  const plan=c.step(s.aim,dt),sharp=c.sharp;s.body(p,plan.target,plan.active,dt,plan);p.pose();const o=s.arm(p,dt);if(!i)lab.makeWeapon(kind,o.grip,o.q,true);applyArm(p,o.arm);
  lab.power=c.power;const hit=lab.stepControlled(o.grip,o.q,sharp,dt);if(hit){c.impact();s.impact()}
  const base=o.grip.clone().add(V(0,.1,0).applyQuaternion(o.q));
  log.push({t:c.t,phase:c.phase,hand:o.grip,tip:o.end,q:o.q,hit,speed:lab.tipSpeed,head:Math.min(gap(base,o.end,bone(p.a,2),bone(p.a,2)),gap(o.arm.elbow,o.grip,bone(p.a,2),bone(p.a,2))),trunk:gap(base,o.end,bone(p.a,0),bone(p.a,1)),floor:o.end.y});
 }
 return log;
}
const problems=[],want=(ok,m)=>{if(!ok)problems.push(m)};
await Promise.all(ARMS.flatMap(kind=>WAYS.map(async(w,k)=>{
 const id=kind+' '+w.id,[quick,full,struck,heavy]=await Promise.all([run(kind,k,.05,false),run(kind,k,1.4,false),run(kind,k,.05,true),run(kind,k,1.4,true)]);
 const cut=quick.filter(x=>x.phase==='cut'),top=l=>l.filter(x=>x.phase==='cut').reduce((a,b)=>b.speed>a.speed?b:a),peak=top(quick),i=quick.indexOf(peak),move=quick[i].tip.clone().sub(quick[i-1].tip).normalize();
 const hits=struck.filter(x=>x.hit),edge=V(0,0,1).applyQuaternion(peak.q).dot(move);
 let acc=0,spin=0;for(let j=2;j<full.length;j++){acc=Math.max(acc,full[j].hand.clone().add(full[j-2].hand).addScaledVector(full[j-1].hand,-2).length()/dt/dt);spin=Math.max(spin,full[j].q.angleTo(full[j-1].q)/dt)}
 const min=n=>Math.min(...quick.concat(full).map(x=>x[n]));
 if(process.env.VERBOSE)console.log(id.padEnd(16),'speed',peak.speed.toFixed(0),'->',top(full).speed.toFixed(0),'move',move.toArray().map(x=>x.toFixed(2)).join(),'edge',edge.toFixed(2),'acc',acc.toFixed(0),'spin',spin.toFixed(0),'head',min('head').toFixed(2),'trunk',min('trunk').toFixed(2),'floor',min('floor').toFixed(2),'peakAt',(cut.indexOf(peak)/cut.length).toFixed(2),hits.map(x=>x.hit.id+' -'+x.hit.damage+' @'+x.hit.speed.toFixed(0)+' t'+x.t.toFixed(2)).join()||'MISS','charged',heavy.find(x=>x.hit)?.hit.damage);
 want(hits[0]?.hit.damage>=8,id+' lands with force '+hits[0]?.hit.damage);want(hits.length===1,id+' wounds exactly once: '+hits.length);const strong=heavy.find(x=>x.hit)?.hit.damage;want(strong>hits[0]?.hit.damage*1.15,id+' charge matters '+strong);want(Math.max(top(full).speed,peak.speed)<45,id+' stays humanly fast');
 const x=Math.cos(k*Math.PI/4),y=Math.sin(k*Math.PI/4); // player faces -z: world +x is the fighter's right
 // Judge the path of the whole cut, not one instant of it.
 const through=cut.at(-1).tip.clone().sub(cut[0].tip);
 if(Math.abs(x)>.1)want(through.x*-Math.sign(x)>.5,id+' travels to the opposite side '+through.x.toFixed(2));
 if(Math.abs(y)>.1)want(through.y*-Math.sign(y)>.3,id+' travels to the opposite height '+through.y.toFixed(2));
 want(edge>.75,id+' leads with the edge '+edge.toFixed(2));want(acc<420,id+' jolts '+acc.toFixed(0));want(spin<62,id+' snaps '+spin.toFixed(0));
 want(min('head')>.15,id+' own head '+min('head').toFixed(2));want(min('trunk')>.15,id+' own body '+min('trunk').toFixed(2));want(min('floor')>.02,id+' floor '+min('floor').toFixed(2));
 want(quick.at(-1).tip.distanceTo(quick[8].tip)<.08,id+' returns to guard');
})));
assert.deepEqual(problems.sort(),[]);
{const s=new Strike;for(let k=0;k<8;k++){s.press();s.drag(...pull(k));assert.equal(s.way,k)}
 s.reset();s.press();s.cancel();assert.equal(s.phase,'ready');for(let i=0;i<200;i++)s.step({sweep:0,raise:0},dt);assert.equal(s.phase,'ready','a cancelled wind-up never cuts')}
console.log('PASS strike: 8 directions x 3 weapons hit once, edge first, charge, clearance, cancel, return to guard');
