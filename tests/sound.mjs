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
 console.log('PASS sound');
}
