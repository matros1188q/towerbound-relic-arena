'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'), scope={window:{}};
for(const f of ['lira-voice-manifest.js','lira-chat-voice-manifest.js'])vm.runInNewContext(fs.readFileSync(path.join(ROOT,f),'utf8'),scope);
const manifest={...scope.window.TowerboundVoiceManifest.lines,...scope.window.TowerboundLiraChatVoiceManifest.lines};
const seen=new Set();let totalBytes=0,maxBucket=0;
for(const key of '0123456789abcdef'){
 const raw=fs.readFileSync(path.join(ROOT,'assets/voice/lira','visemes-'+key+'.json'),'utf8');totalBytes+=Buffer.byteLength(raw);maxBucket=Math.max(maxBucket,Buffer.byteLength(raw));
 const data=JSON.parse(raw);
 for(const [id,v] of Object.entries(data)){
  assert(manifest[id],id+' exists in original recording manifest');
  assert(!seen.has(id),id+' appears in only one hash bucket');seen.add(id);
  assert.equal(v[0],manifest[id].sha256.slice(0,12));assert.equal(v[3],'mfa-ru-v2');assert.equal(v[0][0],key);
  assert(Array.isArray(v[1])&&v[1].length>0);
  assert(Number.isInteger(v[2])&&v[2]>0);
  let last=-1;
  for(const [t,shape]of v[1]){assert(Number.isInteger(t)&&t>=last&&t<v[2]);assert(/^[A-IX]$/.test(shape));last=t;}
 }
}
assert.equal(seen.size,Object.keys(manifest).length,'all original recorded dialogue clips covered');
assert(maxBucket<60000,'a lazy bucket stays bounded');assert(!fs.readFileSync(path.join(ROOT,'index.html'),'utf8').includes('lira-visemes.js'),'full-corpus checkpoint is not an eager script');
console.log('Lira cues:',seen.size,'recordings',totalBytes,'bytes across 16 lazy buckets; max',maxBucket,'bytes');