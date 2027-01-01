// A cut comes from the whole body: weight back and hips coiled, then the rear foot steps through, hips before shoulders before blade.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics} from '../src/physics.js';
import {WAYS} from '../src/strike.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120,bad=[],deg=180/Math.PI;
const make=async()=>{const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:3.4,yaw:Math.PI});const d=new Duel(new Fighter(A,await initPhysics(),KNIGHT),new Fighter(B,await initPhysics(),ORC));d.spar=false;return d};
const turn=(a,l,r)=>{const v=bone(a,l).sub(bone(a,r)).applyAxisAngle(V(0,1,0),-a.yaw);return Math.atan2(v.z,v.x)};
await Promise.all(['me','foe'].flatMap(who=>WAYS.map(async(w,way)=>{
 const d=await make(),f=d[who],a=f.actor.a,Q=1.3*a.size,leg=(a.orc?.45:.44)*Q,id=who+' '+w.id,local=i=>bone(a,i).sub(V(a.x,0,a.z)).applyAxisAngle(V(0,1,0),-a.yaw),want=(ok,m)=>{if(!ok)bad.push(id+' '+m)};
 for(let i=0;i<90;i++)d.step(dt,V());const rest=[0,13,14].map(local);f.strike.way=way;f.strike.press();for(let i=0;i<110;i++)d.step(dt,V());
 const back=local(0).z-rest[0].z,hip=turn(a,9,10),chest=turn(a,3,4);f.strike.release();
 let last=null,hipAt=0,chestAt=0,tipAt=0,fast=0,tip=null,slide=0,jump=0,deep=9,far=-9,feet=-9,stretch=0,n=0,end;
 for(let i=0;i<400;i++){d.step(dt,V());const j=[...Array(15).keys()].map(local),cut=f.strike.cutting;
  for(const [h,k,o] of [[9,11,13],[10,12,14]])stretch=Math.max(stretch,Math.abs(j[h].distanceTo(j[k])-leg),Math.abs(j[k].distanceTo(j[o])-leg));
  if(last){for(let k=0;k<15;k++)if(k<5||k>8)jump=Math.max(jump,j[k].distanceTo(last[k]));
   // A foot on the ground does not slide.
   for(const o of [13,14])if(j[o].y<.061*Q&&last[o].y<.061*Q)slide=Math.max(slide,Math.hypot(j[o].x-last[o].x,j[o].z-last[o].z))}
  if(cut){n++;const h=turn(a,9,10),c=turn(a,3,4);if(!hipAt&&h*hip<=0)hipAt=n;if(!chestAt&&c*chest<=0)chestAt=n;if(tip&&f.pose.end.distanceTo(tip)>fast){fast=f.pose.end.distanceTo(tip);tipAt=n}tip=f.pose.end.clone();far=Math.max(far,j[0].z-rest[0].z);feet=Math.max(feet,j[13].z-rest[1].z,j[14].z-rest[2].z);deep=Math.min(deep,j[0].y)}
  last=j}
 end=[0,13,14].map(local);
 if(process.env.VERBOSE)console.log(id.padEnd(14),'hips',(hip*deg).toFixed(0),'chest',(chest*deg).toFixed(0),'weight',(back*100).toFixed(0)+'→'+(far*100).toFixed(0)+'cm','step',(feet*100).toFixed(0)+'cm','ticks hips',hipAt,'chest',chestAt,'tip',tipAt,'of',n,'slide',(slide*100).toFixed(2),'jump',(jump*100).toFixed(1),'stretch',stretch.toFixed(4));
 want(back<-.10&&far>.10,'moves the weight back, then forward');want(Math.abs(hip)>.25,'coils the hips');want(feet>.35,'steps into it '+feet.toFixed(2));
 want(hipAt&&hipAt<=chestAt&&hipAt<tipAt,'hips, chest, blade in that order '+[hipAt,chestAt,tipAt]);want(slide<.004,'foot slides '+slide.toFixed(3));want(jump<.06,'body jumps '+jump.toFixed(3));want(stretch<.004,'legs stretch '+stretch.toFixed(3));
 want(end.every((p,i)=>p.distanceTo(rest[i])<.03),'finds its stance again');
})));
assert.deepEqual(bad.sort(),[]);console.log('PASS drive: weight, hips and a step behind every cut, in the right order');
