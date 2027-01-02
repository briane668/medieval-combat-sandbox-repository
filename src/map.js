import {RARITY} from './items.js';
// The map that draws itself: only what has been seen, with what is worth going back for. `quest.known` holds a 1 for every cell that was in sight.
const FLOOR='#6d6250',EDGE='#d8c08c',PIT='#15110f',HOT='#8c3212';
/** span: how many cells fit across; null shows everything that is known. */
export function chart(canvas,quest,yaw,span=null){
 const m=quest.maze,g=canvas.getContext('2d'),{width:w,height:h}=canvas,{known,key}=quest,on=(c,r)=>c>=0&&r>=0&&c<m.W&&r<m.H&&known[r*m.W+c],size=m.X(1)-m.X(0);
 const cell=p=>[(p.x-m.X(0))/size,(p.z-m.Z(0))/size],me=cell(quest.me);let s=w/(span??1),ox=w/2-me[0]*s,oy=h/2-me[1]*s;
 if(!span){let a=m.W,b=m.H,c=0,d=0;for(let r=0;r<m.H;r++)for(let q=0;q<m.W;q++)if(on(q,r)){a=Math.min(a,q);c=Math.max(c,q);b=Math.min(b,r);d=Math.max(d,r)}s=Math.min(w/(c-a+3),h/(d-b+3),30);ox=w/2-(a+c)/2*s;oy=h/2-(b+d)/2*s}
 const at=p=>{const [c,r]=cell(p);return [ox+c*s,oy+r*s]},dot=(p,r,color,line)=>{const [x,y]=at(p);g.beginPath();g.arc(x,y,Math.max(2,r*s),0,7);g.fillStyle=color;g.fill();if(line){g.strokeStyle=line;g.lineWidth=1;g.stroke()}};
 g.clearRect(0,0,w,h);g.lineWidth=Math.max(1.2,s*.13);
 for(let r=0;r<m.H;r++)for(let c=0;c<m.W;c++){
  if(!on(c,r)||m.wall(c,r))continue;const x=ox+(c-.5)*s,y=oy+(r-.5)*s,k=m.at(c,r);if(x>w||y>h||x+s<0||y+s<0)continue;
  g.fillStyle=k==='_'?quest.level.lava?HOT:PIT:k==='='?'#9a7547':FLOOR;g.fillRect(x-.3,y-.3,s+.6,s+.6);
  g.strokeStyle=EDGE;g.beginPath();for(const [a,b,x0,y0,x1,y1] of [[0,-1,0,0,1,0],[0,1,0,1,1,1],[-1,0,0,0,0,1],[1,0,1,0,1,1]])if(m.wall(c+a,r+b)){g.moveTo(x+x0*s,y+y0*s);g.lineTo(x+x1*s,y+y1*s)}g.stroke();
 }
 const near=(t)=>on(t.c,t.r)||[[0,1],[1,0],[0,-1],[-1,0]].some(([a,b])=>on(t.c+a,t.r+b));
 for(const d of m.doors)if(near(d)){const [x,y]=at(d);g.fillStyle=d.locked?key?'#f0c35a':'#d8503c':'#b9a06a';d.ns?g.fillRect(x-s/2,y-s*.16,s,s*.32):g.fillRect(x-s*.16,y-s/2,s*.32,s)}
 for(const t of m.things)if(near(t)){if(t.k==='R')dot(t,.42,'#ff9a3c','#ffe2a3');if(t.k==='C'&&!t.taken)dot(t,.34,'#e8cf6a','#4a3210');if(t.k==='K'&&!t.taken)dot(t,.3,'#fff3b0','#7a5a10')}
 if(m.exit&&near(m.exit)){const [x,y]=at(m.exit);g.fillStyle='#bcd8ff';g.fillRect(x-s*.4,y-s*.4,s*.8,s*.8)}
 for(const i of quest.ground)dot(i,.2,RARITY[i.item.r].color);
 if(quest.state==='fight'&&quest.host&&!quest.duel.foe.down)dot(quest.foe,.36,'#e0463a','#2a0a08');
 const [x,y]=at(quest.me),q=Math.max(span?9:6,s*.55);g.save();g.translate(x,y);g.rotate(-yaw);g.beginPath();g.moveTo(0,q*1.2);g.lineTo(q*.75,-q*.8);g.lineTo(0,-q*.35);g.lineTo(-q*.75,-q*.8);g.closePath();g.fillStyle='#fff';g.strokeStyle='#1c1712';g.lineWidth=1.5;g.fill();g.stroke();g.restore();
}
