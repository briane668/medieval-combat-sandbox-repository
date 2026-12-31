import * as T from 'three';
import {bone,V,armSolution} from './models.js';
import {WEAPONS} from './physics.js';

// The input state is a Cartesian wrist position in metres relative to the right shoulder.
// It is the same for every weapon; its length never changes the mouse sensitivity.
export const READY={side:-.17,reach:.36,lift:-.12};
export const LIMITS={side:.40,near:.08,far:.55,low:-.40,high:.43,radius:.595};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function constrainWrist(w){
 w.side=clamp(w.side,-LIMITS.side,LIMITS.side);
 w.reach=clamp(w.reach,LIMITS.near,LIMITS.far);
 w.lift=clamp(w.lift,LIMITS.low,LIMITS.high);
 // Avoid dragging the raised right wrist through the helmet.
 const high=T.MathUtils.smoothstep(w.lift,.17,.35)*(1-T.MathUtils.smoothstep(w.reach,.14,.30));
 w.side=Math.min(w.side,T.MathUtils.lerp(LIMITS.side,-.04,high));
 const length=Math.hypot(w.side,w.reach,w.lift);
 if(length>LIMITS.radius){const f=LIMITS.radius/length;w.side*=f;w.reach*=f;w.lift*=f;}
 return w;
}
export function dragAim(w,dx,dy,units,bodyYaw,cameraQ,shift){
 const side=V(Math.cos(bodyYaw),0,-Math.sin(bodyYaw)),forward=V(Math.sin(bodyYaw),0,Math.cos(bodyYaw));
 const right=V(1,0,0).applyQuaternion(cameraQ),up=V(0,1,0).applyQuaternion(cameraQ);
 // Normal drag moves the hand in the ground plane. Pull-back also lifts the wrist
 // into a wind-up. Shift decouples height from depth for direct vertical adjustment.
 const lateral=(right.dot(side)*dx-(shift?0:up.dot(side)*dy))*units*.88;
 const depth=(right.dot(forward)*dx-up.dot(forward)*dy)*units*.88;
 w.side+=lateral;
 if(shift)w.lift-=dy*units*.90;
 else {
  const next=clamp(w.reach+depth,LIMITS.near,LIMITS.far);
  const displacement=next-w.reach;
  w.reach=next;w.lift-=displacement*1.85;
 }
 constrainWrist(w);
}
export function followAim(current,target,dt,active){
 const rate=active?42:16,speed=active?4.8:2.0;
 const delta=V(target.side-current.side,target.lift-current.lift,target.reach-current.reach)
  .multiplyScalar(1-Math.exp(-rate*dt)).clampLength(0,speed*dt);
 current.side+=delta.x;current.lift+=delta.y;current.reach+=delta.z;
 constrainWrist(current);
}
// Forearm rotation is solved first. The grip has a constant local transform:
 // weapon +Z is the forearm direction, weapon +Y is the thumb-side shaft direction.
export function weaponPose(actor,kind,aim){
 const a=actor.a,S=bone(a,4),E=bone(a,6),H=bone(a,8),l1=S.distanceTo(E),l2=E.distanceTo(H);
 const forward=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),side=V(Math.cos(a.yaw),0,-Math.sin(a.yaw));
 const w=constrainWrist({...aim});
 const offset=forward.clone().multiplyScalar(w.reach).addScaledVector(side,w.side).add(V(0,w.lift,0));
 offset.clampLength(Math.abs(l1-l2)+.012,(l1+l2)*.92);
 // Bend the elbow outward, and lift the elbow as the wrist drops. This is arm
 // articulation only; the hand never tilts independently relative to the forearm.
 const bodyQ=new T.Quaternion().setFromAxisAngle(V(0,1,0),a.yaw);
 // Transport an outward elbow direction with the shoulder-to-wrist axis; the pole
 // remains perpendicular even at cross-body extremes, avoiding sudden 180° elbow flips.
 const reachAxis=V(w.side,w.lift,w.reach).normalize();
 const reachFrame=new T.Quaternion().setFromUnitVectors(V(0,0,1),reachAxis);
 const pole=V(-.65,.1-w.lift*2.5,0).applyQuaternion(reachFrame).applyQuaternion(bodyQ);
 const arm=armSolution(actor,S.clone().add(offset),pole),grip=arm.wrist;
 const forearm=grip.clone().sub(arm.elbow).normalize();
 const localForearm=forearm.clone().applyQuaternion(bodyQ.clone().invert());
 const transport=new T.Quaternion().setFromUnitVectors(V(0,0,1),localForearm);
 // Pronation/supination is the rotation of the whole forearm, not a wrist hinge.
 const roll=new T.Quaternion().setFromAxisAngle(V(0,0,1),-w.side*3.4);
 const q=bodyQ.multiply(transport).multiply(roll).normalize();
 return {grip,q,arm,forearm,end:grip.clone().add(V(...WEAPONS[kind].end).applyQuaternion(q))};
}
