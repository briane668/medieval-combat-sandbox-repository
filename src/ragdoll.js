import {DEPTH} from './maze.js';
// Falling bodies and severed limbs: 15 joints as points, bones as fixed links (from Castle Builder's react.js, on a flat floor).
export const BONES=[[0,1],[1,2],[1,3],[1,4],[3,4],[0,9],[0,10],[9,10],[3,9],[4,10],[3,10],[4,9],[1,9],[1,10],[3,5],[5,7],[4,6],[6,8],[9,11],[11,13],[10,12],[12,14]];
const SOFT=[[2,3,.25],[2,4,.25]]; // the neck gives a little
const APART=[[9,13,.5],[10,14,.5],[3,7,.25],[4,8,.25],[11,12,.2],[13,14,.16],[1,11,.62],[1,12,.62],[2,0,.6],[5,0,.28],[6,0,.28]];
const RADIUS=[.13,.12,.14,.09,.09,.06,.06,.05,.05,.11,.11,.07,.07,.06,.06],H=1/120,GRAVITY=12;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Move each severed bone's end to the cut, so that the stump is an ordinary shorter bone. */
export function shorten(j,cuts){for(const {bone:[a,b],at,limb} of cuts)if(limb!=='head')for(let i=0;i<3;i++)j[b*3+i]=j[a*3+i]+(j[b*3+i]-j[a*3+i])*at;return j}
/** Joints of the body that are left after the cuts; stump ends stay. */
export function remaining(cuts){const live=new Set(Array(15).keys());for(const c of cuts)for(const k of c.lose)if(k!==c.bone[1]||c.limb==='head')live.delete(k);return live}

/** A body in two. Each half keeps the trunk as one bone: across the waist both end at the cut, lengthwise both keep all of it.
 * own: joints of the half that stays with the fighter, far: of the other one. */
export const HALVES={
 waist:{own:[0,1,2,3,4,5,6,7,8],far:[0,1,9,10,11,12,13,14],ends:[0,1],links:[[[0,3],[0,4]],[]]},
 length:{own:[0,1,2,3,5,7,9,11,13],far:[0,1,2,4,6,8,10,12,14],ends:[],links:[[[0,3]],[[0,4]]]}
};
export class Doll{
 /** velocity(i, [x,y,z]) in m/s. brace: seconds in which the legs still resist. */
 constructor(j,{scale=1,live=new Set(Array(15).keys()),stubs=[],velocity=()=>[0,0,0],brace=0,links=[]}={}){
  this.p=Float64Array.from(j);this.q=Float64Array.from(j);this.scale=scale;this.live=[...live];this.brace=brace;this.time=this.rest=0;this.asleep=false;this.landed=false;
  const on=b=>live.has(b[0])&&live.has(b[1]),whole=b=>!stubs.includes(b[0])&&!stubs.includes(b[1]);
  this.bones=[...BONES,...links].filter(on).map(([a,b])=>[a,b,this.gap(a,b),1]);this.soft=SOFT.filter(on).map(([a,b,k])=>[a,b,this.gap(a,b),k]);
  this.apart=APART.filter(b=>on(b)&&whole(b)).map(([a,b,l])=>[a,b,l*scale,.8]);this.legs=[[9,13],[10,14]].filter(b=>on(b)&&whole(b)).map(([a,b])=>[a,b,this.gap(a,b),.7]);
  for(const i of this.live){const v=velocity(i,[j[i*3],j[i*3+1],j[i*3+2]]);for(let k=0;k<3;k++)this.q[i*3+k]-=v[k]*H}
 }
 gap(a,b){const p=this.p;return Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2])}
 link([a,b,l,k],onlyPush){
  const p=this.p,d=this.gap(a,b)||1e-4;if(onlyPush&&d>=l)return;
  const s=(d-l)/d*.5*k;for(let i=0;i<3;i++){const x=(p[b*3+i]-p[a*3+i])*s;p[a*3+i]+=x;p[b*3+i]-=x}
 }
 /** Every part gets a push. go(i, [x,y,z]) in m/s */
 shove(go){const {p,q}=this;this.asleep=false;this.rest=0;this.time=Math.min(this.time,1);for(const i of this.live){const v=go(i,[p[i*3],p[i*3+1],p[i*3+2]]);for(let k=0;k<3;k++)q[i*3+k]-=v[k]*H}}
 /** What the walls do. Remembers the hardest knock: {point, way (out of the wall), speed}. */
 bound(land){
  const {p,q,scale}=this;
  for(const k of this.live){
   const i=k*3,r=RADIUS[k]*scale*.8,at={x:p[i],z:p[i+2]},low=p[i+1]<-.06;if(low?land.down(at,r)===false:(land.confine(at,r,true),false))continue;
   const x=at.x-p[i],z=at.z-p[i+2],far=Math.hypot(x,z);if(far<1e-5)continue;const n=[x/far,z/far],speed=-((p[i]-q[i])*n[0]+(p[i+2]-q[i+2])*n[1])/H;
   p[i]=at.x;p[i+2]=at.z;if(speed>0){q[i]=p[i]-((p[i]-q[i])*.6);q[i+2]=p[i+2]-((p[i+2]-q[i+2])*.6)}if(!low&&speed>(this.knock?.speed??1.2))this.knock={joint:k,point:[at.x,p[i+1],at.z],way:n,speed};
  }
  // Nailed to where it was driven.
  for(const [k,x,y,z] of this.pins??[])for(const [n,v] of [[0,x],[1,y],[2,z]])p[k*3+n]=q[k*3+n]=v;
 }
 /** One step of 1/120 s. land: the maze it lies in, or nothing for an endless floor. */
 step(land=null){
  if(this.asleep)return;const {p,q}=this;this.time+=H;if(land&&!this.base)this.base=new Float64Array(15);
  for(const n of this.live)for(let k=0;k<3;k++){const i=n*3+k,x=p[i];p[i]+=clamp((x-q[i])*.9975,-.15,.15)-(k===1?GRAVITY*H*H:0);q[i]=x}
  if(land){this.bound(land);for(const k of this.live)this.base[k]=land.over({x:p[k*3],z:p[k*3+2]})?-DEPTH:0}
  const turns=7;
  for(let n=0;n<turns;n++){
   for(const b of this.bones)this.link(b);for(const b of this.soft)this.link(b);for(const b of this.apart)this.link(b,true);
   if(this.time<this.brace)for(const b of this.legs)this.link(b);
   for(const k of this.live){
    const i=k*3,r=RADIUS[k]*this.scale+(land?this.base[k]:0);if(p[i+1]>=r)continue;
    if(n===0&&q[i+1]-p[i+1]>.012)this.landed=true;p[i+1]=r;
    if(n===turns-1){q[i]+=(p[i]-q[i])*.21;q[i+2]+=(p[i+2]-q[i+2])*.21;q[i+1]=r}
   }
  }
  for(const [k,x,y,z] of this.pins??[]){p[k*3]=q[k*3]=x;p[k*3+1]=q[k*3+1]=y;p[k*3+2]=q[k*3+2]=z}
  let move=0;for(const k of this.live)for(let i=k*3;i<k*3+3;i++)move=Math.max(move,Math.abs(p[i]-q[i]));
  this.rest=move<.0006?this.rest+1:0;if(this.rest>50||this.time>8)this.asleep=true;
 }
}
