import * as T from 'three';
import {forge,SPAN,hash,mixAt} from './forge.js';
// The gear of the two sides. The free peoples wear bright steel, leaves, mountain bronze and grey wool;
// the shadow wears blackened iron and rags. Looks only, like every other suit: see suits.js.
// Helmets stay round on top, horns and crowns are the mark of the enemy.
const {sin,cos,abs,max,min,PI,atan2,hypot,exp}=Math;
const near=(a,s)=>exp(-a*a/(s*s));
const GILT=0xd0a24c,DARK=0x0b0a09,IRON=0x6d7074,BRONZE=0xd0924a,LEATHER=0x5a3b24;
/** Brighter than 1.5 is light, not paint: surface.js leaves it alone. */
export const EMBER=new T.Color(3.4,.72,.07),GHOST=new T.Color(1.7,2.5,2.9);

export function regaliaParts(H,P){
 const {merge,at,tint,box,paint}=H,{form,facet,slab,ball,spike,tube,press,fur,shade}=forge(H);
 const {torso,arm,leg}=SPAN,sides=f=>[-1,1].flatMap(f),glow=(g,c)=>paint(g,()=>c);
 const ring=(r,y,h,c,sz=1,n=28)=>tint(at(new T.CylinderGeometry(r,r,h,n,1,true),0,y,0).scale(1,1,sz),c);
 const star=(n,r0,r1,tall=1)=>Array.from({length:n*2},(_,i)=>{const a=i/n*PI,r=i%2?r1:i%4?r0*.68:r0;return [sin(a)*r,cos(a)*r/tall]});
 const lames=(y0,y1,r0,r1,n,step=.008)=>Array.from({length:n},(_,i)=>{const t=i/n,u=(i+1)/n;return [[r0+(r1-r0)*t,y0+(y1-y0)*t],[r0+(r1-r0)*u+step,y0+(y1-y0)*u]]}).flat();
 const edge=(r0,r1,y0,y1,step=.008)=>(x,y,z)=>y<y0-1e-3||y>y1+1e-3?shade(1):shade(hypot(x,z)<r0+(r1-r0)*(y-y0)/(y1-y0)+step/2?.4:1.06);
 /** Skirts open with the stride, see hem() in suits.js. */
 const hem=g=>{const p=g.attributes.position,z=[],x=[];for(let i=0;i<p.count;i++){const y=max(0,p.getY(i)),h=T.MathUtils.smoothstep(y,0,.3)*(1-.35*y);z.push(0,0,p.getZ(i)*y);x.push(p.getX(i)*h,0,p.getZ(i)*h*.5)}g.morphAttributes.position=[new T.Float32BufferAttribute(z,3),new T.Float32BufferAttribute(x,3)];g.morphTargetsRelative=true;return g};
 const rag=(a,y,deep)=>y>.86?deep*(.5*sin(a*9+1)+.35*sin(a*23)+.25*sin(a*5+2)):0;

 // ---- Cloaks ---- one piece hangs from the shoulders, the other from the hips, so that both bend with the body.
 const cloak=(deep,torn)=>{
  const fold=(a,y)=>1+deep*y*sin(a*13+1)+.03*sin(a*7);
  const top=form([[.118,1.03],[.172,.97],[.206,.88],[.214,.70],[.208,.42],[.204,.15],[.206,-.16]],40,(x,y,z)=>{const a=atan2(x,z),k=fold(a,.35-.25*y);return [x*k*1.04,y,z*k*.92-.012]},(x,y)=>shade(y>1?.7:1),PI*.56,PI*.88);
  const low=form([[.196,-.02],[.212,.25],[.236,.55],[.262,.82],[.278,1]],48,(x,y,z)=>{const a=atan2(x,z),k=fold(a,y);return [x*k*1.02,y+rag(a,y,torn),z*k*.93-.014]},(x,y,z)=>shade(1-.25*max(0,y-.75)),PI*.58,PI*.84);
  return [top,hem(low)];
 };
 const [cloakTop,cloakLow]=cloak(.045,0),[ragTop,ragLow]=cloak(.07,.13);

 // ---- I. Morning Star, the king's own guard ----
 const dome=form([[.139,.010],[.141,.04],[.134,.083],[.115,.126],[.083,.158],[.043,.177],[.001,.182]],28,(x,y,z)=>[x,y+.010*near(x,.012)*(y>.06),z*1.06]);
 const feather=(s,i)=>{
  const long=.255-.030*i,g=new T.SphereGeometry(1,10,10).scale(.0065,long/2,.021-.0015*i).translate(0,long/2,0),p=g.attributes.position;
  for(let j=0;j<p.count;j++){const t=p.getY(j)/long;p.setZ(j,p.getZ(j)-.055*t*t)}
  g.computeVertexNormals();
  return paint(at(g,0,0,0,-.10-.27*i,0,-s*(.20+.035*i)).translate(s*.150,.030-.012*i,.022-.014*i),(x,y,z)=>new T.Color(i%2?0xd9dee2:0xf4f2ea));
 };
 const wingHelm=merge([dome,ring(.144,.026,.030,GILT,1.06),
  form([[.139,.016],[.147,-.05],[.166,-.125],[.169,-.128]],20,(x,y,z)=>[x,y,z*1.07],(x,y)=>y<-.12?new T.Color(GILT):shade(1),PI-1.25,2.5),
  ...sides(s=>[form([[.140,.014],[.139,-.045],[.131,-.095],[.117,-.118]],10,(x,y,z)=>[x,y,z*1.05],(x,y)=>y<-.11?new T.Color(GILT):shade(1),s>0?.74:-1.62,.88),
   ball(.027,s*.147,.022,.022,GILT,.5,1,1),...[4,3,2,1,0].map(i=>feather(s,i))]),
  tint(at(slab([[-.011,.045],[.011,.045],[.014,-.045],[0,-.066],[-.014,-.045]],.010,GILT),0,0,.155),GILT),
  at(slab(star(4,.034,.009),.008,GILT),0,.066,.149,-.25)]);
 const flash=slab(star(8,.071,.017,torso),.006,GILT).translate(0,.735,0);
 const dawnplate=merge([P.cuirass,press(flash,P.cuirass,.004),
  ...sides(s=>[press(tube([[s*.018,.40,0],[s*.065,.475,0],[s*.120,.60,0]],[.004,.006,.002],GILT,6,14,1).scale(1,1,.5),P.cuirass,.001)])]);
 const dawnShoulder=merge([P.pauldron,...sides(s=>[tint(at(new T.TorusGeometry(.096,.005,6,24).scale(1,1.12,1),0,.075+s*.0,0,PI/2),GILT)]),at(slab(star(4,.034,.010,arm),.007,GILT),0,-.06,.130)]);

 // ---- II. Silver Leaf, wardens of the wood ---- small ribbed leaves, each row over the next.
 const torsoR=mixAt([[-.05,.172],[.1,.163],[.3,.167],[.5,.183],[.7,.200],[.85,.202],[.94,.172],[1,.112]]);
 const leaf=(w,h,color)=>{const g=new T.ConeGeometry(w,h,4,1,true).rotateY(PI/4).rotateX(PI).scale(1.35,1,.34);return facet(tint(g,color))};
 const LEAF=[0x9db09b,0xb9c6b4,0x869c86,0xaab8a0];
 const leaves=(rows,cols,ring2,w,h,flat,lean)=>Array.from({length:rows},(_,r)=>Array.from({length:cols},(_,i)=>{
  const a=(i+r%2/2)/cols*PI*2,[R,y]=ring2(r);
  return at(leaf(w,h,LEAF[(r*3+i*7)%4]),0,0,0,lean,a,0).translate(sin(a)*R,y,cos(a)*R*flat);
 })).flat();
 const leafCoat=merge([form([[.168,-.06],[.160,.1],[.163,.3],[.178,.5],[.194,.7],[.196,.85],[.166,.94],[.104,1.02]],28,(x,y,z)=>[x,y,z*.79],()=>new T.Color(0x66785c)),
  ...leaves(9,20,r=>{const y=.055+r*.098;return [torsoR(y)+.004,y]},.026,.205,.80,-.07),
  form([[.118,.99],[.090,1.05],[.078,1.13],[.081,1.15]],24,(x,y,z)=>[x,y,z*.98],(x,y)=>y>1.12?new T.Color(GILT):new T.Color(0xa9b9a6)),
  ring(.173,.045,.085,0x5d4226,.80),tint(at(slab([[0,.075],[.034,.0],[0,-.075],[-.034,0]],.012,GILT),0,.045,.145),GILT),
  ...sides(s=>[tube([[s*.030,.97,.100],[s*.075,.90,.142],[s*.105,.80,.158]],[.007,.006,.002],GILT,6,10)])]);
 const leafSkirt=hem(merge([form([[.160,0],[.184,.3],[.214,.65],[.236,.93]],36,(x,y,z)=>[x,y,z*.85],()=>new T.Color(0x66785c)),...leaves(5,22,r=>[.240-.016*r,.90-r*.18],.030,.30,.85,.18)]));
 const leafHelm=merge([form([[.136,-.015],[.139,.03],[.134,.08],[.114,.126],[.082,.158],[.042,.176],[.001,.181]],28,(x,y,z)=>[x,y-(z>0?0:.085*(z/.14)**2*max(0,1-y/.05)),z*1.07],(x,y)=>shade(.94+.06*sin(y*90))),
  // A low fin from brow to nape, and a leaf that guards the nose.
  tint(slab([[.158,.030],[.150,.100],[.105,.172],[.035,.205],[-.045,.203],[-.125,.160],[-.182,.085],[-.150,.060],[-.10,.135],[0,.170],[.095,.140],[.138,.060]],.010,GILT).rotateY(-PI/2),GILT),
  ...sides(s=>[tint(at(slab([[0,.030],[.040,.018],[.052,-.045],[.018,-.128],[-.018,-.070],[-.030,0]],.008,0xc4cec0).rotateY(s*PI/2),s*.137,0,.040),0xc4cec0),
   tube([[s*.018,.040,.150],[s*.070,.062,.128],[s*.118,.060,.082],[s*.150,.085,.0],[s*.152,.135,-.075]],[.006,.007,.007,.006,.001],GILT,6,20)]),
  at(slab([[0,.058],[.017,.022],[.008,-.030],[0,-.060],[-.008,-.030],[-.017,.022]],.009,GILT),0,0,.151)]);
 const leafShoulder=merge([0,1,2].flatMap(i=>[form([[.001,-.25+i*.24],[.045-.003*i,-.225+i*.24],[.078-.005*i,-.13+i*.24],[.089-.006*i,.03+i*.24],[.092-.006*i,.16+i*.24]],18,(x,y,z)=>{const a=atan2(x,z);return [x*1.04,y+(y>.1+i*.24?.10*abs(cos(a*1.5)):0),z*1.10]},(x,y)=>y>.14+i*.24?new T.Color(GILT):new T.Color(LEAF[(i+1)%4]).multiplyScalar(1.1))]).reverse());
 const leafBracer=merge([form([[.056,.16],[.060,.19],[.056,.5],[.045,.86],[.049,.92]],18,(x,y,z)=>[x,y+(y<.2?.09*cos(atan2(x,z)*2):0),z],(x,y)=>y<.18||y>.9?new T.Color(GILT):new T.Color(0xa9b9a6)),...[0,1].map(k=>tube(Array.from({length:9},(_,i)=>{const a=i*.75+k*PI,r=.061-.0016*i;return [sin(a)*r,(.24+i*.075)*arm,cos(a)*r]}),[.002,.003,.002],GILT,5,30,arm))]);
 const leafGreave=merge([form([[.060,.02],[.066,.07],[.067,.28],[.056,.60],[.049,.88],[.055,.97]],18,(x,y,z)=>[x,y-(y<.05&&z>0?.10*(z/.06):0),z*(z<0?1.1:1.02)+near(x,.014)*(z>0?.010:0)],(x,y)=>y<.03||y>.95?new T.Color(GILT):new T.Color(0xa9b9a6)),...[0,1,2].map(i=>tint(at(slab([[0,-.085],[.024,0],[0,.085],[-.024,0]],.006,GILT),0,.24+i*.19,.079-i*.007),GILT))]);

 // ---- III. Hearth of the Mountain ---- cut like stone: eight sides, heavy bands, runes.
 const rune=(k,w,h)=>[[[0,-1,0,1],[0,1,1,.3],[0,.2,1,-.4]],[[-.8,-1,-.8,1],[.8,-1,.8,1],[-.8,.5,.8,-.4]],[[0,-1,0,1],[-1,.4,0,1],[1,.4,0,1]],[[-.7,-1,.7,0],[.7,0,-.7,1]],[[0,-1,0,1],[-.9,.1,.9,.7]]][k%5].map(([a,b,c,d])=>{const x=(c-a)*w,y=(d-b)*h,l=hypot(x,y);return at(box(.0055,l,.006),0,0,0,0,0,atan2(-x,y)).translate((a+c)/2*w,(b+d)/2*h,0)});
 const stone=(R,sz,c)=>facet(form(R,8,(x,y,z)=>[x,y,z*sz],c).rotateY(PI/8));
 const holdHelm=merge([stone([[.150,-.075],[.152,.02],[.149,.075],[.128,.125],[.085,.160],[.001,.170]],1.04),
  stone([[.160,.020],[.166,.030],[.166,.066],[.158,.076]],1.04,()=>new T.Color(BRONZE)),
  ...Array.from({length:3},(_,i)=>rune(i+1,.011,.014).map(g=>tint(g.translate((i-1)*.046,.048,.164),DARK))).flat(),
  tint(box(.030,.155,.030,0,.125,.075),BRONZE),tint(at(box(.030,.032,.16),0,.172,-.01),BRONZE),tint(at(box(.030,.14,.030),0,.105,-.125,.35),BRONZE),
  ...sides(s=>[tint(at(new T.TorusGeometry(.030,.0085,6,8).scale(1.15,.9,1),s*.037,.008,.137,0,s*.25),BRONZE),tint(at(box(.072,.125,.016),0,0,0,0,s*.78).translate(s*.092,-.083,.103),0xb4b0a6),tint(at(box(.050,.014,.020),0,0,0,0,s*.78).translate(s*.094,-.050,.108),BRONZE)]),
  tint(box(.022,.085,.018,0,-.020,.153),BRONZE)]);
 // Three braids with rings of gold. Hair, not iron: a part of its own.
 const braid=(x,z,l,r)=>Array.from({length:Math.round(l/.014)},(_,i,)=>{const t=i*.014/l,k=r*(1-.45*t);return ball(k,x*(1-.1*t)+(i%2?.35:-.35)*k,-.105-i*.014,z+.012*sin(t*3),i%2?0x6b3517:0x54280f,.92,1.05,.92,8)}).concat([tint(at(new T.CylinderGeometry(r*.95,r*.9,.022,10),x,-.105-l*.72,z+.010),GILT)]);
 const beard=merge([ball(.060,0,-.098,.074,0x5a2c12,1.25,.62,.62),...braid(0,.128,.24,.026),...braid(.052,.112,.17,.021),...braid(-.052,.112,.17,.021),...sides(s=>[tube([[s*.006,-.047,.128],[s*.040,-.060,.126],[s*.066,-.098,.110],[s*.072,-.135,.112]],[.011,.013,.010,.002],0x6b3517,7,12)])]);
 const holdPlate=(()=>{
  const body=stone([[.176,-.06],[.170,.07],[.176,.30],[.198,.52],[.212,.72],[.208,.86],[.165,.97],[.110,1.02]],.84,(x,y)=>shade(.95));
  const band=(y0,y1,r,c)=>stone([[r-.004,y0],[r+.008,y0+.012],[r+.008,y1-.012],[r-.004,y1]],.84,()=>new T.Color(c));
  const list=[body,band(.38,.50,.196,BRONZE),band(-.01,.10,.178,0x6b4526),band(.90,.96,.178,BRONZE)];
  for(let i=0;i<7;i++)for(const g of rune(i,.010,.040))list.push(tint(g.translate((i-3)*.0285,.44,.170),DARK));
  list.push(tint(box(.085,.120,.020,0,.045,.155),BRONZE),tint(box(.050,.070,.026,0,.045,.155),DARK));
  // Hammer over the heart of the mountain.
  for(const g of [box(.100,.085,.012,0,.765,0),box(.022,.235,.012,0,.640,0)])list.push(press(tint(g,GILT),body,.002));
  return merge(list);
 })();
 const holdShoulder=merge([0,1,2].map(i=>facet(form([[.001,-.34+i*.26],[.085-.008*i,-.27+i*.26],[.108-.010*i,-.10+i*.26],[.110-.010*i,.10+i*.26]],6,(x,y,z)=>[x*1.02,y,z*1.14],(x,y)=>y>.08+i*.26?new T.Color(BRONZE):shade(1)))).reverse().concat([...rune(2,.016,.060)].map(g=>tint(g.translate(0,-.02,.114),GILT))));
 const holdBracer=facet(form([[.058,.10],[.068,.13],[.066,.30],[.072,.31],[.072,.42],[.064,.43],[.054,.84],[.060,.90]],8,null,(x,y)=>y>.305&&y<.425||y<.12?new T.Color(BRONZE):shade(1)));
 const holdGreave=facet(form([[.066,-.06],[.076,.0],[.073,.24],[.078,.25],[.078,.34],[.070,.35],[.056,.84],[.064,.96]],8,(x,y,z)=>[x,y,z*1.05],(x,y)=>y>.245&&y<.345||y>.9?new T.Color(BRONZE):shade(1)));
 const ruff=merge(fur(64,(a)=>[sin(a)*.150,1.02-.05*abs(sin(a)),cos(a)*.108],.120,.026,[0x6c5237,0x8a6d49,0x4d3a28],{tall:torso,droop:1.3}));

 // ---- IV. Grey Ranger ----
 const jerkin=merge([form([[.166,-.06],[.160,.1],[.160,.3],[.176,.5],[.192,.7],[.194,.85],[.166,.94],[.108,1.0]],32,(x,y,z)=>[x,y,z*.79],(x,y,z)=>{const a=atan2(x,z),c=new T.Color(LEATHER).multiplyScalar(1.25),seam=near(abs(a)-.62,.02)+near(abs(a)-2.1,.02)+near(y-.335,.006);return c.multiplyScalar(1-.6*min(1,seam))}),
  ring(.170,.06,.085,0x2e1d12,.81),tint(box(.050,.085,.014,0,.06,.143),0xb9a679),
  ...Array.from({length:6},(_,i)=>sides(s=>[tint(at(box(.046,.012,.007),0,0,0,0,0,s*.75).translate(0,.36+i*.085,.139+.012*sin(i*.55)),0x1f140d)])).flat()]);
 const brooch=merge([at(slab(star(6,.030,.012),.008,0xe6e9ea),.052,-.150,.118,-.2)]);
 const wrapBracer=merge([form([[.053,.10],[.058,.13],[.055,.45],[.045,.86],[.049,.90]],16,null,(x,y)=>new T.Color(LEATHER).multiplyScalar(y<.12||y>.88?.55:1.15)),...[.24,.44,.64].map((y,i)=>tint(at(new T.CylinderGeometry(.0575-i*.004,.0565-i*.004,.055,16,1,true),0,y,0),0x2b1b11))]);

 // ---- V. Thorn, the armour of the enemy ----
 const visor=(R)=>form(R,28,(x,y,z)=>{const a=atan2(x,z);return [x,y-(z>0?.030*max(0,cos(a))**4*(y<-.08):0),z*1.04+.026*max(0,cos(a))**6*near(y+.03,.10)]});
 const horn=(s)=>tube([[s*.118,.075,.030],[s*.185,.105,.030],[s*.228,.175,.030],[s*.218,.262,.055],[s*.175,.325,.095]],[.030,.027,.021,.013,.001],(x,y)=>new T.Color(0x8b7a61).multiplyScalar(.45+.5*T.MathUtils.smoothstep(y,.09,.30)+.1*sin(y*260)),10,26);
 const slits=(c,z=.168)=>sides(s=>[glow(at(box(.060,.011,.012),0,0,0,0,s*.42,s*.24).translate(s*.046,.020,z-.012),c)]);
 const thornHelm=merge([visor([[.112,-.170],[.131,-.140],[.143,-.07],[.146,.02],[.142,.075],[.124,.122],[.086,.155],[.001,.170]]),
  ...slits(new T.Color(.004,.003,.003)),tint(slab([[-.017,.12],[.017,.12],[.011,-.005],[0,-.05],[-.011,-.005]],.022,0x8d9096).translate(0,.01,.156),0x8d9096),
  ...sides(s=>[horn(s),ball(.034,s*.126,.072,.030,0x5b5e63,.7,1,1),...[0,1,2,3].map(i=>tint(at(box(.006,.060,.010),0,0,0,0,s*.3).translate(s*(.020+i*.019),-.082+.004*i,.166-.008*i),DARK))]),
  ...[-2,-1,0,1,2].map(i=>spike([.046*i,.128-.006*i*i,.088-.012*i*i],[i*.28,1,.35],.065,.012,0x8d9096))]);
 const ribs=[0,1,2,3].flatMap(i=>sides(s=>[press(tube([[s*.010,.44+i*.105,0],[s*.065,.475+i*.105,0],[s*.120,.43+i*.110,0]],[.0075,.0085,.002],0xaab0b6,6,12).scale(1,1,.9),P.cuirass,.001)]));
 const thornplate=merge([P.cuirass,...ribs,press(tint(box(.018,.62,.012,0,.57,0).toNonIndexed(),0xaab0b6),P.cuirass,.001)]);
 const thornShoulder=merge([P.pauldron,...[[-.9,.055,.115],[0,.035,.155],[.9,.055,.115]].map(([t,y,l])=>spike([.0,y-.32,t*.055],[.0,-1,t*.9],l,.017,0x9a9fa5,arm)),...[-.7,0,.7].flatMap(t=>sides(s=>[spike([s*cos(t)*.100,.02,sin(t)*.105],[s*cos(t),-.45,sin(t)],.085,.014,0x9a9fa5,arm)]))]);
 const thornElbow=merge([P.couter,spike([0,0,.050],[0,.15,1],.105,.019,0x9a9fa5)]);
 const thornKnee=merge([P.poleyn,spike([0,.012,.066],[0,.35,1],.070,.016,0x9a9fa5)]);

 const tatter=P.tabard.clone();
 {const p=tatter.attributes.position,c=tatter.attributes.color=tatter.attributes.color.clone();for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<=.9)continue;const t=rag(atan2(p.getX(i),p.getZ(i)),y,.16);p.setY(i,y+t);c.setXYZ(i,.45+t,.42+t,.40+t)}}

 // ---- VI. Shade ---- an empty hood under a crown.
 const robe=merge([form([[.178,-.08],[.168,.08],[.172,.30],[.190,.52],[.204,.72],[.204,.86],[.168,.96],[.106,1.04]],44,(x,y,z)=>{const a=atan2(x,z),k=1+.030*sin(a*11+y*4)*(1-near(y-.08,.07));return [x*k,y,z*k*.82]},(x,y,z)=>shade(.85+.2*sin(atan2(x,z)*11+y*4))),
  form([[.108,1.03],[.190,.95],[.228,.84],[.238,.70],[.240,.60]],54,(x,y,z)=>{const a=atan2(x,z),k=1+.035*sin(a*9);return [x*k,y-(y<.65?.10*abs(sin(a*4.5))+.05*sin(a*11):0),z*k*.88]},(x,y)=>shade(.72+.3*(1-y)))]);
 const robeSkirt=hem(form([[.170,-.03],[.190,.22],[.218,.5],[.244,.78],[.262,1]],60,(x,y,z)=>{const a=atan2(x,z),k=1+.055*y*sin(a*12);return [x*k,y+rag(a,y,.12),z*k*.87]},(x,y)=>shade(1-.35*max(0,y-.7))));
 const sleeve=form([[.060,-.06],[.066,.10],[.076,.45],[.094,.80],[.104,1]],30,(x,y,z)=>{const a=atan2(x,z),k=1+.05*y*sin(a*7);return [x*k,y+(y>.9?.09*sin(a*6)+.07*sin(a*13):0),z*k]},(x,y)=>shade(1-.3*y));
 const ironCrown=(r,long,c,lean=.10)=>[ring(r,.066,.030,c,1.06),ring(r+.003,.052,.006,0x9aa0a6,1.06),...Array.from({length:9},(_,i)=>{const a=(i-4)/9*PI*2,f=.62+.38*cos(a);return spike([sin(a)*r,.072,cos(a)*r*1.06],[sin(a)*lean,1,cos(a)*lean],long*f,.015,c,1,4)})];
 const shadeCrown=merge(ironCrown(.150,.150,0xa4a9ae));
 const veil=merge([tint(at(new T.SphereGeometry(1,24,16).scale(.100,.124,.116),0,-.008,-.008),0x050506)]);
 const talons=s=>merge([s?P.knucklesL:P.knucklesR,...[-1.5,-.5,.5,1.5].map(k=>spike([(s?1:-1)*.030,.020,k*.0205],[(s?1:-1)*.8,-.9,0],.045,.0075,0xb8bcc0))]);

 // ---- The great enemy's crown ---- seven blades of iron, fire behind the eyes.
 const tyrantHelm=merge([visor([[.120,-.205],[.138,-.160],[.149,-.08],[.152,.02],[.149,.080],[.128,.128],[.086,.158],[.001,.170]]),
  tint(slab([[-.020,.13],[.020,.13],[.012,0],[0,-.16],[-.012,0]],.026,0x9aa0a6).translate(0,0,.166),0x9aa0a6),
  ...sides(s=>[...[0,1,2,3,4].map(i=>spike([s*(.022+.018*i),-.075-.004*i,.166-.007*i],[s*.1,-1,.15],.060-.005*i,.0068,0xb9bdc2)),
   tint(slab([[0,.03],[.070,.095],[.050,-.03],[.075,-.15],[.010,-.10]],.012,0x7f8388).rotateY(-s*1.25).translate(s*.140,0,.030),0x7f8388)]),
  ring(.157,.070,.034,0x8a8e94,1.05),
  ...Array.from({length:7},(_,i)=>{const a=(i-3)*.46,l=.235-.026*abs(i-3);return tint(slab([[-.019,0],[-.026,.045],[-.006,l],[.006,l*.72],[.026,.045],[.019,0]],.011,0x8a8e94).rotateX(.10).rotateY(a).translate(sin(a)*.156,.072,cos(a)*.163),0x8a8e94)})]);
 // ---- The war orc's iron ---- hammered, riveted, never cleaned.
 const scrap=(R,n,move,a0,a1)=>form(R,n,move,(x,y,z)=>new T.Color(sin(x*60+y*21)*sin(z*55-y*17)>.3?0x8a5b3c:0x9a958c),a0,a1);
 const nail=(x,y,z,tall=1,r=.009)=>tint(at(new T.SphereGeometry(r,7,5).scale(1,1/tall,1),x,y,z),0x2a2724);
 const jawHelm=merge([...[scrap([[.150,-.020],[.152,.03],[.146,.085],[.124,.132],[.086,.162],[.001,.174]],24,(x,y,z)=>[x,y,z*1.04]),
  scrap([[.153,.012],[.160,.030],[.158,.062],[.148,.070]],24,(x,y,z)=>[x,y-.012*near(x,.05)*(z>0),z*1.05])].map(g=>g.translate(0,.044,0)),
  scrap([[.150,.0],[.158,-.08],[.170,-.150]],18,(x,y,z)=>[x,y,z*1.04],PI-1.35,2.7),
  // Cheek irons and a jaw plate with teeth, open at the mouth.
  ...sides(s=>[scrap([[.152,.005],[.158,-.06],[.150,-.125],[.132,-.160]],8,(x,y,z)=>[x,y,z*1.08],s>0?1.02:-1.72,.70),nail(s*.160,.035,.035),nail(s*.133,.038,.103)]),
  scrap([[.160,-.125],[.158,-.150],[.140,-.172],[.118,-.180]],20,(x,y,z)=>[x,y,z*1.08],-1.02,2.04),
  ...[-3,-2,-1,1,2,3].map(i=>spike([i*.026,-.126,.168-.0045*i*i],[i*.03,1,.12],.048,.0105,0xb9b2a2)),
  tint(slab([[-.020,.075],[.020,.075],[.013,-.005],[0,-.030],[-.013,-.005]],.014,0x8b867d).translate(0,.036,.165),0x8b867d),
  // A strip of iron hammered along the crest, notched like a saw.
  tint(slab([[.150,.075],[.140,.125],[.118,.120],[.098,.170],[.072,.160],[.045,.205],[.015,.180],[-.015,.210],[-.045,.178],[-.075,.190],[-.10,.145],[-.130,.130],[-.145,.060],[0,.140]],.012,0x5d5952).rotateY(-PI/2).translate(0,.044,0),0x5d5952)]);
 const warplate=(()=>{
  const body=scrap([[.180,-.02],[.172,.12],[.176,.30],[.196,.52],[.212,.72],[.206,.86],[.160,.97]],22,(x,y,z)=>[x*(1+.012*sin(y*40)),y,z*.80+.010*sin(x*40+y*9)*(z>0)]);
  const claw=i=>press(tint(at(box(.014,.44,.004,0,0,0),0,0,0,0,0,-.10).translate((i-1)*.047+.012,.60-.02*abs(i-1),0).toNonIndexed(),0xb8b2a0),body,.004);
  return merge([body,ring(.184,.07,.11,0x33221a,.82),tint(box(.07,.12,.02,0,.07,.152),0x6d6a63),...[0,1,2].map(claw),...[.24,.84].flatMap(y=>Array.from({length:14},(_,i)=>{const a=i/14*PI*2,r=torsoR(y)+(y>.5?.010:.008);return nail(sin(a)*r,y,cos(a)*r*.81,torso)}))]);
 })();
 const warShoulder=merge([scrap([[.001,-.36],[.055,-.33],[.098,-.22],[.118,-.04],[.120,.08]],16,(x,y,z)=>[x*1.04,y,z*1.12]),scrap([[.100,.02],[.112,.30]],16,(x,y,z)=>[x,y,z*1.1]),...[-1,0,1].map(t=>spike([0,-.30+.06*abs(t),t*.052],[0,-1,t*.8],.090,.017,0xa39c8c,arm)),...Array.from({length:8},(_,i)=>nail(sin(i*PI/4)*.123,.03,cos(i*PI/4)*.134,arm))]);

 return {cloakTop,cloakLow,ragTop,ragLow,wingHelm,dawnplate,dawnShoulder,leafCoat,leafSkirt,leafHelm,leafShoulder,leafBracer,leafGreave,holdHelm,beard,holdPlate,holdShoulder,holdBracer,holdGreave,ruff,jerkin,brooch,wrapBracer,
  thornHelm,thornplate,thornShoulder,thornElbow,thornKnee,tatter,robe,robeSkirt,sleeve,shadeCrown,veil,talonL:talons(1),talonR:talons(0),tyrantHelm,jawHelm,warplate,warShoulder,...fantasyArms(H)};
}

