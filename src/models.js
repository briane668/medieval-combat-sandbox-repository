import * as T from 'three';
import {figureParts} from './castle/figure.js';
import {arsenalParts} from './castle/arsenal.js';
import {armourParts} from './castle/armour.js';
import {fleshParts} from './castle/flesh.js';
import {pose,SCALE} from './castle/pose.js';
import {Holes,torn} from './torn.js';
import {finish} from './surface.js';
import {giveFace} from './face.js';
import {BRUTE,makeBrute} from './brute.js';
const C=(h)=>new T.Color(h);
function paint(g,fn){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){let q=fn(p.getX(i),p.getY(i),p.getZ(i));c.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new T.BufferAttribute(c,3));return g;}
function merge(L){let n={position:[],normal:[],color:[]};for(let g of L){if(!g.attributes.color)g=paint(g,()=>C(0xffffff));if(g.index)g=g.toNonIndexed();if(!g.attributes.normal)g.computeVertexNormals();for(let k in n)for(let v of g.attributes[k].array)n[k].push(v)}let out=new T.BufferGeometry;for(let k in n)out.setAttribute(k,new T.Float32BufferAttribute(n[k],3));return out;}
const at=(g,x,y,z,rx=0,ry=0,rz=0)=>g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
const box=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
const lathe=(P,n=10)=>new T.LatheGeometry(P.map(([r,y])=>new T.Vector2(r,y)),n);
const helpers={merge,at,box,lathe,paint,tint:(g,h)=>paint(g,()=>C(h))};
/** Every held weapon cuts towards local +z; the imported longsword is modelled with its edges on x. */
export function buildParts(){const P={...figureParts(helpers),...arsenalParts(helpers),...armourParts(helpers),...fleshParts(helpers)};P.f_orc0=giveFace(P.f_orc0);makeBrute(P,merge);P.swordLong.rotateY(Math.PI/2);for(const [k,by] of [['swordLong',.10],['axeBeard',.26],['maceFlange',.22]])forTwoHands(P[k],by);widen(P.cuirass);return P}
/** The breastplate goes over the cloth at the chest, and under the belt at the waist. */
function widen(g){const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.13*T.MathUtils.smoothstep(p.getY(i),.12,.30);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}}
/** Room for the second hand: everything below the first one moves down. */
function forTwoHands(g,by){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<-.05)p.setY(i,p.getY(i)-by)}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const UP=V(0,1,0),GRIP_FRAME=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
export function bone(a,i){return V(a.j[i*3],a.j[i*3+1],a.j[i*3+2])}
/** Along the bone from a to b, its front (+z) where the owner's front is. left: the owner's left-hand side. */
function setBone(m,a,b,q,left){const v=b.clone().sub(a);m.position.copy(a);m.scale.set(q,v.length(),q);m.quaternion.copy(frame(v,left.clone().negate()))}
const stumpOf=(cuts,o)=>cuts.find(c=>c.limb!=='head'&&c.bone[0]===o.i&&c.bone[1]===o.j);
/** A cut bone keeps its near end. Hides what is gone. */
/** The inside is only drawn where it can be seen. */
function shown(o,lost,cuts,left){return o.m.visible=(o.held===undefined||o.held===(o.j===(left?7:8)))&&(o.layer!=='flesh'||o.holes.list.length>0)&&(!lost.has(o.j)||!o.single&&!!stumpOf(cuts,o))}
function end(a,cuts,o,k){const c=k===o.j&&stumpOf(cuts,o),B=bone(a,k);return c?bone(a,o.i).lerp(B,c.at):B}
const frame=(up,left)=>{const y=up.clone().normalize(),x=left.clone().addScaledVector(y,-left.dot(y));if(x.lengthSq()<1e-5)x.set(y.y,-y.x,0);x.normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))};
const ALONG={2:[1,2],7:[7,5],8:[8,6],13:[13,11],14:[14,12]};
/** at(k): where joint k is. left: the owner's left-hand side. */
export function limpMesh(o,at,q,left){
  const A=at(o.i);if(!o.single){setBone(o.m,A,at(o.j),q*o.scale,left);if(o.i===0)o.m.quaternion.copy(frame(at(1).sub(A),left));else if(o.roll)o.m.quaternion.multiply(o.roll);return}
  const [k,l]=ALONG[o.j];o.m.position.copy(A);o.m.scale.setScalar(q*o.scale);o.m.quaternion.copy(frame(at(l).sub(at(k)),left));if(o.roll)o.m.quaternion.multiply(o.roll);
}
/** Plates are worn over the cloth, so they have to be wider. */
const PLATE={rarm:1.14,rfore:1.04,rthigh:1.14,rshin:1.17};
export function makeActor(scene,parts,orc=false){
  const a={x:0,y:0,z:0,yaw:0,size:orc?.95:.9,orc,build:orc?BRUTE.build:1,arm:orc?BRUTE.arm:1,t:0,seed:orc?1:2,act:'idle',mv:0,phase:0,stag:0,ouch:0};
  const group=new T.Group;scene.add(group);const meshes=[];
  const armorMat=finish(new T.MeshStandardMaterial({color:0xb4b8b6,vertexColors:true}),'steel');
  const made=(color,kind)=>finish(new T.MeshStandardMaterial({color,vertexColors:true}),kind);
  const cloth=orc?made(0x5d4d40,'rag'):made(0x3a5166,'quilt'),skin=made(0x7d894f,'hide'),hands=orc?skin:made(0x7a5a40,'leather'),boots=made(0xffffff,'leather'),face=made(0xffffff,orc?'hide':'skin');
  const meat=new T.MeshStandardMaterial({vertexColors:true,roughness:.34}),bones={};
  /** layer: 'skin', 'plate' or 'flesh' can be cut open; hands and feet cannot. */
  const add=(key,i,j,mat,single=false,scale=1,layer=mat===armorMat?'plate':'skin')=>{const open=i!==j||j===2,holes=open?bones[i+'-'+j]??=new Holes(i===0||j===2?-1:1):null,m=new T.Mesh(parts[key],open?torn(mat,holes,layer):mat);m.castShadow=true;m.receiveShadow=true;group.add(m);meshes.push({m,i,j,single,scale,key,layer:open?layer:null,holes});return m};
  const inside=(key,i,j,scale=1,single=false)=>add(key,i,j,meat,single,scale,'flesh').visible=false;
  add(orc?'b_torso':'f_torso',0,1,orc?skin:cloth);
  if(!orc)add('cuirass',0,1,armorMat);
  add(orc?'f_orc0':'f_head',2,2,face,true,orc?BRUTE.head:1);
  if(!orc)add('bascinet',2,2,armorMat,true);
  inside('mbody',0,1);inside('mribs',0,1);inside('mskull',2,2,1,true);inside('mbrain',2,2,1,true);
  for(const side of [0,1]){
    for(const [i,j,w] of [[3,5,1],[5,7,.82],[9,11,1.42],[11,13,1.02]]){inside('mflesh',i+side,j+side,orc&&i<9?w*.84:w);inside('mbone',i+side,j+side)}
    add(orc?'b_arm':'f_arm',3+side,5+side,orc?skin:cloth);add(orc?'b_fore':'f_fore',5+side,7+side,orc?skin:cloth);add((orc?'b_hand':'f_hand')+(side?'R':'L'),7+side,7+side,hands,true,orc?BRUTE.hand:1);if(orc){meshes.at(-1).held=true;add('b_claw'+(side?'R':'L'),7+side,7+side,hands,true,BRUTE.hand);meshes.at(-1).held=false}
    add('f_thigh',9+side,11+side,cloth,false,orc?1.14:1);add('f_shin',11+side,13+side,cloth,false,orc?1.12:1);add('f_foot',13+side,13+side,boots,true);
    if(!orc){add('rarm',3+side,5+side,armorMat,false,PLATE.rarm);add('rfore',5+side,7+side,armorMat,false,PLATE.rfore);add('rthigh',9+side,11+side,armorMat,false,PLATE.rthigh);add('rshin',11+side,13+side,armorMat,false,PLATE.rshin)}
  }
  /** Joints that were cut off, and where: see wounds.js. */
  const lost=new Set,cuts=[];
  /** left: the weapon is in the left hand. */
  const actor={left:false,a,group,meshes,lost,cuts,pose(){pose(a)},
  lose(cut){cuts.push(cut);for(const k of cut.lose)lost.add(k)},
  whole(){actor.left=false;cuts.length=0;lost.clear();for(const k in bones)bones[k].clear();for(const o of meshes){o.m.visible=o.layer!=='flesh';o.roll=null}},
  /** A body without will: everything follows its bones. `stubs`: cut bones already end at the cut. */
  drawLimp(stubs=true){const q=SCALE*a.size,left=bone(a,3).sub(bone(a,4)).normalize();for(const o of meshes)if(shown(o,lost,cuts,actor.left)){if(o.single)o.roll?.slerp(new T.Quaternion,.1);/* the head sinks back in line with the neck */limpMesh(o,k=>stubs?bone(a,k):end(a,cuts,o,k),q,left)}},
  draw(handQ,upperQ,foreQ=handQ,off=null){let q=SCALE*a.size;const left=V(Math.cos(a.yaw),0,-Math.sin(a.yaw));const s=actor.left?0:1;for(let o of meshes){if(!shown(o,lost,cuts,actor.left))continue;const A=bone(a,o.i),B=end(a,cuts,o,o.j);if(o.single){o.m.position.copy(A);o.m.scale.setScalar(q*o.scale);o.m.rotation.set(o.j===2&&a.nod||0,a.yaw,o.j===2&&a.tilt||0,'YXZ');if(o.j===2)o.roll=frame(A.clone().sub(bone(a,1)),left).invert().multiply(o.m.quaternion);if((o.j===7+s||off&&o.j===8-s)&&handQ)o.m.quaternion.copy(handQ).multiply(GRIP_FRAME);else if(o.held===false){o.m.quaternion.copy(frame(bone(a,o.j-2).sub(A),left));o.roll=null}}else {setBone(o.m,A,B,q*o.scale,left);const held=o.j===5+s&&upperQ||o.j===7+s&&foreQ||off&&(o.j===6-s&&off.upperQ||o.j===8-s&&off.foreQ);o.roll=held?o.m.quaternion.clone().invert().multiply(held).multiply(GRIP_FRAME):null;if(held)o.m.quaternion.copy(held).multiply(GRIP_FRAME);if(o.i===0){const w=a.yaw-(a.aimTwist||0);o.m.quaternion.copy(frame(B.clone().sub(A),V(Math.cos(w),0,-Math.sin(w))))}}}}};
  return actor;
}
/** Pure two-bone IK; a fixed elbow pole is supplied for held-weapon poses. */
export function armSolution(actor,hand,preferredPole){
 const a=actor.a,S=bone(a,4),E=bone(a,6),H=bone(a,8),l1=S.distanceTo(E),l2=E.distanceTo(H),D=hand.clone().sub(S);
 const d=Math.max(.001,Math.min(l1+l2-.002,Math.max(Math.abs(l1-l2)+.002,D.length())));
 const dir=D.lengthSq()>.000001?D.normalize():V(0,0,1);
 let pole=preferredPole?preferredPole.clone():E.clone().sub(S);
 pole.addScaledVector(dir,-pole.dot(dir));
 if(pole.lengthSq()<1e-5){pole=V(-Math.cos(a.yaw),-.4,Math.sin(a.yaw));pole.addScaledVector(dir,-pole.dot(dir));}
 pole.normalize();
 const u=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-u*u));
 return {elbow:S.clone().addScaledVector(dir,u).addScaledVector(pole,h),wrist:S.clone().addScaledVector(dir,d)};
}
export function applyArm(actor,arm){
 const s=actor.left?0:1;if(arm.shoulder)actor.a.j.set(arm.shoulder.toArray(),(3+s)*3);actor.a.j.set(arm.elbow.toArray(),(5+s)*3);actor.a.j.set(arm.wrist.toArray(),(7+s)*3);return arm.wrist;
}
export function solveArm(actor,hand){return applyArm(actor,armSolution(actor,hand))}
