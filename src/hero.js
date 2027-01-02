import {attributes} from './attributes.js';
import {SLOTS,Bag,read,sane,total,turned,weapon,find,rolls} from './items.js';
// Who walks through the dungeons: what has been earned, found and bought. Rules only. It is separate from the training ground,
// starts with nothing but a sword, an iron cap and a coat of mail, and is kept between visits (see `data`, which goes into localStorage as it is).
export const ARMS=['sword','axe','mace'];
/** most: how often a weapon can be honed, at the price of each time. gain: share of force that each time adds. */
export const EDGE={most:3,gain:.06,price:[60,110,170]};
/** Draughts: how many one starts with, how many fit on the belt, and the share of full health that one gives back. */
export const FLASK={start:2,most:5,heal:.45};
export const MOST=25,RANK=5;
/** A pedlar asks so many times what he would give. */
export const MARKUP=5;
const whole=(v,most)=>Number.isInteger(v)?Math.max(0,Math.min(most,v)):0,texts=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'))].slice(0,400):[];
const bare=({b,r,l,s})=>({b,r,l,s});
export class Hero{
 /** Whatever comes out of the store is bounded before it is believed. */
 constructor(data){
  const d=data&&typeof data==='object'?data:{};this.earned=whole(d.earned,MOST);this.stats={};let left=this.earned;
  for(const [key] of attributes){this.stats[key]=whole(d.stats?.[key],Math.min(RANK,left));left-=this.stats[key]}
  this.silver=whole(d.silver,9999);this.edge=whole(d.edge,EDGE.most);this.flasks=Math.max(FLASK.start,whole(d.flasks,FLASK.most));
  // What is worn, and what is in the bag. Somebody from before there was a bag gets the weapons that were found then.
  this.gear=Object.fromEntries(SLOTS.map(([k])=>{const i=sane(d.gear?.[k]);return [k,i&&k.startsWith(read(i).slot)?i:null]}));this.bag=new Bag;
  if(!d.gear||typeof d.gear!=='object'){const own=ARMS.filter(k=>k==='sword'||texts(d.arms).includes(k)),kind=own.includes(d.kind)?d.kind:'sword';this.gear.weapon=weapon(kind);this.gear.body={b:'norman',r:0,l:1,s:0};this.gear.head={b:'nasal',r:0,l:1,s:0};for(const k of own)if(k!==kind)this.bag.add(weapon(k))}
  else{if(Array.isArray(d.bag))for(const raw of d.bag.slice(0,40)){const i=sane(raw);if(i)this.bag.add(i,raw.x,raw.y)}this.gear.weapon??=weapon('sword')}
  this.stock=Array.isArray(d.stock)?d.stock.slice(0,5).map(sane).filter(Boolean):[];/* somebody was beaten since the pedlar last unpacked */this.stale=!!d.stale;
  this.sold=null;this.dice=Math.random;
  /* got: rewards that come only once. cleared: levels that were left by the way out. */
  this.got=new Set(texts(d.got));this.cleared=new Set(texts(d.cleared));this.at=typeof d.at==='string'?d.at:null;this.run=d.run&&typeof d.run==='object'?d.run:null;
 }
 get data(){const {earned,stats,silver,edge,flasks,arms,kind,gear,at,run}=this;return {earned,stats,silver,edge,flasks,arms,kind,gear:Object.fromEntries(Object.entries(gear).map(([k,i])=>[k,i&&bare(i)])),bag:this.bag.items.map(i=>({...bare(i),x:i.x,y:i.y})),stock:this.stock.map(bare),stale:this.stale,at,run,got:[...this.got],cleared:[...this.cleared]}}
 get points(){return this.earned-Object.values(this.stats).reduce((a,b)=>a+b,0)}
 /** Kinds of weapon at hand, on the belt or in the bag. */
 get arms(){const all=[this.gear.weapon,...this.bag.items].map(i=>read(i).kind);return ARMS.filter(k=>all.includes(k))}
 get kind(){return read(this.gear.weapon).kind}
 /** Everything that is worn taken together, and what the hero is with it. */
 get sum(){return total(Object.values(this.gear))}
 get might(){const s=this.sum;return Object.fromEntries(Object.entries(this.stats).map(([k,v])=>[k,v+s[k]]))}
 get power(){return (1+EDGE.gain*this.edge)*(1+this.sum.damage/100)}
 get hide(){return 1-turned(this.sum.armour)}
 /** The place where an item goes: of two rings the free finger first. */
 slot(item){const {slot}=read(item);return slot!=='ring'?slot:this.gear.ringL&&!this.gear.ringR?'ringR':'ringL'}
 suits(item,slot){return slot in this.gear&&slot.startsWith(read(item).slot)}
 stow(item){return this.bag.add(item)}
 /** From the bag onto the body. What was worn there goes into the bag; false if it has no room. */
 wear(item,slot=this.slot(item)){
  if(!this.bag.items.includes(item)||!this.suits(item,slot))return false;const {x,y}=item,old=this.gear[slot];this.bag.take(item);
  if(old&&!this.bag.add(old,x,y)){this.bag.add(item,x,y);return false}
  this.gear[slot]=item;return true;
 }
 /** Back into the bag. Nobody walks in here without a weapon. */
 doff(slot,x,y){const i=this.gear[slot];if(!i||slot==='weapon'||!this.bag.add(i,x,y))return false;this.gear[slot]=null;return true}
 /** The best weapon of that kind comes into the hand. */
 draw(kind){if(this.kind===kind)return true;const best=this.bag.items.filter(i=>read(i).kind===kind).sort((a,b)=>b.r-a.r||(read(b).stats.damage??0)-(read(a).stats.damage??0))[0];return !!best&&this.wear(best,'weapon')}
 /** One sale can be taken back. @returns what it brought */
 sell(item){if(!this.bag.take(item))return 0;const {price}=read(item);this.silver=Math.min(9999,this.silver+price);this.sold=item;return price}
 /** Everything plain in the bag goes, but never the last weapon of its kind. */
 sellPlain(){let n=0,got=0;for(const i of [...this.bag.items])if(!i.r&&!(read(i).kind&&[this.gear.weapon,...this.bag.items].filter(o=>read(o).kind===read(i).kind).length<2)){n++;got+=this.sell(i)}return [n,got]}
 redeem(){const i=this.sold;if(!i||this.silver<read(i).price||!this.bag.add(i))return false;this.silver-=read(i).price;this.sold=null;return true}
 /** The pedlar at the fire. What he has changes once somebody was beaten. */
 restock(depth){if(this.stock.length&&!this.stale)return false;this.stale=false;this.stock=[2,1,1,1,0].map(least=>this.loot(depth,least));return true}
 cost(item){return read(item).price*MARKUP}
 buy(item){const i=this.stock.indexOf(item);if(i<0||this.silver<this.cost(item)||!this.stow(item))return false;this.silver-=this.cost(item);this.stock.splice(i,1);return true}
 /** How deep a place is for somebody who has been through it before. */
 depth(floor,id){return floor+1+(this.cleared.has(id)?2:0)}
 loot(depth,least=0){return find(this.dice,depth,{luck:this.sum.luck,least})}
 get price(){return EDGE.price[this.edge]??null}
 /** Something to do at a fire. */
 get due(){return this.points>0&&Object.values(this.stats).some(v=>v<RANK)||this.price!==null&&this.silver>=this.price}
 raise(key,by=1){if(!(key in this.stats)||by>0&&(!this.points||this.stats[key]>=RANK)||by<0&&!this.stats[key])return false;this.stats[key]+=by;return true}
 refund(){for(const k in this.stats)this.stats[k]=0}
 hone(){if(this.price===null||this.silver<this.price)return false;this.silver-=this.price;this.edge++;return true}
 /** gift: {silver, point, flask, arm}. @returns what was really got, in words */
 take(gift={}){
  const list=[];
  if(gift.arm&&!this.arms.includes(gift.arm)){const i=weapon(gift.arm,2,1,(ARMS.indexOf(gift.arm)+1)*7919);if(!this.stow(i))this.spare=i;list.push({axe:'戰斧（按 2）',mace:'鋼錘（按 3）',sword:'長劍'}[gift.arm])}
  if(gift.point&&this.earned<MOST){this.earned=Math.min(MOST,this.earned+gift.point);list.push('能力點 +'+gift.point)}
  if(gift.flask&&this.flasks<FLASK.most){this.flasks=Math.min(FLASK.most,this.flasks+gift.flask);list.push('藥水上限 +'+gift.flask)}
  if(gift.silver){this.silver=Math.min(9999,this.silver+gift.silver);list.push('銀幣 +'+gift.silver)}
  return list.join(' · ');
 }
 /** The same, once and never again. */
 once(id,gift){if(this.got.has(id))return '';this.got.add(id);return this.take(gift)}
}
/** What can be written into levels.js as contents of a chest or as spoils. */
export const giftFault=g=>!g||typeof g!=='object'||!Object.keys(g).length||Object.entries(g).some(([k,v])=>k==='arm'?!ARMS.includes(v):!['silver','point','flask'].includes(k)||!Number.isInteger(v)||v<1);
