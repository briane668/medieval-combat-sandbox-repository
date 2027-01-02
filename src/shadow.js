import * as T from 'three';
import {skull} from './castle/figure.js';
import {forge,SPAN,hash} from './forge.js';
import {EMBER,GHOST} from './regalia.js';
import {smooth} from './brute.js';
// The host of the shadow: what these creatures wear and how they are shaped. Numbers and tactics are in monsters.js.
// All of them keep the human skeleton, so wounds, severed limbs and falls work as for everybody else.
const {sin,cos,abs,max,min,PI,hypot,exp}=Math,near=(a,s)=>exp(-a*a/(s*s));
const on=(key,i,kind,o={})=>({key,i,j:i,kind,single:true,...o}),seg=(key,i,j,kind,scale=1,o={})=>({key,i,j,kind,scale,...o}),hip=(key,kind,scale,long,o={})=>({key,i:0,j:0,kind,scale,place:'hip',long,...o}),pair=f=>[0,1].flatMap(f);
const BONE=0xc8b893,DARK=0x0a0807;
export const SHADOW={
 warorc:{steel:0x6b665f,mail:0x57534d,parts:[on('jawHelm',2,'steel'),on('aventail',2,'mail'),seg('warplate',0,1,'steel',1.05),hip('mskirt','mail',1.14,.80),hip('tabard','wool',1.06,1.0),
  ...pair(s=>[seg('warShoulder',3+s,5+s,'steel'),seg('rfore',5+s,7+s,'steel',1.16),seg('mlimb',3+s,5+s,'mail',1.28),seg('rshin',11+s,13+s,'steel',1.26)])]},
 wolf:{steel:0x6b665f,parts:[hip('tunic','leather',1.04,.62,{color:0x4a3626}),...pair(s=>[seg('wrapBracer',5+s,7+s,'leather',1.16)])]},
 wight:{steel:0x545b62,parts:[on('f_hood',2,'wool'),seg('robe',0,1,'wool',1.02),hip('robeSkirt','wool',1.03,1.74),seg('ragTop',0,1,'wool',1.02,{color:0x131417}),hip('ragLow','wool',1.03,1.70,{color:0x131417}),
  ...pair(s=>[seg('spaudler',3+s,5+s,'steel',1.04),seg('sleeve',5+s,7+s,'wool',1.04),on('sabaton',13+s,'steel')])]},
 troll:{steel:0x6d675e,parts:[hip('tunic','leather',1.44,.78,{color:0x4b3727}),seg('rfore',6,8,'steel',1.62)]},
 tyrant:{steel:0x33353b,mail:0x45454a,parts:[on('tyrantHelm',2,'black',{scale:1.04}),on('aventail',2,'mail'),seg('thornplate',0,1,'black',1.08),hip('fauld','black',1.14,.66),hip('tabard','wool',1.12,1.20),seg('ragTop',0,1,'wool',1.08,{color:0x1c1112}),hip('ragLow','wool',1.10,1.70,{color:0x1c1112}),
  ...pair(s=>[seg('tasset',9+s,11+s,'black',1.26),seg('thornShoulder',3+s,5+s,'black',1.16),seg('rarm',3+s,5+s,'black',1.24),seg('rfore',5+s,7+s,'black',1.14),on('thornElbow',5+s,'black',{place:'elbow',scale:1.1}),seg('gthigh',9+s,11+s,'black',1.22),seg('rshin',11+s,13+s,'black',1.28),on('thornKnee',11+s,'black',{place:'knee',scale:1.16}),seg('gauntlet',5+s,7+s,'black',1.10),on(s?'knucklesR':'knucklesL',7+s,'black',{hand:true}),on('sabaton',13+s,'black')])]}
};
/** @returns {head, body, width, and what else differs from the orc: arm, fore, foot} */
export function sculptShadow(spec,P,H){
 const {merge,at,tint,box,paint,lathe}=H,{ball,spike,tube,facet,fur,slab}=forge(H),sides=f=>[-1,1].flatMap(f),glow=(g,c)=>paint(g,()=>c);
 const C=(h,k=1)=>new T.Color(h).multiplyScalar(k),{id}=spec;
 const mottled=(g,c,deep=.2)=>paint(g,(x,y,z)=>C(c,1-deep+deep*sin(71*x+33*y+57*z)*cos(83*y-24*z)));
 /** Recolour something that already has light and shade in its vertex colours. Eyes stay. */
 const stain=(g,r,gr,b)=>{g=g.clone();const c=g.attributes.color=g.attributes.color.clone();for(let i=0;i<c.count;i++)if(c.getX(i)<1.5)c.setXYZ(i,c.getX(i)*r,c.getY(i)*gr,c.getZ(i)*b);return g};
 const skinned=(g,c)=>{const q=g.clone(),a=q.attributes.color=q.attributes.color.clone(),k=C(c);for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*k.r,a.getY(i)*k.g,a.getZ(i)*k.b);return q};
 const baldric=(r,tilt=1)=>Array.from({length:27},(_,i)=>{const t=i/26,x=(t-.5)*r*1.48*tilt;return tint(at(box(.048,.054,.018),x,.12+.83*t,r*(.88-.22*(2*t-1)**2),0,x/r,-.33*tilt),i===14?0x77746b:0x3d281b)});
 const belt=(w,c=0x34231b)=>[tint(lathe([[w,.0],[w+.004,.06],[w,.122]],26).scale(1,1,.88),c),tint(box(.074,.110,.022,0,.062,w*.88),0x77746b),tint(box(.046,.066,.026,0,.062,w*.88),0x241710)];
 const shrunken=(x,y,z,k=1)=>[ball(.040*k,x,y,z,0xb3a47e,.92,1.05/SPAN.torso,1),tint(box(.040*k,.030*k/SPAN.torso,.036*k,x,y-.080*k,z+.010*k),0x9a8b67),...sides(s=>[ball(.0125*k,x+s*.016*k,y,z+.034*k,DARK,1,1/SPAN.torso,.7,8)])];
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
  const shaggy=(g,n,len,L,lo=.05)=>merge([mottled(g,0x574e46,.16),...Array.from({length:n},(_,i)=>{const a=i*2.399,y=lo+(.92-lo)*(i/n),r=.050-.010*y;return spike([sin(a)*r,y,cos(a)*r],[sin(a)*.5,1,cos(a)*.5],len*(.7+.6*hash(i)),.015,FUR[i%4],L,4)})]);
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
 // The tyrant is all iron; what burns inside shows through the slits.
 return {head:merge([tint(at(new T.SphereGeometry(1,20,14).scale(.10,.12,.10),0,-.01,-.01),0x0b0808),...sides(s=>[glow(at(box(.064,.0125,.012),0,0,0,0,s*.42,s*.24).translate(s*.048,.021,.176),EMBER)])]),width:1.08,bare:0x17110f,hand:0x1a1414,
  body:merge([tint(P.f_torso_b.clone().scale(1.04,1,1.04),0x150f0f),...belt(.196,0x1c1213),...fur(70,a=>[sin(a)*.215,.955-.05*abs(sin(a)),cos(a)*.145],.150,.034,[0x1d1819,0x2b2324,0x131011],{tall:SPAN.torso,droop:.8}),paint(new T.OctahedronGeometry(.022).scale(1,1/SPAN.torso,.6).translate(0,.93,.170),()=>EMBER)])};
}
