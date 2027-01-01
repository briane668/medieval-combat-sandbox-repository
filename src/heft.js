import {Quaternion,Vector3} from 'three';
import {BONES} from './ragdoll.js';
// The weight of a living body. Its joints are masses that muscles hold in the animated pose. A blow puts momentum in
// where it lands; the bones carry it on to shoulders, trunk and hips, the muscles go slack and then catch up again.
// The feet stay where they stand until the body is too far gone, then they step after it.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
//            pelvis neck head shoulders elbows hands hips knees feet
const MASS=[12,12,6,6,6,2.6,2.6,2.2,2.2,7,7,4,4,2,2],TRUNK=[0,1,2,3,4,9,10];
/** Hold: how firmly muscles keep the pose (rad/s). */
const HOLD=[12,11,10,11,11,10,10,9,9,12,12,14,14,26,26];
/** carry: m/s the whole body gets from a blow of force 45, local: what the struck spot gets. turn: how easily a blow off centre spins it. slack: how limp it goes, recover: how fast it is itself again. */
export const HEFT={carry:4.1,local:7.2,turn:8,tilt:1.4,slack:.84,recover:2.9,damp:.42,pass:.07,stride:.15,step:.19};
export class Heft{
 constructor(){this.d=new Float64Array(45);this.v=new Float64Array(45);this.now=null;this.reset()}
 reset(){this.d.fill(0);this.v.fill(0);this.slack=0;this.awake=false;this.blows=[];this.feet=[null,null];this.loose=-1;this.time=9;this.now=null}
 /** point, way: world. force: as in hits, about 5..45. */
 hit(point,way,force){
  if(!this.now)return;const k=clamp(force/45,.12,1)**.5,p=this.now,at=i=>V(p[i*3],p[i*3+1],p[i*3+2]),dir=way.clone().normalize();
  this.awake=true;this.time=0;this.slack=Math.max(this.slack,HEFT.slack*(.45+.55*k));
  // The struck spot goes first.
  let near=0,least=9;for(let i=0;i<15;i++){const far=at(i).distanceTo(point),w=Math.exp(-far/.17);if(far<least){least=far;near=i}for(let n=0;n<3;n++)this.v[i*3+n]+=dir.getComponent(n)*HEFT.local*(i===2?.42:1)*k*w}
  // Then everything that hangs on it: pushed along, and spun when the blow was off centre.
  const mid=at(0).lerp(at(1),.55),r=point.clone().sub(mid),spin=r.cross(dir);spin.x*=HEFT.tilt;spin.z*=HEFT.tilt;spin.y*=HEFT.turn;
  this.blows.push({left:HEFT.pass,go:dir.clone().multiply(V(1,.55,1)).multiplyScalar(HEFT.carry*k),spin:spin.multiplyScalar(HEFT.carry*k)});
  this.loose=near>=11?(near-11)%2:-1;
  for(const s of [0,1])if(s!==this.loose)this.feet[s]??={x:p[(13+s)*3],z:p[(13+s)*3+2],t:-1};
  if(this.loose>=0)this.feet[this.loose]=null;
 }
 /** Hauled along by something that is stuck in it. go: m/s², on everything above the legs. */
 haul(go,dt){if(!this.now)return;this.awake=true;this.time=0;this.slack=Math.max(this.slack,.45);for(const i of [0,1,2,3,4,9,10])for(let n=0;n<3;n++)this.v[i*3+n]+=go.getComponent(n)*dt*(i===2?.5:1)}
 /** j: the animated pose; it is moved to where the body really is. weak 0..1: takes longer to recover. */
 step(j,dt,{weak=0,planted=true}={}){
  if(!this.awake){(this.now??=new Float64Array(45)).set(j);return false}
  const {d,v}=this,was=d.slice();this.time+=dt;this.slack*=Math.exp(-HEFT.recover*(1-.35*weak)*dt);
  const mid=V(j[0],j[1],j[2]).lerp(V(j[3],j[4],j[5]),.55);
  for(const b of this.blows){const s=Math.min(dt,b.left)/HEFT.pass;b.left-=dt;for(let i=0;i<13;i++){const r=V(j[i*3],j[i*3+1],j[i*3+2]).sub(mid),low=i>10?.35:1,u=V().crossVectors(b.spin,r).add(b.go).multiplyScalar(s*low);v[i*3]+=u.x;v[i*3+1]+=u.y;v[i*3+2]+=u.z}}
  this.blows=this.blows.filter(b=>b.left>0);
  for(let i=0;i<15;i++){const w=HOLD[i]*(1-this.slack),c=2*HEFT.damp*HOLD[i]*(1-.5*this.slack);for(let n=i*3;n<i*3+3;n++){v[n]=(v[n]-w*w*d[n]*dt)/(1+c*dt);d[n]+=v[n]*dt}}
  const fixed=[false,false];
  for(const s of [0,1]){
   const f=this.feet[s],n=(13+s)*3;if(!f)continue;if(!planted){this.feet[s]=null;continue}
   fixed[s]=true;const x=f.x-j[n],z=f.z-j[n+2],far=Math.hypot(x,z),other=this.feet[1-s];
   if(f.t<0&&!(other?.t>=0)&&(far>HEFT.stride||this.time>.32))Object.assign(f,{t:0,dx:x,dz:z});
   if(f.t<0){d[n]=x;d[n+1]=0;d[n+2]=z}
   else{f.t+=dt/HEFT.step;const u=Math.min(1,f.t),e=1-u*u*(3-2*u);d[n]=f.dx*e;d[n+2]=f.dz*e;d[n+1]=.09*Math.sin(Math.PI*u)*Math.min(1,Math.hypot(f.dx,f.dz)/.08);if(u===1)this.feet[s]=null}
  }
  // Bones keep their length.
  for(let turn=0;turn<10;turn++)for(const [a,b] of BONES){
   const A=a*3,B=b*3;let l=0,m=0;const e=[0,0,0];for(let n=0;n<3;n++){const t=j[B+n]-j[A+n],x=t+d[B+n]-d[A+n];e[n]=x;l+=t*t;m+=x*x}
   l=Math.sqrt(l);m=Math.sqrt(m)||1e-6;const wa=a>=13&&fixed[a-13]?0:1/MASS[a],wb=b>=13&&fixed[b-13]?0:1/MASS[b],s=(m-l)/m/(wa+wb);for(let n=0;n<3;n++){d[A+n]+=e[n]*s*wa;d[B+n]-=e[n]*s*wb}
  }
  let most=0;for(let i=0;i<15;i++){const n=i*3;if(j[n+1]+d[n+1]<.05)d[n+1]=Math.max(d[n+1],Math.min(0,.05-j[n+1]));for(let k=n;k<n+3;k++){v[k]=clamp((d[k]-was[k])/dt,-9,9);most=Math.max(most,Math.abs(d[k]),Math.abs(v[k])*.1)}}
  if(most<.0015&&!this.blows.length&&!this.feet[0]&&!this.feet[1]){d.fill(0);v.fill(0);this.awake=false;this.loose=-1}
  for(let n=0;n<45;n++)j[n]+=d[n];this.now.set(j);return true;
 }
 /** How a bone turned between two poses. */
 static turn(from,to,a,b){const u=[from,to].map(j=>V(j[b*3]-j[a*3],j[b*3+1]-j[a*3+1],j[b*3+2]-j[a*3+2]).normalize());return new Quaternion().setFromUnitVectors(...u)}
}
