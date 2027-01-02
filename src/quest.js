import {parse,CELL} from './maze.js';
import {Hero,FLASK} from './hero.js';
// How a dungeon is played: who waits where, when gates open and shut, resting, falling, the way out. Knows nothing of pictures; what has to be seen goes through `hooks`:
//   say(lines, then)  note(text, seconds)  dress(name)  show(visible)  settle()  clear()  moved()  ready()  sound(name)  finish({time, falls, chests: [found, all]})
//   save()  something worth keeping has changed, see `data`   camp(first)  rested at a fire
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),AWAY={x:0,z:-400};
const print=map=>{let n=7;for(const c of map)n=(n*31+c.charCodeAt(0))|0;return n};
export class Quest{
 constructor(level,{duel,story={},hooks,health,hero=new Hero}){
  Object.assign(this,{level,duel,story,hooks,health,hero,maze:parse(level)});this.told=new Set;this.state='walk';this.time=this.falls=this.wait=this.look=this.worth=0;this.resumed=false;this.key=false;this.host=null;this.wave=0;this.rested=false;this.mark={...this.maze.start};this.seen=new Map;
  for(const t of this.chests)t.taken=hero.got.has(this.name(t.id));
  if(hero.run?.level===level.id)this.restore(hero.run);
  duel.ground=(p,r)=>this.maze.confine(p,r);
 }
 get chests(){return this.maze.things.filter(t=>t.k==='C')}
 name(id){return this.level.id+'/'+id}
 /** What has to outlive a closed page: the last rest, and what has been won, opened and told up to now. */
 get data(){const m=this.maze;return {level:this.level.id,map:print(this.level.map),mark:{x:this.mark.x,z:this.mark.z},rested:this.rested,key:this.key,time:Math.round(this.time),falls:this.falls,told:[...this.told],done:m.rooms.filter(r=>r.foe?.done).map(r=>r.foe.key),open:m.doors.filter(d=>d.lock&&!d.locked).map(d=>d.id)}}
 /** A map that was redrawn since then begins anew; what the hero has stays. */
 restore(s){
  const m=this.maze,list=v=>Array.isArray(v)?v:[],count=v=>Number.isFinite(v)?Math.max(0,v):0;if(s.map!==print(this.level.map))return;this.resumed=true;
  if(s.rested&&Number.isFinite(s.mark?.x)&&Number.isFinite(s.mark?.z)&&m.roomAt(s.mark)>=0){this.mark={x:s.mark.x,z:s.mark.z};this.rested=true}
  this.key=!!s.key;if(this.key)for(const t of m.things)if(t.k==='K')t.taken=true;this.time=count(s.time);this.falls=count(s.falls);this.told=new Set(list(s.told).filter(id=>this.story[id]));
  for(const r of m.rooms)if(r.foe&&list(s.done).includes(r.foe.key))r.foe.done=true;for(const d of m.doors)if(list(s.open).includes(d.id))d.locked=false;
 }
 keep(){this.hero.run=this.data;this.hooks.save?.()}
 /** Full health and full flasks. */
 refresh(){this.heal(1);this.duel.me.tech.flasks=this.hero.flasks}
 get atCamp(){return this.state==='walk'&&this.maze.things.some(t=>t.k==='R'&&far(t,this.me)<2.3)}
 /** The flask was emptied. */
 drunk(){this.heal(FLASK.heal);this.hooks.note('喝下藥水 · 剩 '+this.duel.me.tech.flasks+' 瓶',1.4)}
 get me(){return this.duel.me.actor.a}
 get room(){return this.maze.rooms[this.maze.roomAt(this.me)]}
 get aim(){const locked=this.maze.doors.some(d=>d.locked);return this.state==='fight'?'':!locked?'尋找出口':this.key?'鑰匙在手 · 找上鎖的門':'探索地城'}
 begin(){this.stand(this.mark);this.refresh();this.dismiss();this.scout();this.hero.at=this.level.id;this.keep();this.tell('intro')}
 /** Each text is told once. */
 tell(id,then=()=>{}){const lines=this.story[id];if(!lines?.length||this.told.has(id))return then();this.told.add(id);this.keep();this.hooks.say(lines,then)}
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
    if(d.locked&&this.key){d.locked=false;this.keep();this.hooks.note('用鑰匙打開了門',2)}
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
   if(t.k==='K'&&!t.taken&&far(t,this.me)<.8){t.taken=this.key=true;this.hooks.sound('key');this.hooks.note('撿到鑰匙',2);this.keep();this.tell('key')}
   else if(t.k==='C'&&!t.taken&&far(t,this.me)<1.15){t.taken=true;const got=this.hero.once(this.name(t.id),t.holds);this.hooks.sound('key');this.hooks.note('寶箱 · '+(got||'空的'),2.6);if(t.holds?.flask)this.duel.me.tech.flasks=Math.min(this.hero.flasks,this.duel.me.tech.flasks+t.holds.flask);this.keep()}
   else if(t.k==='R'&&this.near(t,1.9)){const first=!this.rested;this.rested=true;this.mark=this.beside(t);this.stand();this.refresh();this.hooks.note('休息 · 體力、傷勢與藥水全滿，倒下會從這裡再來',3);this.tell('camp',()=>this.hooks.camp?.(first));this.keep()}
   else if(/[a-z]/.test(t.k)&&far(t,this.me)<1.1)this.tell(t.k);
  }
  const x=this.maze.exit;if(far(x,this.me)<1.4){this.state='leaving';this.tell('exit',()=>{this.state='done';const all=this.chests;this.hero.cleared.add(this.level.id);this.hero.run=null;this.hero.at=this.level.next;this.hooks.save?.();this.hooks.finish({time:this.time,falls:this.falls,chests:[all.filter(t=>t.taken).length,all.length]})})}
 }
 beside(t){const m=this.maze;for(const [a,b] of [[0,1],[-1,0],[1,0],[0,-1]])if(!m.wall(t.c+a,t.r+b)&&!m.door(t.c+a,t.r+b)&&!'PBOFRC'.includes(m.at(t.c+a,t.r+b)))return {x:t.x+a*CELL,z:t.z+b*CELL};return {x:t.x,z:t.z}}
 fight(){this.state='fight';this.wait=this.worth=0;this.hooks.sound('gate');this.tell('before'+this.host.foe.key,()=>{this.duel.roam=false;this.duel.brain.reset();this.hooks.ready()})}
 /** Somebody fell. */
 down(who){if(this.state!=='fight')return;if(who===this.duel.me){this.state='dead';this.falls++;this.wait=0;this.keep()}else this.wait=2.4}
 after(){
  const {me}=this.duel;if((me.skew||me.tech?.busy||me.strike.phase!=='ready')&&(this.late=(this.late??0)+1)<10){this.wait=.4;return}this.late=0;
  const room=this.host,foe=room.foe;this.worth+=Math.round((this.duel.foe.species?.health??100)/5);this.hooks.settle();
  if(this.wave+1<foe.who.length){
   // The next one comes in by the gate that is furthest away.
   const d=[...room.doors].sort((a,b)=>far(b,this.me)-far(a,this.me))[0],side=d.ns?[0,d.sides[1]===room.id?1:-1]:[d.sides[1]===room.id?1:-1,0];d.hold=1.6;d.swing=side[0]+side[1];
   if(me.skew)this.stand();this.summon(room,this.wave+1,{x:d.x+side[0]*.8,z:d.z+side[1]*.8});this.hooks.sound('gate');this.hooks.ready();return;
  }
  foe.done=true;this.state='walk';this.stand();this.heal(.35);this.dismiss();for(const d of room.doors)if(!d.locked)d.want=1;
  // Silver every time; the point and what the fallen carried only once.
  const spoils=[this.hero.take({silver:this.worth}),this.hero.once(this.name('foe'+foe.key),{point:1,...foe.gives})].filter(Boolean).join(' · ');this.worth=0;
  this.hooks.note('門開了 · '+spoils,3.2);this.keep();this.tell('after'+foe.key);
 }
 /** Back to the last rest. Rooms that were won stay won. */
 retry(){if(this.state==='done'||this.state==='leaving')return;const room=this.host;this.state='walk';this.wait=0;this.hooks.clear();this.dismiss();this.stand(this.mark);this.refresh();if(room)for(const d of room.doors)d.want=0;this.look=0;this.scout()}
}
