import * as T from 'three';
import {makeActor,applyArm} from './models.js';
import {Swing} from './control.js';
import {finish} from './surface.js';
import {WEAPONS} from './physics.js';
import {SUITS,armOf} from './suits.js';
import {monsters,weaponNames,HOSTS} from './monsters.js';
const $=id=>document.getElementById(id);

// The study has its own skeletons. Inspecting another creature or suit never changes
// the duel, its wounds, its camera or the current training reward.
function studio(parts,{foeArm,sky}){
 const canvas=$('study'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setSize(800,960,false);
 const scene=new T.Scene,actors=[makeActor(scene,parts,true),makeActor(scene,parts,false)],arm=new Swing;
 const camera=new T.OrthographicCamera(-1.25,1.25,1.5,-1.5,.1,18);
 const weapon=new T.Mesh(parts.swordLong,finish(new T.MeshStandardMaterial({vertexColors:true}),'weapon'));
 scene.add(weapon,new T.HemisphereLight(0xd1e6ff,0xe1ae92,1.3));
 function light(rgb,intensity,x,y,z){
  const lamp=new T.DirectionalLight(rgb,intensity);lamp.position.set(x,y,z);scene.add(lamp);
 }
 light(0xffe4c8,3.7,4,6,5);light(0xc6d3dc,3,-4,3,-4);light(0xd6c7ae,1.2,3,-1,-3);
 const group=new T.Group;
 scene.add(group);group.add(...actors.map(a=>a.group),weapon);
 let close=false,drag=null,actor=actors[0];
 function draw(){
  // Small folk and giants both fill the plate; the tip of a raised sword may leave it.
  const size=actor.a.size,y=close?size*2.03:1.27*Math.max(1,size);
  camera.position.set(0,y+.24,6);camera.lookAt(0,y,0);camera.zoom=close?2.45:1/Math.max(1,size);
  camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
  if(drag===null)return;
  group.rotation.y+=(e.clientX-drag)*.013;drag=e.clientX;draw();
 };
 canvas.onlostpointercapture=()=>{drag=null};
 $('inspect').onclick=()=>{close=!close;$('inspect').textContent=close?'全身':'近看';draw()};
 function stand(who,kind,raise,geometry,stoop=0){
  actor=who;for(const a of actors)a.group.visible=a===who;
  const mirror=m=>{if(m.userData.surface||m.userData.torn){m.envMap=sky;m.envMapIntensity=.75}};for(const o of who.meshes)mirror(o.m.material);mirror(weapon.material);weapon.material.envMapIntensity=1.5;
  arm.reset(kind);
  Object.assign(actor.a,{stableCombat:true,stance:1});
  const aim={sweep:-.7,raise};
  for(let i=0;i<70;i++)arm.body(actor,aim,false,1/120);
  actor.a.crouch+=stoop;actor.a.lean+=.55*stoop;actor.pose();
  const p=arm.arm(actor,1/120);
  applyArm(actor,p.arm);actor.draw(p.q,p.upperQ,p.foreQ);
  weapon.geometry=geometry;weapon.position.copy(p.grip);weapon.quaternion.copy(p.q);
  draw();
 }
 return {
  creature(spec){group.rotation.y=.38;actors[0].dress(spec);stand(actors[0],spec.kind,spec.raise??.24,foeArm(spec),spec.stoop)},
  suit(s,kind,turn=true){if(turn)group.rotation.y=.38;actors[1].wear(s.id);stand(actors[1],kind,.1,parts[armOf(s,kind,WEAPONS[kind].key)])}
 };
}
const SIDES=[['light','光明諸族',s=>s.side==='light'],['dark','暗影陣營',s=>s.side==='dark'],['history','歷史鎧甲',s=>!s.side]];
/** outfit: {foeArm, sky, suit(): what the player wears, wear(id)} */
export function bestiary(parts,outfit,release,select){
 const panel=$('bestiary'),list=$('roster'),wardrobe=$('wardrobe'),tabs=[...panel.querySelectorAll('[data-tab]')];
 let active=0,index=0,chosen=SUITS[0],kind='sword',preview;
 const view=()=>preview??=studio(parts,outfit);
 // Numbered through, whatever group they stand in.
 list.innerHTML=HOSTS.map(h=>`<h4>${h.name}</h4>`+monsters.map((m,i)=>m.host===h.id?`<button data-species="${m.id}"><small>${String(i+1).padStart(2,'0')}</small>${m.name}</button>`:'').join('')).join('');
 wardrobe.innerHTML=SIDES.map(([id,name,mine])=>`<h4 class="${id}">${name}</h4>`+SUITS.filter(mine).map(s=>`<button data-armour="${s.id}">${s.year?`<small>${s.year}</small>`:''}${s.name}</button>`).join('')).join('');
 $('arms').innerHTML=['sword','axe','mace'].map(k=>`<button data-arm="${k}">${weaponNames[k]}</button>`).join('');
 const creatures=[...list.querySelectorAll('button')],suits=[...wardrobe.querySelectorAll('button')],arms=[...$('arms').children];
 const press=(buttons,on)=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(on(b))));
 function show(i){
  index=i;
  const m=monsters[i];
  press(creatures,b=>b.dataset.species===m.id);
  $('monsterName').textContent=m.name;$('monsterTitle').textContent=m.title;
  $('vitals').textContent=weaponNames[m.kind]+'　·　生命 '+m.health;
  $('tell').textContent=m.tell;$('counter').textContent=m.counter;
  view().creature(m);
 }
 function fit(s,turn=true){
  chosen=s;
  press(suits,b=>b.dataset.armour===s.id);press(arms,b=>b.dataset.arm===kind);
  $('monsterName').textContent=s.name;$('monsterTitle').textContent=s.order??'歷史鎧甲';
  $('vitals').textContent=s.side==='light'?'光明諸族':s.side==='dark'?'暗影陣營':'西元 '+s.year+' 年';
  $('lore').textContent=s.lore??'取材自真實甲冑的演進，搭配原本的長劍、戰斧與鋼錘。';
  const worn=outfit.suit()===s;$('equip').disabled=worn;$('equip').textContent=worn?'已穿在身上':'換上這套';
  view().suit(s,kind,turn);
 }
 function turnTo(tab){
  const armoury=tab==='armoury';
  for(const b of tabs)b.setAttribute('aria-selected',String(b.dataset.tab===tab));
  list.hidden=$('tactics').hidden=$('challenge').hidden=armoury;
  wardrobe.hidden=$('gear').hidden=$('equip').hidden=!armoury;
  armoury?fit(chosen):show(index);
 }
 tabs.forEach(b=>b.onclick=()=>turnTo(b.dataset.tab));
 creatures.forEach(b=>b.onclick=()=>show(monsters.findIndex(m=>m.id===b.dataset.species)));
 suits.forEach(b=>b.onclick=()=>fit(SUITS.find(s=>s.id===b.dataset.armour)));
 arms.forEach(b=>b.onclick=()=>{kind=b.dataset.arm;fit(chosen,false)});
 $('equip').onclick=()=>{outfit.wear(chosen.id);fit(chosen,false)};
 $('challenge').onclick=()=>{active=index;panel.close();select(monsters[index])};
 $('backToFight').onclick=()=>panel.close();
 function open(){release();panel.showModal();index=active;chosen=outfit.suit();turnTo('beasts')}
 $('book').onclick=open;
 return {panel,open};
}
