import * as T from 'three';
import {bone,V} from './models.js';
import {WEAPONS,manner} from './physics.js';
import {ImpactLight} from './impact.js';
import {bladesMeet} from './duel.js';
import {Sound} from './sound.js';

// What makes a blow feel heavy: frozen moments, a kick of the camera, trails, sparks, chips, light and sound.
// Only shows and sounds, it never changes the fight. Everything scales with the force of the blow.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),UP=V(0,1,0);
const SPARKS=160,CHIPS=60,TRAIL=40;
/** Seconds. stop: the whole picture holds its breath at contact. */
export const FEEL={stop:{least:.035,most:.165,orc:.105,block:.05,parry:.11},shake:.085,/* how long a trail stays */trail:.085,/* and a red one, that went through flesh */blood:.20,finish:{time:1.15,rate:.2,zoom:1.4}};
const PITCH={sword:1.12,axe:.92,mace:.78,maul:.56,spear:1.02,dagger:1.34,great:.86,halberd:.78,scythe:.9};
const D_COLOR=new T.Color,EMBER=new T.Color(0xff4004);
const M=new T.Matrix4,QT=new T.Quaternion,S=V(),D=V();

/** A pale ribbon behind a blade that is cutting. From where the blade has met flesh on it is red; what it swept before stays pale. */
class Trail{
 constructor(scene){
  const g=new T.BufferGeometry,index=[];for(let i=0;i<TRAIL-1;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
  g.setIndex(index);g.setAttribute('position',new T.BufferAttribute(new Float32Array(TRAIL*6),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(TRAIL*8),4));
  this.mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.renderOrder=2;scene.add(this.mesh);this.clear();
 }
 clear(){this.marks=[];this.blood=false;this.was=false;this.mesh.visible=false}
 static life(m){return m?.blood?FEEL.blood:FEEL.trail}
 static at(kind,grip,q){const end=V(...WEAPONS[kind].end);return [end.clone().multiplyScalar(kind==='sword'?.5:.72).applyQuaternion(q).add(grip),end.applyQuaternion(q).add(grip)]}
 step(f,now){
  const s=f.strike,on=!!f.grip&&s.cutting&&s.t>.1&&s.t<.97,[a,b]=Trail.at(f.kind,f.pose.grip,f.pose.q),last=this.marks.at(-1),speed=this.old?b.distanceTo(this.old)*120:0;this.old=b;
  if(s.cutting&&!this.was){if(this.blood)this.marks=[];this.blood=false}this.was=s.cutting;
  while(this.marks.length&&now-this.marks[0].t>Trail.life(this.marks[0]))this.marks.shift();
  if(on)this.marks.push({a,b,t:now,blood:this.blood,v:clamp((speed-4)/12,0,1)*(.35+.65*s.charge)});else if(last)last.over=true;
 }
 /** The newest end is where the weapon is drawn, between two steps of the fight. */
 draw(f,mesh,now){
  const n=this.marks.length,list=this.marks.slice(-TRAIL+1);if(n>1&&!list.at(-1).over&&f.strike.cutting){const m=list.at(-1),[a,b]=Trail.at(f.kind,mesh.position,mesh.quaternion);list[list.length-1]={...m,a,b}}
  const k=list.length;this.mesh.visible=k>2;if(k<3)return;
  const p=this.mesh.geometry.attributes.position,c=this.mesh.geometry.attributes.color;
  list.forEach((m,i)=>{const left=clamp(1-(now-m.t)/Trail.life(m),0,1),o=m.blood?.85*Math.max(.55,m.v)*left:.36*m.v*left*left;p.setXYZ(i*2,m.a.x,m.a.y,m.a.z);p.setXYZ(i*2+1,m.b.x,m.b.y,m.b.z);if(m.blood){c.setXYZW(i*2,.10,0,0,o*.35);c.setXYZW(i*2+1,.36,.002,.002,o)}else{c.setXYZW(i*2,.86,.9,.94,0);c.setXYZW(i*2+1,.95,.97,1,o)}});
  p.needsUpdate=c.needsUpdate=true;this.mesh.geometry.setDrawRange(0,(k-1)*6);
 }
}

export class Feel{
 /** calm: no shaking and no zooming, for people who asked their system for less motion. */
 constructor(scene,{calm=false,sound=new Sound}={}){
  this.calm=calm;this.sound=sound;this.trails=[new Trail(scene),new Trail(scene)];
  this.flare=new ImpactLight(scene);
  this.sparks=new T.InstancedMesh(new T.CylinderGeometry(1,.04,1,5),new T.MeshBasicMaterial({blending:T.AdditiveBlending,transparent:true,toneMapped:false,depthWrite:false}),SPARKS);
  this.chips=new T.InstancedMesh(new T.TetrahedronGeometry(1),new T.MeshStandardMaterial({roughness:.55,metalness:.2}),CHIPS);this.chips.castShadow=true;
  for(const m of [this.sparks,this.chips]){m.setColorAt(0,new T.Color(1,1,1));m.count=0;m.frustumCulled=false;scene.add(m)}
  this.light=new T.PointLight(0xffd9a0,0,3.2,1.6);scene.add(this.light);this.reset();
 }
 reset(){this.flare.clear();this.crossing=false;this.cried=-9;this.stop=this.slow=this.shake=this.glow=this.time=0;this.rate=1;this.kick=V();this.finish=null;this.zoom=0;this.sparkList=[];this.chipList=[];this.hurt=null;this.seen=new Map;for(const t of this.trails)t.clear();this.sparks.count=this.chips.count=0;this.light.intensity=0;for(const a of this.shaken??[])a.group.position.set(0,0,0);this.shaken=new Set}
 /** How fast the fight runs right now. */
 get speed(){return this.stop>0?.02:this.slow>0?this.rate:1}
 hold(seconds){this.stop=Math.max(this.stop,seconds)}
 drag(seconds,rate){if(this.slow<=0||rate<=this.rate)this.rate=rate;this.slow=Math.max(this.slow,seconds)}
 jolt(size,way){if(this.calm)return;this.shake=Math.min(1,this.shake+size);this.kick.addScaledVector(way,size*.085).clampLength(0,.12)}
 flash(at,size,color=0xffd9a0){this.light.position.copy(at).add(V(0,.12,0));this.light.color.set(color);this.glow=size}
 /** Glowing splinters, away from the body along `way`. */
 spark(at,way,count,speed,color=0xffb84d){
  for(let i=0;i<count;i++){const v=V(rnd(-1,1),rnd(-.35,1),rnd(-1,1)).normalize().multiplyScalar(speed*rnd(.3,1)).addScaledVector(way,speed*.45);this.sparkList.push({p:at.clone(),v,life:0,max:rnd(.16,.39),width:rnd(.005,.014),trail:rnd(.014,.052),color:new T.Color(color).lerp(new T.Color(0xfff3d0),rnd(0,.46))})}
  if(this.sparkList.length>SPARKS)this.sparkList.splice(0,this.sparkList.length-SPARKS);
 }
 /** Small solid pieces that fall and stay for a while. */
 chip(at,way,count,speed,colors,size=.014){
  for(let i=0;i<count;i++)this.chipList.push({p:at.clone().add(V(rnd(-.04,.04),rnd(-.04,.04),rnd(-.04,.04))),v:V(rnd(-1,1),rnd(.2,1.5),rnd(-1,1)).multiplyScalar(speed*.5).addScaledVector(way,speed*rnd(.2,.8)),q:new T.Quaternion().random(),spin:V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),turn:rnd(8,26),size:size*rnd(.55,1.3),flat:rnd(.25,.8),life:0,max:rnd(2.5,5),color:new T.Color(colors[Math.floor(Math.random()*colors.length)])});
  if(this.chipList.length>CHIPS)this.chipList.splice(0,this.chipList.length-CHIPS);
 }
 clash(at,perfect=false){
  this.flare.ignite(at,perfect,this.calm);
  this.spark(at,V(0,.25,0),perfect?108:62,perfect?8:6,0xff790a);
  this.flash(at,(perfect?9:5)*(this.calm?.4:1),0xffa844);
 }
 /** An event of the duel. me: the player, whose own hits and wounds kick the camera most. */
 on(e,me){
  const s=this.sound,pan=(e.point??e.hit?.point)?.x*.35||0;
  if(e.type==='kick'){this.hold(.045);this.jolt(.27,e.way);s.play('blunt',{gain:.8,pitch:.88,pan});if(e.who!==me&&!e.sent)s.say('pain',{gain:.4,pan,weary:.4,after:.06})}
  if(e.type==='failing')s.say('agony',{gain:.5,pan,weary:1,after:.25});
  if(e.type==='hit'){
   const {hit}=e,k=clamp(hit.force/45,.12,1),by=manner(e.by.kind),plate=e.who===me&&!hit.ram,blunt=hit.ram||by==='mace',at=hit.point,way=e.way,pitch=(hit.ram?.9:PITCH[e.by.kind])*(1.12-.22*k);
   const maxStop=e.who===me||e.who.down?FEEL.stop.most:FEEL.stop.orc;
   this.hold(FEEL.stop.least+(maxStop-FEEL.stop.least)*k);this.jolt(.18+.5*k,way);this.hurt={actor:e.who.actor,way:(hit.swing??way).clone(),k,duration:this.stop};
   if(e.who!==me&&!blunt)this.trails[e.by===me?0:1].blood=true;
   const gone=e.who.down||hit.wound&&hit.wound.state!=='hurt';if(!gone){if(e.who===me)s.say('man',{gain:.3+.3*k,pan});
    else if(this.time-this.cried>1.15&&k>=.34){this.cried=this.time;s.say(k>.7?'agony':'pain',{after:.095,gain:.30+.22*k,pan,weary:e.who.pain.agony})}}
   s.play(plate?'plate':blunt?'blunt':'flesh',{gain:.45+.55*k,pitch,pan,weapon:by,stab:hit.stab,force:k});
   const back=way.clone().multiplyScalar(-1);
   if(plate){this.spark(at,back,8+Math.round(16*k),3.2+2*k);this.chip(at,back,2+Math.round(4*k),1.8,[0x8c928f,0xb4b8b4,0x34495a]);this.flash(at,1.2+2*k)}
  }
  if(e.type==='block'){
   const other=e.by===me?-1:1;this.hold(e.perfect?FEEL.stop.parry:FEEL.stop.block);this.jolt(e.perfect?.42:.26,V(0,0,other));
   s.play(e.perfect?'parry':'block',{gain:e.perfect?.95:.75,pan});this.clash(e.point,e.perfect);
   this.chip(e.point,V(0,.3,0),e.perfect?5:3,1.6,[0x6b4a30,0x8c928f]);
  }
  // A hammer meets the floor: the ground shakes and the stones jump.
  if(e.type==='slam'){
   this.jolt(.62,V(0,-1,0));s.play('fall',{gain:1,pitch:.74,pan});s.play('blunt',{gain:.9,pitch:.6,pan});
   this.chip(e.point,V(0,.8,0),16,2.6,[0x8a8478,0x6d675c,0x4c473f],.022);this.spark(e.point,V(0,.5,0),14,3.2);this.flash(e.point,1.6);
  }
  if(e.type==='blast'){ // fire out of the floor
   this.jolt(.5,V(0,-1,0));s.play('fall',{gain:1,pitch:.9,pan});for(let i=0;i<12;i++){const a=i*Math.PI/6,way=V(Math.cos(a),.9,Math.sin(a));this.spark(e.point.clone().addScaledVector(way,.3).setY(.05),way,7,3.4,0xff6a1e)}
   this.chip(e.point,V(0,.8,0),10,2.2,[0x2a2220,0x4c2a1c],.02);this.flash(e.point,7,0xff6a2a);
  }
  // Wood, walls, fire and the deep.
  if(e.type==='punt'){this.hold(.03);this.jolt(.2,e.way);s.play('blunt',{gain:.8,pitch:1.25,pan})}
  if(e.type==='chop'){s.play('crack',{gain:.6,pitch:1.2,pan});this.chip(e.point,e.way,7,2.2,[0x6b4a30,0x8a6846],.017)}
  if(e.type==='bump')s.play('blunt',{gain:Math.min(.6,.12+e.force*.06),pitch:1.5,pan});
  if(e.type==='smash'){this.jolt(.3,V(0,-.4,0));s.play('crack',{gain:1,pitch:.85,pan});s.play('fall',{gain:.6,pitch:1.5,pan});this.chip(e.point,V(0,.7,0),16,2.8,[0x6b4a30,0x8a6846,0x4b3826],.020)}
  if(e.type==='struck'){this.hold(.08);this.jolt(.45,e.way);s.play('blunt',{gain:1,pitch:.85,pan});if(e.who!==me)s.say('pain',{gain:.5,pan})}
  if(e.type==='toppled'&&e.who!==me){this.hold(.05);s.say('pain',{gain:.5,pan,after:.05})}
  if(e.type==='thud'){this.jolt(.4,V(0,-.3,0));s.play('fall',{gain:1,pitch:1.1,pan});this.chip(e.point,V(0,.3,0),6,1.5,[0x8a8478,0x6d675c],.014)}
  if(e.type==='impaled'){this.hold(.14);this.jolt(.6,e.way);s.play('cut',{gain:1,pitch:.8,pan});s.play('crack',{gain:.7,pan});s.say(e.who===me?'man':'agony',{gain:.6,pan,after:.05})}
  if(e.type==='burst'){this.hold(.06);this.jolt(.85,V(0,-1,0));s.play('finish',{gain:1,pitch:1.5,pan});s.play('fall',{gain:1,pitch:.7,pan});for(let i=0;i<14;i++){const a=i*Math.PI/7,way=V(Math.cos(a),1.1,Math.sin(a));this.spark(e.point.clone().addScaledVector(way,.2),way,8,4.6,0xff6a1e)}this.flash(e.point.clone().setY(Math.max(.4,e.point.y)),16,0xff7a2a);this.chip(e.point,V(0,.8,0),12,3,[0x2a2220,0x4c2a1c],.02)}
  if(e.type==='ablaze'){s.play('whoosh',{gain:.8,pitch:.6,pan,seconds:.5});if(e.who!==me)s.say('agony',{gain:.5,pan,after:.1})}
  if(e.type==='plunge'){this.jolt(.3,V(0,-1,0));if(e.who!==me){this.hold(.05);s.say('howl',{gain:.7,pan,after:.05})}else s.say('man',{gain:.6,pan})}
  if(e.type==='cast')s.play('whoosh',{gain:.7,pitch:.9,pan,seconds:.3});
  if(e.type==='hooked'){this.hold(.06);this.jolt(.4,e.way);s.play('plate',{gain:.8,pitch:.9,pan});this.spark(e.point,V(0,.3,0),14,3)}
  if(e.type==='crush'){this.hold(.10);this.jolt(.6,e.way);s.play('blunt',{gain:1,pitch:.62,pan});s.say('man',{gain:.5,pan})}
  if(e.type==='stab'){this.hold(.10);this.jolt(.35,V(0,0,-1))}
  if(e.type==='wrench'){this.hold(.035);this.jolt(.22,e.way);s.play('flesh',{gain:.6,pitch:.72,pan});if(this.time-(this.cried??-9)>.9){this.cried=this.time;s.say(e.wrenches>2?'agony':'pain',{gain:.5,pan,weary:e.who.pain.agony})}}
  if(e.type==='rip'){this.hold(e.side||e.boot?.09:.04);this.jolt(e.side||e.boot?.5:.25,e.way);s.play(e.boot?'blunt':'cut',{gain:e.side||e.boot?.9:.5,pitch:.85,pan})}
  if(e.type==='halved'){this.hold(.20);this.jolt(.5,e.way);s.play('cut',{gain:1,pitch:.7,pan});s.play('crack',{gain:.8,pitch:.8,pan});this.chip(e.point,V(0,.6,0),9,1.8,[0xe3d6b8,0xcdbb95],.012)}
  if(e.type==='roar')s.say('howl',{pan,weary:e.who.pain.agony,after:.16});
  if(e.type==='armed')s.say('snarl',{pan});
  if(e.type==='down'&&e.who!==me)s.say('death',{pan});
  if(e.type==='cut'){this.hold(.10);this.drag(.45,.3);this.jolt(.3,e.way);s.play('cut',{pan});this.chip(e.point,e.out,5,1.5,[0xe3d6b8,0xcdbb95],.011)}
  if(e.type==='broken'){this.hold(.12);this.drag(.2,.4);this.jolt(.35,V(0,-1,0));s.play('crack',{pan});this.chip(e.point,V(0,.4,0),6,1.4,[0xe3d6b8,0xcdbb95],.010)}
  if(e.type==='down'&&!e.bled){this.hold(.16);this.drag(FEEL.finish.time,FEEL.finish.rate);this.jolt(.55,V(0,-.5,0));this.finish={who:e.who,time:0};s.play('finish',{gain:.9})}
 }
 /** One step of the fight, slowed down with it. */
 step(dt,fighters){
  this.time+=dt;
  // Two live swings can glance off each other without a successful guard.
  let contact=false;
  if(fighters.length===2&&fighters.every(f=>f.grip&&f.sharp&&!f.down&&!f.strike.spent&&!f.strike.guarding)){
   const [a,b]=fighters.map(f=>f.pose);
   const m=bladesMeet(a.grip,a.end,b.grip,b.end);
   contact=m.gap<(this.crossing ? .12 : .055);
   if(contact&&!this.crossing&&this.flare.age===1)this.clash(m.point);
  }
  this.crossing=contact;
  fighters.forEach((f,i)=>{
   this.trails[i].step(f,this.time);const was=this.seen.get(f)??{},s=f.strike,now={cutting:s.cutting,landed:!!f.doll?.landed,winding:s.phase==='wind',loose:!f.grip&&!f.lifting,lies:!f.grip&&!f.lifting&&f.pose.grip.y<=.041},pan=f.at.x*.35;
   if(now.cutting&&!was.cutting&&!f.rams)this.sound.play('whoosh',{gain:.35+.5*s.charge,pitch:PITCH[f.kind],pan,seconds:s.length,weapon:manner(f.kind)});
   // The monster is never silent: it spits with every blow, and the worse it is hurt the harder it breathes.
   const pain=f.pain;if(pain.feels&&!f.down){if(now.cutting&&!was.cutting&&Math.random()<.5)this.sound.say('attack',{gain:.5,pan,weary:pain.agony});now.breath=(was.breath??2)-dt;if(now.breath<=0){if(pain.agony>.25&&!now.cutting)this.sound.say('breath',{gain:.15+.25*pain.agony,pan,weary:pain.agony});now.breath=rnd(2.6,4.5)}}
   if(now.landed&&!was.landed){this.sound.play('fall',{pan});this.jolt(.16,V(0,-1,0))}
   if(now.lies&&!was.lies)this.sound.play('drop',{gain:.7,pan});this.seen.set(f,now);
  });
  this.flySparks(dt);
  for(const o of this.chipList){o.life+=dt;if(o.still)continue;o.v.y-=9.8*dt;o.p.addScaledVector(o.v,dt);o.q.premultiply(QT.setFromAxisAngle(o.spin,o.turn*dt));if(o.p.y<o.size*.4){o.p.y=o.size*.4;o.v.y*=-.35;o.v.x*=.5;o.v.z*=.5;o.turn*=.4;if(Math.abs(o.v.y)<.25)o.still=true}}
  this.chipList=this.chipList.filter(o=>o.life<o.max);
 }
 flySparks(dt){
  for(const o of this.sparkList){o.life+=dt;o.v.y-=7*dt;o.v.multiplyScalar(Math.exp(-2.5*dt));o.p.addScaledVector(o.v,dt);if(o.p.y<.01){o.p.y=.01;o.v.y*=-.4}}
  if(this.sparkList.length)this.sparkList=this.sparkList.filter(o=>o.life<o.max);
 }
 /** Real time, also while the fight is frozen. */
 tick(real){
  this.flare.tick(real);
  if(this.stop>0)this.flySparks(Math.min(real,this.stop)*.8);
  if(this.stop>0){this.stop-=real;if(this.stop<=0){this.stop=0;this.hurt=null}}else this.slow=Math.max(0,this.slow-real);
  this.shake=Math.max(0,this.shake-real*2.6);this.kick.multiplyScalar(Math.exp(-11*real));this.glow*=Math.exp(-17*real);
  if(this.finish&&(this.finish.time+=real)>FEEL.finish.time)this.finish=null;
  this.zoom+=((this.finish&&!this.calm?1:0)-this.zoom)*(1-Math.exp(-(this.finish?7:3)*real));if(this.zoom<.001)this.zoom=0;
  for(const a of this.shaken)a.group.position.set(0,0,0);this.shaken.clear();
  // A single directional pulse during contact, handed back to the skeleton at release.
  if(this.hurt&&this.stop>0&&!this.calm){
   const {actor,way,k,duration}=this.hurt;
   const pulse=Math.sin(Math.PI*clamp(this.stop/duration,0,1));
   actor.group.position.copy(way).multiplyScalar((.018+.042*k)*pulse);
   this.shaken.add(actor);
  }
 }
 /** Move the camera away from its place. base: {position, look} */
 camera(camera,base,victim=null){
  const right=V(1,0,0).applyQuaternion(camera.quaternion),up=V(0,1,0).applyQuaternion(camera.quaternion),n=this.shake*this.shake*FEEL.shake;
  camera.position.copy(base.position);if(n>0)camera.position.addScaledVector(right,rnd(-n,n)).addScaledVector(up,rnd(-n,n));camera.position.add(this.kick);
  if(victim)this.focus=victim.clone();if(this.zoom&&this.focus){const d=this.focus.clone().sub(base.look);camera.position.addScaledVector(right,d.dot(right)*.7*this.zoom).addScaledVector(up,d.dot(up)*.7*this.zoom)}
  const z=1+(FEEL.finish.zoom-1)*this.zoom;if(camera.zoom!==z){camera.zoom=z;camera.updateProjectionMatrix()}camera.updateMatrixWorld(true);
 }
 draw(fighters,meshes){
  fighters.forEach((f,i)=>this.trails[i].draw(f,meshes[i],this.time));this.light.intensity=this.glow<.02?0:this.glow;
  this.sparkList.forEach((o,i)=>{const v=o.v.length()||1,left=1-o.life/o.max;this.sparks.setMatrixAt(i,M.compose(o.p,QT.setFromUnitVectors(UP,D.copy(o.v).divideScalar(v)),S.set(o.width*left,.015+v*o.trail*left,o.width*left)));this.sparks.setColorAt(i,D_COLOR.copy(o.color).lerp(EMBER,1-left).multiplyScalar(Math.min(1,left*3)))});
  this.chipList.forEach((o,i)=>{const k=o.size*Math.min(1,(o.max-o.life)*3);this.chips.setMatrixAt(i,M.compose(o.p,o.q,S.set(k,k*o.flat,k)));this.chips.setColorAt(i,o.color)});
  for(const [m,l] of [[this.sparks,this.sparkList],[this.chips,this.chipList]]){m.count=l.length;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
 }
}
