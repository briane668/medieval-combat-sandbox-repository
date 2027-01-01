import * as T from 'three';
import {SCALE} from './castle/pose.js';
import {limpMesh,halfJoints,bone,V} from './models.js';
import {torn,whereIs,Holes} from './torn.js';

// A body in two, and what falls out of it. Only draws: duel.js and ragdoll.js decide where the halves go.
const rnd=(a,b)=>a+Math.random()*(b-a),UP=V(0,1,0),H=1/120,MAX=340;
const hash=(x,y,z)=>{const q=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5;return q-Math.floor(q)},C=h=>new T.Color(h);
const FAT=C(0xc9a06c),FLESH=C(0x8e1713),DEEP=C(0x3a0706),BONE=C(0xa98d6c),GUT=[0xb0625a,0x9c4d4a,0xbd7466].map(C);
/** Where a plane goes through a mesh: the outline as [angle -> radius] round its middle, in metres of the part. */
function outline(geometry,s,n,d,u,v){
 const p=geometry.attributes.position,ix=geometry.index,count=ix?ix.count:p.count,at=i=>{const k=ix?ix.getX(i):i;return V(p.getX(k)*s.x,p.getY(k)*s.y,p.getZ(k)*s.z)},hits=[];
 for(let i=0;i<count;i+=3){const t=[at(i),at(i+1),at(i+2)],h=t.map(q=>q.dot(n)-d);for(let k=0;k<3;k++){const m=(k+1)%3;if(h[k]*h[m]<0){const q=t[k].clone().lerp(t[m],h[k]/(h[k]-h[m]));hits.push([q.dot(u),q.dot(v)])}}}
 if(hits.length<6)return null;const mid=[0,1].map(k=>(Math.min(...hits.map(q=>q[k]))+Math.max(...hits.map(q=>q[k])))/2),N=36,r=new Array(N).fill(0);
 for(const q of hits){const x=q[0]-mid[0],y=q[1]-mid[1],k=Math.floor((Math.atan2(y,x)/Math.PI/2+1)*N)%N;r[k]=Math.max(r[k],Math.hypot(x,y))}
 for(let turn=0;turn<N;turn++)for(let k=0;k<N;k++)if(!r[k]){const a=r[(k+1)%N],b=r[(k+N-1)%N];if(a&&b)r[k]=(a+b)/2;else if(a||b)r[k]=(a||b)*.98}
 return {mid,r,N};
}
/** The cut face: hide and fat outside, then muscle, then a wet hollow with what belongs there. head: bone and brain instead. */
export function face(geometry,s,n,d,{head=false,length=false}={}){
 const u=Math.abs(n.x)>.9?V(0,0,1):V(1,0,0).addScaledVector(n,-n.x).normalize(),v=V().crossVectors(n,u),o=outline(geometry,s,n,d,u,v);if(!o)return null;
 const pos=[],col=[],put=(p,c)=>{pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b)},{mid,r,N}=o,base=n.clone().multiplyScalar(d).addScaledVector(u,mid[0]).addScaledVector(v,mid[1]);
 const rings=head?[[1,0,C(0x4a1a12)],[.93,0,FLESH],[.90,.003,BONE],[.80,.003,BONE],[.79,-.004,DEEP],[.74,.006,C(0xa85a55)],[.45,.014,C(0xb96a62)],[0,.016,C(0x9c4540)]]:[[1,0,C(0x54150f)],[.965,.001,FAT],[.90,.004,FAT],[.885,.002,FLESH],[.70,.007,FLESH],[.62,-.004,C(0x6b100d)],[.56,-.030,DEEP],[.3,-.045,DEEP],[0,-.048,DEEP]];
 const point=(i,k)=>{const a=(k+.5)/N*Math.PI*2,[q,h]=rings[i],rag=1+(hash(k%N,i,3)-.5)*(i&&i<rings.length-1?.07:0),z=h+(i?(hash(i,k%N,7)-.5)*.009:0);return base.clone().addScaledVector(u,Math.cos(a)*r[k%N]*q*rag).addScaledVector(v,Math.sin(a)*r[k%N]*q*rag).addScaledVector(n,-z)}; // the face looks away from the half that is left (-n)
 for(let i=0;i<rings.length-1;i++)for(let k=0;k<N;k++){const c=(a,b)=>rings[a][2].clone().multiplyScalar(.72+.5*hash(a*7,b%N,1)),q=[[i,k],[i+1,k],[i+1,k+1],[i,k],[i+1,k+1],[i,k+1]];for(const [a,b] of q)put(point(a,b),c(a,b))}
 const lump=(x,y,h,size,color,stretch=[1,1,1],turn=0)=>{const g=new T.IcosahedronGeometry(1,2),q=g.attributes.position;for(let i=0;i<q.count;i++){const w=V(q.getX(i)*stretch[0],q.getY(i)*stretch[1],q.getZ(i)*stretch[2]).multiplyScalar(size);w.applyAxisAngle(V(0,0,1),turn);put(base.clone().addScaledVector(u,x+w.x).addScaledVector(v,y+w.y).addScaledVector(n,-(h+w.z)),color.clone().multiplyScalar(.72+.45*hash(i,x*90,y*90)))}};
 const R=Math.min(...r),back=v.z<0?1:-1; // where the spine is
 if(!head&&!length){ // across: the spine behind, coils of gut in the hollow
  const x=-(n.x*d)/(u.x||1)-mid[0],y=back*r[back>0?N/4|0:N*3/4|0]*.56,bone=C(0xa98a68);lump(x,y,-.004,.024,bone,[1.1,.85,.8]);for(const s of [-1,1])lump(x+s*.026,y+back*.008,-.006,.011,bone,[1.5,.7,.8],s*.5);lump(x,y+back*.020,-.004,.011,bone,[.6,1.5,.8]);lump(x,y,.014,.011,C(0x6a1a14),[1.3,1,.4]);
  for(let i=0;i<9;i++){const a=i*2.4,q=R*(.12+.045*i);lump(Math.cos(a)*q*1.25,Math.sin(a)*q*.8,-.014+rnd(0,.012),.026,GUT[i%3],[1.5,.95,.95],a+1.2)}
 }else if(!head){ // lengthwise (u: forward, v: along the trunk): spine, cut ribs, lung, liver, gut
  const top=Math.max(r[N/4|0],r[N*3/4|0]),to=n.y||v.y<0?-1:1;for(let i=0;i<15;i++){const y=(i/14-.5)*1.72*top;lump(-.56*r[N/2]*(1-.25*Math.abs(i/14-.5)),y,-.002,.020,i%2?BONE:C(0x7d3a2c),[1.2,1.25,.7])}
  for(let i=0;i<7;i++){const y=to*top*(.10+.10*i);lump(r[0]*.62,y,-.001,.011,BONE,[1.5,.75,.7])}
  lump(.02,to*top*.48,-.022,.062,C(0x8a3238),[.75,1.5,.5]);lump(.02,to*top*.05,-.02,.058,C(0x5d1416),[1.15,.75,.5]);lump(.035,to*top*.27,-.008,.03,C(0x7a1513),[.9,1.15,.7]);
  for(let i=0;i<10;i++)lump(rnd(-.03,.05),-to*top*(.14+.055*i),-.012+rnd(0,.01),.025,GUT[i%3],[1.5,.95,.9],i*1.3);
 }
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 const N3=g.attributes.normal,sum=new Map,key=i=>[0,1,2].map(k=>Math.round(pos[i*3+k]*2e4)).join();for(let i=0;i<N3.count;i++){const k=key(i),w=sum.get(k)??V();sum.set(k,w.add(V().fromBufferAttribute(N3,i)))}for(let i=0;i<N3.count;i++){const w=sum.get(key(i)).clone().normalize();N3.setXYZ(i,w.x,w.y,w.z)}return g;
}
/** A string of gut: points on links, one end or both held by something. */
class Gut{
 constructor(at,n,way,holds,thick=1){this.p=Array.from({length:n},(_,i)=>at.clone().addScaledVector(way,.002*i).add(V(rnd(-.03,.03),rnd(-.02,.02),rnd(-.03,.03))));this.q=this.p.map(p=>p.clone().addScaledVector(way,-rnd(.6,1.5)*H).add(V(rnd(-1,1),rnd(-1,.4),rnd(-1,1)).multiplyScalar(.5*H)));this.holds=holds;this.r=.0185*thick;this.link=.021*thick;this.color=GUT[Math.floor(rnd(0,3))].clone().multiplyScalar(rnd(.8,1.15));this.still=0}
 step(){
  const {p,q,holds,r}=this,ends=holds.map(f=>f?.()??null);if(ends[0]&&ends[1]&&ends[0].distanceTo(ends[1])>p.length*this.link*1.35)this.holds[Math.random()<.5?0:1]=null;
  if(this.still>90&&!ends.some(Boolean))return;let move=0;
  for(let i=0;i<p.length;i++){const a=p[i],b=q[i],was=a.clone(),low=a.y<r*1.05,k=low?.80:.993;a.x+=(a.x-b.x)*k;a.z+=(a.z-b.z)*k;a.y+=(a.y-b.y)*.993-10*H*H;b.copy(was)}
  for(let n=0;n<6;n++){if(ends[0]&&this.holds[0])p[0].copy(ends[0]);if(ends[1]&&this.holds[1])p.at(-1).copy(ends[1]);
   for(let i=1;i<p.length;i++){const d=p[i].clone().sub(p[i-1]),l=d.length()||1e-5;d.multiplyScalar((l-this.link)/l*.5);p[i-1].add(d);p[i].sub(d)}
   for(const a of p)if(a.y<r*.8)a.y=r*.8}
  for(let i=0;i<p.length;i++)move=Math.max(move,p[i].distanceTo(q[i]));this.still=move<.0006?this.still+1:0;
 }
}
export class Rend{
 constructor(scene,gore){
  this.scene=scene;this.gore=gore;this.halves=[];this.guts=[];this.lumps=[];
  const g=new T.IcosahedronGeometry(1,2);this.beads=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.24}),MAX);this.beads.setColorAt(0,GUT[0]);this.beads.count=0;this.beads.castShadow=true;this.beads.frustumCulled=false;scene.add(this.beads);
  this.look=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,side:T.DoubleSide});
  const first=new T.Mesh(new T.PlaneGeometry(.01,.01).setAttribute('color',new T.Float32BufferAttribute(12,3)),this.look);first.visible=false;scene.add(first); // known to the renderer from the start
 }
 reset(){for(const h of this.halves){this.scene.remove(h.group);for(const f of h.faces){this.scene.remove(f.m);f.m.geometry.dispose()}}this.halves=[];this.guts=[];this.lumps=[];this.beads.count=0}
 /** Out of a wound it hangs, by one end. */
 spill(mark,way,n=1){for(let i=0;i<n;i++){const at=()=>{const w=whereIs(mark);return mark.part.m.visible?w.point.addScaledVector(w.out,-.01):null},p=at();if(p)this.guts.push(new Gut(p,Math.round(rnd(18,26)),way.clone().multiplyScalar(.9),[at,null],.9))}this.trim()}
 trim(){while(this.guts.reduce((n,g)=>n+g.p.length,0)+this.lumps.length>MAX)this.guts.shift()}
 /** e: the 'halved' event. */
 part(e){
  const {half,piece}=e,who=e.who,a=who.actor.a,q=SCALE*a.size,group=new T.Group,own=[],waist=half.mode==='waist',shared=new Map;this.scene.add(group);
  const wet=envOf(who.actor);if(wet)this.look.envMap=wet,this.look.envMapIntensity=.6;
  for(const o of piece.taken){
   let material=o.m.material,holes=o.holes;
   if(o.open){const t=material.userData.torn;holes=shared.get(o.i+'-'+o.j);if(!holes){holes=new Holes(-1);for(const w of o.tears??[])holes.add(w);holes.halve(half.n.clone().negate(),o.i===0?-half.d:0);shared.set(o.i+'-'+o.j,holes)}material=torn(t.material,holes,t.layer)}
   if(o.layer==='flesh'&&!holes?.list.length)continue;
   const m=new T.Mesh(o.m.geometry,material);m.castShadow=m.receiveShadow=true;group.add(m);own.push({...o,m,holes,roll:null});
  }
  const faces=[];for(const key of waist?['trunk']:['trunk','head']){
   const pick=o=>key==='trunk'?o.i===0&&o.layer==='skin':o.j===2&&o.layer==='skin',mine=who.actor.meshes.find(pick),other=own.find(pick);if(!mine?.m||!other||key==='head'&&who.wounds.beheaded)continue;
   const k=q*mine.scale,s=key==='trunk'?V(k,half.long,k):V(k,k,k);
   [mine,other].forEach((o,i)=>{const g=face(o.m.geometry,s,i?half.n.clone().negate():half.n,(key==='trunk'?half.d:0)*(i?-1:1),{head:key==='head',length:!waist});if(!g)return;const m=new T.Mesh(g,this.look);m.castShadow=true;m.receiveShadow=true;this.scene.add(m);g.computeBoundingSphere();faces.push({m,o,side:i,mid:g.boundingSphere.center.clone(),n:half.n.clone().multiplyScalar(i?1:-1),key})});
  }
  const h={group,own,faces,piece,who,half,was:piece.doll.p.slice(),age:0,pooled:[false,false],drip:0,smear:0};this.halves.push(h);this.place(h,1);
  const mouth=side=>{const f=faces.find(f=>f.side===side&&f.key==='trunk');return f?()=>this.out(f,V(rnd(0,0),0,0)).at:null},spot=V(e.point.x,e.point.y,e.point.z),way=e.way.clone().setY(0);
  const from=(mouth(1)?.()??spot),n=waist?6:6;for(let i=0;i<n;i++)this.guts.push(new Gut(from,Math.round(rnd(22,34)),way.clone().multiplyScalar(rnd(.2,1.2)).add(V(rnd(-.5,.5),rnd(0,.6),rnd(-.5,.5))),i===0?[mouth(0),mouth(1)]:i%2?[mouth(1),null]:[mouth(0),null]));
  for(const [size,stretch,color] of [[.055,[1.5,.7,1],0x5a1214],[.040,[1,1.3,.8],0xa9635a],[.026,[1,1.5,.8],0x6e1a1c],[.026,[1,1.5,.8],0x6e1a1c],[.034,[1,1.2,.9],0x7d1614]])this.lumps.push({p:from.clone(),v:way.clone().multiplyScalar(rnd(.3,1.6)).add(V(rnd(-.9,.9),rnd(.4,1.6),rnd(-.9,.9))),size,stretch,color:C(color),q:new T.Quaternion().random()});this.trim();
  const g=this.gore;for(let i=0;i<3;i++)g.spray(from,V(rnd(-.6,.6),.7,rnd(-.6,.6)).addScaledVector(way,.6),50,3,1.1,1.2);g.spray(from,UP,40,3.4,.9,1.1);
 }
 /** Middle of a cut face and the way it looks, in the world. */
 out(f,off){const m=f.m;return {at:f.mid.clone().add(off).applyQuaternion(m.quaternion).add(m.position),way:f.n.clone().applyQuaternion(m.quaternion)}}
 place(h,t){
  const p=h.piece.doll.p,at=k=>V(...[0,1,2].map(i=>h.was[k*3+i]+(p[k*3+i]-h.was[k*3+i])*t)),a=h.who.actor.a,q=SCALE*a.size,far=halfJoints(h.half,1,at),near=halfJoints(h.half,0,k=>bone(a,k));
  for(const o of h.own)limpMesh(o,far.at,q,far.left);
  for(const f of h.faces){if(!f.side)limpMesh({...f.o,m:f.ghost??=new T.Object3D},near.at,q,near.left);const m=f.side?f.o.m:f.ghost;f.m.position.copy(m.position);f.m.quaternion.copy(m.quaternion)}
 }
 mark(){for(const h of this.halves)h.was.set(h.piece.doll.p)}
 step(dt){
  const g=this.gore;
  for(const h of this.halves){
   h.age+=dt;if((h.drip-=dt)<0&&h.age<9){const force=Math.exp(-h.age/1.6);h.drip=.02+h.age*.02;for(const f of h.faces){const {at,way}=this.out(f,V(rnd(-.08,.08),rnd(-.05,.05),rnd(-.05,.05)));g.spray(at,way.add(V(0,.25,0)),force>.25?3:1,.25+1.7*force*(.6+.4*Math.sin(h.age*10)),.15+.35*force,1+.3*force)}}
   h.smear-=dt;[h.who.doll,h.piece.doll].forEach((d,i)=>{const k=i&&h.half.mode==='waist'?3:0,p=d.p;if(!h.pooled[i]&&d.landed&&p[k+1]<.3){h.pooled[i]=true;g.pool(p[k],p[k+2],.55)}if(h.smear<0&&!d.asleep&&p[k+1]<.28&&Math.hypot(p[k]-d.q[k],p[k+2]-d.q[k+2])>.0035)g.stain(p[k]+rnd(-.05,.05),p[k+2]+rnd(-.05,.05),rnd(.06,.13))});if(h.smear<0)h.smear=.03;
  }
  for(const s of this.guts)s.step();
  for(const o of this.lumps){o.v.y-=10*dt;o.p.addScaledVector(o.v,dt);const r=o.size*.75;if(o.p.y<r){if(o.v.y<-.8)g.stain(o.p.x,o.p.z,.12);o.p.y=r;o.v.y*=-.18;o.v.x*=.86;o.v.z*=.86}else o.q.multiply(new T.Quaternion().setFromAxisAngle(UP,dt*3))}
 }
 draw(t){
  for(const h of this.halves)this.place(h,t);let n=0;const M=new T.Matrix4,S=V(),Q=new T.Quaternion,add=(p,q,s,c)=>{if(n<MAX){this.beads.setMatrixAt(n,M.compose(p,q,s));this.beads.setColorAt(n++,c)}};
  for(const s of this.guts)for(let i=0;i<s.p.length;i++){const a=s.p[Math.max(0,i-1)],b=s.p[Math.min(s.p.length-1,i+1)],d=b.clone().sub(a);add(s.p[i],Q.setFromUnitVectors(UP,d.lengthSq()>1e-9?d.normalize():UP),S.set(s.r*(1+.13*Math.sin(i*1.3)),s.link*1.15,s.r*(1+.13*Math.sin(i*1.3))),s.color)}
  for(const o of this.lumps)add(o.p,o.q,S.set(...o.stretch).multiplyScalar(o.size),o.color);
  this.beads.count=n;if(n)this.beads.instanceMatrix.needsUpdate=this.beads.instanceColor.needsUpdate=true;
 }
}
const envOf=actor=>actor.meshes.find(o=>o.m.material.envMap)?.m.material.envMap;
