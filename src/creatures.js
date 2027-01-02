// Sculpt in centimetres, with +z forward. Bake detail into the head and
// torso so the existing wound, decapitation and ragdoll paths still apply.
import * as T from 'three';
const {sin,cos,PI}=Math;
const bone=0xead9aa,ink=0x100e16,brass=0xc88741,iron=0x433c42;
const fire=new T.Color(5,.44,.035),ice=new T.Color(.28,3,4),sun=new T.Color(5,2,.25);
const v=p=>new T.Vector3(...p);
function sculpt(spec,stock,{paint,merge}){
 const parts=[];
 function put(g,color){
  const dye=new T.Color(color);
  parts.push(paint(g,(x,y,z)=>dye.clone().multiplyScalar(.91+.09*sin(x*5+y*3+z))));
 }
 function oval(color,pos,r,tilt=0,pitch=0){
  put(new T.SphereGeometry(1,16,12).scale(...r).rotateX(pitch).rotateZ(tilt).translate(...pos),color);
 }
 function line(color,a,b,r,end=r,n=9){
  const dir=v(b).sub(v(a)),mid=v(a).lerp(v(b),.5);
  const g=new T.CylinderGeometry(end,r,dir.length(),n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v([0,1,0]),dir.normalize()));
  put(g.translate(...mid.toArray()),color);
 }
 function horn(color,points){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   line(color,a,b,a[3],b[3],12);
   if(b[3]>.25)oval(color,b.slice(0,3),[b[3],b[3],b[3]]);
  }
 }
 function ring(color,pos,r,w,angle=0){
  put(new T.TorusGeometry(r,w,8,48).rotateX(angle).translate(...pos),color);
 }
 const both=fn=>{for(const s of [-1,1])fn(s)};
 const {id,skin}=spec;
 function eyes(glow,x,y,z){
  both(s=>{
   oval(ink,[s*x,y,z],[3.65,2.4,2.1],s*.26);
   oval(glow,[s*x,y,z+1.64],[2.35,.82,.84],s*.3);
   oval(ink,[s*x,y,z+2.4],[.18,.69,.13]);
  });
 }
 oval(skin,[0,0,0],[10.8,13,10.7]);
 if(id==='stag'){
  oval(bone,[0,1,6],[10,12,7]);
  oval(bone,[0,-6,13],[5,10,5.3],0,-.5);
  oval(ink,[0,-12,17],[2.9,2.2,1.6]);
  eyes(ice,5.6,1,11.1);
  both(s=>{
   oval(skin,[s*13,4,-1],[3.3,9,2.3],-s*1.1);
   horn(0xb59a70,[[s*6,8,0,2.6],[s*14,15,-2,2],[s*21,20,-4,1.5],[s*26,30,-6,1],[s*25,38,-4,.02]]);
   horn(bone,[[s*14,15,-2,1.6],[s*13,24,1,1],[s*16,32,3,.04]]);
   horn(bone,[[s*23,24,-5,1.2],[s*31,29,-4,.8],[s*35,35,-5,0]]);
   line(brass,[s*7,10,5],[0,4,13],.55);
   for(let i=0;i<4;i++)line(0x96784d,[s*(2+i),-7,15-i],[s*(2+i),-13,15-i],.88,.4);
  });
  oval(ice,[0,6,12.6],[.8,2,.6]);
 }
 if(id==='raven'){
  oval(0x211e30,[0,2,-2],[12,14,12]);
  horn(0xd9bb88,[[0,1,9,5.4],[0,0,17,4],[0,-3,24,2],[0,-9,26,.06]]);
  line(ink,[0,-3,10],[0,-4.4,23],2.6,.36);
  eyes(fire,5.7,3,8.8);
  both(s=>{
   for(let i=0;i<6;i++){
    line(i%2?0x4d4770:0x322d47,[s*7,7-i*2.5,0],[s*(13+i),20-i*6,-16],3,0,5);
   }
   line(brass,[s*1,4,12],[s*10,8,8],.8,.45);
   ring(brass,[s*10,-4,4],2.1,.38);
  });
 }
 if(id==='bull'){
  oval(skin,[0,-2,3],[13.4,13,11]);
  oval(0x492825,[0,-7,13],[9,5.6,5]);
  both(s=>{
   horn(bone,[[s*9,5,0,4.7],[s*20,5,-1,3.6],[s*28,11,0,2.6],[s*31,19,4,1.2],[s*29,26,8,.05]]);
   line(iron,[s*11,5,0],[s*16,5,-.5],5,4.7);
   oval(ink,[s*4,-6,17.5],[1.8,1.25,1],s*.25);
   line(iron,[s*.8,3,13],[s*11,6,8],2,3.1);
   line(bone,[s*7,-11,13],[s*10,-5,16],2,.1);
  });
  eyes(fire,6,.5,11.8);
  ring(brass,[0,-10,18],3,.68);
  for(let i=0;i<5;i++)line(iron,[0,9,6-i*4],[0,17,3-i*4],3.6,.2);
 }
 if(id==='angler'){
  oval(0x12162a,[0,-4,8],[10.4,8.8,5.5]);
  for(let i=0;i<24;i++){
   const t=i*PI/12;
   line(bone,[9*cos(t),-4+7.6*sin(t),10.5],[6.2*cos(t),-4+3.5*sin(t),15],.98,0);
  }
  both(s=>{
   oval(ice,[s*7,5,8],[2.7,2.8,2.4]);
   oval(ink,[s*7,5,10],[1.2,1.8,.75]);
   for(let i=0;i<6;i++){
    const p=[s*(19+3*sin(.6*i)),12-i*4,-6];
    line(0x337884,[s*7,1-i,0],p,3.8,.2,4);
    line(0x85d7be,[s*9,4-i*1.6,1],p,.62,.12);
   }
  });
  horn(0x37555e,[[0,9,0,1.45],[0,18,2,1],[0,21,10,.75],[0,19,17,.65],[0,14,19,.5]]);
  oval(ice,[0,13,19],[2.6,3.7,2.6]);
 }
 if(id==='eclipse'){
  ring(brass,[0,4,-9],23,.95);
  ring(0x996237,[0,4,-9],20,.36);
  for(let i=-6;i<=6;i++){
   const a=i*PI/10;
   const point=r=>[r*sin(a),4+r*cos(a),-9];
   line(brass,point(19),point(i%2?26:33),1.42,.03,4);
   oval(sun,point(23),[.75,.75,.75]);
  }
  oval(0x201a2c,[0,0,6],[10,13,7]);
  both(s=>{
   for(let i=0;i<4;i++){
    const x=s*(1.3+i*2.4);
    line(brass,[x,-3,13-i],[x,-15+i,11-i],1.26,.28,4);
    line(brass,[x,4,12-i],[x*1.45,19-i*2,2],1.72,0,4);
   }
  });
  eyes(sun,4.6,1,11.5);
  oval(fire,[0,7,12],[1.4,2.5,1.3]);
 }
 const head=merge(parts).scale(.01,.01,.01);
 parts.length=0;
 // The collar and armour follow the rib cage. The torso has normalized Y.
 const cloth=spec.cloth,trim=id==='angler'?0x91d3ba:brass;
 oval(cloth,[0,42,-1],[20,8,13]);
 ring(trim,[0,47,0],11,.86,PI/2);
 both(s=>{
  if(id==='bull'||id==='eclipse'){
   const metal=id==='bull'?iron:0x473358;
   for(let j=0;j<3;j++)oval(metal,[s*(18+j*1.4),45-j*3,0],[10-j,5,11],-.3*s);
   for(let j=0;j<4;j++)line(trim,[s*19,44,7-j*4],[s*26,55,9-j*5],2.4,.06);
   for(let i=0;i<4;i++)line(trim,[0,10+i*6,12],[s*(12+i),14+i*6,7],.95,.6);
   line(metal,[s*17,43,7],[0,30,13],4,3);
  }else{
   const feather=id==='raven';
   for(let j=0;j<14;j++){
    const t=j/13,tip=[s*(17+13*sin(t*PI)),31+15*sin(t*PI)+3*sin(j*3),14-31*t];
    line(feather?(j%2?0x232338:0x443962):id==='stag'?bone:skin,[s*12,44,7-15*t],tip,feather?4:2,.04,5);
   }
   line(cloth,[s*17,44,7],[0,31,13],3.2,1.8);
   for(let j=0;j<6;j++)oval(trim,[s*(2+2.5*j),32+1.9*j,14-.85*j],[.85,.85,.85]);
  }
 });
 ring(trim,[0,31,14],3,.63);
 oval(id==='angler'||id==='stag'?ice:id==='raven'?fire:sun,[0,31,14],[1.7,2.15,1]);
 const trunk=stock.f_torso_b.clone(),colors=trunk.attributes.color,tint=new T.Color(skin);
 for(let i=0;i<colors.count;i++)colors.setXYZ(i,colors.getX(i)*tint.r,colors.getY(i)*tint.g,colors.getZ(i)*tint.b);
 const body=merge([trunk,merge(parts).scale(.01,.02,.01)]);
 // Leg meshes run from hip to knee and knee to ankle along local +Y.
 // Bake gear per segment so a severed limb keeps its own armour.
 const heavy=id==='bull'||id==='eclipse';
 const edge=id==='stag'?bone:id==='raven'?0x917aa8:trim;
 function leg(key){
  parts.length=0;
  const fabric=stock[key].clone(),dye=new T.Color(cloth),c=fabric.attributes.color;
  for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*dye.r,c.getY(i)*dye.g,c.getZ(i)*dye.b);
  if(key==='f_thigh'){
   const layers=heavy?4:2;
   for(let j=0;j<layers;j++){
    const y=1+j*4,r=9.6-j*.25;
    line(j%2?cloth:heavy?iron:skin,[0,y,0],[0,y+5,0],r-.7,r,12);
    line(edge,[0,y+4.4,0],[0,y+5,0],r+.05,r+.1,12);
   }
   if(!heavy)for(let i=0;i<9;i++){
    const a=i*2*PI/9;
    line(i%2?cloth:skin,[8*cos(a),7,8*sin(a)],[11*cos(a),15+9*(i%2),11*sin(a)],2.8,0,5);
   }
  }else{
   if(heavy){
    line(iron,[0,2,0],[0,37,0],8.3,5.6,10);
    oval(cloth,[0,1,0],[9,9,9]);
    for(let i=0;i<8;i++){
     const a=i*PI/4;
     line(edge,[8.6*cos(a),2,8.6*sin(a)],[5.7*cos(a),36,5.7*sin(a)],.78,.22,5);
    }
   }
   for(const y of heavy?[6,9,34]:id==='stag'?[8,12,16,32]:[9,31]){
    const r=heavy?8.5-.07*y:7.65-.06*y;
    line(edge,[0,y,0],[0,y+1.4,0],r,r,12);
   }
  }
  return merge([fabric,merge(parts).scale(.01,.022,.01)]);
 }
 return {head,body,f_thigh:leg('f_thigh'),f_shin:leg('f_shin')};
}
export function dressMonster(actor,parts,spec,helpers){
 const original=spec.id==='orc';
 const model=original?null:parts['creature_'+spec.id]??=sculpt(spec,parts,helpers);
 actor.a.size=spec.size;
 for(const {key,m} of actor.meshes){
  if(key==='f_orc0'){
   m.geometry=model?.head??parts.f_orc0;
   m.morphTargetInfluences=undefined;m.updateMorphTargets();
  }else if(key==='b_torso'){
   m.geometry=model?.body??parts.b_torso;
   m.material.color.set(original?0x7d894f:0xffffff);
  }else if(key.startsWith('b_'))m.material.color.set(spec.skin??0x7d894f);
  else if(key==='f_thigh'||key==='f_shin'){
   m.geometry=model?.[key]??parts[key];m.material.color.set(original?0x5d4d40:0xffffff);
  }
 }
}
