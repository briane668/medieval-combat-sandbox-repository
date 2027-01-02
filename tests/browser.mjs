import {chromium} from 'playwright-core';
import serverChromium from '@sparticuz/chromium';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {checkAdventure} from './browser-campaign.mjs';
import {checkSounds} from './sound.mjs';
// Software WebGL can need several wall-clock seconds per second of combat.
const actionTimeout=Number(process.env.IRON_ACTION_TIMEOUT_MS??15000);
assert(Number.isFinite(actionTimeout)&&actionTimeout>0);
const server=spawn('node',['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'ignore'});
let browser;
try {
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4175')).ok)break}catch{} await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({executablePath:await serverChromium.executablePath(),args:serverChromium.args,headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:Number(process.env.IRON_RENDER_SCALE??1)}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 // The plain yard is the quickest to draw without a graphics card; the other places get their turn at the end.
 await page.addInitScript(()=>{if(!localStorage.getItem('place'))localStorage.setItem('place','yard')});
 page.setDefaultTimeout(Math.max(30000,actionTimeout));
 await page.goto('http://127.0.0.1:4175');await page.waitForFunction(()=>window.__iron?.version==='0.30',null,{timeout:Math.max(30000,actionTimeout)});
 await page.locator('#toYard').click();
 await checkSounds(page);
 const state=()=>page.evaluate(()=>window.__iron.state());
 // Default mode: each of the eight pulls winds up its own side, and letting go cuts once.
 const wait=(f,arg)=>page.waitForFunction(f,arg,{timeout:actionTimeout});
 assert.equal((await state()).mode,'directional');
 assert.equal((await state()).spar,true);await page.keyboard.press('KeyT');assert.equal((await state()).spar,false);
 for(const [id,dx,dy] of [['upRight',50,-50],['up',0,-60],['upLeft',-50,-50],['left',-60,0],['downLeft',-50,50],['down',0,60],['downRight',50,50],['right',60,0]]){
  await page.keyboard.press('KeyR');await page.mouse.move(640,520);await page.mouse.down();await page.mouse.move(640+dx,520+dy,{steps:4});
  await wait(id=>{const s=window.__iron.state();return s.phase==='wind'&&s.way===id&&s.charge>.2},id);
  if(id==='upRight')await page.screenshot({path:'/tmp/iron-v10-wind.png'});
  assert.equal((await state()).hits,0,'winding up never wounds');await page.mouse.up();
  await wait(()=>window.__iron.state().phase==='ready');const s=await state();console.log(id,s.part,s.hp);assert.equal(s.hits,1,id+' cuts once');assert(s.feel.played.whoosh&&(s.feel.played.flesh||s.feel.played.cut),'a blow is heard');assert(s.gripError<.005);
 }
 await page.keyboard.press('KeyR');await page.mouse.move(640,520);await page.mouse.down();await page.mouse.move(700,460);await page.mouse.down({button:'right'});await page.mouse.up({button:'right'});await page.mouse.up();
 await page.waitForTimeout(900);assert.equal((await state()).hits,0,'right button cancels');assert.equal((await state()).phase,'ready');
 // Two full cuts low on its left take the leg; R makes the orc whole again.
 await page.keyboard.press('KeyR');
 for(let n=0;n<4&&(await state()).limbs.foe.legL!=='cut';n++){await page.keyboard.down('KeyW');await page.waitForTimeout(250);await page.keyboard.up('KeyW');await page.mouse.move(640,520);await page.mouse.down();await page.mouse.move(690,570,{steps:3});await wait(()=>window.__iron.state().charge>.95);await page.mouse.up();await wait(()=>['wind','cut'].every(p=>window.__iron.state().phase!==p));if(n===0)assert.equal((await state()).limbs.foe.legL,'hurt')}
 let cut=await state();assert.equal(cut.limbs.foe.legL,'cut');assert.equal(cut.pieces,1);assert(cut.hp>0);assert(cut.wounds[1]>0,'the first blow left an open wound');await wait(()=>window.__iron.state().foeKneel>.9);await page.screenshot({path:'/tmp/iron-v12-leg.png'});
 await page.keyboard.press('KeyR');cut=await state();assert.equal(cut.limbs.foe.legL,'ok');assert(!cut.feel.chips&&!cut.feel.shake);await page.keyboard.press('KeyM');assert.equal((await state()).feel.sound,false);await page.keyboard.press('KeyM');assert.equal((await state()).feel.sound,true);assert.equal(cut.pieces,0);assert.deepEqual(cut.wounds,[0,0]);
 // Without its right arm it picks the axe up again and strikes with the left.
 for(let n=0;n<5&&(await state()).limbs.foe.armR!=='cut';n++){await page.keyboard.down('KeyW');await page.waitForTimeout(250);await page.keyboard.up('KeyW');await page.mouse.move(640,520);await page.mouse.down();await page.mouse.move(580,520,{steps:3});await wait(()=>window.__iron.state().charge>.95);await page.mouse.up();await wait(()=>['wind','cut'].every(p=>window.__iron.state().phase!==p))}
 cut=await state();assert.equal(cut.limbs.foe.armR,'cut');assert.equal(cut.foeGrip,null);await page.keyboard.press('KeyT');await wait(()=>window.__iron.state().foeGrip==='armL');await wait(()=>window.__iron.state().foePhase==='wind');await page.screenshot({path:'/tmp/iron-v14-left.png'});await wait(()=>window.__iron.state().myHp<100);
 await page.keyboard.press('KeyR');assert.equal((await state()).foeGrip,'armR');await page.keyboard.press('KeyT');
 // The orc attacks: read its side and hold the right button towards it. Unanswered blows cost health.
 await page.keyboard.press('KeyT');await page.keyboard.press('KeyR');await wait(()=>window.__iron.state().myHp<100);
 const pull={right:[60,0],upRight:[50,-50],up:[0,-60],upLeft:[-50,-50],left:[-60,0],downLeft:[-50,50],down:[0,60],downRight:[50,50]};
 let blocked=false;
 for(let n=0;n<6&&!blocked;n++){
  await page.keyboard.press('KeyR');await wait(()=>window.__iron.state().foePhase==='wind');const {incoming}=await state();
  await page.mouse.move(640,520);await page.mouse.down({button:'right'});await page.mouse.move(640+pull[incoming][0],520+pull[incoming][1]);
  assert((await state()).guarding);assert.equal((await state()).guardWay,incoming);await page.screenshot({path:'/tmp/iron-v11-guard.png'});
  await wait(()=>['stun','ready'].includes(window.__iron.state().foePhase));const s=await state();blocked=s.foePhase==='stun'&&s.myHp===100;await page.mouse.up({button:'right'}); // a feint may slip past: try again
 }
 assert(blocked,'guard stops the blow');assert.equal((await state()).guarding,false);
 await page.keyboard.press('KeyT');
 // Without a pull the sword thrusts: it stays in, is hauled about and ripped out sideways.
 await page.keyboard.press('KeyR');assert.equal((await state()).spar,false);await page.mouse.move(640,520);await page.mouse.down();await wait(()=>{const s=window.__iron.state();return s.way==='thrust'&&s.charge>.2});await page.mouse.up();
 await wait(()=>window.__iron.state().stuck);await page.mouse.down();for(let i=0;i<8&&(await state()).wrenches<1;i++){await page.mouse.move(640+(i%2?-110:110),520,{steps:5});await page.waitForTimeout(120)}
 assert((await state()).wrenches>=1,'hauled about');await page.screenshot({path:'/tmp/iron-v26-stuck.png'});await page.mouse.up();await wait(()=>!window.__iron.state().stuck);assert((await state()).hp<80);
 // Level blows until it falls: in two.
 for(let n=0;n<8&&!(await state()).down;n++){await page.keyboard.down('KeyW');await page.waitForTimeout(200);await page.keyboard.up('KeyW');await page.mouse.move(640,520);await page.mouse.down();await page.mouse.move(590,470,{steps:3});await wait(()=>window.__iron.state().charge>.9);await page.mouse.up();await wait(()=>['wind','cut'].every(p=>window.__iron.state().phase!==p))}
 {const s=await state();console.log('end',s.down,s.half,'guts',s.guts);assert.equal(s.down,'foe');if(s.part!=='head'){assert.equal(s.half,'waist');assert(s.guts>3)}await page.waitForTimeout(700);await page.screenshot({path:'/tmp/iron-v26-half.png'});await page.keyboard.press('KeyR');const r=await state();assert(!r.half&&!r.guts)}
 // Free mode, as before.
 await page.keyboard.press('KeyV');assert.equal((await state()).mode,'free');await page.keyboard.press('KeyR');
 await page.waitForTimeout(120);let before=await state();assert.equal(before.parts,16);assert(before.gripError<.005);
 await page.screenshot({path:'/tmp/iron-v02-start.png'});
 // Drag from the elbow: the elbow, torso and weapon all answer.
 const [x,y]=before.armScreen;
 await page.mouse.move(x,y);await page.mouse.down();
 await page.mouse.move(x-95,y,{steps:8});await page.waitForTimeout(350);
 let left=await state();console.log('arm start',before,'arm left',left);assert(left.armTarget[0]<before.elbow[0]-.1);assert(left.elbow[0]<before.elbow[0]-.06);assert(left.gripError<.005);assert(Math.abs(left.twist-before.twist)>.05,'torso joins the swing');
 for(let i=0;i<3;i++){await page.mouse.move(x+95,y,{steps:8});await page.waitForTimeout(300);assert((await state()).gripError<.005);await page.mouse.move(x-95,y,{steps:8});await page.waitForTimeout(300)}
 let after=await state();await page.mouse.up();console.log('arm sweep',after);
 assert(after.gripError<.005);assert(after.hp<100,'mouse arm sweep should hit target');
 await page.keyboard.press('KeyC');assert.equal((await state()).debug,true);
 await page.mouse.move(700,440);await page.mouse.down();let high=(await state()).armAnglesTarget.raise;await page.keyboard.down('Shift');await page.mouse.move(700,520,{steps:8});await page.keyboard.up('Shift');await page.waitForTimeout(300);assert((await state()).armAnglesTarget.raise<high-.05);await page.mouse.up();
 for(const [key,kind] of [['Digit2','axe'],['Digit3','mace'],['Digit1','sword']]){
  await page.keyboard.press(key);assert.equal((await state()).kind,kind);
  await page.mouse.move(640,400);await page.mouse.down();
  await page.mouse.move(1100,400);await page.waitForTimeout(200);
  let r=await state();assert(r.gripError<.005);
  await page.mouse.move(180,400);await wait(from=>window.__iron.state().armAngles.sweep>from,r.armAngles.sweep); // a hit on the way may freeze the picture for a moment
  let l=await state();assert(l.gripError<.005);assert(l.armAngles.sweep>r.armAngles.sweep);
  await page.mouse.up();
 }
 // Overhead wind-up, translate the held pose with WASD, then push forward to chop.
 await page.keyboard.press('KeyR');await page.waitForTimeout(150);
 const ready=await state(),[hx,hy]=ready.armScreen;await page.mouse.move(hx,hy);await page.mouse.down();
 await page.mouse.move(hx-25,hy+140,{steps:10});await page.waitForTimeout(500);
 // Measure translation only after the weapon has settled into its held pose.
 await wait(()=>{
  const {armAngles:a,armAnglesTarget:b,wristLag}=window.__iron.state();
  return Math.abs(a.sweep-b.sweep)<.005&&Math.abs(a.raise-b.raise)<.005&&wristLag<.005;
 });
 let raised=await state();console.log('raised',raised);
 assert(raised.hand[1]>ready.hand[1]+.3);assert(raised.hand[1]>raised.head[1]+.1);assert(raised.gripError<.005);
 await page.screenshot({path:'/tmp/iron-v05-raised.png'});
 await page.keyboard.down('KeyW');await page.keyboard.down('KeyA');await page.waitForTimeout(400);
 // With software rendering the entire key press can fall between two frames.
 await wait(from=>Math.hypot(...window.__iron.state().playerPosition.map((v,i)=>v-from[i]))>.04,raised.playerPosition);
 await page.keyboard.up('KeyW');await page.keyboard.up('KeyA');await page.waitForTimeout(100);
 let moved=await state(),delta=moved.playerPosition.map((v,i)=>v-raised.playerPosition[i]);
 let error=Math.hypot(...moved.end.map((v,i)=>v-raised.end[i]-delta[i]));
 console.log('held movement',delta,'weapon error',error);
 assert(Math.hypot(...delta)>.04);assert(error<.025,'weapon must translate with player');
 assert(Math.abs(moved.bodyYaw-raised.bodyYaw)<.001);assert(moved.gripError<.005);
 await page.mouse.move(hx-25,hy-70,{steps:8});await page.waitForTimeout(350);
 const chopped=await state();console.log('chopped',chopped);
 assert(chopped.hand[1]<raised.hand[1]-.25&&chopped.gripError<.005,'forward chop returns down');assert(chopped.hp<100,'overhead chop hits target');
 await page.mouse.up();
 await page.locator('#angle').fill('78');await page.screenshot({path:'/tmp/iron-v02-debug.png'});await page.keyboard.press('KeyR');assert.equal((await state()).hp,100);
 // Training pauses the duel, supports refunding points and reloads saved ranks.
 await page.keyboard.press('KeyP');
 await page.locator('[aria-label="增加體質"]').click();
 assert.equal(await page.locator('#points').textContent(),'4');
 await page.locator('#refund').click();
 assert.equal(await page.locator('#points').textContent(),'5');
 await page.locator('[aria-label="增加體質"]').click();
 await page.locator('#apply').click();
 await wait(()=>window.__iron.state().myHp===108);
 await page.keyboard.press('KeyZ');
 assert.equal((await state()).stance,1);
 await page.keyboard.press('KeyE');
 await wait(()=>window.__iron.state().balance>=36);
 assert((await state()).energy<100);
 await page.keyboard.press('KeyR');
 await page.keyboard.down('KeyA');await page.keyboard.press('Space');await page.keyboard.up('KeyA');
 await wait(()=>window.__iron.state().playerPosition[0]<-.4);
 await page.reload();await wait(()=>window.__iron?.state().maxHealth===108);await page.locator('#toYard').click();
 console.log('PASS training, stamina, kick, dash, saved stats');
 await page.keyboard.press('KeyB');
 for(const id of ['goblin','outlaw','knight','ogre','revenant','warorc','wolf','wight','troll','tyrant','orc']){
  await page.locator('[data-species="'+id+'"]').click();
  assert.equal((await state()).opponent,'orc');
 }
 await page.locator('#inspect').click();
 await page.locator('#backToFight').click();
 for(const [id,kind,hp] of [['revenant','sword',92],['ogre','mace',148],['tyrant','mace',236],['fiend','sword',258],['orc','axe',100]]){
  await page.keyboard.press('KeyB');
  await page.locator('[data-species="'+id+'"]').click();
  await page.locator('#challenge').click();
  const current=await state();
  assert.deepEqual([current.opponent,current.foeKind,current.hp],[id,kind,hp]);
  if(id==='revenant')await wait(()=>window.__iron.state().incoming==='thrust');
  await page.keyboard.press('KeyR');
  assert.equal((await state()).hp,hp);
 }
 // The armoury: looking changes nothing, putting on does, and it is remembered.
 const worn=(await state()).suit;
 await page.keyboard.press('KeyB');await page.locator('[data-tab="armoury"]').click();
 assert(await page.locator('#roster').isHidden()&&await page.locator('#challenge').isHidden());
 for(const id of ['white','milan','joust','maximilian','greenwich','norman','cuirassier'])await page.locator('[data-armour="'+id+'"]').click();
 for(const kind of ['axe','mace','sword'])await page.locator('[data-arm="'+kind+'"]').click();
 assert.equal((await state()).suit,worn);
 await page.locator('#equip').click();assert.equal((await state()).suit,'cuirassier');assert(await page.locator('#equip').isDisabled());
 await page.locator('[data-tab="beasts"]').click();assert(await page.locator('#challenge').isVisible());
 await page.locator('#backToFight').click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('suit')),'cuirassier');
 console.log('PASS armoury');
 // Round all the places and back; the last one is remembered.
 const first=(await state()).place,seen=[first];for(let i=0;i<4;i++){await page.keyboard.press('KeyN');seen.push((await state()).place)}
 assert.equal(new Set(seen).size,4);assert.equal(seen[4],first);await page.locator('#place').click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('place')),(await state()).place);console.log('PASS places',seen.join()); console.log('PASS bestiary previews, opponent changes, thrust, rematch');
 assert.deepEqual(errors,[]);console.log('PASS WebGL/Rapier rendered, real mouse hit, vertical control, debug, weapon switch, camera, reset.');
 await page.close();
 await checkAdventure(browser,'http://127.0.0.1:4175');
}finally{if(browser)await browser.close();server.kill()}
