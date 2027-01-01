// The orc shows pain as hate, never as fear, without dropping what it is doing, and gets slower with every cut.
import assert from 'node:assert/strict';
import {Pain,PAIN} from '../src/pain.js';
const quiet={health:100,cutting:false,winding:false,down:false};
const p=new Pain(true);for(let i=0;i<120;i++)p.step(1/120,quiet);const calm={jaw:p.jaw,hate:p.hate,fire:p.fire};
p.hit(20,1,'torso',{});assert(p.jaw>.2&&p.hate>.8&&p.fire>calm.fire,'the face is torn by pain on the very frame of the blow');
let bow=0,back=0;for(let i=0;i<240;i++){p.step(1/120,{...quiet,health:85});bow=Math.max(bow,p.pose.lean);back=Math.min(back,p.pose.nod);assert(p.hate>=.15&&p.fire>.8,'the eyes never go soft')}
assert(bow<.1&&back<-.1,'the head jerks, the body carries on');assert(p.pose.rack<.05,'no clawing');
// Small cuts add up, and only a lost limb makes it roar.
let last=p.slow,walk=p.walk,roars=0;for(let n=0;n<9;n++){roars+=p.hit(12,-1,'armL');for(let i=0;i<180;i++)p.step(1/120,{...quiet,health:80});assert(p.slow>=last-1e-3&&p.walk<=walk+1e-3);last=p.slow;walk=p.walk}
assert(last>1+PAIN.slow*.9&&walk<1-PAIN.walk*.9,'nine cuts: as slow as it gets');assert(roars===0,'it swallows them all');assert(p.hit(12,1,'armR',{lost:true}),'a lost limb makes it roar');
for(let i=0;i<480;i++)p.step(1/120,{...quiet,down:true});assert(p.fire<.1,'the eyes go out');
const man=new Pain;man.hit(30,1,'head');man.step(.1,quiet);assert(man.slow===1&&man.pose.lean===0,'the player is not slowed');
console.log('PASS pain: slow',last.toFixed(2),'walk',walk.toFixed(2));

// Match the 120 Hz duel step. Compare poses at equal times after contact.
function reaction(force,side,vertical,part,frames=12){
 const orc=new Pain(true);
 orc.hit(force,side,part,{vertical});
 for(let i=0;i<frames;i++)orc.step(1/120,quiet);
 return orc.pose;
}
const right=reaction(32,1,0,'upperL'),left=reaction(32,-1,0,'upperR');
assert(right.bank>.15&&right.twist<-.25&&right.tilt<0);
for(const key of ['bank','twist','tilt'])assert(Math.abs(left[key]+right[key])<.001,key+' mirrors blade travel');
assert(right.bank>2*reaction(9,1,0,'upperL').bank);
const chop=reaction(32,0,-1,'shinL'),rise=reaction(32,0,1,'head');
assert(chop.crouch>.25&&rise.crouch<.1&&rise.lean<-.18&&rise.nod<-.2);
assert(chop.bank===0&&rise.bank===0,'vertical hits do not pick a random side');
assert(reaction(32,1,0,'upperL',45).bank<0,'brace against the swing');
assert(Math.abs(reaction(32,1,0,'upperL',84).bank)<.001,'return to stance');
console.log('PASS directional recoil, weight, leg buckle, head snap and recovery');
