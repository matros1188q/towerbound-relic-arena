'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
test('inventory presents actual bag items before the existing equipped doll; gear stays accessible',()=>{
 assert.ok(/class="tb-inv-layout">'\+itemsPanel\+heroPanel\+'/.test(read('rpg-rework-ui.js')));
 assert.ok(/const heroPanel='<section class="tb-inv-hero"/.test(read('rpg-rework-ui.js')));
});
test('existing scene images become compact painted heading backdrops, not separate letterboxed slabs',()=>{
 const js=read('visual210-scenes.js'),css=read('visual210-final.css');
 assert.match(js,/tb-tree-toolbar,\.tb-talent-graph-head/);
 assert.match(js,/tb-equipment-heading/);
 assert.match(js,/v210-screen-art-backdrop/);
 assert.match(css,/v210-screen-art-backdrop[^{}]*\{[^}]*object-fit:cover!important/);
});
test('foundation uses a continuous native rim rather than stretched broken vector border slices',()=>{
 const css=read('visual210-foundation.css');
 const rules=css.slice(css.indexOf('/* #1 + #5'),css.indexOf('/* #3 + #6'));
 assert.match(rules,/border-image:none!important/);
 assert.doesNotMatch(rules,/border-image-source:var\(--v210-frame\)/);
 assert.match(rules,/border:1px solid var\(--v210-rim\)/);
});
test('mobile deck accessory is retained beside active selection, and actual XP value is readable',()=>{
 const css=read('visual210-final.css');
 assert.match(css,/\.tb-dk-loadout\.is-equipped:has\(>\.tb210-deck-fan\)/);
 assert.match(css,/\.tb-home-xp-num[^{}]*\{[^}]*font-size:clamp\(8px/);
});
test('gear slot shows item name once, with separate real rarity and slot labels',()=>{
 const ui=read('rpg-rework-ui.js'),start=ui.indexOf('const slotPositions=[[1,1]'),end=ui.indexOf('const heroMarkup=',start),slots=ui.slice(start,end);
 assert.match(slots,/equipmentSlotLabel\(item\)/);
 assert.match(slots,/aria-label="Управление: '\+esc\(itemBagTitle\(item\)\)/);
 assert.doesNotMatch(slots,/<b>'\+\(item\?esc\(itemBagTitle\(item\)\)/);
});
test('deck utility actions remain genuine and share one compact mobile toolbar',()=>{
 const ui=read('rpg-rework-ui.js'),css=read('visual210-final.css');
 assert.ok(ui.includes('class="tb-dk-shortcuts"'),'actual compact tool group');
 assert.match(ui,/tb-training-entry"><button[^>]+data-action="training-open"/);
 assert.match(css,/\.tb-dk-shortcuts\s*\{/);
});
