// Where the blade goes through the body there is a cut, and blood comes out of it: then and there, and afterwards.
import assert from 'node:assert/strict';
import * as T from 'three';
const pen=new Proxy({},{get:()=>()=>{},set:()=>true});globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})};
const {buildParts,makeActor,V}=await import('../src/models.js'),{initPhysics}=await import('../src/physics.js'),{WAYS}=await import('../src/strike.js'),{Fighter,Duel,KNIGHT,ORC}=await import('../src/duel.js'),{Gore}=await import('../src/gore.js'),{whereIs}=await import('../src/torn.js');
const parts=buildParts(),scene=new T.Scene,dt=1/120,rows=[],trunks={sword:0,axe:0};
await Promise.all(['sword','axe','mace'].flatMap(kind=>WAYS.map(async(w,way)=>{
 const A=makeActor(scene,parts,false),B=makeActor(scene,parts,true);Object.assign(A.a,{z:1.12,yaw:Math.PI});const d=new Duel(new Fighter(A,await initPhysics(),{...KNIGHT,kind}),new Fighter(B,await initPhysics(),ORC)),g=new Gore(scene),f=d.foe;d.spar=false;d.me.strike.way=way;d.me.strike.press();
 const draw=()=>B.draw(f.pose.q,f.pose.upperQ,f.pose.foreQ);let hit=null,most=0,since=0,late=0,id=kind+' '+w.id;
 for(let i=0;i<620;i++){if(i===110)d.me.strike.release();if(i%2===0)draw();
  for(const e of d.step(dt,V()))if(e.type==='hit'){hit=e.hit;const before=g.bits.length;g.strike(e);
   assert.equal(g.mist.some(p=>p.m.visible),kind!=='mace',id+' blade spray');
   assert(g.bits.length-before>=20,id+' bleeds at once');const spots=g.leaks.map(l=>whereIs(l).point);for(const b of g.bits.slice(before))assert(Math.min(...spots.map(s=>s.distanceTo(b.p)))<.06,id+' out of the wound')}
  const n=g.bits.length;g.follow();g.step(dt);most=Math.max(most,g.bits.length);if(hit&&++since>200)late+=Math.max(0,g.bits.length-n)}
 draw();const skin=B.meshes.filter(o=>o.layer==='skin'&&o.holes.list.length),trunk=skin.find(o=>o.i===0);assert(skin.length&&most>=35&&late>0,id+' keeps dripping '+most+' '+late);
 for(const o of skin)for(const h of o.holes.list){assert(Math.abs(h.along.length()-1)<1e-6&&Math.abs(h.out.length()-1)<1e-6&&Math.abs(h.out.dot(h.along))<.02&&h.long<.3,id);for(const v of [...h.at.toArray(),h.long,h.wide])assert(Number.isFinite(v));const s=whereIs({part:o,hole:h});if(hit.id!=='footL')assert(s.out.z>-.5,id+' on the side of the attacker '+s.out.z)}
 if(trunk){const h=trunk.holes.list[0];if(kind!=='mace')trunks[kind]++;rows.push(id.padEnd(15)+' hit '+hit.id.padEnd(7)+' trunk cut '+(h.long*200).toFixed(0)+' cm at '+h.at.y.toFixed(2)+' wide '+(h.wide*200).toFixed(0))}else rows.push(id.padEnd(15)+' hit '+hit.id);
 assert(g.stains>0&&g.mist.every(p=>!p.m.visible),id+' spray lands and clears');
 g.reset();assert(!g.leaks.length&&!g.cuts.size&&!g.bits.length);
})));
console.log(rows.sort().join('\n'));assert(trunks.sword===8&&trunks.axe===8,'blades leave their mark on the trunk '+JSON.stringify(trunks));
console.log('PASS bleed');
