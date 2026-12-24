'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),css=fs.readFileSync(path.join(root,'marked-roster-fix.css'),'utf8');
const classes={assassin:'assassin',bishop:'bishop',dragonkin:'dragoon',destroyer:'destroyer',elemental:'elementalist',duelist:'duelist',shaman:'shaman'};
for(const [id,file] of Object.entries(classes)){
 assert.ok(css.includes('[data-tbv2132-emblem="'+id+'"]')&&css.includes('icon_class_'+file+'.png'),id+' genuine class raster');
 const asset=fs.readFileSync(path.join(root,'assets/ui/hero-select/icon_class_'+file+'.png'));
 assert.equal(asset.subarray(1,4).toString(),'PNG');
}
assert.match(css,/\.tb-selected-hero-branch\.is-badge>\.tbv2134-medal\s*\{[^}]*display:none!important/);
assert.match(css,/\.tb-selected-hero-stats>div:nth-child\(2\)>svg\s*\{[^}]*display:none!important/);
assert.ok(css.includes('asset-polish/tower-cutout.webp')&&css.includes('asset-polish/social.webp'));
assert.ok(!css.includes('tbGlobalBottomNav')&&!css.includes('tb-sheet-tabs'),'only roster, not navigation');
for(const rule of css.replace(/\/\*[\s\S]*?\*\//g,'').split('}').map(x=>x.trim()).filter(Boolean))assert.ok(rule.includes('[data-screen="characters"]'),rule);
console.log('PASS: roster-only raster classes, specialization deduplication, tower and empty slot art.');
