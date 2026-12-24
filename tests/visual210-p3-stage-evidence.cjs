'use strict';
// Copy only actual primary numbered report files, requested alternate device
// screenshots and native compositor frames. Preserve original bytes, cap raw
// chunk size at 24 MiB (connector transfer limit 32 MiB).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const domains=new Set(['chapter-cinema','ornaments','world-atmosphere','hero-relic','combat-status']),domain=process.argv[2];assert.ok(domains.has(domain));
const source=path.resolve('artifacts/visual210',domain),dest=path.resolve('artifacts/visual210-p3-evidence',domain),cap=24*1024*1024;
if(!fs.existsSync(source)){console.log('No captured report files yet '+domain);process.exit(0)}
const files=[];
function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())scan(p);else if(e.isFile()){const rel=path.relative(source,p).split(path.sep).join('/');
 // With helper: NN-label.png at primary; alternate screenshot includes
 // viewport/motion prefix. Older domain fixtures may prefix 440x956.
 if(rel.startsWith('clips/')||/^(?:.*(?:440x956|440x770|375x812)-(?:no-preference-|reduce-)?)?(?:10[1-9]|1[1-4][0-9]|150)-.*\.png$/.test(rel)||/^captures-.*\.json$/.test(rel)||/^.*(?:animation-observations|geometry|receipts)\.json$/.test(rel))files.push({p,rel,size:fs.statSync(p).size});}}}
scan(source);files.sort((a,b)=>a.rel.localeCompare(b.rel));fs.rmSync(dest,{recursive:true,force:true});
let chunk=1,bytes=0,count=0;const groups=[];
for(const f of files){assert.ok(f.size<=cap,'single screenshot >24MiB '+f.rel);if(bytes&&bytes+f.size>cap){groups.push({chunk,bytes,count});chunk++;bytes=0;count=0;}assert.ok(chunk<=6,'more than 6 chunks; split report rather than drop proof');const target=path.join(dest,String(chunk).padStart(2,'0'),domain,f.rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(f.p,target);count++;bytes+=f.size;}
if(count)groups.push({chunk,bytes,count});console.log('PHASE3_EVIDENCE_CHUNKS',domain,JSON.stringify(groups));
