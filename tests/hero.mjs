// What the hero earns, spends and keeps; stored data is never believed blindly.
import assert from 'node:assert/strict';
import {Hero,EDGE,FLASK,MOST,RANK,giftFault} from '../src/hero.js';
import {LEVELS} from '../src/levels.js';
const fresh=new Hero;assert.deepEqual([fresh.points,fresh.silver,fresh.edge,fresh.flasks,fresh.arms.join(),fresh.kind,fresh.due],[0,0,0,FLASK.start,'sword','sword',false]);
assert(!fresh.raise('strength')&&!fresh.hone());
const h=new Hero;h.take({point:3,silver:200,flask:1,arm:'mace'});assert(h.due);assert(h.raise('skill')&&h.raise('skill')&&h.raise('agility')&&!h.raise('agility'));assert(h.raise('agility',-1)&&!h.raise('agility',-1)&&!h.raise('nonsense'));
assert(h.hone()&&h.hone()&&!h.hone());assert.equal(h.silver,200-EDGE.price[0]-EDGE.price[1]);assert(Math.abs(h.power-1-2*EDGE.gain)<1e-9);assert.deepEqual(h.arms,['sword','mace']);
assert(h.once('a',{silver:5}).includes('5'));assert.equal(h.once('a',{silver:5}),'');h.run={level:'cellar'};h.at='cellar';
assert.deepEqual(new Hero(JSON.parse(JSON.stringify(h.data))).data,h.data,'what is stored comes back');h.refund();assert.equal(h.points,3);
for(const junk of [null,7,'x',[],{earned:-3,stats:null,arms:'axe',got:{},run:3,at:{}},{earned:1e9,stats:{strength:99,agility:99,vitality:1.5},silver:NaN,edge:44,flasks:99,arms:['axe','bow'],kind:'mace'}]){const q=new Hero(junk);assert(q.points>=0&&q.earned<=MOST&&Object.values(q.stats).every(v=>v>=0&&v<=RANK)&&q.edge<=EDGE.most&&q.flasks<=FLASK.most&&q.silver>=0&&q.arms.includes(q.kind)&&!q.arms.includes('bow'));JSON.stringify(q.data)}
assert(giftFault({})&&giftFault({arm:'bow'})&&giftFault({silver:0})&&!giftFault({silver:3,arm:'axe'}));
// The whole journey: everything there is fits, and both other weapons can be found.
const end=new Hero;for(const l of LEVELS)for(const g of [...l.chests,...Object.values(l.foes).map(f=>({point:1,...f.gives}))])end.take(g);assert.equal(end.arms.length,3);assert.equal(end.flasks,FLASK.most);assert(end.earned>=12&&end.earned<MOST);
console.log('PASS hero: points, silver, whetstone, flasks, weapons, stored data');
