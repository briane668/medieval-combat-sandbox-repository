// Open wounds: on the surface, where the blade was, on the side of the attacker; nothing inside sticks out; limbs keep their own.
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildParts,makeActor,bone,V} from '../src/models.js';
import {initPhysics,WEAPONS} from '../src/physics.js';
import {ARMS} from '../src/hero.js';
import {WAYS} from '../src/strike.js';
import {Fighter,Duel,KNIGHT,ORC} from '../src/duel.js';
import {Holes,wound} from '../src/torn.js';
const parts=buildParts(),scene=new T.Scene,dt=1/120;
// Flesh stays under the skin all round, otherwise it would show without a wound.
for(const orc of [false,true]){
 const A=makeActor(scene,parts,orc);A.pose();for(const o of A.meshes)if(o.holes)o.holes.list=[{}];A.draw();const ray=new T.Raycaster,poking={};
 for(const o of A.meshes)o.m.updateMatrixWorld(true);
 for(const o of A.meshes.filter(o=>o.layer==='flesh')){
  const skin=A.meshes.filter(s=>s.layer==='skin'&&s.i===o.i&&s.j===o.j).map(s=>s.m),single=o.single;let worst=-1;
  for(let n=single?-3:2;n<=(single?4:17);n++)for(let k=0;k<12;k++){
   const y=single?n*.02+.003:n/20+.003,a=.13+k*Math.PI/6,from=o.m.localToWorld(V(0,y,0)),d=V(Math.sin(a),0,Math.cos(a)).applyQuaternion(o.m.quaternion),far=m=>{ray.set(from.clone().addScaledVector(d,.6),d.clone().negate());ray.far=.6;const h=ray.intersectObjects(m,false)[0];return h?.6-h.distance:0};
   o.m.material.side=T.DoubleSide;worst=Math.max(worst,far([o.m])-far(skin));
  }
  if(worst>-.0005)poking[o.key+' '+o.i+'-'+o.j]=+worst.toFixed(4);
 }
 assert.deepEqual(poking,{},orc?'orc':'man');
}
// Every direction and weapon leaves a wound in the right place.
await Promise.all(ARMS.flatMap(kind=>WAYS.map(async(w,k)=>{
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{x:0,z:1.12,yaw:Math.PI});Object.assign(B.a,{x:0,z:0,yaw:0});
 const d=new Duel(new Fighter(A,await initPhysics(),{...KNIGHT,kind}),new Fighter(B,await initPhysics(),ORC)),id=kind+' '+w.id;d.spar=false;d.me.strike.way=k;d.me.strike.press();let done=null;
 for(let i=0;i<300&&!done;i++){if(i===110)d.me.strike.release();A.draw();B.draw(d.foe.pose.q,d.foe.pose.upperQ,d.foe.pose.foreQ);for(const e of d.step(dt,V()))if(e.type==='hit')done=e}
 const mark=wound(B,done.hit);assert(mark,id+' leaves a wound on '+done.hit.id);assert(mark.out.dot(V(0,0,1))>.2,id+' faces the attacker '+mark.out.z.toFixed(2));
 const [p,q]=done.hit.blade,u=q.clone().sub(p),t=Math.max(0,Math.min(1,mark.point.clone().sub(p).dot(u)/u.lengthSq())),off=mark.point.distanceTo(p.clone().addScaledVector(u,t));assert(off<.30,id+' '+done.hit.id+' is where the blade was '+off.toFixed(2));
 const o=B.meshes.find(o=>o.layer==='flesh'&&o.holes.list.length);assert(o);B.draw(d.foe.pose.q,d.foe.pose.upperQ,d.foe.pose.foreQ);assert(o.m.visible,'the inside shows');
 const h=o.holes.list[0];assert(Math.abs(h.along.length()-1)<1e-6&&h.long>0&&h.wide>.02);
 // A wound keeps its place when the body goes limp.
 const spot=m=>{const s=m.scale;return V(h.at.x/s.x,h.at.y,h.at.z/s.z).multiply(s).applyQuaternion(m.quaternion).add(m.position)},skin=B.meshes.find(s=>s.holes===o.holes&&s.layer==='skin').m,was=spot(skin);B.drawLimp();const moved=spot(skin).distanceTo(was);assert(moved<.06,id+' '+done.hit.id+' jumps '+moved.toFixed(3));
})));
// Lists stay short, drop the smallest first, and split with the limb.
{const h=new Holes;for(let i=0;i<9;i++)h.add({at:V(0,i/10,.05),along:V(0,1,0),long:.1-i*.005,wide:.04});assert.equal(h.list.length,5);assert(h.list.some(w=>w.long===.1)&&h.uniforms.tornN.value===5);
 const far=h.split(.25),all=h.list.length+far.list.length;assert.equal(all,5);assert(h.list.every(w=>w.at.y>=0&&w.at.y<1)&&far.list.every(w=>w.at.y>=0&&w.at.y<1));h.clear();assert.equal(h.uniforms.tornN.value,0)}
// Legs keep their front in front while they swing.
{const A=makeActor(scene,parts,false);Object.assign(A.a,{yaw:.8,mv:1,stableCombat:true});for(let i=0;i<60;i++){A.a.phase=i*.2;A.pose();A.draw();for(const o of A.meshes)if(o.layer==='skin'&&o.i>=9)assert(V(0,0,1).applyQuaternion(o.m.quaternion).dot(V(Math.sin(.8),0,Math.cos(.8)))>.2,o.key)}}
console.log('PASS torn: inside fits, 24 blows mark the spot, limbs keep their wounds, legs face forward');
