import * as T from 'three';
import {bone,V} from './models.js';
import {WEAPONS} from './physics.js';

export const READY={yaw:-.78,pitch:.08};
export const LIMITS={yaw:1.40,low:-1.10,high:1.00};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function dragAim(aim,dx,dy,units,bodyYaw,kind,cameraQ,shift){
 const side=V(Math.cos(bodyYaw),0,-Math.sin(bodyYaw));
 const right=V(1,0,0).applyQuaternion(cameraQ),up=V(0,1,0).applyQuaternion(cameraQ);
 const horizontal=right.dot(side)*dx-(shift?0:up.dot(side)*dy);
 const gain=units/(V(...WEAPONS[kind].end).length()+.27)*1.65;
 // Clamp each input, rather than accumulating invisible motion past the limit.
 aim.yaw=clamp(aim.yaw+horizontal*gain,-LIMITS.yaw,LIMITS.yaw);
 aim.pitch=clamp(aim.pitch-dy*gain*(shift?1.0:.78),LIMITS.low,LIMITS.high);
}
export function followAim(current,target,dt,active){
 const rate=active?38:15, speed=active?15:6;
 for(const k of ['yaw','pitch'])current[k]+=clamp((target[k]-current[k])*(1-Math.exp(-rate*dt)),-speed*dt,speed*dt);
}
export function weaponPose(actor,kind,aim){
 const a=actor.a,S=bone(a,4),E=bone(a,6),H=bone(a,8),l1=S.distanceTo(E),l2=E.distanceTo(H);
 const forward=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),side=V(Math.cos(a.yaw),0,-Math.sin(a.yaw));
 const yaw=clamp(aim.yaw,-LIMITS.yaw,LIMITS.yaw),pitch=clamp(aim.pitch,LIMITS.low,LIMITS.high);
 const dir=forward.clone().multiplyScalar(Math.cos(yaw)*Math.cos(pitch)).addScaledVector(side,Math.sin(yaw)*Math.cos(pitch)).add(V(0,Math.sin(pitch),0));
 // Keep the wrist forward of the shoulder, with a bent elbow and limited cross-body reach.
 const offset=forward.clone().multiplyScalar(.28+.12*Math.cos(yaw)).addScaledVector(side,.24*Math.sin(yaw)).add(V(0,-.13+.18*Math.sin(pitch),0));
 offset.clampLength(Math.abs(l1-l2)+.012,(l1+l2)*.92);
 const grip=S.clone().add(offset),localEnd=V(...WEAPONS[kind].end);
 // Use body-relative yaw/pitch to keep axe roll continuous, even at the sides.
 const localDir=localEnd.clone().normalize(),correction=new T.Quaternion().setFromUnitVectors(localDir,V(0,0,1));
 const q=new T.Quaternion().setFromEuler(new T.Euler(-pitch,a.yaw+yaw,0,'YXZ')).multiply(correction);
 return {grip,q,dir,end:grip.clone().add(localEnd.applyQuaternion(q))};
}
