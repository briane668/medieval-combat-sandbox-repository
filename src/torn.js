import * as T from 'three';
import {SCALE} from './castle/pose.js';
import {PARTS} from './physics.js';
import {dress} from './surface.js';
const bone=(a,i)=>V(a.j[i*3],a.j[i*3+1],a.j[i*3+2]);

// Open wounds: every blow cuts a hole into skin, cloth and plate, and shows what is underneath.
// A wound belongs to a bone. All meshes on that bone share its list and leave out the pixels inside (after Castle Builder's flesh.js).
// x and z are metres across the bone, y is a fraction along it, so wounds follow every movement, also on a severed limb.
const MOST=5,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Half length and half width in metres, by weapon. */
const MARKS={stab:[.036,.030],sword:[.17,.050],axe:[.11,.072],mace:[.035,.088]};
/** How much of a hole each layer loses: less and less further in, so the layers show at the rim. */
export const LAYERS={skin:1,plate:.86,flesh:.56};
/** Longest and widest that fits, and how much the bulge of the body counts: a long cut follows the curve of the chest. */
const FIT={trunk:[.26,.12,.2],head:[.10,.066,.6],limb:[.075,.054,.85]};

export class Holes{
 /** down: which way along the bone blood runs, -1 for trunk and head (their bones point up). */
 constructor(down=1){this.down=down;this.list=[];this.uniforms={tears:{value:Array.from({length:MOST*3},()=>new T.Vector4)},tornN:{value:0},flare:{value:1},wring:{value:0},halve:{value:new T.Vector4},tornDown:{value:down}}}
 /** w: {at:Vector3, along:Vector3, long, wide, out:Vector3, curve} */
 add(w){const size=q=>q.long+q.wide;if(this.list.length>=MOST)this.list.splice(this.list.reduce((b,q,i,L)=>size(q)<size(L[b])?i:b,0),1);this.list.push(w);this.send()}
 send(){this.list.forEach((w,i)=>{this.uniforms.tears.value[i*3].set(w.at.x,w.at.y,w.at.z,w.long);this.uniforms.tears.value[i*3+1].set(w.along.x,w.along.y,w.along.z,w.wide);this.uniforms.tears.value[i*3+2].set(w.out?.x??0,w.out?.y??0,w.out?.z??0,w.curve??1)});this.uniforms.tornN.value=this.list.length}
 /** Only the side of a plane towards `n` is left: x·n > d, in metres of this part. */
 halve(n,d){this.uniforms.halve.value.set(n.x,n.y,n.z,d);this.halved=true;return this}
 clear(){this.list.length=0;this.halved=false;this.uniforms.halve.value.set(0,0,0,0);this.send()}
 /** The bone is cut at `t`: wounds above stay, the others go with the piece. */
 split(t){
  const near=[],far=new Holes(this.down);far.uniforms.halve.value.copy(this.uniforms.halve.value);far.halved=this.halved;for(const w of this.list)(w.at.y<t?near:far.list).push({...w,at:V(w.at.x,w.at.y<t?w.at.y/t:(w.at.y-t)/(1-t),w.at.z)});
  this.list=near;this.send();far.send();return far;
 }
}

