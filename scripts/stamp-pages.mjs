// Pages serves native ES modules directly. Map the entire local module graph to
// one content-derived release URL so a cached control.js cannot mix with new main.js.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const root=new URL('../',import.meta.url);
function walk(dir){
 return readdirSync(new URL(dir+'/',root),{withFileTypes:true}).flatMap(entry=>{
  const path=join(dir,entry.name).replaceAll('\\','/');return entry.isDirectory()?walk(path):[path];
 });
}
const files=walk('src').sort();
const hash=createHash('sha256');
for(const path of files)hash.update(path+'\0').update(readFileSync(new URL(path,root))).update('\0');
const release=hash.digest('hex').slice(0,16);
const version=JSON.parse(readFileSync(new URL('package.json',root),'utf8')).version;
const stamp=version+'-'+release;
const imports={'three':'./vendor/three/three.module.min.js','@dimforge/rapier3d-compat':'./vendor/rapier/rapier.mjs'};
for(const path of files.filter(f=>f.endsWith('.js')))imports['./'+path]='./'+path+'?v='+stamp;
const file=new URL('index.html',root);
const source=readFileSync(file,'utf8');
const next=source.replace(/(<script type="importmap">)[\s\S]*?(<\/script>)/,'$1\n'+JSON.stringify({imports},null,2)+'\n$2')
 .replace(/href="\.\/src\/style\.css(?:\?v=[^"]*)?"/,'href="./src/style.css?v='+stamp+'"');
if(process.argv.includes('--check')){
 if(source!==next){console.error('Pages module stamp is stale. Run npm run stamp:pages.');process.exit(1)}
}else writeFileSync(file,next);
console.log('Pages release:',stamp);
