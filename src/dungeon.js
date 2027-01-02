import * as T from 'three';
import {helpers} from './models.js';
import {finish} from './surface.js';
import {Holes,torn} from './torn.js';
import {C,dice,masonry,solid,flames,weather} from './scenery.js';
import {CELL,HIGH,DEPTH} from './maze.js';
// Builds what maze.js describes: walls, gates, fires, furniture. Everything still is merged by neighbourhood, so that what is out of sight costs nothing.
const {PI,sin,cos,abs,min,max,hypot,ceil,floor}=Math,DIRS=[[0,1],[1,0],[0,-1],[-1,0]],S=0x77736c,D=0x5d5a56,NIGHT=0x060607,SLABS=0x67645f;
const FIRE=0xff9146;
export const MOOD={id:'dungeon',name:'地城',sky:NIGHT,fog:[19,30],hemi:[0x8796ab,0x2a211a,.85],key:[0xb9cbe2,1.65,[-2.2,8,3]],rim:[0xffa05a,.5,[2,4,6]],gleam:.42,reach:9};
/** One leaf of a gate, from its hinge at x = 0 to x = .58. */
function leaf(M,lock){
 const c=0x4a443f,bar=(x,h)=>[M.tint(new T.CylinderGeometry(.017,.017,h,7).translate(x,h/2+.05,0),c),M.spike([x,h+.05,0],[0,1,0],.11,.022,c,1,4)],list=[...[.06,.17,.28,.39,.50].flatMap(x=>bar(x,1.42)),...[.16,.80,1.38].map(y=>M.tint(M.box(.58,.05,.030,.29,y,0),0x3d3833))];
 if(lock)list.push(M.tint(M.box(.17,.24,.09,.50,.86,0),0x7d6434),...[-1,1].map(s=>M.tint(M.box(.05,.07,.012,.50,.85,s*.05),0x0c0a08)),M.tint(new T.TorusGeometry(.055,.014,6,14,PI).translate(.50,.98,0),0x8a826f));
 return M.merge(list);
}
/** Rock that burns: dark crusts that drift, and the glow between them. */
const LAVA=1.5,molten=clock=>{const m=new T.MeshBasicMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.uNow=clock;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vPool;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPool=position.xz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vPool;uniform float uNow;float lh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ln(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>',`float t=uNow*.07;vec2 q=vPool*1.1+vec2(ln(vPool*.7+t),ln(vPool*.7-t+9.))*1.6;float crust=ln(q+t)*.6+ln(q*2.7-t*1.4)*.4,crack=1.-smoothstep(.0,.14,abs(crust-.47));
diffuseColor.rgb=mix(vec3(.050,.014,.008),vec3(.55,.075,.010),smoothstep(.42,.70,crust))+vec3(1.,.34,.05)*crack*(.75+.25*sin(uNow*1.3+crust*20.));`)};m.customProgramCacheKey=()=>'molten';return m};
/** @returns {group, spec, step(dt, at)}: at is where the player stands; the lamps and the gates follow. */
export function raiseDungeon(maze,clock={value:0},paint=null){
 const M=masonry(helpers),group=new T.Group,lots=new Map,fire=[],lights=[],movers=[],r=dice(91),centre={value:new T.Vector2};group.name='dungeon';
 const put=(c,q,kind,...parts)=>{const k=floor(c/8)+','+floor(q/7)+','+kind;lots.set(k,[...(lots.get(k)??[]),...parts])};
 const gap=(c,q)=>!maze.wall(c,q)||'XU'.includes(maze.at(c,q)),seen=(c,q)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(gap(c+a,q+b))return true;return false};
 const floors=[];
 // A mine has no masons: its walls bulge. The same place bulges the same way, so that neighbours meet.
 const rough=(g,a,b,h)=>{if(!maze.hewn)return g;const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=x+z*1.3,k=min(1,(h-y)*3)*(.10+.07*sin(u*2.9+y*1.7)+.05*sin(u*6.1-y*4.3)+.03*sin(u*11+y*9));p.setXYZ(i,x+a*k,y,z+b*k)}g.computeVertexNormals();return g};
 for(let q=0;q<maze.H;q++)for(let c=0;c<maze.W;c++){
  const x=maze.X(c),z=maze.Z(q),k=maze.at(c,q);
  if(k==='_'||k==='='){ // nothing below: the sides go down into the dark
   const hot=maze.lava;put(c,q,hot?'lava':'dark',M.tint(new T.PlaneGeometry(CELL,CELL).rotateX(-PI/2).translate(x,hot?-LAVA:-DEPTH,z),hot?0xffffff:0x020202));if(hot&&c%4===1&&q%4===1)lights.push({at:[x,-.5,z],k:11,c:0xff5a1c});
   DIRS.forEach(([a,b],i)=>{if('_='.includes(maze.at(c+a,q+b)))return;const g=new T.PlaneGeometry(CELL,DEPTH,4,8).translate(0,-DEPTH/2,0).rotateY(i*PI/2+PI).translate(x+a*CELL/2,0,z+b*CELL/2);put(c,q,'stone',M.paint(g,(X,y,Z)=>hot?C(0x8a4426,.30+.9*max(0,-y/LAVA)**2):C(0x6d675e,(.72+.3*sin(X*5+y*9)*sin(Z*6+y*4))*max(.03,1+y/1.9)**1.6)));
    if(!maze.wall(c+a,q+b))for(let n=0;n<3;n++)put(c,q,'stone',M.aged(M.box(CELL/3-.02,.16,.20,(n-1)*CELL/3,-.072+.012*((c+q+n)%3),.09,0),0x837d73,{moss:0}).rotateY(i*PI/2).translate(x+a*CELL/2,0,z+b*CELL/2))});
   if(k==='='){const ew=!maze.wall(c-1,q)&&maze.at(c-1,q)!=='_'||!maze.wall(c+1,q)&&maze.at(c+1,q)!=='_',turn=g=>g.rotateY(ew?0:PI/2).translate(x,0,z);for(let n=0;n<6;n++)put(c,q,'timber',turn(M.tint(M.box(CELL/6-.018,.06,CELL*.94+r(-.10,.06),(n+.5)*CELL/6-CELL/2,-.032+r(-.006,.006),r(-.03,.03)),[0x5a4430,0x4b3826,0x655039][n%3])));for(const s of [-.5,.5])put(c,q,'bark',turn(M.tint(M.box(CELL+.1,.14,.12,0,-.13,s),0x37291c)))}
   continue;
  }
  if(gap(c,q)){floors.push(M.tint(new T.PlaneGeometry(CELL,CELL).rotateX(-PI/2).translate(x,0,z),SLABS));continue}
  if(!seen(c,q))continue;const h=maze.height(c,q);
  put(c,q,'dark',M.tint(new T.PlaneGeometry(CELL,CELL).rotateX(-PI/2).translate(x,h-.004,z),h===HIGH?0x0b0b0c:0x1a1918));
  // Iron stakes set into a beam.
  if(k==='^')DIRS.forEach(([a,b],i)=>{if(!gap(c+a,q+b))return;const turn=g=>g.rotateY(i*PI/2).translate(x,0,z);for(const y of [.62,1.12,1.62]){if(y>h+.9)continue;put(c,q,'timber',turn(M.tint(M.box(CELL*.96,.13,.13,0,y,CELL/2+.07),0x3e2d1f)));for(let n=0;n<6;n++)put(c,q,'rusty',turn(M.spike([(n-2.5)*.25+(y>1&&y<1.5?.06:0),y,CELL/2+.10],[r(-.12,.12),r(-.10,.14),1],r(.42,.56),.042,n%3?0x8d837a:0x7a4a3c,1,5)))}});
  DIRS.forEach(([a,b],i)=>{
   const turn=g=>g.rotateY(i*PI/2).translate(x,0,z),open=gap(c+a,q+b),from=open?0:seen(c+a,q+b)?maze.height(c+a,q+b):h;if(from>=h)return;
   put(c,q,'stone',rough(turn(M.aged(new T.PlaneGeometry(CELL,h-from,maze.hewn?6:3,max(2,ceil((h-from)/(maze.hewn?.25:.4)))).translate(0,(h+from)/2,CELL/2),S)),a,b,h),turn(M.aged(M.box(CELL,.10,.30,0,h,CELL/2-.13),0x8b867c,{moss:0})));if(!open)return;
   put(c,q,'stone',turn(M.aged(M.box(CELL,.20,.09,0,.10,CELL/2+.03),D)));if(h<HIGH)return;
   if(!maze.hewn)put(c,q,'stone',turn(M.aged(M.box(CELL,.11,.10,0,1.95,CELL/2+.03),0x86817a,{moss:0})));
   if(k!=='^'&&(c*3+q*5)%4===0&&maze.at(c,q)==='#')if(maze.hewn)put(c,q,'timber',...[-.62,.62].map(s=>turn(M.tint(M.box(.17,1.95,.17,s,.975,CELL/2+.17),0x4b3826))),turn(M.tint(M.box(1.62,.20,.20,0,2.02,CELL/2+.17),0x5a4430)));else put(c,q,'stone',turn(M.aged(new T.BoxGeometry(.38,HIGH,.16,1,6,1).translate(0,HIGH/2,CELL/2+.06),D)),turn(M.aged(M.box(.50,.13,.24,0,1.95,CELL/2+.08),S,{moss:0})));
  });
 }
 const ground=new T.Mesh(M.merge(floors),paint?paint('slabs',SLABS):null);if(paint){ground.receiveShadow=true;group.add(ground)}else group.add(solid(ground.geometry,'slabs',{cast:false}));
 const coals=(x,y,z,wide,n,s=.055)=>Array.from({length:n},(_,i)=>M.rock(s,i,i%2?0x1a1210:0xff5a14,.8).translate(x+wide*cos(i*2.4),y,z+wide*sin(i*2.4)));
 const lamp=(x,y,z,k,c=FIRE)=>lights.push({at:[x,y,z],k,c});
 // Candles stand on the floor; a room gets its light from torches, braziers and the camp.
 const candles=(c,q,x,z)=>{for(const [a,b,h] of [[0,0,.20],[.13,.07,.12],[-.11,.10,.15],[.03,-.13,.09]]){put(c,q,'wax',M.tint(new T.CylinderGeometry(.024,.029,h,9).translate(x+a,h/2,z+b),0xd8c9a0),M.ball(.045,x+a,.003,z+b,0xcbbb92,1,.22,1,8));fire.push([x+a,h-.005,z+b,.11])}};
 for(const t of maze.things){
  const {k,c,r:q,x,z,way}=t;
  if(k==='T'&&way){const [a,b]=way,X=x+a*(CELL/2+.20),Z=z+b*(CELL/2+.20);put(c,q,'rusty',M.tube([[x+a*CELL/2,1.30,z+b*CELL/2],[X-a*.03,1.28,Z-b*.03],[X,1.42,Z]],[.018,.018,.018],0x34302d,6,10),M.form([[.012,1.18],[.030,1.25],[.045,1.46],[.062,1.50],[.05,1.52],[.001,1.50]],10,null,()=>C(0x3c3835)).translate(X,0,Z));put(c,q,'wax',...coals(X,1.52,Z,.03,4,.032));fire.push([X,1.50,Z,.44],[X+.03,1.50,Z+.02,.30]);lamp(X+a*.25,1.75,Z+b*.25,11)}
  if(k==='F'){put(c,q,'rusty',...M.brazier(x,z));put(c,q,'wax',...coals(x,1.09,z,.12,9));fire.push([x,1.08,z+.02,.62],[x-.09,1.07,z+.05,.42],[x+.10,1.07,z+.04,.46]);lamp(x,1.6,z+.15,14)}
  if(k===',')candles(c,q,x,z);
  // A tall pillar would hide the fight behind it: only those close to a far wall still stand.
  if(k==='P')put(c,q,'stone',...M.pier(x,z,2.3,.24,S,[1,2].some(n=>maze.wall(c,q-n))?0:.62+.5*((c*7+q*3)%5)/5));
  if(k==='O')put(c,q,'stone',...M.tomb(x,z+CELL/2,S,D));
  if(k==='%'){put(c,q,'bone',...M.skullAt(x+r(-.2,.2),0,z+r(-.2,.2),r(-1,1)));for(let i=0;i<6;i++)put(c,q,'bone',...M.bone(x+r(-.4,.4),.022,z+r(-.35,.35),r(.2,.4),r(0,3)))}
  if(k==='R'){
   for(let i=0;i<9;i++)put(c,q,'stone',M.rock(.085,i,S).translate(x+.36*cos(i*.7),.04,z+.36*sin(i*.7)));for(let i=0;i<4;i++)put(c,q,'bark',M.put(M.tube([[-.28,.03,0],[.05,.20,0]],[.040,.032],0x2c2019,7,5),x,0,z,i*1.57+.3));
   put(c,q,'wax',...coals(x,.05,z,.13,9));fire.push([x,.06,z+.02,.72],[x-.11,.05,z+.06,.46],[x+.12,.05,z+.05,.50]);lamp(x,.9,z+.25,15);
   put(c,q,'wool',M.tint(M.box(.62,.07,1.35,x+1.15,.04,z+.15),0x5a4a3c),M.tint(new T.CylinderGeometry(.09,.09,.60,12).rotateZ(PI/2).translate(x+1.15,.11,z-.46),0x6a5a44));
  }
  if((k==='X'||k==='U')&&way){
   // Steps that go up through the wall. Daylight stands above the way out.
   const turn=g=>g.rotateY(Math.atan2(way[0],way[1])).translate(x,0,z),light=k==='X';
   for(let i=0;i<5;i++)put(c,q,'stone',turn(M.aged(new T.BoxGeometry(CELL,.20*(i+1),.34).translate(0,.10*(i+1),CELL/2-.17-.32*i),i%2?S:0x827d74,{moss:0})));
   const glow=new T.Mesh(turn(new T.PlaneGeometry(CELL,HIGH-1).translate(0,1+(HIGH-1)/2,-CELL/2+.05)),new T.MeshBasicMaterial({color:light?0xb9d0ea:0x121417,fog:false}));group.add(glow);if(light)lamp(x+way[0]*.7,1.7,z+way[1]*.7,13,0xbcd3f0);
  }
  if(k==='C'){
   // An oak chest with iron bands. The lid turns on its back edge; what is in it is gone once it stands open.
   const oak=0x5b4128,iron=0x3a3633,band=(w,h,d,X,y,Z)=>M.tint(M.box(w,h,d,X,y,Z),iron),brass=0xb08a3e;
   put(c,q,'timber',...[M.tint(M.box(.68,.30,.44,0,.17,0),oak),M.tint(M.box(.60,.02,.36,0,.325,0),0x120d09)].map(g=>g.translate(x,0,z)));
   put(c,q,'rusty',...[-.25,.25].map(s=>band(.05,.32,.47,s,.17,0).translate(x,0,z)),band(.70,.035,.46,0,.045,0).translate(x,0,z));
   const lid=new T.Group,arch=(r,w,X,c)=>M.tint(new T.CylinderGeometry(r,r,w,14,1,false,0,PI).rotateZ(PI/2).scale(1,.62,1).translate(X,0,.22),c);
   lid.add(solid(M.merge([arch(.225,.68,0,oak)]),'timber'),solid(M.merge([arch(.235,.05,-.25,iron),arch(.235,.05,.25,iron),M.tint(M.box(.11,.13,.03,0,-.01,.455),brass)]),'rusty'));
   lid.position.set(x,.32,z-.22);group.add(lid);let up=t.taken?1:0;movers.push(dt=>{up=min(1,max(0,up+(t.taken?dt*2.2:-dt)));lid.rotation.x=-1.9*up*up*(3-2*up)});
  }
  if(k==='K'){const g=new T.Group,c=0xc9a24a,m=new T.Mesh(M.merge([M.tint(new T.TorusGeometry(.065,.017,8,18).translate(0,.24,0),c),M.tint(M.box(.030,.26,.022,0,.05,0),c),M.tint(M.box(.085,.030,.020,.045,-.06,0),c),M.tint(M.box(.065,.030,.020,.038,0,0),c)]),new T.MeshStandardMaterial({vertexColors:true,metalness:.5,roughness:.35,emissive:0x6b4a10}));m.castShadow=true;g.add(m);g.position.set(x,.55,z);group.add(g);movers.push((dt,t2)=>{g.visible=!t.taken;m.rotation.y=t2*1.4;m.position.y=.04*sin(t2*2)})}
 }
 const leaves=[leaf(M,false),leaf(M,true)];
 for(const d of maze.doors){
  const turn=g=>g.rotateY(d.ns?0:PI/2).translate(d.x,0,d.z);
  for(const s of [-1,1])put(d.c,d.r,'stone',turn(M.aged(new T.BoxGeometry(.22,1.72,.34,1,5,1).translate(s*.69,.86,0),D)),turn(M.aged(M.box(.30,.12,.42,s*.69,1.76,0),S,{moss:0})));
  const frame=new T.Group;frame.position.set(d.x,0,d.z);frame.rotation.y=d.ns?0:PI/2;const pair=[1,-1].map((s,i)=>{const m=solid(leaves[d.lock&&i?1:0],'rusty');m.position.x=-s*.58;m.userData.s=s;frame.add(m);return m});group.add(frame);
  movers.push(()=>{const k=d.open*d.open*(3-2*d.open);for(const m of pair){const s=m.userData.s;m.rotation.y=(s<0?PI:0)+s*d.swing*1.5*k}});
 }
 const wax=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,emissive:0x2a1206}),dark=new T.MeshBasicMaterial({vertexColors:true}),lava=maze.lava&&molten(clock);
 for(const [k,parts] of lots){const kind=k.split(',')[2],g=M.merge(parts);g.computeBoundingSphere();if(kind==='wax'||kind==='dark'||kind==='lava'){const m=new T.Mesh(g,{wax,dark,lava}[kind]);m.receiveShadow=kind==='wax';m.castShadow=kind==='dark';group.add(m)}else group.add(solid(g,kind))}
 group.traverse(o=>{if(o===group||o.isGroup||o.parent!==group)return;o.matrixAutoUpdate=false;o.updateMatrix()});
 group.add(flames(fire,clock),weather('dust',170,clock,centre));
 // Only three lamps are ever lit, those next to the player. One goes out before it is lit somewhere else.
 const lamps=[0,1,2].map(()=>[FIRE,0,[0,-9,0]]),held=[null,null,null],spec={...MOOD,...maze.mood,lamps,name:maze.name??MOOD.name};
 const dist=(l,p)=>hypot(l.at[0]-p.x,l.at[2]-p.z);
 return {group,spec,lights,step(dt,p){
  centre.value.set(p.x,p.z);const near=[...lights].sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,3);
  held.forEach((l,i)=>{const q=lamps[i],stay=l&&near.includes(l);if(stay)q[1]=min(l.k,q[1]+dt*l.k*2.5);else if((q[1]-=dt*30)<=0){q[1]=0;const next=near.find(n=>!held.includes(n));held[i]=next??null;if(next){q[0]=next.c;q[2]=next.at}}});
  for(const f of movers)f(dt,clock.value);
 }};
}
/** The fallen stay where they lie while their body goes on to be the next enemy: a still copy of all that can be seen of them. */
export function remains(actor,weapon,litter){
 const keep=new T.Group,wounds=new Map,still=m=>{
  const t=m.userData.torn;let n;
  if(t){let h=wounds.get(t.holes);if(!h){h=new Holes(t.holes.down);h.list=[...t.holes.list];h.halved=t.holes.halved;h.uniforms.halve.value.copy(t.holes.uniforms.halve.value);h.uniforms.wring.value=t.holes.uniforms.wring.value;h.uniforms.flare.value=.1;h.send();wounds.set(t.holes,h)}n=torn(t.material,h,t.layer);if(m.color)n.color.copy(m.color);n.envMap=m.envMap;n.envMapIntensity=m.envMapIntensity}
  else{n=m.clone();if(m.userData.surface)finish(n,m.userData.surface)}
  return n;
 },copy=m=>{const c=new T.Mesh(m.geometry,still(m.material));m.updateWorldMatrix(true,false);m.matrixWorld.decompose(c.position,c.quaternion,c.scale);if(m.morphTargetInfluences)c.morphTargetInfluences=[...m.morphTargetInfluences];c.castShadow=c.receiveShadow=true;c.matrixAutoUpdate=false;c.updateMatrix();return c};
 const all=[...actor.meshes.map(o=>o.m),weapon];for(const o of litter)o.traverse(m=>{if(m.isMesh)all.push(m)});
 for(const m of all){let on=true;for(let o=m;o;o=o.parent)on&&=o.visible;if(on)keep.add(copy(m))}
 return keep;
}
