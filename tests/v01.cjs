const fs=require('fs'),vm=require('vm'),assert=require('assert');
let code=fs.readFileSync('public/legacy/v0.1.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
let el=()=>({style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},getContext(){return {setTransform(){}}}});
let els={};let sandbox={document:{getElementById:id=>els[id]??=el(),querySelectorAll:()=>[]},innerWidth:1000,innerHeight:700,devicePixelRatio:1,performance:{now:()=>0},addEventListener(){},requestAnimationFrame(){},console,Math};
vm.createContext(sandbox);
vm.runInContext(code+'\n'+`
let results={};
results.start=e.hp===100&&p.hp===100;
results.swept=swept({grip:{x:0,y:0},tip:{x:-100,y:0}},{grip:{x:0,y:0},tip:{x:100,y:0}},0,0,5);
mouse={x:-160,y:-80};for(let i=0;i<60;i++)update(1/120);
down=true;for(let i=0;i<50;i++)update(1/120);
mouse={x:160,y:-80};for(let i=0;i<180;i++)update(1/120);
results.hit=hits>0&&e.hp<100;results.hits=hits;results.hp=e.hp;
changeMode('orc');for(let i=0;i<600;i++)update(1/120);results.enemyAttacks=p.hp<100;
changeMode('orc');guard=true;for(let i=0;i<600;i++)update(1/120);results.guard=p.hp===100;
choose('axe');results.weapon=kind==='axe';
globalThis.results=results;`,sandbox);
console.log(sandbox.results);
for(const k of ['start','swept','hit','enemyAttacks','guard','weapon'])assert(sandbox.results[k],k);
