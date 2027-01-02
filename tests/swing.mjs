// The held weapon as motion: anatomy, continuity, weight, order of effort and hits.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,applyArm,bone,V} from '../src/models.js';
import {initPhysics,WEAPONS} from '../src/physics.js';
import {ARMS} from '../src/hero.js';
import {SCALE} from '../src/castle/pose.js';
import {Swing,READY,LIMITS,HANDLING,dragAim,weaponPose} from '../src/control.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,L=LIMITS;
const enemy=makeActor(scene,parts,true);enemy.pose();
const segGap=(p,q,a,b)=>{let m=9;for(let i=0;i<=24;i++){const x=p.clone().lerp(q,i/24),d=b.clone().sub(a),t=Math.max(0,Math.min(1,x.clone().sub(a).dot(d)/(d.lengthSq()||1)));m=Math.min(m,x.distanceTo(a.clone().addScaledVector(d,t)))}return m};
async function play(kind,keys,{active=true,yaw=Math.PI,hits=true}={}){
 const lab=await initPhysics();if(hits)lab.makeTarget(enemy.a.j,SCALE*enemy.a.size);
 const p=makeActor(scene,parts,false);Object.assign(p.a,{yaw,z:1.12,stableCombat:true});
 const s=new Swing;s.reset(kind);const log=[];let made=false;
 for(const [target,time,on=active] of keys)for(let i=0;i<Math.round(time/dt);i++){
  s.body(p,target,on,dt);p.pose();const pose=s.arm(p,dt);
  if(!made){lab.makeWeapon(kind,pose.grip,pose.q,true);made=true}
  applyArm(p,pose.arm);const hit=lab.stepControlled(pose.grip,pose.q,on,dt);if(hit&&hits)s.impact();
  const Q=SCALE*p.a.size,S=bone(p.a,4),E=bone(p.a,6),H=bone(p.a,8);
  for(const l of [S.distanceTo(E),E.distanceTo(H),bone(p.a,3).distanceTo(bone(p.a,5)),bone(p.a,5).distanceTo(bone(p.a,7))])assert(Math.abs(l-.29*p.a.arm*Q)<1e-4,'bones keep their length');
  assert(lab.endPoint().distanceTo(pose.end)<.003,'collider and visible weapon agree');
  assert(pose.arm.wrist.distanceTo(pose.grip)<1e-6,'weapon stays in the hand');
  log.push({t:log.length*dt,aim:{...s.aim},twist:p.a.aimTwist,hand:H,elbow:E,tip:pose.end,q:pose.q,pose,hit,lag:s.blade.angleTo(s.lastRest),tipSpeed:lab.tipSpeed,
   head:segGap(pose.grip.clone().add(V(0,.10,0).applyQuaternion(pose.q)),pose.end,bone(p.a,2),bone(p.a,2)),
   trunk:segGap(pose.grip.clone().add(V(0,.10,0).applyQuaternion(pose.q)),pose.end,bone(p.a,0),bone(p.a,1)),
   foreHead:segGap(E,H,bone(p.a,2),bone(p.a,2)),foreTrunk:segGap(E,H,bone(p.a,0),bone(p.a,1)),floor:Math.min(pose.end.y,H.y)});
 }
 return {log,lab};
}
const R=-1.2,Lf=1.2,H=L.high,M=-.17,B=L.low;
const cuts={
 'right to left':[{sweep:R,raise:M},{sweep:Lf,raise:M}],'left to right':[{sweep:Lf,raise:M},{sweep:R,raise:M}],
 'high right to left':[{sweep:R,raise:.7},{sweep:Lf,raise:.7}],
 'diagonal down':[{sweep:R*.8,raise:H},{sweep:Lf,raise:B*.8}],'backhand down':[{sweep:Lf,raise:H},{sweep:R*.8,raise:B*.8}],
 'overhead chop':[{sweep:0,raise:H},{sweep:0,raise:B}],'chop from the right':[{sweep:R*.7,raise:H},{sweep:R*.7,raise:B}],
 'rising left':[{sweep:R,raise:B},{sweep:Lf,raise:H}]
};
const problems=[],peak=(log,k)=>log.reduce((a,b)=>b[k]>a[k]?b:a),want=(ok,msg)=>{if(!ok)problems.push(msg)};
await Promise.all(ARMS.flatMap(kind=>Object.entries(cuts).map(async ([name,[from,to]])=>{
 const id=kind+' '+name,free=await play(kind,[[READY,.1],[from,.7],[to,.7],[READY,.9,false]],{hits:false}),cut=free.log.slice(96,180),log=free.log;
 const real=await play(kind,[[READY,.1],[from,.7],[to,.6]]),strike=real.log.slice(96).find(x=>x.hit),min=k=>Math.min(...log.map(x=>x[k]));
 let jerk=0,turn=0,when=0;for(let i=2;i<log.length;i++){const j=log[i].hand.clone().add(log[i-2].hand).addScaledVector(log[i-1].hand,-2).length()/dt/dt;if(j>jerk){jerk=j;when=i}turn=Math.max(turn,log[i].q.angleTo(log[i-1].q)/dt)}
 const top=peak(cut,'tipSpeed');
 if(process.env.VERBOSE)console.log(id.padEnd(26),'tip',top.tipSpeed.toFixed(1),'lag',Math.max(...cut.map(x=>x.lag)).toFixed(2),'handAcc',jerk.toFixed(0)+'@'+when,'spin',turn.toFixed(0),'gap head',min('head').toFixed(2),'trunk',min('trunk').toFixed(2),'fore',min('foreHead').toFixed(2),min('foreTrunk').toFixed(2),'floor',min('floor').toFixed(2),strike?strike.hit.id+' -'+strike.hit.damage+' @'+strike.hit.speed.toFixed(1):'MISS');
 want(strike,id+' must reach the target');
 want(min('head')>.15&&min('foreHead')>.15,id+' passes through the own head '+min('head').toFixed(2)+' '+min('foreHead').toFixed(2));
 want(min('trunk')>.15&&min('foreTrunk')>.13,id+' passes through the own body '+min('trunk').toFixed(2)+' '+min('foreTrunk').toFixed(2));
 want(min('floor')>.02,id+' digs into the floor '+min('floor').toFixed(2));
 want(turn<62,id+' weapon snaps '+turn.toFixed(0)+' rad/s');want(jerk<420,id+' hand jolts '+jerk.toFixed(0));
 want(Math.max(...cut.map(x=>x.lag))>.12,id+' blade must trail the hand');
 const end=log.at(-1),rest=log[5];want(end.hand.distanceTo(rest.hand)<.03&&end.tip.distanceTo(rest.tip)<.08,id+' returns to guard');
})));
assert.deepEqual(problems.sort(),[]);
// Hips and torso start before the arm, and the arm before the tip.
{
 const {log}=await play('sword',[[READY,.1],[cuts['right to left'][0],.7],[cuts['right to left'][1],.6]],{hits:false}),c=log.slice(96),a=c[0],z=c.at(-1);
 const half=f=>c.findIndex(x=>f(x)>.5),part=(v)=>x=>(v(x)-v(a))/(v(z)-v(a));
 const torso=half(part(x=>x.twist)),arm=half(part(x=>x.aim.sweep)),tip=c.indexOf(peak(c,'tipSpeed'));
 console.log('half-way ticks: torso',torso,'arm',arm,'tip peak',tip);assert(torso<arm&&arm<=tip,'torso, arm, tip in that order');
 assert(arm*dt<.16,'arm answers the mouse quickly');
}
// Heavier weapons are slower to start.
const lateAt=async kind=>{const {log}=await play(kind,[[{sweep:R,raise:M},.8],[{sweep:Lf,raise:M},.5]],{hits:false});return log.slice(96).findIndex(x=>x.aim.sweep>0)};
const [sword,axe,mace]=await Promise.all(['sword','axe','mace'].map(lateAt));assert(sword<axe&&axe<mace,'weight: '+[sword,axe,mace]);
// The edge, not the flat, leads through a cut.
{const {log}=await play('sword',[[cuts['right to left'][0],.8],[cuts['right to left'][1],.5]],{hits:false}),i=log.indexOf(peak(log.slice(96),'tipSpeed'));
 const dir=log[i].tip.clone().sub(log[i-1].tip).normalize(),edge=V(0,0,1).applyQuaternion(log[i].q);console.log('edge alignment',dir.dot(edge).toFixed(2));assert(dir.dot(edge)>.8)}