/** A copy of a material that opens where `holes` says. */
export function torn(material,holes,layer='skin'){
 const m=material.clone(),meat=layer==='flesh',depth=LAYERS[layer].toFixed(3);m.side=T.DoubleSide;m.shadowSide=T.BackSide;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,holes.uniforms);
  // The trunk wrings: its mesh is turned with the shoulders, and the lower end stays with the hips.
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float wring;mat2 wrung(float y){float a=wring*(1.-smoothstep(.08,.62,y)),c=cos(a),s=sin(a);return mat2(c,-s,s,c);}')
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(wring!=0.)objectNormal.xz=wrung(position.y)*objectNormal.xz;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nif(wring!=0.)transformed.xz=wrung(position.y)*transformed.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform vec4 tears[${MOST*3}];uniform int tornN;uniform float tornDown,flare;uniform vec4 halve;`).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
float gEdge=0.,gSoak=0.;bool gHalf=dot(halve.xyz,halve.xyz)>.5;
if(gHalf){float h=dot(vRaw,halve.xyz)-halve.w+(gn(vRaw*55.)-.5)*.010;if(h<0.)discard;gEdge=1.-smoothstep(.002,.012,h);gSoak=(1.-smoothstep(.02,.16,h))*(.45+.9*gn(vRaw*vec3(40.,8.,40.)));}
if(tornN>0){float rag=(gn(vRaw*38.)-.5)*.55+(gn(vRaw*105.)-.5)*.28;
for(int i=0;i<${MOST};i++){if(i>=tornN)break;vec4 A=tears[i*3],B=tears[i*3+1],C=tears[i*3+2];
vec3 q=vRaw-vec3(A.x,A.y*vLong,A.z);float s=clamp(dot(q,B.xyz),-A.w,A.w),k=s/A.w;vec3 r=q-B.xyz*s;r-=C.xyz*max(0.,dot(r,C.xyz))*(1.-C.w);float d=length(r),w=B.w*(1.-.8*k*k),e=d/(w*${depth})+rag;
if(e<1.)discard;gEdge=max(gEdge,1.-smoothstep(1.,1.45,e));
float y=r.y*tornDown,run=length(vec2(length(r.xz),y>0.?y*.42:y*1.6));
gSoak=max(gSoak,(1.-smoothstep(w*.9,w*1.5+.085,min(d,run)))*(.5+.8*gn(vRaw*vec3(46.,9.,46.))));}}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
if(vColor.r>1.5)diffuseColor.rgb*=flare; // burning eyes
${meat?`diffuseColor.rgb*=mix(.72,1.15,gn(vRaw*70.));if(!gl_FrontFacing)diffuseColor.rgb=vec3(.12,.008,.008);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.012,.01),gEdge*.7);`
 :`if(tornN>0||gHalf){if(!gl_FrontFacing)diffuseColor.rgb=diffuseColor.rgb*.2+vec3(.012,.002,.002);else{diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.008,.006),clamp(gSoak,0.,1.)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.02,.014),gEdge*.85);}}`}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.24,clamp(max(gEdge,gSoak),0.,1.));')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-clamp(max(gEdge,gSoak),0.,1.);');
  dress(s,meat?null:material.userData.surface);
 };
 m.customProgramCacheKey=()=>'torn '+layer+' '+material.userData.surface;m.userData.torn={material,holes,layer};return m;
}

const NEAR={handL:'foreL',handR:'foreR',footL:'shinL',footR:'shinR'},ray=new T.Raycaster;
/** Closest point of a bone (0..1) to a blade. */
function along(bone,blade){
 const [r,s]=bone,[p,q]=blade,u=q.clone().sub(p),v=s.clone().sub(r),w=p.clone().sub(r),a=u.dot(u),b=u.dot(v),c=v.dot(v),d=u.dot(w),e=v.dot(w),D=a*c-b*b;
 const x=D>1e-9?clamp((b*e-c*d)/D,0,1):0;return clamp((b*x+e)/(c||1),0,1);
}
/** Trunk and arm overlap at the shoulder: a hole in one shows the whole skin of the other. So both are opened, at the same place. */
function pair(actor,o,hole){
 const m=o.m,at=whereIs({part:o,hole}),Q=SCALE*actor.a.size;if(o.i!==0&&o.i!==3&&o.i!==4)return;
 hole.twins??=actor.meshes.filter(q=>q!==o&&q.layer==='skin'&&q.m.visible&&(o.i===0?q.i===3||q.i===4:q.i===0)).map(part=>({part,hole:null}));
 for(const t of hole.twins){
  const w=t.part.m;w.updateMatrixWorld(true);const spot=w.worldToLocal(at.point.clone()),s=w.scale,near=at.point.distanceTo(bone(actor.a,o.i===0?t.part.i:o.i));
  if(!t.hole&&near>.19*Q)continue;const turn=w.quaternion.clone().invert().multiply(m.quaternion),h=t.hole??{};
  Object.assign(h,{at:V(spot.x*s.x,spot.y,spot.z*s.z),along:hole.along.clone().applyQuaternion(turn),out:hole.out.clone().applyQuaternion(turn),long:hole.long,wide:hole.wide,curve:hole.curve});
  if(t.hole)t.part.holes.send();else{t.hole=h;t.part.holes.add(h)}
 }
}
/** A hit on the shoulder: from above and in front, down to the joint, through whichever layer is on top. */
function shoulder(actor,hit,k){
 const a=actor.a,Q=SCALE*a.size,mid=bone(a,1).lerp(bone(a,k),.72),from=hit.way.clone().negate().add(V(0,hit.stab?0:.75,0)).normalize(),list=actor.meshes.filter(o=>o.layer==='skin'&&o.m.visible&&(o.i===0||o.i===k));
 ray.set(mid.clone().addScaledVector(from,.5*Q),from.clone().negate());ray.far=.5*Q;let best=null;for(const o of list){o.m.updateMatrixWorld(true);const t=ray.intersectObject(o.m,false)[0];if(t&&(!best||t.distance<best.t.distance))best={o,t}}
 if(!best)return null;const {o,t}=best,m=o.m,s=m.scale,l=m.worldToLocal(t.point.clone()),spin=m.quaternion.clone().invert(),out=from.clone().applyQuaternion(spin),cut=hit.swing.clone().applyQuaternion(spin);
 cut.addScaledVector(out,-cut.dot(out));if(cut.lengthSq()<.01)cut.set(1,0,0).addScaledVector(out,-out.x);cut.normalize();
 const grow=clamp(.55+hit.force/48,.6,1.3),[long,wide]=MARKS[hit.stab?'stab':hit.kind],hole={at:V(l.x*s.x,l.y,l.z*s.z),along:cut,long:Math.min(.12,long*grow)*a.size,wide:Math.min(.075,wide*grow*1.15)*a.size,out,curve:.45};
 o.holes.add(hole);pair(actor,o,hole);return {point:t.point,out:from,hole,part:o};
}
const limb=(a,i)=>a.meshes.find(o=>o.i===i&&o.layer==='skin');
/** A point that came out again on the far side. @returns like wound() */
export function exit(actor,blade,wide=1){
 const o=limb(actor,0),m=o.m,s=m.scale,way=blade[1].clone().sub(blade[0]).normalize();m.updateMatrixWorld(true);ray.set(blade[1],way.clone().negate());ray.far=blade[1].distanceTo(blade[0]);
 const t=ray.intersectObject(m,false)[0];if(!t)return null;const l=m.worldToLocal(t.point.clone()),out=V(l.x,0,l.z).normalize();if(out.clone().applyQuaternion(m.quaternion).dot(way)<.2)return null;
 const hole={at:V(l.x*s.x,l.y,l.z*s.z),along:V(0,1,0),long:.040*wide,wide:.034*wide,out,curve:.3};o.holes.add(hole);return {point:t.point,out:out.clone().applyQuaternion(m.quaternion),hole,part:o};
}
/** The blade works in the wound: it gets wider and longer, mostly towards `way` (world). */
export function widen(mark,way,by){
 const {part,hole}=mark,d=way.clone().applyQuaternion(part.m.quaternion.clone().invert());d.addScaledVector(hole.out,-d.dot(hole.out));
 if(d.lengthSq()>.02){d.normalize();if(d.dot(hole.along)<0)d.negate();hole.along.lerp(d,.6).addScaledVector(hole.out,-hole.along.dot(hole.out)).normalize()}
 hole.long=Math.min(.20,hole.long+.016*by);hole.wide=Math.min(.075,hole.wide+.007*by);part.holes.send();
}
/** Open the skin where a blow landed. hit: {id, force, blade:[grip,end], way, swing, kind}. @returns {point, out} on the surface in the world, or null. */
export function wound(actor,hit,{deadly=false}={}){
 if(hit.id.startsWith('shoulder')){const k=hit.id==='shoulderL'?3:4;return shoulder(actor,hit,k)}
 const spec=PARTS.find(p=>p[0]===(NEAR[hit.id]??hit.id));let [id,,i,j]=spec;
 const o=actor.meshes.find(o=>o.i===i&&o.j===j&&o.layer==='skin');if(!o?.m.visible)return null;
 const m=o.m,Q=SCALE*actor.a.size,head=id==='head',trunk=id==='torso';m.updateMatrixWorld(true);
 const at=f=>m.localToWorld(V(0,f,0)),fraction=NEAR[hit.id]?.84:head?0:along([at(0),at(1)],hit.blade),y=head?clamp(along([at(-.1),at(.13)],hit.blade)*.16-.06,-.05,.09):clamp(fraction,trunk?.1:.14,trunk?.94:.86);
 // In from the side the blow came from, straight towards the bone.
 const spin=m.quaternion.clone().invert(),out=hit.way.clone().negate().applyQuaternion(spin).setY(0);if(out.lengthSq()<.02)out.set(0,0,1);out.normalize();
 const turned=out.clone().applyQuaternion(m.quaternion),middle=at(y);ray.set(middle.clone().addScaledVector(turned,.5*Q),turned.clone().negate());ray.far=.5*Q;
 const near=head?.15*Q:trunk?.24*Q:.14*Q,touch=ray.intersectObject(m,false).find(h=>h.point.distanceTo(middle)<near);if(!touch)return null;
 const local=m.worldToLocal(touch.point.clone()),s=m.scale,raw=V(local.x*s.x,local.y,local.z*s.z);
 const cut=hit.swing.clone().applyQuaternion(spin);cut.addScaledVector(out,-cut.dot(out));if(cut.lengthSq()<.01)cut.set(out.z,.4,-out.x);cut.normalize();
 const fit=FIT[head?'head':trunk?'trunk':'limb'],grow=clamp(.55+hit.force/48,.6,1.3)*(deadly?1.25:1),[long,wide]=MARKS[hit.stab?'stab':hit.kind];
 const hole={at:raw,along:cut,long:Math.min(fit[0],long*grow)*actor.a.size,wide:Math.min(fit[1],wide*grow)*actor.a.size,out,curve:fit[2]};o.holes.add(hole);if(trunk||i===3||i===4)pair(actor,o,hole);
 return {point:touch.point,out:turned,hole,part:o};
}
/** Where a wound is in the world now, and which way it faces. */
export function whereIs({part:{m},hole}){
 return {point:V(hole.at.x/m.scale.x,hole.at.y,hole.at.z/m.scale.z).multiply(m.scale).applyQuaternion(m.quaternion).add(m.position),out:hole.out.clone().applyQuaternion(m.quaternion)};
}
/** A blade that is still going through the body draws the cut on, from where it went in to where it is now.
 * Call every step after a hit. cut: {actor, hit, marks:Map} keeps what this blow has opened so far. @returns where it cuts now, or null */
export function draw(cut,blade){
 const {actor,hit,marks}=cut,[grip,end]=blade;if(hit.kind==='mace')return null;
 // A sword cuts where it enters the body, an axe where its edge is.
 const sword=hit.kind==='sword',from=sword?grip.clone():end.clone().addScaledVector(hit.way,-.5),line=end.clone().sub(from),Q=SCALE*actor.a.size;let found=null;
 const struck=PARTS.find(p=>p[0]===(NEAR[hit.id]??hit.id));
 for(const o of actor.meshes){
  const trunk=o.i===0;if(o.layer!=='skin'||!o.m.visible||!trunk&&!(o.i===struck[2]&&o.j===struck[3])&&o.i!==3&&o.i!==4)continue;
  const m=o.m,s=m.scale;m.updateMatrixWorld(true);ray.set(from,line.clone().normalize());ray.far=line.length();let touch=ray.intersectObject(m,false)[0];if(!touch)continue;
  // A fast axe may be past the body already and meet it from behind: the cut still belongs on the side of whoever holds it.
  const near=grip.clone().sub(m.localToWorld(V(0,m.worldToLocal(touch.point.clone()).y,0))).setY(0).normalize(),face=touch.point.clone().sub(m.position).setY(0);
  if(face.dot(near)<0){ray.set(touch.point.clone().addScaledVector(near,.8*Q),near.clone().negate());ray.far=.8*Q;touch=ray.intersectObject(m,false)[0]??touch}
  const l=m.worldToLocal(touch.point.clone()),at=V(l.x*s.x,l.y,l.z*s.z),fit=FIT[trunk?'trunk':o.j===2?'head':'limb'],size=actor.a.size;
  const out=V(l.x,0,l.z);if(out.lengthSq()<1e-6)out.set(0,0,1);out.normalize();
  let k=marks.get(o);
  if(!k){ // the blade has gone on to another part
   const along=hit.swing.clone().applyQuaternion(m.quaternion.clone().invert());along.addScaledVector(out,-along.dot(out)).normalize();
   const hole={at:at.clone(),along,long:.03*Q,wide:Math.min(fit[1],MARKS[hit.kind][1]*clamp(.6+hit.force/60,.65,1.15))*size,out:out.clone(),curve:fit[2]};
   if([...marks.values()].some(q=>q.hole.twins?.some(t=>t.part===o&&t.hole)))continue;marks.set(o,k={first:at.clone(),out:out.clone(),hole,part:o});o.holes.add(hole);pair(actor,o,hole);
  }else if(o.holes.list.includes(k.hole)){
   const h=k.hole,d=at.clone().sub(k.first);d.y*=s.y;const n=d.length();
   if(n/2+.03>h.long&&n<2*fit[0]*size){
    k.out.add(out);h.along.copy(d).divideScalar(n);h.at.copy(k.first).add(at).multiplyScalar(.5);h.long=n/2+.03;h.out.copy(k.out).addScaledVector(h.along,-k.out.dot(h.along)).normalize();o.holes.send();pair(actor,o,h);
   }
  }
  if(!found||trunk)found={point:touch.point.clone(),out:out.applyQuaternion(m.quaternion),mark:k};
 }
 return found;
}
