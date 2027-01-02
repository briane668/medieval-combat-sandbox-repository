import {LIMITS,READY} from './control.js';
import {WEAPONS} from './physics.js';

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
 way('down','下',[-.95,B],[.4,-.45],[-.25,-.45,-.86],1.3),way('downRight','右下',[R*D,B],[L*.8,-.55],[-.40,-.45,-.80],1.3,.12)
];
/** Straight ahead, with the point. Its path is not swept but pushed: see FORMS. */
export const THRUST=8,STAB={...way('thrust','刺',[-.55,-.17],[-.30,-.17]),form:true};
export const wayOf=k=>k===THRUST?STAB:WAYS[k];
/** Hand (from the right shoulder), blade and elbow: drawn back at the hip, and both arms driven out. */
const FORMS={back:{hand:[.02,-.27,-.08],blade:[.05,.05,1],pole:[-.75,-.35,-.55]},out:{hand:[.15,-.13,.50],blade:[.03,-.04,1],pole:[-.70,-.70,-.10]}};
const blend=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k].map((v,i)=>v+(b[k][i]-v)*t)]));
/** With the blade in a body. idle: how long it stays there by itself, most: and while the button is held. work: mouse travel (1 = from the middle to the edge) for one wrench. */
export const STUCK={idle:1.1,most:5,work:.85,kick:.17};
/** Seconds. wind: shortest wind-up. slow/fast: length of a cut without and with full charge.
 * bite: m/s a cut counts for at least, so that one which meets a limb early still goes in.
 * heft: how much slower it is drawn back. lag: after the blow the weapon has to be fetched back first, and until then its owner
 * can neither guard nor strike; level: share of that after a level sweep. */
export const TEMPO={
 sword:{wind:.18,slow:.40,fast:.32,charge:.60,bite:17},
 axe:{wind:.25,slow:.48,fast:.38,charge:.75,bite:12.5},
 mace:{wind:.28,slow:.53,fast:.42,charge:.85,bite:10},
 maul:{wind:.55,slow:.74,fast:.60,charge:.60,bite:13,heft:1.7,lag:1.30,level:.72},
 spear:{wind:.24,slow:.56,fast:.46,charge:.45,bite:16,lag:.62,level:1},
 dagger:{wind:.12,slow:.32,fast:.27,charge:.32,bite:12.5},
 great:{wind:.30,slow:.56,fast:.46,charge:.58,bite:14,heft:1.25,lag:.60,level:.8},
 halberd:{wind:.32,slow:.60,fast:.50,charge:.60,bite:12,heft:1.3,lag:.66,level:1},
 scythe:{wind:.30,slow:.58,fast:.48,charge:.58,bite:12.5,heft:1.2,lag:.70,level:1}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),STEP=Math.PI/4,PULL=60,DEAD=14,STEER=.26;
/** Progress of a cut: builds up, is fastest just past the middle, then runs out softly. */
export function pace(t){const x=Math.pow(clamp(t,0,1),1.18);return x*x*x*(x*(x*6-15)+10)}

/** Facing each other, my right is your left. */
export const mirrorWay=k=>k===THRUST?k:(12-k)%8;
export const wayGap=(a,b)=>{const d=Math.abs(a-b)%8;return Math.min(d,8-d)};
/** Which of the eight sides a pull points to, a little sticky between neighbours. */
function pulled(p,dx,dy,way){
 p.x+=dx;p.y+=dy;const n=Math.hypot(p.x,p.y);if(n>PULL){p.x*=PULL/n;p.y*=PULL/n}
 if(n<DEAD)return way;
 if(way===THRUST)return ((Math.round(Math.atan2(p.y,p.x)/STEP)%8)+8)%8;
 const angle=Math.atan2(p.y,p.x),off=Math.atan2(Math.sin(angle-way*STEP),Math.cos(angle-way*STEP));
 return Math.abs(off)>STEP*.62?((Math.round(angle/STEP)%8)+8)%8:way;
}
/** Seconds after raising the guard: it holds from `up`, and is a perfect parry until `fresh`. */
export const PARRY={up:.06,fresh:.28,again:.45};

