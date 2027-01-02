import {Vector3} from 'three';
import {MIGHT} from './arena.js';
const V3=(x,y,z)=>new Vector3(x,y,z);
// Player progression lives outside a round. A rank is never spent until the
// allocation is confirmed, and stored values are bounded on every load.
export const attributes=[
 ['strength','力量','蓄力更快、擊退更遠，重武器更好控制'],
 ['agility','敏捷','移動與收刀更快，墊步更遠'],
 ['vitality','體質','每點增加 8 生命，減輕部位傷勢'],
 ['endurance','耐力','每點增加 10 精力，恢復更快'],
 ['skill','技巧','延長完美格擋時機，減少連斬消耗，穩定武器']
];
export function profile(data={}){
 const bounded=(v,max)=>Number.isInteger(v)?Math.max(0,Math.min(v,max)):0;
 const wins=bounded(data?.wins,20),stats={};
 let left=5+wins;
 for(const [key] of attributes){
  stats[key]=bounded(data?.stats?.[key],Math.min(5,left));
  left-=stats[key];
 }
 return {wins,stats,left};
}
export const stances=[
 {name:'中架',raise:.36,power:1,guard:1,speed:1},
 {name:'高架',raise:.84,power:1.16,guard:1.35,speed:.92},
 {name:'低架',raise:-.55,power:.9,guard:.7,speed:1.12}
];
const clamp=x=>Math.max(0,Math.min(1,x));
const facing=(me,foe)=>{const a=me.actor.a,v=foe.at.sub(me.at).normalize();return Math.sin(a.yaw)*v.x+Math.cos(a.yaw)*v.z};
export class Techniques{
 /* flasks: draughts left on the belt; only the dungeon fills them */
 constructor(rate){this.rate=rate;this.flasks=0;this.stats=profile().stats;this.reset()}
 get max(){return 100+10*this.stats.endurance}
 get health(){return 100+8*this.stats.vitality}
 get stance(){return stances[this.index]}
 reset(){
  this.cancel();this.index=0;this.energy=this.max;this.delay=this.cool=this.brace=0;
  this.effort=1;
 }
 cancel(){this.action=null;this.queued=false;this.combo=0;this.automatic=null}
 get busy(){return !!(this.action||this.automatic)}
 pay(cost){
  if(this.energy<cost)return false;
  this.energy-=cost;this.delay=.52;return true;
 }
 canFinish(me,foe){
  return !me.down&&!foe.down&&(foe.floored?foe.floored.t>.45:foe.failing||foe.balance.broken>.32&&foe.kneel>.58)&&
   me.at.distanceTo(foe.at)<(foe.floored?1.5:1.43)&&facing(me,foe)>.68;
 }
 command(key,me,foe,dir){
  const s=me.strike;
  if(me.down||me.floored||me.hold||foe.down&&!'ex '.includes(key)||this.action||s.stuck||s.guardHeld||s.phase==='stun')return false;
  if(key==='q'){
   if(!(s.cutting||s.phase==='follow')||s.thrusting||this.automatic==='finish'||this.combo>=2||this.queued)return false;
   if(this.energy<15-this.stats.skill)return false;
   this.queued=true;return true;
  }
  if(s.phase!=='ready'||this.busy)return false;
  if(key==='z'){this.index=(this.index+1)%stances.length;return true}
  if(key==='f'){
   if(!this.canFinish(me,foe))return false;
   this.automatic='finish';s.way=2;s.press();return true;
  }
  if(this.cool>0)return false;
  if(key==='x'){if(!this.flasks)return false;this.action={name:'drink',t:0,duration:.95};return true}
  if(key===' '&&this.pay(24)){
   const a=me.actor.a,v=dir.clone();
   if(!v.lengthSq())v.set(-Math.sin(a.yaw),0,-Math.cos(a.yaw));
   this.action={name:'dash',dir:v.normalize(),t:0,duration:.26};
   this.cool=.52;return true;
  }
  if(key==='e'&&this.pay(22)){
   this.action={name:'kick',t:0,duration:.51};this.cool=.82;return true;
  }
  return false;
 }
 step(d,dt,events){
  const {me,foe}=d,s=me.strike,a=me.actor.a,r=this.stats;
  this.cool=Math.max(0,this.cool-dt);this.delay=Math.max(0,this.delay-dt);
  this.brace=Math.max(0,this.brace-dt);
  s.chargeRate=this.rate*(1+.06*r.strength);
  s.parryBonus=.016*r.skill;
  s.recovery=1+.06*r.agility;
  me.swing.control=1+.035*r.skill+(me.kind==='sword'?0:.04*r.strength);
  if(s.phase==='stun'||me.down||me.floored){this.cancel();return}
  if(!this.delay&&!this.busy&&!s.cutting&&s.phase!=='wind')
   this.energy=Math.min(this.max,this.energy+dt*(27+4*r.endurance)*(s.guarding?.32:1));
  if(s.phase==='ready'&&!this.action)this.cancel();
  if(s.phase==='follow'){
   if(this.queued&&this.pay(15-r.skill)){
    this.combo++;this.automatic='combo';s.way=(s.way+4)%8;s.press();
   }else this.automatic=null;
   this.queued=false;
  }
  if(this.automatic&&s.phase==='wind'){
   const finish=this.automatic==='finish';
   if(!finish){
    // Carry the rear foot through a short distance to follow the previous hit.
    const to=foe.at.sub(me.at),step=Math.min(.95*dt,Math.max(0,to.length()-1.06));
    to.normalize();a.x+=step*to.x;a.z+=step*to.z;
   }
   if(finish){
    // Step back to clear the axe head, or close the last gap before the chop.
    const to=foe.at.sub(me.at),gap=to.length()-1.06;
    if(!foe.balance.broken&&!foe.floored&&!foe.failing){s.cancel();this.cancel();return}
    const step=Math.max(-1.95*dt,Math.min(1.95*dt,gap));
    to.normalize();a.x+=step*to.x;a.z+=step*to.z;
   }
   if(s.time>=(finish?.34:.16))s.release();
  }
  const move=this.action;
  if(!move)return;
  const t=move.t=clamp(move.t+dt/move.duration);
  if(move.name==='dash'){
   // Integrate a smooth step rather than teleporting or granting invulnerability.
   const stride=(.74+.045*r.agility)*me.wounds.pace;
   const travel=stride*6*t*(1-t)*dt/move.duration;
   a.x+=move.dir.x*travel;a.z+=move.dir.z*travel;
  }else if(move.name==='drink'){
   // A blow before this moment stops the drinking, and nothing is lost but time.
   if(!move.spent&&t>=.68){move.spent=true;this.flasks--;events.push({type:'drink',who:me})}
  }else if(!move.spent&&t>=.49){
   move.spent=true;
   const far=me.at.distanceTo(foe.at),near=!foe.down&&far<1.24&&facing(me,foe)>.7,p=d.arena?.ahead(me,1.3);
   // Whatever stands nearer gets the boot: a barrel, or who is behind it.
   if(p&&(!near||Math.hypot(p.at.x-a.x,p.at.z-a.z)<far)){
    const way=V3(Math.sin(a.yaw),0,Math.cos(a.yaw));d.arena.fling(p,me,MIGHT.punt*(1+.04*r.strength),1.3,foe.down||d.absent(foe)?null:foe.at.setY(.75));events.push({type:'punt',way,point:p.at.clone(),by:me});
   }else if(near){
    const way=foe.at.sub(me.at).normalize(),guard=foe.strike.guarding,giant=(foe.species?.poise??0)>=.7,soft=foe.balance.value>=50||foe.balance.broken||foe.strike.lagging||foe.unaware||foe.failing;
    // Off balance already: over it goes. A giant has to be on its knees first.
    if(foe.floored||soft&&(!giant||foe.balance.broken||foe.failing)){
     const sent=d.topple(foe,way,4.1+.18*r.strength,events);d.harm(foe,4,{point:foe.at.setY(.9),way,speed:2},events,'kick');events.push({type:'kick',way,who:foe,sent});
     if(t>=1)this.action=null;return;
    }
    foe.push.addScaledVector(way,(guard?4.4:3.7)*(giant?.5:1));
    foe.strike.guard(false);foe.strike.cancel();foe.reel.start(way,giant?.4:1);foe.strike.stun(foe.reel.time);
    // A shove should not count as a cut or accumulate permanent pain.
    foe.heft.hit(foe.at.setY(1.15),way,12);
    events.push({type:'kick',way,who:foe});
    d.pressure(guard?65:36,events,false);
   }
  }
  if(t>=1)this.action=null;
 }
 startCut(s){
  if(this.automatic==='finish'){s.charge=1;this.effort=1;return}
  if(this.automatic==='combo'){s.charge=.48;this.effort=1;return}
  this.combo=0;
  const cost=5+Math.round(s.charge*19);
  this.effort=this.pay(cost)?1:.55;
  if(this.effort<1){s.charge=0;this.energy=0;this.delay=.52}
 }
 block(s,perfect){
  this.brace=.29;
  if(!perfect&&!this.pay(16*this.stance.guard)){
   this.energy=0;this.delay=.65;s.guard(false);s.stun(.62);
  }
 }
 pose(a){
  const d=a.drive,m=this.action;
  const brace=Math.sin(Math.PI*this.brace/.29);
  a.lean-=.15*brace;a.crouch+=.12*brace;d.z-=.055*brace;
  if(!m)return;
  const u=Math.sin(Math.PI*m.t)**2;
  if(m.name==='kick'){
   const boot=d.feet[1];
   boot.z+=.93*u;boot.lift+=.58*u;boot.tip-=1.04*u;
   d.z+=.15*u;d.x+=.085*u;a.lean-=.26*u;a.aimTwist+=.32*u;
  }else if(m.name==='drink'){
   a.lean-=.16*u;a.nod-=.34*u;
  }else{
   const side=m.dir.x*Math.cos(a.yaw)-m.dir.z*Math.sin(a.yaw);
   a.crouch+=.25*u;d.roll+=side*.18*u;a.lean+=.1*u;
  }
 }
}
