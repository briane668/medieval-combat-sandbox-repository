// The rules of a dungeon: what the letters of a map mean, where one can stand, which rooms the doors part. No graphics here.
import {giftFault} from './hero.js';
export const CELL=1.6,HIGH=2.6,LOW=.42;
const WALLS=new Set(['#',' ','T','X','U']),DOORS=new Set(['+','L']),DIRS=[[0,1],[1,0],[0,-1],[-1,0]],hyp=Math.hypot;
/** What stands in the way: r a round thing, or w x d a box. */
const SOLID={P:{r:.36},B:{r:.33},F:{r:.34},R:{r:.42},C:{w:.36,d:.26},O:{w:.44,d:.98,z:CELL/2}};
export function parse(level){
 const rows=level.map.replace(/^\n+|\s+$/g,'').split('\n'),W=Math.max(...rows.map(r=>r.length)),H=rows.length;
 const at=(c,r)=>rows[r]?.[c]??'#',wall=(c,r)=>WALLS.has(at(c,r)),door=(c,r)=>DOORS.has(at(c,r)),X=c=>(c-W/2+.5)*CELL,Z=r=>(r-H/2+.5)*CELL,C=x=>Math.floor(x/CELL+W/2),R=z=>Math.floor(z/CELL+H/2),id=(c,r)=>r*W+c;
 // Rooms: floor that hangs together without going through a door.
 const room=new Int16Array(W*H).fill(-1),rooms=[];
 for(let r=0;r<H;r++)for(let c=0;c<W;c++){if(wall(c,r)||door(c,r)||room[id(c,r)]>=0)continue;
  const me={id:rooms.length,cells:[],doors:[],foe:null},open=[[c,r]];room[id(c,r)]=me.id;rooms.push(me);
  while(open.length){const [a,b]=open.pop();me.cells.push([a,b]);for(const [x,y] of DIRS){const p=a+x,q=b+y;if(!wall(p,q)&&!door(p,q)&&room[id(p,q)]<0){room[id(p,q)]=me.id;open.push([p,q])}}}
 }
 const doors=[],things=[],solids=new Map,block=(x,z,s)=>{const o={x,z:z+(s.z??0),...s};delete o.at;for(let r=R(o.z)-1;r<=R(o.z)+1;r++)for(let c=C(x)-1;c<=C(x)+1;c++){const k=id(c,r);solids.set(k,[...(solids.get(k)??[]),o])}};
 let start=null,exit=null,chest=0;
 for(let r=0;r<H;r++)for(let c=0;c<W;c++){
  const k=at(c,r),x=X(c),z=Z(r),here={k,c,r,x,z,id:c+','+r,room:room[id(c,r)]};if(k==='#'||k===' '||k==='.')continue;
  if(DOORS.has(k)){const ns=wall(c-1,r)&&wall(c+1,r),sides=(ns?[[0,-1],[0,1]]:[[-1,0],[1,0]]).map(([a,b])=>wall(c+a,r+b)?-1:room[id(c+a,r+b)]),d={...here,ns,locked:k==='L',lock:k==='L',sides,open:0,swing:1};doors.push(d);for(const s of sides)if(s>=0)rooms[s].doors.push(d);continue}
  if(WALLS.has(k)){const way=DIRS.find(([a,b])=>!wall(c+a,r+b));things.push({...here,way,room:way?room[id(c+way[0],r+way[1])]:-1});if(k==='X')exit=things.at(-1);continue}
  if(k==='E')start={x,z,room:here.room};
  if(/[1-9]/.test(k))rooms[here.room].foe={key:k,x,z,...level.foes[k]};
  if(k==='C')here.holds=level.chests?.[chest++];
  things.push(here);if(SOLID[k])block(x,z,SOLID[k]);
 }
 const push=(p,r,x,z,w,d)=>{ // out of a box, the short way
  const nx=Math.max(x-w,Math.min(x+w,p.x)),nz=Math.max(z-d,Math.min(z+d,p.z)),dx=p.x-nx,dz=p.z-nz,far=hyp(dx,dz);if(far>=r)return;
  if(far>1e-6){p.x=nx+dx/far*r;p.z=nz+dz/far*r;return}
  const gaps=[p.x-(x-w),x+w-p.x,p.z-(z-d),z+d-p.z],i=gaps.indexOf(Math.min(...gaps));if(i===0)p.x=x-w-r;if(i===1)p.x=x+w+r;if(i===2)p.z=z-d-r;if(i===3)p.z=z+d+r;
 };
 const shut=d=>d.open<.55,maze={
  W,H,at,wall,door,X,Z,rooms,doors,things,start,exit,shut,
  roomAt:p=>room[id(C(p.x),R(p.z))]??-1,
  /** Move p {x, z} out of walls, closed doors and furniture. r: how wide it is. */
  confine(p,r=.34){
   for(let n=0;n<2;n++){
    const c=C(p.x),q=R(p.z);
    for(let b=q-1;b<=q+1;b++)for(let a=c-1;a<=c+1;a++)if(wall(a,b))push(p,r,X(a),Z(b),CELL/2,CELL/2);
    for(const d of doors)if(Math.abs(d.x-p.x)<2&&Math.abs(d.z-p.z)<2){if(shut(d))push(p,r,d.x,d.z,d.ns?CELL/2:.10,d.ns?.10:CELL/2);for(const s of [-.69,.69])push(p,r,d.x+(d.ns?s:0),d.z+(d.ns?0:s),d.ns?.11:.17,d.ns?.17:.11)}
    for(const s of solids.get(id(c,q))??[])if(s.r){const x=p.x-s.x,z=p.z-s.z,far=hyp(x,z),want=s.r+r;if(far<want){const k=far>1e-6?want/far:0;p.x=k?s.x+x*k:s.x+want;p.z=k?s.z+z*k:s.z}}else push(p,r,s.x,s.z,s.w,s.d);
   }
   return p;
  },
  /** Cells from a to b, or null. pass(door): may one go through? */
  path(a,b,pass=()=>true){
   const from=[C(a.x),R(a.z)],goal=id(C(b.x),R(b.z)),was=new Map([[id(...from),null]]),line=[from];
   while(line.length){const [c,r]=line.shift();if(id(c,r)===goal){const way=[];for(let q=[c,r];q;q=was.get(id(...q)))way.unshift({x:X(q[0]),z:Z(q[1])});return way}
    for(const [x,y] of DIRS){const p=c+x,q=r+y,d=doors.find(d=>d.c===p&&d.r===q);if(wall(p,q)||was.has(id(p,q))||d&&!pass(d)||SOLID[at(p,q)]&&id(p,q)!==goal||at(p,q-1)==='O')continue;was.set(id(p,q),[c,r]);line.push([p,q])}}
   return null;
  },
  /** Walls that would hide a floor behind them (north of them) are cut low. */
  height(c,r){if(at(c,r)==='X'||at(c,r)==='U')return 0;for(let n=1;n<=3;n++)if(!wall(c,r-n))return LOW;return HIGH}
 };
 return maze;
}
/** What is wrong with a level, in plain words. Empty: it can be played. */
export function faults(level,known=()=>true){
 const m=parse(level),bad=[];if(!m.start)bad.push('沒有起點 E');if(!m.exit?.way)bad.push('沒有出口 X，或出口沒有接到地板');if(bad.length)return bad;
 const keys=m.things.filter(t=>t.k==='K'),front={x:m.exit.x+m.exit.way[0]*CELL,z:m.exit.z+m.exit.way[1]*CELL};
 if(m.doors.some(d=>d.lock)&&!keys.some(k=>m.path(m.start,k,d=>!d.lock)))bad.push('有上鎖的門，但拿不到鑰匙 K');
 if(!m.path(m.start,front))bad.push('從起點走不到出口');
 for(const d of m.doors)if(d.sides.includes(-1))bad.push('第 '+(d.r+1)+' 列第 '+(d.c+1)+' 格的門沒有兩側都接到地板');
 const chests=m.things.filter(t=>t.k==='C'),listed=level.chests??[];if(chests.length!==listed.length)bad.push('地圖上有 '+chests.length+' 個寶箱 C，chests 卻寫了 '+listed.length+' 個');listed.forEach((g,i)=>{if(giftFault(g))bad.push('第 '+(i+1)+' 個寶箱的內容寫錯了')});
 for(const [k,f] of Object.entries(level.foes??{}))if(f.gives&&giftFault(f.gives))bad.push(k+' 號敵人的 gives 寫錯了');
 const digits=m.things.filter(t=>/[1-9]/.test(t.k));
 for(const t of digits){if(!level.foes?.[t.k]?.who?.length)bad.push('地圖上的 '+t.k+' 沒有寫在 foes');else for(const w of level.foes[t.k].who)if(!known(w))bad.push('沒有叫 '+w+' 的怪物');if(digits.filter(o=>o.room===t.room).length>1)bad.push('同一間房有兩個數字');if(m.rooms[t.room].cells.length<12)bad.push(t.k+' 號敵人的房間太小');if(t.room===m.start.room)bad.push('起點的房間不能有敵人')}
 return bad;
}
