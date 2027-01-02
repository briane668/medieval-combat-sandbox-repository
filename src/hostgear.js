import * as T from 'three';
import {forge,SPAN,hash,mixAt} from './forge.js';
// What the enemies wear and carry: blackened iron, rags and bone. The player's own armour is real, see suits.js and harness.js.
const {sin,cos,abs,max,min,PI,atan2,hypot,exp}=Math;
const near=(a,s)=>exp(-a*a/(s*s));
const GILT=0xd0a24c,DARK=0x0b0a09,IRON=0x6d7074,BRONZE=0xd0924a,LEATHER=0x5a3b24;
/** Brighter than 1.5 is light, not paint: surface.js leaves it alone. */
export const EMBER=new T.Color(3.4,.72,.07),GHOST=new T.Color(1.7,2.5,2.9);

export function hostParts(H,P){
 const {merge,at,tint,box,paint}=H,{form,facet,slab,ball,spike,tube,press,fur,shade}=forge(H);
 const {torso,arm,leg}=SPAN,sides=f=>[-1,1].flatMap(f),glow=(g,c)=>paint(g,()=>c);
 const ring=(r,y,h,c,sz=1,n=28)=>tint(at(new T.CylinderGeometry(r,r,h,n,1,true),0,y,0).scale(1,1,sz),c);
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
 const [ragTop,ragLow]=cloak(.07,.13);

 const torsoR=mixAt([[-.05,.172],[.1,.163],[.3,.167],[.5,.183],[.7,.200],[.85,.202],[.94,.172],[1,.112]]);
 const wrapBracer=merge([form([[.053,.10],[.058,.13],[.055,.45],[.045,.86],[.049,.90]],16,null,(x,y)=>new T.Color(LEATHER).multiplyScalar(y<.12||y>.88?.55:1.15)),...[.24,.44,.64].map((y,i)=>tint(at(new T.CylinderGeometry(.0575-i*.004,.0565-i*.004,.055,16,1,true),0,y,0),0x2b1b11))]);

 // ---- V. Thorn, the armour of the enemy ----
 const visor=(R)=>form(R,28,(x,y,z)=>{const a=atan2(x,z);return [x,y-(z>0?.030*max(0,cos(a))**4*(y<-.08):0),z*1.04+.026*max(0,cos(a))**6*near(y+.03,.10)]});
 const slits=(c,z=.168)=>sides(s=>[glow(at(box(.060,.011,.012),0,0,0,0,s*.42,s*.24).translate(s*.046,.020,z-.012),c)]);
 const ribs=[0,1,2,3].flatMap(i=>sides(s=>[press(tube([[s*.010,.44+i*.105,0],[s*.065,.475+i*.105,0],[s*.120,.43+i*.110,0]],[.0075,.0085,.002],0xaab0b6,6,12).scale(1,1,.9),P.cuirass,.001)]));
 const thornplate=merge([P.cuirass,...ribs,press(tint(box(.018,.62,.012,0,.57,0).toNonIndexed(),0xaab0b6),P.cuirass,.001)]);
 const thornShoulder=merge([P.pauldron,...[[-.9,.055,.115],[0,.035,.155],[.9,.055,.115]].map(([t,y,l])=>spike([.0,y-.32,t*.055],[.0,-1,t*.9],l,.017,0x9a9fa5,arm)),...[-.7,0,.7].flatMap(t=>sides(s=>[spike([s*cos(t)*.100,.02,sin(t)*.105],[s*cos(t),-.45,sin(t)],.085,.014,0x9a9fa5,arm)]))]);
 const thornElbow=merge([P.couter,spike([0,0,.050],[0,.15,1],.105,.019,0x9a9fa5)]);
 const thornKnee=merge([P.poleyn,spike([0,.012,.066],[0,.35,1],.070,.016,0x9a9fa5)]);

 // ---- VI. Shade ---- an empty hood under a crown.
 const robe=merge([form([[.178,-.08],[.168,.08],[.172,.30],[.190,.52],[.204,.72],[.204,.86],[.168,.96],[.106,1.04]],44,(x,y,z)=>{const a=atan2(x,z),k=1+.030*sin(a*11+y*4)*(1-near(y-.08,.07));return [x*k,y,z*k*.82]},(x,y,z)=>shade(.85+.2*sin(atan2(x,z)*11+y*4))),
  form([[.108,1.03],[.190,.95],[.228,.84],[.238,.70],[.240,.60]],54,(x,y,z)=>{const a=atan2(x,z),k=1+.035*sin(a*9);return [x*k,y-(y<.65?.10*abs(sin(a*4.5))+.05*sin(a*11):0),z*k*.88]},(x,y)=>shade(.72+.3*(1-y)))]);
 const robeSkirt=hem(form([[.170,-.03],[.190,.22],[.218,.5],[.244,.78],[.262,1]],60,(x,y,z)=>{const a=atan2(x,z),k=1+.055*y*sin(a*12);return [x*k,y+rag(a,y,.12),z*k*.87]},(x,y)=>shade(1-.35*max(0,y-.7))));
 const sleeve=form([[.060,-.06],[.066,.10],[.076,.45],[.094,.80],[.104,1]],30,(x,y,z)=>{const a=atan2(x,z),k=1+.05*y*sin(a*7);return [x*k,y+(y>.9?.09*sin(a*6)+.07*sin(a*13):0),z*k]},(x,y)=>shade(1-.3*y));
 const ironCrown=(r,long,c,lean=.10)=>[ring(r,.066,.030,c,1.06),ring(r+.003,.052,.006,0x9aa0a6,1.06),...Array.from({length:9},(_,i)=>{const a=(i-4)/9*PI*2,f=.62+.38*cos(a);return spike([sin(a)*r,.072,cos(a)*r*1.06],[sin(a)*lean,1,cos(a)*lean],long*f,.015,c,1,4)})];
 const shadeCrown=merge(ironCrown(.150,.150,0xa4a9ae));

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

 return {ragTop,ragLow,wrapBracer,thornplate,thornShoulder,thornElbow,thornKnee,robe,robeSkirt,sleeve,shadeCrown,tyrantHelm,jawHelm,warplate,warShoulder,...hostArms(H)};
}

