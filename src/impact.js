import * as T from 'three';

// A hot core and a thin diffraction streak, with a separate moving rim for parries.
// Data textures keep the headless combat tests independent of a canvas.
function flareTexture(ring){
 const n=192,pixels=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,r=Math.hypot(x,y);
  const core=Math.exp(-r*r*170),halo=Math.exp(-r*4.6);
  const ray=Math.exp(-Math.abs(y)*115-x*x*4);
  const rim=Math.exp(-Math.abs(r-.83)*56);
  const a=ring?rim:Math.min(1,core+halo*.86+ray*.92);
  pixels.set([255,ring?137:95+160*core,ring?38:12+218*core,255*a*Math.min(1,Math.max(0,(1-r)*6))],4*(j*n+i));
 }
 const map=new T.DataTexture(pixels,n,n);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 return map;
}
const hot=flareTexture(false),rim=flareTexture(true);
export class ImpactLight{
 constructor(scene){
  const make=map=>{
   const s=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));
   s.renderOrder=5;scene.add(s);return s;
  };
  this.core=make(hot);this.ring=make(rim);this.clear();
 }
 clear(){this.core.visible=this.ring.visible=false;this.age=1}
 ignite(at,perfect,calm){
  this.age=0;this.size=(perfect?2.25:1.48)*(calm?.65:1);
  this.power=calm?.46:1;this.duration=perfect?.23:.16;
  this.core.position.copy(at);this.ring.position.copy(at);
  this.ring.visible=perfect&&!calm;
  this.core.material.rotation=(Math.random()-.5)*.48;
  this.tick(0);
 }
 tick(dt){
  if(this.age>=1)return;
  const t=this.age=Math.min(1,this.age+dt/this.duration);
  if(t===1){this.clear();return}
  this.core.visible=true;
  this.core.scale.setScalar(this.size*(1+.24*t));
  this.core.material.opacity=this.power*(1-t)**2;
  this.ring.scale.setScalar(this.size*(.13+.72*(1-(1-t)**3)));
  this.ring.material.opacity=.85*(1-t)**1.6;
 }
}
