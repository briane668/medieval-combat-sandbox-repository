import {attributes} from './attributes.js';
import {profile} from './techniques.js';

const $=id=>document.getElementById(id),storageKey='iron-trial.training.v1';
export function training(duel,reset,release){
 const {me,foe}=duel,kit=me.tech,panel=$('training');
 let saved,draft,eligible=false;
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 let current=profile(saved);
 function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(current))}
  catch{$('storage').textContent='無法儲存至瀏覽器，本次分配僅在本頁有效。'}
 }
 function render(){
  $('points').textContent=draft.left;
  $('wins').textContent=current.wins;
  $('ranks').innerHTML=attributes.map(([key,title,info])=>{
   const value=draft.stats[key];
   return `<div class="rank"><div><strong>${title}</strong><small>${info}</small></div>
    <button data-stat="${key}" data-delta="-1" aria-label="減少${title}" ${!value?'disabled':''}>−</button>
    <b>${value}</b>
    <button data-stat="${key}" data-delta="1" aria-label="增加${title}" ${value>=5||!draft.left?'disabled':''}>＋</button></div>`;
  }).join('');
 }
 function open(){
  release();draft=profile(current);render();panel.showModal();
 }
 $('train').onclick=open;
 $('ranks').onclick=e=>{
  const {stat,delta}=e.target.dataset;
  if(!stat)return;
  draft.stats[stat]+=Number(delta);draft=profile(draft);render();
  $('ranks').querySelector(`[data-stat="${stat}"][data-delta="${delta}"]`).focus();
 };
 $('refund').onclick=()=>{draft=profile({wins:current.wins});render()};
 $('resume').onclick=()=>panel.close();
 $('apply').onclick=()=>{current=draft;save();panel.close();reset()};
 return {
  open,panel,
  reset(){
   eligible=duel.spar;kit.stats=current.stats;kit.reset();foe.lab.hp=kit.health;
  },
  /** One more enemy in the same run. */
  ready(){eligible=duel.spar},
  practice(){eligible=false},
  victory(){
   if(!eligible||me.down||current.wins>=20)return '';
   eligible=false;current=profile({...current,wins:current.wins+1});save();
   return ' · 獲得 1 點屬性';
  },
  draw(){
   $('energy').textContent=Math.ceil(kit.energy)+' / '+kit.max;
   $('energybar').style.width=100*kit.energy/kit.max+'%';
   $('energybar').classList.toggle('tired',kit.energy<24);
   $('stance').textContent='Z '+kit.stance.name;
   $('train').textContent='P 配點 · '+current.left;
   $('opening').hidden=!kit.canFinish(me,foe)||kit.busy||me.strike.phase!=='ready';
   $('action').textContent=kit.automatic==='finish'?'處決':kit.queued?'已接招':kit.combo?kit.combo+1+' 連斬':kit.action?.name==='kick'?'踢擊':kit.action?'墊步':kit.energy<24?'精力不足':'精力';
  }
 };
}
