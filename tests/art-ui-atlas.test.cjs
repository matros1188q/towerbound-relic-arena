'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=process.cwd();
const manifest=JSON.parse(fs.readFileSync(path.join(root,'art/ui-atlas-manifest.json'),'utf8'));
assert.equal(manifest.summary.total,59);
assert.equal(manifest.summary.transparentPng,53);
assert.equal(manifest.summary.opaqueJpg,6);
assert.equal(manifest.assets.length,59);
const css=fs.readFileSync(path.join(root,'art-ui-atlas.css'),'utf8');
const runtime=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const mapped=manifest.cardMappings;
const equipmentFiles=['equipment-potion-red.png','equipment-potion-green.png'];
const supplementalFiles=["art/assets/ui/frames/frame-flourish-left.png","art/assets/ui/frames/frame-scroll-bar.png","art/assets/ui/frames/frame-cylinder-left.png","art/assets/ui/frames/frame-divider-chain.png","art/assets/ui/frames/frame-curl-left.png","art/assets/ui/frames/frame-curl-right.png","art/assets/ui/map/map-curved-path.png","art/assets/ui/map/map-road-glow.png","art/assets/ui/map/map-node-oval.png","art/assets/ui/controls/control-chevron-up.png","art/assets/ui/controls/control-lock-closed.png"];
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
 if(asset.category==='control'||asset.category==='frame'||asset.category==='map'||asset.category==='equipment'||asset.category==='frame'||asset.category==='control')assert.ok(css.includes(url),'Runtime CSS bridge missing: '+asset.path);
}
for(const [id,file] of Object.entries(mapped)){
 assert.ok(runtime.includes('"'+id+'":"'+file+'"'),'Missing specific card-art mapping: '+id);
 assert.ok(fs.existsSync(path.join(root,'art/assets/cards',file)),'Missing mapped card art: '+file);
}
assert.ok(html.includes('./art-ui-atlas.css?v=2'),'Atlas stylesheet is not loaded');
const cacheVersion=Number((sw.match(/const CACHE = 'towerbound-v(\d+)'/)||[])[1]);
assert.ok(Number.isInteger(cacheVersion)&&cacheVersion>=1095,'PWA cache key was not advanced');
assert.ok(css.includes('tb-create-path-card')&&css.includes('tb-map-node'),'Primary UI atlas integration hooks missing');
assert.ok(css.includes('.tb-expedition-overlay .tb-expedition-book')&&css.includes('.tb-expedition-overlay .tb-expedition-node'),'Body-mounted expedition overlay must receive its atlas panel and node art');
for(const file of equipmentFiles)assert.ok(runtime.includes(file),'Equipment mapping missing: '+file);
assert.ok(runtime.includes('const EQUIPMENT_ART_ROOT="./assets/equipment-art/"'),'Class and rarity equipment PNG pack is active');
assert.ok(runtime.includes('const EQUIPMENT_ART_CLASS_FILES=Object.freeze'),'Equipment art availability is class-specific');
assert.ok(runtime.includes('const EQUIPMENT_ART_RARITY=Object.freeze'),'Equipment art is mapped by rarity');
for(const file of ['status-poison.png','status-bleed.png','status-fire.png','status-weakness.png','status-vulnerability.png','status-defense.png']){
 assert.ok(runtime.includes(file),'Status icon mapping missing: '+file);
 if(['status-poison.png','status-bleed.png'].includes(file)){
  assert.ok(sw.includes('./assets/atlases/combat-status.webp'),'active poison/bleed atlas must be precached for offline combat');
  assert.ok(fs.existsSync(path.join(root,'assets/atlases/combat-status.webp')),'active status atlas must be packaged');
  assert.ok(runtime.includes('const atlasIcon=({poison:"poison",bleed:"bleed"})[key]')&&runtime.includes('data-atlas-fallback="./art/assets/'),'active runtime uses atlas with original fallback');
  const media=fs.readFileSync(path.join(root,'media-hashes.js'),'utf8');
  assert.ok(media.includes('"art/assets/'+file+'"'),'original fallback remains in verified lazy media cache');
 }else assert.ok(sw.includes('./art/assets/'+file),'Status icon missing from offline shell: '+file);
}
assert.ok(runtime.includes('shield:["status-defense.png","Барьер"]'),'barrier chooses approved defense art rather than crossed blades');
assert.ok(runtime.includes('equipment-potion-red.png'),'Battle potion is not wired to the new equipment sheet art');

for(const file of supplementalFiles)assert.ok(sw.includes('./'+file),'Service worker shell missing supplemental atlas asset: '+file);
console.log('Atlas QA passed: 59 files, 53 transparent PNGs, 6 opaque JPGs, supplemental atlas, runtime mappings and offline cache verified.');
