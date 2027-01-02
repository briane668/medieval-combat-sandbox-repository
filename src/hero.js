import {attributes} from './techniques.js';
// Who walks through the dungeons: what has been earned, found and bought. Rules only. It is separate from the training ground,
// starts with nothing but a sword, and is kept between visits (see `data`, which goes into localStorage as it is).
export const ARMS=['sword','axe','mace'];
/** most: how often a weapon can be honed, at the price of each time. gain: share of force that each time adds. */
export const EDGE={most:3,gain:.06,price:[60,110,170]};
/** Draughts: how many one starts with, how many fit on the belt, and the share of full health that one gives back. */
export const FLASK={start:2,most:5,heal:.45};
export const MOST=25,RANK=5;
const whole=(v,most)=>Number.isInteger(v)?Math.max(0,Math.min(most,v)):0,texts=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'))].slice(0,400):[];
export class Hero{
 /** Whatever comes out of the store is bounded before it is believed. */
 constructor(data){
  const d=data&&typeof data==='object'?data:{};this.earned=whole(d.earned,MOST);this.stats={};let left=this.earned;
  for(const [key] of attributes){this.stats[key]=whole(d.stats?.[key],Math.min(RANK,left));left-=this.stats[key]}
  this.silver=whole(d.silver,9999);this.edge=whole(d.edge,EDGE.most);this.flasks=Math.max(FLASK.start,whole(d.flasks,FLASK.most));
  this.arms=ARMS.filter(k=>k==='sword'||texts(d.arms).includes(k));this.kind=this.arms.includes(d.kind)?d.kind:'sword';
  /* got: rewards that come only once. cleared: levels that were left by the way out. */
  this.got=new Set(texts(d.got));this.cleared=new Set(texts(d.cleared));this.at=typeof d.at==='string'?d.at:null;this.run=d.run&&typeof d.run==='object'?d.run:null;
 }
 get data(){const {earned,stats,silver,edge,flasks,arms,kind,at,run}=this;return {earned,stats,silver,edge,flasks,arms,kind,at,run,got:[...this.got],cleared:[...this.cleared]}}
 get points(){return this.earned-Object.values(this.stats).reduce((a,b)=>a+b,0)}
 get power(){return 1+EDGE.gain*this.edge}
 get price(){return EDGE.price[this.edge]??null}
 /** Something to do at a fire. */
 get due(){return this.points>0&&Object.values(this.stats).some(v=>v<RANK)||this.price!==null&&this.silver>=this.price}
 raise(key,by=1){if(!(key in this.stats)||by>0&&(!this.points||this.stats[key]>=RANK)||by<0&&!this.stats[key])return false;this.stats[key]+=by;return true}
 refund(){for(const k in this.stats)this.stats[k]=0}
 hone(){if(this.price===null||this.silver<this.price)return false;this.silver-=this.price;this.edge++;return true}
 /** gift: {silver, point, flask, arm}. @returns what was really got, in words */
 take(gift={}){
  const list=[];
  if(gift.arm&&!this.arms.includes(gift.arm)){this.arms=ARMS.filter(k=>k===gift.arm||this.arms.includes(k));list.push({axe:'戰斧（按 2）',mace:'鋼錘（按 3）',sword:'長劍'}[gift.arm])}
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
