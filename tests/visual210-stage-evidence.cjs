'use strict';
// Native screenshot report transfer: 24 MiB raw cap per archive chunk.
// Preserve actual image bytes, clip metadata and exact relative domain paths.
// Non-primary regression screenshots remain in ordinary diagnostic artifact.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const domains=new Set(['foundation','creation','map','arena','cards']),domain=process.argv[2];
assert.ok(domains.has(domain),'expected report domain');
const source=path.resolve('artifacts/visual210',domain),dest=path.resolve('artifacts/visual210-evidence',domain),cap=24*1024*1024;
if(!fs.existsSync(source)){console.log('No captured report files yet for '+domain);process.exit(0);}
const files=[];
function scan(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){
 const p=path.join(d,e.name);
 if(e.isDirectory())scan(p);
 else if(e.isFile()){
  const rel=path.relative(source,p).split(path.sep).join('/');
  if(rel.startsWith('clips/')||rel.includes('440x956')||/^(?:arena-depth|arena-threat|rarities|class-).*\.(?:png|json)$/.test(rel))files.push({p,rel,size:fs.statSync(p).size});
 }
}}
scan(source);files.sort((a,b)=>a.rel.localeCompare(b.rel));
fs.rmSync(dest,{recursive:true,force:true});
let chunk=1,bytes=0,count=0;const chunks=[];
for(const f of files){
 assert.ok(f.size<=cap,'single evidence file too large '+f.rel);
 if(bytes&&bytes+f.size>cap){chunks.push({chunk,bytes,count});chunk++;bytes=0;count=0;}
 assert.ok(chunk<=6,'report exceeds six archive chunks; increase split jobs instead of dropping evidence');
 const output=path.join(dest,String(chunk).padStart(2,'0'),domain,f.rel);
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.copyFileSync(f.p,output);
 count++;bytes+=f.size;
}
if(count)chunks.push({chunk,bytes,count});
console.log('VISUAL210_EVIDENCE_CHUNKS',domain,JSON.stringify(chunks));
