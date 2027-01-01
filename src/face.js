import * as T from 'three';
// The orc's face can move: a jaw that tears open and a brow that closes over burning eyes.
// It has two expressions only, hate and a roar. Pain drives both; nothing in it ever pleads.
const near=(a,s)=>Math.exp(-a*a/(s*s)),ramp=T.MathUtils.smoothstep;
/** Which vertices hang together, so that a tooth moves as one piece. */
function pieces(p){
 const ids=new Map,up=[],find=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a},of=[];
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*5e4)).join();if(!ids.has(k)){ids.set(k,up.length);up.push(up.length)}of.push(ids.get(k))}
 for(let i=0;i<p.count;i+=3)for(const k of [1,2]){const a=find(of[i]),b=find(of[i+k]);if(a!==b)up[a]=b}
 const boxes=new Map;of.forEach((a,i)=>{const r=find(a);if(!boxes.has(r))boxes.set(r,new T.Box3);boxes.get(r).expandByPoint(new T.Vector3().fromBufferAttribute(p,i))});return i=>boxes.get(find(of[i]));
}
/** A real mouth in place of the flat one: lip, gums, and a throat that gets darker. Its rim follows the curve of the face. */
function maw(g,box){
 const P=g.attributes.position,keep=[];for(let i=0;i<P.count;i+=3){const b=box(i);if(Math.abs(b.max.x-b.min.x-.156)>.003)keep.push(i,i+1,i+2)}
 const rings=[[0,0x050000],[.45,0x0b0101],[.78,0x2a0504],[.93,0x5a1612],[1,0x33100c],[1.16,0x30331f]].map(([r,c])=>[r,new T.Color(c)]),N=28,pos=[],col=[];
 const at=(r,k)=>{const a=k/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a),x=.080*r*Math.sign(c)*Math.abs(c)**.75,y=-.062+.023*r*Math.sign(s)*Math.abs(s)**.8;return [x,y,.1385-2.6*x*x-(r>1?.014:0)]};
 for(let i=0;i<rings.length-1;i++)for(let k=0;k<N;k++)for(const [j,m] of [[i,k],[i+1,k],[i+1,k+1],[i,k],[i+1,k+1],[i,k+1]]){pos.push(...at(rings[j][0],m));col.push(...rings[j][1].toArray())}
 const out=new T.BufferGeometry,n=keep.length+pos.length/3;
 for(const [name,extra] of [['position',pos],['color',col]]){const q=g.attributes[name],a=new Float32Array(n*3);keep.forEach((i,j)=>a.set([q.getX(i),q.getY(i),q.getZ(i)],j*3));a.set(extra,keep.length*3);out.setAttribute(name,new T.BufferAttribute(a,3))}
 out.computeVertexNormals();const old=g.attributes.normal,m=out.attributes.normal;keep.forEach((i,j)=>m.setXYZ(j,old.getX(i),old.getY(i),old.getZ(i)));return {g:out,from:keep.length};
}
const HINGE=[-.02,.0],OPEN=.62;
/** Adds the morph targets 'roar' and 'hate' to a head. */
export function giveFace(source){
 const whole=source.index?source.toNonIndexed():source.clone(),{g,from}=maw(whole,pieces(whole.attributes.position)),p=g.attributes.position,box=pieces(p),roar=new Float32Array(p.count*3),hate=new Float32Array(p.count*3),size=new T.Vector3,mid=new T.Vector3;
 const s=Math.sin(OPEN),c=Math.cos(OPEN);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),b=box(i);b.getSize(size);b.getCenter(mid);const side=Math.sign(mid.x)||1,ax=Math.abs(x);
  const skin=size.y>.2&&size.z>.15,neck=b.min.y<-.2,mouth=i>=from,eye=size.x<.05&&Math.abs(Math.abs(mid.x)-.048)<.006&&Math.abs(mid.y-.017)<.006,tusk=size.y>.1&&mid.z>.12&&Math.abs(Math.abs(mid.x)-.066)<.025;
  // Lower jaw: everything below the line of the mouth swings down about the joint under the ears.
  let w=0;if(!neck)w=skin?ramp(-y,.050,.078)*ramp(z,-.035,.045):mouth?ramp(-y,.058,.070):tusk?1:mid.z>.11&&mid.y<-.066?1:mid.y<-.09&&mid.z>.1?1:0;
  const dy=y-HINGE[0],dz=z-HINGE[1];roar[i*3+1]=w*(dy*c-dz*s-dy);roar[i*3+2]=w*(dz*c+dy*s-dz);
  // Upper lip drawn up off the teeth.
  const lip=(skin||mouth)&&!(mouth&&y<-.062)?near(y+.036,.022)*ramp(z,.06,.1)*near(ax-.045,.045):0;roar[i*3+1]+=lip*.010;
  if(eye){hate[i*3+1]=(mid.y-y)*.5-.004;hate[i*3+2]=.003}
  else if(skin){
   const brow=near(y-.052,.024)*ramp(z,.045,.085)*near(ax-.03,.05),cheek=near(y+.012,.02)*ramp(z,.05,.09)*near(ax-.055,.03);
   hate[i*3]=-Math.sign(x)*brow*.008;hate[i*3+1]=-brow*(.030-.20*Math.max(0,ax-.02)*.6)+cheek*.016+lip*.014;hate[i*3+2]=brow*.016+cheek*.010;
  }else if(mouth&&y>-.062)hate[i*3+1]=.012*near(ax-.045,.045);
 }
 const target=(a,name)=>{const t=new T.Float32BufferAttribute(a,3);t.name=name;return t};g.morphAttributes.position=[target(roar,'roar'),target(hate,'hate')];g.morphTargetsRelative=true;
 // Light follows the moved skin.
 g.morphAttributes.normal=[roar,hate].map(a=>{const m=g.clone();m.morphAttributes={};const q=m.attributes.position;for(let i=0;i<a.length;i++)q.array[i]+=a[i];m.computeVertexNormals();const flat=g.clone();flat.morphAttributes={};flat.computeVertexNormals();const n=m.attributes.normal.array.map((v,i)=>v-flat.attributes.normal.array[i]);return new T.Float32BufferAttribute(n,3)});
 return g;
}
/** Show what a Pain says on the head of an actor, also when the head lies somewhere else. */
export function wear(head,pain){if(!head.m.morphTargetInfluences)return;head.m.morphTargetInfluences[0]=pain.jaw;head.m.morphTargetInfluences[1]=pain.hate;head.holes.uniforms.flare.value=pain.fire}
