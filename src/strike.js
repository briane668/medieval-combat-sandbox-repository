import {LIMITS,READY} from './control.js';

// Directional fighting: pull the mouse to wind up on that side, let go to cut through to the opposite side.
// The whole cut is known when it starts, so it can be timed as one motion instead of chasing the mouse.
const R=-LIMITS.sweep,L=LIMITS.sweep,H=LIMITS.high,B=LIMITS.low,M=(H+B)/2,D=.92; // D: diagonals stop short of the joint limits
const way=(id,label,from,to,cock=null,weight=1,dip=0)=>({id,label,cock,weight,dip,from:{sweep:from[0],raise:from[1]},to:{sweep:to[0],raise:to[1]}});
/** Counter-clockwise from the right, 45 degrees apart. `from` is the wind-up, `to` the follow-through.
 * `cock`: blade direction (left, up, forward) held in the wind-up where the plain guard points too far ahead.
 * `dip`: how far the middle of the cut sinks, so that it goes through the chest and not over the shoulders.
 * `weight`: rising cuts take longer, they lift the weapon.
 * The three low ones sweep at thigh height, the level ones meet the arms, the high ones head and shoulders. */
export const WAYS=[
 way('right','右',[R,M+.1],[L,M],null,1,.24),way('upRight','右上',[R*D,H*D],[L*D,B*.8]),
 way('up','上',[-.12,H],[.05,B]),way('upLeft','左上',[L*D,H*D],[R*D,B*.8],null,1.15,.16),
 way('left','左',[L,M+.1],[R*.75,M],[.76,.30,-.58],1,.24),way('downLeft','左下',[L*D,B],[R*.7,-.55],[.62,-.35,-.70],1.1),
 way('down','下',[-.95,B],[.4,-.45],[-.25,-.45,-.86],1.3),way('downRight','右下',[R*D,B],[L*.8,-.55],[-.40,-.45,-.80],1.3)
];
/** Seconds. wind: shortest wind-up. slow/fast: length of a cut without and with full charge.
 * bite: m/s a cut counts for at least, so that one which meets a limb early still goes in. */
export const TEMPO={
 sword:{wind:.18,slow:.40,fast:.32,charge:.60,bite:17},
 axe:{wind:.25,slow:.48,fast:.38,charge:.75,bite:12.5},
 mace:{wind:.28,slow:.53,fast:.42,charge:.85,bite:10}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),STEP=Math.PI/4,PULL=60,DEAD=14,STEER=.26;
/** Progress of a cut: builds up, is fastest just past the middle, then runs out softly. */
export function pace(t){const x=Math.pow(clamp(t,0,1),1.18);return x*x*x*(x*(x*6-15)+10)}

/** Facing each other, my right is your left. */
export const mirrorWay=k=>(12-k)%8;
export const wayGap=(a,b)=>{const d=Math.abs(a-b)%8;return Math.min(d,8-d)};
/** Which of the eight sides a pull points to, a little sticky between neighbours. */
function pulled(p,dx,dy,way){
 p.x+=dx;p.y+=dy;const n=Math.hypot(p.x,p.y);if(n>PULL){p.x*=PULL/n;p.y*=PULL/n}
 if(n<DEAD)return way;
 const angle=Math.atan2(p.y,p.x),off=Math.atan2(Math.sin(angle-way*STEP),Math.cos(angle-way*STEP));
 return Math.abs(off)>STEP*.62?((Math.round(angle/STEP)%8)+8)%8:way;
}
/** Seconds after raising the guard: it holds from `up`, and is a perfect parry until `fresh`. */
export const PARRY={up:.06,fresh:.28,again:.45};

