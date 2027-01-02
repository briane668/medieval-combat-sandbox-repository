import * as T from 'three';
import {helpers,V,bone} from './models.js';
import {dice,masonry,solid,flames,C} from './scenery.js';
import {BARREL,FIRE} from './arena.js';
import {DEPTH} from './maze.js';
// Draws what arena.js moves: barrels, broken staves, burning oil, and people on fire.
const {PI,sin,cos,min,max}=Math,BURNING=4;
export class Props{
 constructor(arena,clock){
  this.arena=arena;this.group=new T.Group;this.group.name='props';const M=masonry(helpers),r=dice(17);
  const wood=M.merge([M.barrel(0x5a442d).translate(0,-BARREL.h/2,0)]);
  // Oil: black with it, two red bands, a rag in the bung.
  const oil=M.merge([M.barrel(0x2b211a).translate(0,-BARREL.h/2,0),...[-.13,.13].map(y=>M.tint(new T.TorusGeometry(.252,.022,7,22).rotateX(PI/2).translate(0,y,0),0xa8341c)),M.tint(new T.CylinderGeometry(.18,.18,.012,16).translate(.01,.305,0),0x0d0a08),M.ball(.055,.05,.33,.02,0xb9a888,1,.7,1,7)]);
  this.looks=arena.props.map(p=>{const m=solid(p.kind==='oil'?oil:wood,'timber');this.group.add(m);return m});
  this.stave=M.merge([M.tint(new T.BoxGeometry(.036,.56,.14,1,3,1),0x5a442d),M.tint(M.box(.040,.03,.145,0,.16,0),0x3a3733)]);this.staves=[];
  const tongue=(list)=>{const m=flames(list,clock);m.visible=false;m.frustumCulled=false;this.group.add(m);return m};
  // Black in the middle, nothing at a ragged edge.
  const soot=r=>{const g=new T.RingGeometry(.02,FIRE.size*1.5,30,3).rotateX(-PI/2),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const ring=Math.floor(i/31),k=ring?1+.22*sin((i%31)/30*PI*2*3+ring)*ring/3:1;p.setXYZ(i,p.getX(i)*k,0,p.getZ(i)*k);c.push(.02,.012,.008,[1,1,.75,0][ring])}g.setAttribute('color',new T.Float32BufferAttribute(c,4));return g};
  this.pools=Array.from({length:BURNING},()=>{const list=[];for(let i=0;i<26;i++){const a=i*2.4,q=FIRE.size*Math.sqrt((i+.4)/26);list.push([q*cos(a),-.05,q*sin(a),.40+.55*(1-i/26)+r(0,.18)])}const fire=tongue(list),scorch=new T.Mesh(soot(r),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.7,depthWrite:false}));scorch.visible=false;scorch.renderOrder=1;this.group.add(scorch);return {fire,scorch,k:0}});
  this.scorched=[];
  this.torches=[0,1].map(()=>tongue([[0,0,.10,.62],[.14,-.25,.05,.44],[-.15,-.10,.06,.48],[.05,-.55,.06,.36],[-.08,-.75,.05,.34],[.02,.28,.04,.40]]));
  this.light=new T.PointLight(0xff8a3a,0,6,1.5);this.group.add(this.light);this.glow=0;
 }
 step(dt){this.glow+=((this.arena.fires.length?min(1,max(...this.arena.fires.map(f=>f.t)))*14:0)-this.glow)*(1-Math.exp(-9*dt))}
 /** t: 0..1 between the last two steps of the fight. */
 draw(t,fighters){
  const {arena}=this;
  arena.props.forEach((p,i)=>{const m=this.looks[i];m.visible=!p.gone;if(p.gone)return;m.position.copy(p.was).lerp(p.at,t);m.quaternion.copy(p.turn).slerp(p.q,t)});
  while(this.staves.length<arena.planks.length){const m=solid(this.stave,'timber');this.staves.push(m);this.group.add(m)}
  this.staves.forEach((m,i)=>{const k=arena.planks[i];m.visible=!!k;if(!k)return;m.position.copy(k.was).lerp(k.at,t);m.quaternion.copy(k.turn).slerp(k.q,t);m.scale.setScalar(min(1,max(.01,(9-k.life)*2)))});
  this.pools.forEach((o,i)=>{const f=arena.fires[arena.fires.length-1-i];o.fire.visible=o.scorch.visible=!!f;if(!f)return;const y=f.low?-DEPTH:0,k=min(1,f.t*.8)*min(1,(FIRE.pool-f.t)*6+.25);o.fire.position.set(f.x,y+.01,f.z);o.fire.scale.set(1,k,1);o.scorch.position.set(f.x,y+.012,f.z);o.scorch.material.opacity=.7*min(1,f.t)});
  const f=arena.fires.at(-1);if(f)this.light.position.set(f.x,f.low?-1.6:.7,f.z);this.light.intensity=this.glow<.05?0:this.glow*(.9+.1*sin(arena.time*23)*sin(arena.time*31));
  fighters.forEach((w,i)=>{const m=this.torches[i];m.visible=w.burn>0&&w.actor.group.visible;if(!m.visible)return;const a=bone(w.actor.a,0),b=bone(w.actor.a,1);m.position.copy(a.lerp(b,.7)).add(V(0,0,.12));m.scale.setScalar(min(1,w.burn*1.6))});
 }
 dispose(){this.group.traverse(o=>{o.geometry?.dispose();if(o.material&&!o.material.userData.surface)o.material.dispose()})}
}
