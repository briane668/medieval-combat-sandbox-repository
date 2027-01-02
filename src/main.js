import {bestiary} from './bestiary.js';
import {monsters,weaponNames,lastStand} from './monsters.js';
import {training} from './training.js';
import {SUITS} from './suits.js';
import {finish,surroundings,bakeGround} from './surface.js';
import {SCENES,stage} from './scenes.js';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from './models.js';
import {initPhysics,WEAPONS,Q} from './physics.js';
import {READY,dragAim,weaponPose} from './control.js';
import {WAYS,THRUST,wayOf,mirrorWay} from './strike.js';
import {Fighter,Duel,arena,KNIGHT,ORC} from './duel.js';
import {LEVELS} from './levels.js';
import {STORY} from './story.js';
import {Quest} from './quest.js';
import {Hero} from './hero.js';
import {camp} from './camp.js';
import {read} from './items.js';
import {dressed,PEDLAR} from './outfit.js';
import {inventory} from './inventory.js';
import {Heap} from './loot.js';
import {chart as drawMap} from './map.js';
import {raiseDungeon,remains} from './dungeon.js';
import {LIMBS} from './wounds.js';
import {Arena} from './arena.js';
import {Props} from './props.js';
import {Gore} from './gore.js';
import {Feel} from './feel.js';
import {wear} from './face.js';
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),UP=V(0,1,0);
async function start(){
 const touchUI=matchMedia('(pointer:coarse) and (hover:none)').matches;
 const view=$('viewport'),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,touchUI?1.25:1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setClearColor(0x333a36);view.append(renderer.domElement);
 const scene=new T.Scene,place=stage(scene,{calm:matchMedia('(prefers-reduced-motion: reduce)').matches,paint:(kind,tint)=>bakeGround(renderer,kind,tint,Math.min(renderer.capabilities.maxTextureSize,touchUI?1536:3072))});
 const camera=new T.OrthographicCamera(-4,4,3,-3,.1,55);let angle=32,zoom=touchUI?4.7:6;const base={position:V(),look:V(0,.72,.45)};
 const FAR=18;let quest=null,maze=null,fallen=[],talk=null;
 function cam(){let asp=innerWidth/innerHeight,h=touchUI?Math.max(zoom/2,1.6/asp):zoom/2;camera.left=-h*asp;camera.right=h*asp;camera.top=h;camera.bottom=-h;let r=Math.max(angle,quest?28:0)*Math.PI/180;camera.position.set(base.look.x,Math.sin(r)*FAR,Math.cos(r)*FAR+base.look.z-.45);camera.lookAt(base.look);base.position.copy(camera.position);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
 addEventListener('resize',cam);cam();$('angle').oninput=()=>{angle=+$('angle').value;$('angleValue').textContent=angle+'°';cam()};
 const parts=buildParts(),player=makeActor(scene,parts,false),enemy=makeActor(scene,parts,true),lab=await initPhysics(),foeLab=await initPhysics();let weaponKind='sword',weaponMesh,debugWeapon,debugParts=[],debug=false;player.a.stableCombat=true;
 const weaponMaterial=finish(new T.MeshStandardMaterial({vertexColors:true}),'weapon');const debugMat=new T.MeshBasicMaterial({color:0x91e9b4,wireframe:true,transparent:true,opacity:.55,depthTest:false});
 const hitMarker=new T.Mesh(new T.SphereGeometry(.075,12,8),new T.MeshBasicMaterial({color:0xffd18a,depthTest:false}));hitMarker.visible=false;scene.add(hitMarker);
 // A line shows the requested weapon pose in debug mode, separately from actual simulated pose.
 const aimLine=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:0xffcf8d,depthTest:false}));aimLine.visible=false;scene.add(aimLine);
 const armMarker=new T.Mesh(new T.SphereGeometry(.038,12,8),new T.MeshBasicMaterial({color:0xe4c98c,depthTest:false}));armMarker.renderOrder=5;scene.add(armMarker);
 const cursorMarker=new T.Mesh(new T.RingGeometry(.047,.057,24),new T.MeshBasicMaterial({color:0xf8e4b2,side:T.DoubleSide,depthTest:false}));cursorMarker.renderOrder=6;scene.add(cursorMarker);
 Object.assign(player.a,{x:0,z:1.12,yaw:Math.PI});
 const me=new Fighter(player,lab,KNIGHT),foe=new Fighter(enemy,foeLab,ORC),gore=new Gore(scene),duel=new Duel(me,foe),swing=me.swing,strike=me.strike;
 let opponent=monsters[0];enemy.dress(opponent);
 // Barrels and fire. The training ground has a few in its corners; a dungeon brings its own.
 const yard=new Arena(null,[{kind:'barrel',x:-2.15,z:-1.5},{kind:'barrel',x:2.2,z:-1.45},{kind:'barrel',x:-2.35,z:.9},{kind:'oil',x:2.35,z:.8}]);let props=null;
 const furnish=arena=>{if(props){scene.remove(props.group);props.dispose()}duel.arena=arena;props=new Props(arena,place.clock);scene.add(props.group)};
 const weapons={axe:parts.axeOrc.clone().scale(.95,.95,.95),sword:parts.swordLong,mace:parts.maceFlange};
 const foeWeapon=new T.Mesh(weapons.axe,finish(new T.MeshStandardMaterial({vertexColors:true}),'rusty'));foeWeapon.castShadow=true;scene.add(foeWeapon);
 // Only the fighters and what they hold mirror the sky: the ground stays dull.
 let gleam=.75;const sky=surroundings(renderer),shine=m=>{if(m.userData.surface||m.userData.torn){m.envMap=sky;m.envMapIntensity=gleam}},polish=f=>{for(const o of f.meshes){shine(o.m.material);if(o.m.material.userData.torn)shine(o.m.material.userData.torn.material)}};for(const m of [gore.rend.look,gore.rend.beads.material]){m.envMap=sky;m.envMapIntensity=.6}polish(enemy);shine(weaponMaterial);shine(foeWeapon.material);
 const foeArm=spec=>parts[spec.weapon]??weapons[spec.kind];
 let looks=null;const putOn=id=>{const s=looks=player.wear(id);polish(player);$('suit').textContent='G '+s.year+' '+s.name;try{localStorage.setItem('suit',s.id)}catch{}return s},nextSuit=()=>{if(quest){pack.open();return}const s=putOn(SUITS[(SUITS.indexOf(looks)+1)%SUITS.length].id);show(s.year+' 年 · '+s.name,2)};
 {let id=null;try{id=localStorage.getItem('suit')}catch{}putOn(id)}$('suit').onclick=nextSuit;
 // The place to fight in. Steel mirrors as much of the sky as there is.
 const tint=k=>{gleam=k;polish(player);polish(enemy);shine(weaponMaterial);shine(foeWeapon.material)},travel=id=>{const s=place.show(id);tint(s.gleam);$('place').textContent='N '+s.name;try{localStorage.setItem('place',s.id)}catch{}return s},nextPlace=()=>{if(quest){show('先按 H 到訓練場',1.5);return}const s=travel(SCENES[(SCENES.indexOf(place.spec)+1)%SCENES.length].id);show(s.name+' · '+s.note,2.4)};
 {let id=null;try{id=localStorage.getItem('place')}catch{}travel(id)}$('place').onclick=nextPlace;
 const feel=new Feel(scene,{calm:matchMedia('(prefers-reduced-motion: reduce)').matches}),fighters=[me,foe],orcHead=enemy.meshes.find(o=>o.key==='f_orc0');feel.sound.load();
 const setSound=on=>{feel.sound.on=on;if(on)feel.sound.wake();$('sound').textContent=on?'M 聲音開':'M 聲音關';$('sound').classList.toggle('sel',on)};$('sound').onclick=()=>setSound(!feel.sound.on);for(const k of ['pointerdown','keydown'])addEventListener(k,()=>feel.sound.wake(),true);
 let attack=false,lastX=0,lastY=0,aim={...READY},directional=true,mirror=1,before=null,keys=new Set,time=0,noticeTimer=3,hitTimer=0;
 function show(s,d=2){if(touchUI)s=s.replaceAll('R 再戰','點再戰').replaceAll('右鍵','格擋鍵').replaceAll('左鍵','攻擊鍵');$('notice').textContent=s;$('notice').classList.add('show');noticeTimer=d}
 function targetPose(){return weaponPose(player,weaponKind,directional?(strike.phase==='wind'?wayOf(strike.way).from:strike.cutting?strike.end:READY):attack?aim:READY)}
 function clearDebug(){for(let x of debugParts){scene.remove(x.mesh);x.mesh.geometry.dispose()}debugParts=[];}
 function rebuildDebug(){clearDebug();for(let p of lab.parts.values()){let geom=p.half>0?new T.CapsuleGeometry(p.r,p.half*2,4,10):new T.SphereGeometry(p.r,12,8);let mesh=new T.Mesh(geom,debugMat);mesh.visible=debug;mesh.renderOrder=4;scene.add(mesh);debugParts.push({p,mesh})}}
 function choose(kind){me.tech.cancel();if(kind!=='sword'&&strike.way===THRUST)strike.way=1;weaponKind=kind;if(weaponMesh)scene.remove(weaponMesh);if(debugWeapon){scene.remove(debugWeapon);debugWeapon.traverse(o=>{if(o.isMesh)o.geometry.dispose()})}
 const w=WEAPONS[kind];weaponMesh=new T.Mesh(parts[quest&&held().base.mesh||w.key],weaponMaterial);weaponMesh.castShadow=true;scene.add(weaponMesh);
 attack=false;buttons=0;Object.assign(aim,READY);before=null;me.kind=kind;if(!me.down){swing.reset(kind);duel.release(me);strike.reset(kind);swing.body(player,READY,false,1/120);player.pose();me.place(1/120);lab.makeWeapon(kind,me.pose.grip,me.pose.q,true)}debugWeapon=new T.Group();for(let s of w.shape){const m=new T.Mesh(new T.BoxGeometry(...s.half.map(x=>x*2)),new T.MeshBasicMaterial({wireframe:true,color:0xf1c36b,depthTest:false,transparent:true,opacity:.7}));m.position.set(...s.at);debugWeapon.add(m)}debugWeapon.visible=debug;scene.add(debugWeapon);
 document.querySelectorAll('[data-weapon]').forEach(e=>e.classList.toggle('sel',e.dataset.weapon===kind));}
 const help=()=>touchUI?(directional?'左手移動 · 右手選方向，放開揮砍 · 收刀後自動格擋':'攻擊按住拖曳：手臂跟隨 · 格擋鍵防禦'):directional?'拉向一側蓄力、放開砍出 · 不拉：刺擊 · 右鍵拉向來刀方向格擋':'按住左鍵拖曳：拉回蓄力，甩出揮砍 · 右鍵格擋';
 function reset(){if(quest){clearTouch();letGo();keys.clear();ending=null;hitTimer=0;quest.retry();return}clearTouch();Object.assign(player.a,{x:0,z:1.12,y:0,yaw:Math.PI});Object.assign(enemy.a,{x:0,z:0,y:0,yaw:0});Object.assign(aim,READY);attack=false;hitTimer=0;ending=null;gore.reset();feel.reset();keys.clear();duel.release(me);yard.reset();me.reset(weaponKind);foe.reset(opponent.kind);foe.strike.way=1;foe.strike.guardWay=2;lab.hp=opponent.health;school.reset();duel.brain.reset();duel.retarget();rebuildDebug();choose(weaponKind);show(help(),3)}
 function setSpar(on){if(quest){show('地城裡的敵人一定會還手',1.5);return}if(!on)school.practice();duel.spar=on;foe.strike.reset(foe.kind);if(foe.balance.broken)foe.strike.stun(foe.balance.broken);duel.brain.reset();$('spar').textContent=on?'T 敵人會出招':'T 敵人當木樁';$('spar').classList.toggle('sel',on);show(on?(touchUI?'敵人會出招：收刀後自動格擋':'敵人會出招：看紅色箭頭，右鍵拉向那一側格擋'):'敵人站著讓你練習',3)}
 $('spar').onclick=()=>setSpar(!duel.spar);
 function toggleDebug(){debug=!debug;$('debug').classList.toggle('sel',debug);aimLine.visible=debug;debugWeapon.visible=debug;for(let o of debugParts)o.mesh.visible=debug}
 function setMode(on){me.tech.cancel();directional=on;attack=false;Object.assign(aim,READY);strike.reset(weaponKind);$('mode').textContent=on?'V 方向揮砍':'V 自由操控';document.body.classList.toggle('free',!on);show(help(),3)}
 $('mode').onclick=()=>setMode(!directional);
 $('debug').onclick=toggleDebug;$('reset').onclick=reset;
 const canvas=renderer.domElement;/* While one button is held, browsers report the others through pointermove: compare the button bits instead. */
 let buttons=0;
 function press(e,now,mobileWay=null){const changed=buttons^now;buttons=now;if(!changed||me.down||school.panel.open||me.tech.busy)return;if(me.hold){if(now&changed&1)handle();return}
 if(directional&&strike.cutting&&(changed&1)&&(now&1))return;
 if(now&changed){/* pull towards what you see: mirrored when the fighter faces the camera */mirror=facing();$('compass').style.left=e.clientX+'px';$('compass').style.top=e.clientY+'px'}
 if(changed&2)strike.guard(!!(now&2));
 if(changed&1){attack=!!(now&1)&&!(!directional&&strike.guardHeld);if(directional){if(now&1){if(mobileWay!==null)strike.way=mobileWay;strike.press(mobileWay===null)}else strike.release()}else if(attack){aim.sweep=clamp(swing.aim.sweep,-1.2,1.2);aim.raise=clamp(swing.aim.raise,-1.36,1.02)}}}
 const facing=()=>Math.cos(player.a.yaw)>.3?-1:1,letGo=()=>{buttons=0;attack=false;strike.cancel();strike.guard(false)};
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;lastX=e.clientX;lastY=e.clientY;press(e,e.buttons);canvas.setPointerCapture(e.pointerId);e.preventDefault()});
 canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;press(e,e.buttons);const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;if(me.tech.busy)return;if(directional||strike.guardHeld)strike.drag(dx*mirror,-dy);else if(attack)dragAim(aim,dx,dy,zoom/innerHeight,player.a.yaw,camera.quaternion,e.shiftKey)});
 addEventListener('pointerup',e=>{if(e.pointerType!=='touch')press(e,e.buttons)});canvas.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')letGo()});canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom+Math.sign(e.deltaY)*.4,3.3,9);cam()},{passive:false});
 // Mobile-only dual thumb controls. The automatic guard is mutually exclusive
 // with an attack, uses the normal guard/stamina rules, and releases after the threat.
 const stick=$('touch-stick'),touchMenu=$('touch-menu'),startButton=$('touch-start'),attackPad=$('touch-attack');
 let moveId=null,combatId=null,mx=0,mz=0,tx=0,ty=0,pending=null,padWay=2,autoGuard=false;
 let stickX=0,stickY=0,touchWaiting=touchUI,touchPaused=false;
 const touchGate=on=>{startButton.hidden=$('touch-quest').hidden=!on};touchGate(touchWaiting);
 startButton.onclick=()=>{touchWaiting=false;touchGate(false);show(help(),3)};
 function centerStick(){const id=moveId;moveId=null;mx=mz=0;stick.style.setProperty('--sx','0px');stick.style.setProperty('--sy','0px');if(id!==null&&stick.hasPointerCapture(id))stick.releasePointerCapture(id)}
 function stopAutoGuard(){if(autoGuard){autoGuard=false;strike.guard(false)}}
 function finishCombat(cancel=false,ev=null){
  const id=combatId;combatId=null;
  attackPad.classList.remove('held');attackPad.removeAttribute('data-direction');
  if(id!==null&&attackPad.hasPointerCapture(id))attackPad.releasePointerCapture(id);
  if(cancel){pending=null;if(id!==null||buttons)letGo();return}
  if(pending){pending.held=false;pending.expires=time+.9;return}
  if(buttons)press(ev,0);
 }
 function clearTouch(){centerStick();if(combatId!==null)finishCombat(true);pending=null;stopAutoGuard()}
 function menu(open){touchPaused=touchUI&&open;document.body.classList.toggle('touch-menu-open',open);touchMenu.setAttribute('aria-expanded',String(open));if(open)clearTouch()}
 function moveStick(e){
  const radius=34,x=e.clientX-stickX,y=e.clientY-stickY,n=Math.hypot(x,y),m=clamp((n-4)/(radius-4),0,1);
  const scale=n?Math.min(1,radius/n):0;stick.style.setProperty('--sx',x*scale+'px');stick.style.setProperty('--sy',y*scale+'px');
  mx=n?x/n*m:0;mz=n?y/n*m:0;
 }
 stick.addEventListener('pointerdown',e=>{if(moveId!==null||school.panel.open||touchWaiting||touchPaused)return;e.preventDefault();moveId=e.pointerId;stickX=e.clientX;stickY=e.clientY;stick.setPointerCapture(moveId);moveStick(e)});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===moveId)moveStick(e)});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if(e.pointerId===moveId)centerStick()});
 function selectDirection(e,initial=false){
  const r=attackPad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=r.top+r.height/2-e.clientY;
  if(Math.hypot(x,y)>r.width*.15)padWay=(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8;
  else if(initial)padWay=2;
  attackPad.setAttribute('data-direction',String(padWay));
  return facing()<0?mirrorWay(padWay):padWay;
 }
 function mobileTick(){
  if(!touchUI)return;
  if(me.down||foe.down){pending=null;stopAutoGuard();return}
  if(pending&&!pending.held&&time>pending.expires)pending=null;
  // The attack command always wins. A queued attack is never eaten by a guard.
  if(pending){
   stopAutoGuard();
   if(me.tech.busy||strike.cutting||strike.phase==='wind'||strike.phase==='stun'||strike.guardHeld)return;
   const p=pending;pending=null;press(p.event,1,p.way);if(!p.held)press(p.event,0);return;
  }
  // Anticipate the visible wind-up, but do not interrupt the player's own attack
  // or recovery. Blocking can still cost stamina, break guard or miss by facing.
  const threat=(foe.grip||foe.rams)&&(foe.strike.phase==='wind'||foe.strike.cutting&&!foe.strike.spent)&&me.at.distanceTo(foe.at)<2;
  const canGuard=directional&&combatId===null&&!buttons&&!me.hold&&!me.floored&&!me.tech.busy&&me.grip&&me.tech.energy>0&&(strike.phase==='ready'||strike.guarding);
  if(!threat||!canGuard){stopAutoGuard();return}
  const incoming=mirrorWay(foe.strike.way);
  strike.guardWay=foe.rams?2:incoming===THRUST?0:incoming;
  if(!strike.guardHeld)strike.guard(true);
  autoGuard=strike.guardHeld;
 }
 attackPad.addEventListener('pointerdown',e=>{
  if(school.panel.open||touchWaiting||touchPaused||me.down||foe.down&&!quest||combatId!==null)return;
  e.preventDefault();if(me.hold){handle();return}stopAutoGuard();combatId=e.pointerId;tx=e.clientX;ty=e.clientY;attackPad.setPointerCapture(combatId);attackPad.classList.add('held');
  const way=selectDirection(e,true);
  if(directional&&(strike.cutting||strike.phase==='wind'||strike.phase==='stun'||me.tech.busy)){
   pending={event:{clientX:e.clientX,clientY:e.clientY},way,held:true,expires:time+.9};return;
  }
  pending=null;press(e,1,directional?way:null)
 });
 attackPad.addEventListener('pointermove',e=>{
  if(e.pointerId!==combatId)return;
  const dx=e.clientX-tx,dy=e.clientY-ty;tx=e.clientX;ty=e.clientY;
  if(directional){
   if(strike.stuck){strike.drag(dx*mirror,-dy);return}
   const way=selectDirection(e);if(pending)pending.way=way;else if(strike.phase==='wind'&&strike.held)strike.way=way;
  }else if(attack&&!me.tech.busy)dragAim(aim,dx,dy,zoom/innerHeight,player.a.yaw,camera.quaternion,false)
 });
 attackPad.addEventListener('pointerup',e=>{if(e.pointerId===combatId)finishCombat(false,e)});
 for(const event of ['pointercancel','lostpointercapture'])attackPad.addEventListener(event,e=>{if(e.pointerId===combatId)finishCombat(true)});
 touchMenu.onclick=()=>menu(!document.body.classList.contains('touch-menu-open'));
 $('touch-drink').onclick=()=>technique('x');$('touch-kick').onclick=()=>technique('e');$('opening').onclick=()=>technique('f');
 $('touch-reset').onclick=()=>{menu(false);touchWaiting=false;touchGate(false);reset()};
 let chosen=opponent;
 function become(spec){opponent=spec;enemy.dress(spec);polish(enemy);foeWeapon.geometry=foeArm(spec);Object.assign(foe,{species:spec,force:spec.force,tempo:spec.tempo});feel.sound.enemyPitch=spec.voice}
 // ---- Dungeon ---- the rules are in quest.js, the map in levels.js, the words in story.js.
 // The hero lives in its own store. In the dungeon it lends its strength to the knight; the training ground gets its own back (see away).
 const HERO='iron-trial.adventure.v1';let hero=null,kept='sword';{let d=null;try{d=JSON.parse(localStorage.getItem(HERO))}catch{}hero=new Hero(d)}
 const keep=()=>{try{localStorage.setItem(HERO,JSON.stringify(hero.data))}catch{show('瀏覽器無法儲存，這次的冒險進度關閉後會消失',3)}};
 const held=()=>read(hero.gear.weapon),lend=()=>{const s=hero.sum;me.tech.stats=hero.might;me.tech.extra={health:s.health,energy:s.energy};me.force=KNIGHT.force*hero.power;me.hide=hero.hide;me.gifts=s;foeLab.hp=Math.min(foeLab.hp,me.tech.health);me.tech.energy=Math.min(me.tech.energy,me.tech.max)};
 // What is worn is what is seen: the knight is dressed piece by piece. Only what changed is done again.
 let worn='',inHand=null;const dress=()=>{lend();const now=['body','head','hands','feet'].map(k=>hero.gear[k]?.b).join();if(now!==worn){worn=now;player.wear(null,dressed(hero.gear));polish(player)}if(inHand!==hero.gear.weapon){inHand=hero.gear.weapon;choose(hero.kind)}};
 const rack=()=>document.querySelectorAll('[data-weapon]').forEach(b=>b.classList.toggle('locked',!!quest&&!hero.arms.includes(b.dataset.weapon)));
 function pick(kind){if(quest){if(!hero.arms.includes(kind)){show('還沒有'+weaponNames[kind]+'，地城裡找得到',1.6);return}if(!hero.draw(kind)){show('背包太滿，換下來的兵器沒地方放',1.8);return}dress();keep();return}choose(kind)}
 document.querySelectorAll('[data-weapon]').forEach(b=>b.onclick=()=>pick(b.dataset.weapon));
 const fire=camp({hero:()=>hero,kind:()=>weaponKind,take:pick,release:()=>{menu(false);clearTouch();if(!me.tech.busy)letGo();keys.clear()},
  close(){if(!quest)return;dress();quest.stand();quest.refresh();quest.keep()},
  again(){hero=new Hero;keep();enter(LEVELS[0].id)}});
 const quietly=()=>{menu(false);clearTouch();if(!me.tech.busy)letGo();keys.clear()};
 const pack=inventory({shop:()=>!!quest?.atCamp,hero:()=>hero,picture:i=>book.view().picture(i),figure:(c,turn)=>book.view().figure(c,dressed(hero.gear),hero.kind,parts[held().base.mesh||WEAPONS[hero.kind].key],turn),release:quietly,change(all=true){if(!quest)return;if(all)dress();rack();keep()},close(){badge();if(quest)keep()}});
 const openPack=()=>{if(!quest)show('物品欄在地城裡才用得到，按 H 進入地城',1.8);else if(!talk)pack.open()},badge=()=>{const n=hero.bag.items.filter(i=>i.fresh).length;for(const id of ['pack','touch-pack'])$(id).dataset.n=n||''};$('pack').onclick=$('touch-pack').onclick=openPack;$('campPack').onclick=()=>{fire.panel.close();pack.open()};
 const heap=new Heap(scene,parts,$('names'),finish);
 const got=item=>{item.fresh=true;badge();const it=read(item),p=document.createElement('p');p.textContent=it.name;p.style.color=it.color;$('feed').append(p);setTimeout(()=>p.remove(),3600);while($('feed').children.length>4)$('feed').firstChild.remove()};
 let wide=false,drawn=0;const setMap=on=>{wide=on;$('atlas').hidden=!on||!quest};$('mini').onclick=()=>setMap(!wide);
 const maps=now=>{if(now-drawn<90||!quest)return;drawn=now;drawMap($('mini'),quest,player.a.yaw,23);if(wide)drawMap($('atlas'),quest,player.a.yaw)};
 const tend=()=>{if(!quest)school.open();else if(quest.atCamp&&!talk)fire.open();else show('在營火旁才能整備',1.5)};$('rest').onclick=tend;if(touchUI)$('rest').textContent='在營火整備';
 const doorway=()=>{$('touch-quest').textContent=hero.run||hero.at?'繼續冒險':'進入地城'};doorway();
 const still=()=>{before=null;rebuildDebug();choose(weaponKind)},tale=$('tale');
 function say(lines,then){clearTouch();if(!me.tech.busy)letGo();keys.clear();talk={lines:[...lines],then};nextLine()}
 function nextLine(){const line=talk.lines.shift();if(!line){const {then}=talk;talk=null;tale.hidden=true;document.body.classList.remove('talk');then();return}$('speaker').textContent=line[0];$('line').textContent=line[1];tale.hidden=false;document.body.classList.add('talk')}
 tale.onclick=nextLine;
 const hooks={say,note:show,got,sound:name=>name==='loot'?feel.sound.play('drop',{gain:.3,pitch:1.45}):name==='alarm'?feel.sound.say('snarl',{gain:.8}):feel.sound.play('drop',name==='key'?{gain:.35,pitch:1.9}:{gain:.5,pitch:.55}),
  dress:name=>{become(monsters.find(m=>m.id===name));/* deeper down they hit harder: the hero is better armoured there */foe.force*=1+.1*(quest.level.floor??0)+(quest.again?.2:0);return opponent},
  save(){rack();keep()},camp:first=>{if(first||hero.due)fire.open()},
  show:on=>{enemy.group.visible=foeWeapon.visible=on},moved:still,ready(){},
  settle(){snapEnd();const g=remains(enemy,foeWeapon,gore.litter);scene.add(g);fallen.push(g);if(fallen.length>8)bury(fallen.shift());gore.settle();feel.reset();ending=null},
  clear(){gore.reset();feel.reset()},
  finish({time,falls,chests}){const next=LEVELS.find(l=>l.id===quest.level.next);$('doneTitle').textContent='走出'+quest.level.name;$('doneText').textContent='用時 '+Math.floor(time/60)+' 分 '+Math.floor(time%60)+' 秒 · 倒下 '+falls+' 次 · 寶箱 '+chests.join(' / ')+(next?'':'。灰燼落定，整趟旅程走完了。再進地城會從第一關開始：能力和裝備都保留，敵人更兇，掉的東西也更好。');$('doneNext').hidden=!next;$('done').showModal()}};
 const snapEnd=()=>{const s=snapshot();drawFighter(foe,foeWeapon,s[1],s[1],1)},bury=g=>{scene.remove(g);g.traverse(o=>o.material?.dispose())};
 /** He stands behind the fire with his pack: a still copy of the knight in other clothes. */
 function pedlar(){const t=quest.maze.things.find(t=>t.k==='R');if(!t)return;const at=quest.maze.confine({x:t.x-.75,z:t.z-.85},.32);duel.release(me);me.reset();Object.assign(player.a,{x:at.x,y:0,z:at.z,yaw:Math.atan2(t.x-at.x,t.z+1-at.z)});player.wear(null,PEDLAR);polish(player);player.pose();player.draw();
  const sack=new T.Mesh(heap.pouch,heap.hide);sack.scale.setScalar(2.6);sack.position.set(at.x-.45,0,at.z+.1);maze.group.add(remains(player,sack,[]));worn=''}
 function enter(id=hero.run?.level??hero.at){
  const level=LEVELS.find(l=>l.id===id)??LEVELS[0];if(quest)away();kept=weaponKind;menu(false);touchWaiting=false;touchGate(false);clearTouch();letGo();keys.clear();gore.reset();feel.reset();hitTimer=0;ending=null;
  duel.spar=true;$('spar').textContent='T 敵人會出招';$('spar').classList.add('sel');school.reset();school.practice();lend();me.tech.cancel();weaponKind=hero.kind;worn='';
  quest=new Quest(level,{duel,hero,story:STORY[level.id],hooks,health:()=>me.tech.health});Object.assign(quest.maze,{name:level.name,mood:level.mood,hewn:!!level.hewn,lava:!!level.lava});for(const f of quest.maze.foes)become(monsters.find(m=>m.id===f.who));
  maze=raiseDungeon(quest.maze,place.clock,place.paint);place.lend(maze.spec,maze.group);furnish(quest.arena);tint(maze.spec.gleam);document.body.classList.add('quest');if(!touchUI)zoom=7.2;$('quest').textContent='H 訓練場';$('touch-reset').textContent='重來';
  pedlar();const back=quest.resumed&&quest.rested;inHand=hero.gear.weapon;dress();quest.begin();rack();badge();look(player.a);show(level.name+(back?' · 從營火繼續':' · 有人在裡面，留意腳下'),3);
 }
 function away(){if(!quest)return;for(const g of fallen)bury(g);fallen=[];scene.remove(maze.group);maze.group.traverse(o=>o.geometry?.dispose());duel.release(me);const old=quest.arena;duel.maze=null;duel.about=false;furnish(yard);old.free();quest=maze=talk=null;if(!touchUI)zoom=6;tale.hidden=true;if($('done').open)$('done').close();duel.ground=arena;duel.roam=false;me.force=KNIGHT.force;me.hide=1;me.gifts=null;me.tech.extra={health:0,energy:0};putOn(looks.id);me.tech.flasks=0;weaponKind=kept;rack();doorway();hooks.show(true);document.body.classList.remove('quest','roam','talk');setMap(false);$('quest').textContent='H 回地城';$('touch-reset').textContent='再戰';let id=null;try{id=localStorage.getItem('place')}catch{}become(chosen);travel(id);look({x:0,z:0});reset()}
 const look=p=>{base.look.set(p.x,.72,p.z+.45);cam()};
 $('quest').onclick=()=>quest?away():enter();$('touch-quest').onclick=()=>enter();$('doneAgain').onclick=()=>{const {id}=quest.level;$('done').close();enter(id)};$('doneNext').onclick=()=>{const {next}=quest.level;$('done').close();enter(next)};$('doneLeave').onclick=away;$('done').oncancel=e=>e.preventDefault();
 const school=training(duel,reset,()=>{menu(false);clearTouch();if(!me.tech.busy)letGo();keys.clear()});$('train').onclick=tend;
 if(touchUI)$('book').textContent='怪物圖鑑';
 const book=bestiary(parts,{foeArm,sky,suit:()=>looks,wear:id=>{const s=putOn(id);if(quest){worn='';dress();show('訓練場會穿 '+s.name+'；地城裡穿什麼看物品欄',2.6)}else show('換上 '+s.name,2)}},()=>{menu(false);clearTouch();if(!me.tech.busy)letGo();keys.clear()},spec=>{
  if(quest){show('地城裡不能換對手，先按 H 到訓練場',2);return}
  touchWaiting=false;touchGate(false);become(spec);chosen=spec;
  reset();show(touchUI?spec.name:spec.name+' · '+spec.tell,3);
 });
 function direction(){
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  return V(held('d','arrowright')-held('a','arrowleft')+mx,0,held('s','arrowdown')-held('w','arrowup')+mz);
 }
 /** Lift the barrel in front, or throw the one in hand. */
 function handle(){const done=duel.handle();if(done){feel.sound.play(done==='throw'?'whoosh':'drop',done==='throw'?{gain:.7,pitch:.8,seconds:.3}:{gain:.3,pitch:.6});if(done==='lift')show(touchUI?'舉起木桶 · 按攻擊丟出':'舉起木桶 · 左鍵或 F 丟出',1.6)}return done}
 function technique(k){
  const kit=me.tech;
  // One key for whatever is at hand: finish somebody, or take hold of a barrel.
  if(k==='f'&&(me.hold||!kit.canFinish(me,foe))&&handle())return;
  if(!directional&&['q','f'].includes(k)){show('按 V 切換至方向揮砍',1);return}
  if((!directional&&attack)||!kit.command(k,me,foe,direction())){
   show(k==='x'?(!quest?'藥水只有在地城裡才有':kit.flasks?'等待收勢後再喝':'藥水喝完了，到營火補充'):k==='f'?'對手跪地或倒地時靠近處決 · 靠近木桶可以舉起':k==='q'?'揮砍途中按 Q 接反向斬':kit.energy<24?'精力不足':'等待收勢後再出招',1);
   return;
  }
  if(k==='z')show(['中架 · 攻守均衡','高架 · 重擊更強，移動較慢','低架 · 迅捷，格擋省力'][kit.index],1.2);
 }
 $('stance').onclick=()=>technique('z');
 addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if($('done').open)return;
  if(fire.panel.open){if(k==='p'&&!e.repeat)fire.panel.close();return}
  if(pack.panel.open){if(k==='i'&&!e.repeat)pack.panel.close();return}
  if(talk){if([' ','enter','e'].includes(k)){e.preventDefault();if(!e.repeat)nextLine()}return}
  if(k==='b'&&!school.panel.open){if(!e.repeat)book.panel.open?book.panel.close():book.open();return}
  if(book.panel.open)return;
  if(k==='p'){if(!e.repeat)school.panel.open?school.panel.close():tend();return}
  if(school.panel.open)return;
  if(k==='tab'&&quest){e.preventDefault();if(!e.repeat)setMap(!wide);return}
  if(k==='i'){if(!e.repeat)openPack();return}
  if([' ','e','z','q','f','x'].includes(k)){
   e.preventDefault();if(!e.repeat)technique(k);return;
  }
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(!e.repeat){if(k==='r')reset();if(k==='c')toggleDebug();if(k==='g')nextSuit();if(k==='n')nextPlace();if(k==='h')quest?away():enter();if(k==='m')setSound(!feel.sound.on);if(k==='v')setMode(!directional);if(k==='t')setSpar(!duel.spar);if(k==='1')pick('sword');if(k==='2')pick('axe');if(k==='3')pick('mace')}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{clearTouch();if(!me.tech.busy)letGo();keys.clear()});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTouch();keys.clear()}});
 function simulation(dt){time+=dt;mobileTick();noticeTimer-=dt;if(noticeTimer<=0)$('notice').classList.remove('show');
 for(const e of duel.step(dt,direction(),directional?null:{target:attack?aim:READY,active:attack})){
  feel.on(e,me);
  if(e.type==='drink'){quest?.drunk();feel.sound.play('drop',{gain:.25,pitch:2.3})}
  if(e.type==='kick')show(e.by===foe?(e.shield?'被盾牌撞開！別貼太近':'被一腳踹開！別貼太近'):e.sent?'踹倒了！F 補上一擊':'踢擊 · 站不穩了，追上去',.9);
  if(e.type==='failing')show('撐不住了 · '+(touchUI?'':'F ')+'處決，回復生命',1.8);
  if(e.type==='struck')show(e.who===me?'你被木桶砸中':e.kind==='oil'?'火油砸中！':'木桶砸中！',1);
  if(e.type==='burst')show('火油爆燃！',1.1);
  if(e.type==='ablaze')show(e.who===me?'你著火了 · 墊步滾地撲滅':'牠著火了！',1.5);
  if(e.type==='impaled'){gore.spray(e.point,e.way.clone().negate().add(V(0,.3,0)),34,2.6,.7,1.3);gore.pool(e.point.x-e.way.x*.35,e.point.z-e.way.z*.35,.4);show(e.who===me?'撞上尖刺 · −34 HP':e.who.down?'釘在尖刺上！':'撞上尖刺！',1.8)}
  if(e.type==='thud')show(e.who===me?'撞上牆壁':'撞牆 · 失去平衡',.9);
  if(e.type==='plunge')show(e.who===foe?quest?.level.lava?'墜入岩漿！':'墜入深坑！':me.down?'你摔了下去':'差點摔死 · 抓住邊緣爬了上來 · −40 HP',2.2);
  if(e.type==='slam'&&!foe.strike.spent)show('巨錘陷地 · 快上！',1.1);
  if(e.type==='burnt')show('地面噴火 · −'+e.damage+' HP，用墊步穿出去',1.3);
  if(e.type==='cast')show('鉤鏈！往旁邊墊步',.8);
  if(e.type==='hooked')show('被鉤住拖過去了！',1.1);
  if(e.type==='crush')show('巨錘砸穿格擋！要閃開',1.2);
  if(e.type==='hit'){hitTimer=.32;gore.strike(e);hitMarker.position.copy(e.hit.point);show((e.by===me?'':e.hit.ram?'你被頭槌撞中 ':'你被砍中 ')+e.hit.label+' · −'+e.hit.damage+' HP',1.1)}
  if(e.type==='block'){show(e.perfect?'完美格擋！快反擊':e.by===me?'格擋成功':e.shield?'鐵盾擋下 · 按 E 踢開':'被敵人擋下',.9)}
  if(e.type==='stumble')show('敵人踉蹌 · 繼續施壓',.8);
  if(e.type==='break')show('敵人破防跪地 · 快追擊！',1.2);
  if(e.type==='stab')show('刺穿了！按住左鍵拖動：拉扯 · 放開：拔出 · 右鍵：踢開',2.6);
  if(e.type==='wrench'){gore.wrench(e);show('撕扯傷口 · '+e.wrenches,.9)}
  if(e.type==='rip'){gore.rip(e);if(!e.who.down)show(e.boot?'踹開！':e.side?'開膛破肚！':'拔出長劍',1.3)}
  if(e.type==='halved'){gore.rend.part(e);show(e.half.mode==='length'?'劈成兩半！':e.half.slope?'斜劈兩段！':'腰斬！',2.6)}
  if(e.type==='cut'){gore.sever(e);show('砍斷'+e.cut.label+'！'+(e.who.down?'':lossOf(e)),2.4)}
  if(e.type==='broken')show((e.limb==='head'?'敲碎頭顱！':'打斷'+LIMBS[e.limb].label+'！')+(e.who.down?'':lossOf(e)),2.4);
  if(e.type==='armed')show('敵人用左手撿起了'+weaponNames[foe.kind]+'！',1.8);
  if(e.type==='hurt')show(e.who===me?'你的'+LIMBS[e.limb].label+'受傷：'+HURT[e.limb]:'敵人'+LIMBS[e.limb].label+'重傷，再砍就斷',1.6);
  if(e.type==='down'){const reward=e.who===foe?school.victory():'';quest?.down(e.who);ending=e.who.half?null:e;if(!(e.who===foe&&foe.actor.a.y<-.2))show((e.who.half?{length:'劈成兩半 · ',waist:e.who.half.slope?'斜劈兩段 · ':'腰斬 · '}[e.who.half.mode]:'')+(e.who===foe?(e.bled?'敵人失血過多 · 獲勝':lab.lastHit?.execution?'處決 · '+(lab.lastHit.mend?'生命 +'+lab.lastHit.mend:'獲勝'):'獲勝')+reward+(quest?'':' · R 再戰'):quest?'你倒下了 · R '+(quest.rested?'從營火再來':'從入口再來'):'你倒下了 · R 再戰'),quest&&e.who===foe?3:99)}}
 if(quest)quest.step(dt);
 gore.follow();gore.step(dt);feel.step(dt,fighters);if(ending&&ending.who.doll?.landed){const c=bone(ending.who.actor.a,1);gore.pool(c.x,c.z,.5);ending=null}

 hitTimer=Math.max(0,hitTimer-dt);
 }
 let ending=null,seen=performance.now();
 const lossOf=e=>e.limb[0]!=='a'?LOSS[e.limb]:e.who.rams?'牠只剩頭槌了':e.who.grip?'牠的格擋變弱了':'牠要用左手撿斧頭，趁現在';
 const LOSS={legL:'牠站不起來了',legR:'牠站不起來了',head:''},HURT={armR:'揮砍變慢變弱',armL:'格擋變弱',legL:'走不快',legR:'走不快',head:'更容易暈眩'};
 const shot=f=>({down:f.down||!!f.floored,loaded:!!f.pose.loaded&&f.arms>0,j:f.actor.a.j.slice(),pos:f.pose.grip.clone(),q:f.pose.q.clone(),upperQ:f.pose.upperQ,foreQ:f.pose.foreQ,off:f.pose.off});
 function snapshot(){return [shot(me),shot(foe)]}
 // Render between two fixed steps: 60/144 Hz displays never line up with the 120 Hz simulation.
 // The butcher's chain: links from his left hand to the hook.
 const chain=new T.InstancedMesh(new T.TorusGeometry(.030,.009,5,10).scale(.72,1,1),new T.MeshStandardMaterial({color:0x77736a,metalness:.7,roughness:.5}),60),hookMesh=new T.Mesh(parts.hookHead,foeWeapon.material);chain.frustumCulled=false;chain.castShadow=hookMesh.castShadow=true;chain.count=0;hookMesh.visible=false;scene.add(chain,hookMesh);
 function drawChain(){
  const h=foe.hook,on=!!h?.tip&&foeWeapon.visible;hookMesh.visible=on;chain.count=0;if(!on)return;
  const from=bone(enemy.a,7),d=h.tip.clone().sub(from),n=Math.min(60,Math.floor(d.length()/.048)),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),m=new T.Matrix4(),turn=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2);
  for(let i=0;i<n;i++){const t=i/n,p=from.clone().addScaledVector(d,t);p.y-=.10*Math.sin(Math.PI*t);chain.setMatrixAt(i,m.compose(p,i%2?q.clone().multiply(turn):q,V(1,1,1)))}
  chain.count=n;chain.instanceMatrix.needsUpdate=true;hookMesh.position.copy(h.tip);hookMesh.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());
 }
 function drawFighter(f,mesh,old,now,t){const mix=(a,b)=>a&&b?a.clone().slerp(b,t):b??undefined;f.actor.a.j=now.j.map((x,i)=>old.j[i]+(x-old.j[i])*t);mesh.position.copy(old.pos).lerp(now.pos,t);mesh.quaternion.copy(old.q).slerp(now.q,t);if(f.down)f.actor.drawLimp();else if(f.floored)f.actor.drawLimp(false);else f.actor.draw((f.grip||f.lifting)&&!now.loaded?mesh.quaternion:undefined,mix(old.upperQ,now.upperQ),mix(old.foreQ,now.foreQ),now.off&&{upperQ:mix(old.off?.upperQ,now.off.upperQ),foreQ:mix(old.off?.foreQ,now.off.foreQ)})}
 /** Ring round a fighter on the screen: blue arc for the guard, arrow for a blow on its way. `side` is a way seen by the player. */
 const turn=side=>-side*45*mirror+(mirror<0?180:0)+'deg';
 function halo(el,f,guard,threat,hot){const [x,y]=screen(bone(f.actor.a,1));el.style.transform='translate('+x+'px,'+y+'px)';el.classList.toggle('guard',guard!==null);el.classList.toggle('threat',threat!==null);el.classList.toggle('hot',!!hot);if(guard!==null)el.style.setProperty('--guard',turn(guard));if(threat!==null)el.style.setProperty('--threat',turn(threat))}
 function followTouchCamera(){
  if(!touchUI&&!quest)return;
  const alone=quest&&duel.roam&&player.a,x=alone?alone.x:(player.a.x+enemy.a.x)/2,z=alone?alone.z+.15:(player.a.z+enemy.a.z)/2,dx=(x-base.look.x)*.12,dz=(z-base.look.z)*.12;
  base.look.x+=dx;base.look.z+=dz;base.position.x+=dx;base.position.z+=dz;
  const asp=innerWidth/innerHeight,h=Math.max(zoom/2,((alone?0:Math.abs(player.a.x-enemy.a.x))+2.4)/(2*asp),1.6/asp);
  const next=camera.top+(h-camera.top)*.12;
  if(Math.abs(h-camera.top)>.002){camera.top=next;camera.bottom=-next;camera.left=-next*asp;camera.right=next*asp;camera.updateProjectionMatrix()}
 }
 function draw(t=1){const clockNow=performance.now();const gone=Math.min(.1,(clockNow-seen)/1000);place.step(gone);if(maze)maze.step(gone,player.a);seen=clockNow;const now=snapshot(),old=before??now;now.forEach((s,i)=>{if(s.down&&!old[i].down&&!fighters[i].floored)old[i]=s});weaponMesh.visible=!(me.hold||me.arms>.3);props.step(gone);props.draw(t,fighters);drawFighter(me,weaponMesh,old[0],now[0],t);drawFighter(foe,foeWeapon,old[1],now[1],t);drawChain();wear(orcHead,foe.pain);gore.draw(t);feel.draw(fighters,[weaponMesh,foeWeapon]);followTouchCamera();if(quest)place.centre(Math.round(base.look.x),Math.round(base.look.z));feel.camera(camera,base,feel.finish?bone(feel.finish.who.actor.a,1):null);debugWeapon.position.copy(weaponMesh.position);debugWeapon.quaternion.copy(weaponMesh.quaternion);
 if(!buttons)mirror=facing();const coming=!me.down&&!foe.down&&(foe.strike.phase==='wind'||foe.strike.cutting&&foe.strike.t<.55);
 $('compass').classList.toggle('point',strike.way===THRUST&&!strike.guarding);halo($('meRing'),me,strike.guarding?strike.guardWay:null,coming&&!foe.strike.thrusting?mirrorWay(foe.strike.way):null,foe.strike.cutting);halo($('foeRing'),foe,foe.strike.guarding?mirrorWay(foe.strike.guardWay):null,null);
 for(let {p,mesh} of debugParts){let x=p.body.translation();mesh.position.set(x.x,x.y,x.z);mesh.quaternion.copy(Q(p.body.rotation()));mesh.visible=debug&&!p.gone}
 player.a.j=now[0].j;enemy.a.j=now[1].j;let actualArm=lab.endPoint(),goal=targetPose().end;armMarker.position.copy(bone(player.a,6));armMarker.visible=debug;cursorMarker.position.copy(goal);cursorMarker.quaternion.copy(camera.quaternion);cursorMarker.visible=(attack&&!directional)||debug;const winding=directional&&strike.phase==='wind'||strike.guarding,side=strike.guarding?strike.guardWay:strike.way;$('compass').classList.toggle('block',strike.guarding);$('compass').classList.toggle('show',winding);if(winding){$('compass').style.setProperty('--turn',turn(side));$('compass').style.setProperty('--charge',strike.guarding?1:strike.charge);$('way').textContent=wayOf(mirror<0?mirrorWay(side):side).label}aimLine.geometry.attributes.position.setXYZ(0,...actualArm.toArray());aimLine.geometry.attributes.position.setXYZ(1,...goal.toArray());aimLine.geometry.attributes.position.needsUpdate=true;hitMarker.visible=debug&&hitTimer>0;hitMarker.scale.setScalar(.75+hitTimer);
 const balance=foe.balance;
 $('balance').hidden=foe.down||foe.wounds.kneeling||!foe.grip;
 $('balanceLabel').textContent=balance.broken?'破防':balance.grace?'回穩':balance.stumble?'踉蹌':'失衡 '+Math.floor(balance.value);
 $('balancebar').style.width=balance.value+'%';
 $('balance').classList.toggle('broken',balance.broken>0);
 school.draw();
 maps(clockNow);
 heap.draw(quest?quest.ground:[],clockNow/1000,p=>talk||Math.hypot(p.x-player.a.x,p.z-player.a.z)>7?null:screen(V(p.x,p.y,p.z)));
 $('rest').hidden=!quest||!quest.atCamp||!!talk;
 {const near=!me.hold&&strike.phase==='ready'&&!me.tech.busy&&duel.arena?.ahead(me,1.0,.1),finish=!$('opening').hidden;$('opening').classList.toggle('mild',!finish);if(!finish&&!me.down&&!talk&&(me.hold||near)){$('opening').hidden=false;$('opening').textContent=(touchUI?'':'F　')+(me.hold?'丟出':near.kind==='oil'?'舉起火油':'舉起木桶')}else if(finish)$('opening').textContent=touchUI?'處決':'F　處決'}
 if(quest){$('suit').textContent='G 鎧甲';$('train').textContent='P 整備 · '+hero.points;$('purse').textContent=(touchUI?'':'X ')+'藥水 '+me.tech.flasks+' / '+hero.flasks+'　銀幣 '+hero.silver+(hero.points?'　能力點 '+hero.points:'');$('touch-drink').textContent='藥水 '+me.tech.flasks;if(me.tech.action?.name==='drink')$('action').textContent='喝藥水'}
 if(touchUI){
  attackPad.querySelector('small').textContent=pending?'已預約':combatId!==null&&strike.phase==='wind'?Math.round(strike.charge*100)+'%':'放開揮砍';
  const defense=$('touch-defense');defense.textContent=strike.guarding?'格擋中':(strike.phase==='wind'||strike.cutting||strike.phase==='follow')?'攻擊中':'自動格擋';
  defense.classList.toggle('active',strike.guarding);
 }
 const weak=foe.failing&&!foe.down,rage=lastStand(foe,lab.hp)&&!foe.down&&!weak;
 $('opponent').textContent=opponent.name+(weak?' · 虛弱':rage?' · '+opponent.rage.name:'');
 $('opponent').classList.toggle('rage',rage);
 $('pierce').hidden=!(coming&&foe.strike.thrusting);
 if(quest){const calm=duel.roam&&quest.state!=='fight';document.body.classList.toggle('roam',calm);if(calm){$('opponent').textContent=quest.level.name;$('aim').textContent=quest.aim}}
 $('hp').textContent=lab.hp+' / '+opponent.health;$('hpbar').style.width=lab.hp/opponent.health*100+'%';$('myhp').textContent=foeLab.hp+' / '+me.tech.health;$('myhpbar').style.width=(100*foeLab.hp/me.tech.health)+'%';$('hits').textContent=lab.hits;$('part').textContent=lab.lastHit?.label??'—';$('dmg').textContent=lab.lastHit?.damage??'—';$('speed').textContent=lab.tipSpeed.toFixed(1);$('pitch').textContent='右臂抬舉 '+Math.round(swing.aim.raise*180/Math.PI)+'°';chart($('mychart'),me.wounds);chart($('foechart'),foe.wounds);renderer.render(scene,camera)}
 // The game is the dungeon: it opens at the last fire. The training ground is a place to go to (H), or to open at with #training.
 furnish(yard);reset();if(location.hash!=='#training')enter();renderer.compile(scene,camera);let last=performance.now(),acc=0;
 function frame(now){if(school.panel.open||book.panel.open||fire.panel.open||pack.panel.open||$('done').open||talk||touchWaiting||touchPaused){last=now;if(!school.panel.open&&!book.panel.open&&!pack.panel.open)draw(1);requestAnimationFrame(frame);return}const real=Math.min(.05,(now-last)/1000);acc+=real*feel.speed;if(feel.stop>0)gore.flyBlood(Math.min(real,feel.stop)*.68);feel.tick(real);last=now;while(acc>=1/120&&!talk){const ran=feel.stop;before=snapshot();gore.mark();simulation(1/120);acc-=1/120;/* frozen from here on, with the blade in the body */if(feel.stop>ran)acc=Math.min(acc,.99/120)}draw(acc*120);if(talk)acc=0;requestAnimationFrame(frame)}
 function chart(el,w){for(const k in LIMBS){const s=w.state[k],e=el.querySelector('.'+k);if(e.dataset.s!==s)e.dataset.s=s}}
 function screen(v){let p=v.clone().project(camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}
 // Explicit read-only state hook for browser regression tests.
 window.__iron={purse:n=>{hero.silver+=n},give:i=>{const ok=hero.stow(i);keep();return ok},spill:list=>quest.spill(player.a,list),picture:i=>book.view().picture(i),state:()=>({quest:quest&&{state:quest.state,room:quest.maze.roomAt(player.a),key:quest.key,host:quest.host?.key??null,falls:quest.falls,talk:!!talk,at:[player.a.x,player.a.z],fallen:fallen.length,level:quest.level.id,camp:quest.atCamp,flasks:me.tech.flasks,done:quest.data.done},hero:hero.data,force:me.force,energy:me.tech.energy,stance:me.tech.index,combo:me.tech.combo,action:me.tech.action?.name,maxHealth:me.tech.health,balance:foe.balance.value,broken:foe.balance.broken,kneel:foe.kneel,suit:player.suit.id,place:place.spec.id,mode:directional?'directional':'free',phase:strike.phase,stuck:strike.stuck,wrenches:me.skew?.wrenches??0,half:foe.half?.mode??null,guts:gore.rend.guts.length,way:wayOf(strike.way).id,charge:strike.charge,myHp:foeLab.hp,spar:duel.spar,guarding:strike.guarding,guardWay:WAYS[strike.guardWay].id,foePhase:foe.strike.phase,foeGuarding:foe.strike.guarding,incoming:wayOf(mirrorWay(foe.strike.way)).id,opponent:opponent.id,foeKind:foe.kind,limbs:{me:{...me.wounds.state},foe:{...foe.wounds.state}},pieces:duel.pieces.length,wounds:[player,enemy].map(p=>new Set(p.meshes.map(o=>o.holes).filter(Boolean))).map(s=>[...s].reduce((n,h)=>n+h.list.length,0)),foeKneel:foe.kneel,pain:{agony:foe.pain.agony,cuts:foe.pain.cuts,jaw:foe.pain.jaw,hate:foe.pain.hate,fire:foe.pain.fire,slow:foe.pain.slow},samples:Object.keys(feel.sound.samples).length,feel:{stop:feel.stop,shake:feel.shake,slow:feel.slow,zoom:feel.zoom,sparks:feel.sparkList.length,chips:feel.chipList.length,trail:feel.trails.map(t=>t.marks.length),sound:feel.sound.on,played:{...feel.sound.played}},foeGrip:foe.grip,foeRams:foe.rams,down:me.down?'me':foe.down?'foe':null,hp:lab.hp,hits:lab.hits,part:lab.lastHit?.id,attack,end:lab.endPoint().toArray(),armTarget:targetPose().arm.elbow.toArray(),armScreen:screen(bone(player.a,6)),handScreen:screen(bone(player.a,8)),endScreen:screen(lab.endPoint()),targetScreen:screen(bone(enemy.a,1)),kind:weaponKind,debug,parts:lab.parts.size,weaponPosition:weaponMesh.position.toArray(),weaponQuaternion:weaponMesh.quaternion.toArray(),hand:bone(player.a,8).toArray(),gripError:bone(player.a,8).distanceTo(V().copy(lab.weapon.translation())),twist:player.a.aimTwist,wristLag:swing.blade.angleTo(swing.lastRest),elbow:bone(player.a,6).toArray(),armAngles:{...swing.aim},armAnglesTarget:{...aim},elbowFlex:me.pose.flex,playerPosition:[player.a.x,player.a.y,player.a.z],bodyYaw:player.a.yaw,head:bone(player.a,2).toArray(),shoulder:bone(player.a,4).toArray()}),version:'0.37',/* tests only: a long walk in no time */jump(x,z){if(quest&&!talk){Object.assign(player.a,{x,z});quest.stand()}},weaken(hp){if(quest)lab.hp=Math.min(lab.hp,hp)},/* tests only */duel};
 requestAnimationFrame(frame);
}
start().catch(e=>{console.error(e);$('error').hidden=false;$('error').textContent='無法啟動 3D 場景：'+e.message});
