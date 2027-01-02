import RAPIER from '@dimforge/rapier3d-compat';
import {Quaternion,Vector3} from 'three';
import {CELL,DEPTH} from './maze.js';
import {SCALE} from './castle/pose.js';
// The world that everybody shares: gravity, walls, and the things that can be kicked, lifted, thrown, broken and set on fire.
// The two worlds of physics.js only know what a blade cuts. This one always runs one step for one step of the fight.
// Who walks is not in here as a body: people are kept apart from things by hand, so that nobody is ever pushed through a wall.
// Call initPhysics() first.
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
export const BARREL={r:.255,h:.64,weight:26};
/** punt: m/s a kicked barrel gets, throw: a thrown one. smash: how hard a full stop has to be to break one. */
export const MIGHT={punt:7.4,throw:9.2,smash:6.4,spill:2.6,hurts:2.3,topples:4.2};
/** Fire: how far a burst reaches, what it costs, and how long its pool burns. burn: seconds and damage per second on somebody. */
export const FIRE={wide:1.75,damage:26,pool:5.5,size:.78,burn:3.2,bite:7};
const GRAVITY=12,PLANKS=7,JOINTS=[0,1,2,11,12,13,14];
export class Arena{
 /** things: [{kind:'barrel'|'oil', x, z}]. Without a maze: a flat floor with an edge. */
 constructor(maze=null,things=maze?maze.things.filter(t=>'BJ'.includes(t.k)).map(t=>({kind:t.k==='J'?'oil':'barrel',x:t.x,z:t.z})):[],area={x:3.1,back:-2.7,front:3.1}){
  this.maze=maze;this.world=new RAPIER.World({x:0,y:-GRAVITY,z:0});this.world.timestep=1/120;this.time=0;this.props=[];this.planks=[];this.fires=[];this.gates=[];this.fuses=[];this.was=new Map;
  const still=this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()),box=(x,y,z,w,h,d)=>this.world.createCollider(RAPIER.ColliderDesc.cuboid(w,h,d).setTranslation(x,y,z).setFriction(.8).setRestitution(.1),still);
  if(maze){
   // Cells of a kind in one row are one long box: fewer seams for a rolling barrel to catch on.
   const rows=(is,y,h)=>{for(let r=0;r<maze.H;r++)for(let c=0;c<maze.W;c++){if(!is(c,r))continue;let n=1;while(c+n<maze.W&&is(c+n,r))n++;box((maze.X(c)+maze.X(c+n-1))/2,y,maze.Z(r),n*CELL/2,h,CELL/2);c+=n-1}},near=(c,r)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(!maze.wall(c+a,r+b))return true;return false};
   rows((c,r)=>maze.wall(c,r)&&near(c,r),1,2);rows((c,r)=>!maze.wall(c,r)&&!maze.pit(c,r),-.5,.5);rows((c,r)=>maze.pit(c,r),-DEPTH-.5,.5);
   const post=(x,z,r,h)=>this.world.createCollider(RAPIER.ColliderDesc.cylinder(h/2,r).setTranslation(x,h/2,z).setFriction(.7),still);
   for(const t of maze.things){if(t.k==='P')post(t.x,t.z,.32,2.3);if(t.k==='F')post(t.x,t.z,.28,1.1);if(t.k==='R')post(t.x,t.z,.34,.2);if(t.k==='C')box(t.x,.25,t.z,.36,.25,.24);if(t.k==='O')box(t.x,.4,t.z+CELL/2,.42,.4,.95)}
   for(const d of maze.doors){this.gates.push({d,col:box(d.x,1,d.z,d.ns?CELL/2:.06,1,d.ns?.06:CELL/2)});for(const s of [-.72,.72])box(d.x+(d.ns?s:0),1,d.z+(d.ns?0:s),.1,1,.1)}
  }else{box(0,-.5,0,9,.5,9);const w=(area.front-area.back)/2,m=(area.front+area.back)/2;box(-area.x-.5,1,m,.5,2,w+1);box(area.x+.5,1,m,.5,2,w+1);box(0,1,area.back-.5,area.x+1,2,.5);box(0,1,area.front+.5,area.x+1,2,.5)}
  for(const t of things)this.add(t.kind,t.x,t.z);this.reset();
 }
 add(kind,x,z){
  const body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(.25).setAngularDamping(.7).setCcdEnabled(true)),col=this.world.createCollider(RAPIER.ColliderDesc.cylinder(BARREL.h/2,BARREL.r).setFriction(.65).setRestitution(.16).setMass(BARREL.weight),body);
  const p={kind,body,col,home:[x,z],at:V(),q:new Quaternion,was:V(),turn:new Quaternion,v:V(),gone:false,hp:2,live:null,held:null};this.props.push(p);return p;
 }
 /** Everything back in its place, whole. */
 reset(){for(const p of this.props){p.gone=false;p.hp=2;p.live=null;this.loose(p);p.body.setEnabled(true);p.body.setTranslation({x:p.home[0],y:BARREL.h/2+.002,z:p.home[1]},true);p.body.setRotation({x:0,y:0,z:0,w:1},true);p.body.setLinvel({x:0,y:0,z:0},true);p.body.setAngvel({x:0,y:0,z:0},true);this.read(p);p.was.copy(p.at);p.turn.copy(p.q);p.v.set(0,0,0)}
  for(const p of this.planks)this.world.removeRigidBody(p.body);this.planks=[];this.fires=[];this.fuses=[];this.was.clear();return this}
 free(){this.world.free()}
 read(p){const t=p.body.translation(),r=p.body.rotation();p.at.set(t.x,t.y,t.z);p.q.set(r.x,r.y,r.z,r.w)}
 /** The nearest thing in front of somebody. wide: cosine of how far to the side. */
 ahead(f,reach=1.2,wide=.45){
  const a=f.actor.a;let best=null,least=reach;for(const p of this.props){if(p.gone||p.held||p.at.y>1.2||p.at.y<0)continue;const x=p.at.x-a.x,z=p.at.z-a.z,far=hyp(x,z);if(far<least&&(far<.3||(x*Math.sin(a.yaw)+z*Math.cos(a.yaw))/far>wide)){least=far;best=p}}return best;
 }
 /** Send something flying. way: where it should go; a target within reach of it is aimed at. */
 fling(p,by,speed,lift=1.5,target=null){
  const a=by.actor.a,way=V(Math.sin(a.yaw),0,Math.cos(a.yaw)),v=way.clone().multiplyScalar(speed);v.y=lift;
  if(target){const to=target.clone().sub(p.at),far=hyp(to.x,to.z),t=far/speed;if(far>.1&&(to.x*way.x+to.z*way.z)/far>.72){v.x=to.x/far*speed;v.z=to.z/far*speed;v.y=clamp((to.y+.5*GRAVITY*t*t)/Math.max(t,.05),0,5)}}
  this.loose(p);p.body.setLinvel(v,true);p.body.setAngvel({x:v.z*2.2,y:(Math.sin(this.time*7))*2,z:-v.x*2.2},true);p.body.setLinearDamping(0);p.v.copy(v);p.live={by,t:0};
 }
 take(p,by){p.held=by;p.live=null;p.col.setSensor(true);p.body.setGravityScale(0,true)}
 /** In nobody's hands. */
 loose(p){p.held=null;p.col.setSensor(false);p.body.setGravityScale(1,true)}
 /** Where the hands have it now. */
 carry(p,at,q){p.body.setTranslation(at,true);p.body.setRotation(q,true);p.body.setLinvel({x:0,y:0,z:0},true);p.body.setAngvel({x:0,y:0,z:0},true);p.at.copy(at);p.q.copy(q)}
 drop(p){this.loose(p);p.body.setLinvel({x:0,y:0,z:0},true)}
 /** In pieces. Oil does not break, it goes up in flames. */
 smash(p,duel,events,way=V()){
  if(p.gone)return;if(p.held){p.held.hold=null;p.held=null}p.gone=true;p.live=null;p.body.setEnabled(false);const point=p.at.clone();
  if(p.kind==='oil'){this.burst(point,duel,events);return}
  events.push({type:'smash',point,way});
  for(let i=0;i<PLANKS;i++){
   const a=i/PLANKS*Math.PI*2,out=V(Math.cos(a),0,Math.sin(a)),q=new Quaternion().setFromAxisAngle(V(0,1,0),-a).premultiply(p.q),at=out.clone().multiplyScalar(.2).applyQuaternion(p.q).add(point);at.y=Math.max(.1,at.y);
   const body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(at.x,at.y,at.z).setRotation(q).setAngularDamping(.8).setLinvel(way.x*.45+out.x*2.1,1.6+(i%3)*.5,way.z*.45+out.z*2.1).setAngvel({x:out.z*7,y:i%2?5:-5,z:-out.x*7}));
   this.world.createCollider(RAPIER.ColliderDesc.cuboid(.018,.28,.07).setFriction(.8).setRestitution(.2).setMass(2).setCollisionGroups(0x00020001),body);
   const k={body,at,q,was:at.clone(),turn:q.clone(),life:0};this.planks.push(k);
  }
  while(this.planks.length>28)this.world.removeRigidBody(this.planks.shift().body);
 }
 burst(point,duel,events){
  events.push({type:'burst',point:point.clone()});this.fires.push({x:point.x,z:point.z,r:FIRE.size,t:FIRE.pool,low:!!this.maze?.over(point)});
  for(const o of this.props){if(o.gone)continue;const d=o.at.clone().sub(point),far=d.length();if(far>FIRE.wide+.25)continue;if(o.kind==='oil')this.fuses.push({p:o,t:.14});else if(!o.held){d.normalize().multiplyScalar(4.5*(1-far/3));o.body.applyImpulse({x:d.x*BARREL.weight,y:2.4*BARREL.weight,z:d.z*BARREL.weight},true)}}
  for(const f of [duel.me,duel.foe]){if(f.down||duel.absent(f))continue;const to=f.at.sub(V(point.x,0,point.z)),far=to.length();if(far>FIRE.wide)continue;const k=1-.55*far/FIRE.wide;if(far<.05)to.set(0,0,1);to.normalize();duel.ignite(f,events);if(far<1.25)duel.topple(f,to,3.8*k,events)||f.push.addScaledVector(to,4*k);else f.push.addScaledVector(to,3.4*k);duel.harm(f,Math.round(FIRE.damage*k*(f===duel.me?.7:1)),{point:f.at.setY(.9),way:to,speed:3},events,'burst')}
 }
 /** Steel against wood. */
 chop(f,duel,events){
  const s=f.strike;if(!s.cutting){f.chopped=false;return}if(f.chopped||!f.sharp||!f.grip)return;const a=f.pose.grip,b=f.pose.end,u=b.clone().sub(a),n=u.lengthSq();
  for(const p of this.props){if(p.gone||p.held)continue;const t=clamp(p.at.clone().sub(a).dot(u)/n,0,1),near=a.clone().addScaledVector(u,t),d=p.at.clone().sub(near);if(hyp(d.x,d.z)>BARREL.r+.02||d.y<-(p.kind==='oil'?.45:.75)||d.y>.45)continue;
   f.chopped=true;const way=p.at.clone().sub(f.at).setY(0).normalize();p.hp-=f.kind==='maul'?2:1;p.body.applyImpulse({x:way.x*BARREL.weight*2.4,y:BARREL.weight*.9,z:way.z*BARREL.weight*2.4},true);events.push({type:'chop',point:near,way});if(p.hp<=0)this.smash(p,duel,events,way.multiplyScalar(3));return}
 }
 /** One step of 1/120 s. */
 step(duel,dt,events){
  this.time+=dt;
  for(const {d,col} of this.gates){const on=this.maze.shut(d);if(col.isEnabled()!==on)col.setEnabled(on)}
  for(const p of [...this.props,...this.planks]){p.was.copy(p.at);p.turn.copy(p.q)}
  const folk=[duel.me,duel.foe].filter(f=>!duel.absent(f));
  for(const f of folk)if(!f.down&&!f.floored)this.chop(f,duel,events);
  this.world.step();
  for(const u of [...this.fuses])if((u.t-=dt)<=0){this.fuses.splice(this.fuses.indexOf(u),1);if(!u.p.gone)this.smash(u.p,duel,events)}
  for(const p of this.props){
   if(p.gone||p.held)continue;if(p.body.isSleeping()&&!folk.some(f=>hyp(f.actor.a.x-p.at.x,f.actor.a.z-p.at.z)<1.4))continue;
   this.read(p);const l=p.body.linvel(),v=V(l.x,l.y,l.z),stop=p.v.distanceTo(v);p.v.copy(v);
   if(p.at.y<-DEPTH-1){p.gone=true;p.body.setEnabled(false);continue}
   if(!p.live&&!p.body.linearDamping())p.body.setLinearDamping(.3);
   if(p.live){
    p.live.t+=dt;
    // A sudden stop: it has met a wall or the floor.
    if(stop>(p.kind==='oil'?MIGHT.spill:MIGHT.smash)&&p.live.t>.03){this.smash(p,duel,events,v);continue}
    if(stop>1.6)events.push({type:'bump',point:p.at.clone(),force:stop});
    if(p.live.t>.2&&v.length()<1)p.live=null;
   }
   if(p.kind==='oil'&&this.fires.some(f=>hyp(f.x-p.at.x,f.z-p.at.z)<f.r+.2)&&!this.fuses.some(u=>u.p===p))this.fuses.push({p,t:.35});
   for(const f of folk)if(this.meet(p,f,duel,dt,events))break;
  }
  for(const f of folk)this.was.set(f,[f.actor.a.x,f.actor.a.z]);
  for(const k of this.planks){k.life+=dt;if(!k.body.isSleeping())this.read(k)}
  this.planks=this.planks.filter(k=>k.life<9||(this.world.removeRigidBody(k.body),false));
  for(const f of this.fires){f.t-=dt;if(!f.low)for(const w of folk)if(!w.down&&hyp(w.actor.a.x-f.x,w.actor.a.z-f.z)<f.r+.08)duel.ignite(w,events)}
  this.fires=this.fires.filter(f=>f.t>0);
 }
 /** A thing and somebody. @returns true when the thing is no more */
 meet(p,f,duel,dt,events){
  const a=f.actor.a,limp=f.doll&&f.down||f.floored?.phase==='fall';
  if(limp){ // a body that lies or flies pushes with whatever part touches
   if((f.doll??f.floored.doll).asleep)return false;
   for(const i of JOINTS){const j=a.j,x=p.at.x-j[i*3],y=p.at.y-j[i*3+1],z=p.at.z-j[i*3+2],far=hyp(x,z);if(far>BARREL.r+.1||Math.abs(y)>.45)continue;const k=far>1e-4?far:1,d=f.down?f.doll:f.floored.doll,go=Math.max(.5,hyp(d.p[i*3]-d.q[i*3],d.p[i*3+2]-d.q[i*3+2])*120*.7),nx=x/k,nz=z/k,now=p.v.x*nx+p.v.z*nz;if(now<go)p.body.applyImpulse({x:nx*(go-now)*BARREL.weight,y:0,z:nz*(go-now)*BARREL.weight},true);return false}
   return false;
  }
  if(f.down||p.at.y>1.9||p.at.y<-.1)return false;
  const x=a.x-p.at.x,z=a.z-p.at.z,far=hyp(x,z),least=BARREL.r+.235*a.size;if(far>=least)return false;
  const nx=far>1e-4?x/far:0,nz=far>1e-4?z/far:1,toward=p.v.x*nx+p.v.z*nz,speed=p.v.length();
  if(p.live&&(p.live.by!==f||p.live.t>.5)&&toward>MIGHT.hurts){
   const way=V(nx,0,nz),by=p.live.by,point=V(a.x-nx*.2,clamp(p.at.y,.3,1.5),a.z-nz*.2);p.live=null;events.push({type:'struck',who:f,by,point,way,speed,kind:p.kind});
   if(p.kind==='oil'){this.smash(p,duel,events);return true}
   duel.bowled(f,way,speed,point,events);
   if(speed>MIGHT.topples){this.smash(p,duel,events,p.v.clone());return true}
   p.body.setLinvel({x:-p.v.x*.2,y:1,z:-p.v.z*.2},true);return false;
  }
  // Walking against it: both give way.
  const w=this.was.get(f)??[a.x,a.z],walk=-((a.x-w[0])*nx+(a.z-w[1])*nz)/dt,over=least-far,want=clamp(walk,0,1.6)*.75+over*4,now=-toward;
  if(now<want)p.body.applyImpulse({x:-nx*(want-now)*BARREL.weight,y:0,z:-nz*(want-now)*BARREL.weight},true);
  a.x+=nx*over*.45;a.z+=nz*over*.45;duel.ground(a,.3*a.size);return false;
 }
}
