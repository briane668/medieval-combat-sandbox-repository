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
 await page.goto('http://127.0.0.1:4175');await page.waitForFunction(()=>window.__iron?.version==='0.2',{timeout:30000});
 const state=()=>page.evaluate(()=>window.__iron.state());
 let before=await state();assert.equal(before.parts,14);
 await page.screenshot({path:'/tmp/iron-v02-start.png'});
 // Actual mouse input: sweep horizontally across enemy. Wait for inertial response before reverse sweep.
 await page.mouse.move(720,430);await page.mouse.down();await page.mouse.move(470,430,{steps:12});await page.waitForTimeout(700);
 await page.mouse.move(740,430,{steps:12});await page.waitForTimeout(700);await page.mouse.up();
 let after=await state();console.log('sweep',after);
 assert.notDeepEqual(before.weaponQuaternion,after.weaponQuaternion);
 assert(after.hp<100,'mouse sweep should hit target');
 await page.keyboard.press('KeyC');assert.equal((await state()).debug,true);
 await page.mouse.move(700,440);await page.mouse.down();await page.mouse.move(700,550,{steps:8});await page.waitForTimeout(400);await page.mouse.up();assert((await state()).pitch<before.pitch);
 await page.keyboard.press('Digit2');assert.equal((await state()).kind,'axe');
 await page.locator('#angle').fill('78');await page.screenshot({path:'/tmp/iron-v02-debug.png'});await page.keyboard.press('KeyR');assert.equal((await state()).hp,100);
 assert.deepEqual(errors,[]);console.log('PASS WebGL/Rapier rendered, real mouse hit, vertical control, debug, weapon switch, camera, reset.');
}finally{if(browser)await browser.close();server.kill()}
