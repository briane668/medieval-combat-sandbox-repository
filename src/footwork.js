import {SCALE} from './castle/pose.js';

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const mix=(a,b,t)=>a+(b-a)*t;
const soft=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

/** Standing, the left foot is ahead and both are apart (metres of the skeleton). Walking has no leading foot. */
const STANCE={wide:.158,ahead:.15,walk:.118};
/** A swinging foot never lands closer to the other one than this, so that side steps do not cross. */
const APART=.125;

// Track the supporting boot in world space. Only the swinging foot moves.
// Standing and shifting about it steps when a foot is out of place. Walking it keeps time: left and right by turns, equally
// long and equally far past each other. Drive adds the deliberate lunge on top.
export class Footwork {
 reset(a){
  this.x=a.x;this.z=a.z;this.yaw=a.yaw;
  this.vx=this.vz=this.spin=this.sway=this.bob=this.turn=0;
  this.going=0;/* 0 standing .. 1 walking */this.beat=0;/* since the last foot came off the floor */this.last=1;
  this.across=0;this.paced=false;this.swing=null;
  this.feet=[1,-1].map(side=>this.target(a,side,0));
 }
 /** Where a foot belongs `time` seconds from now. */
 target(a,side,time){
  const yaw=a.yaw+clamp(this.spin*time,-.5,.5),c=Math.cos(yaw),s=Math.sin(yaw);
  const scale=SCALE*a.size*side,w=this.going,wide=mix(STANCE.wide,STANCE.walk,w*(1-this.across)),ahead=STANCE.ahead*(1-w);
  return {x:a.x+this.vx*time+scale*(wide*c+ahead*s),
          z:a.z+this.vz*time+scale*(ahead*c-wide*s),yaw};
 }
 /** Keep a landing place on its own side of the foot that stands. */
 apart(a,p,i){
  const side=i?-1:1,c=Math.cos(p.yaw),s=Math.sin(p.yaw),o=this.feet[1-i],gap=side*((p.x-o.x)*c-(p.z-o.z)*s),need=APART*SCALE*a.size-gap;
  if(need>0){p.x+=side*need*c;p.z-=side*need*s}return p;
 }
 /** How far ahead of the body, the way it goes, a foot is. */
 along(a,i){const f=this.feet[i],n=Math.hypot(this.vx,this.vz)||1;return ((f.x-a.x)*this.vx+(f.z-a.z)*this.vz)/n}
 lift(i,duration){this.swing={i,start:{...this.feet[i]},t:0,duration};this.last=i;this.beat=0}
 step(a,dt,steady=false){
  if(Math.hypot(a.x-this.x,a.z-this.z)>.25)this.reset(a);
  const k=1-Math.exp(-24*dt),q=SCALE*a.size,c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  this.vx=mix(this.vx,(a.x-this.x)/dt,k);
  this.vz=mix(this.vz,(a.z-this.z)/dt,k);
  this.spin=mix(this.spin,(a.yaw-this.yaw)/dt,k);
  this.x=a.x;this.z=a.z;this.yaw=a.yaw;
  const pace=Math.hypot(this.vx,this.vz),speed=pace+.23*Math.abs(this.spin);
  const lateral=c*this.vx-s*this.vz,forward=s*this.vx+c*this.vz;
  this.across=mix(this.across,pace>.05?clamp(Math.abs(lateral)/pace,0,1):0,k);
  this.going=mix(this.going,soft(pace/q,.10,.30),1-Math.exp(-(pace>.3?16:9)*dt));
  const walking=this.going>.45;
  // Seconds from one foot to the next: longer legs take longer, side steps and steps back are short.
  const every=clamp((.60-.14*pace/q)*Math.sqrt(a.size)-.15*this.across-(forward<-.1?.05:0),.25,.60);
  this.beat+=dt;
  if(!this.swing){
   if(walking){
    // Out of a stand the foot that is further behind goes first; sideways the leading one opens the stance.
    const first=this.across>.7?Number(lateral<0):Number(this.along(a,1)<this.along(a,0));
    // By turns, unless it turned round: then whichever foot trails is due, and it does not wait.
    const step=pace*every,next=1-this.last,due=this.along(a,next)>this.along(a,this.last)+.3*step+1.2*this.across*q?this.last:next;
    if(!this.paced)this.lift(first,every*.80);else if(this.beat>=every||this.along(a,due)<-.68*step-(.03+.4*this.across)*q)this.lift(due,every*.80);
    this.paced=true;
   }else{
    this.paced=false;
    const errors=this.feet.map((f,i)=>{
     const p=this.target(a,i?-1:1,0);
     return Math.hypot(f.x-p.x,f.z-p.z,.19*(f.yaw-p.yaw));
    });
    if(Math.max(...errors)>(speed<.04?.025:.066)){
     const i=Math.abs(errors[0]-errors[1])<.012?Number(lateral<0):Number(errors[1]>errors[0]);
     this.lift(i,clamp(.33-.125*speed-.09*Math.abs(lateral),.17,.32));
    }
   }
  }
  let up=0,tip=0,weight=0;
  const b=this.swing;
  if(b){
   const {i,start}=b;
   b.t=Math.min(1,b.t+dt/b.duration);
   const t=b.t,u=t*t*(3-2*t);
   if(t<.72||!b.end){
    // It stays down for a whole step after landing: put it ahead by half of the way the body goes meanwhile.
    const side=i?-1:1,lead=clamp(side*lateral*.54,-.42,.10);
    const ahead=walking?(1-t)*b.duration+.60*every:Math.min(.39,(1.75+lead-t)*b.duration);
    b.end=this.apart(a,this.target(a,side,ahead),i);
    // Never further from the standing foot than an ordinary step.
    if(walking){const o=this.feet[1-i],ux=this.vx/pace,uz=this.vz/pace,over=(b.end.x-o.x)*ux+(b.end.z-o.z)*uz-pace*every*(1+.6*this.across)-.02*q-(this.across*.3*q);if(over>0){b.end.x-=over*ux;b.end.z-=over*uz}}
   }
   const f=this.feet[i];
   for(const key of ['x','z','yaw'])f[key]=mix(start[key],b.end[key],u);
   const stride=Math.hypot(start.x-b.end.x,start.z-b.end.z)/q;
   // Heel first off the floor, toes up again before the heel comes down.
   up=t<1?Math.sin(Math.PI*Math.pow(t,.82))*clamp(.022+.105*stride,.022,.105):0;
   const roll=clamp(stride*1.05,0,1)*clamp(forward/(pace+.01),-.5,1);
   tip=roll*(t<.5?.80*Math.sin(Math.PI*2*t):-.40*Math.sin(Math.PI*(2*t-1)));
   up+=.12*Math.sin(Math.max(0,tip)); // the toes stay above the floor
   weight=(i?1:-1)*Math.sin(Math.PI*t)*clamp(.012+.05*stride,.012,.036);
   if(t===1)this.swing=null;
  }
  const d=a.drive,g=this.going,ease=1-Math.exp(-15*dt);
  this.sway=mix(this.sway,weight,ease);
  // The body is highest over the standing leg and sinks between two steps.
  this.bob=mix(this.bob,g*((b?.020*Math.sin(Math.PI*b.t):0)-.012),ease);
  if(!steady){d.x+=this.sway;d.y+=this.bob;d.bank-=this.sway*.95}
  d.walk=this.feet.map((f,i)=>{
   const dx=(f.x-a.x)/q,dz=(f.z-a.z)/q,foot=d.feet[i],own=b?.i===i;
   foot.turn=mix(foot.turn,i?-.09:.09,g)+clamp(f.yaw-a.yaw,-.52,.52);
   if(own)foot.tip+=tip;
   return [dx*c-dz*s,.06+(own?up:0)+foot.lift,dx*s+dz*c+foot.z];
  });
  // Mouse-driven free aim stays fixed while the feet reposition.
  if(steady)return;
  // The hips go with the leading leg, the shoulders against it.
  const stride=clamp(d.walk[0][2]-d.walk[1][2]-2*STANCE.ahead*(1-g),-.6,.6);
  this.turn=mix(this.turn,stride,ease);
  d.hip+=this.turn*.30*g;
  a.aimTwist-=this.turn*mix(.16,.30,g);
  d.counter=this.turn*mix(.21,.34,g);
  a.lean+=clamp(forward,-1,2.4)*.05;
  // Lower the pelvis before IK would drag a planted boot off the floor.
  d.walk.forEach(([x,y,z],i)=>{
   const side=i?-.1:.1,dx=x-d.x-side*Math.cos(d.hip),dz=z-d.z-side*Math.sin(d.hip);
   const ceiling=y+Math.sqrt(Math.max(.27,(a.orc?.89:.87)**2-dx*dx-dz*dz));
   d.y=Math.min(d.y,ceiling-.93+.36*a.crouch);
  });
 }
}
