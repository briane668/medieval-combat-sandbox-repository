import {attributes} from './techniques.js';
import {EDGE,FLASK,RANK,MOST} from './hero.js';
import {weaponNames} from './monsters.js';
const $=id=>document.getElementById(id);
/** The pause at a fire: points, whetstone, weapons. Everything counts at once; nothing needs confirming because points can be taken back here.
 * api: {hero(), kind(), release(), take(kind), close(), again()} */
export function camp(api){
 const panel=$('camp');let sure=false;
 const row=(title,info,tail)=>`<div class="rank"><div><strong>${title}</strong><small>${info}</small></div>${tail}</div>`;
 function render(){
  const h=api.hero();$('campPoints').textContent=h.points;$('campSilver').textContent=h.silver;
  $('campRanks').innerHTML=attributes.map(([key,title,info])=>row(title,info,`<button data-stat="${key}" data-by="-1" aria-label="減少${title}" ${h.stats[key]?'':'disabled'}>−</button><b>${h.stats[key]}</b><button data-stat="${key}" data-by="1" aria-label="增加${title}" ${h.points&&h.stats[key]<RANK?'':'disabled'}>＋</button>`)).join('');
  $('campEdge').innerHTML=row('磨利兵器　'+h.edge+' / '+EDGE.most,'所有兵器的威力每次增加 '+Math.round(EDGE.gain*100)+'%',`<button id="hone" ${h.price!==null&&h.silver>=h.price?'':'disabled'}>${h.price===null?'已磨到最利':h.price+' 銀幣'}</button>`);
  $('campArms').innerHTML=h.arms.map(k=>`<button data-arm="${k}" class="${api.kind()===k?'sel':''}" aria-pressed="${api.kind()===k}">${weaponNames[k]}</button>`).join('');
  $('campNote').textContent=(h.arms.length<3?'其他兵器要在地城裡找。':'')+'藥水每次休息補滿到 '+h.flasks+' 瓶'+(h.flasks<FLASK.most?'，找到寶箱可以增加':'')+'。已獲得能力點 '+h.earned+' / '+MOST+'。';
  $('campAgain').textContent=sure?'再按一次：清除冒險進度':'重新開始冒險';$('campAgain').classList.toggle('danger',sure);
 }
 const refocus=q=>{const b=panel.querySelector(q);(b&&!b.disabled?b:$('campDone')).focus()};
 $('campRanks').onclick=e=>{const {stat,by}=e.target.dataset;if(!stat)return;api.hero().raise(stat,+by);sure=false;render();refocus(`[data-stat="${stat}"][data-by="${by}"]`)};
 $('campEdge').onclick=e=>{if(e.target.id==='hone'&&api.hero().hone()){sure=false;render();refocus('#hone')}};
 $('campArms').onclick=e=>{const k=e.target.dataset.arm;if(k){api.take(k);sure=false;render();refocus(`[data-arm="${k}"]`)}};
 $('campRefund').onclick=()=>{api.hero().refund();sure=false;render()};
 $('campAgain').onclick=()=>{if(!sure){sure=true;render();return}panel.close();api.again()};
 $('campDone').onclick=()=>panel.close();panel.onclose=()=>api.close();
 return {panel,open(){api.release();sure=false;render();panel.showModal();$('campDone').focus({preventScroll:true});panel.scrollTop=0}};
}
