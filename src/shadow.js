import * as T from 'three';
import {skull} from './castle/figure.js';
import {forge,SPAN,hash} from './forge.js';
import {EMBER,GHOST} from './hostgear.js';
import {smooth} from './brute.js';
// The host of the shadow and the folk of the burning pit: what these creatures wear and how they are shaped. Numbers and tactics are in monsters.js.
// All of them keep the human skeleton, so wounds, severed limbs and falls work as for everybody else.
const {sin,cos,abs,max,min,PI,hypot,exp}=Math,near=(a,s)=>exp(-a*a/(s*s));
const on=(key,i,kind,o={})=>({key,i,j:i,kind,single:true,...o}),seg=(key,i,j,kind,scale=1,o={})=>({key,i,j,kind,scale,...o}),hip=(key,kind,scale,long,o={})=>({key,i:0,j:0,kind,scale,place:'hip',long,...o}),pair=f=>[0,1].flatMap(f);
const BONE=0xc8b893,DARK=0x0a0807;
export const SHADOW={
 warorc:{steel:0x6b665f,mail:0x57534d,parts:[on('warShield',7,'timber'),on('jawHelm',2,'steel'),on('aventail',2,'mail'),seg('warplate',0,1,'steel',1.05),hip('mskirt','mail',1.14,.80),hip('tabard','wool',1.06,1.0),
  ...pair(s=>[seg('warShoulder',3+s,5+s,'steel'),seg('rfore',5+s,7+s,'steel',1.16),seg('mlimb',3+s,5+s,'mail',1.28),seg('rshin',11+s,13+s,'steel',1.26)])]},
 wolf:{steel:0x6b665f,parts:[on('offClaw',7,'steel'),hip('tunic','leather',1.04,.62,{color:0x4a3626}),...pair(s=>[seg('wrapBracer',5+s,7+s,'leather',1.16)])]},
 wight:{steel:0x545b62,parts:[on('f_hood',2,'wool'),seg('robe',0,1,'wool',1.02),hip('robeSkirt','wool',1.03,1.74),seg('ragTop',0,1,'wool',1.02,{color:0x131417}),hip('ragLow','wool',1.03,1.70,{color:0x131417}),
  ...pair(s=>[seg('spaudler',3+s,5+s,'steel',1.04),seg('sleeve',5+s,7+s,'wool',1.04),on('sabaton',13+s,'steel')])]},
 troll:{steel:0x6d675e,parts:[hip('tunic','leather',1.44,.78,{color:0x4b3727}),seg('rfore',6,8,'steel',1.62)]},
 tyrant:{steel:0x33353b,mail:0x45454a,parts:[on('tyrantHelm',2,'black',{scale:1.04}),on('aventail',2,'mail'),seg('thornplate',0,1,'black',1.08),hip('fauld','black',1.14,.66),hip('tabard','wool',1.12,1.20),seg('ragTop',0,1,'wool',1.08,{color:0x1c1112}),hip('ragLow','wool',1.10,1.70,{color:0x1c1112}),
  ...pair(s=>[seg('tasset',9+s,11+s,'black',1.26),seg('thornShoulder',3+s,5+s,'black',1.16),seg('rarm',3+s,5+s,'black',1.24),seg('rfore',5+s,7+s,'black',1.14),on('thornElbow',5+s,'black',{place:'elbow',scale:1.1}),seg('gthigh',9+s,11+s,'black',1.22),seg('rshin',11+s,13+s,'black',1.28),on('thornKnee',11+s,'black',{place:'knee',scale:1.16}),seg('gauntlet',5+s,7+s,'black',1.10),on(s?'knucklesR':'knucklesL',7+s,'black',{hand:true}),on('sabaton',13+s,'black')])]},
 imp:{steel:0x6b5a48,parts:[hip('tunic','leather',.96,.46,{color:0x4a3020}),seg('warShoulder',3,5,'steel',.86),...pair(s=>[seg('wrapBracer',5+s,7+s,'leather',.96)])]},
 goat:{steel:0x6a5f50,parts:[hip('tunic','leather',1.10,.74,{color:0x4a2b20}),hip('tabard','wool',1.02,.96),seg('warShoulder',3,5,'steel',1.10),seg('rfore',5,7,'steel',1.22),seg('wrapBracer',6,8,'leather',1.20)]},
 butcher:{steel:0x6d675e,parts:[hip('tunic','leather',1.40,.98,{color:0x6b4634}),seg('rfore',5,7,'steel',1.56),seg('wrapBracer',6,8,'leather',1.52)]},
 fiend:{steel:0x3a3335,parts:[hip('tunic','leather',1.24,.84,{color:0x24150f}),hip('ragLow','wool',1.12,1.30,{color:0x1f0f0d}),seg('tasset',9,11,'black',1.36),seg('tasset',10,12,'black',1.36),seg('wrapBracer',5,7,'leather',1.36),seg('wrapBracer',6,8,'leather',1.36)]}
};
/** @returns {head, body, width, and what else differs from the orc: arm, fore, foot} */
export function sculptShadow(spec,P,H){
 const {merge,at,tint,box,paint,lathe}=H,{ball,spike,tube,facet,fur,slab,press}=forge(H),sides=f=>[-1,1].flatMap(f),glow=(g,c)=>paint(g,()=>c);
 const C=(h,k=1)=>new T.Color(h).multiplyScalar(k),{id}=spec;
 const mottled=(g,c,deep=.2)=>paint(g,(x,y,z)=>C(c,1-deep+deep*sin(71*x+33*y+57*z)*cos(83*y-24*z)));
 /** Recolour something that already has light and shade in its vertex colours. Eyes stay. */
 const stain=(g,r,gr,b)=>{g=g.clone();const c=g.attributes.color=g.attributes.color.clone();for(let i=0;i<c.count;i++)if(c.getX(i)<1.5)c.setXYZ(i,c.getX(i)*r,c.getY(i)*gr,c.getZ(i)*b);return g};
 const skinned=(g,c)=>{const q=g.clone(),a=q.attributes.color=q.attributes.color.clone(),k=C(c);for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*k.r,a.getY(i)*k.g,a.getZ(i)*k.b);return q};
 const baldric=(r,tilt=1)=>Array.from({length:27},(_,i)=>{const t=i/26,x=(t-.5)*r*1.48*tilt;return tint(at(box(.048,.054,.018),x,.12+.83*t,r*(.88-.22*(2*t-1)**2),0,x/r,-.33*tilt),i===14?0x77746b:0x3d281b)});
 const belt=(w,c=0x34231b)=>[tint(lathe([[w,.0],[w+.004,.06],[w,.122]],26).scale(1,1,.88),c),tint(box(.074,.110,.022,0,.062,w*.88),0x77746b),tint(box(.046,.066,.026,0,.062,w*.88),0x241710)];
 const shrunken=(x,y,z,k=1)=>[ball(.040*k,x,y,z,0xb3a47e,.92,1.05/SPAN.torso,1),tint(box(.040*k,.030*k/SPAN.torso,.036*k,x,y-.080*k,z+.010*k),0x9a8b67),...sides(s=>[ball(.0125*k,x+s*.016*k,y,z+.034*k,DARK,1,1/SPAN.torso,.7,8)])];
 /** Limbs under a coat of hair. */
 const hairy=(g,n,len,L,lo,c,hair)=>merge([mottled(g,c,.16),...Array.from({length:n},(_,i)=>{const a=i*2.399,y=lo+(.92-lo)*(i/n),r=.050-.010*y;return spike([sin(a)*r,y,cos(a)*r],[sin(a)*.5,1,cos(a)*.5],len*(.7+.6*hash(i)),.015,hair[i%hair.length],L,4)})]);
 if(id==='warorc'){
  // The orc's own face, darker, so that it still roars under the jaw iron.
  const head=stain(P.f_orc0,.66,.50,.52);
  const body=merge([skinned(P.f_torso_b.clone().scale(1.10,1,1.10),0x4d4438),...belt(.222),...[-.12,.0,.11].flatMap((x,i)=>shrunken(x,-.10-.05*(i%2),.196-abs(x)*.3,.95)),...[-.12,.0,.11].map((x,i)=>tint(box(.007,.11,.007,x,.0,.204-abs(x)*.3),0x1e1611)),
   tint(lathe([[.120,.93],[.080,1.08],[.074,1.22]],18),spec.skin),...fur(56,a=>[sin(a)*.190,.985-.05*abs(sin(a)),cos(a)*.128],.140,.032,[0x2c2622,0x3d332b,0x1f1b19],{tall:SPAN.torso,droop:.9})]);
  return {head,body,width:1.10,foot:skinned(P.f_claw,spec.skin)};
 }
 if(id==='wolf'){
  const FUR=[0x4a433d,0x38322e,0x5d544a,0x2b2725],coat=(x,y,z)=>C(z>.05&&y<-.02?0x857866:0x4f4740,.84+.22*sin(x*120+y*60)*cos(z*90+y*70));
  // Skull, then a long muzzle with a separate jaw, half open.
  const crown=skull(40,30,[.098,.104,.104,.018],[[.040,.048,.080,.012,.026],[.060,.005,.070,.012,.030],[0,.030,.098,-.008,.022],[.066,-.050,.030,.014,.035]],y=>[y<0?1-.16*y*y:1,1],(x,y)=>[1,y>.06?0x46403a:0x554d45]);
  const snout=tube([[0,-.006,.050],[0,-.008,.120],[0,-.022,.182],[0,-.030,.222]],[.066,.050,.037,.030],coat,16,18).scale(1,.80,1),chin=tube([[0,-.050,.030],[0,-.078,.095],[0,-.100,.155],[0,-.104,.190]],[.046,.036,.024,.012],coat,14,14).scale(1.02,.92,1);
  const parts=[crown,snout,chin,at(new T.SphereGeometry(1,14,10).scale(.036,.020,.070),0,-.055,.120),ball(.019,0,-.014,.236,0x0d0b0b,1.15,.85,.9)];
  parts[3]=tint(parts[3],0x3b0b0a);parts.push(tint(at(new T.SphereGeometry(1,12,8).scale(.022,.007,.060),0,-.074,.135,.16),0x8e3a38));
  for(const s of [-1,1]){
   parts.push(glow(at(new T.SphereGeometry(1,12,8).scale(.0135,.0085,.008),0,0,0,0,s*.42,s*.34).translate(s*.046,.036,.106),new T.Color(2.9,1.35,.10)),ball(.0032,s*.0475,.036,.1150,DARK,.8,2,1,6),
    ball(1,s*.046,.053,.098,0x2c2724,.027,.010,.018),
    // Long canines, then a row of small teeth above and below.
    spike([s*.022,-.046,.205],[0,-1,.05],.046,.0075,BONE),spike([s*.016,-.084,.180],[0,1,.10],.036,.0062,BONE),
    ...[0,1,2,3].flatMap(i=>[spike([s*(.030+.004*i),-.044+.003*i,.178-.026*i],[0,-1,0],.020,.0055,BONE,1,5),spike([s*(.021+.004*i),-.079+.007*i,.158-.024*i],[0,1,0],.016,.0048,BONE,1,5)]),
    // Ears, torn on one side.
    ...[tint(at(new T.ConeGeometry(.040,s>0?.135:.105,10).scale(1,1,.42),0,.05,0,-.16,s*.35,-s*.30).translate(s*.066,.108,-.012),0x423b35),tint(at(new T.ConeGeometry(.026,s>0?.105:.080,10).scale(1,1,.30),0,.045,.010,-.16,s*.35,-s*.30).translate(s*.066,.106,-.006),0x7a5a4c)]);
  }
  const tuft=(x,y,z,way,l,r,i)=>parts.push(spike([x,y,z],way,l,r,FUR[i%4],1,4));
  for(let i=0;i<120;i++){ // the mane runs from the cheeks over the nape
   const a=.95+(i/120)*(2*PI-1.9),row=i%4,y=.075-row*.065+.02*hash(i),r=.094+.012*row;
   tuft(sin(a)*r,y,cos(a)*r*.98-.004,[sin(a)*.75+(hash(i+5)-.5)*.5,-.75,cos(a)*.65-.35],.085+.05*hash(i+2),.019,i);
  }
  for(let i=0;i<9;i++)tuft((hash(i)-.5)*.05,.118-.010*i,-.01-.012*i,[(hash(i+4)-.5)*.5,.55,-1],.08,.018,i+1);
  for(let i=0;i<14;i++){const s=i%2?1:-1;tuft(s*(.050+.02*hash(i)),-.062-.05*hash(i+2),.05-.05*hash(i+7),[s*.7,-1,.1],.07,.016,i+2)}
  const head=merge([lathe([[.076,-.24],[.070,-.15],[.074,-.06]],16),...parts].map((g,i)=>i?g:tint(g,0x3d3732)));
  const T1=SPAN.torso,pelt=[];
  for(let i=0;i<250;i++){ // thick on the shoulders and along the back, thin on the belly
   const a=i*2.399,back=.5-.5*cos(a),y=.98-.92*hash(i)*(.30+.70*back),shoulder=y>.72;if(!shoulder&&back<.35)continue;
   const w=(shoulder?.205:.172)-(y>.92?.05:0),d=shoulder?.140:.118;
   pelt.push(spike([sin(a)*w,y,cos(a)*d],[sin(a)*.55+(hash(i+1)-.5)*.5,-1,cos(a)*.55],.095+.06*hash(i+6),.024,FUR[i%4],T1,4));
  }
  const chest=mottled(P.f_torso_b.clone().scale(1.10,1,1.10),0x655a4f,.14);
  {const k=P.f_torso_b.attributes.color,c=chest.attributes.color;for(let i=0;i<c.count;i++){const q=k.getX(i);c.setXYZ(i,c.getX(i)*q,c.getY(i)*q,c.getZ(i)*q)}}
  const body=merge([chest,...pelt,...baldric(.222),...belt(.205),...Array.from({length:9},(_,i)=>{const a=(i-4)*.17;return spike([sin(a)*.150,.80-.10*cos(a),.140*cos(a)+.030],[sin(a)*.3,-1,.15],.060,.011,i%3?BONE:0x8b7d5c,T1,5)}),
   tube([[0,.02,-.11],[.03,-.10,-.19],[.06,-.34*.9,-.24],[.02,-.62*.9,-.25],[-.04,-.80*.9,-.30]].map(([x,y,z])=>[x,y*T1,z]),[.030,.044,.052,.040,.004],(x,y,z)=>C(0x453e38,.8+.3*hash(Math.round(y*90)+Math.round(x*40))),10,22,T1)]);
  const shaggy=(g,n,len,L,lo=.05)=>hairy(g,n,len,L,lo,0x574e46,FUR);
  return {head,body,width:1.10,arm:shaggy(P.f_arm_b,54,.070,SPAN.arm),fore:shaggy(P.f_fore_b,34,.060,SPAN.arm),thigh:shaggy(P.f_thigh.clone(),44,.075,SPAN.leg,.3),shin:shaggy(P.f_fore_b.clone().scale(1.30,1,1.30),70,.072,SPAN.leg),foot:skinned(P.f_claw,0x3c352f),white:true};
 }
 if(id==='wight'){
  // Nothing in the hood but two cold lights and the crown.
  const head=merge([tint(at(new T.SphereGeometry(1,26,18).scale(.100,.124,.118),0,-.012,-.008),0x040405),...sides(s=>[glow(at(new T.SphereGeometry(1,12,8).scale(.0150,.0062,.008),0,0,0,0,s*.3,s*.30).translate(s*.036,.008,.103),GHOST)]),
   tint(lathe([[.084,-.24],[.070,-.14],[.06,-.06]],16),0x060607),...(()=>{const g=P.shadeCrown.clone(),c=g.attributes.color=g.attributes.color.clone();for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*.16,c.getY(i)*.18,c.getZ(i)*.21);return [g]})()]);
  const body=merge([tint(P.f_torso_b,0x0c0c0e),...Array.from({length:22},(_,i)=>{const t=i/21*2-1;return at(new T.TorusGeometry(.013,.0036,5,10),t*.165,.90-.24*(1-t*t)*1.0,.175+.040*(1-t*t),i%2?PI/2:0,0,0).scale(1,1,1)}).map(g=>tint(g,0x7b8288)),ball(.026,0,.640,.222,0x7b8288,1,1/SPAN.torso,.4),glow(at(new T.SphereGeometry(.010,10,8).scale(1,1/SPAN.torso,.6),0,.640,.232),GHOST)]);
  return {head,body,width:1,bare:0x14151a,hand:0x3d4349};
 }
 if(id==='troll'){
  const SKIN=spec.skin,rock=(x,y,z)=>C(0x6a6c63,.72+.42*hash(Math.round(x*34)+Math.round(y*34)*7+Math.round(z*34)*13));
  // Small skull sunk between the shoulders: a shelf of brow, a blunt nose, a jaw wider than the crown.
  const face=skull(50,40,[.118,.122,.118,.006],[[0,.040,.112,.022,.030],[.040,.042,.104,.026,.024],[.078,.036,.072,.018,.028],[.046,.010,.108,-.024,.021],[0,.004,.122,.030,.018],[0,-.018,.130,.034,.018],[.020,-.022,.120,.018,.013],[.070,-.022,.078,.016,.030],[0,-.070,.100,.026,.040],[.055,-.088,.082,.046,.042],[0,-.118,.082,.040,.040],[.092,-.070,.030,.030,.036],[0,.110,.020,-.014,.050]],y=>[y<0?1+.12*-y:1-.10*y,1],(x,y,z)=>[(.80+.22*sin(x*70+y*50)*sin(z*64-y*31)),SKIN]);
  const mouth=at(new T.SphereGeometry(1,18,10).scale(.072,.0115,.040),0,-.071,.118);
  const head=merge([tint(lathe([[.170,-.235],[.140,-.16],[.118,-.08]],18),SKIN),face,tint(mouth,0x1c0705),
   ...sides(s=>[glow(at(new T.SphereGeometry(1,10,8).scale(.0105,.0075,.007),s*.044,.013,.117),new T.Color(2.6,1.5,.22)),tint(at(new T.SphereGeometry(1,10,8).scale(.009,.006,.007),s*.019,-.030,.166),DARK),
    spike([s*.048,-.074,.142],[s*.35,1,.30],s>0?.078:.040,.0165,0xa99a72,1,8),...[0,1].map(i=>spike([s*(.012+.018*i),-.078,.157-.004*i],[0,1,.1],.020,.0085,0x8b7c58,1,5)),
    // Ears like torn leather.
    tint(at(new T.ConeGeometry(.034,.105,8).scale(1,1,.38),0,.03,0,0,0,-s*1.25).translate(s*.130,.014,-.016),SKIN)]),
   // Moss and stone grow on the crown.
   ...Array.from({length:13},(_,i)=>{const a=i*2.4,r=.018+.078*Math.sqrt(i/13);return paint(facet(at(new T.IcosahedronGeometry(.022+.014*hash(i),0),sin(a)*r,.122-.35*r*r*9,cos(a)*r*.9-.025,hash(i)*3,a,0)),rock)}),
   tint(at(new T.TorusGeometry(.021,.0045,6,16),0,-.043,.160,.3),0x77746b)]);
  const belly=P.f_torso_b.clone().scale(1.36,1,1.42),p=belly.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=near(y-.27,.20)*max(0,z/.18),h=near(y-.90,.16)*max(0,-z/.16);p.setXYZ(i,x*(1+.06*k),y,z+k*.060-h*.055)}smooth(belly);
  const stones=Array.from({length:40},(_,i)=>{const a=PI+(hash(i)-.5)*3.0,y=.34+.66*hash(i+50),r=.030+.040*hash(i+20);return paint(facet(at(new T.IcosahedronGeometry(r,0).scale(1,1/SPAN.torso*.8,.7),sin(a)*.245*(y>.93?.80:1),y,cos(a)*(.175+.05*near(y-.88,.2)),hash(i+8)*.6,a,0)),rock)});
  const caps=sides(s=>[0,1,2].map(i=>paint(facet(at(new T.IcosahedronGeometry(.074-.012*i,1).scale(1,1.5,1),s*(.205+.030*i),.985-.075*i,-.035+.03*i,i,s*i,0)),rock))).flat();
  const links=Array.from({length:20},(_,i)=>{const t=i/19*2-1;return tint(at(new T.TorusGeometry(.0185,.0055,6,12).scale(1,1.4,1),t*.215,.93-.27*(1-t*t),.190+.045*(1-t*t),i%2?PI/2:.15),0x6d675e)});
  const body=merge([skinned(belly,SKIN),...stones,...caps,...links,...belt(.262,0x3a281c),...[-.14,.14].flatMap((x,i)=>shrunken(x,-.10,.220,1.15)),
   tint(at(new T.TorusGeometry(.150,.022,8,26).scale(1,1,1.5),0,1.0,.012,PI/2+.16),0x5d5750)]);
  const heavyFore=(()=>{const g=P.f_fore_b.clone(),q=g.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i),k=1+.34*T.MathUtils.smoothstep(y,.1,.75);q.setX(i,q.getX(i)*k);q.setZ(i,q.getZ(i)*k)}smooth(g);return merge([g,...Array.from({length:7},(_,i)=>paint(facet(at(new T.IcosahedronGeometry(.016+.010*hash(i),0).scale(1,1/SPAN.arm*.6,1),sin(2.4*i)*.045,.15+.09*i,cos(2.4*i)*.045)),()=>new T.Color(.9,.9,.9)))])})();
  return {head,body,width:1.36,fore:heavyFore,foot:skinned(P.f_claw.clone().scale(1.35,1.15,1.25),SKIN),fist:1.38};
 }
 const shaded=(g,c,w=1,d=w)=>{const q=skinned(g,c).scale(w,1,d);return q};
 const gut=(c,w,d,out)=>{const g=skinned(P.f_torso_b,c).scale(w,1,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=near(y-.26,.21)*max(0,z/.17);p.setXYZ(i,x*(1+.08*k),y,z+k*out)}return smooth(g)};
 /** Teeth along a curve: both(i) -> [x, y, z, up]. */
 const fangs=(n,f,l,r)=>Array.from({length:n},(_,i)=>{const [x,y,z,up]=f(i);return spike([x,y,z],[0,up,.12],l*(.7+.6*hash(i*3+1)),r,i%4?BONE:0x8b7c58,1,5)});
 if(id==='imp'){
  const SK=spec.skin,tone=(x,y,z)=>[.84+.20*sin(x*80+y*40)*sin(z*70-y*30),SK];
  const face=skull(46,36,[.132,.124,.122,.018],[[.052,.030,.104,-.022,.026],[.050,.066,.094,.018,.022],[.084,-.010,.082,.018,.028],[0,.006,.122,.016,.016],[0,-.060,.104,-.010,.030],[.040,-.060,.098,-.010,.026],[0,-.100,.084,.022,.030]],y=>[y<0?1-.24*y*y:1,1],tone);
  const grin=t=>{const x=(t-.5)*.150;return [x,-.058+2.6*x*x,.122-2.4*x*x]};
  const head=merge([tint(lathe([[.070,-.24],[.050,-.14],[.056,-.07]],16),SK),face,...Array.from({length:13},(_,i)=>{const [x,y,z]=grin(i/12);return ball(.0165,x,y,z-.008,0x1a0403,1,.9,.6,8)}),
   ...fangs(12,i=>{const [x,y,z]=grin((i+.5)/12);return [x,y+.012,z+.002,-1]},.024,.0060),...fangs(11,i=>{const [x,y,z]=grin((i+1)/12);return [x,y-.013,z+.002,1]},.021,.0055),
   ...sides(s=>[glow(at(new T.SphereGeometry(1,12,8).scale(.0200,.0155,.010),0,0,0,0,s*.4,s*.35).translate(s*.050,.032,.104),new T.Color(3.1,2.1,.25)),ball(.0060,s*.050,.031,.1145,DARK,.7,1.6,.6,8),
    tint(at(new T.ConeGeometry(.036,.190,9).scale(1,1,.36),0,.085,0,-.35,0,-s*1.15).translate(s*.118,.028,-.010),0x8a2c20),
    tube([[s*.062,.110,.045],[s*.088,.165,.050],[s*.082,.205,.074]],[.020,.014,.001],0x5a4a38,9,12)]),
   ...Array.from({length:12},(_,i)=>spike([(hash(i)-.5)*.05,.142-.006*i,.03-.014*i],[(hash(i+4)-.5)*.8,.9,-.9],.085,.010,i%2?0x1b1210:0x35201a,1,4))]);
  const body=merge([shaded(P.f_torso_b,SK,.86),...belt(.158),...shrunken(.085,-.06,.140,.62),...baldric(.166),
   ...Array.from({length:9},(_,i)=>{const a=(i-4)*.20;return spike([sin(a)*.118,.86-.06*cos(a),.100*cos(a)+.018],[sin(a)*.3,-1,.15],.050,.009,i%2?BONE:0x8b7d5c,SPAN.torso,5)}),
   tube([[0,.03,-.09],[.02,-.10,-.17],[.07,-.17,-.25],[.13,-.10,-.30],[.14,0,-.31]],[.019,.014,.011,.009,.006],SK,8,22,SPAN.torso),spike([.14,.01,-.31],[0,1,0],.060,.021,0x4a1a14,SPAN.torso,4)]);
  return {head,body,width:.88,foot:shaded(P.f_claw,SK,.95),legs:SK};
 }
 if(id==='goat'){
  const HAIR=[0x5b3a29,0x3f281d,0x6f4b35,0x2d1d16],SK=spec.skin,coat=(x,y,z)=>C(z>.09&&y<-.04?0x8d6f58:0x67473a,.82+.24*sin(x*110+y*55)*cos(z*80+y*60));
  const crown=skull(40,30,[.092,.108,.104,.018],[[.046,.040,.082,.016,.024],[0,.062,.084,.014,.036],[.062,-.020,.060,.008,.030]],y=>[y<0?1-.20*y*y:1,1],(x,y)=>[1,0x67473a]);
  const nose=tube([[0,.024,.050],[0,.008,.112],[0,-.030,.168],[0,-.056,.194]],[.066,.052,.041,.033],coat,18,18).scale(.92,1,1),jaw=tube([[0,-.050,.030],[0,-.082,.090],[0,-.104,.142],[0,-.106,.168]],[.044,.036,.028,.014],coat,14,14);
  const ramHorn=s=>{const N=26,pts=Array.from({length:N},(_,i)=>{const t=i/(N-1),a=-.5+t*5.0,r=.095-.050*t;return [s*(.070+.018*i/5+.085*t),.070+.005-sin(a+2.0)*-r*.9,-.030-cos(a+2.0)*r]});return tube(pts,[.036,.034,.029,.022,.013,.002],(x,y,z)=>C(0x8a7757,.55+.42*abs(sin((x+y*1.7+z*1.3)*95))),12,70)};
  const head=merge([tint(lathe([[.090,-.24],[.076,-.15],[.074,-.06]],16),0x5a3d30),crown,nose,jaw,...sides(s=>[ramHorn(s),glow(at(new T.SphereGeometry(1,12,8).scale(.0140,.0095,.008),0,0,0,0,s*.6,0).translate(s*.054,.036,.098),new T.Color(3.0,1.7,.15)),tint(at(box(.015,.0042,.005),0,0,0,0,s*.6,0).translate(s*.0575,.036,.1055),DARK),
    ball(1,s*.056,.058,.088,0x3a251b,.026,.011,.018),ball(.0075,s*.016,-.046,.222,DARK,1,1.2,.7,8),
    tint(at(new T.ConeGeometry(.026,.130,8).scale(1,1,.40),0,.06,0,0,0,-s*1.85).translate(s*.095,.018,-.005),0x5b3a29)]),
   ...fangs(7,i=>[(i-3)*.0085,-.090,.170-.001*(i-3)**2,1],.016,.0045),tint(at(new T.SphereGeometry(1,12,8).scale(.030,.012,.055),0,-.074,.130,.35),0x2d0807),
   ...Array.from({length:26},(_,i)=>spike([(hash(i)-.5)*.060,-.108-.006*hash(i+3),.150-.085*hash(i+7)],[(hash(i+2)-.5)*.4,-1,.15],.105+.05*hash(i+9),.011,HAIR[i%4],1,4)),
   ...Array.from({length:44},(_,i)=>{const a=PI+(i/43-.5)*3.6,row=i%3;return spike([sin(a)*(.088+.014*row),.055-.065*row,cos(a)*(.090+.014*row)],[sin(a)*.6,-1,cos(a)*.5],.095,.019,HAIR[i%4],1,4)})]);
  const body=merge([shaded(P.f_torso_b,SK,1.12),...belt(.212),...baldric(.222),...[-.12,.12].flatMap(x=>shrunken(x,-.09,.190,.95)),
   // Painted in blood, as their shamans do.
   ...[[-.055,.70,.5],[.055,.70,-.5],[0,.58,0]].map(([x,y,r])=>tint(at(box(.014,.17,.006),0,0,0,0,0,r).translate(x,y,.172-.25*x*x*10),0x6d1410)),
   ...Array.from({length:120},(_,i)=>{const a=PI+(hash(i)-.5)*4.2,y=.70+.30*hash(i+60);return spike([sin(a)*.205*(y>.93?.82:1),y,cos(a)*.142],[sin(a)*.55,-1,cos(a)*.55],.105+.05*hash(i+6),.024,HAIR[i%4],SPAN.torso,4)})]);
  const hoof=merge([...sides(s=>[tint(at(new T.ConeGeometry(.036,.125,10).scale(.80,1,1),0,0,0,PI/2).translate(s*.024,-.022,.066),0x1b1512),ball(1,s*.022,-.014,.010,0x1b1512,.030,.033,.044)]),...Array.from({length:16},(_,i)=>{const a=i*.4;return spike([sin(a)*.040,.050,cos(a)*.040],[sin(a)*.5,-1,cos(a)*.5],.085,.016,HAIR[i%4],1,4)})]);
  return {head,body,width:1.12,thigh:hairy(P.f_thigh.clone(),54,.080,SPAN.leg,.05,0x54392c,HAIR),shin:hairy(P.f_fore_b.clone().scale(1.26,1,1.26),80,.078,SPAN.leg,.05,0x54392c,HAIR),foot:hoof};
 }
 if(id==='butcher'){
  const SK=spec.skin,stitch=(a,b,n,lift,tall=1)=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n,p=a.map((v,k)=>v+(b[k]-v)*t),r=Math.atan2(-(b[0]-a[0]),b[1]-a[1]);return tint(at(box(.026,.0042/tall,.006),0,0,0,0,0,r).translate(p[0],p[1],p[2]+lift),0x1b100c)});
  // A mask sewn from several faces, and a mouth that does not fit it.
  const patch=(x,y,z,a)=>{const k=sin(x*21+1.1)+sin(y*26+x*9)>.35;return [.84+.16*sin(x*60+y*33)*sin(z*44),k?0xb08c78:y>.045?0x8c6a58:SK]};
  const face=skull(46,38,[.112,.128,.114,.006],[[.044,.018,.100,-.020,.024],[.046,.050,.092,.014,.026],[0,-.004,.116,.018,.018],[.080,-.060,.050,.026,.040],[0,-.104,.078,.032,.042],[.046,-.100,.070,.026,.040]],y=>[y<0?1+.16*-y:1,1],patch);
  const head=merge([tint(lathe([[.172,-.245],[.146,-.17],[.118,-.08]],18),SK),face,
   ...sides(s=>[ball(1,s*.045,.015,.088,0x120606,.027,.021,.014),glow(at(new T.SphereGeometry(.0085,10,8),s*.045,.014,.101),s>0?new T.Color(2.6,2.3,1.5):new T.Color(2.8,.5,.15)),spike([s*.062,-.083,.108],[s*.35,1,.15],.058,.0120,BONE,1,7)]),
   tint(at(new T.SphereGeometry(1,16,8).scale(.066,.015,.030),0,-.072,.098),0x1e0504),...fangs(9,i=>[(i-4)*.0135,-.082+.0006*(i-4)**2,.122-.0010*(i-4)**2,1],.024,.0066),...fangs(8,i=>[(i-3.5)*.0135,-.061,.123-.0010*(i-3.5)**2,-1],.020,.0060),
   ...stitch([-.075,.085,.072],[-.004,-.020,.126],8,.008),...stitch([.020,.118,.058],[.090,.030,.062],6,.010),...stitch([.080,-.010,.076],[.058,-.110,.084],6,.012),
   tint(at(new T.TorusGeometry(.020,.0042,6,16),0,-.040,.136,.25),0x77746b),
   ...[-1,0,1].map(i=>tint(at(new T.CylinderGeometry(.006,.006,.060,7),.045*i,.128-.012*i*i,.020,.25,0,-.35*i),0x6d6a62))]);
  const flesh=gut(SK,1.30,1.36,.062),bib=(()=>{const g=new T.PlaneGeometry(.30,.72,14,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i)*(1-.35*T.MathUtils.smoothstep(y,0,.36)),y+.42,0)}return press(paint(g,(x,y)=>sin(x*31+y*13)*sin(y*19-x*11)>.28?C(0x4a0d0a):C(0x7a5a46,.85+.2*sin(x*90))),flesh,.007)})();
  const hook=(x,y,z)=>[tint(at(new T.CylinderGeometry(.0035,.0035,.16,6),x,y+.15,z),0x6d675e),tube([[x,y,z],[x,y-.05,z+.006],[x+.022,y-.075,z+.008],[x+.040,y-.050,z+.008],[x+.038,y-.02,z+.008]],[.0065,.0065,.005,.001],0x8b867d,7,16)];
  const body=merge([flesh,bib,...belt(.262,0x2b1a12),...hook(-.155,-.02,.205),...hook(.165,-.02,.195),...sides(s=>[tube([[s*.085,.76,.190],[s*.13,.92,.150],[s*.11,1.02,.020],[s*.05,.90,-.170]],[.012,.012,.012],0x2b1a12,7,20)]),
   ...stitch([-.19,.58,.120],[-.12,.20,.235],9,.006,SPAN.torso),...stitch([.20,.66,.085],[.17,.30,.190],8,.006,SPAN.torso),tint(at(new T.TorusGeometry(.150,.020,8,26).scale(1,1,1.5),0,1.0,.012,PI/2+.16),0x4a3a30)]);
  return {head,body,width:1.32,fist:1.30,legs:0x3a2a22};
 }
 if(id==='fiend'){
  const SK=spec.skin,HIDE=(x,y,z)=>{const k=sin(x*38+y*17)*sin(z*41-y*23);return [.78+.30*k,k>.55?0x2a0e0c:SK]},LAVA=new T.Color(3.3,.62,.05);
  const face=skull(50,40,[.108,.126,.114,.008],[[.046,.016,.102,-.026,.024],[.044,.050,.098,.030,.022],[0,.040,.112,.016,.020],[.078,-.012,.072,.024,.026],[0,-.010,.116,.018,.016],[0,-.062,.104,-.012,.030],[0,-.112,.080,.036,.032],[.050,-.100,.070,.030,.034]],y=>[y<0?1-.04*y*y:1,1],HIDE);
  const horn=s=>tube([[s*.062,.082,.030],[s*.135,.120,.010],[s*.205,.170,-.005],[s*.235,.255,.020],[s*.205,.335,.070],[s*.150,.375,.115]],[.040,.037,.031,.024,.014,.001],(x,y)=>C(0x3a2c26,.55+.5*abs(sin(y*120+abs(x)*60))).lerp(C(0xa08a68),T.MathUtils.smoothstep(y,.24,.37)),12,52);
  const head=merge([tint(lathe([[.112,-.245],[.106,-.17],[.096,-.08]],18),SK),face,...sides(s=>[horn(s),tube([[s*.078,-.060,.050],[s*.122,-.082,.066],[s*.140,-.060,.105]],[.018,.012,.001],0x8a7757,8,14),spike([s*.100,.030,-.005],[s,.35,-.5],.100,.018,0x6a5644,1,7),
    glow(at(new T.SphereGeometry(1,12,8).scale(.0190,.0085,.009),0,0,0,0,s*.4,s*.42).translate(s*.046,.018,.101),new T.Color(3.6,1.5,.10)),ball(.0070,s*.016,-.030,.131,DARK,1,1,.8,8),
    ...fangs(1,()=>[s*.038,-.056,.117,-1],.052,.0085)]),
   glow(at(new T.SphereGeometry(1,16,8).scale(.056,.0120,.028),0,-.069,.096),LAVA),...fangs(9,i=>[(i-4)*.0118,-.057,.121-.0009*(i-4)**2,-1],.022,.0056),...fangs(8,i=>[(i-3.5)*.0122,-.082,.119-.0009*(i-3.5)**2,1],.022,.0056),
   ...Array.from({length:5},(_,i)=>spike([0,.134-.018*i,.030-.038*i],[0,1,-.35-.3*i],.060,.013,0x5a4636,1,6)),...[-2,-1,0,1,2].map(i=>spike([i*.022,-.128+.003*i*i,.088-.004*i*i],[i*.12,-1,.35],.055,.011,0x6a5644,1,6))]);
  const flesh=(()=>{const g=paint(P.f_torso_b.clone().scale(1.24,1,1.24),(x,y,z)=>{const [k,c]=HIDE(x,y*.5,z);return C(c,k)}),o=P.f_torso_b.attributes.color,c=g.attributes.color;for(let i=0;i<c.count;i++){const q=o.getX(i);c.setXYZ(i,c.getX(i)*q,c.getY(i)*q,c.getZ(i)*q)}return g})();
  // The hide has burst; what is under it still burns.
  const crack=pts=>{const g=tube(pts.map(([x,y])=>[x,y*SPAN.torso,0]),[.0015,.0055,.0045,.001],0xffffff,6,pts.length*6,SPAN.torso).scale(1,1,.6);return glow(press(g,flesh,0),LAVA)};
  const cracks=[[[0,.88],[.014,.76],[-.010,.66],[.010,.54],[-.006,.40],[.008,.26]],...sides(s=>[[[s*.010,.72],[s*.050,.76],[s*.085,.72],[s*.130,.78]],[[s*.008,.58],[s*.045,.55],[s*.080,.60],[s*.120,.55]],[[s*.008,.42],[s*.040,.38],[s*.075,.42],[s*.105,.36]]])].map(crack);
  const body=merge([flesh,...cracks,...belt(.232,0x1c1210),...shrunken(0,.045,.215,.85),
   ...Array.from({length:7},(_,i)=>spike([0,.97-.13*i,-.150-.012*sin(i)],[0,.55,-1],.185-.016*i,.026,i%2?0x8a7757:0x6a5644,SPAN.torso,7)),
   ...sides(s=>[0,1,2].map(i=>spike([s*(.150+.050*i),.985-.050*i,-.035],[s*(.35+.35*i),1,-.25],.190-.040*i,.030-.004*i,i%2?0x8a7757:0x6a5644,SPAN.torso,7))).flat(),
   tube([[0,.04,-.13],[.02,-.18,-.24],[.05,-.44,-.34],[.10,-.60,-.46],[.14,-.58,-.60],[.13,-.46,-.68]],[.062,.050,.038,.028,.018,.010],(x,y,z)=>C(...HIDE(x,y,z).reverse()),12,40,SPAN.torso),...[0,1,2].map(i=>spike([.02+.04*i,-.14-.17*i,-.265-.085*i],[0,.7,-1],.085-.014*i,.016,0x6a5644,SPAN.torso,6))]);
  const limb=(g,w)=>paint(g.clone().scale(w,1,w),(x,y,z)=>{const [k,c]=HIDE(x*1.4,y*.4,z*1.4);return C(c,k*.95)});
  const spurred=(g,w,L)=>merge([limb(g,w),...[0,1,2].map(i=>spike([0,.20+.24*i,-.046*w],[0,-.6,-1],.085-.014*i,.015,0x6a5644,L,6))]);
  return {head,body,width:1.24,arm:limb(P.f_arm_b,1.05),fore:spurred(P.f_fore_b,1.12,SPAN.arm),thigh:limb(P.f_thigh,1.04),shin:spurred(P.f_fore_b,1.34,SPAN.leg),foot:shaded(P.f_claw.clone().scale(1.20,1.1,1.22),SK),white:true,fist:1.22,hand:0x3a1512};
 }
 // The tyrant is all iron; what burns inside shows through the slits.
 return {head:merge([tint(at(new T.SphereGeometry(1,20,14).scale(.10,.12,.10),0,-.01,-.01),0x0b0808),...sides(s=>[glow(at(box(.064,.0125,.012),0,0,0,0,s*.42,s*.24).translate(s*.048,.021,.176),EMBER)])]),width:1.08,bare:0x17110f,hand:0x1a1414,
  body:merge([tint(P.f_torso_b.clone().scale(1.04,1,1.04),0x150f0f),...belt(.196,0x1c1213),...fur(70,a=>[sin(a)*.215,.955-.05*abs(sin(a)),cos(a)*.145],.150,.034,[0x1d1819,0x2b2324,0x131011],{tall:SPAN.torso,droop:.8}),paint(new T.OctahedronGeometry(.022).scale(1,1/SPAN.torso,.6).translate(0,.93,.170),()=>EMBER)])};
}