/** Weapons of both sides. Each one keeps the grip, the reach and the cutting side of the plain weapon of its kind, because they share its colliders (physics.js). */
function fantasyArms(H){
 const {merge,at,tint,box,paint}=H,{slab,ball,spike,tube,facet}=forge(H),sides=f=>[-1,1].flatMap(f);
 const STEEL=0xd4d9dd,DULL=0x9aa0a4,WOOD=0x6a4628;
 const rod=(r0,r1,y0,y1,c,n=9)=>tint(at(new T.CylinderGeometry(r1,r0,y1-y0,n),0,(y0+y1)/2,0),c);
 /** Two bevels that meet in a ridge. */
 const blade=(pts,d,color)=>{const g=slab(pts,d,color),p=g.attributes.position;const zs=pts.map(q=>abs(q[0])),w=max(...zs);for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*(abs(p.getX(i))>w*.55?.25:1));g.computeVertexNormals();return g};
 const both=half=>[...half,...half.slice().reverse().map(([x,y])=>[-x,y])].filter((q,i,L)=>!(i&&q[0]===L[i-1][0]&&q[1]===L[i-1][1]));
 const fuller=(w,y0,y1,c=0x858d94)=>tint(box(w,y1-y0,.016,0,(y0+y1)/2,0),c);
 const jagged=(x,y,z)=>new T.Color(sin(92*x+31*y+60*z)>.35?0x7d5136:0x6a6864);
 const rust=(x,y,z)=>new T.Color(sin(92*x+31*y+60*z)>.25?0x6b3a22:0x4c4945);
 const swordDawn=merge([blade(both([[-.030,.10],[-.027,.30],[-.023,.86],[0,1.02]]),.014,STEEL),fuller(.010,.10,.62),
  ...sides(s=>[tube([[0,.095,0],[s*.055,.090,0],[s*.105,.105,0],[s*.138,.145,0]],[.016,.014,.011,.005],GILT,8,16)]),ball(.026,0,.095,0,GILT,1,1,.8),ball(.011,0,.095,.018,0x2d5fa8),
  rod(.0155,.0165,-.165,.085,0x24385c),...[-.02,.03].map(y=>rod(.018,.018,y,y+.008,GILT)),tint(at(slab(Array.from({length:16},(_,i)=>{const a=i/8*PI,r=i%2?.016:.036;return [sin(a)*r,cos(a)*r]}),.018,GILT),0,-.190,0),GILT)]);
 // One edge, a long quiet curve; the grip continues the line of the blade.
 const arc=y=>-.045*(y-.55)**2*3+.014;
 const swordLeaf=merge([blade([...[.10,.25,.40,.55,.70,.84,.94].map(y=>[arc(y)-.022-.008*near(y-.68,.22),y]),[arc(1.02)+.006,1.02],...[.94,.84,.70,.55,.40,.25,.10].map(y=>[arc(y)+.016,y])],.012,0xdfe7e4),
  tube([.14,.30,.46,.60].map(y=>[arc(y)+.004,y,0]),[.0075,.0075,.0075,.002],GILT,6,20),
  tube([[-.055,.120,0],[-.020,.088,0],[.020,.088,0],[.050,.055,0]],[.003,.012,.012,.003],GILT,8,16),
  rod(.014,.017,-.160,.085,0x3a4a30),...Array.from({length:5},(_,i)=>rod(.0172,.0172,-.13+i*.045,-.124+i*.045,GILT)),tube([[0,-.155,0],[.006,-.185,0],[.026,-.205,0]],[.016,.013,.003],GILT,8,10)]);
 const swordThorn=merge([blade([[-.030,.10],[-.030,.22],[-.052,.27],[-.032,.32],[-.032,.46],[-.054,.52],[-.033,.57],[-.032,.72],[-.050,.79],[-.026,.84],[0,1.02],[.022,.84],[.038,.76],[.028,.70],[.028,.50],[.044,.43],[.028,.38],[.030,.10]],.016,0x77797d),fuller(.008,.12,.74,0x2b2b2e),
  ...sides(s=>[tube([[0,.095,0],[s*.07,.085,0],[s*.120,.120,0],[s*.135,.185,0]],[.017,.015,.010,.001],0x5d6065,7,14)]),ball(.022,0,.10,0,0x5b1214,1,1,1),rod(.016,.018,-.160,.085,0x1b1416),spike([0,-.165,0],[0,-1,0],.075,.019,0x77797d)]);
 const swordPale=merge([blade(both([[-.026,.10],[-.021,.34],[-.024,.72],[-.012,.95],[0,1.02]]),.011,0xaebcc4),paint(box(.0045,.58,.0135,0,.42,0),()=>GHOST),
  ...sides(s=>[slab([[0,.082],[s*.12,.055],[s*.150,.075],[s*.055,.112],[0,.118]].map(q=>q),.022,0x5b6166)]),rod(.014,.015,-.165,.085,0x17181b),ball(.021,0,-.185,0,0x5b6166,1,1.3,1)]);
 const swordCleaver=merge([slab([[-.030,.10],[-.040,.34],[-.066,.56],[-.074,.84],[-.060,.97],[.030,1.00],[.044,.93],[.010,.89],[.022,.70],[.018,.10]],.020,jagged),
  ...[.30,.44].map(y=>tint(at(new T.CylinderGeometry(.011,.011,.024,8),-.008,y,0,PI/2),DARK)),tint(at(box(.165,.032,.040),0,.090,0,0,0,.10),0x4a4541),rod(.018,.019,-.165,.085,0x3a2618),...[-.12,-.06,0,.05].map(y=>rod(.021,.021,y,y+.022,0x5b4a34)),ball(.027,0,-.18,0,0x57524c)]);
 const haft=(y1,c,r=.017)=>rod(r+.002,r,-.12,y1,c);
 const bit=(pts,d,color)=>slab(pts,d,color).rotateY(-PI/2);
 const axeHold=merge([haft(.74,WOOD),bit([[.0,.575],[.05,.560],[.120,.470],[.172,.450],[.176,.64],[.172,.820],[.120,.790],[.05,.705],[0,.690]],.022,STEEL),tint(box(.030,.060,.052,0,.632,.074),BRONZE),bit([[0,.585],[-.075,.560],[-.085,.632],[-.075,.705],[0,.680]],.046,DULL),tint(box(.052,.165,.060,0,.632,0),BRONZE),...[.02,.10,.30,.34].map(y=>rod(.0215,.0215,y,y+.018,BRONZE)),ball(.026,0,.755,0,BRONZE,1,.8,1)]);
 const axeLeaf=merge([tube([[0,-.12,0],[0,.15,.006],[0,.42,-.010],[0,.62,.002],[0,.76,.016]],[.018,.016,.016,.017,.006],0x7b6a48,8,26),bit([[0,.590],[.05,.585],[.115,.525],[.150,.440],[.178,.56],[.176,.70],[.140,.820],[.100,.735],[.045,.690],[0,.680]],.014,0xdfe7e4),...sides(s=>[tube([[s*.010,.600,.02],[s*.010,.635,.07],[s*.009,.625,.125]],[.004,.005,.001],GILT,6,10)]),spike([0,.64,-.012],[0,.35,-1],.11,.016,0xdfe7e4),rod(.022,.022,.57,.60,GILT),rod(.022,.022,.675,.70,GILT)]);
 const axeDawn=merge([haft(.76,0x3a4a66),bit([[0,.600],[.055,.585],[.110,.520],[.160,.475],[.180,.64],[.160,.805],[.110,.750],[.055,.690],[0,.680]],.018,STEEL),tint(at(new T.CylinderGeometry(.024,.024,.030,16),0,.64,.075,0,0,PI/2),GILT),tint(box(.046,.105,.056,0,.64,0),GILT),spike([0,.64,-.025],[0,0,-1],.11,.020,STEEL,1,4),spike([0,.755,0],[0,1,0],.09,.016,STEEL,1,4),...[.02,.09].map(y=>rod(.021,.021,y,y+.012,GILT))]);
 const axeThorn=merge([haft(.76,0x1d1718),bit([[0,.590],[.060,.575],[.090,.500],[.150,.405],[.165,.50],[.195,.56],[.168,.62],[.195,.69],[.160,.74],[.165,.84],[.095,.765],[.060,.690],[0,.680]],.020,0x77797d),bit([[0,.600],[-.08,.560],[-.135,.480],[-.115,.620],[-.14,.720],[-.06,.690],[0,.675]],.016,0x5d6065),tint(box(.046,.110,.056,0,.64,0),0x46484c),spike([0,.75,0],[0,1,0],.11,.017,0x77797d)]);
 const axeFang=merge([tube([[0,-.13,0],[.004,.12,.008],[-.004,.40,-.010],[0,.74,.004]],[.022,.019,.019,.024],0x4a3524,8,22),
  // A jaw bone lashed to a branch, with a stone edge.
  bit([[0,.560],[.06,.555],[.115,.480],[.160,.470],[.150,.53],[.178,.57],[.155,.62],[.180,.67],[.152,.71],[.160,.78],[.09,.735],[0,.710]],.024,(x,y)=>new T.Color(x>.105?0x8e9090:0xa99a78)),spike([0,.63,-.01],[0,-.4,-1],.15,.021,0xa99a78),...[.57,.61,.66,.70].map((y,i)=>tint(at(new T.CylinderGeometry(.031,.031,.022,9),0,y,0,.12*(i%2?1:-1)),0x3a271a)),...[0,1,2].map(i=>tube([[.012*(i-1),.54,-.02],[.02*(i-1),.47,-.035],[.03*(i-1),.40-.03*i,-.03]],[.004,.004,.008],i%2?0x5b4130:0x6d6a62,5,8))]);
 const maceRays=(n,f)=>Array.from({length:n},(_,i)=>f(i).rotateY(i/n*PI*2));
 const maceDawn=merge([rod(.016,.016,-.12,.50,DULL),rod(.021,.020,-.10,.06,0x24385c),rod(.036,.036,.062,.074,GILT,12),...maceRays(8,i=>slab([[.010,.455],[.050,.500],[.072,.575],[.050,.650],[.010,.690]],.011,i%2?GILT:STEEL)),ball(.030,0,.575,0,GILT),spike([0,.685,0],[0,1,0],.075,.020,GILT,1,8),ball(.024,0,-.13,0,GILT)]);
 const maceHold=merge([rod(.018,.017,-.12,.52,WOOD),rod(.022,.021,-.10,.05,0x3a2618),
  // A smith's hammer as long as the collider is wide.
  facet(tint(at(new T.CylinderGeometry(.060,.060,.190,8),0,.575,0,PI/2,0,0).rotateY(0),DULL)),...[-.085,.085].map(z=>facet(tint(at(new T.CylinderGeometry(.068,.068,.030,8),0,.575,z,PI/2),BRONZE))),tint(box(.050,.155,.050,0,.575,0),BRONZE),...sides(s=>[tint(box(.006,.070,.010,s*.0605,.575,-.022),DARK),tint(at(box(.006,.050,.010),s*.0605,.580,.012,.7),DARK)]),ball(.024,0,-.13,0,BRONZE),rod(.022,.022,.30,.315,BRONZE)]);
 const maceThorn=merge([rod(.017,.016,-.12,.50,0x2a2629),rod(.021,.020,-.10,.06,0x1b1416),ball(.052,0,.585,0,0x5d6065,1,1.1,1,14),...Array.from({length:14},(_,i)=>{const y=1-2*(i+.5)/14,r=Math.sqrt(1-y*y),a=i*2.4,v=[sin(a)*r,y,cos(a)*r];return spike([v[0]*.045,.585+v[1]*.050,v[2]*.045],v,.056,.0125,0x9a9fa5)}),rod(.026,.030,.49,.53,0x46484c),spike([0,-.12,0],[0,-1,0],.06,.016,0x5d6065)]);
 const maceStone=(()=>{
  const g=new T.IcosahedronGeometry(1,2).scale(.092,.118,.112),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.10*sin(x*58+1)*sin(y*41)+.08*sin(z*49+y*33);p.setXYZ(i,Math.sign(x)*min(abs(x*k),.082),y*k,z*k)}
  return merge([tube([[0,-.15,0],[.006,.1,.006],[-.005,.35,-.006],[0,.60,0]],[.026,.023,.024,.032],0x4a3423,9,20),paint(facet(g.translate(0,.57,0)),(x,y,z)=>new T.Color(0x6f716a).multiplyScalar(.7+.45*hash(Math.round(x*60)+Math.round(y*60)*7+Math.round(z*60)*13))),
   ...[-.55,.55].map(r=>tint(at(new T.TorusGeometry(.104,.011,6,18).scale(.84,1,1),0,.57,0,0,PI/2,0).rotateX(0).translate(0,0,0).applyMatrix4(new T.Matrix4().makeTranslation(0,-.57,0)).rotateX(r).translate(0,.57,0),0x4b3a2c)),...[-.10,-.04,.03].map(y=>rod(.028,.028,y,y+.030,0x5b4a34))]);
 })();
 const maceEmber=merge([rod(.019,.018,-.12,.50,0x35363a),rod(.023,.022,-.10,.07,0x1b1416),paint(new T.IcosahedronGeometry(.038,1).translate(0,.575,0),()=>EMBER),
  ...maceRays(6,()=>slab([[.022,.430],[.060,.470],[.050,.520],[.082,.575],[.050,.630],[.066,.690],[.016,.735],[.034,.640],[.030,.510]],.014,0x77797d)),rod(.032,.026,.42,.46,0x5d6065),rod(.026,.008,.69,.76,0x5d6065),...sides(s=>[spike([0,-.12,0],[s*.7,-1,0],.07,.013,0x77797d)])]);
 const made={swordDawn,swordLeaf,swordThorn,swordPale,swordCleaver,axeHold,axeLeaf,axeDawn,axeThorn,axeFang,maceDawn,maceHold,maceThorn,maceStone,maceEmber};
 // Edges are drawn along x and held along z; two hands need a longer grip (as models.js does for the plain ones).
 for(const [key,g] of Object.entries(made)){
  if(key.startsWith('sword'))g.rotateY(PI/2);
  const by=key.startsWith('sword')?.10:key.startsWith('axe')?.26:.22,p=g.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)<-.05)p.setY(i,p.getY(i)-by);
 }
 return made;
}