/** One fighter's intentions: ready, wind, cut, follow, guard, stun. */
export class Strike{
 constructor(){this.way=1;this.guardWay=2;this.slow=1;/* a badly hurt one also winds up slower */this.heavy=1;/* fights with the left hand: the arm moves as in a mirror */this.left=false;/* 0..1: the target kneels, aim lower */this.low=0;this.reset()}
 reset(kind='sword'){this.kind=kind;this.phase='ready';this.time=0;this.held=false;this.pull={x:0,y:0};this.steer={sweep:0,raise:0};this.charge=0;this.spent=false;this.stall=0;this.guardHeld=false;this.guardAge=0;this.sinceGuard=9;this.stunned=0;this.clean=true}
 get guarding(){return this.phase==='guard'}
 /** The motion for a side, as the weapon arm sees it. */
 own(k){return this.left?mirrorWay(k):k}
 /** A guard covers its own side and both neighbours. `way` is seen by the defender. */
 covers(way){return this.guarding&&this.guardAge>=PARRY.up&&wayGap(way,this.guardWay)<=1}
 get fresh(){return this.guarding&&this.clean&&this.guardAge<=PARRY.fresh}
 get cutting(){return this.phase==='cut'}
 /** Damage multiplier of a charged cut. */
 get power(){return 1+.6*this.charge}
 get bite(){return TEMPO[this.kind].bite*(.72+.43*this.charge)}
 /** Only the driven part of the cut can wound, once. */
 get sharp(){return this.cutting&&!this.spent&&this.t>.18&&this.t<.9}
 press(){this.held=true;this.pull={x:0,y:0};if(!this.cutting&&this.phase!=='stun')this.begin()}
 guard(on){
  if(on&&!this.guardHeld){this.pull={x:0,y:0};this.cancel();this.guardAge=0;this.clean=this.sinceGuard>PARRY.again}
  if(!on&&this.guardHeld)this.sinceGuard=0;
  this.guardHeld=on;if(!on&&this.guarding)this.phase='ready';
 }
 /** Struck, or thrown back by a guard. */
 stun(time,back=false){this.phase='stun';this.stunned=time;this.time=0;this.rest=back?{...this.start}:READY;this.guardAge=0}
 begin(){this.phase='wind';this.time=0;this.charge=0}
 release(){this.held=false}
 cancel(){this.held=false;if(this.phase==='wind'){this.phase='ready';this.time=0}}
 /** dx: towards the fighter's right, dy: up; screen pixels. */
 drag(dx,dy){
  if(this.cutting){ // small corrections while the weapon is on its way
   this.steer.sweep=clamp(this.steer.sweep-dx*.0022,-STEER,STEER);this.steer.raise=clamp(this.steer.raise+dy*.0022,-STEER,STEER);
  }
  if(this.held)this.way=pulled(this.pull,dx,dy,this.way);else if(this.guardHeld)this.guardWay=pulled(this.pull,dx,dy,this.guardWay);
 }
 impact(){this.spent=true;this.stall=.075}
 /** @returns what the arm must do this step: {target, active, path?} */
 step(aim,dt){
  const w=WAYS[this.own(this.way)],tempo=TEMPO[this.kind];this.time+=dt;this.sinceGuard+=dt;
  if(this.phase==='stun'){
   if(this.time<this.stunned)return {target:this.rest,active:true,drive:DAZED};
   this.phase='ready';if(this.held)this.begin();
  }
  if(this.phase==='ready'&&this.guardHeld){this.phase='guard';this.guardAge=0}
  if(this.guarding){this.guardAge+=dt;const side=this.own(this.guardWay),a=side*STEP;return {target:{sweep:-.35*Math.cos(a),raise:.1+.3*Math.sin(a)},active:true,drive:WINDUP,block:side}}
  if(this.phase==='wind'){
   this.charge=clamp((this.time-tempo.wind*this.heavy)/(tempo.charge*this.heavy),0,1);
   const gap=Math.hypot(aim.sweep-w.from.sweep,aim.raise-w.from.raise),near=gap<.30;
   if(!this.held&&this.time>=tempo.wind*this.heavy&&(near||this.time>.7*this.heavy)){
    this.phase='cut';this.time=this.t=0;this.spent=false;this.stall=0;this.steer={sweep:0,raise:0};
    this.start={...aim};this.end=w.to;this.length=(tempo.slow+(tempo.fast-tempo.slow)*this.charge)*w.weight*this.slow;
   }else return {target:w.from,active:true,drive:this.heavy>1?{...WINDUP,freq:WINDUP.freq/this.heavy,accel:WINDUP.accel/this.heavy}:WINDUP,cock:w.cock,hold:1-clamp(gap/1.1,0,1)};
  }
  if(this.cutting){
   // Biting into a body slows the cut, then it drags through.
   this.stall=Math.max(0,this.stall-dt);this.t+=dt/this.length*(this.stall>0?.18:this.spent?.8:1);
   if(this.t<1){const now=this.at(this.t);return {target:this.at(this.t+.07/this.length),active:true,path:now,cock:w.cock,hold:1-clamp((pace(this.t)-.10)/.45,0,1)}}
   this.phase='follow';this.time=0;this.rest=this.at(1);
  }
  if(this.phase==='follow'){
   if(this.held)this.begin();else if(this.time>.10)this.phase='ready';
   return {target:this.rest,active:true,drive:WINDUP};
  }
  return {target:READY,active:false};
 }
 at(t){const s=pace(t),bend=Math.sin(Math.PI*s),o={};for(const k of ['sweep','raise'])o[k]=this.start[k]+(this.end[k]-this.start[k])*s+this.steer[k]*bend;const w=WAYS[this.own(this.way)];o.raise-=w.dip*(1-this.low)*bend;if(w.from.raise>-1)o.raise-=.65*this.low*bend;return o}
}
const WINDUP={freq:13,damp:1,accel:85},DAZED={freq:8,damp:1,accel:60};
