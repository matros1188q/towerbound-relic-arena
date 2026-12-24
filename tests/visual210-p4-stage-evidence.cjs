'use strict';
// Preserve actual PNG bytes; sample distinct capture frames evenly to bound
// reports, never synthesize frames or substitute absent results.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [source,dest,prefix]=process.argv.slice(2);const cap=24*1024*1024;
const all=[];function scan(dir){if(!fs.existsSync(dir))return;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())scan(p);else if(e.isFile()&&e.name.endsWith('.png')){const rel=path.relative(source,p).split(path.sep).join('/');if(!rel.includes('failure-'))all.push({p,rel,size:fs.statSync(p).size})}}}scan(source);
const clips=new Map(),files=[];for(const f of all){if(f.rel.includes('clips/')&&/frame-.*\.png$/.test(f.rel)){const k=path.dirname(f.rel);if(!clips.has(k))clips.set(k,[]);clips.get(k).push(f)}else files.push(f);}
for(const arr of clips.values()){arr.sort((a,b)=>a.rel.localeCompare(b.rel));const unique=[],seen=new Set();for(const f of arr){const h=crypto.createHash('sha256').update(fs.readFileSync(f.p)).digest('hex');if(!seen.has(h)){seen.add(h);unique.push(f)}}const indices=[0,Math.floor((unique.length-1)/2),unique.length-1];for(const i of new Set(indices))if(unique[i])files.push(unique[i]);}
let chunk=1,bytes=0;for(const f of files.sort((a,b)=>a.rel.localeCompare(b.rel))){if(f.size>cap)throw Error('oversize '+f.rel);if(bytes+f.size>cap){chunk++;bytes=0;}const target=path.join(dest,String(chunk).padStart(2,'0'),prefix,f.rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(f.p,target);bytes+=f.size;}console.log('NATIVE EVIDENCE',files.length,chunk);
