// What can be found, worn and carried: every item is what its four numbers say, sums have limits, and nothing in the bag ever lies on something else.
import assert from 'node:assert/strict';
import {BASES,SLOTS,GIFTS,RARITY,DEEPEST,Bag,BAG,read,sane,find,rolls,total,turned,weapon} from '../src/items.js';
import {Hero} from '../src/hero.js';
import {SUITS} from '../src/suits.js';
import {dressed,pieces} from '../src/outfit.js';
import {buildParts} from '../src/models.js';
const parts=buildParts(),slots=new Set(SLOTS.map(([k])=>k.replace(/[LR]$/,'')));
for(const [id,b] of Object.entries(BASES)){assert(slots.has(b.slot)&&b.from>=1&&b.from<=DEEPEST,id);if(b.suit)assert(SUITS.some(s=>s.id===b.suit),id);if(b.mesh)assert(parts[b.mesh],id);for(const k in b.stats)assert(GIFTS[k],id+' '+k);if(b.unique)assert(b.lore);
 if(b.suit)assert(pieces(b.suit,b.slot).length>0,id+' can be seen')}
// Found things.
const dice=rolls(11),count=[0,0,0,0],worth=[0,0];for(let i=0;i<6000;i++){
 const l=1+i%DEEPEST,item=find(dice,l),it=read(item);count[item.r]++;assert.deepEqual(sane(JSON.parse(JSON.stringify(item))),item);assert(it.name&&it.price>0&&it.base.from<=l);assert.equal(it.color,RARITY[item.r].color);
 if(!it.base.unique)assert(item.r===0?!it.gifts.length:item.r===1?it.gifts.length<3&&it.gifts.length:it.gifts.length>2,it.title+it.gifts.length);assert.equal(new Set(it.gifts.map(([k])=>k)).size,it.gifts.length);
 for(const [k,v] of Object.entries(it.stats))assert(Number.isInteger(v)&&v>0&&v<=GIFTS[k].most,k);if(it.slot==='ring'||it.slot==='neck')assert(it.gifts.length)}
