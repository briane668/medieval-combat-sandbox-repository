import * as T from 'three';
// Twelve real suits of armour, from mail to the last full plate, in the order of their years. Most plates come from castle/armour.js and harness.js; the helms of the early ones, the surcoat,
// shoulders that move with the arm, gauntlets and round shoes are made here. Looks only: every suit protects alike.
const {sin,cos,abs,max,min,PI,atan2,hypot,exp}=Math,bump=(v,c,w)=>exp(-(((v-c)/w)**2)),DARK=0x0c0a09,GILT=0xc79a45;
export function suitParts({merge,at,tint,box,paint},P){
 const W=new T.Color(1,1,1),shade=k=>new T.Color(k,k,k),gilt=new T.Color(GILT);
 const form=(R,n,move,color,a0=0,a1=PI*2)=>{const g=new T.LatheGeometry(R.map(([r,y])=>new T.Vector2(r,y)),n,a0,a1),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],q=color?color(...v):W;c.push(q.r,q.g,q.b);if(move)p.setXYZ(i,...move(...v))}g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g};
 const lames=(y0,y1,r0,r1,n,step=.007)=>Array.from({length:n},(_,i)=>{const t=i/n,u=(i+1)/n;return [[r0+(r1-r0)*t,y0+(y1-y0)*t],[r0+(r1-r0)*u+step,y0+(y1-y0)*u]]}).flat();
 // The lower edge of every lame catches the light, the one tucked under it is dark.
 const edge=(r0,r1,y0,y1,step=.007)=>(x,y,z)=>y<y0-1e-3||y>y1+1e-3?W:shade(hypot(x,z)<r0+(r1-r0)*(y-y0)/(y1-y0)+step/2?.40:1.06);
 const nail=(x,y,z,c=GILT,r=.0075)=>tint(at(new T.SphereGeometry(r,6,4),x,y,z),c);
 // 1066: an iron cap with a brow band and a bar down the nose.
 const nasal=merge([form([[.136,.018],[.138,.03],[.134,.07],[.118,.115],[.088,.150],[.046,.172],[.001,.178]],20,(x,y,z)=>[x,y+.010*bump(x,0,.014)*(y>.06),z*1.05]),
  tint(at(new T.CylinderGeometry(.142,.142,.030,20,1,true),0,.030,0).scale(1,1,1.05),0x9a8a66),box(.026,.125,.012,0,-.024,.150),box(.040,.022,.012,0,-.080,.150),
  ...Array.from({length:10},(_,i)=>nail(sin((i+.5)/10*PI*2)*.143,.030,cos((i+.5)/10*PI*2)*.151))]);
 // 1240: the great helm, a barrel with a cross of brass over sight and nose.
 const great=merge([form([[.118,-.215],[.136,-.185],[.146,-.10],[.149,.02],[.150,.045],[.142,.050],[.134,.125],[.128,.138],[.07,.150],[.001,.153]],20,(x,y,z)=>[x,y-(y<-.15?.035*max(0,z/.14)**3:0),z*1.06+.014*bump(x,0,.03)*(z>0)],(x,y)=>y>.046&&y<.055?shade(.5):W),
  tint(box(.024,.30,.012,0,-.045,.170),GILT),...[-1,1].flatMap(s=>[tint(at(box(.118,.030,.012),0,0,0,0,s*.42,0).translate(s*.064,.028,.150),GILT),tint(at(box(.088,.011,.014),0,0,0,0,s*.42,0).translate(s*.066,.028,.152),DARK),
   ...Array.from({length:9},(_,i)=>{const a=s*(.24+.16*(i%3)),y=-.035-.028*(i/3|0);return nail(sin(a)*.147,y,cos(a)*.158,DARK,.0065)})])]);
 // Linen over the mail: it hangs from a belt and falls in folds, open in front for the stride.
 const surcoat=merge([form([[.172,-.02],[.166,.10],[.170,.28],[.186,.50],[.200,.66],[.202,.78],[.188,.88],[.135,.985]],24,(x,y,z)=>{const a=atan2(x,z),k=1+.022*sin(a*9+y*5)*(1-bump(y,.10,.1));return [x*k,y,z*k*.80]}),
  tint(at(new T.CylinderGeometry(.172,.176,.055,20),0,.085,0).scale(1,1,.82),0x4a2c18),tint(box(.045,.060,.016,.02,.085,.146),GILT),tint(box(.030,.20,.010,.055,-.01,.150),0x4a2c18)]);
 const folds=(R,n,deep)=>form(R,n,(x,y,z)=>{const a=atan2(x,z),r=hypot(x,z),k=1+deep*y*sin(a*10+1.2)+.05*y*sin(a*3),gap=bump(a,0,.10)*min(1,y*2);return [x*k*(1+gap*.1),y-(y>.9?.02*sin(a*7):0),z*k*.84-gap*.02*r]});
 const tabard=folds([[.160,-.06],[.178,.18],[.205,.50],[.232,.80],[.246,1]],48,.055);
 // A long tunic under the mail.
 const tunic=folds([[.150,0],[.176,.30],[.208,.65],[.236,1]],40,.05);
 // Velvet with iron plates riveted inside.
 const velvet=P.coat.clone();{const c=velvet.attributes.color;for(let i=0;i<c.count;i++){const r=c.getX(i),g=c.getY(i),b=c.getZ(i);if(abs(r-g)<.004&&abs(g-b)<.004)c.setXYZ(i,r*.30,g*.035,b*.045)}}
 const plackart=tint(folds([[.158,-.02],[.176,.35],[.196,.8],[.200,1]],36,.03),0x7a1c24);
 // Shoulders sit on the arm, so that they follow when it is raised. y runs down the arm.
 const spaudler=merge([form([[.001,-.235],[.040,-.215],[.068,-.150],[.082,-.050],[.084,.030],...lames(.04,.46,.082,.062,5)],18,(x,y,z)=>[x*1.02,y,z*1.10],edge(.082,.062,.04,.46)),...[0,1,2].map(i=>nail(0,.12+i*.11,.094-i*.006))]);
 const pauldron=merge([form([[.001,-.290],[.050,-.268],[.084,-.190],[.100,-.070],[.103,.060],[.106,.075],...lames(.085,.52,.092,.066,5,.008)],20,(x,y,z)=>{const r=.012*bump(y,-.02,.03)+.010*bump(y,-.14,.03),n=hypot(x,z)||1;return [x+x/n*r,y,(z+z/n*r)*1.12]},(x,y,z)=>abs(y-.075)<.002?gilt:edge(.092,.066,.085,.52,.008)(x,y,z)),...[-.5,0,.5].map(a=>nail(sin(a)*.108,.045,cos(a)*.121))]);
 // Closes the gap between helm and breastplate when the trunk bends.
 const gorget=form([[.112,-.235],[.104,-.205],[.108,-.200],[.098,-.160],[.102,-.155],[.098,-.105]],20,(x,y,z)=>[x,y,z*1.02-.006],(x,y)=>y<-.23?gilt:abs(y+.205)<.002||abs(y+.16)<.002?shade(.4):W);
 // The bell of the gauntlet on the forearm, and plates over the back of the fist.
 const gauntlet=form([[.060,.52],[.066,.50],[.064,.53],[.046,.78],[.040,.90],[.046,1.0]],16,null,(x,y)=>y<.525?gilt:W);
 const knuckles=s=>{const g=merge([at(new T.SphereGeometry(1,12,8).scale(.022,.040,.050),.021,-.006,0),...[-1.5,-.5,.5,1.5].map(k=>at(new T.SphereGeometry(1,8,6).scale(.016,.013,.0115),.020,.027,k*.0205)),...[0,1,2].map(i=>at(new T.CylinderGeometry(.034+i*.002,.036+i*.002,.014,12,1,true).scale(.9,1,1.05),.004,-.030-i*.012,0))]);return s?g:g.rotateY(PI)};
 // Broad square-toed shoes of the 1520s.
 const lam=lames(-.09,.10,.050,.050,6,.004),bear=at(form([...lam,[.054,.125],[.050,.160],[.030,.180],[.001,.184]],14,(x,y,z)=>[x*(1+.22*max(0,(y-.05)/.13)),y,z*(.84-.9*max(0,y-.06))],edge(.050,.050,-.09,.10,.004)),0,-.006,.02,PI/2),heel=g=>merge([g,at(new T.SphereGeometry(1,12,8).scale(.046,.044,.046),0,-.004,-.042)]);
 const fluted=(g,n,d,y0,y1)=>{g=g.clone();const p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<y0||y>y1)continue;const a=atan2(x,z),r=hypot(x,z)||1,w=cos(a*n)*d;p.setX(i,x+x/r*w);p.setZ(i,z+z/r*w);const t=sin(a*n)*.5;q.setX(i,q.getX(i)+cos(a)*t);q.setZ(i,q.getZ(i)-sin(a)*t)}g.normalizeNormals();return g};
 // Skirts stay tight at the belt and open at the hem: one shape for the stride, one for the width.
 const hem=g=>{g=g.clone();const p=g.attributes.position,z=[],x=[];for(let i=0;i<p.count;i++){const y=max(0,p.getY(i)),k=y,hips=T.MathUtils.smoothstep(y,0,.30)*(1-.35*y);z.push(0,0,p.getZ(i)*k);x.push(p.getX(i)*hips,0,p.getZ(i)*hips*.5)}g.morphAttributes.position=[new T.Float32BufferAttribute(z,3),new T.Float32BufferAttribute(x,3)];g.morphTargetsRelative=true;return g};
 // Red feathers, one pale among them.
 const ostrich=P.ostrich.clone();{const c=ostrich.attributes.color=ostrich.attributes.color.clone();for(let i=0;i<c.count;i++){const r=c.getX(i),g=c.getY(i),b=c.getZ(i);if(b>r*1.5)c.setXYZ(i,b*1.25,b*.05,b*.04);else if(g<r*.6)c.setXYZ(i,r*.85,r*.05,r*.035)}}
 return {ostrich,gorget,mskirt:hem(P.mskirt),fauld:hem(P.fauld),nasal,great,surcoat,tabard:hem(tabard),tunic:hem(tunic),velvet,plackart:hem(plackart),spaudler,pauldron,gauntlet,knucklesL:knuckles(1),knucklesR:knuckles(0),bear:heel(bear),sabaton:heel(P.sabaton),gthigh:fluted(P.rthigh,8,.0035,.05,.85)};
}
// place: where a part sits. 'bone' i->j, 'on' a joint (turned with the body), 'hip' hangs from the belt, 'elbow'/'knee' follow the fold.
const on=(key,i,kind,o={})=>({key,i,j:i,kind,single:true,...o}),seg=(key,i,j,kind,scale=1,o={})=>({key,i,j,kind,scale,...o}),hip=(key,kind,scale=1,long=.66)=>({key,i:0,j:0,kind,scale,place:'hip',long});
const both=f=>[0,1].flatMap(f),arms=(kind,a,b=a)=>both(s=>[seg(a[0],3+s,5+s,kind,a[1]),seg(b[0],5+s,7+s,kind,b[1])]);
const mailArms=both(s=>[seg('mlimb',3+s,5+s,'mail',1.10),seg('mlimb',5+s,7+s,'mail',1.06)]),mailLegs=both(s=>[seg('mlimb',9+s,11+s,'mail',1.48),seg('mlimb',11+s,13+s,'mail',1.24)]);
const plateArms=k=>both(s=>[seg('rarm',3+s,5+s,k,1.14),seg('rfore',5+s,7+s,k,1.04),on('couter',5+s,k,{place:'elbow'})]),plateLegs=(k,thigh='rthigh')=>both(s=>[seg(thigh,9+s,11+s,k,1.14),seg('rshin',11+s,13+s,k,1.20),on('poleyn',11+s,k,{place:'knee',scale:1.10})]);
const fists=k=>both(s=>[seg('gauntlet',5+s,7+s,k,1.04),on(s?'knucklesR':'knucklesL',7+s,k,{hand:true})]),shoes=(key,k)=>both(s=>[on(key,13+s,k)]);
/** cloth: colour of what is worn beneath. bare: parts of the plain man that are replaced. steel: tint of the plates. */
export const SUITS=[
 {id:'norman',year:1066,name:'諾曼鎖子甲',lore:'鐵環編成的長甲，配護鼻盔。板甲出現之前，騎士就是這樣上戰場。',cloth:0x6a3a26,steel:0xa4a6a2,parts:[on('nasal',2,'steel'),on('aventail',2,'mail'),seg('mtorso',0,1,'mail',1.15),hip('mskirt','mail',1.09,.92),hip('tunic','wool',.96,1.14),...both(s=>[seg('mlimb',3+s,5+s,'mail',1.12)])]},
 {id:'crusader',year:1240,name:'十字軍罩袍',lore:'全身鎖子甲外罩白布十字袍，防日曬也擋雨。桶形大盔只留十字窄縫。',cloth:0x4b4a46,steel:0xb0b2ae,parts:[on('great',2,'steel'),on('aventail',2,'mail'),seg('surcoat',0,1,'cross'),hip('tabard','linen',1.07,1.22),seg('mtorso',0,1,'mail',1.05),...mailArms,...mailLegs]},
 {id:'brigandine',year:1400,name:'鉚釘布面甲',lore:'天鵝絨底下鉚著一片片鐵板，四肢已換成板甲。尖嘴面盔讓槍尖滑開。',cloth:0x35302c,steel:0xb2b6b6,parts:[on('visored',2,'steel'),on('aventail',2,'mail'),seg('velvet',0,1,'velvet',1.07),hip('plackart','velvet',1.06,.56),hip('mskirt','mail',1.0,.74),...both(s=>[seg('mlimb',3+s,5+s,'mail',1.08),seg('spaudler',3+s,5+s,'steel',.92)]),...plateArms('steel'),...plateLegs('steel'),...shoes('sabaton','steel')]},
 {id:'gothic',year:1480,name:'哥德板甲',lore:'德意志工坊的修長線條。扇形脊紋、長尾薩萊盔與尖頭鐵靴。',cloth:0x2f3a33,steel:0xc2c8ca,parts:[on('sallet',2,'steel'),seg('gothic',0,1,'steel',1),hip('fauld','steel',1.06,.64),...both(s=>[seg('tasset',9+s,11+s,'steel',1.18),seg('spaudler',3+s,5+s,'steel')]),...plateArms('steel'),...plateLegs('steel','gthigh'),...fists('steel'),...shoes('sabaton','steel')]},
 {id:'plate',year:1520,name:'全身板甲',lore:'十六世紀初的成熟全身甲。閉面盔、分層護肩，重量平均掛在全身。',cloth:0x3a5166,steel:0xb4b8b6,parts:[on('armet',2,'steel'),on('gorget',2,'steel'),seg('cuirass',0,1,'steel'),hip('fauld','steel',1.06,.64),...both(s=>[seg('tasset',9+s,11+s,'steel',1.20),seg('pauldron',3+s,5+s,'steel')]),...plateArms('steel'),...plateLegs('steel'),...fists('steel'),...shoes('bear','steel')]},
 {id:'black',year:1560,name:'黑金羽飾甲',lore:'發藍黑鋼鑲金邊，盔後插鴕鳥羽。閱兵與宮廷用的華麗甲。',cloth:0x5a1416,steel:0x34363b,parts:[on('armet',2,'black'),on('gorget',2,'black'),on('ostrich',2,'plume'),seg('gothic',0,1,'black'),hip('fauld','black',1.06,.64),...both(s=>[seg('tasset',9+s,11+s,'black',1.20),seg('pauldron',3+s,5+s,'black')]),...plateArms('black'),...plateLegs('black','gthigh'),...fists('black'),...shoes('bear','black')]},
 {id:'white',year:1410,name:'早期白甲',cloth:0x3d3630,steel:0xbfc3c4,lore:'第一代從頭包到腳的板甲。表面光滑沒有罩袍，圓面大盔直接落在肩上，腋下掛兩片圓護盤，腰下是六層環形甲裙。',
  parts:[on('greatBascinet',2,'steel'),seg('globe',0,1,'steel'),hip('hoops','steel',1.06,.69),hip('mskirt','mail',.84,.80),...both(s=>[seg('spaudler',3+s,5+s,'steel',1.04)]),...plateArms('steel'),...plateLegs('steel'),...fists('steel'),...shoes('sabaton','steel')]},
 {id:'milan',year:1450,name:'米蘭圓甲',cloth:0x4a2420,steel:0xc4c6c4,lore:'義大利工坊的圓潤線條，讓刀刃滑開。T 形開口的巴布塔盔。左肩不持武器，護肩做得更大更厚。',
  parts:[on('barbuta',2,'steel'),seg('milan',0,1,'steel'),hip('fauld','steel',1.10,.60),hip('mskirt','mail',.95,.76),...both(s=>[seg('tassetWide',9+s,11+s,'steel',1.16)]),seg('gardbrace',3,5,'steel',1.08),seg('pauldron',4,6,'steel'),...plateArms('steel'),...plateLegs('steel'),...fists('steel'),...shoes('sabaton','steel')]},
 {id:'joust',year:1485,name:'蛙嘴比武甲',cloth:0x23304a,steel:0xb6babb,lore:'馬上比武專用。蛙嘴盔只在前傾時看得見，抬頭就是一面鋼牆。左肩鎖上加厚護板，右胸有槍托架。',
  parts:[on('frogHelm',2,'steel'),seg('joust',0,1,'steel'),hip('hoops','steel',1.10,.66),...both(s=>[seg('tassetWide',9+s,11+s,'steel',1.16)]),seg('gardbrace',3,5,'steel',1.04),seg('spaudler',4,6,'steel',1.08),...plateArms('steel'),...plateLegs('steel'),...fists('steel'),...shoes('sabaton','steel')]},
 {id:'maximilian',year:1515,name:'馬克西米利安稜紋甲',cloth:0x4a3a22,steel:0xc2c4c0,lore:'全身敲出細密稜紋，模仿打褶的衣料，薄鋼板因此更硬。風箱式面甲配寬頭鐵鞋。',
  parts:[on('bellows',2,'steel'),on('gorget',2,'steel'),seg('maxplate',0,1,'steel'),hip('hoops','steel',1.06,.58),...both(s=>[seg('tassetWide',9+s,11+s,'steel',1.16),seg('flutedShoulder',3+s,5+s,'steel'),seg('rarm',3+s,5+s,'steel',1.14),seg('rfore',5+s,7+s,'steel',1.04),on('couter',5+s,'steel',{place:'elbow'}),seg('flutedThigh',9+s,11+s,'steel',1.14),seg('flutedShin',11+s,13+s,'steel',1.20),on('poleyn',11+s,'steel',{place:'knee',scale:1.10}),on('flutedShoe',13+s,'steel')]),...fists('steel')]},
 {id:'greenwich',year:1585,name:'格林威治鎏金甲',cloth:0x3a1f1a,steel:0x5e4638,lore:'英格蘭宮廷工坊的作品。赤褐色發藍鋼面，鑲上一條條蝕刻鎏金帶。高脊頭盔，胸甲往下收成尖腹。',
  parts:[on('gildedHelm',2,'black'),on('gorget',2,'black'),seg('gildedPlate',0,1,'black'),hip('fauld','black',1.12,.60),...both(s=>[seg('tassetWide',9+s,11+s,'black',1.18),seg('giltShoulder',3+s,5+s,'black'),seg('giltArm',3+s,5+s,'black',1.14),seg('giltFore',5+s,7+s,'black',1.04),on('couter',5+s,'black',{place:'elbow'}),seg('giltThigh',9+s,11+s,'black',1.14),seg('giltShin',11+s,13+s,'black',1.20),on('poleyn',11+s,'black',{place:'knee',scale:1.10})]),...fists('black'),...shoes('sabaton','black')]},
 {id:'cuirassier',year:1600,name:'骷髏面胸甲騎兵甲',cloth:0x2a2320,steel:0x62666b,lore:'最後一代重裝騎兵甲。薩伏依式頭盔把面甲打成骷髏臉，龍蝦尾般的長腿甲蓋到膝蓋，小腿改穿皮靴。',
  parts:[on('deathHelm',2,'black'),on('gorget',2,'black'),seg('blackPlate',0,1,'black'),hip('fauld','black',1.12,.52),...both(s=>[seg('pauldron',3+s,5+s,'black',1.04),seg('lobster',9+s,11+s,'black',1.20),on('poleyn',11+s,'black',{place:'knee',scale:1.14}),seg('boot',11+s,13+s,'leather',1.14)]),...plateArms('black'),...fists('black')]}
];
SUITS.sort((a,b)=>a.year-b.year);
export const suitOf=id=>SUITS.find(s=>s.id===id)??SUITS.find(s=>s.id==='plate');
