import {chromium} from 'playwright-core';
import serverChromium from '@sparticuz/chromium';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const live=process.argv[2],server=live?null:spawn('python',['-m','http.server','4176','--bind','127.0.0.1','--directory','..'],{stdio:'ignore'});
let browser;
try{
  const url=live||'http://127.0.0.1:4176/medieval-combat-sandbox/';
  if(server)for(let i=0;i<30;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
  browser=await chromium.launch({executablePath:await serverChromium.executablePath(),args:serverChromium.args,headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:800},ignoreHTTPSErrors:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  try{await page.waitForFunction(()=>window.__iron?.version==='0.3.1',{},{timeout:45000})}catch(e){console.error('Page errors:',errors,await page.locator('#error').textContent().catch(()=>''));throw e}
  assert.equal((await page.evaluate(()=>window.__iron.state())).parts,14);
  const before=await page.evaluate(()=>window.__iron.state()),[x,y]=before.endScreen,[tx,ty]=before.targetScreen;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(tx-90,ty,{steps:8});await page.waitForTimeout(350);
  for(let i=0;i<3;i++){await page.mouse.move(tx+90,ty,{steps:8});await page.waitForTimeout(300);await page.mouse.move(tx-90,ty,{steps:8});await page.waitForTimeout(300)}await page.mouse.up();
  const state=await page.evaluate(()=>window.__iron.state());assert(state.hp<100,'Pages game must respond to mouse hits');
  console.log('PASS static Pages path, vendored modules, WASM, WebGL, mouse hit:',state.hp,'HP',state.part);
  assert.deepEqual(errors,[]);
}finally{if(browser)await browser.close();if(server)server.kill()}
