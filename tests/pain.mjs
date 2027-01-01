// The orc shows pain as hate, never as fear, and gets slower with every cut.
import assert from 'node:assert/strict';
import {Pain,PAIN} from '../src/pain.js';
const quiet={health:100,cutting:false,winding:false,down:false};
const p=new Pain(true);for(let i=0;i<120;i++)p.step(1/120,quiet);const calm={jaw:p.jaw,hate:p.hate,fire:p.fire};
p.hit(20,1,'torso',{health:85});assert(p.jaw>.5&&p.hate>.8&&p.fire>calm.fire,'the face is torn by pain on the very frame of the blow');
let bow=0,back=0;for(let i=0;i<240;i++){p.step(1/120,{...quiet,health:85});bow=Math.max(bow,p.pose.lean);back=Math.min(back,p.pose.nod);assert(p.hate>=.15&&p.fire>.8,'the eyes never go soft')}
assert(bow>.15&&back<-.15,'doubles up, head thrown back');assert(p.pose.rack<.05,'and stands up again');
// Small cuts add up, and now and then it roars.
let last=p.slow,walk=p.walk,roars=0;for(let n=0;n<9;n++){roars+=p.hit(12,-1,'armL',{health:80});for(let i=0;i<180;i++)p.step(1/120,{...quiet,health:80});assert(p.slow>=last-1e-3&&p.walk<=walk+1e-3);last=p.slow;walk=p.walk}
assert(last>1+PAIN.slow*.9&&walk<1-PAIN.walk*.9,'nine cuts: as slow as it gets');assert(roars===2,'roars twice on the way');
for(let i=0;i<480;i++)p.step(1/120,{...quiet,down:true});assert(p.fire<.1,'the eyes go out');
const man=new Pain;man.hit(30,1,'head',{health:10});man.step(.1,quiet);assert(man.slow===1&&man.pose.lean===0,'the player is not slowed');
console.log('PASS pain: slow',last.toFixed(2),'walk',walk.toFixed(2));
