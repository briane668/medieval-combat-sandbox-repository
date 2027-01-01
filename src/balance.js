// Pressure is separate from wounds. All timers use duel time, including hit stop.
export const BALANCE={stumble:50,break:100,delay:1.8,decay:24,kneel:1.45,grace:1.8};
export class Balance{
 constructor(){this.value=0;this.delay=0;this.broken=0;this.grace=0;this.stumble=0}
 step(dt){
  this.stumble=Math.max(0,this.stumble-dt);
  if(this.broken>0){
   this.broken=Math.max(0,this.broken-dt);
   if(!this.broken){this.value=0;this.grace=BALANCE.grace}
  }else if(this.grace>0)this.grace=Math.max(0,this.grace-dt);
  else if(this.delay>0)this.delay=Math.max(0,this.delay-dt);
  else this.value=Math.max(0,this.value-BALANCE.decay*dt);
 }
 add(amount){
  if(this.broken||this.grace)return;
  const before=this.value;
  this.delay=BALANCE.delay;
  this.value=Math.min(BALANCE.break,before+amount);
  if(this.value===BALANCE.break){
   this.stumble=0;this.broken=BALANCE.kneel;
   return 'break';
  }
  if(before<BALANCE.stumble&&this.value>=BALANCE.stumble){
   this.stumble=.55;
   return 'stumble';
  }
 }
}
