// The dungeon in a real browser: texts stop time, a room is won with the mouse, the fallen stay, the exit ends it, and one gets back to the duel.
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
 const page=await browser.newPage({viewport:{width:900,height:600},deviceScaleFactor:.5}),errors=[];page.on('pageerror',e=>{console.error(e);errors.push(e.message)});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.setDefaultTimeout(timeout);
 await page.addInitScript(()=>{if(!localStorage.getItem('place'))localStorage.setItem('place','yard')});await page.goto(url);await page.waitForFunction(()=>window.__iron,null,{timeout});
 const state=()=>page.evaluate(()=>window.__iron.state()),wait=(f,arg)=>page.waitForFunction(f,arg,{timeout}),shot=async n=>{if(shots)await page.screenshot({path:shots+n+'.png'})},jump=(x,z)=>page.evaluate(([x,z])=>window.__iron.jump(x,z),[x,z]);
 const quiet=async()=>{while((await state()).quest?.talk){await page.keyboard.press('Space');await page.waitForTimeout(60)}};
 await page.locator('#toYard').click();
 await page.keyboard.press('KeyH');let s=await state();assert(s.quest?.talk&&await page.locator('#tale').isVisible());const [x0,z0]=s.quest.at;
 await page.keyboard.down('KeyW');await page.waitForTimeout(500);await page.keyboard.up('KeyW');assert.deepEqual((await state()).quest.at,[x0,z0],'time stands still while somebody speaks');
 await page.locator('#tale').click();assert(await page.locator('#tale').isHidden());
 await page.keyboard.down('KeyW');await wait(z=>window.__iron.state().quest.at[1]<z-.6,z0);await page.keyboard.up('KeyW');
 for(const k of ['KeyN','KeyT'])await page.keyboard.press(k);s=await state();assert.equal(s.spar,true);assert.equal(s.place,'dungeon');
 console.log('PASS way in, text, walking');
 const plan=await page.evaluate(async()=>{const {parse}=await import('./src/maze.js'),{LEVELS}=await import('./src/levels.js'),m=parse(LEVELS[0]),f=m.rooms.find(r=>r.foe?.key==='1').foe;return {foe:[f.x,f.z],exit:[m.exit.x+m.exit.way[0]*1.1,m.exit.z+m.exit.way[1]*1.1]}});
 await jump(plan.foe[0],plan.foe[1]+1.1);await wait(()=>window.__iron.state().quest.state==='fight');await quiet();await shot('fight');
 // R leads back to the way in, and the room still has to be won.
 await page.keyboard.press('KeyR');s=await state();assert.equal(s.quest.state,'walk');assert(Math.abs(s.quest.at[1]-z0)<.1);
 await jump(plan.foe[0],plan.foe[1]+1.1);await wait(()=>window.__iron.state().quest.state==='fight');await page.evaluate(()=>window.__iron.weaken(12));
 for(let n=0;n<14&&!(await state()).down;n++){if((await state()).myHp<=0){await page.keyboard.press('KeyR');await jump(plan.foe[0],plan.foe[1]+1.1);await wait(()=>window.__iron.state().quest.state==='fight');await page.evaluate(()=>window.__iron.weaken(12))}
  await page.mouse.move(450,400);await page.mouse.down();await page.mouse.move(510,400,{steps:3});await page.waitForTimeout(900);await page.mouse.up();await page.waitForTimeout(700)}
 assert.equal((await state()).down,'foe','the first enemy falls');await wait(()=>window.__iron.state().quest.state==='walk');await quiet();s=await state();assert.equal(s.quest.fallen,1);assert(s.quest.host!=='1');await page.waitForTimeout(700);await shot('won');console.log('PASS a room won, the fallen stays');
 await jump(...plan.exit);await wait(()=>window.__iron.state().quest.talk);await quiet();await wait(()=>document.querySelector('#done').open);await shot('done');
 await page.locator('#doneAgain').click();s=await state();assert.equal(s.quest.fallen,0);assert(s.quest.talk);await quiet();
 await page.keyboard.press('KeyH');s=await state();assert.equal(s.quest,null);assert.equal(s.place,'yard');assert.equal(s.opponent,'orc');assert.equal(s.hp,100);await page.waitForTimeout(500);await shot('back');
 assert.deepEqual(errors,[]);console.log('PASS way out, once more, back to the duel');
}finally{if(browser)await browser.close();server.kill()}
