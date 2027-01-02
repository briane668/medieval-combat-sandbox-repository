import * as T from 'three';
import {forge,hash} from './forge.js';
import {finish} from './surface.js';
// Tools to build a place with: masonry, pointed arches, trees, rubble, fire, weather. All shapes stand in world metres.
const {sin,cos,abs,max,min,PI,hypot,sqrt}=Math;
export const C=(h,k=1)=>new T.Color(h).multiplyScalar(k);
/** Random numbers that are the same at every visit. */
export const dice=n=>{const r=(a=0,b=1)=>a+(b-a)*hash(++n*1.37);return r};
export function masonry(H){
 const {merge,at,tint,box,paint}=H,{form,slab,ball,spike,tube}=forge(H);
 const put=(g,x=0,y=0,z=0,ry=0)=>g.rotateY(ry).translate(x,y,z);
 /** Tone that changes from place to place, darker and greener near the ground. */
 const aged=(g,c,{moss=.5,ground=.5}={})=>{const a=C(c),b=C(0x3f4a2a);return paint(g,(x,y,z)=>{const k=.86+.20*sin(x*3.1+z*2.3)*sin(y*2.7+x),q=a.clone().multiplyScalar(k*(1-ground*.45*max(0,1-y/.7)));return q.lerp(b,moss*.55*max(0,1-y/.9)*(.5+.5*sin(x*5+z*7)))})};
 /** A dressed stone with worn corners. */
 const block=(w,h,d,c,r=dice(w*97+h*31+d*7))=>{const g=new T.BoxGeometry(w,h,d,2,2,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=[p.getX(i)/w*2,p.getY(i)/h*2,p.getZ(i)/d*2],far=q.filter(v=>abs(v)>.9).length,k=1-[0,0,.035,.10][far]*(.6+hash(q[0]*3+q[1]*5+q[2]*7+w*9));p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}const f=g.toNonIndexed();f.computeVertexNormals();return tint(f,c)};
 const rock=(r,seed,c,flat=.7)=>{const g=new T.IcosahedronGeometry(r,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.78+.42*hash(Math.round(x/r*9)*3.1+Math.round(y/r*9)*7.7+Math.round(z/r*9)*1.3+seed);p.setXYZ(i,x*k,y*k*flat,z*k)}g.computeVertexNormals();return tint(g,c)};
 /** Fallen stones: cut blocks and broken ones, piled towards the middle. */
 const rubble=(x,z,wide,deep,n,colors,seed,size=.13)=>{const r=dice(seed);return Array.from({length:n},(_,i)=>{const a=r(0,2*PI),q=sqrt(r()),s=size*r(.5,1.5),c=colors[i%colors.length],g=i%3?rock(s,seed+i,c):block(s*2.4,s*1.4,s*1.6,c);g.rotateZ(r(-.5,.5)).rotateX(r(-.4,.4));return put(g,x+cos(a)*q*wide,s*.35+(1-q)*size*1.7*(i%2),z+sin(a)*q*deep,r(0,6))})};
 /** The line of a pointed arch, from the left foot over the top to the right foot. w: half the opening, h: up to the spring. */
 const ogive=(w,h,n=8,x=0,sharp=1)=>{const R=w*(1+sharp),t1=Math.acos((R-w)/R),L=Array.from({length:n+1},(_,i)=>{const t=i/n*t1;return [R-w-R*cos(t),h+R*sin(t)]}),p=[[-w,0],...L,...L.slice(0,-1).reverse().map(([a,b])=>[-a,b]),[w,0]];return p.map(([a,b])=>[a+x,b])};
 const apex=(w,h,sharp=1)=>h+w*sqrt(1+2*sharp);
 /** A wall in the x-y plane. doors stand on the ground, windows are holes with a sill. top: [x, y] from right to left. */
 const wall=(x0,x1,top,d,c,{doors=[],windows=[]}={})=>{
  const line=[[x0,0]];for(const o of [...doors].sort((a,b)=>a.x-b.x))line.push(...ogive(o.w,o.h,8,o.x,o.sharp));line.push([x1,0],...top);
  const s=new T.Shape(line.map(p=>new T.Vector2(...p)));
  for(const o of windows)s.holes.push(new T.Path((o.r?Array.from({length:28},(_,i)=>[o.x+o.r*cos(-i/28*2*PI),o.y+o.r*sin(-i/28*2*PI)]):ogive(o.w,o.h,8,o.x,o.sharp).map(([x,y])=>[x,y+o.y]).reverse()).map(p=>new T.Vector2(...p))));
  const g=aged(new T.ExtrudeGeometry(s,{depth:d-.05,bevelEnabled:true,bevelThickness:.025,bevelSize:.018,bevelSegments:1}).translate(0,0,-d/2+.025),c),list=[g],pale=C(c).multiplyScalar(1.22).getHex();
  for(const o of doors)for(const [out,r,z] of [[.03,.050,d/2],[.12,.036,d/2+.01]])list.push(tube(ogive(o.w+out,o.h,8,o.x,o.sharp).map(([x,y])=>[x,y,z]),[r,r],pale,7,44));
  for(const o of windows)if(!o.r)list.push(tube(ogive(o.w+.03,o.h,8,o.x,o.sharp).map(([x,y])=>[x,y+o.y,d/2]),[.035,.035],pale,6,36),...(o.plain?[]:tracery(o,pale)));else list.push(at(tint(new T.TorusGeometry(o.r+.04,.055,7,36),pale),o.x,o.y,d/2),...wheel(o,pale));
  return list;
 };
 /** Two lights and a ring above them. */
 const tracery=(o,c)=>{const w=o.w/2,y=o.y,h=o.h*.92;return [tint(box(.055,h,.07,o.x,y+h/2,0),c),...[-1,1].map(s=>tube(ogive(w*.96,h,6,o.x+s*w).slice(1,-1).map(([x,v])=>[x,v+y,0]),[.026,.026],c,6,22)),at(tint(new T.TorusGeometry(w*.52,.026,6,18),c),o.x,y+h+w*1.75,0)]};
 const wheel=(o,c)=>[at(tint(new T.TorusGeometry(o.r*.30,.032,6,20),c),o.x,o.y,0),...Array.from({length:8},(_,i)=>{const a=i*PI/4;return tint(box(o.r*.72,.045,.06,o.r*.64,0,0).rotateZ(a).translate(o.x,o.y,0),c)}),...Array.from({length:8},(_,i)=>{const a=(i+.5)*PI/4;return at(tint(new T.TorusGeometry(o.r*.20,.022,5,14),c),o.x+cos(a)*o.r*.74,o.y+sin(a)*o.r*.74,0)})];
 /** A pier with four shafts, a foot and a capital. cut: broken off at this height. */
 const pier=(x,z,h,r,c,cut=0)=>{
  const top=cut||h,pale=C(c,1.15).getHex(),list=[aged(new T.CylinderGeometry(r*1.75,r*1.9,.16,8).rotateY(PI/8).translate(0,.08,0),c),form([[r*1.55,.16],[r*1.6,.20],[r*1.35,.26],[r*1.42,.31],[r,.37]],16,null,()=>C(c)),aged(new T.CylinderGeometry(r*.92,r*.92,top-.3,12).translate(0,top/2+.15,0),c),
   ...[0,1,2,3].map(i=>aged(new T.CylinderGeometry(r*.34,r*.34,top-.3,8).translate(cos(i*PI/2+PI/4)*r,top/2+.15,sin(i*PI/2+PI/4)*r),pale))];
  if(!cut)list.push(form([[r*1.1,h-.30],[r*1.22,h-.26],[r*1.1,h-.22],[r*1.5,h-.06],[r*1.75,h-.04],[r*1.75,h+.04],[.001,h+.04]],16,null,()=>C(pale)));
  else list.push(rock(r*1.15,x*7+z,c,.5).translate(0,top,0));
  return list.map(g=>put(g,x,0,z));
 };
 /** A bare tree. Every branch splits until it is a twig. */
 const tree=(x,z,h,seed,c=0x2b241e,lean=0)=>{
  const r=dice(seed),list=[],grow=(p,way,l,w,k)=>{
   const pts=[p],d=way.clone();for(let i=1;i<=3;i++){d.add(new T.Vector3(r(-.28,.28),r(-.06,.20),r(-.28,.28))).normalize();pts.push(pts.at(-1).clone().addScaledVector(d,l/3))}
   list.push(tube(pts.map(v=>v.toArray()),[w,w*.62],c,k>2?8:5,k>2?9:5));if(!k)return;
   for(let n=k>2?4:3,i=0;i<n;i++){const a=r(0,6.3),q=d.clone().multiplyScalar(.75).add(new T.Vector3(cos(a),r(-.1,.5),sin(a)).multiplyScalar(.85)).normalize();grow(pts[i%2+2],q,l*r(.52,.78),w*.56,k-1)}
  };
  grow(new T.Vector3,new T.Vector3(lean,1,0).normalize(),h*.42,h*.042,4);
  for(let i=0;i<6;i++){const a=i*1.05+r(0,.5);list.push(tube([[0,h*.07,0],[cos(a)*h*.05,.07,sin(a)*h*.05],[cos(a)*h*.13,-.02,sin(a)*h*.13]],[h*.024,h*.018,.006],c,6,8))}
  return list.map(g=>put(g,x,0,z));
 };
 /** Blades of grass, one triangle to each side. */
 const grass=(spots,seed,colors,tall=.22)=>{const r=dice(seed),P=[],N=[],K=[];for(const [x,z,wide,n] of spots)for(let i=0;i<n;i++){const a=r(0,6.3),q=sqrt(r())*wide,X=x+cos(a)*q,Z=z+sin(a)*q,b=r(0,6.3),h=tall*r(.45,1.3),w=.007+h*.022,lx=cos(r(0,6.3))*h*.45,lz=r(-.3,.3)*h,c=C(colors[i%colors.length],r(.7,1.15));const A=[X-cos(b)*w,0,Z-sin(b)*w],B=[X+cos(b)*w,0,Z+sin(b)*w],E=[X+lx,h,Z+lz];/* both faces look up, so that none is black */P.push(...A,...B,...E,...B,...A,...E);for(let j=0;j<6;j++){N.push(0,1,.15);const k=j%3<2?.55:1.25;K.push(c.r*k,c.g*k,c.b*k)}}const g=new T.BufferGeometry;for(const [n,v] of [['position',P],['normal',N],['color',K]])g.setAttribute(n,new T.Float32BufferAttribute(v,3));return g};
 /** Gravestones: a round head, a pointed one, a ringed cross. */
 const grave=(x,z,kind,c,ry=0,tilt=0,s=1)=>{
  const g=kind==='cross'?[slab([[-.085,0],[.085,0],[.055,.72],[.30,.70],[.30,.86],[.055,.84],[.07,1.10],[-.07,1.10],[-.055,.84],[-.30,.86],[-.30,.70],[-.055,.72]],.11,c),tint(new T.TorusGeometry(.20,.032,6,24).translate(0,.78,0),c),tint(box(.44,.16,.30,0,.08,0),c)]
   :[slab(kind==='round'?[[-.24,0],[.24,0],[.25,.52],...Array.from({length:9},(_,i)=>[.25*cos(i/8*PI),.52+.24*sin(i/8*PI)]),[-.25,.52]]:[[-.24,0],[.24,0],...ogive(.24,.50).slice(1,-1).reverse()],.12,c),...[.30,.38,.46].map(y=>tint(box(.28-(y>.4?.08:0),.014,.01,0,y,.062),0x2a2a26)),tint(box(.016,.17,.01,0,.60,.062),0x2a2a26),tint(box(.10,.016,.01,0,.63,.062),0x2a2a26)];
  return g.map(q=>put(aged2(q).scale(s,s,s).rotateZ(tilt).rotateX(-tilt*.6),x,-.02,z,ry));
 };
 const aged2=g=>{const p=g.attributes.position,c=g.attributes.color,m=C(0x45502e);for(let i=0;i<c.count;i++){const k=max(0,1-p.getY(i)/.35)*.5,q=new T.Color(c.getX(i),c.getY(i),c.getZ(i)).lerp(m,k);c.setXYZ(i,q.r,q.g,q.b)}return g};
 const skullAt=(x,y,z,ry=0,s=1,c=0xb9ab88)=>[ball(.078,0,.078,0,c,.92,1,1.12),tint(box(.072,.045,.07,0,.020,.048),C(c,.86).getHex()),...[-1,1].map(k=>ball(.020,k*.030,.072,.074,0x0c0a08,1,1,.6,8)),spike([0,.038,.088],[0,1,-.1],.026,.010,0x0c0a08,1,3)].map(g=>put(g.scale(s,s,s),x,y,z,ry));
 const bone=(x,y,z,l,ry,c=0xaea07e)=>[tube([[-l/2,0,0],[0,.008,0],[l/2,0,0]],[.020,.011,.020],c,6,8),...[-1,1].map(s=>ball(.022,s*l/2,0,.011,c,1,1,1.3,6))].map(g=>put(g,x,y,z,ry));
 const wood=(w,h,d,x,y,z,c=0x4a3826,[rx,ry,rz]=[0,0,0])=>at(paint(new T.BoxGeometry(w,h,d),()=>C(c)).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))),x,y,z);
 const crow=(x,y,z,ry)=>[ball(1,0,.085,0,0x0b0b0e,.050,.055,.095,10),ball(.036,0,.145,.070,0x0b0b0e),spike([0,.143,.10],[0,-.12,1],.05,.012,0x1c1a18,1,5),slab([[-.022,0],[.022,0],[.034,.12],[-.034,.12]],.010,0x08080a).rotateX(-PI/2-.25).translate(0,.075,-.06),...[-1,1].map(s=>tint(box(.006,.045,.006,s*.018,.018,.01),0x171412))].map(g=>put(g,x,y,z,ry));
 /** The dead in stone upon it. */
 const tomb=(x,z,S,D,ry=0,k=1)=>{const list=[aged(block(.92,.14,2.05,S).translate(0,.07,0),S,{moss:0}),aged(block(.76,.50,1.86,D).translate(0,.38,0),D,{moss:0}),aged(block(.90,.12,2.02,S).translate(0,.68,0),S,{moss:0}),...[-1,1].flatMap(s=>[-.66,-.22,.22,.66].map(q=>tube(ogive(.15,.20,5).map(([a,b])=>[s*.395,.16+b,q+a]),[.018,.018],0x8d887e,6,20))),
    ball(1,0,.80,.05,0x8d887e,.20,.10,.62,14),ball(1,0,.84,-.72,0x8d887e,.095,.095,.115,14),tint(box(.34,.08,.24,0,.78,-.74),0x7f7a70),...[-1,1].map(s=>ball(1,s*.075,.80,.66,0x8d887e,.07,.085,.26,10)),ball(1,0,.91,-.20,0x8d887e,.055,.05,.10,8),tint(box(.045,.030,.95,0,.905,.25),0x8d887e),tint(box(.20,.030,.045,0,.905,-.12),0x8d887e)];return list.map(g=>put(g.scale(k,1,k),x,0,z,ry))};
 const barrel=c=>form([[.001,0],[.20,0],[.245,.18],[.255,.32],[.245,.46],[.20,.64],[.19,.62],[.001,.62]],14,null,(x,y)=>C(abs(y-.13)<.02||abs(y-.51)<.02?0x34332f:c));
 const brazier=(x,z)=>[form([[.05,.92],[.20,.96],[.27,1.06],[.285,1.14],[.265,1.14],[.20,1.03],[.001,1.02]],14,null,()=>C(0x3c3835)).translate(x,0,z),...[0,1,2].map(i=>{const a=i*2.094+.5;return tube([[x+cos(a)*.30,0,z+sin(a)*.30],[x+cos(a)*.07,.52,z+sin(a)*.07],[x+cos(a)*.20,.98,z+sin(a)*.20]],[.018,.016,.016],0x34302d,6,12)})];
 return {merge,at,tint,box,paint,form,slab,ball,spike,tube,put,aged,block,rock,rubble,ogive,apex,wall,pier,tree,grass,grave,skullAt,bone,wood,crow,tomb,barrel,brazier};
}
// ---- Made of ---- one material for each kind of thing, shared by all places.
const looks=new Map;
export const look=kind=>{if(!looks.has(kind))looks.set(kind,finish(new T.MeshStandardMaterial({vertexColors:true}),kind));return looks.get(kind)};
export function solid(parts,kind,{cast=true}={}){const m=new T.Mesh(parts,look(kind));m.castShadow=cast;m.receiveShadow=true;return m}
/** Shapes the light only: bars or a hole that nobody sees, but whose shadow falls on the floor. */
export function gobo(g){const m=new T.Mesh(g,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}));m.castShadow=true;return m}
const VALUE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
/** Tongues of fire at [x, y, z, height]. They stand upright and face the front. */
export function flames(list,clock){
 const P=[],U=[],S=[];list.forEach(([x,y,z,h],k)=>{const w=h*.42;for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){P.push(x+(u-.5)*2*w,y+v*h,z);U.push(u,v);S.push(k*7.3)}});
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('seed',new T.Float32BufferAttribute(S,1));
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,vertexShader:'attribute float seed;varying vec2 q;varying float s;void main(){q=uv;s=seed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float clock;varying vec2 q;varying float s;${VALUE}void main(){float t=clock*1.9+s,y=q.y,x=(q.x-.5)*2.;x+=(n2(vec2(y*2.6-t*1.5,s))-.5)*1.1*y;float r=abs(x)/(.62*pow(1.-y,.65)*(.55+.45*smoothstep(0.,.18,y))+.001),n=n2(vec2(x*3.,y*3.5-t*2.1)+s);float a=smoothstep(1.,.25,r+n*.55*y+y*.25)*smoothstep(0.,.07,y);vec3 c=mix(vec3(1.,.22,.02),vec3(1.,.78,.34),smoothstep(.75,.05,r+y*.55));gl_FragColor=vec4(c*a*1.25,a);}`}));
 m.renderOrder=3;return m;
}
/** Things in the air, moved by the graphics card alone, in a space that goes along with `centre`. kind: 'rain', 'ash', 'dust' or 'ember'. */
export function weather(kind,n,clock,centre={value:new T.Vector2}){
 const r=dice(kind.length*31),rain=kind==='rain',P=[],S=[],V={rain:[-.9,-9.5,.2],ash:[.22,-.20,.05],dust:[.05,-.018,.03],ember:[.10,.42,0]}[kind],color={rain:[.62,.68,.74,.20],ash:[.72,.70,.66,.50],dust:[.95,.86,.66,.34],ember:[1,.42,.08,.9]}[kind];
 for(let i=0;i<n;i++){const p=[r(-8,8),r(0,6),r(-8,6)],s=r();P.push(...p);S.push(s,0);if(rain){P.push(...p);S.push(s,1)}}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('seed',new T.Float32BufferAttribute(S,2));
 const m=new T.ShaderMaterial({uniforms:{clock,centre,drift:{value:new T.Vector3(...V)},tone:{value:new T.Vector4(...color)},size:{value:{ash:5,dust:3.2,ember:4}[kind]??1}},transparent:true,depthWrite:false,blending:kind==='ember'||kind==='dust'?T.AdditiveBlending:T.NormalBlending,
  vertexShader:`uniform float clock,size;uniform vec2 centre;uniform vec3 drift;attribute vec2 seed;varying float k;void main(){vec3 p=position+drift*clock*(.7+.6*seed.x);p.xz+=${rain?'0.':'vec2(sin(clock*.7+seed.x*40.),cos(clock*.6+seed.x*31.))*.16'};p=vec3(mod(p.x+8.-centre.x,16.)-8.+centre.x,mod(p.y,6.),mod(p.z+8.-centre.y,14.)-8.+centre.y);${rain?'p-=drift*.030*seed.y;':''}k=smoothstep(0.,.5,p.y)*smoothstep(6.,4.5,p.y)*(.4+.6*seed.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=size*(.5+seed.x);}`,
  fragmentShader:`uniform vec4 tone;varying float k;void main(){${rain?'float a=1.;':'float a=smoothstep(.5,.1,length(gl_PointCoord-.5));'}gl_FragColor=vec4(tone.rgb,tone.a*a*k);}`});
 const o=rain?new T.LineSegments(g,m):new T.Points(g,m);o.frustumCulled=false;o.renderOrder=4;return o;
}
/** Mist that creeps round the edge and leaves the fighting ground clear. */
export function mist(color,thick,clock,near=3.1){
 const g=new T.PlaneGeometry(34,26).rotateX(-PI/2),m=new T.ShaderMaterial({uniforms:{clock,tone:{value:new T.Color(color)},thick:{value:thick},near:{value:near}},transparent:true,depthWrite:false,vertexShader:'varying vec2 w;void main(){w=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float clock,thick,near;uniform vec3 tone;varying vec2 w;${VALUE}void main(){vec2 p=w*.42+vec2(clock*.05,clock*.016);float n=n2(p)*.55+n2(p*2.1+4.)*.3+n2(p*4.3-clock*.04)*.15,a=smoothstep(.30,.75,n)*smoothstep(near,near+3.,length(w*vec2(.86,1.)))*smoothstep(13.,8.,abs(w.y))*thick;gl_FragColor=vec4(tone,a);
#include <colorspace_fragment>
}`});
 const o=new T.Mesh(g,m);o.position.y=.42;o.renderOrder=2;return o;
}
