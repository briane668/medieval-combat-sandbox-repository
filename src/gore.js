import * as T from 'three';
import {SCALE} from './castle/pose.js';
import {limpMesh,bone,V} from './models.js';
import {wound,torn,draw as drawCut,whereIs,exit,widen} from './torn.js';
import {Rend} from './rend.js';

// Blood, stumps and the limbs that came off. Only draws: duel.js decides what happens.
// Stump and stain shapes are adapted from Castle Builder's flesh.js and props.js.
const DROPS=900,STAINS=520,UP=V(0,1,0),RED=[0xb3201a,0x7d120f,0x5c0b0a].map(c=>new T.Color(c)),DRY=[0x560b08,0x6b100b,0x420806].map(c=>new T.Color(c));
const rnd=(a,b)=>a+Math.random()*(b-a),hash=(x,y,z)=>{const q=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5;return q-Math.floor(q)};
const M=new T.Matrix4,QT=new T.Quaternion,S=V(),P=V(),D=V();

/** Cut face: skin and fat outside, flesh inside, the bone in the middle. +y points out of the body, radius 1. */
function stumpGeometry(){
 const FAT=new T.Color(0xd9a77a),FLESH=new T.Color(0x9a1a16),BONE=new T.Color(0xe3d6b8),out={position:[],normal:[],color:[]};
 const add=(g,color)=>{g=g.index?g.toNonIndexed():g;g.computeVertexNormals();const p=g.attributes.position;for(let i=0;i<p.count;i++){const c=color(p.getX(i),p.getY(i),p.getZ(i));out.color.push(c.r,c.g,c.b)}out.position.push(...p.array);out.normal.push(...g.attributes.normal.array)};
 const shade=(c,k)=>c.clone().multiplyScalar(k);
 const rim=new T.CylinderGeometry(.96,1.02,.5,14,1,true),r=rim.attributes.position;
 for(let i=0;i<r.count;i++)if(r.getY(i)>0)r.setY(i,.25+(hash(Math.round(r.getX(i)*50),3,Math.round(r.getZ(i)*50))-.35)*.38);
 add(rim,(x,y)=>y>.15?shade(FLESH,.9):shade(FAT,.7));
 const face=new T.SphereGeometry(.93,16,6,0,6.29,0,1.4),f=face.attributes.position;
 for(let i=0;i<f.count;i++){const x=f.getX(i),z=f.getZ(i);f.setY(i,(f.getY(i)-.25)*.4+(hash(Math.round(x*30),1,Math.round(z*30))-.5)*.32)}
 add(face,(x,y,z)=>Math.hypot(x,z)>.8?shade(FAT,.8):shade(FLESH,.6+hash(z,x,y)*.55));
 add(new T.CylinderGeometry(.22,.28,1.1,7).translate(0,.3,0),()=>BONE);add(new T.ConeGeometry(.2,.4,4).rotateZ(-.3).translate(.07,.95,.02),()=>BONE);
 const g=new T.BufferGeometry;for(const k in out)g.setAttribute(k,new T.Float32BufferAttribute(out[k],3));return g;
}
/** Four splashes on one sheet. */
function stainTexture(){
 const c=document.createElement('canvas'),n=128;c.width=c.height=n*2;const x=c.getContext('2d');x.fillStyle='#fff';
 const dot=(a,b,r,q=1)=>{x.beginPath();x.ellipse(a,b,r,r*q,Math.random()*6,0,7);x.fill()};
 for(let k=0;k<4;k++){const cx=(k%2+.5)*n,cy=((k>>1)+.5)*n;dot(cx,cy,23,.85);for(let i=0;i<20;i++){const a=rnd(0,6.3),d=rnd(13,29);dot(cx+Math.cos(a)*d,cy+Math.sin(a)*d,rnd(4,12),rnd(.6,1))}for(let i=0;i<34;i++){const a=rnd(0,6.3),d=35+Math.random()**2*25;dot(cx+Math.cos(a)*d,cy+Math.sin(a)*d,rnd(.7,2.6))}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

// Ragged clusters of fine droplets between the larger ballistic streaks.
function mistTexture(){
 const c=document.createElement('canvas');c.width=c.height=192;
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';
 for(let i=0;i<1250;i++){
  const a=rnd(0,Math.PI*2),r=Math.sqrt(Math.random())*90;
  ctx.globalAlpha=(1-r/96)*rnd(.25,1);
  ctx.beginPath();ctx.arc(96+r*Math.cos(a),96+r*Math.sin(a),rnd(.6,4.6),0,Math.PI*2);ctx.fill();
 }
 return new T.CanvasTexture(c);
}
export class Gore{
 constructor(scene){
  this.scene=scene;this.bits=[];this.stains=0;this.next=0;this.pools=[];this.stumps=[];this.limbs=[];this.cuts=new Map;this.leaks=[];
  const map=mistTexture();
  this.mist=Array.from({length:12},(_,i)=>{
   const m=new T.Sprite(new T.SpriteMaterial({map,color:i%2?0xa00e07:0x770603,transparent:true,depthWrite:false,toneMapped:false}));
   m.visible=false;scene.add(m);return {m,v:V(),age:1};
  });
  this.drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.3,emissive:0x4a0604}),DROPS);
  const plane=new T.PlaneGeometry(2.4,2.4).rotateX(-Math.PI/2),sheet=new Float32Array(STAINS*2);for(let i=0;i<STAINS;i++){sheet[i*2]=i%2*.5;sheet[i*2+1]=(i>>1)%2*.5}plane.setAttribute('sheet',new T.InstancedBufferAttribute(sheet,2));
  const wet=new T.MeshStandardMaterial({map:stainTexture(),roughness:.42,transparent:true,opacity:.86,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  wet.onBeforeCompile=s=>{s.vertexShader='attribute vec2 sheet;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=uv*.5+sheet;')};
  this.floor=new T.InstancedMesh(plane,wet,STAINS);this.floor.receiveShadow=true;this.floor.renderOrder=1;
  for(const m of [this.drops,this.floor]){m.setColorAt(0,RED[0]);m.count=0;m.frustumCulled=false;scene.add(m)}
  this.rend=new Rend(scene,this);this.skewers=new Map;this.stumpShape=stumpGeometry();this.stumpLook=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,side:T.DoubleSide});
  const first=new T.Mesh(this.stumpShape,this.stumpLook);first.visible=false;scene.add(first); // known to the renderer from the start
 }
 reset(){for(const p of this.mist)p.m.visible=false;this.rend.reset();this.skewers.clear();this.cuts.clear();this.leaks.length=0;this.bits.length=0;this.pools=[];this.stains=this.next=this.floor.count=this.drops.count=0;for(const s of this.stumps)this.scene.remove(s.m);for(const l of this.limbs)this.scene.remove(l.group);this.stumps=[];this.limbs=[]}
 /** Everything that moves is over; what has soaked into the floor stays. */
 settle(){const {stains,next,pools}=this,count=this.floor.count;for(const p of pools)p.k=Math.max(p.k,.9);this.reset();Object.assign(this,{stains,next,pools});this.floor.count=count}
 /** All that lies about, as it is drawn. */
 get litter(){return [...this.limbs.map(l=>l.group),...this.stumps.map(s=>s.m),...this.rend.halves.flatMap(h=>[h.group,...h.faces.map(f=>f.m)])]}
 /** Blood from `at`, thrown along `way`. */
 spray(at,way,count,speed,spread=.8,size=1){
  for(let i=0;i<count&&this.bits.length<DROPS;i++)this.bits.push({p:at.clone(),v:way.clone().multiplyScalar(speed*rnd(.35,1.1)).add(V(rnd(-1,1),rnd(-.3,1.1),rnd(-1,1)).multiplyScalar(spread)),r:rnd(.006,.017)*size*(Math.random()<.18?1.7:1),c:i%3});
 }
 burst(at,swing,out,k,stab){
  const dir=swing.clone().multiplyScalar(stab?.18:1).addScaledVector(out,stab?1:.44).normalize();
  const force=1.6+2.5*k;
  for(const p of this.mist){
   p.m.position.copy(at);p.m.visible=true;p.age=0;p.life=rnd(.19,.34);
   p.m.material.rotation=rnd(0,6.28);p.m.material.opacity=.68;
   p.size=rnd(.38,.8)*(.65+.55*k);p.m.scale.setScalar(p.size*.28);
   p.v.copy(dir).multiplyScalar(rnd(.14,.85)*force).add(V(rnd(-1.3,1.3),rnd(-.6,2.1),rnd(-1.3,1.3)));
  }
  // The dense fan breaks up into jets, each with its own landing pattern.
  for(let i=0;i<7;i++){
   const jet=dir.clone().add(V(rnd(-.62,.62),rnd(-.35,.86),rnd(-.62,.62))).normalize();
   this.spray(at,jet,6+Math.round(9*k),force*rnd(.65,1.3),.32,1.2+.45*k);
  }
 }
 stain(x,z,size){
  const i=this.next;this.next=(i+1)%STAINS;this.stains=Math.min(STAINS,this.stains+1);this.floor.count=this.stains;
  M.compose(P.set(x,.014+(i%40)*.0004,z),QT.setFromAxisAngle(UP,rnd(0,6.3)),S.set(size,1,size*rnd(.65,1.1)));this.floor.setMatrixAt(i,M);this.floor.setColorAt(i,DRY[i%3]);this.floor.instanceMatrix.needsUpdate=this.floor.instanceColor.needsUpdate=true;
  return i;
 }
 /** A puddle that spreads. */
 pool(x,z,size){this.pools.push({x,z,size,k:.15,i:this.stain(x,z,size*.15),turn:rnd(0,6.3)})}
 /** e: a 'hit' event. Opens the body, unless the limb comes off anyway. */
 strike(e){
  const {hit}=e,mark=hit.ram||e.halved||hit.wound?.state==='cut'?null:wound(e.who.actor,hit,{deadly:e.who.down}),at=mark?.point??hit.point;
  // Out of the wound towards the attacker, and on with the blade.
  const k=Math.min(1,hit.force/40),n=hit.ram?8:18+Math.round(46*k),out=mark?.out??e.way.clone().negate(),swing=hit.swing??e.way;
  this.spray(at,out.clone().addScaledVector(swing,.7).add(V(0,.35,0)),n,1.5+1.5*k,.75,1+.5*k);this.spray(at,swing.clone().addScaledVector(e.way,.5),n>>1,2.2+1.6*k,.7,1+.4*k);
  if(e.who.actor.a.orc&&!hit.ram&&hit.kind!=='mace')this.burst(at,swing,out,k,hit.stab);
  if(hit.ram)return;const marks=new Map;if(mark){marks.set(mark.part,{first:mark.hole.at.clone(),out:mark.hole.out.clone(),hole:mark.hole,part:mark.part});this.leak(mark,e.who,k)}
  if(hit.stab){if(mark)this.skewers.set(e.by,{mark,who:e.who,hole:null,through:false});return}if(e.halved)return;
  this.cuts.set(e.by,{actor:e.who.actor,who:e.who,hit,marks,k});
 }
 /** The blade is hauled about in the wound, or comes out of it. */
 wrench(e){
  const k=this.skewers.get(e.by);this.spray(e.point,e.out.clone().addScaledVector(e.way,.8).add(V(0,.3,0)),26,2.1,.7,1.3);if(!k)return;widen(k.mark,e.way,1.6);
  if(e.wrenches===2||e.wrenches===5)this.rend.spill(k.mark,e.out,1);
 }
 rip(e){
  const k=this.skewers.get(e.by);this.skewers.delete(e.by);this.spray(e.point,e.way.clone().add(V(0,.35,0)),e.side?80:40,e.side?3.4:2.4,.8,1.4);if(!k)return;
  widen(k.mark,e.way,e.side?7:1);if(!e.boot&&(e.side||e.wrenches))this.rend.spill(k.mark,e.way,e.side?3:1);this.leak(k.mark,k.who,e.side?1:.7);
 }
 /** An open wound goes on bleeding: first in spurts, then it drips. */
 leak(mark,who,force){this.leaks.push({part:mark.part,hole:mark.hole,who,force,age:0,next:.05});if(this.leaks.length>14)this.leaks.shift()}
 /** After every step of the fight: blades that are still in a body cut on. */
 follow(){
  for(const [by,k] of this.skewers){if(k.who.down||!by.skew&&!by.strike.cutting){if(k.who.down)this.skewers.delete(by);continue}if(!k.through&&by.skew){const out=exit(k.who.actor,[by.pose.grip,by.pose.end]);if(out){k.through=true;this.spray(out.point,out.out,45,2.6,.5,1.2);this.leak(out,k.who,.8)}}}
  for(const [by,cut] of this.cuts){
   const s=by.strike;if(!s.cutting||s.t>.93||!by.grip){this.cuts.delete(by);continue}
   const known=cut.marks.size,now=drawCut(cut,[by.pose.grip,by.pose.end]);if(!now)continue;
   if(cut.marks.size>known)this.leak(now.mark,cut.who,cut.k);
   this.spray(now.point,now.out.clone().multiplyScalar(.8).addScaledVector(cut.hit.swing,1).add(V(0,.2,0)),2+Math.round(3*cut.k),1.4+1.4*cut.k,.5,1+.4*cut.k);
  }
 }
 /** e: the 'cut' event of a duel. */
 sever(e){
  const a=e.who.actor.a,q=SCALE*a.size,head=e.limb==='head',r=(head?.062:e.limb[0]==='l'?(e.cut.bone[0]>10?.06:.088):(e.cut.bone[0]>4?.046:.058)*(a.orc?1.25:1))*q;
  this.spray(e.point,e.way,70,3.2,1.5);this.spray(e.point,e.out,40,2.2,.7);
  let far=null;const group=new T.Group,own=[];this.scene.add(group);
  for(const o of e.who.actor.meshes)if(e.cut.piece.includes(o.i)&&e.cut.piece.includes(o.j)&&!(o.single&&o.j===e.cut.piece[0])){const t=o.m.material.userData.torn,atCut=o.i===e.cut.bone[0]&&o.j===e.cut.bone[1];if(atCut)far??=o.holes.split(e.cut.at);const m=new T.Mesh(o.m.geometry,atCut?torn(t.material,far,t.layer):o.m.material),holes=atCut?far:o.holes;m.castShadow=m.receiveShadow=true;if(o.m.morphTargetInfluences)m.morphTargetInfluences=o.m.morphTargetInfluences;m.visible=o.held!==true&&(o.layer!=='flesh'||holes.list.length>0);group.add(m);own.push({...o,m,holes,roll:o.roll?.clone()})}
  const cap=()=>{const m=new T.Mesh(this.stumpShape,this.stumpLook);m.castShadow=true;m.scale.set(r,r,r);return m};
  const end=cap(),near=cap();group.add(end);this.scene.add(near);
  this.limbs.push({group,own,far:end,q,piece:e.piece,was:e.piece.doll.p.slice(),pooled:false});
  this.stumps.push({m:near,who:e.who,cut:e.cut,age:0,drip:0,at:e.point.clone(),out:e.out.clone()});
 }
 /** Remember where the pieces were, to draw between two steps. */
 mark(){this.rend.mark();for(const l of this.limbs)l.was.set(l.piece.doll.p)}
 flyBlood(dt){
  for(const p of this.mist)if(p.m.visible){
   p.age+=dt;const u=p.age/p.life;
   p.v.y-=6*dt;p.m.position.addScaledVector(p.v,dt);
   if(u>=1||p.m.position.y<.05){p.m.visible=false;continue}
   p.m.material.opacity=.68*(1-u*u);p.m.scale.setScalar(p.size*(.28+1.1*Math.sqrt(u)));
  }
  for(let i=this.bits.length-1;i>=0;i--){const b=this.bits[i];b.v.y-=9*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<.015){if(b.r>.027||Math.random()<.38)this.stain(b.p.x,b.p.z,rnd(.022,.063)*(b.r>.027?1.85:1));this.bits[i]=this.bits.at(-1);this.bits.pop()}}
 }
 step(dt){this.rend.step(dt);this.flyBlood(dt);
  for(let i=this.leaks.length-1;i>=0;i--){
   const l=this.leaks[i];l.age+=dt;if(l.age>16||!l.part.m.visible||!l.part.holes.list.includes(l.hole)){this.leaks.splice(i,1);continue}
   if((l.next-=dt)>0)continue;const {point,out}=whereIs(l),power=l.force*Math.exp(-l.age/1.1),beat=Math.max(0,Math.sin(l.age*11));
   if(power>.06){l.next=.018;this.spray(point.addScaledVector(out,.01),out.add(V(0,.25,0)),beat>.4?2:1,(.3+1.7*beat)*power+.15,.16+.25*power,1+.3*power)}
   else{l.next=rnd(.10,.22)*(1+l.age*.18);this.spray(point.addScaledVector(out,.015),out,1,.12,.06,1.1)}
  }
  this.stumps=this.stumps.filter(s=>{const gone=s.who.half?.far.has(s.cut.bone[0])&&s.cut.bone[0]>2;if(gone)this.scene.remove(s.m);return !gone});
  for(const s of this.stumps){ // spurts with the heartbeat, weaker and weaker
   s.age+=dt;s.drip-=dt;if(s.drip>0||s.age>14)continue;
   const force=Math.exp(-s.age/2.2),beat=.55+.45*Math.sin(s.age*9);s.drip=.022+s.age*.012;this.spray(s.at,s.out,force>.15?2:1,(.3+1.9*beat)*force+.15,.12+.3*force);
  }
  for(const l of this.limbs)if(!l.pooled&&l.piece.doll.landed){l.pooled=true;const k=l.piece.cut.piece[0]*3,p=l.piece.doll.p;this.pool(p[k],p[k+2],.16);this.spray(V(p[k],.06,p[k+2]),UP,8,.8,.5)}
  for(const p of this.pools)if(p.k<1){p.k=Math.min(1,p.k+dt*.3);const s=p.size*p.k;M.compose(P.set(p.x,.013,p.z),QT.setFromAxisAngle(UP,p.turn),S.set(s,1,s*.8));this.floor.setMatrixAt(p.i,M);this.floor.instanceMatrix.needsUpdate=true}
 }
 /** Call after the fighters have been drawn: stumps follow the drawn joints. */
 draw(t){this.rend.draw(t);
  this.drops.count=this.bits.length;this.bits.forEach((b,i)=>{const v=b.v.length();M.compose(b.p,QT.setFromUnitVectors(UP,D.copy(b.v).divideScalar(v||1)),S.set(b.r*.62,b.r*(.9+Math.min(2.1,v*.55)),b.r*.62));this.drops.setMatrixAt(i,M);this.drops.setColorAt(i,RED[b.c])});
  if(this.bits.length)this.drops.instanceMatrix.needsUpdate=this.drops.instanceColor.needsUpdate=true;
  for(const s of this.stumps){
   const a=s.who.actor.a,[n,m]=s.cut.bone,A=bone(a,n),B=s.cut.limb==='head'?A.clone().multiplyScalar(2).sub(bone(a,0)):bone(a,m);
   s.out.copy(B).sub(A).normalize();s.at.copy(A);if(s.cut.limb!=='head')s.at.lerp(B,s.who.down?1:s.cut.at);else s.at.lerp(B,.19); // on top of the neck, which belongs to the trunk
   s.m.position.copy(s.at);s.m.quaternion.setFromUnitVectors(UP,s.out);
  }
  for(const l of this.limbs){
   const p=l.piece.doll.p,at=k=>V(...[0,1,2].map(i=>l.was[k*3+i]+(p[k*3+i]-l.was[k*3+i])*t));for(const o of l.own)limpMesh(o,at,l.q,l.piece.left);
   const [a,b]=l.piece.cut.piece,A=at(a),out=A.clone().sub(at(b)).normalize();const skull=l.piece.cut.limb==='head'&&l.own[0].m;if(skull){out.set(0,-1,0).applyQuaternion(skull.quaternion);A.copy(skull.position).addScaledVector(out,.2*l.q)}l.far.position.copy(A);l.far.quaternion.setFromUnitVectors(UP,out);
  }
 }
}