/** Weapons of the enemy. Each one keeps the grip, the reach and the cutting side of the plain weapon of its kind, because they share its colliders (physics.js). */
function hostArms(H){
 const {merge,at,tint,box,paint}=H,{slab,ball,spike,tube,facet}=forge(H),sides=f=>[-1,1].flatMap(f);
 const STEEL=0xd4d9dd,DULL=0x9aa0a4,WOOD=0x6a4628;
 const rod=(r0,r1,y0,y1,c,n=9)=>tint(at(new T.CylinderGeometry(r1,r0,y1-y0,n),0,(y0+y1)/2,0),c);
 /** Two bevels that meet in a ridge. */
 const blade=(pts,d,color)=>{const g=slab(pts,d,color),p=g.attributes.position;const zs=pts.map(q=>abs(q[0])),w=max(...zs);for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*(abs(p.getX(i))>w*.55?.25:1));g.computeVertexNormals();return g};
 const both=half=>[...half,...half.slice().reverse().map(([x,y])=>[-x,y])].filter((q,i,L)=>!(i&&q[0]===L[i-1][0]&&q[1]===L[i-1][1]));
 const fuller=(w,y0,y1,c=0x858d94)=>tint(box(w,y1-y0,.016,0,(y0+y1)/2,0),c);
 const jagged=(x,y,z)=>new T.Color(sin(92*x+31*y+60*z)>.35?0x7d5136:0x6a6864);
 const swordPale=merge([blade(both([[-.026,.10],[-.021,.34],[-.024,.72],[-.012,.95],[0,1.02]]),.011,0xaebcc4),paint(box(.0045,.58,.0135,0,.42,0),()=>GHOST),
  ...sides(s=>[slab([[0,.082],[s*.12,.055],[s*.150,.075],[s*.055,.112],[0,.118]].map(q=>q),.022,0x5b6166)]),rod(.014,.015,-.165,.085,0x17181b),ball(.021,0,-.185,0,0x5b6166,1,1.3,1)]);
 const swordCleaver=merge([slab([[-.030,.10],[-.040,.34],[-.066,.56],[-.074,.84],[-.060,.97],[.030,1.00],[.044,.93],[.010,.89],[.022,.70],[.018,.10]],.020,jagged),
  ...[.30,.44].map(y=>tint(at(new T.CylinderGeometry(.011,.011,.024,8),-.008,y,0,PI/2),DARK)),tint(at(box(.165,.032,.040),0,.090,0,0,0,.10),0x4a4541),rod(.018,.019,-.165,.085,0x3a2618),...[-.12,-.06,0,.05].map(y=>rod(.021,.021,y,y+.022,0x5b4a34)),ball(.027,0,-.18,0,0x57524c)]);
 const haft=(y1,c,r=.017)=>rod(r+.002,r,-.12,y1,c);
 const bit=(pts,d,color)=>slab(pts,d,color).rotateY(-PI/2);
 const axeFang=merge([tube([[0,-.13,0],[.004,.12,.008],[-.004,.40,-.010],[0,.74,.004]],[.022,.019,.019,.024],0x4a3524,8,22),
  // A jaw bone lashed to a branch, with a stone edge.
  bit([[0,.560],[.06,.555],[.115,.480],[.160,.470],[.150,.53],[.178,.57],[.155,.62],[.180,.67],[.152,.71],[.160,.78],[.09,.735],[0,.710]],.024,(x,y)=>new T.Color(x>.105?0x8e9090:0xa99a78)),spike([0,.63,-.01],[0,-.4,-1],.15,.021,0xa99a78),...[.57,.61,.66,.70].map((y,i)=>tint(at(new T.CylinderGeometry(.031,.031,.022,9),0,y,0,.12*(i%2?1:-1)),0x3a271a)),...[0,1,2].map(i=>tube([[.012*(i-1),.54,-.02],[.02*(i-1),.47,-.035],[.03*(i-1),.40-.03*i,-.03]],[.004,.004,.008],i%2?0x5b4130:0x6d6a62,5,8))]);
 const maceRays=(n,f)=>Array.from({length:n},(_,i)=>f(i).rotateY(i/n*PI*2));
 const maceStone=(()=>{
  const g=new T.IcosahedronGeometry(1,2).scale(.092,.118,.112),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.10*sin(x*58+1)*sin(y*41)+.08*sin(z*49+y*33);p.setXYZ(i,Math.sign(x)*min(abs(x*k),.082),y*k,z*k)}
  return merge([tube([[0,-.15,0],[.006,.1,.006],[-.005,.35,-.006],[0,.60,0]],[.026,.023,.024,.032],0x4a3423,9,20),paint(facet(g.translate(0,.57,0)),(x,y,z)=>new T.Color(0x6f716a).multiplyScalar(.7+.45*hash(Math.round(x*60)+Math.round(y*60)*7+Math.round(z*60)*13))),
   ...[-.55,.55].map(r=>tint(at(new T.TorusGeometry(.104,.011,6,18).scale(.84,1,1),0,.57,0,0,PI/2,0).rotateX(0).translate(0,0,0).applyMatrix4(new T.Matrix4().makeTranslation(0,-.57,0)).rotateX(r).translate(0,.57,0),0x4b3a2c)),...[-.10,-.04,.03].map(y=>rod(.028,.028,y,y+.030,0x5b4a34))]);
 })();
 const maceEmber=merge([rod(.019,.018,-.12,.50,0x35363a),rod(.023,.022,-.10,.07,0x1b1416),paint(new T.IcosahedronGeometry(.038,1).translate(0,.575,0),()=>EMBER),
  ...maceRays(6,()=>slab([[.022,.430],[.060,.470],[.050,.520],[.082,.575],[.050,.630],[.066,.690],[.016,.735],[.034,.640],[.030,.510]],.014,0x77797d)),rod(.032,.026,.42,.46,0x5d6065),rod(.026,.008,.69,.76,0x5d6065),...sides(s=>[spike([0,-.12,0],[s*.7,-1,0],.07,.013,0x77797d)])]);
 // A butcher's knife beaten out of scrap, for small hands.
 const swordImp=merge([slab([[-.020,.10],[-.034,.28],[-.026,.33],[-.050,.50],[-.040,.56],[-.060,.74],[-.030,.90],[.004,1.0],[.014,.80],[.030,.72],[.016,.55],[.028,.44],[.018,.10]],.014,jagged),rod(.016,.018,-.215,.095,0x3a2618),tube([[-.07,.13,0],[-.03,.09,0],[.04,.095,0],[.075,.05,0]],[.004,.014,.014,.003],0xa99a78,7,12),...[-.11,-.04,.03].map(y=>rod(.021,.021,y,y+.024,0x6b2018))]);
 // Black iron, cracked by the heat inside it.
 const cracks=[[0,.14,.008,.30],[.45,.30,-.006,.44],[0,.44,.010,.62],[0,.62,-.004,.86]].map(([,y,x,to])=>paint(at(box(.0055,to-y,.0205),0,0,0,0,0,x*3).translate(x*.6,(y+to)/2,0),()=>EMBER));
 const swordInfernal=merge([blade([[-.034,.10],[-.030,.24],[-.058,.33],[-.036,.37],[-.040,.52],[-.066,.62],[-.040,.66],[-.036,.84],[0,1.02],[.036,.84],[.040,.66],[.066,.60],[.040,.52],[.036,.37],[.058,.30],[.030,.24],[.034,.10]],.019,0x3a3538),...cracks,
  ...sides(s=>[tube([[0,.09,0],[s*.07,.075,0],[s*.13,.12,0],[s*.145,.20,0]],[.020,.019,.013,.001],0x4a4245,8,16)]),paint(new T.OctahedronGeometry(.020).translate(0,.095,.016),()=>EMBER),rod(.017,.019,-.165,.085,0x1d1214),spike([0,-.165,0],[0,-1,0],.08,.021,0x4a4245)]);
 const axeCrescent=merge([haft(.76,0x4a3524,.019),bit([[0,.600],[.060,.590],[.100,.520],[.090,.420],[.150,.455],[.178,.56],[.180,.70],[.155,.81],[.090,.860],[.105,.760],[.060,.690],[0,.680]],.018,jagged),tint(box(.048,.115,.060,0,.64,0),0x4a4541),spike([0,.64,-.02],[0,.2,-1],.10,.019,0x8b867d),...[0,1,2].map(i=>tube([[.014*(i-1),.57,-.022],[.022*(i-1),.48,-.036],[.030*(i-1),.38-.03*i,-.030]],[.004,.004,.009],i%2?0x7a2018:0x6d6a62,5,8)),...[-.06,.02,.10].map(y=>rod(.022,.022,y,y+.022,0x6b2018))]);
 const axeButcher=merge([haft(.72,0x3f2a1b,.020),bit([[0,.520],[.030,.470],[.172,.455],[.184,.60],[.180,.790],[.030,.800],[0,.740]],.016,(x,y)=>new T.Color(x>.150?0xc9ccce:sin(y*70+x*30)>.35?0x6b2a1e:0x8a8781)),tint(box(.044,.235,.050,0,.625,0),0x4a4541),tint(at(new T.CylinderGeometry(.013,.013,.022,10),0,.745,.140,0,0,PI/2),DARK),...[-.10,-.04,.02].map(y=>rod(.0235,.0235,y,y+.030,0x5b4a34))]);
 const maulHaft=(c,wrap)=>[tube([[0,-.16,0],[.005,.25,.004],[-.004,.60,-.005],[0,1.02,0]],[.028,.024,.024,.031],c,9,26),...[-.13,-.07,-.01,.05].map(y=>rod(.031,.031,y,y+.040,wrap)),...[.30,.37].map(y=>rod(.029,.029,y,y+.030,wrap))];
 // A boulder in a cage of iron straps.
 const maulStone=(()=>{
  const g=new T.IcosahedronGeometry(1,2).scale(.165,.175,.235),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.09*sin(x*31+1)*sin(y*27)+.07*sin(z*29+y*19);p.setXYZ(i,x*k,y*k,z*k)}
  return merge([...maulHaft(0x4a3423,0x5b4a34),paint(facet(g.translate(0,1.10,0)),(x,y,z)=>new T.Color(0x73746c).multiplyScalar(.66+.5*hash(Math.round(x*40)+Math.round(y*40)*7+Math.round(z*40)*13))),
   ...[-.09,.09].map(z=>tint(new T.TorusGeometry(.172,.015,6,20).translate(0,0,0).applyMatrix4(new T.Matrix4().makeTranslation(0,1.10,z)),0x4b4038)),tint(at(new T.TorusGeometry(.205,.014,6,22).scale(1.08,.90,1),0,0,0,0,PI/2,0).translate(0,1.10,0),0x4b4038),rod(.040,.034,.86,.95,0x4a4541)]);
 })();
 // A block of iron with a stud face on both ends.
 const maulIron=merge([...maulHaft(0x3f2a1b,0x2b1d14),tint(box(.215,.225,.30,0,1.10,0),0x5d6063),...sides(s=>[tint(box(.255,.262,.060,0,1.10,s*.165),0x74777a),...[-1,1].flatMap(x=>[-1,1].map(y=>spike([x*.070,1.10+y*.070,s*.190],[0,0,s],.042,.024,0x8f9294)))]),
  tint(box(.232,.045,.31,0,1.10,0),0x3c3a39),rod(.042,.036,.90,1.0,0x3c3a39),rod(.030,.012,1.20,1.27,0x3c3a39)]);
 // Out of a tomb: a leaf blade, green with age, on a shaft mended with cord.
 const spearRust=merge([rod(.019,.016,-.50,1.14,0x5a4632),blade(both([[-.013,1.10],[-.040,1.19],[-.032,1.30],[0,1.46]]),.016,(x,y,z)=>new T.Color(sin(70*x+44*y)>.2?0x6f7a5e:0x7d5136)),rod(.026,.019,1.02,1.13,0x4a4541),...[.30,.35,.40].map(y=>rod(.021,.021,y,y+.034,0x8a7a5a)),...[-1,1].map(s=>tube([[0,1.06,0],[s*.02,.98,.01],[s*.028,.88,.02]],[.006,.005,.001],0x6b2a1e,5,8)),spike([0,-.50,0],[0,-1,0],.09,.017,0x4a4541)]);
 const daggerBone=merge([slab([[-.020,.08],[-.030,.24],[-.022,.27],[-.036,.40],[.004,.58],[.020,.40],[.013,.26],[.020,.08]],.014,jagged),rod(.016,.019,-.17,.085,0xa99a78),tint(at(box(.095,.022,.032),0,.082,0,0,0,.16),0x5b4a34),...[-.06,0].map(y=>rod(.021,.021,y,y+.026,0x3a2618))]);
 const daggerImp=merge([slab([[-.016,.08],[-.046,.20],[-.050,.34],[-.014,.50],[.040,.58],[.012,.44],[-.004,.32],[.004,.20],[.016,.08]],.013,0x3a3538),paint(box(.006,.20,.0145,-.020,.24,0),()=>EMBER),rod(.014,.017,-.17,.085,0x1d1214),...sides(s=>[spike([0,.082,0],[s,.5,0],.06,.011,0x5a4f4a)])]);
 const made={maulStone,maulIron,spearRust,daggerBone,daggerImp,swordPale,swordCleaver,swordImp,swordInfernal,axeFang,axeCrescent,axeButcher,maceStone,maceEmber};
 // Edges are drawn along x and held along z; two hands need a longer grip (as models.js does for the plain ones).
 for(const [key,g] of Object.entries(made)){
  if(/^(sword|spear|dagger)/.test(key))g.rotateY(PI/2);
  const by=key.startsWith('sword')?.10:key.startsWith('axe')?.26:{maul:.28,spea:.10,dagg:0}[key.slice(0,4)]??.22,p=g.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)<-.05)p.setY(i,p.getY(i)-by);
 }
 return made;
}
