'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('every real event type and rescue has a distinct illustrated scene',()=>{
 const css=read('visual210-art-scenes.css'),sw=read('service-worker.js'),hash=read('media-hashes.js');
 for(const name of ['merchant','camp','spring','trap','portal','trial','treasure','altar','secret','prisoner']){
  const src='assets/ui/asset-polish/events/'+name+'.webp';
  assert.ok(css.includes(src),name);
  assert.ok(fs.statSync(path.join(root,src)).size>5000,name);
  assert.ok(sw.includes('./'+src),name);assert.ok(hash.includes('"'+src+'"'),name);
 }
 assert.match(css,/\.tb210-rescue-art\s*\{/);
});
test('equipment placeholder replacement applies only to actual empty-state silhouettes',()=>{
 const css=read('visual210-art-scenes.css');
 assert.match(css,/data-tbv210-slot\]:not\(\.is-filled\)>\.tbv210-slot-silhouette/);
 assert.doesNotMatch(css,/\.tb-paper-slot\.is-filled[^\n]*\{/);
 for(const slot of ['weapon','chest','head','legs','hands','amulet','offhand','ring','belt'])assert.ok(css.includes('[data-tbv210-slot="'+slot+'"]'),slot);
 for(const p of ['slots.webp','jewelry.webp']){assert.ok(fs.statSync(path.join(root,'assets/ui/asset-polish',p)).size>2000)}
});
