import * as T from 'three';
import {SCALE} from './castle/pose.js';
import {limpMesh,bone,V} from './models.js';
import {wound,torn} from './torn.js';

// Blood, stumps and the limbs that came off. Only draws: duel.js decides what happens.
// Stump and stain shapes are adapted from Castle Builder's flesh.js and props.js.
const DROPS=420,STAINS=260,UP=V(0,1,0),RED=[0xb3201a,0x7d120f,0x5c0b0a].map(c=>new T.Color(c)),DRY=[0x560b08,0x6b100b,0x420806].map(c=>new T.Color(c));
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

export class Gore{
 constructor(scene){
  this.scene=scene;this.bits=[];this.stains=0;this.next=0;this.pools=[];this.stumps=[];this.limbs=[];
  this.drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.3}),DROPS);
  const plane=new T.PlaneGeometry(2.4,2.4).rotateX(-Math.PI/2),sheet=new Float32Array(STAINS*2);for(let i=0;i<STAINS;i++){sheet[i*2]=i%2*.5;sheet[i*2+1]=(i>>1)%2*.5}plane.setAttribute('sheet',new T.InstancedBufferAttribute(sheet,2));
  const wet=new T.MeshStandardMaterial({map:stainTexture(),roughness:.42,transparent:true,opacity:.86,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  wet.onBeforeCompile=s=>{s.vertexShader='attribute vec2 sheet;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=uv*.5+sheet;')};
  this.floor=new T.InstancedMesh(plane,wet,STAINS);this.floor.receiveShadow=true;this.floor.renderOrder=1;
  for(const m of [this.drops,this.floor]){m.setColorAt(0,RED[0]);m.count=0;m.frustumCulled=false;scene.add(m)}
  this.stumpShape=stumpGeometry();this.stumpLook=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,side:T.DoubleSide});
  const first=new T.Mesh(this.stumpShape,this.stumpLook);first.visible=false;scene.add(first); // known to the renderer from the start
 }
 reset(){this.bits.length=this.pools.length=0;this.stains=this.next=this.floor.count=this.drops.count=0;for(const s of this.stumps)this.scene.remove(s.m);for(const l of this.limbs)this.scene.remove(l.group);this.stumps=[];this.limbs=[]}
 /** Blood from `at`, thrown along `way`. */
 spray(at,way,count,speed,spread=.8){
  for(let i=0;i<count&&this.bits.length<DROPS;i++)this.bits.push({p:at.clone(),v:way.clone().multiplyScalar(speed*rnd(.35,1.1)).add(V(rnd(-1,1),rnd(-.3,1.1),rnd(-1,1)).multiplyScalar(spread)),r:rnd(.007,.021),c:i%3});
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
  const {hit}=e,mark=hit.ram||hit.wound?.state==='cut'?null:wound(e.who.actor,hit,{deadly:e.who.down}),at=mark?.point??hit.point;
  this.spray(at,e.way,10+Math.round(hit.force*.7),2.2,.9);if(mark&&hit.force>12)this.spray(at,mark.out,Math.round(hit.force*.5),1.3,.5);
 }
 /** e: the 'cut' event of a duel. */
 sever(e){
  const a=e.who.actor.a,q=SCALE*a.size,head=e.limb==='head',r=(head?.062:e.limb[0]==='l'?(e.cut.bone[0]>10?.06:.088):e.cut.bone[0]>4?.046:.058)*q;
  this.spray(e.point,e.way,70,3.2,1.5);this.spray(e.point,e.out,40,2.2,.7);
  let far=null;const group=new T.Group,own=[];this.scene.add(group);
  for(const o of e.who.actor.meshes)if(e.cut.piece.includes(o.i)&&e.cut.piece.includes(o.j)&&!(o.single&&o.j===e.cut.piece[0])){const t=o.m.material.userData.torn,atCut=o.i===e.cut.bone[0]&&o.j===e.cut.bone[1];if(atCut)far??=o.holes.split(e.cut.at);const m=new T.Mesh(o.m.geometry,atCut?torn(t.material,far,t.layer):o.m.material),holes=atCut?far:o.holes;m.castShadow=m.receiveShadow=true;m.visible=o.layer!=='flesh'||holes.list.length>0;group.add(m);own.push({...o,m,holes,roll:o.roll?.clone()})}
  const cap=()=>{const m=new T.Mesh(this.stumpShape,this.stumpLook);m.castShadow=true;m.scale.set(r,r,r);return m};
  const end=cap(),near=cap();group.add(end);this.scene.add(near);
  this.limbs.push({group,own,far:end,q,piece:e.piece,was:e.piece.doll.p.slice(),pooled:false});
  this.stumps.push({m:near,who:e.who,cut:e.cut,age:0,drip:0,at:e.point.clone(),out:e.out.clone()});
 }
 /** Remember where the pieces were, to draw between two steps. */
 mark(){for(const l of this.limbs)l.was.set(l.piece.doll.p)}
 step(dt){
  for(let i=this.bits.length-1;i>=0;i--){const b=this.bits[i];b.v.y-=9*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<.015){if(Math.random()<.22)this.stain(b.p.x,b.p.z,rnd(.02,.075));this.bits[i]=this.bits.at(-1);this.bits.pop()}}
  for(const s of this.stumps){ // spurts with the heartbeat, weaker and weaker
   s.age+=dt;s.drip-=dt;if(s.drip>0||s.age>14)continue;
   const force=Math.exp(-s.age/2.2),beat=.55+.45*Math.sin(s.age*9);s.drip=.022+s.age*.012;this.spray(s.at,s.out,force>.15?2:1,(.3+1.9*beat)*force+.15,.12+.3*force);
  }
  for(const l of this.limbs)if(!l.pooled&&l.piece.doll.landed){l.pooled=true;const k=l.piece.cut.piece[0]*3,p=l.piece.doll.p;this.pool(p[k],p[k+2],.16);this.spray(V(p[k],.06,p[k+2]),UP,8,.8,.5)}
  for(const p of this.pools)if(p.k<1){p.k=Math.min(1,p.k+dt*.3);const s=p.size*p.k;M.compose(P.set(p.x,.013,p.z),QT.setFromAxisAngle(UP,p.turn),S.set(s,1,s*.8));this.floor.setMatrixAt(p.i,M);this.floor.instanceMatrix.needsUpdate=true}
 }
 /** Call after the fighters have been drawn: stumps follow the drawn joints. */
 draw(t){
  this.drops.count=this.bits.length;this.bits.forEach((b,i)=>{const v=b.v.length();M.compose(b.p,QT.setFromUnitVectors(UP,D.copy(b.v).divideScalar(v||1)),S.set(b.r*.8,b.r*(1+Math.min(2.5,v*.5)),b.r*.8));this.drops.setMatrixAt(i,M);this.drops.setColorAt(i,RED[b.c])});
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