// Guard space is continuous, and the feel is the same from every camera angle.
const still=makeActor(scene,parts,false);still.pose();
for(let x=-1.2;x<=1.2;x+=.05)for(let y=L.low;y<=L.high;y+=.05)for(const k of ['sweep','raise']){
 const a=weaponPose(still,'sword',{sweep:x,raise:y}),b=weaponPose(still,'sword',{sweep:x,raise:y,[k]:(k==='sweep'?x:y)+.01});
 assert(a.grip.distanceTo(b.grip)<.02&&a.arm.elbow.distanceTo(b.arm.elbow)<.02,'arm is continuous at '+[x,y]);assert(a.q.angleTo(b.q)<.12,'grip is continuous at '+[x.toFixed(2),y.toFixed(2),k,a.q.angleTo(b.q).toFixed(3)]);}
const drags=[25,57,85].map(deg=>{const c=new T.PerspectiveCamera,r=deg*Math.PI/180;c.position.set(0,Math.sin(r)*10,Math.cos(r)*10);c.lookAt(0,0,0);const a={sweep:0,raise:0};dragAim(a,20,30,.00675,Math.PI,c.quaternion,false);return a});
for(const d of drags){assert(d.sweep<0&&d.raise>0,'right drag goes right, pulling back raises');assert(Math.abs(d.sweep-drags[0].sweep)+Math.abs(d.raise-drags[0].raise)<1e-6)}
const edge={...READY};dragAim(edge,-2000,0,.006,Math.PI,new T.Quaternion,false);assert.equal(edge.sweep,1.2);dragAim(edge,10,0,.006,Math.PI,new T.Quaternion,false);assert(edge.sweep<1.2,'reversal is immediate');
// Walking carries the pose along without shaking it.
{const p=makeActor(scene,parts,false);Object.assign(p.a,{yaw:Math.PI,stableCombat:true});const s=new Swing;s.reset('sword');let base;
 for(let i=0;i<360;i++){if(i>=200){p.a.x+=1.25*dt;p.a.mv=Math.min(1,p.a.mv+.1);p.a.phase+=10*dt}s.body(p,{sweep:-.3,raise:H},true,dt);p.pose();const o=s.arm(p,dt).end.clone().sub(V(p.a.x,0,p.a.z));if(i===199)base=o;if(i>=200)assert(o.distanceTo(base)<.01,'walk moves weapon '+o.distanceTo(base))}}
console.log('PASS swing: anatomy, clearance, weight, order of effort, edge, continuity, 24 weapon/cut combinations');
