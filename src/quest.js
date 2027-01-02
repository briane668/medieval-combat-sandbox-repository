import {parse,CELL} from './maze.js';
// How a dungeon is played: who waits where, when gates open and shut, resting, falling, the way out. Knows nothing of pictures; what has to be seen goes through `hooks`:
//   say(lines, then)  note(text, seconds)  dress(name)  show(visible)  settle()  clear()  moved()  ready()  sound(name)  finish({time, falls})
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),AWAY={x:0,z:-400};
export class Quest{
 constructor(level,{duel,story={},hooks,health}){
  Object.assign(this,{level,duel,story,hooks,health,maze:parse(level)});this.told=new Set;this.state='walk';this.time=this.falls=this.wait=this.look=0;this.key=false;this.host=null;this.wave=0;this.rested=false;this.mark={...this.maze.start};this.seen=new Map;
  duel.ground=(p,r)=>this.maze.confine(p,r);
 }
 get me(){return this.duel.me.actor.a}
 get room(){return this.maze.rooms[this.maze.roomAt(this.me)]}
 get aim(){const locked=this.maze.doors.some(d=>d.locked);return this.state==='fight'?'':!locked?'尋找出口':this.key?'鑰匙在手 · 找上鎖的門':'探索地城'}
 begin(){this.stand(this.mark);this.heal(1);this.dismiss();this.scout();this.tell('intro')}
 /** Each text is told once. */
 tell(id,then=()=>{}){const lines=this.story[id];if(!lines?.length||this.told.has(id))return then();this.told.add(id);this.hooks.say(lines,then)}
 /** Whole again, on both feet, at p (or where one is). The health of the other side hangs on the same body (see Duel), so it is kept. */
 stand(p=this.me){const {me,foe}=this.duel,mine=foe.lab.hp,theirs=me.lab.hp;Object.assign(this.me,{x:p.x,z:p.z,y:0});if(p!==this.me)this.me.yaw=Math.PI;me.reset();foe.lab.hp=mine;me.lab.hp=theirs;this.hooks.moved()}
 heal(part){const {foe}=this.duel;foe.lab.hp=Math.min(this.health(),Math.round(foe.lab.hp+part*this.health()))}
 place(spec,at){
  const {me,foe}=this.duel,a=foe.actor.a,mine=foe.lab.hp;Object.assign(a,{x:at.x,z:at.z,y:0,yaw:Math.atan2(this.me.x-at.x,this.me.z-at.z)});
  foe.reset(spec?.kind??foe.kind);foe.lab.hp=mine;me.lab.reset();me.lab.hp=spec?.health??100;foe.strike.way=1;foe.strike.guardWay=2;this.duel.brain.reset();this.duel.retarget();this.hooks.show(!!spec);this.hooks.moved();
 }
 dismiss(){this.host=null;this.duel.roam=true;this.place(null,AWAY)}
 summon(room,wave,at){this.host=room;this.wave=wave;this.place(this.hooks.dress(room.foe.who[wave]),at)}
 /** There is one body for all enemies: it waits in the next room that has not been fought for. */
 scout(){
  const here=this.room;if(!here)return;const next=[here,...here.doors.flatMap(d=>d.sides.filter(s=>s>=0).map(s=>this.maze.rooms[s]))].filter(r=>r.foe&&!r.foe.done).sort((a,b)=>far(a.foe,this.me)-far(b.foe,this.me))[0]??null;
  if(next===this.host)return;if(next)this.summon(next,0,next.foe);else this.dismiss();
 }
 /** Once for every time one comes close. */
 near(t,r){const in_=far(t,this.me)<r,was=this.seen.get(t);this.seen.set(t,in_);return in_&&!was}
 gates(dt){
  const room=this.state==='fight'||this.state==='dead'?this.host:null;
  for(const d of this.maze.doors){
   const close=far(d,this.me);d.hold=Math.max(0,(d.hold??0)-dt);
   if(room?.doors.includes(d))d.want=d.hold>0?1:0;
   else if(close<1.75){
    if(d.locked&&this.key){d.locked=false;this.hooks.note('用鑰匙打開了門',2)}
    if(d.locked){if(this.near(d,1.5))this.hooks.note('門鎖著，需要鑰匙',2)}
    else if(!d.want){d.want=1;d.swing=d.ns?(this.me.z>d.z?1:-1):(this.me.x>d.x?1:-1);this.hooks.sound('gate')}
   }else if(d.locked)this.near(d,1.5);
   d.open=Math.max(0,Math.min(1,d.open+Math.sign((d.want??0)-d.open)*Math.min(dt*2.6,Math.abs((d.want??0)-d.open))));
  }
 }
 step(dt){
  if(this.state==='done')return;this.time+=dt;this.gates(dt);
  if(this.state==='fight'&&this.wait>0&&(this.wait-=dt)<=0)this.after();
  if(this.state!=='walk')return;
  if((this.look-=dt)<=0){this.look=.2;this.scout()}
  const here=this.room;
  if(here?.foe&&!here.foe.done&&here===this.host&&here.doors.every(d=>far(d,this.me)>1.25)){this.fight();return}
  for(const t of this.maze.things){
   if(t.k==='K'&&!t.taken&&far(t,this.me)<.8){t.taken=this.key=true;this.hooks.sound('key');this.hooks.note('撿到鑰匙',2);this.tell('key')}
   else if(t.k==='R'&&this.near(t,1.9)){this.rested=true;this.mark=this.beside(t);this.stand();this.heal(1);this.hooks.note('休息 · 體力與傷勢全滿，倒下會從這裡再來',3);this.tell('camp')}
   else if(/[a-z]/.test(t.k)&&far(t,this.me)<1.1)this.tell(t.k);
  }
  const x=this.maze.exit;if(far(x,this.me)<1.4){this.state='leaving';this.tell('exit',()=>{this.state='done';this.hooks.finish({time:this.time,falls:this.falls})})}
 }
 beside(t){const m=this.maze;for(const [a,b] of [[0,1],[-1,0],[1,0],[0,-1]])if(!m.wall(t.c+a,t.r+b)&&!m.door(t.c+a,t.r+b)&&!'PBOFR'.includes(m.at(t.c+a,t.r+b)))return {x:t.x+a*CELL,z:t.z+b*CELL};return {x:t.x,z:t.z}}
 fight(){this.state='fight';this.wait=0;this.hooks.sound('gate');this.tell('before'+this.host.foe.key,()=>{this.duel.roam=false;this.duel.brain.reset();this.hooks.ready()})}
 /** Somebody fell. */
 down(who){if(this.state!=='fight')return;if(who===this.duel.me){this.state='dead';this.falls++;this.wait=0}else this.wait=2.4}
 after(){
  const {me}=this.duel;if((me.skew||me.tech?.busy||me.strike.phase!=='ready')&&(this.late=(this.late??0)+1)<10){this.wait=.4;return}this.late=0;
  const room=this.host,foe=room.foe;this.hooks.settle();
  if(this.wave+1<foe.who.length){
   // The next one comes in by the gate that is furthest away.
   const d=[...room.doors].sort((a,b)=>far(b,this.me)-far(a,this.me))[0],side=d.ns?[0,d.sides[1]===room.id?1:-1]:[d.sides[1]===room.id?1:-1,0];d.hold=1.6;d.swing=side[0]+side[1];
   if(me.skew)this.stand();this.summon(room,this.wave+1,{x:d.x+side[0]*.8,z:d.z+side[1]*.8});this.hooks.sound('gate');this.hooks.ready();return;
  }
  foe.done=true;this.state='walk';this.stand();this.heal(.35);this.dismiss();for(const d of room.doors)if(!d.locked)d.want=1;this.hooks.note('門開了 · 恢復部分體力',2.4);this.tell('after'+foe.key);
 }
 /** Back to the last rest. Rooms that were won stay won. */
 retry(){if(this.state==='done'||this.state==='leaving')return;const room=this.host;this.state='walk';this.wait=0;this.hooks.clear();this.dismiss();this.stand(this.mark);this.heal(1);if(room)for(const d of room.doors)d.want=0;this.look=0;this.scout()}
}
