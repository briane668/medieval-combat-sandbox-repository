// The dungeon in a real browser: texts stop time, a fight is won with the mouse, the fallen stay, the exit ends it, and one gets back to the duel.
import {chromium} from 'playwright-core';
import serverChromium from '@sparticuz/chromium';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const timeout=Number(process.env.IRON_ACTION_TIMEOUT_MS??40000),url='http://127.0.0.1:4177',shots=process.env.IRON_SHOTS;
const server=spawn('node',['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4177','--strictPort'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({executablePath:await serverChromium.executablePath(),args:serverChromium.args,headless:true});
 // A small picture: what is drawn here is drawn without a graphics card.
 const page=await browser.newPage({viewport:{width:900,height:600}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>{if(!localStorage.getItem('place'))localStorage.setItem('place','yard')});await page.goto(url);await page.waitForFunction(()=>window.__iron,{timeout:30000});
 const state=()=>page.evaluate(()=>window.__iron.state()),wait=(f,arg)=>page.waitForFunction(f,arg,{timeout}),shot=async n=>{if(shots)await page.screenshot({path:shots+n+'.png'})},jump=(x,z)=>page.evaluate(([x,z])=>window.__iron.jump(x,z),[x,z]);
 const quiet=async()=>{while((await state()).quest?.talk){await page.keyboard.press('Space');await page.waitForTimeout(60)}};
 let s=await state();assert(s.quest?.talk&&await page.locator('#tale').isVisible());const [x0,z0]=s.quest.at;
 await page.keyboard.down('KeyW');await page.waitForTimeout(500);await page.keyboard.up('KeyW');assert.deepEqual((await state()).quest.at,[x0,z0],'time stands still while somebody speaks');
 for(let i=0;i<4&&await page.locator('#tale').isVisible();i++)await page.locator('#tale').click();assert(await page.locator('#tale').isHidden());
 await page.keyboard.down('KeyW');await wait(z=>window.__iron.state().quest.at[1]<z-.6,z0);await page.keyboard.up('KeyW');
 for(const k of ['KeyN','KeyT'])await page.keyboard.press(k);s=await state();assert.equal(s.spar,true);assert.equal(s.place,'dungeon');
 await page.keyboard.press('Tab');assert(await page.locator('#atlas').isVisible());await page.waitForTimeout(300);assert(await page.evaluate(()=>document.querySelector('#atlas').getContext('2d').getImageData(0,0,900,900).data.some(Boolean)),'something is drawn');await page.keyboard.press('Tab');assert(await page.locator('#atlas').isHidden());
 console.log('PASS way in, text, walking');
 const hero=async()=>(await state()).hero;{const h=await hero();assert.deepEqual([h.earned,h.silver,h.arms.join(),h.run.level],[0,0,'sword','cellar'])}
 await page.keyboard.press('Digit2');assert.equal((await state()).kind,'sword','the axe has to be found first');await page.keyboard.press('KeyP');assert(await page.locator('#camp').isHidden()&&await page.locator('#training').isHidden());
 const plan=await page.evaluate(async()=>{const {parse}=await import('./src/maze.js'),{LEVELS}=await import('./src/levels.js'),m=parse(LEVELS[0]),f=m.foes.find(f=>f.key==='1').home;const camp=m.things.find(t=>t.k==='R'),box=m.things.filter(t=>t.k==='C').at(-1);return {camp:[camp.x,camp.z+1.3],box:[box.x,box.z+.9],foe:[f.x,f.z],exit:[m.exit.x+m.exit.way[0]*1.1,m.exit.z+m.exit.way[1]*1.1]}});
 await jump(plan.foe[0],plan.foe[1]+1.1);await wait(()=>window.__iron.state().quest.state==='fight');await quiet();await shot('fight');
 // R leads back to the way in, and the enemy still has to be beaten.
 await page.keyboard.press('KeyR');s=await state();assert.equal(s.quest.state,'walk');assert(Math.abs(s.quest.at[1]-z0)<.1);
 await jump(plan.foe[0],plan.foe[1]+1.1);await wait(()=>window.__iron.state().quest.state==='fight');await page.evaluate(()=>window.__iron.weaken(12));
 for(let n=0;n<14&&!(await state()).down;n++){if((await state()).myHp<=0){await page.keyboard.press('KeyR');await jump(plan.foe[0],plan.foe[1]+1.1);await wait(()=>window.__iron.state().quest.state==='fight');await page.evaluate(()=>window.__iron.weaken(12))}
  await page.mouse.move(450,400);await page.mouse.down();await page.mouse.move(510,400,{steps:3});await page.waitForTimeout(900);await page.mouse.up();await page.waitForTimeout(700)}
 assert((await state()).down,'the first enemy falls');await wait(()=>window.__iron.state().quest.state==='walk');await quiet();s=await state();assert.equal(s.quest.fallen,1);assert(s.quest.host!=='1');await page.waitForTimeout(700);await shot('won');console.log('PASS a fight won, the fallen stays');

 // What was won is kept; the fire is where it is spent, and a closed page loses nothing.
 {const h=await hero();assert.equal(h.earned,1);assert(h.silver>0);assert.deepEqual(h.run.done,['1']);}
 {const had=(await hero()).bag.length;assert((await hero()).run.ground.length+had>0,'something fell');}
 await jump(...plan.box);await wait(()=>window.__iron.state().hero.silver>=50);await shot('chest');
 await jump(...plan.camp);await wait(()=>window.__iron.state().quest.talk);await quiet();await wait(()=>document.querySelector('#camp').open);await shot('camp');
 await page.locator('#camp [aria-label="增加體質"]').click();assert.equal(await page.locator('#campPoints').textContent(),'0');assert(await page.locator('#camp [aria-label="增加力量"]').isDisabled());
 // The pedlar has something for everybody, and the map what has been walked through.
 await page.locator('#campPack').click();await wait(()=>document.querySelectorAll('#wares .item').length===5);{const plain=page.locator('#wares>div:last-child .item'),n=(await hero()).bag.length,s=(await hero()).silver;await page.evaluate(()=>window.__iron.purse(900));await plain.click({button:'right'});const h=await hero();assert(h.bag.length===n+1&&h.stock.length===4&&h.silver<s+900);await page.evaluate(v=>window.__iron.purse(v),s-h.silver)}await shot('shop');await page.keyboard.press('KeyI');await page.locator('#rest').click();
 await page.locator('#campAgain').click();assert((await page.locator('#campAgain').textContent()).includes('再按一次'));await page.locator('#campDone').click();
 await wait(()=>window.__iron.state().myHp===108);assert(await page.locator('#rest').isVisible());await page.waitForTimeout(500);await shot('fire');await page.locator('#rest').click();assert(await page.locator('#camp').isVisible());await page.keyboard.press('KeyP');
 await wait(()=>!document.querySelector('#camp').open&&window.__iron.state().myHp===108);const told=await hero(),rest=(await state()).quest.at;
 await page.reload();await page.waitForFunction(()=>window.__iron,{timeout:30000}); s=await state();assert(!s.quest.talk);assert.deepEqual(s.quest.done,['1']);assert.equal(s.maxHealth,108);assert.equal(s.hero.silver,told.silver);assert(Math.hypot(s.quest.at[0]-rest[0],s.quest.at[1]-rest[1])<2.5,'back at the fire');console.log('PASS chest, camp, growth, a closed page');
 // The bag: dragged into another place, put on with the right button, and there again after a closed page.
 {const item=await page.evaluate(()=>window.__iron.give({b:'armet',r:2,l:3,s:42}));assert(item);await page.keyboard.press('KeyI');const box=page.locator('#inventory');assert(await box.isVisible());const helm=page.locator('#sack .item[data-base=armet]');await helm.hover();assert((await page.locator('#tip').textContent()).includes('護甲'));await shot('bag');
  const r=await helm.boundingBox(),g=await page.locator('#sack').boundingBox(),c=g.width/10;await page.mouse.move(r.x+c,r.y+c);await page.mouse.down();await page.mouse.move(g.x+c*9,g.y+c*3,{steps:4});await page.mouse.up();let at=(await hero()).bag.find(i=>i.b==='armet');assert.deepEqual([at.x,at.y],[8,2],'dragged');
  const hide=await page.evaluate(()=>window.__iron.duel.me.hide);await helm.click({button:'right'});assert.equal((await hero()).gear.head.b,'armet');assert(await page.evaluate(()=>window.__iron.duel.me.hide)<hide);assert.equal(await page.locator('.slot[data-slot=head] .item').count(),1);
  // Down into the grid again by hand, and up by a double click.
  const s=await page.locator('.slot[data-slot=head] .item').boundingBox();await page.mouse.move(s.x+9,s.y+9);await page.mouse.down();await page.mouse.move(g.x+c*8+9,g.y+c*2+9,{steps:4});await page.mouse.up();assert.equal((await hero()).gear.head,null);await helm.dblclick();assert.equal((await hero()).gear.head.b,'armet');
  await page.keyboard.press('KeyI');assert(await box.isHidden());const look=(await state()).hero.gear;await page.reload();await page.waitForFunction(()=>window.__iron,{timeout:30000});assert.deepEqual((await hero()).gear,look);console.log('PASS bag and gear')}
 await jump(...plan.exit);await wait(()=>window.__iron.state().quest.talk);await quiet();await wait(()=>document.querySelector('#done').open);await shot('done');
 await page.locator('#doneAgain').click();s=await state();assert.equal(s.quest.fallen,0);assert(s.quest.talk);await quiet();
 await page.keyboard.press('KeyH');s=await state();assert.equal(s.quest,null);assert.equal(s.place,'yard');assert.equal(s.opponent,'orc');assert.equal(s.hp,100);assert.equal(s.maxHealth,100);await page.waitForTimeout(500);await shot('back');
 // A barrel in the yard: up with F, and away with F.
 await page.evaluate(()=>{const d=window.__iron.duel,p=d.arena.props[0];d.spar=false;d.me.actor.a.yaw=Math.PI;p.body.setTranslation({x:d.me.actor.a.x+Math.sin(d.me.actor.a.yaw)*.6,y:.322,z:d.me.actor.a.z+Math.cos(d.me.actor.a.yaw)*.6},true);d.foe.actor.a.x=d.me.actor.a.x;d.foe.actor.a.z=d.me.actor.a.z-2.4});
 await wait(()=>document.querySelector('#opening').textContent.includes('舉起')&&!document.querySelector('#opening').hidden);await page.keyboard.press('KeyF');await wait(()=>window.__iron.duel.me.hold&&document.querySelector('#opening').textContent.includes('丟出'));await shot('lift');
 await page.keyboard.press('KeyF');await wait(()=>!window.__iron.duel.me.hold&&window.__iron.duel.arena.props[0].gone);assert((await state()).hp<100,'and it lands on somebody');
 assert.deepEqual(errors,[]);console.log('PASS way out, once more, back to the duel');
}finally{if(browser)await browser.close();server.kill()}
