import {attributes} from './attributes.js';
// Everything that can be worn, held and carried. Rules only. An item is four small numbers, {b: base, r: rarity, l: level, s: seed};
// what it is called and what it does follows from them, so nothing that comes out of a store can be better than what can be found.
export const SLOTS=[['head','頭盔'],['neck','項鍊'],['hands','手套'],['body','鎧甲'],['weapon','兵器'],['belt','腰帶'],['ringL','戒指'],['ringR','戒指'],['feet','靴子']];
export const RARITY=[{name:'普通',color:'#d9d5c9',worth:4},{name:'魔法',color:'#8ea6ff',worth:12},{name:'稀有',color:'#f2dd62',worth:35},{name:'傳奇',color:'#ef8b3c',worth:120}];
export const DEEPEST=6,BAG={w:10,h:4};
const SIZE={head:[2,2],neck:[1,1],hands:[2,2],body:[2,3],belt:[2,1],ring:[1,1],feet:[2,2],sword:[1,3],axe:[2,3],mace:[1,3]};
// from: the level where it begins to turn up. mesh: what the hand holds (none: the plain one of its kind). suit: whose look it is (suits.js).
const arm=(kind,id,name,from,damage,mesh)=>[id,{slot:'weapon',kind,name,from,stats:damage?{damage}:{},mesh}],
 worn=(slot,id,name,from,armour,suit)=>[id,{slot,name,from,stats:armour?{armour}:{},suit}];
export const BASES=Object.fromEntries([
 arm('sword','sword','長劍',1,0),arm('sword','saber','彎刀',2,5,'swordSaber'),arm('sword','pale','騎士劍',4,10,'swordPale'),
 arm('axe','axe','戰斧',1,0),arm('axe','fang','獠牙斧',2,5,'axeFang'),arm('axe','crescent','新月斧',4,10,'axeCrescent'),
 arm('mace','mace','鋼錘',1,0),arm('mace','stone','石首錘',2,5,'maceStone'),arm('mace','morning','稜錘',4,10),
 worn('body','norman','諾曼鎖子甲',1,10,'norman'),worn('body','crusader','十字軍罩袍',1,12,'crusader'),worn('body','brigandine','鉚釘布面甲',2,15,'brigandine'),worn('body','white','早期白甲',2,17,'white'),
 worn('body','milan','米蘭圓甲',3,19,'milan'),worn('body','gothic','哥德板甲',3,20,'gothic'),worn('body','plate','全身板甲',3,21,'plate'),worn('body','joust','蛙嘴比武甲',4,23,'joust'),worn('body','maximilian','稜紋甲',4,24,'maximilian'),worn('body','greenwich','鎏金甲',5,26,'greenwich'),worn('body','cuirassier','胸甲騎兵甲',5,28,'cuirassier'),
 worn('head','nasal','護鼻盔',1,5,'norman'),worn('head','great','桶形大盔',1,6,'crusader'),worn('head','visored','尖嘴面盔',2,7,'brigandine'),worn('head','bascinet','圓面大盔',2,8,'white'),
 worn('head','barbuta','巴布塔盔',3,9,'milan'),worn('head','sallet','薩萊盔',3,9,'gothic'),worn('head','armet','閉面盔',3,10,'plate'),worn('head','frog','蛙嘴盔',4,11,'joust'),worn('head','bellows','風箱面盔',4,11,'maximilian'),worn('head','gilded','高脊盔',5,12,'greenwich'),
 worn('hands','gloves','皮手套',1,2),worn('hands','gauntlets','鐵手甲',2,4,'plate'),worn('hands','blackfist','黑鋼手甲',4,6,'black'),
 worn('feet','boots','皮靴',1,2),worn('feet','sabatons','尖頭鐵靴',2,4,'gothic'),worn('feet','bears','寬頭鐵靴',3,5,'plate'),worn('feet','fluted','稜紋鐵靴',4,6,'maximilian'),
 worn('belt','strap','皮腰帶',1,1),worn('belt','girdle','騎士腰帶',3,3),
 worn('neck','charm','護身符',1,0),worn('neck','cross','銀十字',3,0),worn('ring','ring','戒指',1,0),worn('ring','signet','紋章戒',3,0)
]);
// One of a kind. Their gifts are always the same.
const only=(id,slot,name,from,stats,lore,o={})=>{BASES[id]={slot,name,from,stats,lore,unique:true,...o}};
only('oath','weapon','亡王之誓',2,{damage:18,leech:1,vitality:1},'墓裡的王把它交給了最後一個還站著的人。',{kind:'sword',mesh:'swordPale'});
only('tongue','weapon','熔獄之舌',4,{damage:26,limb:20,strength:1},'劍身從來沒有冷過。',{kind:'sword',mesh:'swordInfernal'});
only('cleaver','weapon','屠夫的遺物',2,{damage:16,limb:30,mend:8},'刃上的缺口，每一個都有名字。',{kind:'axe',mesh:'axeButcher'});
only('ember','weapon','灰燼權杖',3,{damage:20,kick:25,strength:2},'暴君用它點火，也用它判決。',{kind:'mace',mesh:'maceEmber'});
only('death','head','骷髏公爵',2,{armour:14,damage:6,mend:6},'他要敵人死前看見自己的將來。',{suit:'cuirassier'});
only('prince','body','黑太子的閱兵甲',3,{armour:30,health:20,silver:25},'只穿過一次，那天城就破了。',{suit:'black'});
only('grip','hands','鐵誓',2,{armour:6,damage:8,skill:2},'握住了，就不再放開。',{suit:'black'});
only('stand','feet','不退之靴',2,{armour:7,kick:30,endurance:2},'鞋底還嵌著舊王道的碎石。',{suit:'greenwich'});
only('drunk','belt','酒鬼的腰帶',1,{armour:2,flask:30,health:12},'多出來的扣環全用來掛瓶子。');
only('warden','neck','守墓人的護符',1,{leech:1,vitality:1,luck:15},'翻過來，背面刻著你的名字。');
only('wolf','ring','狼王之環',2,{agility:2,damage:6,energy:10},'內側有牙印。');
only('faceless','ring','無面者的指環',3,{luck:30,silver:40,skill:1},'戴上之後，沒有人記得你的長相。');

