import * as T from 'three';
// Shared tools for the shapes of plate armour (harness.js), the enemy's gear (hostgear.js) and its creatures (shadow.js).
// Lathes start at the front (+z) and run towards the owner's left (+x).
const {sin,cos,PI,hypot}=Math;
/** Length in metres of one unit of y on a part that is stretched along a bone. */
export const SPAN={torso:.52,arm:.29,leg:.46};
export const hash=n=>{const q=sin(n*127.1)*43758.5;return q-Math.floor(q)};
export const mixAt=P=>y=>{if(y<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(y<=P[i][0]){const [a,u]=P[i-1],[b,v]=P[i];return u+(v-u)*(y-a)/(b-a)}return P.at(-1)[1]};
export function forge({at,tint,box,paint}){
 const WHITE=new T.Color(1,1,1),shade=k=>new T.Color(k,k,k);
 /** A lathe of [radius, y], pushed into shape point by point and coloured by place. */
 const form=(R,n,move,color,a0=0,a1=PI*2)=>{
  const g=new T.LatheGeometry(R.map(([r,y])=>new T.Vector2(r,y)),n,a0,a1),p=g.attributes.position,c=[];
  for(let i=0;i<p.count;i++){
   const v=[p.getX(i),p.getY(i),p.getZ(i)],q=color?color(...v):WHITE;c.push(q.r,q.g,q.b);
   if(move)p.setXYZ(i,...move(...v));
  }
  g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g;
 };
 /** Hard edges instead of a smooth skin. */
 const facet=g=>{const f=g.index?g.toNonIndexed():g.clone();f.computeVertexNormals();return f};
 /** A flat outline of [x, y] with a thickness in z. */
 const slab=(pts,d,color)=>{
  const s=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,-d/2);
  return typeof color==='function'?paint(g,color):tint(g,color);
 };
 const ball=(r,x,y,z,color,sx=1,sy=1,sz=1,n=12)=>tint(at(new T.SphereGeometry(r,n,Math.ceil(n*.66)).scale(sx,sy,sz),x,y,z),color);
 const point=(way,g)=>g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...way).normalize()));
 /** A spike standing on `foot`. tall: undoes the stretching of the part along y, see SPAN. */
 const spike=(foot,way,length,r,color,tall=1,n=6)=>tint(point(way,new T.ConeGeometry(r,length,n).translate(0,length*.42,0)).scale(1,1/tall,1).translate(...foot),color);
 /** Something round and bent: horns, tails, ribs, braids. radii run along it. */
 const tube=(pts,radii,color,n=10,steps=pts.length*4,tall=1)=>{
  const line=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),F=line.computeFrenetFrames(steps),r=mixAt(radii.map((v,i)=>[i/(radii.length-1),v])),P=[],I=[];
  for(let i=0;i<=steps;i++){
   const c=line.getPoint(i/steps),k=Math.max(.0004,r(i/steps));
   for(let j=0;j<n;j++){const a=j/n*PI*2,q=c.clone().addScaledVector(F.normals[i],cos(a)*k).addScaledVector(F.binormals[i],sin(a)*k);P.push(q.x,q.y/tall,q.z)}
   if(i)for(let j=0;j<n;j++){const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;I.push(a,b,a+n,b,b+n,a+n)}
  }
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  return typeof color==='function'?paint(g,color):tint(g,color);
 };
 /** Lay an ornament drawn in the x-y plane onto the front (or back) of another shape. */
 const press=(g,onto,lift=.002,front=1)=>{
  const body=new T.Mesh(onto,new T.MeshBasicMaterial({side:T.DoubleSide})),ray=new T.Raycaster,p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   ray.set(new T.Vector3(p.getX(i),p.getY(i),front),new T.Vector3(0,0,-front));
   const z=ray.intersectObject(body,false)[0]?.point.z;
   p.setZ(i,(z??front*.1)+front*lift+p.getZ(i));
  }
  g.computeVertexNormals();return g;
 };
 /** Tufts round an opening: [angle, y] -> [x, y, z]. */
 const fur=(count,place,length,r,colors,{tall=1,droop=.35}={})=>Array.from({length:count},(_,i)=>{
  const a=(i+hash(i)*.8)/count*PI*2,[x,y,z]=place(a,i),n=hypot(x,z)||1;
  return spike([x,y,z],[x/n*droop+(hash(i+9)-.5)*.5,-1,z/n*droop],length*(.7+.6*hash(i+3)),r,colors[i%colors.length],tall,4);
 });
 return {form,facet,slab,ball,spike,tube,press,fur,shade};
}
