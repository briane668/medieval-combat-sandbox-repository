import * as T from 'three';
import {SCALE} from './castle/pose.js';
import {PARTS} from './physics.js';

// Open wounds: every blow cuts a hole into skin, cloth and plate, and shows what is underneath.
// A wound belongs to a bone. All meshes on that bone share its list and leave out the pixels inside (after Castle Builder's flesh.js).
// x and z are metres across the bone, y is a fraction along it, so wounds follow every movement, also on a severed limb.
const MOST=5,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Half length and half width in metres, by weapon. */
const MARKS={sword:[.17,.050],axe:[.11,.072],mace:[.035,.088]};
/** How much of a hole each layer loses: less and less further in, so the layers show at the rim. */
export const LAYERS={skin:1,plate:.86,flesh:.56};
/** Longest and widest that fits: trunk, head, limbs. */
const FIT={trunk:[.2,.12],head:[.10,.066],limb:[.075,.054]};

export class Holes{
 /** down: which way along the bone blood runs, -1 for trunk and head (their bones point up). */
 constructor(down=1){this.down=down;this.list=[];this.uniforms={tears:{value:Array.from({length:MOST*2},()=>new T.Vector4)},tornN:{value:0},tornDown:{value:down}}}
 /** w: {at:Vector3, along:Vector3, long, wide} */
 add(w){const size=q=>q.long+q.wide;if(this.list.length>=MOST)this.list.splice(this.list.reduce((b,q,i,L)=>size(q)<size(L[b])?i:b,0),1);this.list.push(w);this.send()}
 send(){this.list.forEach((w,i)=>{this.uniforms.tears.value[i*2].set(w.at.x,w.at.y,w.at.z,w.long);this.uniforms.tears.value[i*2+1].set(w.along.x,w.along.y,w.along.z,w.wide)});this.uniforms.tornN.value=this.list.length}
 clear(){this.list.length=0;this.send()}
 /** The bone is cut at `t`: wounds above stay, the others go with the piece. */
 split(t){
  const near=[],far=new Holes(this.down);for(const w of this.list)(w.at.y<t?near:far.list).push({...w,at:V(w.at.x,w.at.y<t?w.at.y/t:(w.at.y-t)/(1-t),w.at.z)});
  this.list=near;this.send();far.send();return far;
 }
}

const NOISE=`float gh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** A copy of a material that opens where `holes` says. */
export function torn(material,holes,layer='skin'){
 const m=material.clone(),meat=layer==='flesh',depth=LAYERS[layer].toFixed(3);m.side=T.DoubleSide;m.shadowSide=T.BackSide;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,holes.uniforms);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRaw;varying float vLong;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 tornScale=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vRaw=position*tornScale;vLong=tornScale.y;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRaw;varying float vLong;uniform vec4 tears[${MOST*2}];uniform int tornN;uniform float tornDown;
${NOISE}`).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
float gEdge=0.,gSoak=0.;
if(tornN>0){float rag=(gn(vRaw*38.)-.5)*.55+(gn(vRaw*105.)-.5)*.28;
for(int i=0;i<${MOST};i++){if(i>=tornN)break;vec4 A=tears[i*2],B=tears[i*2+1];
vec3 q=vRaw-vec3(A.x,A.y*vLong,A.z);float s=clamp(dot(q,B.xyz),-A.w,A.w),k=s/A.w,d=length(q-B.xyz*s),w=B.w*(1.-.8*k*k),e=d/(w*${depth})+rag;
if(e<1.)discard;gEdge=max(gEdge,1.-smoothstep(1.,1.45,e));
float y=q.y*tornDown,run=length(vec2(length(q.xz),y>0.?y*.42:y*1.6));
gSoak=max(gSoak,(1.-smoothstep(w*.9,w*1.5+.085,min(d,run)))*(.5+.8*gn(vRaw*vec3(46.,9.,46.))));}}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
${meat?`diffuseColor.rgb*=mix(.72,1.15,gn(vRaw*70.));if(!gl_FrontFacing)diffuseColor.rgb=vec3(.12,.008,.008);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.012,.01),gEdge*.7);`
 :`if(tornN>0){if(!gl_FrontFacing)diffuseColor.rgb=diffuseColor.rgb*.2+vec3(.012,.002,.002);else{diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.008,.006),clamp(gSoak,0.,1.)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.02,.014),gEdge*.85);}}`}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.24,clamp(max(gEdge,gSoak),0.,1.));')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-clamp(max(gEdge,gSoak),0.,1.);');
 };
 m.customProgramCacheKey=()=>'torn '+layer;m.userData.torn={material,holes,layer};return m;
}

const NEAR={handL:'foreL',handR:'foreR',footL:'shinL',footR:'shinR'},ray=new T.Raycaster;
/** Closest point of a bone (0..1) to a blade. */
function along(bone,blade){
 const [r,s]=bone,[p,q]=blade,u=q.clone().sub(p),v=s.clone().sub(r),w=p.clone().sub(r),a=u.dot(u),b=u.dot(v),c=v.dot(v),d=u.dot(w),e=v.dot(w),D=a*c-b*b;
 const x=D>1e-9?clamp((b*e-c*d)/D,0,1):0;return clamp((b*x+e)/(c||1),0,1);
}
/** Open the skin where a blow landed. hit: {id, force, blade:[grip,end], way, swing, kind}. @returns {point, out} on the surface in the world, or null. */
export function wound(actor,hit,{deadly=false}={}){
 const spec=PARTS.find(p=>p[0]===(NEAR[hit.id]??hit.id));let [id,,i,j]=spec;
 const o=actor.meshes.find(o=>o.i===i&&o.j===j&&o.layer==='skin');if(!o?.m.visible)return null;
 const m=o.m,Q=SCALE*actor.a.size,head=id==='head',trunk=id==='torso';m.updateMatrixWorld(true);
 const at=f=>m.localToWorld(V(0,f,0)),fraction=NEAR[hit.id]?.84:head?0:along([at(0),at(1)],hit.blade),y=head?clamp(along([at(-.1),at(.13)],hit.blade)*.16-.06,-.05,.09):clamp(fraction,trunk?.22:.14,trunk?.9:.86);
 // In from the side the blow came from, straight towards the bone.
 const spin=m.quaternion.clone().invert(),out=hit.way.clone().negate().applyQuaternion(spin).setY(0);if(out.lengthSq()<.02)out.set(0,0,1);out.normalize();
 const turned=out.clone().applyQuaternion(m.quaternion),middle=at(y);ray.set(middle.clone().addScaledVector(turned,.5*Q),turned.clone().negate());ray.far=.5*Q;
 const near=head?.15*Q:trunk?.24*Q:.14*Q,touch=ray.intersectObject(m,false).find(h=>h.point.distanceTo(middle)<near);if(!touch)return null;
 const local=m.worldToLocal(touch.point.clone()),s=m.scale,raw=V(local.x*s.x,local.y,local.z*s.z);
 const cut=hit.swing.clone().applyQuaternion(spin);cut.addScaledVector(out,-cut.dot(out));if(cut.lengthSq()<.01)cut.set(out.z,.4,-out.x);cut.normalize();
 const fit=FIT[head?'head':trunk?'trunk':'limb'],grow=clamp(.55+hit.force/48,.6,1.3)*(deadly?1.25:1),[long,wide]=MARKS[hit.kind];
 o.holes.add({at:raw,along:cut,long:Math.min(fit[0],long*grow)*actor.a.size,wide:Math.min(fit[1],wide*grow)*actor.a.size});
 return {point:touch.point,out:turned};
}