// What an item can give. [lo, hi]: from the shallowest to the deepest. most: where the sum of everything worn ends.
const JEWEL=['neck','ring'],PLATE=['head','body','hands','feet','belt'];
export const GIFTS={
 damage:{text:n=>'傷害 +'+n+'%',adj:'鋒利',noun:'利刃',most:60,at:{weapon:[4,16],hands:[2,7],ring:[2,7]}},
 armour:{text:n=>'護甲 +'+n,adj:'堅固',noun:'鐵壁',most:140,at:Object.fromEntries(PLATE.map(s=>[s,s==='body'?[3,10]:[2,6]]))},
 health:{text:n=>'生命 +'+n,adj:'強健',noun:'巨熊',most:80,at:Object.fromEntries([...PLATE,...JEWEL].map(s=>[s,s==='body'?[6,20]:[3,12]]))},
 energy:{text:n=>'精力 +'+n,adj:'不倦',noun:'駿馬',most:60,at:Object.fromEntries(['body','feet','belt',...JEWEL].map(s=>[s,[3,12]]))},
 ...Object.fromEntries(attributes.map(([key,title],i)=>[key,{text:n=>title+' +'+n,adj:['蠻力','輕盈','厚實','堅忍','老練'][i],noun:['公牛','靈貓','磐石','長河','劍師'][i],most:3,at:Object.fromEntries({strength:['weapon','hands','ring'],agility:['feet','ring','neck'],vitality:['body','head','neck'],endurance:['belt','feet','body'],skill:['head','hands','weapon']}[key].map(s=>[s,[1,1.9]]))}])),
 limb:{text:n=>'部位傷勢 +'+n+'%',adj:'殘酷',noun:'斷骨',most:50,at:{weapon:[6,22],hands:[4,12]}},
 kick:{text:n=>'踢擊擊退 +'+n+'%',adj:'沉重',noun:'撞門者',most:50,at:{feet:[8,25],belt:[5,15]}},
 leech:{text:n=>'命中時回復 '+n+' 生命',adj:'嗜血',noun:'蝙蝠',most:4,at:{weapon:[1,2],ring:[1,1]}},
 mend:{text:n=>'處決多回復 '+n+' 生命',adj:'冷酷',noun:'劊子手',most:25,at:{weapon:[3,10],head:[2,7],neck:[3,8]}},
 flask:{text:n=>'藥水效果 +'+n+'%',adj:'芬芳',noun:'藥師',most:50,at:{belt:[6,18],neck:[5,15]}},
 silver:{text:n=>'銀幣 +'+n+'%',adj:'貪婪',noun:'商人',most:100,at:{ring:[8,28],neck:[8,28],belt:[6,18],head:[6,18]}},
 luck:{text:n=>'尋寶 +'+n+'%',adj:'幸運',noun:'喜鵲',most:80,at:{ring:[6,20],neck:[6,20],feet:[4,12]}}
};
const DARK=['烏鴉','墓土','寒鐵','灰狼','斷誓','夜哨','血月','荒骨','老王','燼火'],THING={weapon:['之吻','之牙','審判','悲歌'],head:['之冠','凝視','面容'],body:['之皮','壁壘','裹布'],hands:['之握','之爪'],feet:['之蹤','長路'],belt:['之縛','環扣'],neck:['之墜','低語'],ring:['之環','契約']};
/** Small, quick and always the same for the same seed. */
export function rolls(seed){let a=seed>>>0;return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
/** An item out of a store, or nothing if there is no such thing. */
export function sane(d){
 const base=d&&typeof d==='object'&&typeof d.b==='string'&&Object.hasOwn(BASES,d.b)?BASES[d.b]:null;
 if(!base||!int(d.r,0,3)||!int(d.l,1,DEEPEST)||!int(d.s,0,4294967295)||!!base.unique!==(d.r===3)||base.from>d.l)return null;
 return {b:d.b,r:d.r,l:d.l,s:d.s};
}
const known=new Map;
/** What an item is: {name, title, slot, kind, size, stats, own, gifts, price, color, base} */
export function read(item){
 const key=[item.b,item.r,item.l,item.s].join();let it=known.get(key);if(it)return it;
 const base=BASES[item.b],{slot}=base,rarity=RARITY[item.r],dice=rolls(item.s),gifts=[];
 if(!base.unique&&item.r){
  const open=Object.keys(GIFTS).filter(k=>GIFTS[k].at[slot]),n=Math.min(open.length,item.r===1?1+(dice()<.45):3+(dice()<.4));
  for(let i=0;i<n;i++){const k=open.splice(Math.floor(dice()*open.length),1)[0],[lo,hi]=GIFTS[k].at[slot],q=(item.l-1)/(DEEPEST-1)*.6+dice()*.4;gifts.push([k,Math.max(1,Math.round(lo+(hi-lo)*q))])}
 }
 const stats={...base.stats};for(const [k,v] of gifts)stats[k]=(stats[k]??0)+v;
 const w=gifts.map(([k])=>GIFTS[k]),pick=a=>a[Math.floor(dice()*a.length)];
 const name=item.r===1?w[0].adj+'的'+(w[1]?w[1].noun+'之':'')+base.name:item.r===2?pick(DARK)+pick(THING[slot]):base.name;
 it={name,title:rarity.name+(base.unique?'':'　'+base.name),slot,kind:base.kind,size:SIZE[base.kind??slot],stats,own:base.unique?{}:base.stats,gifts:base.unique?Object.entries(base.stats):gifts,price:Math.round(rarity.worth*(1+.25*(item.l-1))),color:rarity.color,base};
 if(known.size>600)known.clear();known.set(key,it);return it;
}
/** The sum of what is worn, each kind up to its limit. */
export function total(items){
 const sum=Object.fromEntries(Object.keys(GIFTS).map(k=>[k,0]));for(const i of items)if(i)for(const [k,v] of Object.entries(read(i).stats))sum[k]+=v;
 for(const k in sum)sum[k]=Math.min(GIFTS[k].most,sum[k]);return sum;
}
/** Share of a blow that armour keeps off. Every further plate helps a little less. */
export const turned=armour=>armour/(armour+170);
export const weapon=(kind,l=1,r=0,s=0)=>({b:kind,r,l,s});
/** Something lies there. level: how deep. luck: in hundredths. least: no worse than this. */
export function find(dice,level,{luck=0,least=0}={}){
 const l=Math.max(1,Math.min(DEEPEST,level)),k=1+luck/100,q=dice();let r=q<(.012+.007*l)*k?3:q<(.10+.03*l)*k?2:q<(.52+.03*l)*k?1:0;r=Math.max(r,least);
 const pool=Object.entries(BASES).filter(([,b])=>b.from<=l&&!!b.unique===(r===3));
 // First what sort of thing, so that there are not ten helmets to every ring; then which. What belongs deeper comes up more often there.
 const sorts=[...new Set(pool.map(([,b])=>b.slot))],share=s=>s==='weapon'||s==='body'?1.5:s==='ring'?1.3:1;let t=dice()*sorts.reduce((n,s)=>n+share(s),0);const sort=sorts.find(s=>(t-=share(s))<0)??sorts[0];
 const of=pool.filter(([,b])=>b.slot===sort);let u=dice()*of.reduce((n,[,b])=>n+b.from+1,0);const b=(of.find(([,b])=>(u-=b.from+1)<0)??of[0])[0];
 // A plain ring would do nothing at all.
 if(sort==='ring'||sort==='neck')r=Math.max(r,1);
 return {b,r,l,s:Math.floor(dice()*4294967296)};
}
/** A bag with places. Items carry their own corner: x to the right, y down. */
export class Bag{
 constructor(w=BAG.w,h=BAG.h){this.w=w;this.h=h;this.items=[]}
 over(item,x,y){const [w,h]=read(item).size;return this.items.filter(o=>{if(o===item)return false;const [a,b]=read(o).size;return x<o.x+a&&o.x<x+w&&y<o.y+b&&o.y<y+h})}
 inside(item,x,y){const [w,h]=read(item).size;return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x+w<=this.w&&y+h<=this.h}
 free(item,x,y){return this.inside(item,x,y)&&!this.over(item,x,y).length}
 spot(item){for(let x=0;x<this.w;x++)for(let y=0;y<this.h;y++)if(this.free(item,x,y))return {x,y};return null}
 /** Into that place, or the first that is free. */
 add(item,x,y){const p=this.free(item,x,y)?{x,y}:this.spot(item);if(!p)return false;Object.assign(item,p);if(!this.items.includes(item))this.items.push(item);return true}
 take(item){const i=this.items.indexOf(item);if(i>=0)this.items.splice(i,1);return i>=0}
 /** To another place. One thing that lies there makes room. */
 move(item,x,y){
  if(!this.inside(item,x,y))return false;const hit=this.over(item,x,y);if(hit.length>1)return false;
  const was={x:item.x,y:item.y};Object.assign(item,{x,y});if(!hit.length)return true;
  const [o]=hit,old={x:o.x,y:o.y};this.take(o);if(this.add(o,was.x,was.y))return true;
  Object.assign(o,old);this.items.push(o);Object.assign(item,was);return false;
 }
 /** Big things first, like to like. Leaves everything where it is if that would not fit. */
 tidy(){
  const all=[...this.items],was=all.map(i=>({x:i.x,y:i.y})),rank=i=>{const {size,slot}=read(i);return -size[1]*100-size[0]*40+SLOTS.findIndex(([k])=>k.startsWith(slot))-i.r*.1};
  this.items=[];for(const i of [...all].sort((a,b)=>rank(a)-rank(b)))if(!this.add(i)){all.forEach((o,n)=>Object.assign(o,was[n]));this.items=all;return false}return true;
 }
}
