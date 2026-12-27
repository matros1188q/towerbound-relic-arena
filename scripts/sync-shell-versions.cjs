'use strict';
// Ensure the actual Pages artifact pre-caches the exact URLs requested by
// its own HTML, even if a concurrent UI change forgot to update the shell.
const fs=require('node:fs'),path=require('node:path');
function syncReleaseShell(html,worker){
 const match=worker.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\]\s*;/);
 if(!match)throw Error('Missing SHELL manifest');
 const refs=[...new Set([...html.matchAll(/(?:src|href)=["'](\.\/[^"'?#]+\.(?:js|css|json)\?v=\d+)["']/gi)].map(m=>m[1]))];
 const required=new Set(refs),versionedPaths=new Set(refs.map(x=>x.split('?')[0]));
 const entries=[...match[1].matchAll(/["'](\.\/[^"']+)["']/g)].map(m=>m[1]);
 const retained=entries.filter(x=>!(/\?v=\d+$/.test(x)&&versionedPaths.has(x.split('?')[0])&&!required.has(x)));
 const exact=[...new Set([...retained,...refs])];
 const current=Number(worker.match(/const CACHE = 'towerbound-v(\d+)'/)?.[1]);
 if(!Number.isSafeInteger(current))throw Error('Invalid release cache');
 const next=Math.max(current,...refs.map(x=>Number(x.match(/\?v=(\d+)$/)[1])));
 const result=worker.replace(match[0],'const SHELL = [\n'+exact.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n];').replace(/const CACHE = 'towerbound-v\d+'/,"const CACHE = 'towerbound-v"+next+"'");
 return{worker:result,version:next,refs,added:refs.filter(x=>!entries.includes(x)),removed:entries.filter(x=>!retained.includes(x))};
}
if(require.main===module){
 const root=path.resolve(process.argv[2]||process.cwd()),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),file=path.join(root,'service-worker.js'),result=syncReleaseShell(html,fs.readFileSync(file,'utf8'));
 if(result.added.length||result.removed.length||!fs.readFileSync(file,'utf8').includes("const CACHE = 'towerbound-v"+result.version+"'"))fs.writeFileSync(file,result.worker);
 console.log('Exact release shell:',result.version,result.refs.length,'versioned URLs;',result.added.length,'added',result.removed.length,'obsolete versions removed');
}
module.exports={syncReleaseShell};
