// Renders every sound in the browser without a speaker and measures it.
import assert from 'node:assert/strict';
/** page: the game, served by vite. */
export async function checkSounds(page){
 const all=await page.evaluate(async()=>{const {SOUND_NAMES,lay,layersOf,noiseBuffer}=await import('/src/sound.js'),out={};
  for(const name of [...SOUND_NAMES,'whoosh']){const c=new OfflineAudioContext(1,44100*1.6,44100);lay(c,c.destination,noiseBuffer(c),layersOf(name,{seconds:.4}),0,{});const d=(await c.startRendering()).getChannelData(0);
   let peak=0,at=0,cross=0,end=0;for(let i=1;i<d.length;i++){if(Math.abs(d[i])>peak){peak=Math.abs(d[i]);at=i}if(Math.abs(d[i])>.01)end=i}for(let i=Math.max(1,at-2000);i<at+2000;i++)if(d[i-1]*d[i]<0)cross++;
   out[name]={peak:+peak.toFixed(2),loudestMs:Math.round(at/44.1),lengthMs:Math.round(end/44.1),brightHz:Math.round(cross/2/(4000/44100)),bad:d.some(x=>!Number.isFinite(x))}}return out});
 console.table(all);for(const [name,s] of Object.entries(all)){assert(!s.bad&&s.peak>.1&&s.peak<2.6,name+' level '+s.peak);assert(s.lengthMs<1300,name+' ends');if(name!=='whoosh')assert(s.loudestMs<60,name+' is immediate')}
 assert(all.whoosh.loudestMs>120&&all.whoosh.loudestMs<330,'a swing is loudest in the middle');assert(all.parry.brightHz>all.flesh.brightHz&&all.blunt.brightHz<all.plate.brightHz);
 // The recordings and the voice of the orc, as loud as they really come out.
 const real=await page.evaluate(async()=>{const {Sound}=await import('/src/sound.js'),from=new Sound;await from.load();const out={files:Object.keys(from.samples).length};
  for(const [how,name] of [['say','pain'],['say','agony'],['say','howl'],['say','death'],['say','attack'],['say','breath'],['play','flesh'],['play','block'],['play','plate'],['play','parry'],['play','cut'],['play','whoosh']]){
   const c=new OfflineAudioContext(2,44100*4,44100);Object.defineProperty(c,'state',{value:'running'});const s=new Sound;s.samples=from.samples;s.ctx=c;s.out=c.createGain();s.out.connect(c.destination);s[how](name);
   const d=(await c.startRendering()).getChannelData(0);let peak=0,end=0,bad=false;d.forEach((x,i)=>{if(!Number.isFinite(x))bad=true;const a=Math.abs(x);if(a>peak)peak=a;if(a>.01)end=i});out[name]={peak:+peak.toFixed(2),lengthMs:Math.round(end/44.1),bad}}return out});
 console.table(real);assert.equal(real.files,29,'all recordings load');for(const [name,s] of Object.entries(real))if(name!=='files')assert(!s.bad&&s.peak>.08&&s.peak<2.6&&s.lengthMs<3900,name+' level '+s.peak);
 // Exercise the actual weapon mix, including the independent round robin.
 const hits=await page.evaluate(async()=>{
  const {Sound,noiseBuffer}=await import('/src/sound.js'),s=new Sound;
  await s.load();
  const out=[];
  for(const weapon of ['sword','axe','sword','sword','sword','sword']){
   const c=new OfflineAudioContext(2,24000,48000);
   Object.defineProperty(c,'state',{value:'running'});
   s.ctx=c;s.out=c.destination;s.noise=noiseBuffer(c);
   const treble=c.createBiquadFilter();
   treble.type='highpass';treble.frequency.value=1800;
   const split=c.createChannelSplitter(2),merge=c.createChannelMerger(2);
   s.out=split;
   split.connect(merge,0,0);split.connect(treble,0);treble.connect(merge,0,1);
   merge.connect(c.destination);
   s.play('flesh',{weapon,stab:out.length===2,force:1});
   const rendered=await c.startRendering(),data=rendered.getChannelData(0);
   const energy=d=>d.reduce((total,x)=>total+x*x,0);
   const clarity=energy(rendered.getChannelData(1))/energy(data);
   const rms=(a,b)=>Math.sqrt(data.slice(a,b).reduce((v,x)=>v+x*x,0)/(b-a));
   out.push({turn:s.tear,pierce:s.pierce,slash:s.slash,clarity,release:rms(8640,12480),edge:rms(0,288),body:rms(480,2400),tail:rms(4800,8400)});
  }
  return out;
 });
 assert.deepEqual(hits.map(x=>x.turn),[0,1,1,1,1,1]);
 assert.deepEqual(hits.map(x=>x.pierce),[0,0,1,1,1,1]);
 assert.deepEqual(hits.map(x=>x.slash),[1,1,1,2,3,4]);
 for(const i of [0,3,4,5]){
  assert(hits[i].clarity>.32,'sword cuts retain high frequencies above 1.8 kHz');
  assert(hits[i].release>.035,'audible blade exit after 180 ms');
 }
 for(const hit of hits)assert(hit.edge>.005&&hit.body>.08&&hit.tail>.01,'edge, contact and wet tail');
 assert(hits[0].edge>hits[2].edge,'shorter, quieter edge on a thrust');
 // Check the sample selected on each contact, including wraparound.
 const rotation=await page.evaluate(async()=>{
  const {Sound}=await import('/src/sound.js'),s=new Sound;
  await s.load();
  const keys=[];
  s.ctx={state:'running'};
  s.take=([key])=>{if(s.samples[key]){keys.push(key);return true}};
  for(let i=0;i<5;i++){
   s.play('flesh',{weapon:'sword'});
   s.play('flesh',{weapon:'sword',stab:true});
   s.play('block');
   s.play('parry');s.play('plate');
  }
  return keys;
 });
 assert.deepEqual(rotation,Array.from({length:5},(_,i)=>[
  'blood_spray','sword_slash_'+(1+i%4),'blood_spray','sword_pierce_'+(1+i%3),'guard_'+(1+i%4),'guard_perfect','armor_struck'
 ]).flat());
 // A sword that misses slides through the air; heavier things still whoosh.
 const miss=await page.evaluate(async()=>{const {Sound}=await import('/src/sound.js'),s=new Sound,keys=[];await s.load();s.ctx={state:'running',currentTime:0};s.take=([key,,,delay])=>{keys.push([key,delay??0]);return true};for(const weapon of ['sword','axe','mace'])s.play('whoosh',{weapon,seconds:.4});return keys});
 assert.deepEqual(miss.map(k=>k[0]),['blade_slice','sword_swing','sword_swing']);assert(miss[0][1]>.05&&miss[0][1]<.2,'not before the blade is fast');
 console.log('PASS sound');
}