/** One fighter's intentions: ready, wind, cut, follow, guard, stun, and stuck with the blade in the other one. */
export class Strike{
 constructor(chargeRate=1){this.chargeRate=chargeRate;this.way=1;this.guardWay=2;this.slow=1;/* a badly hurt one also winds up slower */this.heavy=1;/* fights with the left hand: the arm moves as in a mirror */this.left=false;/* 0..1: the target kneels, aim lower */this.low=0;this.reset()}
 reset(kind='sword'){this.kind=kind;this.flow=false;this.phase='ready';this.time=0;this.held=false;this.pull={x:0,y:0};this.steer={sweep:0,raise:0};this.charge=0;this.spent=false;this.stall=0;this.guardHeld=false;this.guardAge=0;this.sinceGuard=9;this.stunned=0;this.clean=true;this.open=false;this.tug={x:0,y:0};this.haul={x:0,y:0};this.work=0;this.gripped=false;this.kick=0;this.wedge=null}
 get guarding(){return this.phase==='guard'}
 /** The motion for a side, as the weapon arm sees it. */
 own(k){return this.left?mirrorWay(k):k}
 /** A guard covers its own side and both neighbours. `way` is seen by the defender. */
 covers(way){return this.guarding&&this.guardAge>=PARRY.up&&(way===THRUST?this.guardWay%4!==2/* beaten aside, not up or down */:wayGap(way,this.guardWay)<=1)}
 get fresh(){return this.guarding&&this.clean&&this.guardAge<=PARRY.fresh+(this.parryBonus??0)}
 get cutting(){return this.phase==='cut'}
 /** Damage multiplier of a charged cut. */
 get power(){return 1+.6*this.charge}
 /** Seconds until the weapon is back in hand, once the blow is through. */
 get lag(){const t=TEMPO[this.kind];return !t.lag?0:t.lag*(this.way%4===0&&this.way!==THRUST?t.level:1)*this.slow*(this.flow?.3:1)/* straight on into the next one */}
 /** Wide open: the weapon is still where the blow ended. */
 get lagging(){return this.phase==='follow'&&this.time<this.lag-.12}
 /** The head of a hammer that came from above lies on the floor. */
 get sunk(){return this.kind==='maul'&&[1,2,3].includes(this.way)&&(this.lagging||this.cutting&&this.t>.56)}
 get bite(){return TEMPO[this.kind].bite*(.72+.43*this.charge)}
 /** Only the driven part of the cut can wound, once. */
 get sharp(){return this.cutting&&!this.spent&&this.t>.18&&this.t<.9}
 /** open: nothing is chosen yet; without a pull to one side a sword thrusts. */
 press(open=false){this.held=true;this.pull={x:0,y:0};if(this.stuck){this.gripped=true;return}this.open=open&&this.kind==='sword';if(this.open&&!this.cutting)this.way=THRUST;if(!this.cutting&&this.phase!=='stun')this.begin()}
 get stuck(){return this.phase==='stuck'}
 get thrusting(){return this.way===THRUST}
 /** The blade went in and stays. */
 stick(){this.phase='stuck';this.time=0;this.tug={x:0,y:0};this.haul={x:0,y:0};this.work=0;this.gripped=this.held;this.kick=0}
 guard(on){
  if(this.stuck){if(on&&!this.kick)this.kick=1e-6;return}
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
  if(this.stuck){ // wrench it about
   const was={...this.tug};this.tug.x=clamp(this.tug.x+dx*.011,-1,1);this.tug.y=clamp(this.tug.y+dy*.011,-1,1);if(this.gripped)this.work+=Math.hypot(this.tug.x-was.x,this.tug.y-was.y);return;
  }
  if(this.held&&this.open&&Math.hypot(this.pull.x+dx,this.pull.y+dy)<11){this.pull.x+=dx;this.pull.y+=dy;if(!this.cutting)this.way=THRUST}
  else if(this.held)this.way=pulled(this.pull,dx,dy,this.way);else if(this.guardHeld)this.guardWay=pulled(this.pull,dx,dy,this.guardWay);
 }
 impact(){this.spent=true;this.stall=.075}
 /** @returns what the arm must do this step: {target, active, path?} */
 step(aim,dt,tech=null){
  const w=wayOf(this.own(this.way)),tempo=TEMPO[this.kind];this.time+=dt;this.sinceGuard+=dt;
  if(this.phase==='stun'){
   if(this.time<this.stunned)return {target:this.rest,active:true,drive:DAZED};
   this.phase='ready';if(this.held)this.begin();
  }
  if(this.phase==='ready'&&this.guardHeld){this.phase='guard';this.guardAge=0}
  if(this.guarding){this.guardAge+=dt;const side=this.own(this.guardWay),a=side*STEP;return {target:{sweep:-.35*Math.cos(a),raise:.1+.3*Math.sin(a)},active:true,drive:WINDUP,block:side}}
  if(this.stuck){
   for(const k of ['x','y'])this.haul[k]+=(this.tug[k]-this.haul[k])*(1-Math.exp(-9*dt)); // it is heavy
   if(this.kick)this.kick+=dt;
   if(this.kick>STUCK.kick||this.gripped&&!this.held||this.time>(this.gripped?STUCK.most:STUCK.idle)){this.phase='follow';this.time=0;this.rest=w.from;this.kick=0;this.held=false;return this.step(aim,0)}
   const {x,y}=this.haul,f=FORMS.out;return {target:{sweep:-.3-.5*x,raise:-.17+.3*y},active:true,drive:WINDUP,form:{...f,hand:[f.hand[0]-.24*x,f.hand[1]+.15*y,f.hand[2]-.13+(y<0?.17:.08)*y],blade:this.wedge??f.blade},quick:34,stuck:true};
  }
  if(this.phase==='wind'){
   // The arm may still be travelling after release. Keep the ordinary tap
   // strength for that motion, but only grant the rate bonus while held.
   const base=(this.time/this.heavy-tempo.wind)/tempo.charge;
   this.charge=clamp(this.held?base*this.chargeRate:Math.max(this.charge,base),0,1);
   const slack=this.heavy*(tempo.heft??1),gap=Math.hypot(aim.sweep-w.from.sweep,aim.raise-w.from.raise),near=w.form||gap<.30;
   if(!this.held&&this.time>=tempo.wind*this.heavy&&(near||this.time>.7*this.heavy)){
    tech?.startCut(this);
    this.phase='cut';this.time=this.t=0;this.spent=false;this.stall=0;this.steer={sweep:0,raise:0};
    this.start={...aim};this.end=w.to;this.length=(tempo.slow+(tempo.fast-tempo.slow)*this.charge)*w.weight*this.slow*(w.form?.74:1);
   }else return {form:w.form?FORMS.back:null,target:w.from,active:true,drive:slack>1?{...WINDUP,freq:WINDUP.freq/slack,accel:WINDUP.accel/slack}:WINDUP,cock:w.cock,hold:1-clamp(gap/1.1,0,1)};
  }
  if(this.cutting){
   // Biting into a body slows the cut, then it drags through.
   this.stall=Math.max(0,this.stall-dt);this.t+=dt/this.length*(this.stall>0?.18:this.spent?.8:1);
   if(this.t<1){const now=this.at(this.t);return {form:w.form?blend(FORMS.back,FORMS.out,pace(this.t*1.15)):this.sunk?this.floored():null,quick:w.form?110:this.sunk?24:110,target:this.at(this.t+.07/this.length),active:true,path:now,cock:w.cock,hold:1-clamp((pace(this.t)-.10)/.45,0,1)}}
   this.phase='follow';this.time=0;this.rest=this.at(1);
  }
  if(this.phase==='follow'){
   if(this.held&&this.time>this.lag)this.begin();else if(this.time>this.lag+(w.form?.16:this.kind==='sword'?.10:this.kind==='axe'?.145:.18)/(this.recovery??1))this.phase='ready';
   return {form:w.form?blend(FORMS.out,FORMS.back,clamp((this.time-.5*this.lag)/(.14+.4*this.lag),0,1)):this.sunk?this.floored():null,quick:this.sunk?24:undefined,target:this.rest,active:true,drive:WINDUP};
  }
  return {target:READY,active:false};
 }
 /** Where a hammer rests on the floor. high: how far above it the hand is, in metres (duel.js). */
 floored(){const d=clamp(((this.high??1)-.13)/WEAPONS.maul.end[1],.2,.97);return {hand:[.06,-.44,.40],blade:[.02,-d,Math.sqrt(1-d*d)],pole:[-.75,-.5,-.25]}}
 at(t){const s=pace(t),bend=Math.sin(Math.PI*s),o={};for(const k of ['sweep','raise'])o[k]=this.start[k]+(this.end[k]-this.start[k])*s+this.steer[k]*bend;const w=wayOf(this.own(this.way));if(w.form)return o;o.raise-=w.dip*(1-this.low)*bend;if(w.from.raise>-1)o.raise-=.65*this.low*bend;return o}
}
const WINDUP={freq:13,damp:1,accel:85},DAZED={freq:8,damp:1,accel:60};
