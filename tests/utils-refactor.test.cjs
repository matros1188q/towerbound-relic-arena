'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const main={value:42};
const document={
 querySelector(selector){return selector==='main'?main:null;},
 querySelectorAll(){return[main];},
 getElementById(){return null;},
 createElement(tag){return{tagName:tag,classList:{add(){},remove(){}},setAttribute(){},append(){},textContent:'',className:''};},
 body:{append(){}}
};
const window={};
const context={window,document,localStorage:{getItem(){return null;},setItem(){},removeItem(){}},setTimeout(){return 1;},clearTimeout(){},console};
vm.runInNewContext(read('utils.js'),context,{filename:'utils.js'});
const utils=window.TBUtils;
assert.ok(utils,'shared helpers are registered on window');
assert.equal(utils.$('main'),main,'$ uses querySelector');
assert.equal(utils.$$('main')[0],main,'$$ returns an array of querySelectorAll results');
assert.equal(utils.esc('<a title="x">&'), '&lt;a title=&quot;x&quot;&gt;&amp;','esc encodes HTML metacharacters');
assert.equal(utils.clamp(14,0,10),10,'clamp caps the upper bound');
assert.equal(utils.clamp(-2,0,10),0,'clamp caps the lower bound');
assert.equal(utils.clamp('invalid',2,10),2,'clamp uses a finite lower-bound fallback');
assert.equal(typeof utils.notify,'function','notify is exported');
for(const [file,needle,label] of [
 ['rpg-rework-ui.js','const esc=window.TBUtils.esc','RPG renderer uses shared HTML escaping'],
 ['towerbound-cloud.js','const $=window.TBUtils.$','cloud module uses shared selector'],
 ['towerbound-online.js','const {clamp} = window.TBUtils','online module uses shared clamp'],
 ['juice-pwa.js','const $=window.TBUtils.$','PWA module uses shared selector'],
 ['social-endgame.js','const { $, esc, notify:sharedNotify }=window.TBUtils','social module uses shared helpers'],
 ['progression-24.js','const { $, esc, notify:sharedNotify }=window.TBUtils','progression module uses shared helpers'],
 ['endgame-systems.js','const { $, esc, notify:sharedNotify }=window.TBUtils','endgame module uses shared helpers']
])assert.ok(read(file).includes(needle),label);
const online=read('towerbound-online.js');
assert.ok(online.includes('const candidates=Array.isArray(data)?data:[];'),'Supabase results are consumed without a second in-memory filter');
assert.ok(!online.includes('const candidates=(data||[]).filter('),'redundant ghost filtering is gone');
const page=read('index.html'),sw=read('service-worker.js');
assert.ok(page.includes('./utils.js?v=1'),'HTML loads utils');
assert.ok(sw.includes('./utils.js?v=1'),'service worker precaches utils');
assert.match(sw,/towerbound-v889/,'PWA cache is invalidated for the refactor');
console.log('UTILS / ONLINE REFACTOR PASS: shared helpers are exported and consumed; ghost rows are filtered once in Supabase.');
