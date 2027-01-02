import * as T from 'three';
import {read} from './items.js';
// What lies on the floor of a dungeon, waiting: the thing itself or a pouch, a shaft of light in the colour of its rarity, and its name above it.
const TALL=[.0,.9,1.35,2.1];
export class Heap{
 constructor(scene,parts,names,finish){
  Object.assign(this,{parts,names,seen:new Map});this.group=new T.Group;scene.add(this.group);this.steel=finish(new T.MeshStandardMaterial({vertexColors:true}),'weapon');this.hide=new T.MeshStandardMaterial({color:0x5c4028,roughness:.9});
  this.pouch=new T.LatheGeometry([[.001,0],[.085,.006],[.11,.05],[.095,.10],[.045,.135],[.035,.15],[.058,.185],[.05,.18]].map(p=>new T.Vector2(...p)),14);
  const n=24,g=new T.CylinderGeometry(.045,.075,1,n,1,true).translate(0,.5,0),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const k=1-p.getY(i);c.push(k,k,k)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));this.shaft=g;this.ring=new T.RingGeometry(.15,.20,28).rotateX(-Math.PI/2);
 }
 drop(k){const o=this.seen.get(k);this.seen.delete(k);this.group.remove(o.group);o.light.dispose();o.name.remove()}
 /** list: [{item,x,z,age}]  screen(point): pixels, or null if the names are not to be seen now */
 draw(list,time,screen){
  for(const k of this.seen.keys())if(!list.includes(k))this.drop(k);
  const taken=[];for(const g of list){
   let o=this.seen.get(g);if(!o){
    const it=read(g.item),group=new T.Group,light=new T.MeshBasicMaterial({color:it.color,vertexColors:true,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),weapon=it.slot==='weapon';
    const body=new T.Mesh(weapon?this.parts[it.base.mesh]??this.parts[{sword:'swordLong',axe:'axeBeard',mace:'maceFlange'}[it.kind]]:this.pouch,weapon?this.steel:this.hide);body.castShadow=true;if(weapon){body.rotation.set(Math.PI/2,0,Math.PI/2);body.position.set(-.3,.05,0)}
    const ring=new T.Mesh(this.ring,light);ring.position.y=.012;group.add(body,ring);if(TALL[g.item.r]){const s=new T.Mesh(this.shaft,light);s.scale.y=TALL[g.item.r];group.add(s)}
    group.position.set(g.x,0,g.z);group.rotation.y=(g.item.s%628)/100;this.group.add(group);const name=document.createElement('b');name.textContent=it.name;name.style.color=it.color;this.names.append(name);this.seen.set(g,o={group,body,light,name,wide:name.offsetWidth+4});
   }
   // It drops from a hand's height.
   const t=Math.min(1,g.age/.32),y=.8*(1-t*t);o.group.position.y=y;o.light.opacity=(.38+.14*Math.sin(time*2.6+g.x))*t;
   const p=screen({x:g.x,y:y+.34,z:g.z});o.name.hidden=!p;if(!p)continue;/* names do not cover each other */for(let i=0,hit;i<12&&(hit=taken.find(q=>Math.abs(q[0]-p[0])<(q[2]+o.wide)/2&&Math.abs(q[1]-p[1])<23));i++)p[1]=hit[1]-23;taken.push([p[0],p[1],o.wide]);o.name.style.transform=`translate(${p[0]}px,${p[1]}px) translate(-50%,-100%)`;
  }
 }
}
