import {monsters} from './monsters.js';
import {attributes} from './techniques.js';

// Encounter overrides are local to the chapter. The dungeon and bestiary
// still use their original opponents and attack patterns.
export const stages=[
 ['field','orc',42,.39,'受傷的獸人','拉向一側蓄力，放開揮砍。'],
 ['field','orc',76,.58,null,'等牠擋完反砍，換邊出手。','axe'],
 ['field','goblin',78,.63,null,'留力接第二刀，趁牠收劍反擊。','brigandine'],
 ['abbey','outlaw',95,.73,null,'第一斧會換邊，等牠出手再擋。'],
 ['abbey','ogre',144,.93,'採石場的食人魔','避開重錘，趁收錘時掃腿。','mace'],
 ['crypt','revenant',115,.84,null,'左右格擋能撥開直刺。','gothic'],
 ['crypt','warorc',138,.9,null,'頭胸有甲，試著掃腿或換鋼錘。'],
 ['field','goblin',110,.82,'哥布林刺客','接下三連斬，抓住停頓。','plate'],
 ['abbey','knight',148,.91,'墮落騎士','用踢擊破防，或攻擊手臂。'],
 ['abbey','knight',190,1.04,null,'半血後進入死戰，留精力連擋兩劍。']
].map(([scene,id,health,force,name,hint,loot],i)=>{
 const base=monsters.find(m=>m.id===id);
 const foe={...base,health,force,name:name??base.name};
 if(i===0)Object.assign(foe,{moves:[2,1],guard:.08,hold:1,rest:2,range:1.3,circle:.12,tempo:1.4});
 if(i===7)Object.assign(foe,{moves:[0,4,3,7,1,5],chain:3,rest:1.32});
 if(i===8)Object.assign(foe,{rage:null,guard:.55});
 if([6,8,9].includes(i))foe.armor=i===9?'plate':'brigandine';
 const boss=i===4||i===9;
 return {scene,foe,hint,loot,boss,silver:boss?90:35};
});
export const gear={
 sword:['長劍','劍尖可直刺'],axe:['戰斧','擅長劈砍'],mace:['鋼錘','重擊穿甲'],
 norman:['諾曼鎖子甲','頭胸防斬 15%'],brigandine:['鉚釘布面甲','頭胸減傷 24%'],
 gothic:['哥德板甲','頭胸減傷 32%'],plate:['全身板甲','頭胸減傷 38%']
};
export function protection(armor,part,weapon,thrust){
 if(part!=='head'&&part!=='torso')return 0;
 const rate={norman:.15,brigandine:.24,gothic:.32,plate:.38}[armor]??0;
 return weapon==='mace'?0:thrust?rate/2:rate;
}
export const saveKey='iron-trial.border.v1';
const initial=['sword','norman'];
const ranks=attributes.map(([key])=>key);
export class Campaign{
 constructor(data){
  const bounded=(n,max)=>Number.isInteger(n)?Math.max(0,Math.min(n,max)):0;
  this.wins=bounded(data?.wins,stages.length);
  this.stats={};let available=Math.min(this.wins,stages.length-1);
  for(const key of ranks){
   const n=bounded(data?.stats?.[key],Math.min(5,available));
   this.stats[key]=n;available-=n;
  }
  this.weapon='sword';this.suit='norman';
  this.equip(data?.weapon);this.equip(data?.suit);
  this.forge=0;
  for(let n=bounded(data?.forge,3);n>0;n--)this.upgrade();
 }
 get items(){return initial.concat(stages.slice(0,this.wins).map(s=>s.loot).filter(Boolean))}
 get silver(){return stages.slice(0,this.wins).reduce((n,s)=>n+s.silver,0)-this.forge*75}
 get complete(){return this.wins===stages.length}
 get pending(){return !this.complete&&this.wins>Object.values(this.stats).reduce((a,b)=>a+b,0)}
 get next(){return stages[this.wins]}
 get choices(){return ranks.filter(k=>this.stats[k]<5)}
 win(index){
  if(this.complete||this.pending||index!==this.wins)return false;
  this.wins++;return true;
 }
 pick(key){
  if(!this.pending||!this.choices.includes(key))return false;
  this.stats[key]++;return true;
 }
 equip(item){
  if(!this.items.includes(item))return false;
  if(['axe','sword','mace'].includes(item))this.weapon=item;
  else this.suit=item;
  return true;
 }
 upgrade(){
  if(this.silver<75||this.forge>=3)return false;
  this.forge++;return true;
 }
}
