// What blows do to a monster that is all malice. Pure state: duel.js moves the body with it, face.js and sound.js show it.
// It hurts, and that only makes it hate more: it writhes, bares its teeth, roars, and never looks away for long.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=(r,dt)=>1-Math.exp(-r*dt),bump=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a));
/** cuts: that many wounds are as bad as it gets. slow: how much longer everything takes then. roar: seconds. */
export const PAIN={cuts:8,slow:.75,walk:.5,roar:1.25};
export class Pain{
 constructor(feels=false){this.feels=feels;this.reset()}
 reset(){this.agony=0;this.cuts=0;this.sting=0;this.since=9;this.force=0;this.side=1;this.low=false;this.roar=0;this.marks=[.45,.8];this.jaw=0;this.hate=.15;this.fire=1;this.time=0;this.dead=0;this.pose={lean:0,twist:0,crouch:0,nod:0,tilt:0,rack:0}}
 /** force: of the blow. side: -1/1, where it came from. @returns true when this is more than it can swallow: it roars */
 hit(force,side,part,{health,lost=false}){
  if(!this.feels)return false;
  this.cuts++;this.force=clamp(force/32,.35,1);this.sting=Math.max(this.sting,this.force);this.since=0;this.side=side||1;this.low=part==='torso'||/thigh|shin|foot/.test(part);
  // At once, so that the moment the blow freezes on already shows it.
  this.jaw=Math.max(this.jaw,.35+.5*this.force);this.hate=Math.max(this.hate,.6+.4*this.force);this.fire=Math.max(this.fire,1+1.3*this.force);
  const now=this.badly(health);let burst=lost;while(this.marks.length&&now>=this.marks[0]){this.marks.shift();burst=true}
  if(burst)this.roar=PAIN.roar;return burst;
 }
 badly(health){return clamp(Math.max((100-health)/90,this.cuts/PAIN.cuts),0,1)}
 get slow(){return 1+PAIN.slow*this.agony}
 get walk(){return 1-PAIN.walk*this.agony}
 step(dt,{health,cutting,winding,down}){
  const p=this.pose;if(!this.feels)return;this.time+=dt;this.since+=dt;this.agony+=(this.badly(health)-this.agony)*ease(2.5,dt);
  this.sting*=Math.exp(-dt*3.4/(1+.9*this.agony));this.roar=Math.max(0,this.roar-dt);
  if(down){ // the fire goes out, the jaw stays open
   this.dead+=dt;this.jaw+=((this.dead<.5?1:.5)-this.jaw)*ease(this.dead<.5?20:3,dt);this.hate+=(.75-this.hate)*ease(4,dt);const flicker=.75+.25*Math.sin(this.dead*31)*Math.sin(this.dead*13);this.fire=Math.max(.015,(this.dead<.4?1.9:1.9*Math.exp(-(this.dead-.4)*2.2))*flicker);return;
  }
  const t=this.since,k=this.force*(1+.5*this.agony),pace=1+.5*this.agony,curl=bump(t,.14*pace,.95*pace)*k,shout=this.roar>0?bump(PAIN.roar-this.roar,.22,PAIN.roar):0,shake=Math.sin(this.time*57)*Math.sin(this.time*23);
  const breath=Math.sin(this.time*(2.6+1.2*this.agony));
  const snap=Math.exp(-t*7)*(1-Math.exp(-t*60))*k;
  // Thrown by the blow, doubled up, then up again with the eyes on its prey.
  p.lean=(this.low?.34:.20)*curl*(1-shout)+.13*this.agony+.035*this.agony*breath+.12*shout;
  p.twist=this.side*(.55*snap+.20*curl)+shake*.03*(curl+shout);
  p.crouch=(this.low?.20:.12)*curl+.07*this.agony+.10*shout;
  p.nod=-.75*snap+.30*curl*(1-shout)-.42*shout-.10*this.agony;p.tilt=this.side*(.55*snap+.22*curl)+shake*.07*(curl+shout);
  p.rack=clamp(1.1*curl+shout,0,1);
  const jaw=Math.max(shout?.55+.45*shout+.06*shake:0,this.sting*1.05,cutting?.7:winding?.25:0,this.agony*(.16+.14*breath)),hate=Math.max(.15+.45*this.agony,this.sting*1.3,shout,cutting||winding?.7:0);
  this.jaw+=(clamp(jaw,0,1)-this.jaw)*ease(jaw>this.jaw?38:9,dt);this.hate+=(clamp(hate,0,1)-this.hate)*ease(hate>this.hate?40:5,dt);
  this.fire=1+1.3*this.sting+1.6*shout+.5*this.agony+.12*shake;
 }
}
