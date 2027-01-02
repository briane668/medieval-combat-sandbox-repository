import {chromium} from 'playwright-core';
import serverChromium from '@sparticuz/chromium';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {basename} from 'node:path';
const live=process.argv[2],server=live?null:spawn('python',['-m','http.server','4176','--bind','127.0.0.1','--directory','..'],{stdio:'ignore'});
let browser;
try{
  const url=live||'http://127.0.0.1:4176/'+basename(process.cwd())+'/';
  if(server)for(let i=0;i<30;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
  browser=await chromium.launch({executablePath:await serverChromium.executablePath(),args:serverChromium.args,...(live&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{}),headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:800},ignoreHTTPSErrors:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText));
  // Simulate a browser retaining incompatible old unversioned control.js.
  // Native module imports must use only the new release's cache keys.
  const localModules=[];
  page.on('request',r=>{const u=new URL(r.url());if(/\/src\/.*\.js$/.test(u.pathname))localModules.push(u)});
  await page.route('**/src/control.js*',async route=>{
   if(!new URL(route.request().url()).searchParams.has('v')){
    return route.fulfill({contentType:'text/javascript',body:'export const READY={yaw:0,pitch:0};'});
   }
   return route.continue();
  });
  await page.goto(url+'#training',{waitUntil:'domcontentloaded',timeout:45000});
  try{await page.waitForFunction(()=>window.__iron?.version==='0.36',{},{timeout:45000})}catch(e){console.error('Page errors:',errors,await page.locator('#error').textContent().catch(()=>''));throw e}
  assert.equal((await page.evaluate(()=>window.__iron.state())).parts,16);
  assert(localModules.some(u=>u.pathname.endsWith('/control.js')),'control module must load');
  const stamps=new Set(localModules.map(u=>u.searchParams.get('v')));
  assert(!stamps.has(null)&&stamps.size===1,'all local modules must share the release cache key');
  console.log('PASS cache isolation:',localModules.length,'modules',Array.from(stamps)[0]);
  await page.keyboard.press('KeyV');await page.keyboard.press('KeyT');await page.keyboard.press('KeyR');
  const before=await page.evaluate(()=>window.__iron.state()),[x,y]=before.armScreen;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-95,y,{steps:8});await page.waitForTimeout(350);
  for(let i=0;i<3;i++){await page.mouse.move(x+95,y,{steps:8});await page.waitForTimeout(300);await page.mouse.move(x-95,y,{steps:8});await page.waitForTimeout(300)}await page.mouse.up();
  const state=await page.evaluate(()=>window.__iron.state());assert(state.hp<100,'Pages game must respond to mouse hits');
  console.log('PASS static Pages path, vendored modules, WASM, WebGL, mouse hit:',state.hp,'HP',state.part);
  assert.deepEqual(errors,[]);
}finally{if(browser)await browser.close();if(server)server.kill()}
