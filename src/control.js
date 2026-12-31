import * as T from 'three';
import {bone,V} from './models.js';
import {WEAPONS} from './physics.js';

// Shoulder joint controls, not an endpoint or wrist target. All weapons share these angles.
export const READY={sweep:-.60,raise:-.90};
export const LIMITS={sweep:1.20,low:-1.36,high:1.02};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function dragAim(aim,dx,dy,units,bodyYaw,cameraQ,shift){
 const side=V(Math.cos(bodyYaw),0,-Math.sin(bodyYaw)),forward=V(Math.sin(bodyYaw),0,Math.cos(bodyYaw));
 const right=V(1,0,0).applyQuaternion(cameraQ),up=V(0,1,0).applyQuaternion(cameraQ);
 const lateral=right.dot(side)*dx-(shift?0:up.dot(side)*dy);
 const depth=right.dot(forward)*dx-up.dot(forward)*dy;
 const gain=units*2.4;
 aim.sweep=clamp(aim.sweep+lateral*gain,-LIMITS.sweep,LIMITS.sweep);
 // Backward drag winds up the entire arm. Shift gives independent elevation.
 aim.raise=clamp(aim.raise+(shift?-dy:-depth)*gain,LIMITS.low,LIMITS.high);
}
export function followAim(current,target,dt,active){
 const gain=1-Math.exp(-(active?40:15)*dt),speed=active?14:5;
 for(const k of ['sweep','raise'])current[k]+=clamp((target[k]-current[k])*gain,-speed*dt,speed*dt);
}
export function weaponPose(actor,kind,aim){
 const a=actor.a,S=bone(a,4),E=bone(a,6),H=bone(a,8);
 const l1=S.distanceTo(E),l2=E.distanceTo(H);
 const sweep=clamp(aim.sweep,-LIMITS.sweep,LIMITS.sweep),raise=clamp(aim.raise,LIMITS.low,LIMITS.high);
 // Forward kinematics: yaw/pitch the shoulder; a small upper-arm twist follows
 // the swing. The elbow is a single hinge with a modest bend during wind-up.
 const upperQ=new T.Quaternion().setFromEuler(new T.Euler(-raise,a.yaw+sweep,-sweep*.32,'YXZ'));
 const flex=.14+.40*T.MathUtils.smoothstep(raise,-.60,.80);
 const elbow=S.clone().add(V(0,0,l1).applyQuaternion(upperQ));
 const q=upperQ.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-flex));
 const forearm=V(0,0,1).applyQuaternion(q),grip=elbow.clone().addScaledVector(forearm,l2);
 // Same fixed forward grip as V0.7. No independently steered hand or blade.
 return {grip,q,upperQ,arm:{elbow,wrist:grip},forearm,flex,end:grip.clone().add(V(...WEAPONS[kind].end).applyQuaternion(q))};
}
