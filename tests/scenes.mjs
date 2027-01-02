// Every place can be built, leaves the fighting ground free and hides nothing from the camera.
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {SCENES,raise,stage} from '../src/scenes.js';
import {AREA} from '../src/duel.js';
assert(SCENES.length>=4&&new Set(SCENES.map(s=>s.id)).size===SCENES.length);
for(const spec of SCENES){
 const g=raise(spec.id);let tris=0,inside=0,infront=0;
 g.traverse(o=>{
  const p=o.geometry?.attributes.position;if(!p)return;tris+=(o.geometry.index?.count??p.count)/3;
  assert(p.array.every(Number.isFinite),spec.id+' has only real numbers');
  if(!o.isMesh||!o.material.visible||o.material.colorWrite===false||o.material.transparent||o.geometry.type==='PlaneGeometry')return;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<.02||y>2.4)continue;
   if(Math.abs(x)<AREA.x+.25&&z>AREA.back-.3&&z<AREA.front+.25)inside++;
   if(z>AREA.front+.4&&Math.abs(x)<2.6&&y>.45)infront++;
  }
 });
 assert.equal(inside,0,spec.id+' keeps the fighting ground free');assert.equal(infront,0,spec.id+' has nothing tall in front');assert(tris<80000,spec.id+' stays light');
 console.log('PASS',spec.id,Math.round(tris),'triangles');
}
// Going from place to place: one is seen at a time, the number of lights stays, an unknown name leads to the first.
const scene=new Scene,place=stage(scene),lights=()=>{let n=0;scene.traverse(o=>{if(o.isLight)n++});return n},n=lights();
for(const s of [...SCENES,SCENES[0]]){assert.equal(place.show(s.id),s);place.step(1/60);assert.equal(scene.children.filter(o=>o.isGroup&&o.visible).length,1);assert.equal(lights(),n)}
assert.equal(scene.children.filter(o=>o.isGroup).length,SCENES.length,'built once');assert.equal(place.show('nowhere'),SCENES[0]);
console.log('PASS scenes');
