import {chromium} from 'playwright-core';
import serverChromium from '@sparticuz/chromium';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn('node',['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'ignore'});
let browser;
try {
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4175')).ok)break}catch{} await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({executablePath:await serverChromium.executablePath(),args:serverChromium.args,headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:4175');await page.waitForFunction(()=>window.__iron?.version==='0.8',{timeout:30000});
 const state=()=>page.evaluate(()=>window.__iron.state());
 await page.waitForTimeout(120);let before=await state();assert.equal(before.parts,14);assert(before.gripError<.005);
 await page.screenshot({path:'/tmp/iron-v02-start.png'});
 // Start at the elbow visual cue, sweep the shoulder and strike.
 const [x,y]=before.armScreen;
 await page.mouse.move(x,y);await page.mouse.down();
 await page.mouse.move(x-95,y,{steps:8});await page.waitForTimeout(350);
 let left=await state();console.log('arm start',before,'arm left',left);assert(left.armTarget[0]<before.elbow[0]-.1);assert(left.elbow[0]<before.elbow[0]-.06);assert(left.gripError<.005);
 for(let i=0;i<3;i++){await page.mouse.move(x+95,y,{steps:8});await page.waitForTimeout(300);assert((await state()).gripError<.005);await page.mouse.move(x-95,y,{steps:8});await page.waitForTimeout(300)}
 let after=await state();await page.mouse.up();console.log('arm sweep',after);
 assert(after.gripError<.005);assert(after.forearmError<.005);assert(after.hp<100,'mouse arm sweep should hit target');
 await page.keyboard.press('KeyC');assert.equal((await state()).debug,true);
 await page.mouse.move(700,440);await page.mouse.down();let high=(await state()).armAnglesTarget.raise;await page.keyboard.down('Shift');await page.mouse.move(700,520,{steps:8});await page.keyboard.up('Shift');await page.waitForTimeout(300);assert((await state()).armAnglesTarget.raise<high-.05);await page.mouse.up();
 for(const [key,kind] of [['Digit2','axe'],['Digit3','mace'],['Digit1','sword']]){
  await page.keyboard.press(key);assert.equal((await state()).kind,kind);
  await page.mouse.move(640,400);await page.mouse.down();
  await page.mouse.move(1100,400);await page.waitForTimeout(200);
  let r=await state();assert(r.gripError<.005);assert(r.forearmError<.005);
  await page.mouse.move(180,400);await page.waitForTimeout(200);
  let l=await state();assert(l.gripError<.005);assert(l.forearmError<.005);assert(l.armAngles.sweep>r.armAngles.sweep);
  await page.mouse.up();
 }
 // Overhead wind-up, translate the held pose with WASD, then push forward to chop.
 await page.keyboard.press('KeyR');await page.waitForTimeout(150);
 const ready=await state(),[hx,hy]=ready.armScreen;await page.mouse.move(hx,hy);await page.mouse.down();
 await page.mouse.move(hx-25,hy+140,{steps:10});await page.waitForTimeout(500);
 let raised=await state();console.log('raised',raised);
 assert(raised.hand[1]>ready.hand[1]+.3);assert(raised.forearmError<.005,'neutral grip stays aligned overhead');assert(raised.hand[1]>raised.head[1]+.1);assert(raised.elbowFlex>ready.elbowFlex);assert(raised.gripError<.005);
 await page.screenshot({path:'/tmp/iron-v05-raised.png'});
 await page.keyboard.down('KeyW');await page.keyboard.down('KeyA');await page.waitForTimeout(400);
 await page.keyboard.up('KeyW');await page.keyboard.up('KeyA');await page.waitForTimeout(100);
 let moved=await state(),delta=moved.playerPosition.map((v,i)=>v-raised.playerPosition[i]);
 let error=Math.hypot(...moved.end.map((v,i)=>v-raised.end[i]-delta[i]));
 console.log('held movement',delta,'weapon error',error);
 assert(Math.hypot(...delta)>.04);assert(error<.025,'weapon must translate with player');
 assert(Math.abs(moved.bodyYaw-raised.bodyYaw)<.001);assert(moved.gripError<.005);
 await page.mouse.move(hx-25,hy-70,{steps:8});await page.waitForTimeout(350);
 const chopped=await state();console.log('chopped',chopped);
 assert(chopped.hand[1]<raised.hand[1]-.25&&chopped.gripError<.005&&chopped.forearmError<.005,'forward chop returns down');assert(chopped.hp<100,'overhead chop hits target');
 await page.mouse.up();
 await page.locator('#angle').fill('78');await page.screenshot({path:'/tmp/iron-v02-debug.png'});await page.keyboard.press('KeyR');assert.equal((await state()).hp,100);
 assert.deepEqual(errors,[]);console.log('PASS WebGL/Rapier rendered, real mouse hit, vertical control, debug, weapon switch, camera, reset.');
}finally{if(browser)await browser.close();server.kill()}
