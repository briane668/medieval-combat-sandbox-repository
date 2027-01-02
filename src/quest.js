import {Vector3} from 'three';
import {parse,CELL} from './maze.js';
import {Arena} from './arena.js';
import {Hero,FLASK} from './hero.js';
import {sane} from './items.js';
// How a dungeon is played: who is where and what it is doing, who has seen whom, resting, falling, the way out. No fight has a place of its own: it is
// wherever they meet, and whoever runs is followed. One enemy has a body at a time, the nearest; the others are only a place on the map until then.
// Knows nothing of pictures; what has to be seen goes through `hooks`:
//   say(lines, then)  note(text, seconds)  dress(name)  show(visible)  settle()  clear()  moved()  ready()  sound(name)  finish({time, falls, chests: [found, all]})
//   save()  something worth keeping has changed, see `data`   camp(first)  rested at a fire   got(item)  something was picked up
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),AWAY={x:0,z:-400},HEAP=24,SIGHT=7;
/** Metres and seconds. wake: how near an enemy has to be to get its body. see, hear: when it notices. fight: when it stands and fights. lose: when it gives up. */
const SENSE={wake:17,see:7.5,hear:2.3,sleep:1.25,fight:2.9,loose:4.4,lose:16,forget:7,patrol:5.2},HASTE={hunt:1.5,walk:.55,home:.8};
/** Bits as letters, for the store. */
const pack=a=>{let s='';for(let i=0;i<a.length;i+=4)s+=(a[i]|a[i+1]<<1|a[i+2]<<2|a[i+3]<<3).toString(16);return s},unpack=(s,a)=>{if(typeof s==='string')for(let i=0;i<a.length;i++)a[i]=parseInt(s[i>>2]??'0',16)>>(i&3)&1};
const print=map=>{let n=7;for(const c of map)n=(n*31+c.charCodeAt(0))|0;return n};
export class Quest{
 constructor(level,{duel,story={},hooks,health,hero=new Hero}){
  Object.assign(this,{level,duel,story,hooks,health,hero,maze:parse(level)});this.told=new Set;this.state='walk';this.time=this.falls=this.wait=this.look=0;this.resumed=false;this.key=false;this.host=null;this.chase=0;this.rested=false;this.mark={...this.maze.start};this.seen=new Map;/* what lies about to be picked up */this.ground=[];/* cells that were in sight, for the map */this.known=new Uint8Array(this.maze.W*this.maze.H);/* not the first time here */this.again=hero.cleared.has(level.id);
  for(const t of this.chests)t.taken=hero.got.has(this.name(t.id));
  if(hero.run?.level===level.id)this.restore(hero.run);
  duel.ground=(p,r,loose)=>this.maze.confine(p,r,loose);duel.maze=this.maze;duel.arena=this.arena=new Arena(this.maze);
 }
 get chests(){return this.maze.things.filter(t=>t.k==='C')}
 name(id){return this.level.id+'/'+id}
 /** What has to outlive a closed page: the last rest, and what has been won, opened and told up to now. */
 get data(){const m=this.maze;return {level:this.level.id,map:print(this.level.map),mark:{x:this.mark.x,z:this.mark.z},rested:this.rested,key:this.key,time:Math.round(this.time),falls:this.falls,told:[...this.told],done:m.foes.filter(f=>f.done).map(f=>f.key),open:m.doors.filter(d=>d.lock&&!d.locked).map(d=>d.id),seen:pack(this.known),ground:this.ground.map(({item:{b,r,l,s},x,z})=>({b,r,l,s,x,z}))}}
 /** A map that was redrawn since then begins anew; what the hero has stays. */
 restore(s){
  const m=this.maze,list=v=>Array.isArray(v)?v:[],count=v=>Number.isFinite(v)?Math.max(0,v):0;if(s.map!==print(this.level.map))return;this.resumed=true;
  if(s.rested&&Number.isFinite(s.mark?.x)&&Number.isFinite(s.mark?.z)&&m.roomAt(s.mark)>=0){this.mark={x:s.mark.x,z:s.mark.z};this.rested=true}
  this.key=!!s.key;if(this.key)for(const t of m.things)if(t.k==='K')t.taken=true;this.time=count(s.time);this.falls=count(s.falls);this.told=new Set(list(s.told).filter(id=>this.story[id]));
  for(const f of m.foes)if(list(s.done).includes(f.key))f.done=true;for(const d of m.doors)if(list(s.open).includes(d.id))d.locked=false;
  unpack(s.seen,this.known);
  for(const g of list(s.ground).slice(0,HEAP)){const item=sane(g);if(item&&Number.isFinite(g.x)&&Number.isFinite(g.z)&&this.dry(g))this.ground.push({item,x:g.x,z:g.z,age:0})}
 }
 keep(){this.hero.run=this.data;this.hooks.save?.()}
 /** Full health and full flasks. */
 refresh(){this.heal(1);this.duel.me.tech.flasks=this.hero.flasks}
 get atCamp(){return this.state==='walk'&&this.maze.things.some(t=>t.k==='R'&&far(t,this.me)<2.3)}
 /** The flask was emptied. */
 drunk(){this.heal(FLASK.heal*(1+this.hero.sum.flask/100));this.hooks.note('喝下藥水 · 剩 '+this.duel.me.tech.flasks+' 瓶',1.4)}
 get me(){return this.duel.me.actor.a}
 get room(){return this.maze.rooms[this.maze.roomAt(this.me)]}
 get aim(){const locked=this.maze.doors.some(d=>d.locked);return this.state==='fight'?'牠在追你':!locked?'尋找出口':this.key?'鑰匙在手 · 找上鎖的門':'探索地城'}
 begin(){this.stand(this.mark);this.refresh();this.dismiss();this.scout();this.hero.at=this.level.id;this.keep();this.tell('intro')}
 /** Each text is told once. */
 tell(id,then=()=>{}){const lines=this.story[id];if(!lines?.length||this.told.has(id))return then();this.told.add(id);this.keep();this.hooks.say(lines,then)}
 /** Whole again, on both feet, at p (or where one is). The health of the other side hangs on the same body (see Duel), so it is kept. */
 stand(p=this.me){const {me,foe}=this.duel,mine=foe.lab.hp,theirs=me.lab.hp;this.duel.release(me);Object.assign(this.me,{x:p.x,z:p.z,y:0});if(p!==this.me)this.me.yaw=Math.PI;me.reset();foe.lab.hp=mine;me.lab.hp=theirs;this.hooks.moved()}
 heal(part){const {foe}=this.duel;foe.lab.hp=Math.min(this.health(),Math.round(foe.lab.hp+part*this.health()))}
 place(spec,at){
  const {me,foe}=this.duel,a=foe.actor.a,mine=foe.lab.hp;Object.assign(a,{x:at.x,z:at.z,y:0,yaw:(at.x*7.3+at.z*3.1)%6.28});
  foe.reset(spec?.kind??foe.kind);foe.lab.hp=mine;me.lab.reset();me.lab.hp=spec?.health??100;foe.strike.way=1;foe.strike.guardWay=2;this.duel.brain.reset();this.duel.retarget();this.hooks.show(!!spec);this.hooks.moved();
 }
 dismiss(){if(this.host)Object.assign(this.host,this.host.home);this.host=null;this.duel.roam=true;this.duel.about=false;this.place(null,AWAY)}
 summon(foe){this.host=foe;this.duel.about=true;this.place(this.hooks.dress(foe.who),foe);/* who was nearly dead stays so */if(foe.hp)this.duel.me.lab.hp=foe.hp;this.calm()}
 get foe(){return this.duel.foe.actor.a}
 /** Back to what it does when nobody is about. */
 calm(){const {foe}=this.duel;Object.assign(this,{alert:0,chase:0,blind:0,stray:0,post:null,pause:1});foe.unaware=true;foe.stung=false;foe.dozing=this.host.does==='sleep';foe.gaze=null;if(foe.dozing)foe.kneel=1;this.duel.prowl.set(0,0,0);this.duel.roam=true}
 /** There is one body for all enemies: it goes to the nearest that still lives. */
 scout(){
  const next=this.maze.foes.filter(f=>!f.done&&far(f,this.me)<SENSE.wake).sort((a,b)=>far(a,this.me)-far(b,this.me))[0]??null,h=this.host;
  if(next===h)return;if(h&&far(h,this.me)<SENSE.wake+1&&(!next||far(next,this.me)+2.5>far(h,this.me)))return;if(h)h.hp=this.duel.foe.failing?this.duel.me.lab.hp:0;if(next){if(h)Object.assign(h,h.home);this.summon(next)}else this.dismiss();
 }
 /** Where to go next on the way to somewhere: the furthest spot of the path that can be walked to in a straight line. */
 toward(to){
  const m=this.maze,a=this.foe;if(m.sees(a,to,true))return new Vector3(to.x-a.x,0,to.z-a.z);const way=m.path(a,to,d=>!d.locked);if(!way||way.length<2)return null;
  let n=way[1];for(const p of way.slice(2,7))if(m.sees(a,p,true))n=p;else break;return new Vector3(n.x-a.x,0,n.z-a.z);
 }
 /** Nobody noticed yet: it stands, sleeps or walks its round. */
 idle(dt){
  const {duel,host}=this,{foe,me}=duel,d=far(this.foe,this.me),seen=this.maze.sees(this.foe,this.me),a=this.foe,cos=d>.01?((this.me.x-a.x)*Math.sin(a.yaw)+(this.me.z-a.z)*Math.cos(a.yaw))/d:1;Object.assign(host,{x:a.x,z:a.z});
  const asleep=host.does==='sleep',heard=d<(asleep?SENSE.sleep:SENSE.hear)&&seen,sight=!asleep&&seen&&d<SENSE.see&&cos>.2;
  this.alert=Math.max(0,this.alert+dt*(heard||sight?asleep?.35:d<3.5?3.2:1.5:-.5));if(this.alert>.5||foe.stung||foe.down){this.fight();return}
  duel.haste=HASTE.walk;duel.prowl.set(0,0,0);if(asleep||foe.failing||foe.floored)return;if((this.pause-=dt)>0)return;
  if(!this.post){const k=host.does==='patrol',near=k?this.beat():far(host.home,a)>.6?[host.home]:[];this.post=near.length?near[Math.floor(Math.random()*near.length)]:null;this.stray=0;if(!this.post){this.pause=3;const t=Math.random()*6.28;foe.gaze={x:a.x+Math.sin(t),z:a.z+Math.cos(t)};return}}
  const go=this.toward(this.post);this.stray+=dt;if(!go||go.length()<.3||this.stray>12){this.post=null;this.pause=1+Math.random()*2.5;return}duel.prowl.copy(go.normalize());
 }
 /** Floor that a patrol may walk to. */
 beat(){const m=this.maze,{home}=this.host,list=[];for(let r=0;r<m.H;r++)for(let c=0;c<m.W;c++){const p={x:m.X(c),z:m.Z(r)};if(!m.wall(c,r)&&!m.pit(c,r)&&!m.door(c,r)&&!'PFRCO'.includes(m.at(c,r))&&far(p,home)<SENSE.patrol&&far(p,this.foe)>2&&m.sees(home,p,true))list.push(p)}return list}
 /** It knows. Far away it runs after the player, close by it fights. */
 hunt(dt){
  const {duel}=this,{foe,me}=duel,d=far(this.foe,this.me),open=this.maze.sees(this.foe,this.me,true);Object.assign(this.host,{x:this.foe.x,z:this.foe.z});
  if(foe.down||me.down)return;this.blind=open?0:this.blind+dt;
  if(!duel.roam){if((d>SENSE.loose||this.blind>.7)&&!me.skew&&!me.tech?.busy&&me.strike.phase!=='wind'&&!me.strike.cutting&&!foe.hook){duel.roam=true;this.chase=0}return}
  if(d<SENSE.fight&&open){duel.roam=false;duel.prowl.set(0,0,0);duel.brain.reset();duel.brain.rest=.35;return}
  // No strength to run after anybody.
  if(foe.failing){duel.prowl.set(0,0,0);foe.gaze=this.me;if(d>SENSE.loose*1.6||this.blind>4){this.state='walk';this.calm();foe.dozing=false}return}
  this.chase+=dt;const go=this.toward(this.me);duel.haste=HASTE.hunt/(foe.tempo??1);duel.prowl.set(0,0,0);if(go&&go.length()>.05)duel.prowl.copy(go.normalize());else foe.gaze=this.me;
  if(d>SENSE.lose||this.chase>SENSE.forget&&!this.maze.sees(this.foe,this.me)){this.state='walk';duel.me.lab.hp=foe.species?.health??100;this.calm();foe.dozing=false;foe.unaware=true;this.hooks.note('甩開了',1.4);this.keep()}
 }
 /** Once for every time one comes close. */
 near(t,r){const in_=far(t,this.me)<r,was=this.seen.get(t);this.seen.set(t,in_);return in_&&!was}
 gates(dt){
  for(const d of this.maze.doors){
   const close=far(d,this.me);
   if(this.host&&!d.locked&&!d.want&&(this.duel.prowl.lengthSq()>0)&&far(d,this.foe)<1.5){d.want=1;d.swing=d.ns?(this.foe.z>d.z?1:-1):(this.foe.x>d.x?1:-1);this.hooks.sound('gate')}
   if(close<1.75){
    if(d.locked&&this.key){d.locked=false;this.keep();this.hooks.note('用鑰匙打開了門',2)}
    if(d.locked){if(this.near(d,1.5))this.hooks.note('門鎖著，需要鑰匙',2)}
    else if(!d.want){d.want=1;d.swing=d.ns?(this.me.z>d.z?1:-1):(this.me.x>d.x?1:-1);this.hooks.sound('gate')}
   }else if(d.locked)this.near(d,1.5);
   d.open=Math.max(0,Math.min(1,d.open+Math.sign((d.want??0)-d.open)*Math.min(dt*2.6,Math.abs((d.want??0)-d.open))));
  }
 }
 step(dt){
  if(this.state==='done')return;this.time+=dt;this.gates(dt);
  if(this.state==='fight'){if(this.wait>0){if((this.wait-=dt)<=0)this.after()}else this.hunt(dt)}
  if((this.glance=(this.glance??0)-dt)<=0){this.glance=.25;this.chart()}
  if(this.state!=='walk')return;
  if(this.ground.length)this.gather(dt);
  if((this.look-=dt)<=0){this.look=.2;this.scout()}
  if(this.host){this.idle(dt);if(this.state!=='walk')return}
  for(const t of this.maze.things){
   if(t.k==='K'&&!t.taken&&far(t,this.me)<.8){t.taken=this.key=true;this.hooks.sound('key');this.hooks.note('撿到鑰匙',2);this.keep();this.tell('key')}
   else if(t.k==='C'&&!t.taken&&far(t,this.me)<1.15){t.taken=true;const fresh=!this.hero.got.has(this.name(t.id)),got=this.hero.once(this.name(t.id),t.holds);this.spill(t,this.spoils(.4,fresh?1:0));this.hooks.sound('key');this.hooks.note('寶箱 · '+(got||'空的'),2.6);if(t.holds?.flask)this.duel.me.tech.flasks=Math.min(this.hero.flasks,this.duel.me.tech.flasks+t.holds.flask);this.keep()}
   else if(t.k==='R'&&this.near(t,1.9)){const first=!this.rested;this.rested=true;this.mark=this.beside(t);this.stand();this.refresh();this.hero.restock(this.hero.depth(this.level.floor??0,this.level.id));this.hooks.note('休息 · 體力、傷勢與藥水全滿，倒下會從這裡再來',3);this.tell('camp',()=>this.hooks.camp?.(first));this.keep()}
   else if(/[a-z]/.test(t.k)&&far(t,this.me)<1.1)this.tell(t.k);
  }
  const x=this.maze.exit;if(far(x,this.me)<1.4){this.state='leaving';this.tell('exit',()=>{this.state='done';const all=this.chests;/* what still fits comes along */for(const g of this.ground.splice(0))if(this.hero.stow(g.item))this.hooks.got?.(g.item);this.hero.cleared.add(this.level.id);this.hero.run=null;this.hero.at=this.level.next;this.hooks.save?.();this.hooks.finish({time:this.time,falls:this.falls,chests:[all.filter(t=>t.taken).length,all.length]})})}
 }
 beside(t){const m=this.maze;for(const [a,b] of [[0,1],[-1,0],[1,0],[0,-1]])if(!m.wall(t.c+a,t.r+b)&&!m.door(t.c+a,t.r+b)&&!'PBJOFRC_'.includes(m.at(t.c+a,t.r+b)))return {x:t.x+a*CELL,z:t.z+b*CELL};return {x:t.x,z:t.z}}
 /** It has noticed. */
 /** Whoever is caught off guard does not get to stop the world: the same words pass by as a notice. */
 fight(){const {foe}=this.duel,caught=foe.stung||!!foe.floored,id='before'+this.host.key,lines=this.story[id];this.state='fight';this.wait=this.chase=this.blind=0;foe.unaware=foe.dozing=false;foe.gaze=null;foe.stung=false;this.hooks.sound('alarm');if(caught&&lines?.length&&!this.told.has(id)){this.told.add(id);this.keep();this.hooks.note(lines.map(l=>l[1]).join(''),4);this.hooks.ready()}else this.tell(id,()=>this.hooks.ready())}
 /** What can be seen from here goes onto the map. */
 chart(){
  const m=this.maze,a=this.me,c0=Math.round((a.x-m.X(0))/CELL),r0=Math.round((a.z-m.Z(0))/CELL);
  for(let r=Math.max(0,r0-SIGHT);r<=Math.min(m.H-1,r0+SIGHT);r++)for(let c=Math.max(0,c0-SIGHT);c<=Math.min(m.W-1,c0+SIGHT);c++){const i=r*m.W+c;if(!this.known[i]&&!m.wall(c,r)&&Math.hypot(c-c0,r-r0)<=SIGHT&&m.sees(a,{x:m.X(c),z:m.Z(r)}))this.known[i]=1}
 }
 /** Somewhere one can stand and stoop. */
 dry(p){return this.maze.roomAt(p)>=0&&!'_=^PBJOFRCXU'.includes(this.maze.what(p))}
 /** Things fall to the floor next to p; into the hero's lap if there is no floor. Everybody hands out one item more than that now and then. */
 spill(p,items){
  let n=0;for(const item of items){let at=null;for(let i=0;i<10&&!at;i++,n++){const a=n*2.4+.9,q={x:p.x+Math.sin(a)*(.45+.05*n),z:p.z+Math.cos(a)*(.45+.05*n)};if(this.dry(q)&&!this.ground.some(g=>far(g,q)<.35))at=q}
   at??={x:this.me.x,z:this.me.z};this.ground.push({item,...at,age:0})}
  while(this.ground.length>HEAP)this.ground.shift();if(items.length)this.hooks.sound('loot');
 }
 /** least: how good the first one is at least. */
 spoils(chance,least=0){const d=this.hero.depth(this.level.floor??0,this.level.id),h=this.hero,out=[h.loot(d,least)];if(h.dice()<chance)out.push(h.loot(d));if(h.spare){out.push(h.spare);h.spare=null}return out}
 gather(dt){
  for(const g of [...this.ground]){
   // It lies there for a moment before it is taken: one wants to see what it is.
   if((g.age+=dt)<.9)continue;if(far(g,this.me)>.85){g.full=false;continue}if(g.full)continue;
   if(this.hero.stow(g.item)){this.ground.splice(this.ground.indexOf(g),1);this.hooks.sound('loot');this.hooks.got?.(g.item);this.keep()}else{g.full=true;this.hooks.note('背包滿了 · 打開物品欄整理或賣掉一些',2)}
  }
 }
 /** Somebody fell. */
 down(who){if(who===this.duel.me){if(this.state==='dead')return;this.state='dead';this.falls++;this.wait=0;this.duel.prowl.set(0,0,0);this.keep();return}if(!this.host)return;this.state='fight';this.wait=2.4;this.duel.roam=true;this.duel.prowl.set(0,0,0)}
 after(){
  const {me}=this.duel;if((me.skew||me.hold||me.floored||me.tech?.busy||me.strike.phase!=='ready')&&(this.late=(this.late??0)+1)<12){this.wait=.3;return}this.late=0;
  const foe=this.host,where={x:this.foe.x,z:this.foe.z},worth=Math.round((this.duel.foe.species?.health??100)/5);this.hooks.settle();foe.done=true;this.state='walk';this.stand();this.heal(.35);this.dismiss();
  // Silver every time; the point and what the fallen carried only once.
  const first=!this.hero.got.has(this.name('foe'+foe.key));
  const spoils=[this.hero.take({silver:Math.round(worth*(1+this.hero.sum.silver/100))}),this.hero.once(this.name('foe'+foe.key),{point:1,...foe.gives})].filter(Boolean).join(' · ');
  this.hero.stale=true;if(first||this.hero.dice()<.6)this.spill(where,this.spoils(.35,first?foe.prize??1:0));
  this.hooks.note('戰利品 · '+spoils,3.2);this.keep();this.tell('after'+foe.key);
 }
 /** Back to the last rest. Who was beaten stays beaten; barrels are back where they were. */
 retry(){if(this.state==='done'||this.state==='leaving')return;this.state='walk';this.wait=0;this.hooks.clear();this.arena.reset();this.dismiss();for(const f of this.maze.foes)Object.assign(f,f.home,{hp:0});this.stand(this.mark);this.refresh();this.look=0;this.scout()}
}
