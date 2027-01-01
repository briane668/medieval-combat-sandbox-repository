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
 if(mode==='hurt'){d.me.lab.hp=20;for(let i=0;i<8;i++)d.foe.pain.hit(15,1,'torso',{health:20})}
 const back=[],neck=[];for(let i=0;i<1400;i++){d.step(1/120,V());d.foe.lab.hp=100;if(i<300)continue;const a=B.a,f=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),deg=(n,m)=>{const v=bone(a,m).sub(bone(a,n));return Math.atan2(v.dot(f),v.y)*180/Math.PI};back.push(deg(0,1));neck.push(deg(1,2))}
 const mean=l=>Math.round(l.reduce((p,c)=>p+c)/l.length);out[mode]={back:mean(back),most:Math.round(Math.max(...back)),neck:mean(neck)};
}
console.table(out);
if(!process.argv.includes('--show')){for(const [k,o] of Object.entries(out))assert(Math.abs(o.back)<=9&&o.neck<=22,k+' stands upright');console.log('PASS posture')}
