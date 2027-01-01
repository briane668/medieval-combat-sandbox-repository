import {SCALE} from './castle/pose.js';

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const mix=(a,b,t)=>a+(b-a)*t;

// Track the supporting boot in world space. Only the swinging foot anticipates
// the next position. Drive adds the deliberate lunge on top of this stance.
export class Footwork {
 reset(a){
  this.x=a.x;this.z=a.z;this.yaw=a.yaw;
  this.vx=this.vz=this.spin=this.sway=this.bob=0;
  this.swing=null;
  this.feet=[1,-1].map(side=>this.target(a,side,0));
 }
 target(a,side,time){
  const yaw=a.yaw+clamp(this.spin*time,-.5,.5),c=Math.cos(yaw),s=Math.sin(yaw);
  const scale=SCALE*a.size*side;
  return {x:a.x+this.vx*time+scale*(.158*c+.15*s),
          z:a.z+this.vz*time+scale*(.15*c-.158*s),yaw};
 }
 step(a,dt,steady=false){
  if(Math.hypot(a.x-this.x,a.z-this.z)>.25)this.reset(a);
  const k=1-Math.exp(-24*dt),q=SCALE*a.size,c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  this.vx=mix(this.vx,(a.x-this.x)/dt,k);
  this.vz=mix(this.vz,(a.z-this.z)/dt,k);
  this.spin=mix(this.spin,(a.yaw-this.yaw)/dt,k);
  this.x=a.x;this.z=a.z;this.yaw=a.yaw;
  const speed=Math.hypot(this.vx,this.vz)+.23*Math.abs(this.spin);
  const lateral=Math.abs(c*this.vx-s*this.vz);
  const duration=clamp(.33-.125*speed-.09*lateral,.145,.32);
  if(!this.swing){
   const errors=this.feet.map((f,i)=>{
    const p=this.target(a,i?-1:1,0);
    return Math.hypot(f.x-p.x,f.z-p.z,.19*(f.yaw-p.yaw));
   });
   if(Math.max(...errors)>(speed<.04?.025:.066)){
    // Open the stance with the leading foot on the first side step.
    const i=Math.abs(errors[0]-errors[1])<.012?Number(c*this.vx-s*this.vz<0):Number(errors[1]>errors[0]);
    this.swing={i,start:{...this.feet[i]},t:0,duration};
   }
  }
  let lift=0,weight=0;
  const b=this.swing;
  if(b){
   const {i,start}=b;
   b.t=Math.min(1,b.t+dt/b.duration);
   const t=b.t,u=t*t*(3-2*t);
   if(t<.72||!b.end){
    const side=i?-1:1;
    const lead=clamp(side*(c*this.vx-s*this.vz)*.54,-.42,.10);
    b.end=this.target(a,side,Math.min(.39,(1.75+lead-t)*b.duration));
   }
   const f=this.feet[i];
   for(const key of ['x','z','yaw'])f[key]=mix(start[key],b.end[key],u);
   const stride=Math.hypot(start.x-b.end.x,start.z-b.end.z);
   lift=Math.sin(Math.PI*t)*clamp(.014+.115*stride,.02,.075);
   weight=(i?1:-1)*lift;
   if(t===1)this.swing=null;
  }
  const d=a.drive;
  this.sway=mix(this.sway,weight*.49,k);
  this.bob=mix(this.bob,lift*.24,k);
  if(!steady){d.x+=this.sway;d.y+=this.bob;d.bank-=this.sway*.95}
  d.walk=this.feet.map((f,i)=>{
   const dx=(f.x-a.x)/q,dz=(f.z-a.z)/q,foot=d.feet[i];
   const h=b?.i===i?lift:0;
   foot.turn+=clamp(f.yaw-a.yaw,-.52,.52);
   if(h)foot.tip+=h*3.3*Math.cos(Math.PI*b.t);
   return [dx*c-dz*s,.06+h+foot.lift,dx*s+dz*c+foot.z];
  });
  // Mouse-driven free aim stays fixed while the feet reposition.
  if(steady)return;
  // Lower the pelvis before IK would drag a planted boot off the floor.
  d.walk.forEach(([x,y,z],i)=>{
   const side=i?-.1:.1,dx=x-d.x-side*Math.cos(d.hip),dz=z-d.z-side*Math.sin(d.hip);
   const ceiling=y+Math.sqrt(Math.max(.27,(a.orc?.89:.87)**2-dx*dx-dz*dz));
   d.y=Math.min(d.y,ceiling-.93+.36*a.crouch);
  });
  const stride=clamp(d.walk[0][2]-d.walk[1][2]-.30,-.45,.45);
  a.aimTwist-=stride*.16;
  d.counter=stride*.21;
  a.lean+=clamp(this.vx*s+this.vz*c,-1,1)*.05;
 }
}
