'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.join(__dirname,'..');
const source=fs.readFileSync(process.env.TB_LEGEND_SOURCE||path.join(root,'animations-v1.js'),'utf8');
const css=fs.readFileSync(process.env.TB_LEGEND_CSS||path.join(root,'visual210-rewards.css'),'utf8');
const body=source.slice(source.indexOf('function victory(){'),source.indexOf('/* ---- 2. Refine feedback'));
test('legacy rarity effects defer to actual phase2 row metadata, not localized name inference',()=>{
 const ov={dataset:{},classList:{add(){},contains:()=>false}},row=actual=>({hasAttribute:s=>actual&&s==='data-v210-loot-rarity',textContent:'Легендарная экипировка',style:{setProperty(){}},dataset:{}}),modern=row(true),old=row(false),timers=[];
 vm.runInNewContext(body+'\nvictory();',{reduce:false,$:s=>s==='.tb-victory-overlay'?ov:null,$$:s=>s==='.tb-victory-loot li'?[modern,old]:[],setTimeout:(fn,ms)=>timers.push(ms)});
 assert.equal(modern.dataset.tbxR,undefined);assert.equal(old.dataset.tbxR,'legendary');assert.deepEqual(timers,[1120,700]);
});
test('phase2 rows override legacy important legendary animation and reduced rows stay visible',()=>{
 const row=css.match(/html body \.tb-victory-overlay \.tb-victory-loot>li\[data-v210-loot-rarity\]\{([^}]+)\}/)[1];assert.match(row,/animation:tb210-reward-row [^;]+!important/);assert.match(row,/animation-delay:calc\(var\(--v210-row,0\)\*70ms\)!important/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)[\s\S]+li\[data-v210-loot-rarity\]\{opacity:1!important;transform:none!important;\}/);
});