assert(count[1]>count[2]&&count[2]>count[3]&&count[3]>60,count.join());assert(find(rolls(3),1,{least:3}).r===3);
const a={b:'ring',r:2,l:3,s:99};assert.deepEqual(read(a),read({...a}));
for(const junk of [null,3,'ring',{},{b:'nothing',r:0,l:1,s:0},{b:'constructor',r:0,l:1,s:0},{...a,r:3},{b:'oath',r:1,l:2,s:0},{...a,l:99},{...a,s:-1},{...a,s:1.5},{b:'joust',r:0,l:1,s:0}])assert.equal(sane(junk),null);
assert(total(Array(9).fill({b:'tongue',r:3,l:6,s:0})).damage===GIFTS.damage.most);assert(turned(0)===0&&turned(60)>.2&&turned(GIFTS.armour.most)<.5);
// The bag.
const sound=bag=>{const cells=new Set;for(const i of bag.items){const [w,h]=read(i).size;for(let x=i.x;x<i.x+w;x++)for(let y=i.y;y<i.y+h;y++){const c=x+','+y;assert(!cells.has(c)&&x>=0&&y>=0&&x<BAG.w&&y<BAG.h,c);cells.add(c)}}};
for(let n=0;n<60;n++){const bag=new Bag;let refused=0;while(refused<5){bag.add(find(dice,3))||refused++}sound(bag);const all=new Set(bag.items);
 for(let i=0;i<60;i++){bag.move(bag.items[Math.floor(dice()*bag.items.length)],Math.floor(dice()*12)-1,Math.floor(dice()*6)-1);sound(bag)}bag.tidy();sound(bag);assert(bag.items.length===all.size&&bag.items.every(i=>all.has(i)))}
{const bag=new Bag,x=weapon('sword'),y=weapon('mace');bag.add(x);bag.add(y);assert(bag.move(x,y.x,y.y)&&y.x===0,'they change places')}
// Worn by the hero.
const h=new Hero;assert(read(h.gear.weapon).kind==='sword'&&h.gear.body);const helm={b:'armet',r:0,l:3,s:0},ring={b:'wolf',r:3,l:2,s:0},ring2={b:'signet',r:1,l:3,s:5};for(const i of [helm,ring,ring2])assert(h.stow(i));
const was=h.hide;assert(h.wear(helm)&&h.hide<was);assert(h.wear(ring)&&h.gear.ringL===ring&&h.wear(ring2)&&h.gear.ringR===ring2);assert.equal(h.might.agility,2);assert.equal(h.stats.agility,0);assert(h.power>1.05);assert(!h.wear(helm),'not out of the bag');
assert(!h.doff('weapon'));h.stow(weapon('axe'));assert(h.draw('axe')&&h.kind==='axe'&&h.arms.join()==='sword,axe');assert(!h.draw('mace'));assert(!h.wear(h.bag.items.find(i=>i.b==='sword'),'head'),'a sword is no hat');
assert(h.doff('head')&&!h.gear.head&&h.bag.items.includes(helm));const s=h.silver,got=h.sell(helm);assert(h.silver===s+got&&h.redeem()&&h.silver===s&&h.bag.items.includes(helm));
const [n]=h.sellPlain();assert(n===2&&h.arms.join()==='sword,axe','the last of a kind stays');assert.deepEqual(new Hero(JSON.parse(JSON.stringify(h.data))).data,h.data);
// The pedlar.
{const p=new Hero;p.dice=rolls(5);p.silver=9000;assert(p.restock(3)&&p.stock.length===5&&!p.restock(3),'nothing new before a fight is won');const i=p.stock[0],c=p.cost(i);assert(c>read(i).price&&p.buy(i)&&p.silver===9000-c&&p.bag.items.includes(i)&&!p.stock.includes(i)&&!p.buy(i));p.silver=0;assert(!p.buy(p.stock[0]));
 p.stale=true;assert.deepEqual(new Hero(JSON.parse(JSON.stringify(p.data))).data,p.data);assert(p.restock(3)&&p.stock.length===5)}
// Nothing is lost when the bag is full, and nothing is made up.
{const f=new Hero;while(f.stow({b:'charm',r:1,l:1,s:f.bag.items.length}));const big=f.gear.body;assert(!f.doff('body')&&f.gear.body===big);const c=f.bag.items[0];f.wear(c);assert(f.stow(weapon('sword'))===false);f.bag.items.length=0;f.stow({b:'great',r:0,l:1,s:0});f.stow({b:'visored',r:0,l:2,s:1});
 const junk=new Hero({gear:{head:{b:'sword',r:0,l:1,s:0},weapon:{b:'ring',r:1,l:1,s:0},body:7},bag:[{...helm,x:0,y:0},{...helm,x:1,y:1},{...helm,x:-4,y:1e9},null,{b:'x'}]});assert(!junk.gear.head&&!junk.gear.body&&junk.kind==='sword');assert.equal(junk.bag.items.length,3);sound(junk.bag)}
{const old=new Hero({earned:4,arms:['sword','axe','mace'],kind:'mace',silver:30});assert(old.kind==='mace'&&old.arms.length===3&&old.earned===4,'who played before keeps the weapons')}
// Every piece shows on the knight.
const look=dressed({head:{b:'sallet',r:0,l:3,s:0},body:{b:'norman',r:0,l:1,s:0},hands:{b:'blackfist',r:0,l:4,s:0},feet:null});assert(look.parts.some(p=>p.key==='sallet')&&look.parts.some(p=>p.key==='mtorso')&&look.parts.some(p=>p.key==='gauntlet'&&p.kind==='black')&&!look.parts.some(p=>p.key==='nasal'));assert.equal(dressed({}).parts.length,0);
for(const p of look.parts)assert(parts[p.key],p.key);
console.log('PASS items: bases, rarity, gifts, bag, wearing, selling, stored data');
