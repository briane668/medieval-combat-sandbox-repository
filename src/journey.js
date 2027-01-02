import {Campaign,gear,saveKey,stages} from './campaign.js';
import {attributes} from './techniques.js';

const $=id=>document.getElementById(id);
const effects=['蓄力速度 +6%','收刀速度 +6%','生命 +8','精力 +10','完美格擋 +16 ms'];
const button=(id,text,style='')=>`<button id="${id}" class="${style}">${text}</button>`;

export function journey({fight,leave,release}){
 const panel=$('journey'),trigger=$('journeyButton');
 let saved,offline=false;
 try{saved=JSON.parse(localStorage.getItem(saveKey))}catch{offline=true}
 let run=new Campaign(saved),round=null,screen='home',delay=0,expanded=false;
 const save=()=>{try{localStorage.setItem(saveKey,JSON.stringify(run));offline=false}catch{offline=true}};
 function fightNext(){
  if(run.pending||run.complete)return render('reward');
  panel.close();round=run.wins;delay=0;
  const stage=run.next;
  document.body.classList.add('march');
  trigger.textContent=(stage.boss?'首領 ':'')+(round+1)+' / 10 · 行囊';
  fight(run);
 }
 function exit(mode){
  panel.close();round=null;delay=0;
  document.body.classList.remove('march');
  trigger.textContent='冒險';
  leave(mode);
 }
 function bag(){
  const items=run.items.map(id=>{
   const equipped=id===run.weapon||id===run.suit;
   return `<button data-item="${id}" aria-pressed="${equipped}">${equipped?'✓ ':''}${gear[id][0]}<small>${gear[id][1]}</small></button>`;
  }).join('');
  return `<div class="loot">${items}</div>
   <p>${attributes.map(([k,name])=>name+' '+run.stats[k]).join('　')}</p>
   <button id="forgeGear" ${run.silver<75||run.forge===3?'disabled':''}>鍛造 +${run.forge} · ${run.forge===3?'已滿級':'75 銀幣提高所有武器威力 6%'}</button>`;
 }
 function render(view){
  screen=view;release();
  const prev=stages[run.wins-1],next=run.next;
  const progress=stages.map((s,i)=>`<i class="${i<run.wins?'won':i===run.wins?'here':''} ${s.boss?'boss':''}"></i>`).join('');
  let title,body;
  const training=button('toYard','訓練場'),dungeon=button('toDungeon','探索地城');
  const status=`<p class="route">${next?('第 '+(run.wins+1)+' 關　'+(next.boss?'首領 · ':'')+next.foe.name):'十戰全勝'}　 · 　${run.silver} 銀幣</p>`;
  if(view==='home'){
   title='淪陷的邊境';
   body=status+button('marchOn',run.complete?'查看戰果':run.pending?'領取強化':run.wins?'繼續冒險':'開始冒險','primary')+
    `<div class="paths">${training}${dungeon}</div>`;
  }else if(view==='reward'&&run.complete){
   title='北門已奪回';
   body='<p>黑騎士倒下了。城門升起，倖存的守軍終於能回家了。</p>'+status+
    button('toDungeon','前往地城','primary')+'<div class="paths">'+button('again','再走一趟')+training+'</div>';
  }else if(view==='confirm'){
   title='重新出發？';
   body='<p>會重置本章的關卡、裝備與強化。訓練場的配點會保留。</p>'+button('restartChapter','從第一關開始')+button('cancelChapter','返回','primary');
  }else if(view==='reward'){
   title='擊敗'+prev.foe.name;
   const choices=run.choices.slice(0,expanded?5:3).map(k=>{
    const i=attributes.findIndex(([key])=>key===k);
    return `<button data-rank="${k}">${attributes[i][1]} +1<small>${effects[i]}</small></button>`;
   }).join('');
   const loot=prev.loot;
   const drop=loot?button('quickWear',gear[loot][0]+' · '+([run.weapon,run.suit].includes(loot)?'已裝備':gear[loot][1]+' · 點擊換上')):'';
   body=`<p>獲得 ${prev.silver} 銀幣${loot?' · 戰利品已收入行囊':''}</p>${drop}
    ${status}<strong>選一項強化，直接進入下一戰</strong><div class="perks">${choices}</div>
    <div class="paths">${button('moreRanks',expanded?'快速配點':'全部屬性')}${button('pack','整理行囊')}</div>`;
  }else{
   const lost=view==='lost';
   title=lost?'你倒下了':'行囊與鍛造';
   body=status+(lost?'<p>'+next.hint+'</p>':bag())+
    button('marchOn',run.pending?'回到強化':lost?'重試本關':'整裝重打本關','primary')+
    (lost?button('pack','調整裝備'):'')+
    '<div class="paths">'+training+dungeon+'</div>';
   if(view==='pause')body=button('carryOn','繼續目前戰鬥','primary')+'<p>更換裝備或鍛造後需重打本關。</p>'+body;
  }
  panel.innerHTML=`<div class="chapter">IRON TRIAL　 /　第一章</div><h1>${title}</h1>
   <div class="trail">${progress}</div>${body}
   <small class="saved">${offline?'無法儲存，進度僅在本頁有效':run.wins?'冒險進度已保存在此瀏覽器':'十場決鬥　·　兩名首領'}</small>`;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
 }
 const actions={
  marchOn:fightNext,toYard:()=>exit('yard'),toDungeon:()=>exit('dungeon'),
  carryOn:()=>panel.close(),pack:()=>render('bag'),
  moreRanks(){expanded=!expanded;render('reward')},
  quickWear(){run.equip(stages[run.wins-1].loot);save();render('reward')},
  forgeGear(){if(run.upgrade()){save();render('bag')}},
  again:()=>render('confirm'),cancelChapter:()=>render('reward'),
  restartChapter(){run=new Campaign();save();fightNext()}
 };
 panel.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.item&&screen==='pause'&&[run.weapon,run.suit].includes(b.dataset.item))return;
  if(b.dataset.rank&&run.pick(b.dataset.rank)){save();fightNext()}
  else if(b.dataset.item&&run.equip(b.dataset.item)){save();render('bag')}
  else actions[b.id]?.();
 };
 panel.oncancel=e=>{if(screen!=='pause')e.preventDefault()};
 trigger.onclick=()=>{if(!delay)render(round===null?'home':'pause')};
 return {
  panel,home:()=>render('home'),
  get active(){return round!==null},
  get state(){return {round,wins:run.wins,pending:run.pending,silver:run.silver,screen:panel.open?screen:null}},
  down(won){
   if(round===null||delay)return;
   if(won){run.win(round);save()}
   expanded=false;delay=.78;screen=won?'reward':'lost';
  },
  tick(dt){
   if(!delay)return;
   delay=Math.max(0,delay-dt);
   if(!delay)render(screen);
  },
  get settling(){return delay>0}
 };
}
