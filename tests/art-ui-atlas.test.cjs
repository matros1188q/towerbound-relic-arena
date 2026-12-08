'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=process.cwd();
const manifest=JSON.parse(fs.readFileSync(path.join(root,'art/ui-atlas-manifest.json'),'utf8'));
assert.equal(manifest.summary.total,48);
assert.equal(manifest.summary.transparentPng,42);
assert.equal(manifest.summary.opaqueJpg,6);
assert.equal(manifest.assets.length,48);
const css=fs.readFileSync(path.join(root,'art-ui-atlas.css'),'utf8');
const runtime=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const mapped=manifest.cardMappings;
const equipmentFiles=['equipment-greatsword.png','equipment-warhammer.png','equipment-chest-armor.png','equipment-cloak.png','equipment-potion-red.png','equipment-potion-green.png'];
for(const asset of manifest.assets){
 const full=path.join(root,asset.path);
 assert.ok(fs.existsSync(full),'Missing atlas asset: '+asset.path);
 const bytes=fs.readFileSync(full);
 if(asset.alpha){
  assert.equal(asset.path.endsWith('.png'),true,asset.path+' must be PNG');
  assert.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'Invalid PNG signature: '+asset.path);
  const colorType=bytes[25];
  let transparent=colorType===4||colorType===6,offset=8;
  while(!transparent&&offset+12<=bytes.length){
   const size=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8);
   if(type==='tRNS')transparent=true;
   offset+=12+size;
  }
  assert.ok(transparent,'PNG must contain an alpha channel or transparency chunk: '+asset.path);
 }else{
  assert.equal(asset.path.endsWith('.jpg'),true,asset.path+' must remain opaque JPG');
  assert.ok(bytes[0]===0xff&&bytes[1]===0xd8,'Invalid JPEG signature: '+asset.path);
 }
 const url='./'+asset.path;
 assert.ok(sw.includes(url),'Service worker shell missing: '+asset.path);
 if(asset.category==='control'||asset.category==='frame'||asset.category==='map'||asset.category==='equipment')assert.ok(css.includes(url),'Runtime CSS bridge missing: '+asset.path);
}
for(const [id,file] of Object.entries(mapped)){
 assert.ok(runtime.includes('"'+id+'":"'+file+'"'),'Missing specific card-art mapping: '+id);
 assert.ok(fs.existsSync(path.join(root,'art/assets/cards',file)),'Missing mapped card art: '+file);
}
assert.ok(html.includes('./art-ui-atlas.css?v=1'),'Atlas stylesheet is not loaded');
assert.ok(/const CACHE = 'towerbound-v1092'/.test(sw),'PWA cache key was not advanced');
assert.ok(css.includes('tb-create-path-card')&&css.includes('tb-map-node'),'Primary UI atlas integration hooks missing');
for(const file of equipmentFiles)assert.ok(runtime.includes(file),'Equipment mapping missing: '+file);
for(const file of ['status-poison.png','status-bleed.png','status-fire.png','status-weakness.png','status-vulnerability.png','status-armor.png']){
 assert.ok(runtime.includes(file),'Status icon mapping missing: '+file);
 assert.ok(sw.includes('./art/assets/'+file),'Status icon missing from offline shell: '+file);
}
assert.ok(runtime.includes('equipment-potion-red.png'),'Battle potion is not wired to the new equipment sheet art');
assert.ok(/const CACHE = 'towerbound-v1093'/.test(sw),'PWA cache key was not advanced');
console.log('Atlas QA passed: 48 files, 42 transparent PNGs, 6 opaque JPGs, equipment/status runtime mappings and offline cache verified.');
