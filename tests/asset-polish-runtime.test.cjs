'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('known emoji get semantic generated icon, unknown text is escaped and preserved',()=>{
 const {label}=require('../visual210-art-polish.js');
 assert.equal(label('⚔️ 12 <img> & ❄️'),' <span data-tb-art-token="sword" aria-hidden="true"></span> 12 &lt;img&gt; &amp; <span data-tb-art-token="frost" aria-hidden="true"></span>'.trim());
 assert.equal(label('🧙 → "нет"'), '🧙 → &quot;нет&quot;');
 assert.match(label('🔥 💚 🪞 ⚡'),/fire.*heart.*mirror.*lightning/);
});
test('sprite mappings correspond to 16 foundation headers and nine combat designs',()=>{
 const css=read('visual210-art-polish.css');
 for(const name of ['anvil','book','chest','crown','flask','friends','gear','gem','ghost','guild','lock','seal','shield','star','sword','tower']) {
   assert.ok(css.includes('[data-v210-icon="'+name+'"]'),name);
 }
 for(const name of ['blood','poison','frost','fire','heart','curse','mirror','lightning','hammer']) assert.ok(css.includes('[data-tb-art-token="'+name+'"]'),name);
 for(let i=1;i<=5;i++) assert.ok(css.includes('[data-tower-tier="'+i+'"]'));
});
test('new assets are shipped and versioned, no old art overwritten',()=>{
 const index=read('index.html'),sw=read('service-worker.js'),hash=read('media-hashes.js');
 for(const f of ['foundation','combat','tower']){
  const p='assets/ui/asset-polish/'+f+'.webp';
  assert.ok(fs.statSync(path.join(root,p)).size>5000);
  assert.ok(hash.includes('"'+p+'"'));
  assert.ok(sw.includes('./'+p));
 }
 assert.ok(index.indexOf('visual210-art-polish.js')<index.indexOf('rpg-rework-ui.js?v='));
 assert.ok(index.includes('visual210-art-polish.css?v=1'));
 const ui=read('rpg-rework-ui.js');
 assert.ok(ui.includes('artPolishLabel(intent)'));
 assert.ok(ui.includes('artPolishLabel(weaknessIcon)'));
 assert.ok(ui.includes('aria-label="'+ "'+esc(intentDetails)"));
});
