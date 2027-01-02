import * as T from 'three';
import {helpers} from './models.js';
import {masonry,solid,gobo,flames,weather,mist,dice,C} from './scenery.js';
// The places to fight in. They are scenery only: fighters stay inside AREA (duel.js), and everything here stands outside of it.
// Nothing tall may stand in front (z > 3), where it would hide the fight from the camera.
const {sin,cos,PI,abs}=Math;
/* key: the one light with shadows, reach: how far they go (metres). rim: from the other side. lamps: two that flicker. gleam: how much sky the steel mirrors. */
export const SCENES=[
 {id:'abbey',name:'荒廢修道院',note:'屋頂早已塌落，夕陽穿過殘存的拱廊。',sky:0x4b4a48,fog:[19.5,35],hemi:[0xaebccb,0x4d4536,1.15],key:[0xffbd78,3.7,[-6.2,5.6,-2.6]],rim:[0xa9bedb,1.35,[3.5,5,6]],lamps:[],gleam:.70,ground:'flags'},
 {id:'field',name:'戰後荒原',note:'仗已經打完，只剩雨、泥和烏鴉。',sky:0x59605f,fog:[18,31],hemi:[0xbfccd4,0x4b4438,1.95],key:[0xdde6ea,2.5,[-4,7,2.4]],rim:[0x9db4c8,1.0,[4,4,-5]],lamps:[],gleam:.78,ground:'mud'},
 {id:'crypt',name:'地下墓穴',note:'光從頭頂的鐵柵落下，其餘交給火盆。',sky:0x0b0b0d,fog:[18,28],hemi:[0x8796ab,0x2a211a,.72],key:[0xc2d2e6,2.3,[-1.3,8,1.5]],rim:[0xffa05a,.95,[2,4,6]],lamps:[[0xff9146,14,[-3.35,1.55,-2.75]],[0xff9146,14,[3.35,1.55,-2.75]]],gleam:.42,reach:13,ground:'slabs'},
 {id:'yard',name:'練習場',note:'乾淨的地板，適合練招。',sky:0x353b36,fog:[40,60],hemi:[0xc6d2df,0x58604c,1.3],key:[0xffe4b6,2.6,[-4,7,3]],rim:[0xa9c4ff,1.1,[3,4,-6]],lamps:[],gleam:.75,ground:null}
];
const FLOOR={flags:0x77705f,mud:0x564736,slabs:0x67645f};
/** paint(kind, tint): a material with the pattern already worked out; without it the pattern is computed live. */
const ground=(kind,paint)=>{const g=helpers.tint(new T.PlaneGeometry(64,48).rotateX(-PI/2),FLOOR[kind]);if(!paint)return solid(g,kind,{cast:false});const m=new T.Mesh(g,paint(kind,FLOOR[kind]));m.receiveShadow=true;return m};