const on=(key,i,kind,o={})=>({key,i,j:i,kind,single:true,...o}),seg=(key,i,j,kind,scale=1,o={})=>({key,i,j,kind,scale,...o}),hip=(key,kind,scale,long,o={})=>({key,i:0,j:0,kind,scale,place:'hip',long,...o});
const pair=f=>[0,1].flatMap(f),fists=k=>pair(s=>[seg('gauntlet',5+s,7+s,k,1.04),on(s?'knucklesR':'knucklesL',7+s,k,{hand:true})]);
const plate=(k,o={})=>pair(s=>[seg('rarm',3+s,5+s,k,1.14),seg('rfore',5+s,7+s,k,1.04),on(o.elbow??'couter',5+s,k,{place:'elbow'}),seg('gthigh',9+s,11+s,k,1.14),seg('rshin',11+s,13+s,k,1.20),on(o.knee??'poleyn',11+s,k,{place:'knee',scale:1.10})]);
const cloak=(color,wide=1,long=1.66)=>[seg('cloakTop',0,1,'wool',1+(wide-1)*.5,{color}),hip('cloakLow','wool',wide,long,{color})],rags=(color,wide=1,long=1.62)=>[seg('ragTop',0,1,'wool',1+(wide-1)*.5,{color}),hip('ragLow','wool',wide,long,{color})];
/** side: 'light' or 'dark'. arms: the weapons that belong to it. */
export const REGALIA=[
 {id:'dawn',side:'light',order:'王城禁衛',name:'晨星王衛甲',cloth:0x24437e,steel:0xd2d6d8,arms:{sword:'swordDawn',axe:'axeDawn',mace:'maceDawn'},
  lore:'護衛古王城的重甲。翼盔、金邊肩甲與胸前晨星，配深藍披風。',
  parts:[on('wingHelm',2,'steel'),on('gorget',2,'steel'),seg('dawnplate',0,1,'steel'),hip('fauld','steel',1.06,.64),hip('tabard','wool',1.13,1.20),...cloak(0x1f3b74,1.14),...pair(s=>[seg('tasset',9+s,11+s,'steel',1.20),seg('dawnShoulder',3+s,5+s,'steel')]),...plate('steel'),...fists('steel'),...pair(s=>[on('bear',13+s,'steel')])]},
 {id:'leaf',side:'light',order:'古林守望者',name:'銀葉鱗甲',cloth:0x3d4c34,steel:0xc9d4c8,arms:{sword:'swordLeaf',axe:'axeLeaf',mace:'maceDawn'},
  lore:'一片片葉形銀鱗疊成的輕甲。圓頂冠盔有低矮金鰭，弧刃長刀只開單鋒。',
  parts:[on('leafHelm',2,'steel'),seg('leafCoat',0,1,'steel'),hip('leafSkirt','steel',.90,.80),hip('tunic','wool',.98,1.16),...cloak(0x35492f,1.25),...pair(s=>[seg('leafShoulder',3+s,5+s,'steel'),seg('leafBracer',5+s,7+s,'steel'),seg('leafGreave',11+s,13+s,'steel')])]},
 {id:'hearth',side:'light',order:'山中氏族',name:'山爐符文甲',cloth:0x5a2f22,steel:0xb3b2ab,arms:{sword:'swordDawn',axe:'axeHold',mace:'maceHold'},
  lore:'八角切面的厚甲，青銅帶上刻著氏族符文。附編辮長鬚、毛領、雙面戰斧與鍛爐錘。',
  parts:[on('holdHelm',2,'steel'),on('beard',2,'plume'),seg('holdPlate',0,1,'steel'),seg('ruff',0,1,'leather'),hip('mskirt','mail',1.10,.86),hip('tunic','wool',.98,1.06),...pair(s=>[seg('mlimb',3+s,5+s,'mail',1.12),seg('holdShoulder',3+s,5+s,'steel'),seg('holdBracer',5+s,7+s,'steel'),seg('mlimb',9+s,11+s,'mail',1.48),seg('holdGreave',11+s,13+s,'steel'),on('bear',13+s,'steel')])]},
 {id:'ranger',side:'light',order:'荒野巡守',name:'灰袍遊俠裝',cloth:0x4a4f45,steel:0xb7babb,arms:{sword:'swordLeaf',axe:'axeLeaf',mace:'maceFlange'},
  lore:'走荒野的輕裝。兜帽、舊皮甲與灰綠斗篷，肩上一枚銀星別針。',
  parts:[on('f_hood',2,'wool'),on('brooch',2,'steel'),seg('jerkin',0,1,'leather'),hip('tunic','wool',1,1.02),...cloak(0x465046),...pair(s=>[seg('wrapBracer',5+s,7+s,'leather')])]},
 {id:'thorn',side:'dark',order:'暗影軍團',name:'荊棘黑甲',cloth:0x35100f,steel:0x3c3e43,arms:{sword:'swordThorn',axe:'axeThorn',mace:'maceThorn'},
  lore:'投向暗影的騎士所穿。彎角面盔、肋骨胸甲，肩肘膝都長出鐵刺。',
  parts:[on('thornHelm',2,'black'),on('gorget',2,'black'),seg('thornplate',0,1,'black'),hip('fauld','black',1.06,.64),hip('tatter','wool',1.10,1.14),...rags(0x1b1719,1.20),...pair(s=>[seg('tasset',9+s,11+s,'black',1.20),seg('thornShoulder',3+s,5+s,'black')]),...plate('black',{elbow:'thornElbow',knee:'thornKnee'}),...fists('black'),...pair(s=>[on('sabaton',13+s,'black')])]},
 {id:'shade',side:'dark',order:'亡者王庭',name:'亡影王袍',cloth:0x1d1e22,steel:0x5f656b,arms:{sword:'swordPale',axe:'axeThorn',mace:'maceThorn'},
  lore:'兜帽裡看不見臉，只剩鐵冠、破碎長袍與帶爪鐵手套。長劍中央透著冷光。',
  parts:[on('f_hood',2,'wool'),on('shadeCrown',2,'steel'),on('veil',2,'wool'),seg('robe',0,1,'wool'),hip('robeSkirt','wool',1.02,1.72),...rags(0x131417,1.10,1.70),...pair(s=>[seg('spaudler',3+s,5+s,'steel'),seg('sleeve',5+s,7+s,'wool'),on(s?'talonR':'talonL',7+s,'steel',{hand:true}),on('sabaton',13+s,'steel')])]}
];
