// What blows do to a monster that is all malice. Pure state: duel.js moves the body with it, face.js and sound.js show it.
// Pain is a jerk on top of what it is doing, never a pause: only the loss of a limb makes it stop and roar.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=(r,dt)=>1-Math.exp(-r*dt),bump=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a));
/** cuts: that many wounds are as bad as it gets. slow: how much longer everything takes then. roar: seconds. */
export const PAIN={cuts:8,slow:.75,walk:.5,roar:1.25};
export class Pain{
 constructor(feels=false){this.feels=feels;this.reset()}
 reset(){this.agony=0;this.cuts=0;this.sting=0;this.since=9;this.force=0;this.side=1;this.vertical=0;this.head=false;this.leg=false;this.low=false;this.roar=0;this.jaw=0;this.hate=.15;this.fire=1;this.time=0;this.dead=0;this.pose={roll:0,neck:0,bank:0,lean:0,twist:0,crouch:0,nod:0,tilt:0,rack:0}}
 /** force: of the blow. side and vertical: blade travel in the victim’s frame. @returns true when this is more than it can swallow: a limb is gone, it roars */
 hit(force,side,part,{lost=false,vertical=0}={}){
  if(!this.feels)return false;
  this.cuts++;this.force=clamp(force/32,.35,1);this.sting=Math.max(this.sting,this.force);this.since=0;this.side=clamp(side,-1,1);
  this.vertical=clamp(vertical,-1,1);this.head=part==='head';this.leg=/thigh|shin|foot/.test(part);
  this.low=part==='torso'||this.leg;
  // At once, so that the moment the blow freezes on already shows it.
  this.jaw=Math.max(this.jaw,.45*this.force);this.hate=Math.max(this.hate,.6+.4*this.force);this.fire=Math.max(this.fire,1+1.3*this.force);
  if(lost)this.roar=PAIN.roar;return lost;
 }
 badly(health){return clamp(Math.max((100-health)/90,this.cuts/PAIN.cuts),0,1)}
 get slow(){return 1+PAIN.slow*this.agony}
 get walk(){return 1-PAIN.walk*this.agony}
 step(dt,{pinned=false,health,cutting,winding,down}){
  const p=this.pose;if(!this.feels)return;this.time+=dt;this.since+=dt;this.agony+=(this.badly(health)-this.agony)*ease(2.5,dt);
  this.sting*=Math.exp(-dt*3.4/(1+.9*this.agony));this.roar=Math.max(0,this.roar-dt);
  if(down){ // the fire goes out, the jaw stays open
   this.dead+=dt;this.jaw+=((this.dead<.5?1:.5)-this.jaw)*ease(this.dead<.5?20:3,dt);this.hate+=(.75-this.hate)*ease(4,dt);const flicker=.75+.25*Math.sin(this.dead*31)*Math.sin(this.dead*13);this.fire=Math.max(.015,(this.dead<.4?1.9:1.9*Math.exp(-(this.dead-.4)*2.2))*flicker);return;
  }
  const t=this.since,k=this.force*(1+.5*this.agony),curl=bump(t,.05,.45)*k,shout=this.roar>0?bump(PAIN.roar-this.roar,.22,PAIN.roar):0,shake=Math.sin(this.time*57)*Math.sin(this.time*23);
  const breath=Math.sin(this.time*(2.6+1.2*this.agony));
  // Catch the edge, buckle under the load, then brace and straighten.
  // Heft supplies translation. Keep this response relative to the pelvis.
  // Hold the recoil through the first part of the stagger. The neck leads,
  // the ribs follow and the supporting leg catches the weight on the return.
  const pulse=(rise,hold,end)=>Math.sin(Math.PI*.5*clamp(t/rise,0,1))**2*
    Math.cos(Math.PI*.5*clamp((t-hold)/(end-hold),0,1))**2;
  const power=Math.min(1.1,k),snap=pulse(.055,.135,.32)*power;
  const load=pulse(.115,.18,.36)*power,brace=bump(t,.23,.47+.15*this.force)*power;
  const chop=Math.max(0,-this.vertical),lift=Math.max(0,this.vertical);
  const sway=Math.sin(this.time*1.9)*this.agony;
  const side=clamp(this.side*2.4,-1,1);
  p.roll=side*(.29*load+.09*snap-.075*brace);
  p.bank=side*(.15*snap+.09*load-.055*brace);
  p.twist=-side*(.29*snap+.22*load-.09*brace)+.05*sway+shake*.03*shout;
  p.lean=-(this.head?.27:this.leg?.08:.18)*snap-(this.head?.15:.095)*load
    -.14*lift*load+(this.head?0:.13)*chop*load
    +(this.low?.09:.04)*curl+.015*this.agony*breath-.10*shout;
  p.crouch=((this.leg?.32:.09)+.12*chop)*load+.05*brace+.06*shout;
  p.neck=-(this.head?.28:.16)*snap+.08*brace;
  p.nod=-(this.head?.86:this.leg?.28:.55)*snap+.12*chop*load+.16*brace-.42*shout;
  p.tilt=-side*(.36*snap+.19*load)+.05*sway+shake*.06*shout;
  // The embedded blade constrains the trunk. Let the haul drive it.
  if(pinned){
   p.roll=p.neck=p.bank=0;
   p.twist=(Math.sign(this.side)||1)*(.30*Math.exp(-t*7)*(1-Math.exp(-t*60))*k+.07*curl)+.05*sway;
   p.lean=.07*curl+.015*this.agony*breath;
   p.crouch=.05*curl;
  }
  p.rack=shout;
  const jaw=Math.max(shout?.55+.45*shout+.06*shake:0,this.sting*.5,cutting?.5:winding?.25:0,this.agony*(.16+.14*breath)),hate=Math.max(.15+.45*this.agony,this.sting*1.3,shout,cutting||winding?.7:0);
  this.jaw+=(clamp(jaw,0,1)-this.jaw)*ease(jaw>this.jaw?38:9,dt);this.hate+=(clamp(hate,0,1)-this.hate)*ease(hate>this.hate?40:5,dt);
  this.fire=1+1.3*this.sting+1.6*shout+.5*this.agony+.12*shake;
 }
}
