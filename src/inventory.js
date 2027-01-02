import {SLOTS,GIFTS,BAG,read,total,turned} from './items.js';
import {attributes} from './attributes.js';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const signed=(n,unit='')=>(n>0?'＋':'−')+Math.abs(n)+unit,NAMES={...Object.fromEntries(attributes.map(([k,t])=>[k,t])),damage:'傷害',armour:'護甲',health:'生命',energy:'精力',limb:'部位傷勢',kick:'踢擊擊退',leech:'命中回復',mend:'處決回復',flask:'藥水效果',silver:'銀幣',luck:'尋寶'},SHARE=new Set(['damage','limb','kick','flask','silver','luck']);
/** The bag and what is worn. Things are dragged, or put on with the right button, a double click, or by picking them and pressing the button (touch).
 * At a fire a pedlar shows what he has.
 * api: {shop(): is he here, hero(), picture(item): url, figure(canvas, turn), release(), change(), close()} */
export function inventory(api){
 const panel=$('inventory'),sack=$('sack'),doll=$('doll'),tip=$('tip'),figure=$('figure');let chosen=null,drag=null,turn=.38,over=null;
 const hero=()=>api.hero(),say=s=>{$('packNote').textContent=s},where=i=>Object.keys(hero().gear).find(k=>hero().gear[k]===i)??null;
 const cell=()=>sack.clientWidth/BAG.w;
 sack.innerHTML='<div class="cells">'+'<i></i>'.repeat(BAG.w*BAG.h)+'</div><div class="mark" hidden></div><div class="things"></div>';
 for(const [k,name] of SLOTS)doll.insertAdjacentHTML('beforeend',`<div class="slot" data-slot="${k}" style="grid-area:${k}"><small>${name}</small></div>`);
 const mark=sack.querySelector('.mark'),things=sack.querySelector('.things');let shown=[];
 function thing(item,own){
  const it=read(item),b=document.createElement('button');b.className='item'+(item.fresh?' fresh':'')+(item===chosen?' chosen':'');b.type='button';b.style.setProperty('--rare',it.color);b.dataset.rare=item.r;b.dataset.base=item.b;b.setAttribute('aria-label',it.title.replace('　',' ')+' '+it.name);
  const [w,h]=it.size;b.style.width=`calc(var(--c)*${w})`;b.style.height=`calc(var(--c)*${h})`;if(!own){b.style.left=`calc(var(--c)*${item.x})`;b.style.top=`calc(var(--c)*${item.y})`}
  const src=api.picture(item);b.innerHTML=`<img alt="" draggable="false" src="${src}">`;shown.push([b,item]);return b;
 }
 const itemAt=e=>shown.find(([b])=>b===e.target.closest?.('.item'))?.[1]??null;
 const lines=(stats,cls)=>Object.entries(stats).map(([k,v])=>`<p class="${cls}">${GIFTS[k].text(v)}</p>`).join('');
 /** What would change if this were worn instead. */
 function change(item){
  const h=hero(),slot=h.slot(item),was=h.sum,now=total(Object.entries({...h.gear,[slot]:item}).map(([,i])=>i)),list=Object.keys(now).filter(k=>now[k]!==was[k]).map(k=>`<span class="${now[k]>was[k]?'up':'down'}">${NAMES[k]} ${signed(now[k]-was[k],SHARE.has(k)?'%':'')}</span>`);
  return `<div class="versus"><small>${h.gear[slot]?'和身上的「'+esc(read(h.gear[slot]).name)+'」比':'目前這裡空著'}</small>${list.join('')||'<span>沒有差別</span>'}</div>`;
 }
 function card(item,keys){
  const it=read(item),worn=where(item),his=hero().stock.includes(item),cost=hero().cost(item);return `<h3 style="color:${it.color}">${esc(it.name)}</h3><small>${esc(it.title)}</small>${lines(it.own,'own')}${lines(Object.fromEntries(it.gifts),'gift')}${it.base.lore?`<p class="lore">${esc(it.base.lore)}</p>`:''}${worn?'<small>穿戴中</small>':change(item)}<small class="price">${his?`要價 ${cost} 銀幣${hero().silver<cost?'（不夠）':''}`:`賣價 ${it.price} 銀幣`}</small>${keys?`<div class="buttons">${his?`<button type="button" data-do="buy" class="sel" ${hero().silver<cost?'disabled':''}>購買</button>`:worn?(worn==='weapon'?'':'<button type="button" data-do="doff">卸下</button>'):'<button type="button" data-do="wear" class="sel">裝備</button><button type="button" data-do="sell">賣掉</button>'}</div>`:''}`;
 }
 /** The card next to a thing, wherever there is room. */
 function point(item,keys){
  const b=shown.find(s=>s[1]===item)?.[0];if(!b){tip.hidden=true;return}
  tip.innerHTML=card(item,keys);tip.style.setProperty('--rare',read(item).color);tip.classList.toggle('held',keys);tip.hidden=false;const r=b.getBoundingClientRect(),t=tip.getBoundingClientRect(),gap=10;
  const left=r.left-t.width-gap>6?r.left-t.width-gap:r.right+gap+t.width<innerWidth-6?r.right+gap:Math.max(6,Math.min(innerWidth-t.width-6,r.left+r.width/2-t.width/2));
  const beside=left+t.width<=r.left||left>=r.right,top=beside?r.top+r.height/2-t.height/2:r.top-t.height-gap>6?r.top-t.height-gap:r.bottom+gap;
  tip.style.left=left+'px';tip.style.top=Math.max(6,Math.min(innerHeight-t.height-6,top))+'px';
 }
 function sheet(){
  const h=hero(),s=h.sum,m=h.might,row=(name,v,plus='')=>`<div><span>${name}</span><b>${v}${plus?` <em>${plus}</em>`:''}</b></div>`;
  $('sheet').innerHTML=row('傷害',Math.round(h.power*100)+'%')+row('護甲',s.armour,'減傷 '+Math.round(turned(s.armour)*100)+'%')+row('生命',100+8*m.vitality+s.health)+row('精力',100+10*m.endurance+s.energy)
   +attributes.map(([k,t])=>row(t,m[k],s[k]?'＋'+s[k]:'')).join('')+['limb','kick','leech','mend','flask','silver','luck'].filter(k=>s[k]).map(k=>row(NAMES[k],'＋'+s[k]+(SHARE.has(k)?'%':''))).join('');
 }
 function render(){
  const h=hero();shown=[];if(chosen&&!where(chosen)&&!h.bag.items.includes(chosen)&&!h.stock.includes(chosen))chosen=null;
  $('shop').hidden=!api.shop();$('wares').replaceChildren(...(api.shop()?h.stock:[]).map(i=>{const d=document.createElement('div'),c=document.createElement('small');c.textContent=h.cost(i);c.className=h.silver<h.cost(i)?'dear':'';d.append(thing(i,true),c);return d}));if(api.shop()&&!h.stock.length)$('wares').textContent='賣完了。打贏一場再回來，他會換一批貨。';
  things.replaceChildren(...h.bag.items.map(i=>thing(i,false)));
  for(const s of doll.querySelectorAll('.slot')){s.querySelector('.item')?.remove();const i=h.gear[s.dataset.slot];s.classList.toggle('full',!!i);if(i)s.append(thing(i,true))}
  $('packSilver').textContent=h.silver;$('packRoom').textContent=BAG.w*BAG.h-h.bag.items.reduce((n,i)=>n+read(i).size[0]*read(i).size[1],0);
  const back=h.sold;$('redeem').hidden=!back;if(back){$('redeem').textContent='買回 '+read(back).name+'（'+read(back).price+'）';$('redeem').disabled=h.silver<read(back).price}
  sheet();if(chosen)point(chosen,true);else tip.hidden=true;
 }
 const paint=()=>api.figure(figure,turn);
 /** Something on the body is different now. */
 function changed(words){say(words);api.change();render();paint()}
 const act={
  wear(item,slot){const h=hero();if(!h.wear(item,slot??h.slot(item))){say('換下來的放不進背包，先清出空位');render();return}item.fresh=false;chosen=null;changed('裝備 '+read(item).name)},
  doff(item,x,y){const k=where(item);if(k==='weapon'){say('手上總得有件兵器，把別的兵器拖過來換');render();return}if(!hero().doff(k,x,y)){say('背包沒有空位');render();return}chosen=null;changed('卸下 '+read(item).name)},
  sell(item){if(where(item)){say('先卸下才能賣');render();return}const got=hero().sell(item);chosen=null;say('賣掉 '+read(item).name+' · 銀幣 +'+got);api.change();render()}
 };
 act.buy=item=>{const h=hero();if(h.silver<h.cost(item)){say('銀幣不夠');render();return}const cost=h.cost(item);if(!h.buy(item)){say('背包沒有空位');render();return}chosen=null;say('買下 '+read(item).name+' · 銀幣 −'+cost);api.change(false);render()};
 const use=item=>hero().stock.includes(item)?act.buy(item):where(item)?act.doff(item):act.wear(item);
 // Dragging. A press that does not move only picks the thing.
 const reach=5;let last={};
 panel.addEventListener('pointerdown',e=>{
  if(e.button)return;const item=itemAt(e);if(!item){if(!e.target.closest('#tip')&&chosen){chosen=null;render()}return}
  const b=e.target.closest('.item'),r=b.getBoundingClientRect();e.preventDefault();b.focus({preventScroll:true});drag={item,id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,b,ghost:null};panel.setPointerCapture(e.pointerId);
 });
 const corner=e=>{const r=sack.getBoundingClientRect(),c=cell();return [Math.round((e.clientX-drag.dx-r.left)/c),Math.round((e.clientY-drag.dy-r.top)/c)]};
 const under=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t?.closest('#sellbox')?'sell':t?.closest('.slot')?.dataset.slot??(t?.closest('#sack')?'bag':null)};
 function hint(e){
  const to=under(e),h=hero(),{item}=drag,bag=h.bag,[w,d]=read(item).size;for(const s of doll.querySelectorAll('.slot')){const k=s.dataset.slot;s.classList.toggle('fits',h.suits(item,k));s.classList.toggle('here',to===k&&h.suits(item,k))}
  $('sellbox').classList.toggle('here',to==='sell');mark.hidden=to!=='bag';if(to!=='bag')return;const [x,y]=corner(e),ok=bag.inside(item,x,y)&&bag.over(item,x,y).length<=(where(item)?0:1);
  mark.classList.toggle('no',!ok);mark.style.cssText=`left:calc(var(--c)*${Math.max(0,Math.min(BAG.w-w,x))});top:calc(var(--c)*${Math.max(0,Math.min(BAG.h-d,y))});width:calc(var(--c)*${w});height:calc(var(--c)*${d})`;
 }
 panel.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId){
   if(!drag.ghost){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<reach)return;chosen=null;tip.hidden=true;const g=drag.ghost=drag.b.cloneNode(true);g.classList.add('ghost');g.style.width=drag.b.offsetWidth+'px';g.style.height=drag.b.offsetHeight+'px';drag.b.classList.add('lifted');panel.append(g);
    // Worn things are drawn in the middle of their place; held, they have their own size.
    drag.dx=Math.min(drag.dx,drag.b.offsetWidth);drag.dy=Math.min(drag.dy,drag.b.offsetHeight)}
   drag.ghost.style.left=e.clientX-drag.dx+'px';drag.ghost.style.top=e.clientY-drag.dy+'px';hint(e);return;
  }
  if(e.pointerType==='touch'||chosen)return;const item=itemAt(e);if(item===over)return;over=item;if(item?.fresh){item.fresh=false;shown.find(s=>s[1]===item)[0].classList.remove('fresh')}item?point(item,false):tip.hidden=true;
 });
 function drop(e,cancel){
  if(drag?.id!==e.pointerId)return;const d=drag,{item}=d;
  if(!d.ghost){drag=null;if(cancel)return;item.fresh=false;/* the press was captured, so the browser cannot tell a double click */const again=last.item===item&&e.timeStamp-last.time<380&&e.pointerType!=='touch';last={item,time:e.timeStamp};if(again){last={};use(item);return}chosen=chosen===item&&e.pointerType!=='touch'?null:item;over=null;render();shown.find(s=>s[1]===item)?.[0].focus({preventScroll:true});return}
  const to=cancel?null:under(e),spot=to==='bag'?corner(e):null,h=hero();d.ghost.remove();drag=null;mark.hidden=true;over=null;item.fresh=false;$('sellbox').classList.remove('here');for(const s of doll.querySelectorAll('.slot'))s.classList.remove('fits','here');
  const from=where(item);if(h.stock.includes(item)){if(to==='bag'||to&&to!=='sell')act.buy(item);else render();return}
  if(to==='sell')act.sell(item);
  else if(to==='bag'){if(from)act.doff(item,...spot);else{say(h.bag.move(item,...spot)?'':'這裡放不下');api.change(false);render()}}
  else if(to&&to!==from){if(!h.suits(item,to)){say('這件不是放在那裡的');render()}else if(from){[h.gear[from],h.gear[to]]=[h.gear[to],h.gear[from]];changed('')}else act.wear(item,to)}
  else render();
 }
 panel.addEventListener('pointerup',e=>drop(e,false));for(const t of ['pointercancel','lostpointercapture'])panel.addEventListener(t,e=>drop(e,true));
 panel.addEventListener('contextmenu',e=>{const item=itemAt(e);e.preventDefault();if(item&&!drag?.ghost){drag=null;use(item)}});
 panel.addEventListener('keydown',e=>{const item=itemAt(e);if(item&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();chosen=item;item.fresh=false;render();tip.querySelector('button')?.focus()}});
 tip.onclick=e=>{const k=e.target.dataset.do;if(k&&chosen)act[k](chosen)};
 $('tidy').onclick=()=>{chosen=null;say(hero().bag.tidy()?'整理好了':'排不下，維持原樣');api.change(false);render()};
 $('sellPlain').onclick=()=>{const [n,got]=hero().sellPlain();chosen=null;say(n?'賣掉 '+n+' 件普通品 · 銀幣 +'+got:'沒有多餘的普通品');api.change();render()};
 $('redeem').onclick=()=>{const i=hero().sold;say(hero().redeem()?'買回 '+read(i).name:'背包沒有空位');api.change();render()};
 {let from=null;figure.onpointerdown=e=>{from=e.clientX;figure.setPointerCapture(e.pointerId)};figure.onpointermove=e=>{if(from===null)return;turn+=(e.clientX-from)*.013;from=e.clientX;paint()};figure.onlostpointercapture=()=>{from=null}}
 $('packDone').onclick=()=>panel.close();panel.onclose=()=>{drag?.ghost?.remove();drag=null;tip.hidden=true;for(const i of hero().bag.items)i.fresh=false;api.close()};addEventListener('resize',()=>{if(panel.open&&chosen)point(chosen,true)});
 return {panel,open(){api.release();chosen=over=null;say('');panel.showModal();render();paint();$('packDone').focus({preventScroll:true})}};
}