const BUILD={
 abbey(M,clock){
  const S=0x8d8573,D=0x756e60,stone=[],r=dice(5);
  // The west front: a door, two windows, the lower half of a rose. What is left of the nave lies behind it.
  const front=M.wall(-5.4,5.4,[[5.4,2.1],[4.9,2.5],[4.4,2.4],[4.0,3.2],[3.3,3.3],[2.9,4.3],[2.2,4.5],[1.7,5.0],[1.1,4.75],[.5,4.2],[-.4,4.0],[-1.0,4.6],[-1.7,5.5],[-2.2,5.6],[-2.8,5.1],[-3.3,5.2],[-3.9,4.2],[-4.5,4.1],[-5.0,3.1],[-5.4,3.0]],.62,S,{doors:[{x:0,w:.86,h:1.65}],windows:[{x:-3.0,y:1.25,w:.46,h:1.5},{x:2.75,y:1.25,w:.46,h:1.35}]});
  stone.push(...front.map(g=>M.put(g,0,0,-4.75)));
  for(const x of [-4.15,-1.75,1.75,4.05])stone.push(M.put(M.aged(new T.BoxGeometry(.46,2.5,.50,1,6,1).translate(0,1.25,0),D),x,0,-4.22),M.put(M.slab([[-.25,2.5],[.25,2.5],[.25,2.56],[0,3.0],[-.25,2.56]],.50,S),x,0,-4.22));
  for(let i=0;i<3;i++)stone.push(M.aged(M.block(2.6-.3*i,.11,.34*(3-i),S).translate(0,.055+.11*i,-4.42+.17*i-.17*i),S,{moss:.3}));
  for(const z of [-7.4,-10])for(const x of [-2.3,2.3])stone.push(...M.pier(x,z,3.6,.24,D,(x>0)===(z<-8)?1.7:0));
  // The cloister on the left, set at an angle so that it is seen, and its light falls across the floor.
  const arcade=M.wall(-3.9,3.1,[[3.1,1.1],[2.7,1.5],[2.35,1.5],[2.1,2.3],[1.5,2.55],[1.1,3.0],[.2,3.05],[-.6,3.15],[-1.4,3.05],[-3.9,3.2]],.34,S,{doors:[-3.0,-1.5,0,1.5].map(x=>({x,w:.56,h:1.45}))});
  stone.push(...arcade.map(g=>M.put(g,-4.55,0,-1.0,-PI/2+.34)));
  // On the right only stumps are left, and what fell from them.
  stone.push(...M.pier(4.0,-2.7,3.1,.22,S,1.9),...M.pier(4.35,-.6,3.1,.22,S,.95),...M.pier(4.7,1.5,3.1,.22,S,.55));
  for(const [x,z,a,l] of [[3.95,-1.55,.5,.8],[3.75,.55,1.15,.62],[-3.85,2.5,.25,.5]])stone.push(M.put(M.aged(new T.CylinderGeometry(.215,.215,l,14).rotateZ(PI/2).translate(0,.20,0),S,{moss:.8}),x,0,z,a));
  stone.push(...M.rubble(3.9,-3.6,.9,.5,26,[S,D,0x827a68],11),...M.rubble(-3.3,-3.75,.7,.35,16,[S,D],23,.10),...M.rubble(4.5,.9,.5,.9,15,[S,D],31),...M.rubble(-4.3,2.6,.7,.8,16,[S,D],47,.11),...M.rubble(1.9,-3.75,.5,.25,9,[S,D],53,.07),...M.rubble(-1.5,3.9,1.2,.3,7,[S,D],61,.05),...M.rubble(2.8,3.8,.8,.3,8,[S,D],67,.06));
  stone.push(...M.grave(-3.45,-2.75,'cross',0x7d7869,.25,.07,1.05),...M.grave(3.35,-2.95,'round',0x77725f,-.2,-.10),...M.grave(-3.55,-.9,'point',0x746f60,.45,.09,.85),...M.grave(4.05,2.4,'round',0x77725f,-.5,.12,.8));
  const spots=[];for(let i=0;i<46;i++){const a=r(0,6.3),q=r(3.5,5.6),x=cos(a)*q*1.02,z=sin(a)*q*.98-.1;if(abs(x)<2.95&&z>-2.8&&z<3.1||z>3.1&&abs(x)<1)continue;spots.push([x,z,r(.12,.42),z>3?14:34])}
  for(const [x,z] of [[-3.45,-2.6],[3.35,-2.8],[-3.5,-.75],[4,-2.4],[4.3,-.3]])spots.push([x,z,.26,46]);
  return [solid(M.merge(stone),'stone'),solid(M.merge([...M.tree(4.9,-3.3,4.6,8,0x2c251f,-.18),...M.crow(-3.45,1.10,-2.77,.7),...M.crow(4.0,2.02,-2.7,-.9),...M.crow(3.95,.62,-1.5,-2.3)]),'bark'),solid(M.grass(spots,3,[0x6d7038,0x8a8246,0x565f31,0x9a8a52],.24),'grass',{cast:false}),
   mist(0x9a917f,.34,clock,3.6),weather('ash',150,clock)];
 },
 field(M,clock){
  const W=0x7a6548,G=0x5d4d39,wood=[],iron=[],stone=[],cloth=[],r=dice(17);
  // Sharpened stakes against horsemen, leaning towards the enemy that came.
  const stakes=(x0,z0,x1,z1,n,seed)=>{const q=dice(seed);for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,h=q(.95,1.35),lean=q(.35,.6);if(q()<.12)continue;const g=M.merge([M.tint(new T.CylinderGeometry(.045,.055,h,7).translate(0,h/2,0),i%2?W:G),M.spike([0,h,0],[0,1,0],.24,.046,0x9a8360,1,7)]);wood.push(M.put(g.rotateX(lean).rotateZ(q(-.14,.14)),x,-.08,z,q(-.2,.2)))}};
  stakes(-4.3,-3.35,-.9,-3.75,11,3);stakes(1.0,-3.8,2.6,-3.6,5,9);
  for(const [x0,z0,x1,z1] of [[-4.4,-3.55,-.8,-3.95],[.9,-4.0,2.7,-3.8]]){const l=Math.hypot(x1-x0,z1-z0);wood.push(M.put(M.tint(new T.CylinderGeometry(.06,.06,l,8).rotateZ(PI/2),G),(x0+x1)/2,.30,(z0+z1)/2,-Math.atan2(z1-z0,x1-x0)))}
  // A cart that lost a wheel.
  const wheel=(x,y,z,rx,ry)=>{const g=M.merge([M.tint(new T.TorusGeometry(.46,.045,6,28),W),M.tint(new T.TorusGeometry(.49,.018,5,28),0x3b3a38),...Array.from({length:10},(_,i)=>M.tint(new T.BoxGeometry(.40,.045,.035).translate(.25,0,0).rotateZ(i*PI/5),W)),M.tint(new T.CylinderGeometry(.085,.085,.20,10).rotateX(PI/2),G)]);return g.rotateX(rx).rotateY(ry).translate(x,y,z)};
  const cart=M.merge([...Array.from({length:6},(_,i)=>M.wood(1.9,.045,.15,0,.02*hv(i),-.40+.16*i,i%2?W:0x49392a)),...[-.49,.49].map(z=>M.wood(2.3,.09,.08,-.1,-.05,z,G)),...[-.47,.47].flatMap(z=>[.16,.34].map(y=>M.wood(1.8,.12,.03,0,y,z,W))),...[-.85,0,.85].flatMap(x=>[-.49,.49].map(z=>M.wood(.07,.50,.05,x,.20,z,G))),M.tint(new T.CylinderGeometry(.045,.045,1.35,8).rotateX(PI/2).translate(.15,-.13,0),G),...[-.25,.25].map(z=>M.wood(.7,.06,.06,-1.1,-.06,z,W))]);
  wood.push(M.put(cart.rotateX(-.30).rotateZ(.16),4.55,.52,-2.60,.30),wheel(4.59,.50,-1.90,-.10,.30),wheel(3.45,.06,-.55,PI/2-.08,0));
  // Barrels and a broken siege mantlet.
  const barrel=c=>M.form([[.001,0],[.20,0],[.245,.18],[.255,.32],[.245,.46],[.20,.64],[.19,.62],[.001,.62]],14,null,(x,y)=>C(abs(y-.13)<.02||abs(y-.51)<.02?0x34332f:c));
  wood.push(M.put(barrel(W),3.55,0,-3.35),M.put(barrel(0x4c3c2a).rotateX(PI/2).translate(0,.24,0),3.05,0,-3.05,.9));
  for(let i=0;i<6;i++)wood.push(M.put(M.wood(.19,1.5-.22*(i%3),.05,-.5+.2*i,.72-.1*(i%3),0,i%2?W:G).rotateX(-.32).rotateZ(.06),-4.25,0,-1.9,.55));
  wood.push(M.put(M.merge([M.wood(1.3,.09,.07,0,.45,.02,G),M.wood(1.3,.09,.07,0,1.05,.02,G)]).rotateX(-.32).rotateZ(.06),-4.25,0,-1.9,.55));
  // The gallows stand further back in the fog.
  wood.push(M.wood(.15,3.3,.15,-2.9,1.65,-6.4,G),M.wood(1.7,.13,.13,-2.2,3.2,-6.4,G),M.wood(.09,.95,.09,-2.62,2.92,-6.4,G,[0,0,-.78]),M.tint(new T.CylinderGeometry(.012,.012,.9,6).translate(-1.55,2.72,-6.4),0x7a6a4c),M.tint(new T.TorusGeometry(.10,.014,6,16).translate(-1.55,2.18,-6.4),0x7a6a4c));
  for(const a of [0,2.1,4.2])wood.push(M.wood(.09,.9,.09,-2.9+cos(a)*.3,.35,-6.4+sin(a)*.3,G,[sin(a)*.7,0,-cos(a)*-.7]));
  // Steel in the mud: swords, spears, arrows, shields, a helmet.
  const sword=(x,z,a,b,ry,d=.28)=>iron.push(M.put(M.merge([M.slab([[-.024,0],[.024,0],[.018,-.80],[0,-.90],[-.018,-.80]],.010,0xa9adae),M.tint(M.box(.21,.026,.030,0,.012,0),0x6b6459),M.tint(new T.CylinderGeometry(.014,.016,.17,8).translate(0,.11,0),0x3d2a1c),M.ball(.027,0,.215,0,0x7b7466)]).translate(0,.90-d,0).rotateX(a).rotateZ(b),x,0,z,ry));
  sword(-3.3,-2.95,.14,.12,.3);sword(2.95,-2.95,-.1,-.24,-.5,.35);sword(3.75,1.7,.2,.22,1.1);sword(-3.9,1.2,-.12,.2,.7,.33);
  const pole=(x,z,h,a,b,tip=true)=>{wood.push(M.tint(new T.CylinderGeometry(.016,.019,h,7).translate(0,h/2-.15,0),0x67533a).rotateX(a).rotateZ(b).translate(x,0,z));if(tip)iron.push(M.slab([[-.035,0],[0,-.05],[.035,0],[0,.20]],.012,0x9da1a2).translate(0,h-.15,0).rotateX(a).rotateZ(b).translate(x,0,z))};
  pole(-3.55,-3.0,2.0,.10,.28);pole(3.2,-3.9,2.3,-.05,-.20);pole(-4.6,.2,1.9,.1,-.35);pole(1.9,-4.5,2.4,.1,.12);
  const arrows=dice(71);for(let i=0;i<44;i++){const a=arrows(0,6.3),q=arrows(3.5,5.2),x=cos(a)*q,z=sin(a)*q*.95;if(abs(x)<2.9&&z>-2.7&&z<3.1||z>4)continue;const g=M.merge([M.tint(new T.CylinderGeometry(.0055,.0055,.50,5).translate(0,.25,0),0x8a7450),...[0,1,2].map(k=>M.slab([[0,.40],[.016,.42],[.016,.485],[0,.50]],.003,0x9d9682).rotateY(k*2.09))]);wood.push(M.put(g.rotateX(-.55+arrows(-.2,.2)).rotateZ(arrows(-.25,.25)),x,-.06,z,.35))}
  const shield=(x,y,z,rx,ry,c,mark)=>{const o=[[-.27,.34],[0,.38],[.27,.34],[.27,.05],[.17,-.22],[0,-.42],[-.17,-.22],[-.27,.05]];cloth.push(M.merge([M.slab(o,.030,0x3a3027),M.slab(o.map(([a,b])=>[a*.93,b*.93]),.034,c),...mark]).rotateX(rx).rotateY(ry).translate(x,y,z))};
  shield(-3.5,.05,.35,-PI/2+.10,.6,0x6e1f1c,[M.tint(M.box(.10,.62,.038,0,0,0),0xb8ab8a),M.tint(M.box(.44,.10,.038,0,.07,0),0xb8ab8a)]);shield(3.35,.05,1.05,-PI/2-.08,-.8,0x2c3b4d,[M.slab([[-.24,.12],[.24,.12],[.24,.24],[-.24,.24]],.038,0xa88c48)]);shield(3.62,.40,-2.85,-.35,-.3,0x2e3a2c,[M.slab([[0,.20],[.13,0],[0,-.20],[-.13,0]],.038,0xb8ab8a)]);
  iron.push(M.form([[.235,-.055],[.225,-.035],[.145,0],[.14,.05],[.110,.11],[.055,.145],[.001,.155]],22,null,()=>C(0xa2a5a6)).rotateX(.35).rotateZ(.28).translate(-3.3,.10,-2.0));
  // A torn banner that still hangs.
  {const g=new T.PlaneGeometry(.95,1.35,16,22),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),u=(y+.675)/1.35,hem=.18*(1-u)*(abs(sin(x*17))+.5*sin(x*41+1));p.setXYZ(i,x*(1-.05*(1-u)),y+hem*(u<.35?1.6:0),.055*sin(x*9+y*2)*(1.2-u))}g.computeVertexNormals();cloth.push(M.paint(g,(x,y)=>{const t=abs(x)<.055||abs(y-.18)<.055;return C(t?0xa89a7a:0x5e1a18,.72+.3*sin(x*9+y*5))}).rotateY(.28).rotateZ(-.07).translate(-2.45,1.78,-4.35));wood.push(M.tint(new T.CylinderGeometry(.028,.034,2.75,8).translate(0,1.30,0).rotateZ(-.07),W).translate(-2.55,0,-4.38),M.wood(1.1,.045,.045,-2.42,2.44,-4.36,W,[0,.28,-.07]))}
  stone.push(...M.rubble(-3.9,-2.7,.5,.3,6,[0x5d5a52,0x4c4a44],5,.09),...M.rubble(4.4,.2,.5,.8,8,[0x5d5a52,0x4c4a44],15,.09),...M.rubble(-2.2,3.9,1.2,.3,6,[0x5d5a52],25,.05));
  const bark=[...M.tree(-5.0,-4.6,4.4,21,0x282320,.12),...M.tree(5.3,-4.9,5.2,34,0x282320,-.15),...M.tree(1.2,-8.2,5.0,55,0x2b2724),...M.crow(3.45,.60,-.55,-.6),...M.crow(-1.9,3.27,-6.4,.3),...M.crow(-3.55,.10,.45,1.1),...M.crow(.9,0,-3.35,.4),...M.crow(-.35,0,-3.25,-1.2)];
  const spots=[];for(let i=0;i<50;i++){const a=r(0,6.3),q=r(3.6,6.4),x=cos(a)*q,z=sin(a)*q*.95;if(abs(x)<3&&z>-2.8&&z<3.2||z>3.2&&abs(x)<1.2)continue;spots.push([x,z,r(.15,.5),z>3?12:26])}
  return [solid(M.merge(wood),'timber'),solid(M.merge(iron),'rusty'),solid(M.merge(cloth),'banner'),solid(M.merge(stone),'stone'),solid(M.merge(bark),'bark'),solid(M.grass(spots,13,[0x6e6540,0x857650,0x535232],.26),'grass',{cast:false}),mist(0x8d9696,.62,clock,3.2),weather('rain',520,clock)];
 },
 crypt(M,clock){
  const S=0x77736c,D=0x5d5a56,stone=[],iron=[],bones=[],wax=[],fire=[];
  // The far wall: three blind arches with shelves for the dead.
  stone.push(...M.wall(-6,6,[[6,4.6],[-6,4.6]],.5,S,{doors:[{x:-2.35,w:.78,h:1.35},{x:0,w:.78,h:1.35},{x:2.35,w:.78,h:1.35}]}).map(g=>M.put(g,0,0,-4.35)),M.aged(new T.BoxGeometry(12,4.6,.3,12,6,1).translate(0,2.3,-5.15),D));
  for(const x of [-2.35,0,2.35])for(const y of [.48,1.04,1.60]){stone.push(M.aged(M.block(1.52,.07,.52,S).translate(x,y,-4.62),S,{moss:0}));if(y<1.5)for(let i=0;i<6;i++){const k=Math.round(x*10+y*100+i*7);bones.push(...M.skullAt(x-.60+.24*i,y+.035,-4.56+.03*sin(k),.5*sin(k*1.7),1,[0xb9ab88,0xa69875,0xc4b794][(k%3+3)%3]))}}
  for(const x of [-2.35,0,2.35])for(let i=0;i<9;i++)bones.push(...M.bone(x-.55+.135*i,.06+.055*(i%3),-4.55+.05*(i%2),.42,.15*sin(i*3)+PI/2*(i%4===3?0:1)));
  // Short, heavy pillars carry the ribs of the vault.
  for(const [x,z] of [[-3.95,-3.45],[3.95,-3.45],[-4.45,-.4],[4.45,-.4],[-1.18,-3.98],[1.18,-3.98]])stone.push(...M.pier(x,z,abs(x)<2?2.0:2.3,abs(x)<2?.11:.27,S,z>-1?(x<0?1.25:.85):0));
  for(const s of [-1,1])stone.push(M.tube(M.ogive(1.2,.02,8).slice(1,-1).map(([x,y])=>[s*2.75+x,2.15+y,-3.75]),[.085,.085],S,8,30));
  // Two tombs with the dead in stone upon them.
  const tomb=(x,z,ry)=>{const list=[M.aged(M.block(.92,.14,2.05,S).translate(0,.07,0),S,{moss:0}),M.aged(M.block(.76,.50,1.86,D).translate(0,.38,0),D,{moss:0}),M.aged(M.block(.90,.12,2.02,S).translate(0,.68,0),S,{moss:0}),...[-1,1].flatMap(s=>[-.66,-.22,.22,.66].map(q=>M.tube(M.ogive(.15,.20,5).map(([a,b])=>[s*.395,.16+b,q+a]),[.018,.018],0x8d887e,6,20))),
    M.ball(1,0,.80,.05,0x8d887e,.20,.10,.62,14),M.ball(1,0,.84,-.72,0x8d887e,.095,.095,.115,14),M.tint(M.box(.34,.08,.24,0,.78,-.74),0x7f7a70),...[-1,1].map(s=>M.ball(1,s*.075,.80,.66,0x8d887e,.07,.085,.26,10)),M.ball(1,0,.91,-.20,0x8d887e,.055,.05,.10,8),M.tint(M.box(.045,.030,.95,0,.905,.25),0x8d887e),M.tint(M.box(.20,.030,.045,0,.905,-.12),0x8d887e)];return list.map(g=>M.put(g,x,0,z,ry))};
  stone.push(...tomb(-3.85,-1.55,.10),...tomb(3.9,1.15,-.12));
  stone.push(...M.rubble(3.9,-1.35,.45,.5,13,[S,D],3,.09),...M.rubble(-4.1,2.1,.6,.7,14,[S,D],9,.10),...M.rubble(-1.8,3.9,.9,.25,6,[S,D],19,.05),...M.rubble(2.5,3.9,.9,.25,6,[S,D],29,.05));
  // Loose bones in the corners, an open grave slab.
  const r=dice(41);for(const [x,z] of [[3.5,-1.5],[-3.6,1.5],[-3.5,2.7],[3.6,2.8],[3.35,-2.15]]){bones.push(...M.skullAt(x,0,z,r(-1,1)));for(let i=0;i<5;i++)bones.push(...M.bone(x+r(-.35,.35),.022,z+r(-.3,.3),r(.2,.4),r(0,3)))}
  // Braziers, candles, chains.
  for(const s of [-1,1]){const x=s*3.35,z=-2.75;iron.push(M.form([[.05,.92],[.20,.96],[.27,1.06],[.285,1.14],[.265,1.14],[.20,1.03],[.001,1.02]],14,null,()=>C(0x3c3835)).translate(x,0,z),...[0,1,2].map(i=>{const a=i*2.094+.5;return M.tube([[x+cos(a)*.30,0,z+sin(a)*.30],[x+cos(a)*.07,.52,z+sin(a)*.07],[x+cos(a)*.20,.98,z+sin(a)*.20]],[.018,.016,.016],0x34302d,6,12)}));for(let i=0;i<9;i++)wax.push(M.rock(.055,i,i%2?0x1a1210:0xff5a14,.8).translate(x+.12*cos(i*2.4),1.09,z+.12*sin(i*2.4)));fire.push([x,1.08,z+.02,.62],[x-.09,1.07,z+.05,.42],[x+.10,1.07,z+.04,.46])}
  for(const [x,y,z,h] of [[-3.62,.74,-.72,.16],[-4.02,.74,-.66,.11],[3.62,.74,.30,.14],[-.55,0,-3.62,.20],[-.42,0,-3.55,.12],[.50,0,-3.60,.16],[.62,0,-3.66,.09],[3.0,0,-3.35,.13],[-2.9,0,-3.45,.10]]){wax.push(M.tint(new T.CylinderGeometry(.024,.029,h,9).translate(x,y+h/2,z),0xd8c9a0),M.ball(.045,x,y+.003,z,0xcbbb92,1,.22,1,8));fire.push([x,y+h-.005,z,.11])}
  for(const [x,z,y] of [[-2.9,-3.3,1.55],[2.85,-3.2,1.25],[3.15,-3.3,1.75]])for(let i=0;i<(4.4-y)/.085;i++)iron.push(M.tint(new T.TorusGeometry(.034,.010,5,10).scale(.72,1.25,1),0x4b4642).rotateY(i%2*PI/2).translate(x,y+i*.085,z));
  // Daylight comes down through an iron grate.
  const lid=new T.Shape([[-26,-26],[26,-26],[26,26],[-26,26]].map(p=>new T.Vector2(...p)));lid.holes.push(new T.Path([[-2.1,-1.9],[-2.1,1.9],[2.1,1.9],[2.1,-1.9]].map(p=>new T.Vector2(...p))));
  const roof=[M.tint(new T.ShapeGeometry(lid).rotateX(PI/2),0xffffff),...[-1.4,-.7,0,.7,1.4].map(x=>M.tint(M.box(.10,.06,3.9,x,0,0),0xffffff)),...[-.95,0,.95].map(z=>M.tint(M.box(4.3,.06,.10,0,0,z),0xffffff))];
  return [solid(M.merge(stone),'stone'),solid(M.merge(bones),'bone'),solid(M.merge(iron),'rusty'),Object.assign(new T.Mesh(M.merge(wax),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,emissive:0x2a1206})),{receiveShadow:true}),gobo(M.merge(roof).translate(-.95,5.6,1.15)),flames(fire,clock),mist(0x2c2b30,.5,clock,3.4),weather('dust',170,clock)];
 },
 yard(){
  const floor=new T.Mesh(new T.PlaneGeometry(64,48),new T.MeshStandardMaterial({color:0x777a6c,roughness:.95}));floor.rotation.x=-PI/2;floor.receiveShadow=true;
  const grid=new T.GridHelper(14,28,0x64685e,0x686c61);grid.position.y=.004;
  const ring=new T.Mesh(new T.RingGeometry(2.75,2.77,96),new T.MeshBasicMaterial({color:0xc4b38a,transparent:true,opacity:.5,side:T.DoubleSide}));ring.rotation.x=-PI/2;ring.position.y=.012;
  return [floor,grid,ring];
 }
};
const hv=i=>sin(i*12.9)*.5;
/** Build one place. @returns a group; tests call this without a renderer. */
export function raise(id,clock={value:0},paint=null){
 const spec=SCENES.find(s=>s.id===id),g=new T.Group;g.name=id;if(spec.ground)g.add(ground(spec.ground,paint));g.add(...BUILD[id](masonry(helpers),clock));g.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()});return g;
}
/** The stage: lights, sky and one place at a time. The number of lights never changes, so that no shader has to be built twice. */
export function stage(scene,{calm=false,paint=null}={}){
 const clock={value:0},built=new Map,hemi=new T.HemisphereLight,key=new T.DirectionalLight,rim=new T.DirectionalLight,lamps=[0,1].map(()=>new T.PointLight(0xffffff,0,7,1.7));
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{near:.2,far:24});key.shadow.bias=-.0006;key.shadow.normalBias=.012;
 scene.add(hemi,key,rim,...lamps);scene.background=new T.Color;scene.fog=new T.Fog(0,10,40);
 let now=null;
 return {
  get spec(){return now},
  show(id){
   now=SCENES.find(s=>s.id===id)??SCENES[0];for(const g of built.values())g.visible=false;
   if(!built.has(now.id)){const g=raise(now.id,clock,paint);built.set(now.id,g);scene.add(g)}built.get(now.id).visible=true;
   scene.background.set(now.sky);scene.fog.color.set(now.sky);[scene.fog.near,scene.fog.far]=now.fog;
   hemi.color.set(now.hemi[0]);hemi.groundColor.set(now.hemi[1]);hemi.intensity=now.hemi[2];
   for(const [l,[c,k,at]] of [[key,now.key],[rim,now.rim]]){l.color.set(c);l.intensity=k;l.position.set(...at)}
   {const q=now.reach??6.5;Object.assign(key.shadow.camera,{left:-q,right:q,top:q,bottom:-q});key.shadow.camera.updateProjectionMatrix()}
   lamps.forEach((l,i)=>{const q=now.lamps[i];l.intensity=q?q[1]:0;if(q){l.color.set(q[0]);l.position.set(...q[2])}});
   return now;
  },
  step(dt){
   clock.value+=dt*(calm?.25:1);const t=clock.value;
   lamps.forEach((l,i)=>{const q=now.lamps[i];if(q)l.intensity=q[1]*(1+(calm?.04:.13)*(sin(t*9+i*2)*.5+sin(t*17.3+i*5)*.3+sin(t*5.1+i)*.4))});
  }
 };
}
