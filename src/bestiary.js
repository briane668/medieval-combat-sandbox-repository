import * as T from 'three';
import {makeActor,applyArm} from './models.js';
import {Swing} from './control.js';
import {finish} from './surface.js';
import {WEAPONS} from './physics.js';
import {SUITS} from './suits.js';
import {read} from './items.js';
import {pieces} from './outfit.js';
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
 /** Pictures of single things for the bag: drawn once, kept as images. */
 const pictures=new Map,sill=new T.Group,lay=(key,kind,color=0xffffff)=>new T.Mesh(key.isBufferGeometry?key:parts[key],Object.assign(finish(new T.MeshStandardMaterial({color,vertexColors:true}),kind),{side:T.DoubleSide,envMap:sky,envMapIntensity:kind==='weapon'?1.5:.9}));scene.add(sill);
 const metal=(g,color)=>new T.Mesh(g,new T.MeshStandardMaterial({color,metalness:.85,roughness:.28,envMap:sky,envMapIntensity:1.3})),GOLD=0xd9a94e,SILVER=0xcfd3d6,GEM={neck:0x7a1f2a,ring:0x24508a};
 const gem=(r,x,y,z,color)=>{const m=new T.Mesh(new T.OctahedronGeometry(r,1),new T.MeshStandardMaterial({color,roughness:.12,metalness:.2,emissive:color,emissiveIntensity:.35,envMap:sky}));m.position.set(x,y,z);return m};
 const part=p=>{const m=lay(p.key,p.kind,p.color);if(!p.single)m.scale.set(p.scale??1,.29,p.scale??1);else m.scale.setScalar(p.scale??1);return m};
 const makers={
  weapon(it){const m=lay(it.base.mesh??WEAPONS[it.kind].key,'weapon');m.rotation.y=Math.PI/2;/* a little broader than they are, or a blade is only a line */const g=new T.Group,broad=new T.Group;broad.add(m);broad.scale.x=it.kind==='axe'?1:1.4;g.add(broad);g.rotation.z=it.kind==='axe'?-.42:-.16;return [g]},
  head:it=>pieces(it.base.suit,'head').map(part).map(m=>{m.rotation.y=.55;return m}),
  hands(it){const s=it.base.suit;return [0,1].map(n=>{const g=new T.Group;if(s){const all=pieces(s,'hands').slice(n*2,n*2+2),cuff=part(all[0]),fist=part(all[1]);fist.position.y=.30;fist.rotation.set(0,n?-.5:.5,0);cuff.rotation.y=.2;g.add(cuff,fist)}else{const h=lay(n?'f_handR':'f_handL','leather',0x8a5f3c);h.scale.setScalar(1.25);h.position.y=.1;const c=new T.Mesh(new T.CylinderGeometry(.050,.068,.13,18,1,true),new T.MeshStandardMaterial({color:0x6b452b,roughness:.8,side:T.DoubleSide}));g.add(h,c)}g.position.x=n?.07:-.07;g.rotation.z=n?-.22:.22;return g})},
  feet(it){const s=it.base.suit;return [0,1].map(n=>{const g=new T.Group,f=s?part(pieces(s,'feet')[n]):lay('f_foot','leather',0xb08a62);g.add(f);if(!s){const c=lay('boot','leather');c.scale.set(1.05,-.30,1.05);c.position.y=.31;g.add(c)}g.position.x=n?.075:-.075;g.rotation.y=n?.95:.65;return g})},
  belt(it){const rich=it.base.from>2||it.base.unique,t=new T.Mesh(new T.TorusGeometry(.2,.030,8,48).scale(1,1,1),new T.MeshStandardMaterial({color:rich?0x3a2018:0x6a4527,roughness:.7}));t.geometry.rotateX(Math.PI/2).scale(1,1.5,.62);const b=metal(new T.TorusGeometry(.046,.011,8,4).rotateZ(Math.PI/4),rich?GOLD:SILVER);b.position.set(0,0,.135);const out=[t,b];if(rich)for(const a of [-.9,-.5,.5,.9]){const s=metal(new T.SphereGeometry(.014,10,8),GOLD);s.position.set(Math.sin(a)*.215,0,Math.cos(a)*.142);out.push(s)}for(const m of out){m.rotation.x=.45;m.position.applyAxisAngle(new T.Vector3(1,0,0),.45)}return out},
  neck(it){const c=it.base.from>2||it.base.unique?SILVER:GOLD,chain=metal(new T.TorusGeometry(.11,.007,6,40).scale(.8,1,1),c),out=[chain];if(it.base.name==='銀十字'){const a=metal(new T.BoxGeometry(.03,.12,.016),c),b=metal(new T.BoxGeometry(.085,.03,.016),c);a.position.y=-.165;b.position.y=-.145;out.push(a,b)}else{const d=metal(new T.CylinderGeometry(.045,.045,.014,24).rotateX(Math.PI/2),c);d.position.y=-.15;out.push(d,gem(.027,0,-.15,.01,it.base.unique?0x3d7a46:GEM.neck))}return out},
  ring(it){const c=it.base.from>2?GOLD:SILVER,r=metal(new T.TorusGeometry(.06,.013,10,36),c);r.rotation.y=.5;const top=it.base.name==='紋章戒'?metal(new T.CylinderGeometry(.032,.027,.02,8),c):gem(.027,0,.072,0,it.base.unique?0xb3541e:GEM.ring);top.position.y=.072;return [r,top]},
  body(it){const a=actors[1],own=pieces(it.base.suit,'body').filter(p=>p.i<5);a.wear(null,{id:'icon',cloth:0x333333,steel:0xb4b8b6,parts:own});Object.assign(a.a,{yaw:.35});arm.reset('sword');for(let i=0;i<30;i++)arm.body(a,{sweep:0,raise:-.4},false,1/120);a.pose();a.draw();
   const g=new T.Group;for(const o of a.meshes)if(o.m.visible&&own.some(p=>p.key===o.key)&&!/^f_/.test(o.key)){o.m.updateMatrix();const m=new T.Mesh(o.m.geometry,o.m.material.clone());m.material.onBeforeCompile=o.m.material.onBeforeCompile;m.material.customProgramCacheKey=o.m.material.customProgramCacheKey;if(o.m.morphTargetInfluences)m.morphTargetInfluences=[...o.m.morphTargetInfluences];m.material.envMap=sky;m.material.envMapIntensity=.9;m.applyMatrix4(o.m.matrix);g.add(m)}a.a.yaw=0;return [g]}
 };
 function picture(item){
  const url=pictures.get(item.b);if(url)return url;const it=read(item),[w,h]=it.size,W=w*72,H=h*72;sill.clear();sill.add(...makers[it.slot](it));sill.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(sill,true),c=b.getCenter(new T.Vector3),s=b.getSize(new T.Vector3),half=Math.max(s.y/2,s.x/2*h/w)*1.10,eye=new T.OrthographicCamera(-half*w/h,half*w/h,half,-half,.01,20);eye.position.set(c.x,c.y+(it.slot==='feet'?2.4:it.slot==='hands'||it.slot==='weapon'?0:.7),c.z+5);eye.lookAt(c);
  group.visible=false;renderer.setSize(W,H,false);renderer.render(scene,eye);const out=renderer.domElement.toDataURL();renderer.setSize(800,960,false);group.visible=true;sill.traverse(o=>{if(o.isMesh){if(![...Object.values(parts)].includes(o.geometry)&&it.slot!=='body')o.geometry.dispose();o.material.dispose()}});sill.clear();pictures.set(item.b,out);return out;
 }
 return {
  picture,
  /** Somebody in what they wear, onto another canvas. */
  figure(to,suit,kind,geometry,turn){group.rotation.y=turn;actors[1].wear(null,suit);stand(actors[1],kind,.1,geometry);const g=to.getContext('2d');g.clearRect(0,0,to.width,to.height);g.drawImage(canvas,0,0,to.width,to.height)},
  creature(spec){group.rotation.y=.38;actors[0].dress(spec);stand(actors[0],spec.kind,spec.raise??.24,foeArm(spec),spec.stoop)},
  suit(s,kind,turn=true){if(turn)group.rotation.y=.38;actors[1].wear(s.id);stand(actors[1],kind,.1,parts[WEAPONS[kind].key])}
 };
}
const ERAS=[['鎖子甲與過渡時期',s=>s.year<1410],['全身板甲',s=>s.year>=1410]];
/** outfit: {foeArm, sky, suit(): what the player wears, wear(id)} */
export function bestiary(parts,outfit,release,select){
 const panel=$('bestiary'),list=$('roster'),wardrobe=$('wardrobe'),tabs=[...panel.querySelectorAll('[data-tab]')];
 let active=0,index=0,chosen=SUITS[0],kind='sword',preview;
 const view=()=>preview??=studio(parts,outfit);
 // Numbered through, whatever group they stand in.
 list.innerHTML=HOSTS.map(h=>`<h4>${h.name}</h4>`+monsters.map((m,i)=>m.host===h.id?`<button data-species="${m.id}"><small>${String(i+1).padStart(2,'0')}</small>${m.name}</button>`:'').join('')).join('');
 wardrobe.innerHTML=ERAS.map(([name,mine])=>`<h4>${name}</h4>`+SUITS.filter(mine).map(s=>`<button data-armour="${s.id}"><small>${s.year}</small>${s.name}</button>`).join('')).join('');
 $('arms').innerHTML=['sword','axe','mace'].map(k=>`<button data-arm="${k}">${weaponNames[k]}</button>`).join('');
 const creatures=[...list.querySelectorAll('button')],suits=[...wardrobe.querySelectorAll('button')],arms=[...$('arms').children];
 const press=(buttons,on)=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(on(b))));
 function show(i){
  index=i;
  const m=monsters[i];
  press(creatures,b=>b.dataset.species===m.id);
  $('monsterName').textContent=m.name;$('monsterTitle').textContent=m.title;
  $('vitals').textContent=(m.arm??weaponNames[m.kind])+'　·　生命 '+m.health;
  $('tell').textContent=m.tell;$('counter').textContent=m.counter;
  view().creature(m);
 }
 function fit(s,turn=true){
  chosen=s;
  press(suits,b=>b.dataset.armour===s.id);press(arms,b=>b.dataset.arm===kind);
  $('monsterName').textContent=s.name;$('monsterTitle').textContent='歷史鎧甲';
  $('vitals').textContent='西元 '+s.year+' 年';
  $('lore').textContent=s.lore;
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
 return {panel,open,view};
}
