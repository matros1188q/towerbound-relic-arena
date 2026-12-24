'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
test('shop section headings disable only the obstructing shelf and divider layers',()=>{
 const css=read('marked-shop-fix.css');
 assert.match(css,/\.tb-shop-group-heading::before\s*\{[^}]*content\s*:\s*none!important/);
 assert.match(css,/\.tb-shop-group-heading h3::after\s*\{[^}]*content\s*:\s*none!important/);
 assert.match(css,/\.tb-shop-group-heading\[data-v210-material\]\s*\{[^}]*border-image\s*:\s*none!important/);
 assert.doesNotMatch(css,/tbGlobalBottomNav|data-nav-tab/);
});
test('all 14 known actual potion variants point to distinct raster illustrations, bag and shop share the resolver',()=>{
 const w={};w.window=w;vm.runInNewContext(read('visual210-rewards.js'),w);
 const a=w.TowerboundVisual210Rewards,ids=['heal_10','heal_25','heal_35','heal_50','xp_10','xp_20','xp_50','xp_100','drop_20','drop_50','drop_75','drop_100','antidote','pvp_xp_potion'];
 const paths=ids.map(id=>a.potionArt(id));
 assert.equal(new Set(paths).size,14);
 for(const p of paths){
  assert.match(p,/^\.\/assets\/ui\/visual210\/rewards\/potion-[\w-]+\.webp$/);
  const bytes=fs.readFileSync(path.join(root,p));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 }
 assert.equal(a.potionItemArt({type:'healing_potion',healFraction:.1}),a.potionArt('heal_10'));
 assert.equal(a.potionItemArt({type:'healing_potion',healFraction:.25}),a.potionArt('heal_25'));
 assert.equal(a.potionItemArt({type:'equipment',id:'heal_10',stats:{attack:2}}),null);
 assert.equal(a.potionArt('unknown'),null);
});
