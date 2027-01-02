import * as T from 'three';
import {makeActor,applyArm} from './models.js';
import {Swing} from './control.js';
import {monsters,weaponNames} from './monsters.js';
const $=id=>document.getElementById(id);

// The study has its own skeleton. Inspecting another creature never changes
// the duel, its wounds, its camera or the current training reward.
function studio(parts,weapons){
 const canvas=$('study'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setSize(800,960,false);
 const scene=new T.Scene,actor=makeActor(scene,parts,true),arm=new Swing;
 const camera=new T.OrthographicCamera(-1.25,1.25,1.5,-1.5,.1,18);
 const weapon=new T.Mesh(weapons.axe,new T.MeshStandardMaterial({vertexColors:true,roughness:.36}));
 scene.add(weapon,new T.HemisphereLight(0xd1e6ff,0xe1ae92,1.3));
 function light(rgb,intensity,x,y,z){
  const lamp=new T.DirectionalLight(rgb,intensity);lamp.position.set(x,y,z);scene.add(lamp);
 }
 light(0xffe4c8,3.7,4,6,5);light(0xc6d3dc,3,-4,3,-4);light(0xd6c7ae,1.2,3,-1,-3);
 const group=new T.Group;
 scene.add(group);group.add(actor.group,weapon);
 let close=false,drag=null;
 function draw(){
  const y=close?actor.a.size*2.03:1.27;
  camera.position.set(0,y+.24,6);camera.lookAt(0,y,0);camera.zoom=close?2.45:1;
  camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
  if(drag===null)return;
  group.rotation.y+=(e.clientX-drag)*.013;drag=e.clientX;draw();
 };
 canvas.onlostpointercapture=()=>{drag=null};
 $('inspect').onclick=()=>{close=!close;$('inspect').textContent=close?'全身':'近看';draw()};
 return spec=>{
  group.rotation.y=.38;actor.dress(spec);arm.reset(spec.kind);
  Object.assign(actor.a,{stableCombat:true,stance:1});
  const aim={sweep:-.7,raise:spec.raise??.24};
  for(let i=0;i<70;i++)arm.body(actor,aim,false,1/120);
  actor.pose();
  const p=arm.arm(actor,1/120);
  applyArm(actor,p.arm);actor.draw(p.q,p.upperQ,p.foreQ);
  weapon.geometry=weapons[spec.kind];weapon.position.copy(p.grip);weapon.quaternion.copy(p.q);
  draw();
 };
}
export function bestiary(parts,weapons,release,select){
 const panel=$('bestiary'),list=$('roster');
 let active=0,index=0,preview;
 list.innerHTML=monsters.map((m,i)=>`<button data-species="${m.id}"><small>0${i+1}</small>${m.name}</button>`).join('');
 function show(i){
  index=i;
  const m=monsters[i];
  [...list.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  $('monsterName').textContent=m.name;$('monsterTitle').textContent=m.title;
  $('vitals').textContent=weaponNames[m.kind]+'　·　生命 '+m.health;
  $('tell').textContent=m.tell;$('counter').textContent=m.counter;
  (preview??=studio(parts,weapons))(m);
 }
 [...list.children].forEach((b,i)=>b.onclick=()=>show(i));
 $('challenge').onclick=()=>{active=index;panel.close();select(monsters[index])};
 $('backToFight').onclick=()=>panel.close();
 function open(){release();panel.showModal();show(active)}
 $('book').onclick=open;
 return {panel,open};
}
