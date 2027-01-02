// How upright the orc stands: degrees that its back and its neck lean towards the enemy, at rest, fighting, and badly hurt.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,out={};
for(const mode of ['ready','fighting','hurt']){
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const d=new Duel(new Fighter(A,await initPhysics(),KNIGHT),new Fighter(B,await initPhysics(),ORC));d.spar=mode!=='ready';
 if(mode==='hurt'){d.me.lab.hp=25;for(let i=0;i<8;i++)d.foe.pain.hit(15,1,'torso',{health:20})}
 const back=[],neck=[];for(let i=0;i<1400;i++){d.step(1/120,V());d.foe.lab.hp=100;if(i<300)continue;const a=B.a,f=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),deg=(n,m)=>{const v=bone(a,m).sub(bone(a,n));return Math.atan2(v.dot(f),v.y)*180/Math.PI};back.push(deg(0,1));neck.push(deg(1,2))}
 const mean=l=>Math.round(l.reduce((p,c)=>p+c)/l.length);out[mode]={back:mean(back),most:Math.round(Math.max(...back)),neck:mean(neck)};
}
console.table(out);
if(!process.argv.includes('--show')){for(const [k,o] of Object.entries(out))assert(Math.abs(o.back)<=9&&o.neck<=22,k+' stands upright');console.log('PASS posture')}

// Follow actual displacement, including strafing, backing away and turning in place.
for(const [x,z,turn] of [[0,1,0],[0,-1,0],[1,0,0],[-.7,0,0],[0,0,2]]){
 const a=makeActor(scene,parts,true),f=new Fighter(a,await initPhysics(),ORC);
 const root=a.a,dt=1/120,scale=1.3*root.size;
 assert(Math.abs(root.arm-1)<.05&&Math.abs(root.build-1)<.08);
 let previous,plants=0;
 const raised=new Set;
 for(let n=0;n<450;n++){
  if(n<330){root.x+=x*dt;root.z+=z*dt;root.yaw+=turn*dt}
  root.drive=f.drive.step(f.strike,dt);root.aimTwist=root.lean=0;
  f.feet.step(root,dt);a.pose();
  const boots=[bone(root,13),bone(root,14)];
  const grounded=p=>Math.abs(p.y-.06*scale)<.0001;
  assert(boots.some(grounded),'keep one foot planted');
  assert(root.drive.walk[0][0]>root.drive.walk[1][0]+.09,'feet do not cross');
  boots.forEach((p,i)=>{
   if(!grounded(p))raised.add(i);
   if(previous&&grounded(previous[i])&&grounded(p)){
    assert(p.distanceTo(previous[i])<.001,'planted foot slides');
    plants++;
   }
  });
  previous=boots;
 }
 assert.equal(raised.size,2);assert(plants>330);assert(!f.feet.swing,'settles after stopping');
}
console.log('PASS footwork: both feet step, plant and settle in every direction');

// Nobody limps: walking, both steps are equally long and take equally long, each foot passes the other, and no foot leads for good.
for(const [name,x,z] of [['slow',0,.55],['walk',0,1.25],['stroll',0,2.3],['back',0,-1.25]])for(const orc of [false,true]){
 const a=makeActor(scene,parts,orc),f=new Fighter(a,await initPhysics(),ORC),root=a.a,dt=1/120,q=1.3*root.size,steps=[[],[]];let was=null;
 for(let n=0;n<1000;n++){
  root.x+=x*dt;root.z+=z*dt;root.drive=f.drive.step(f.strike,dt,{moving:1});root.aimTwist=root.lean=0;f.feet.step(root,dt);a.pose();
  const s=f.feet.swing;if(was&&s!==was&&n>300){const [own,other]=[f.feet.feet[was.i],f.feet.feet[1-was.i]];steps[was.i].push({far:(own.z-other.z)*Math.sign(z)/q,at:n*dt})}was=s;
 }
 const mean=(l,g)=>l.reduce((t,e)=>t+g(e),0)/l.length,[left,right]=steps.map(l=>mean(l,e=>e.far)),all=steps.flat().map(e=>e.at).sort((p,c)=>p-c),gaps=all.slice(1).map((t,i)=>t-all[i]);
 assert(steps.every(l=>l.length>3));assert(left>.12&&right>.12,name+' passes the other foot '+[left,right]);assert(Math.abs(left-right)<.03,name+' steps equally far '+[left,right]);
 assert(Math.max(...gaps)-Math.min(...gaps)<.035,name+' keeps time '+gaps.map(g=>g.toFixed(2)));
}
console.log('PASS gait: left and right alike, slow, walking, strolling and backwards');
