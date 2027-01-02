import assert from 'node:assert/strict';
import {Campaign,gear,protection,stages} from '../src/campaign.js';
import {monsters,lastStand} from '../src/monsters.js';
import {SUITS} from '../src/suits.js';
import {SCENES} from '../src/scenes.js';
const reload=r=>new Campaign(JSON.parse(JSON.stringify(r)));
let run=new Campaign();
assert.equal(run.next.foe.health,42);
assert.equal(monsters[0].health,100);
assert(!run.equip('axe')&&!run.upgrade()&&!run.pick('skill'));
assert.deepEqual(stages.filter(s=>s.boss).map(s=>s.foe.id),['ogre','knight']);
assert(!lastStand({species:stages[8].foe},10)&&lastStand({species:stages[9].foe},95));
for(let i=0;i<10;i++){
 const step=run.next;
 assert(SCENES.some(s=>s.id===step.scene));
 assert(!run.win(i+1)&&run.win(i)&&!run.win(i));
 run=reload(run);
 if(step.loot){
  assert(gear[step.loot]&&run.equip(step.loot));
  assert(SUITS.some(s=>s.id===run.suit));
 }
 if(i===9)break;
 assert(run.pending&&!run.win(i+1)&&!run.pick('unknown'));
 const key=run.choices[0];
 assert(run.pick(key)&&!run.pick(key));
 assert(run.stats[key]<=5);
 run=reload(run);
 assert(!run.pending);
}
assert(run.complete&&!run.win(10)&&!run.pick('skill'));
assert.equal(run.silver,460);
assert(run.upgrade()&&run.upgrade()&&run.upgrade()&&!run.upgrade());
assert.equal(reload(run).silver,235);
assert.equal(reload(run).weapon,'mace');
assert.equal(reload(run).suit,'plate');
const bad=new Campaign({wins:-1,weapon:'mace',suit:'plate',forge:100,stats:{strength:800}});
assert.deepEqual(bad,new Campaign());
assert.equal(protection('plate','head','sword'),.38);
assert.equal(protection('plate','torso','sword',true),.19);
assert.equal(protection('plate','torso','mace'),0);
assert.equal(protection('plate','thighL','axe'),0);
console.log('PASS ten victories, persistent unclaimed rewards, gear, smith, armour and cap');
