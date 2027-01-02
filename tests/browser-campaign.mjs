// Smoke test with a real fight. No test-only hits or granted loot.
import assert from 'node:assert/strict';

export async function checkAdventure(browser,url){
 const page=await browser.newPage({viewport:{width:900,height:620},deviceScaleFactor:.5});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(180000);
 await page.addInitScript(()=>localStorage.setItem('place','yard'));
 await page.goto(url);
 const state=()=>page.evaluate(()=>window.__iron.state());
 const click=selector=>page.locator(selector).click();
 await click('#marchOn');
 const start=await state();
 assert.equal(start.campaign.round,0);
 assert.equal(start.hp,42);
 assert.equal(start.suit,'norman');
 for(let i=0;i<6&&!(await state()).down;i++){
  await page.mouse.move(450,380);await page.mouse.down();
  await page.mouse.move(450,305,{steps:3});
  await page.waitForFunction(()=>window.__iron.state().charge>.92||window.__iron.state().down);
  await page.mouse.up();
  await page.waitForFunction(()=>window.__iron.state().phase==='ready'||window.__iron.state().down);
 }
 assert.equal((await state()).down,'foe');
 await page.locator('[data-rank="strength"]').waitFor();
 assert.equal((await state()).campaign.silver,35);
 console.log('PASS first victory and silver');
 await page.reload();await click('#marchOn');
 await click('[data-rank="vitality"]');
 const s=await state();
 assert.equal(s.campaign.round,1);assert.equal(s.myHp,108);
 assert.equal(s.campaign.silver,35);assert.equal(s.hp,76);
 await page.keyboard.press('KeyT');await page.keyboard.press('Digit3');
 assert.equal((await state()).kind,'sword');assert((await state()).spar);
 await page.keyboard.press('KeyR');
 assert.equal((await state()).campaign.round,1);
 await click('#journeyButton');await click('#toYard');
 const yard=await state();
 assert.equal(yard.campaign.round,null);assert.equal(yard.place,'yard');
 assert.equal(yard.hp,100);assert.equal(yard.myHp,100);
 assert.deepEqual(errors,[]);
 console.log('PASS resume reward, stat, rematch, training isolation');
 await page.close();
}
