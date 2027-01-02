// The garrison wears the same articulated armour as the player. Belts and
// small fittings are baked into the torso to follow twists and wounds.
import * as T from 'three';
import {suitOf} from './suits.js';
import {BRUTE} from './brute.js';
import {SHADOW,sculptShadow} from './shadow.js';
const iron=0x77746b,hide=0x4b3021,bone=0xc3b28e,dark=0x191412;
const {sin,cos,PI}=Math;
const kits={
 orc:[['brigandine','velvet mskirt spaudler rfore'],['gothic','rshin']],
 revenant:[['norman','nasal aventail mtorso mlimb mskirt tunic']],
 goblin:[['norman','tunic'],['brigandine','spaudler']],
 ogre:[['plate','pauldron rfore'],['norman','tunic']],
 outlaw:[['crusader','surcoat tabard mlimb'],['brigandine','rshin']],
 knight:[['crusader','great aventail'],['plate','pauldron gorget'],['gothic','gothic fauld tasset rarm rfore couter gthigh rshin poleyn gauntlet knucklesL knucklesR sabaton'],['norman','tunic']]
};
function equipment(spec){
 const {id}=spec;
 if(SHADOW[id])return {id,cloth:spec.cloth,...SHADOW[id]};
 const parts=kits[id].flatMap(([s,keys])=>suitOf(s).parts.filter(p=>keys.split(' ').includes(p.key)));
 // Scavenged single shoulders leave the weapon arm free.
 const fitted=parts.filter(p=>!['ogre','goblin','orc'].includes(id)||p.i!==4)
 .map(p=>{
  if(p.key==='surcoat'||p.key==='tabard')return {...p,kind:'wool'};
  if(p.key==='tunic')return {...p,long:{ogre:.72,goblin:.44,knight:1.19,revenant:1.05}[id],scale:id==='ogre'?1.14:1};
  if(id==='ogre')return {...p,scale:(p.scale??1)*1.28};
  return p;
 });
 return {id,cloth:spec.cloth??0x4c3225,steel:id==='knight'?0x484b50:0x807568,mail:0x615f59,parts:fitted};
}
function sculpt(spec,P,{paint,merge,box,at,lathe}){
 const {id}=spec,parts=[];
 const tint=(g,color)=>paint(g,(x,y,z)=>new T.Color(color).multiplyScalar(.83+.17*sin(91*x+41*y+67*z)*cos(y*92-z*24)));
 const add=(g,color)=>parts.push(tint(g,color));
 const oval=(c,x,y,z,w,h,d,rz=0)=>add(at(new T.SphereGeometry(1,16,10).scale(w,h,d),x,y,z,0,0,rz),c);
 const both=fn=>[-1,1].forEach(fn);
 const heavy=id==='ogre';
 if(id==='orc'){
  const head=P.f_orc0.clone(),c=head.attributes.color;
  for(let i=0;i<c.count;i++)if(c.getX(i)>1.5)c.setXYZ(i,.32,.19,.06);
  parts.push(head);
 }
 if(id==='knight')parts.push(P.f_head2);
 if(id==='outlaw'){
  parts.push(P.f_head1,tint(P.f_hood,0x494833));
  for(let i=0;i<4;i++)oval(i%2?0x392d24:0x46362b,0,-.038-i*.022,.074,.097,.031,.066,.1-i*.07);
 }
 if(id==='revenant'){
  oval(bone,0,.019,-.006,.098,.112,.098);
  oval(bone,0,-.026,.06,.077,.062,.05);
  oval(0x88795b,0,-.101,.063,.068,.027,.045);
  oval(dark,0,-.078,.088,.064,.019,.026);
  both(s=>{
   oval(dark,s*.043,.001,.093,.033,.028,.022,s*.14);
   oval(bone,s*.044,.028,.098,.045,.009,.014,s*.2);
   oval(bone,s*.07,-.029,.073,.028,.016,.022,s*.29);
   oval(dark,s*.008,-.038,.109,.009,.019,.008,s*.26);
   oval(bone,s*.065,-.076,.043,.011,.042,.015,s*-.25);
   for(let j=0;j<5;j++)for(let row=0;row<2;row++){
    if(j===3&&row&&s===1)continue;
    add(box(.009,.016-.001*j,.012,s*(.006+j*.011),-.067-.019*row,.113-.001*j*j),bone);
   }
  });
 }
 if(id==='goblin'){
  const g=P.f_gob.clone(),p=g.attributes.position,c=g.attributes.color;
  const skin=new T.Color(spec.skin);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   if(c.getX(i)>1.5){
    const pupil=Math.abs(Math.abs(x)-.056)<.009&&z>.126;
    c.setXYZ(i,...(pupil?[.01,.01,.005]:[.22,.15,.055]));
   }
   else if(c.getY(i)>.055)c.setXYZ(i,c.getX(i)*skin.r,c.getY(i)*skin.g,c.getZ(i)*skin.b);
   if(Math.abs(x)>.12){
    p.setX(i,Math.sign(x)*(.12+.49*(Math.abs(x)-.12)));
    p.setY(i,p.getY(i)+.22*(Math.abs(x)-.12));
   }
   if(z>.13)p.setZ(i,.13+(z-.13)*.54);
  }
  g.computeVertexNormals();
  parts.push(g.scale(.92,.95,1));
  add(lathe([[.127,.057],[.128,.075],[.099,.111],[.04,.13],[.001,.132]],16),hide);
  add(lathe([[.129,.053],[.13,.067]],16),iron);
  for(let i=0;i<5;i++)oval(hide,0,-.159-i*.018,0,.109+i*.015,.034,.105+i*.01);
 }
 if(heavy){
  // A squat skull, low brows, flattened nose and heavy underslung jaw.
  const g=P.f_head3.clone(),p=g.attributes.position,c=g.attributes.color;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
   const jaw=1-T.MathUtils.smoothstep(y,-.08,.015);
   p.setXYZ(i,x*(1.33+jaw*.31),y*.97,z*1.15+jaw*.041);
   c.setXYZ(i,c.getX(i)*.58,c.getY(i)*.59,c.getZ(i)*.51);
  }
  g.computeVertexNormals();parts.push(g);
  oval(0x79523e,0,-.018,.135,.037,.024,.023);
  both(s=>{
   oval(0x674534,s*.049,.042,.093,.052,.015,.023,s*.22);
   oval(dark,s*.046,.016,.104,.024,.012,.011,s*.13);
   oval(0xa38b65,s*.044,.015,.113,.012,.005,.005);
   oval(dark,s*.044,.015,.118,.004,.005,.002);
   oval(dark,s*.016,-.03,.151,.008,.005,.006);
   add(at(new T.ConeGeometry(.011,.052,8),s*.046,-.063,.142,.19,0,-s*.2),bone);
  });
  add(at(new T.TorusGeometry(.024,.005,6,20),-.137,-.049,.008),iron);
 }
 const head=parts.length===1?parts[0]:merge(parts);
 parts.length=0;
 const width=heavy?1.24:id==='goblin'?.9:1;
 parts.push(tint(P.f_torso_b.clone().scale(width,1,width),id==='orc'?0x766c50:heavy?spec.skin:spec.cloth));
 // Pinned leather baldric, following the chest in normalized torso space.
 const r=heavy?.205:id==='goblin'?.166:.205;
 if(id!=='knight')for(let i=0;i<=26;i++){
  const t=i/26,x=(t-.5)*r*1.48,y=.12+.83*t,z=r*(.88-.22*(2*t-1)**2);
  add(at(box(.048,.054,.018),x,y,z,0,x/r,-.33),i===14?iron:hide);
  if(i%6===1)oval(iron,x,y,z+.012,.005,.01,.005);
 }
 if(id!=='knight'){
  const w=heavy?.225:id==='goblin'?.175:.2;
 add(lathe([[w,.012],[w,.122]],24).scale(1,1,.88),0x34231b);
 add(box(.064,.101,.02,.017,.066,w*.88),iron);
 add(box(.044,.068,.022,.017,.066,w*.88),hide);
  oval(hide,-w*.77,-.016,.108,.052,.108,.048);
  add(at(box(.096,.083,.02),-w*.77,.028,.145,0,-.4),0x674533);
  oval(iron,-w*.77,.01,.159,.008,.014,.008);
 }
 if(id==='goblin'||heavy||id==='orc'){
  const neck=heavy?.12:.077;
  add(lathe([[neck*1.6,.93],[neck,1.1],[neck*.96,1.23]],18),heavy?spec.skin:hide);
  oval(heavy?0x503d2c:hide,0,.945,-.013,heavy?.276:.211,.155,.147);
 }
 if(heavy||id==='knight'){
  // Ragged wolf pelt. Short tufts hang from the shoulder line.
  for(let j=0;j<74;j++){
   const a=2*PI*j/74,k=.5+.5*sin(j*43),len=.12+.14*k;
   const x=.238*sin(a),z=.161*cos(a);
   add(at(new T.ConeGeometry(.042,len,5),x,.94-len*.26,z,PI-.23*cos(a),0,.29*sin(a)),heavy?(j%2?0x614c39:0x423427):(j%2?0x393533:0x252324));
  }
 }
 return {head,body:merge(parts),width};
}
/** Frayed hem. Cloth is torn once and then shared. */
function frayed(parts,key,g,deep,seed){
 return parts['torn_'+key+'_'+seed]??=(()=>{
  g=g.clone();const p=g.attributes.position,c=g.attributes.color=g.attributes.color.clone();
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i));if(y<=.9)continue;
   const tear=deep*sin(9*a+seed*22)+.04*cos(15*a);
   p.setY(i,y+tear);c.setXYZ(i,.39+tear,.34+tear,.31+tear);
  }
  return g;
 })();
}
/** The plain body of an actor that can become any creature: every part is set each time, so nothing stays behind from the last one. */
export function dressMonster(actor,parts,spec,helpers){
 const shadow=!!SHADOW[spec.id],model=parts['creature_'+spec.id]??=(shadow?sculptShadow:sculpt)(spec,parts,helpers),skin=spec.skin??0x7d894f;
 actor.wear(spec.id,equipment(spec));
 actor.a.size=spec.size;
 for(const o of actor.meshes){
  const {key,m}=o;
  if(o.layer==='plate'||o.place||o.hand){
   if(key==='tunic'||key==='tabard')m.geometry=frayed(parts,key,m.geometry,spec.id==='knight'?.046:.105,spec.size);
  }else if(key==='f_orc0'){
   m.geometry=model.head;
   m.morphTargetInfluences=undefined;m.updateMorphTargets();
  }else if(key==='b_torso'){
   m.geometry=model.body;m.material.color.set(0xffffff);
  }else if(key==='b_arm'){
   m.geometry=model.arm??parts.b_arm;m.material.color.set(model.arm&&model.white?0xffffff:model.bare??skin);
  }else if(key==='b_fore'){
   m.geometry=model.fore??parts.f_fore_b;m.material.color.set(model.fore&&model.white?0xffffff:model.bare??skin);
  }else if(key.startsWith('b_')){
   m.material.color.set(model.hand??skin);o.scale=BRUTE.hand*(model.fist??1);
  }else if(key==='f_thigh'||key==='f_shin'){
   const own=model[key.slice(2)];m.geometry=own??parts[key];if(own||model.legs)m.material.color.set(own?0xffffff:model.legs);
  }else if(key==='f_foot')m.geometry=model.foot??parts.f_foot;
  if(['b_arm','b_fore','f_thigh','f_shin'].includes(key))o.scale=model.width*(o.i>=9?1.04:1);
 }
}
