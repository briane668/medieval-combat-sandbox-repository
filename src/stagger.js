// Two ways of not being able to fight. Reel: kicked, it stumbles backwards over its own feet, arms in the air, until it
// finds its balance. Faint: nearly dead, it can only drag itself away. Pure state: duel.js moves and poses the body with it.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),soft=t=>t*t*(3-2*t),bump=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a));
/** time: seconds, speed: m/s at first, step: seconds from one foot to the other, drift: how far it swerves. */
export const REEL={time:1.35,speed:2.15,step:.30,drift:.62};
/** at: part of the health below which it is finished as a fighter. cycle, knee: every so many seconds it goes down on a knee for so long. */
export const FAINT={at:.2,cycle:4.4,knee:1.7,pace:.62,near:2.5};
export class Reel{
 constructor(){this.side=1;this.reset()}
 reset(){this.t=this.time=0;this.power=0;this.x=this.z=0}
 get on(){return this.t<this.time}
 get left(){return Math.max(0,this.time-this.t)}
 /** How much of it is left, 1..0. */
 get k(){return this.on?1-this.t/this.time:0}
 /** way: world, flat. power: 1, less for giants. */
 start(way,power=1){this.x=way.x;this.z=way.z;this.power=power;this.time=REEL.time*(.5+.5*power);this.t=0;this.side*=-1}
 get sway(){return this.side*Math.sin(Math.PI*this.t/REEL.step)*this.k}
 /** Each step catches the weight, and the next one loses it again. @returns [x, z] in m/s */
 step(dt){
  if(!this.on)return [0,0];this.t+=dt;const go=REEL.speed*this.power*this.k**1.2*(.7+.55*Math.abs(Math.sin(Math.PI*this.t/REEL.step))),off=REEL.drift*this.power*this.sway;
  return [this.x*go-this.z*off,this.z*go+this.x*off];
 }
 /** a: the body to pose, before its feet are placed. */
 pose(a){
  if(!this.on)return;const p=.45+.55*this.power,u=this.t/this.time,front=this.x*Math.sin(a.yaw)+this.z*Math.cos(a.yaw),across=this.x*Math.cos(a.yaw)-this.z*Math.sin(a.yaw);
  // Thrown over first, then doubled up to save itself.
  const over=soft(clamp(this.t/.11,0,1))*Math.max(0,1-u/.62),save=bump(u,.42,1),sway=this.sway*p;
  a.lean+=p*(.62*front*over+.58*save);a.nod+=p*(front<0?-.55*over:.3*over)+.42*p*save;a.crouch+=p*(.10+.24*save);
  a.aimTwist+=.55*sway+.2*across*over*p;a.tilt=(a.tilt??0)+.22*sway;a.drive.bank+=.32*sway+.14*across*over*p;a.drive.x+=.09*sway;
 }
}
