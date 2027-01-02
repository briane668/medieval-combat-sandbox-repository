import * as T from 'three';
import {forge,SPAN} from './forge.js';
// Plate armour after real harnesses, 1410 to 1600. The shapes follow the fashions of their workshops:
// the smooth early white harness, round Milan, the jousting helm bolted to the breast, fluted Maximilian plate,
// gilt bands from Greenwich and the black three-quarter armour of the heavy horse.
// Looks only, as everywhere: see suits.js.
const {sin,cos,abs,max,min,PI,atan2,hypot,exp}=Math,near=(a,s)=>exp(-a*a/(s*s));
const GILT=0xc79a45,DARK=0x080706,STRAP=0x51331c;
export function harnessParts(H,P){
 const {merge,at,tint,box}=H,{form,slab,ball,tube,press,shade}=forge(H),{torso,arm}=SPAN,sides=f=>[-1,1].flatMap(f),gold=new T.Color(GILT),W=shade(1);
 const front=(x,z)=>max(0,z/max(.001,hypot(x,z)));
 const lames=(y0,y1,r0,r1,n,step=.008)=>Array.from({length:n},(_,i)=>{const t=i/n,u=(i+1)/n;return [[r0+(r1-r0)*t,y0+(y1-y0)*t],[r0+(r1-r0)*u+step,y0+(y1-y0)*u]]}).flat();
 const edge=(r0,r1,y0,y1,step=.008)=>(x,y,z)=>y<y0-1e-3||y>y1+1e-3?W:shade(hypot(x,z)<r0+(r1-r0)*(y-y0)/(y1-y0)+step/2?.4:1.06);
 const nail=(x,y,z,tall=1,c=GILT,r=.0075)=>tint(at(new T.SphereGeometry(r,8,5).scale(1,1/tall,1),x,y,z),c);
 /** Ridges beaten into a plate, like the folds of a pleated coat. */
 const fluted=(g,n,d,y0,y1)=>{
  g=g.clone();const p=g.attributes.position,q=g.attributes.normal;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=hypot(x,z)||1,a=atan2(x,z),k=T.MathUtils.smoothstep(y,y0,y0+.06)*(1-T.MathUtils.smoothstep(y,y1-.06,y1)),w=cos(a*n)*d*k,t=sin(a*n)*.6*k;
   p.setX(i,x+x/r*w);p.setZ(i,z+z/r*w);q.setX(i,q.getX(i)+cos(a)*t);q.setZ(i,q.getZ(i)-sin(a)*t);
  }
  g.normalizeNormals();return g;
 };
 /** More rows along a profile, so that a dome has a round outline. */
 const round=R=>new T.CatmullRomCurve3(R.map(([r,y])=>new T.Vector3(r,y,0)),false,'centripetal').getPoints(R.length*4).map(p=>[max(.001,p.x),p.y]);
 /** Skirts open with the stride, see fitted() in models.js. */
 const hem=g=>{const p=g.attributes.position,z=[],x=[];for(let i=0;i<p.count;i++){const y=max(0,p.getY(i)),h=T.MathUtils.smoothstep(y,0,.3)*(1-.35*y);z.push(0,0,p.getZ(i)*y);x.push(p.getX(i)*h,0,p.getZ(i)*h*.5)}g.morphAttributes.position=[new T.Float32BufferAttribute(z,3),new T.Float32BufferAttribute(x,3)];g.morphTargetsRelative=true;return g};
 // ---- Helms ---- face(a,y) gives a point on the visor; slots and breaths are laid on the same curve.
 const visor=(face,ys,n=28,half=1.35,color)=>form(ys.map(y=>[1,y]),n,(x,y,z)=>face(atan2(x,z),y),color??((x,y)=>y===ys[0]?gold:W),-half,2*half);
 const slot=(face,a0,a1,y0,y1,c=DARK,lift=.0035)=>{const g=form([[1,y0],[1,(y0+y1)/2],[1,y1]],12,(x,y,z)=>{const a=atan2(x,z),[u,v,w]=face(a,y);return [u+sin(a)*lift,v,w+cos(a)*lift]},null,a0,a1-a0);return tint(g,c)};
 const breaths=(face,list)=>list.map(([a,y,r=.0062])=>{const [u,v,w]=face(a,y);return ball(r,u,v,w,DARK,1,1,1,8)});
 const pivots=(x,y,z=0)=>sides(s=>[tint(at(new T.CylinderGeometry(.021,.021,.014,14),s*x,y,z,0,0,PI/2),GILT),ball(.008,s*(x+.008),y,z,0x8d9094,.6,1,1,8)]);
 const roundFace=(r,snout,mid,wide)=>(a,y)=>{const k=r-.020*((y+.01)/.12)**2;return [sin(a)*k,y,cos(a)*k*1.04+snout*max(0,cos(a))**3*near(y-mid,wide)]};

 // 1410: the great bascinet, one egg of steel from crown to shoulders.
 const greatFace=roundFace(.158,.034,-.040,.085);
 const greatBascinet=merge([form(round([[.143,-.10],[.147,0],[.141,.06],[.123,.115],[.090,.155],[.047,.180],[.001,.187]]),30,(x,y,z)=>[x,y,z*1.06-(y>.1?.10*(y-.1):0)]),
  form([[.212,-.275],[.206,-.255],[.172,-.215],[.151,-.180],[.147,-.12],[.149,-.07]],30,(x,y,z)=>[x,y-(y<-.24?.020*front(x,z):0),z*1.03],(x,y)=>y<-.27?gold:W),
  visor(greatFace,[-.120,-.095,-.06,-.03,0,.03,.055,.078],30,1.30),...sides(s=>[slot(greatFace,...(s>0?[.07,.80]:[-.80,-.07]),.026,.037)]),
  ...breaths(greatFace,Array.from({length:18},(_,i)=>[.16+.14*(i%6),-.020-.024*(i/6|0)])),...breaths(greatFace,Array.from({length:6},(_,i)=>[-.16-.14*(i%3),-.030-.024*(i/3|0)])),...pivots(.155,.045,.010)]);
 // 1450: the barbuta, a Greek helm remembered in Milan. The T over eyes and mouth is edged with brass.
 const barbFace=(a,y)=>{const k=T.MathUtils.lerp(.139,.147,T.MathUtils.smoothstep(y,-.16,0));return [sin(a)*k,y,cos(a)*k*1.07+.012*near(a,.16)]};
 const barbuta=merge([form(round([[.158,-.205],[.147,-.180],[.139,-.150],[.139,-.10],[.144,-.04],[.147,.01],[.144,.055],[.128,.110],[.095,.152],[.050,.177],[.001,.184]]),36,(x,y,z)=>[x,y-(y<-.17?.030*max(0,-z/.15):0),z*1.07+.012*near(atan2(x,z),.16)*(y<.06)+.006*near(x,.012)],(x,y)=>y<-.2?gold:W),
  ...sides(s=>[slot(barbFace,...(s>0?[0,.66]:[-.66,0]),-.014,.044,GILT,.0030),slot(barbFace,...(s>0?[0,.13]:[-.13,0]),-.150,0,GILT,.0030)]),
  ...sides(s=>[slot(barbFace,...(s>0?[.055,.60]:[-.60,-.055]),-.005,.035,DARK,.0060)]),slot(barbFace,-.075,.075,-.143,-.012,DARK,.0060),
  ...Array.from({length:12},(_,i)=>{const a=(i+.5)/12*PI*2;return nail(sin(a)*.144,.066,cos(a)*.152)})]);
 // 1485: the frog-mouthed helm. Its wearer sees only while leaning forward; the lance meets a wall.
 const frogFace=(a,y)=>{const u=T.MathUtils.smoothstep(y,-.20,.035),k=.150+.006*u;return [sin(a)*k,y+.010*front(sin(a),cos(a))*u,cos(a)*k*1.02+(.018+.070*u)*max(0,cos(a))**2+.016*near(a,.14)*u]};
 const frogHelm=merge([form(round([[.149,-.06],[.151,.02],[.150,.055],[.140,.090],[.112,.122],[.062,.142],[.001,.148]]),32,(x,y,z)=>[x,y,z*1.04+.030*front(x,z)**2*(1-max(0,y)/.16)+.006*near(x,.014)]),
  form([[.205,-.290],[.198,-.262],[.168,-.222],[.153,-.190],[.150,-.12],[.150,-.05]],32,(x,y,z)=>[x,y,z*1.02+.016*front(x,z)],(x,y)=>y<-.28?gold:W),
  visor(frogFace,[-.205,-.16,-.10,-.04,0,.020,.030],32,1.45,(x,y)=>y>.028?gold:W),
  slot((a,y)=>[sin(a)*.151,y,cos(a)*.157+.030*max(0,cos(a))**2],-1.05,1.05,.030,.064,DARK,.002),
  ...sides(s=>[nail(s*.150,-.02,.030),nail(s*.152,-.11,.030),nail(s*.120,-.262,.165),ball(.010,s*.050,-.262,.200,0x8d9094)]),...breaths(frogFace,[0,1,2,3,4,5].map(i=>[-.55-.13*(i%3),-.06-.03*(i/3|0),.007]))]);
 // 1515: bellows visor and a fluted skull.
 const bellowsFace=(a,y)=>{const k=.149-.016*((y+.01)/.11)**2+.0055*sin(y*165)*front(sin(a),cos(a));return [sin(a)*k,y,cos(a)*k*1.03+.030*max(0,cos(a))**2*near(y+.035,.07)]};
 const bellows=merge([fluted(form(round([[.100,-.130],[.131,-.070],[.140,.02],[.136,.07],[.117,.118],[.084,.152],[.045,.170],[.001,.176]]),72,(x,y,z)=>[x,y,z*1.06]),16,.0035,-.02,.175),
  tube([[0,.060,.142],[0,.130,.108],[0,.180,.020],[0,.160,-.075],[0,.075,-.140]],[.006,.008,.009,.008,.005],0xe0e0dc,8,24),
  visor(bellowsFace,Array.from({length:30},(_,i)=>-.118+i*.0068),34,1.38),...sides(s=>[slot(bellowsFace,...(s>0?[.08,.86]:[-.86,-.08]),.030,.041)]),
  ...breaths(bellowsFace,sides(s=>Array.from({length:12},(_,i)=>[s*(.18+.17*(i%4)),.006-.038*(i/4|0),.0055]))),...pivots(.146,.045)]);
 // 1555: close helmet with a high comb, banded in etched gold.
 const closeFace=(a,y)=>{const k=.147-.018*((y+.01)/.12)**2;return [sin(a)*k,y,cos(a)*k*1.03+.052*max(0,cos(a))**4*near(y+.045,.06)]};
 const comb=(h)=>slab([[.146,.045],[.140,.100+h*.35],[.100,.150+h*.8],[.030,.178+h],[-.050,.172+h*.95],[-.115,.125+h*.7],[-.150,.050+h*.15],[-.10,.10],[0,.145],[.10,.10]],.011,0xffffff).rotateY(-PI/2);
 const skullR=round([[.097,-.130],[.130,-.070],[.139,.02],[.134,.07],[.114,.118],[.082,.150],[.044,.167],[.001,.172]]);
 const gildedHelm=merge([form(skullR,30,(x,y,z)=>[x,y,z*1.05]),tint(comb(.050),0xffffff),tube([[0,.045,.149],[0,.118,.142],[0,.190,.102],[0,.229,.030],[0,.220,-.050],[0,.160,-.118],[0,.055,-.152]],[.0065,.0065,.0065],GILT,8,30),
  visor(closeFace,[-.118,-.09,-.06,-.03,0,.03,.058,.072],30,1.38),...sides(s=>[slot(closeFace,...(s>0?[.07,.84]:[-.84,-.07]),.022,.033),slot(closeFace,...(s>0?[.34,.44]:[-.44,-.34]),-.112,.012,GILT),slot(closeFace,...(s>0?[1.0,1.10]:[-1.10,-1.0]),-.112,.066,GILT)]),
  ...breaths(closeFace,sides(s=>Array.from({length:6},(_,i)=>[s*(.14+.085*(i%2)),-.014-.026*(i/2|0),.0055]))),...pivots(.144,.040)]);
 // 1600: the helm of Savoy, whose visor is a dead man's face.
 const deadFace=(a,y)=>{const k=.146-.024*((y+.005)/.125)**2;return [sin(a)*k,y,cos(a)*k*1.04+.010*near(a,.5)*near(y+.07,.05)+.022*near(a,.11)*near(y+.022,.030)-.008*near(abs(a)-.36,.16)*near(y-.014,.026)]};
 const deathHelm=merge([form(skullR,30,(x,y,z)=>[x,y,z*1.05]),tint(comb(.012),0xffffff),visor(deadFace,Array.from({length:24},(_,i)=>-.135+i*.0092),44,1.38,(x,y)=>y<-.13?shade(.5):W),
  ...sides(s=>[...(()=>{const ringAt=(k,l)=>(t)=>{const q=t*PI*2,[x,y,z]=deadFace(s*.37+cos(q)*.20*k,.008+sin(q)*.027*k);return [x,y,z+l]},rim=ringAt(1,.003),
    eye=new T.CircleGeometry(1,24),p=eye.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),[x,y,z]=deadFace(s*.37+a*.19,.008+b*.026);p.setXYZ(i,x+sin(s*.37)*.005,y,z+.006)}
    return [tint(eye,DARK),tube(Array.from({length:25},(_,i)=>rim(i/24)),[.0045,.0045],0xffffff,7,48)]})(),
   tube(Array.from({length:9},(_,i)=>{const a=s*(.06+.075*i),[x,y,z]=deadFace(a,.040+.010*sin(i/8*PI));return [x,y,z+.002]}),[.003,.0075,.007,.003],0xffffff,7,20),
   slot(deadFace,...(s>0?[.03,.10]:[-.10,-.03]),-.054,-.043,DARK,.004)]),
  slot(deadFace,-.44,.44,-.101,-.063,DARK,.003),...[-.072,-.092].flatMap(y=>Array.from({length:9},(_,i)=>slot(deadFace,(i-4)*.092-.036,(i-4)*.092+.036,y-.0075,y+.0075,0xffffff,.0065))),...pivots(.143,.045),
  ...Array.from({length:14},(_,i)=>{const a=PI+(i-6.5)*.20;return nail(sin(a)*.137,-.055,cos(a)*.144,1,0x8d9094,.006)})]);

 // ---- Breasts and backs ----
 const trunk=(R,n,belly,at0,wide,ridge=.006)=>form(R,n,(x,y,z)=>[x,y,z*.80+front(x,z)*(belly*near(y-at0,wide)+ridge*near(x,.018))]);
 const belt=(r=.165)=>[tint(at(new T.CylinderGeometry(r,r+.003,.055,28,1,true),0,.055,0).scale(1,1,.84),STRAP)];
 const neck=(c)=>form(lames(.92,1.13,.132,.094,3),28,(x,y,z)=>[x,y,z*.92],(x,y)=>y>1.115?c??gold:shade(.86));
 const globeR=[[.172,-.06],[.162,.05],[.163,.14],[.178,.30],[.196,.50],[.204,.66],[.196,.80],[.158,.93],[.112,1.0]];
 const globeBody=trunk(globeR,34,.030,.55,.28,.002);
 const disc=(s,r=.046)=>[tint(at(new T.CylinderGeometry(r,r*.94,.010,20),0,0,0,PI/2).scale(1,1/torso,1).translate(s*.150,.825,.158),0xffffff),nail(s*.150,.825,.166,torso,GILT,.012)];
 const globe=merge([globeBody,neck(),...belt(.168),...sides(s=>disc(s)),tint(box(.040,.052,.016,0,.055,.148),GILT)]);
 // Milan: a second plate climbs from the waist to a point and is strapped to the breast.
 const placard=form([[.168,-.02],[.168,.10],[.174,.24],[.188,.40],[.199,.47],[.200,.48]],44,(x,y,z)=>[x,y+.24*front(x,z)**2*near(x,.09)*max(0,y)/.48,z*.80+front(x,z)*(.008+.030*near(y-.55,.28))],(x,y)=>y>.475?gold:W);
 const milan=merge([globeBody,placard,neck(),...belt(.170),press(tint(box(.020,.13,.006,0,.725,0).toNonIndexed(),STRAP),globeBody,.003),press(tint(box(.030,.030,.008,0,.735,0).toNonIndexed(),GILT),globeBody,.004)]);
 // Jousting breast: box-like on the right for the lance rest, a grandguard bolted over the left shoulder.
 const joustBody=trunk(globeR,34,.042,.60,.24,.012);
 const guard=form([[.222,.34],[.236,.50],[.244,.70],[.238,.86],[.214,.99],[.196,1.04]],22,(x,y,z)=>[x,y,z*.90+.010],(x,y)=>y<.35||y>1.03?gold:W,-.10,1.62);
 const joust=merge([joustBody,guard,neck(),...belt(.170),...[[.08,.44],[.20,.62],[.06,.84],[.19,.90]].map(([x,y])=>nail(x,y,Math.sqrt(max(0,.244*.244-x*x))*.90+.010,torso,GILT,.011)),
  tube([[-.085,.66,.190],[-.100,.66,.235],[-.108,.685,.262],[-.108,.74,.268]],[.013,.012,.010,.007],0xe0e0dc,8,12),tint(box(.050,.085,.014,-.085,.665,.190),0xe0e0dc)]);
 const flutedBody=fluted(trunk(globeR,120,.034,.50,.26,0),18,.0055,.10,.88);
 const maxplate=merge([flutedBody,neck(),...belt(.168),...sides(s=>[press(tube([[s*.004,.865,0],[s*.065,.880,0],[s*.125,.845,0]],[.006,.008,.004],0xe6e6e2,8,14),globeBody,.006)])]);
 // Peascod: the breast dips to a point over the belly, as the doublets of the day did.
 const peaBody=trunk([[.172,-.06],[.164,.04],[.168,.14],[.176,.30],[.190,.50],[.200,.68],[.194,.81],[.158,.93],[.112,1.0]],34,.056,.20,.24,.014);
 const stripe=(x0,x1,y0,y1,w,c=GILT)=>{const g=tint(new T.PlaneGeometry(w,1,3,16),c),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)+.5;p.setXYZ(i,p.getX(i)+x0+(x1-x0)*t,y0+(y1-y0)*t,0)}return press(g,peaBody,.003)};
 const gildedPlate=merge([peaBody,neck(),...belt(.170),stripe(0,0,.12,.90,.026),...sides(s=>[stripe(s*.060,s*.095,.13,.86,.018),stripe(s*.112,s*.142,.16,.76,.014)])]);
 const blackPlate=merge([peaBody,neck(shade(.6)),...belt(.170),...sides(s=>[...Array.from({length:6},(_,i)=>nail(s*(.020+.021*i),.885-.004*i*i,.150-.0035*i*i,torso,GILT,.0065))])]);

 // ---- Skirts, tassets, shoulders ----
 const hoops=hem(form(lames(-.06,.96,.158,.214,6,.008),34,(x,y,z)=>[x,y,z*.86],edge(.158,.214,-.06,.96)));
 const tassetWide=form([...lames(-.04,.60,.100,.108,3,.007),[.108,.66],[.100,.72]],18,(x,y,z)=>[x,y+(y>.55?.10*(1-min(1,abs(atan2(x,z))/1.3)):0),z*1.02+.008*near(x,.02)],(x,y,z)=>y>.70?gold:edge(.100,.108,-.04,.60,.007)(x,y,z),-1.45,2.9);
 // Thirteen lames from hip to knee, worn over the breeches instead of cuisses.
 const lobster=form(lames(-.04,1.0,.104,.084,11,.006),20,(x,y,z)=>[x,y,z*1.04],edge(.104,.084,-.04,1.0,.006),-1.75,3.5);
 const gardbrace=merge([P.pauldron.clone().scale(1.10,1,1.10),form([[.001,-.02],[.050,-.014],[.074,.002],[.080,.016]],24,(x,y,z)=>[x,-y,z/arm*.9],(x,y)=>y>.014?gold:W).rotateX(PI/2).scale(1,1,.5).translate(0,.06,.118),
  form([[.108,-.16],[.118,-.22],[.120,-.38],[.116,-.50]],16,(x,y,z)=>[x,y,z*1.05],(x,y)=>y<-.48?gold:W,-.95,1.9)]);
 const flutedShoulder=fluted(form([[.001,-.290],[.050,-.268],[.086,-.190],[.103,-.070],[.107,.060],...lames(.085,.54,.096,.068,5)],72,(x,y,z)=>[x,y,z*1.12],edge(.096,.068,.085,.54)),12,.0045,-.24,.08);
 const flutedThigh=fluted(form([[.068,.02],[.087,.06],[.086,.3],[.075,.6],[.062,.84],[.056,.87]],72),12,.0040,.06,.84);
 const flutedShin=fluted(form([[.048,.06],[.056,.1],[.063,.26],[.060,.42],[.047,.7],[.043,.86],[.051,1]],60,(x,y,z)=>[x,y,z*(z<0?1.15:1.02)]),10,.0025,.10,.84);
 const flutedShoe=fluted(P.bear.clone().rotateX(-PI/2),9,.0022,-.02,.18).rotateX(PI/2);
 const band=(R,angles,w,lift=.0035)=>angles.map(a=>tint(form(R.map(([r,y])=>[r+lift,y]),3,null,null,a-w/2,w),GILT));
 const giltArm=merge([P.rarm,...band([[.060,.58],[.055,.72],[.050,.88]],[0,2.1,-2.1],.36)]),giltFore=merge([P.rfore,...band([[.043,.02],[.050,.12],[.052,.3],[.043,.56]],[0,2.1,-2.1],.36)]);
 const giltThigh=merge([P.rthigh,...band([[.085,.06],[.084,.3],[.073,.6],[.060,.84]],[-.85,.85],.24),...band([[.097,.06],[.096,.3],[.085,.6],[.072,.84]],[0],.20)]),giltShin=merge([P.rshin,...band([[.054,.1],[.061,.26],[.058,.42],[.045,.7],[.042,.86]],[-1.0,1.0],.30),...band([[.066,.1],[.073,.26],[.070,.42],[.057,.7],[.054,.86]],[0],.22)]);
 const giltShoulder=merge([P.pauldron,...[-.9,0,.9].map(a=>tint(form([[.101,-.19],[.114,-.13],[.108,-.07],[.116,-.02],[.110,.055]].map(([r,y])=>[r+.002,y]),4,(x,y,z)=>[x,y,z*1.12],null,a-.10,.20),GILT))]);
 const boot=merge([form([[.064,.02],[.074,.05],[.072,.16],[.064,.34],[.058,.62],[.054,.84],[.060,.98]],20,(x,y,z)=>[x,y+(y<.03?.05*front(x,z):0),z*1.08],(x,y)=>new T.Color(0x3a2618).multiplyScalar(y<.06?1.5:1)),tint(at(new T.CylinderGeometry(.061,.061,.030,18,1,true),0,.80,0),0x1f140d)]);
 return {greatBascinet,barbuta,frogHelm,bellows,gildedHelm,deathHelm,globe,milan,joust,maxplate,gildedPlate,blackPlate,hoops,tassetWide,lobster,gardbrace,flutedShoulder,flutedThigh,flutedShin,flutedShoe,giltArm,giltFore,giltThigh,giltShin,giltShoulder,boot};
}
