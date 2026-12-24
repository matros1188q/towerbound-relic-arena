'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const cwd=process.env.TB_ROOT||path.resolve(__dirname,'..');
const adjacent=path.join(__dirname,'../arena-visual-reference-pass.css');
const css=fs.readFileSync(fs.existsSync(adjacent)?adjacent:path.join(cwd,'arena-visual-reference-pass.css'),'utf8');
test('mobile normal enemy portrait is bounded by own width and can shrink to actual HUD content',()=>{
 const rule=css.match(/\.new-enemies-side:not\(\.tb-summon-arc\)>\.new-enemy-item>\.new-enemy-img\{([\s\S]*?)\}/);
 assert.ok(rule);
 for(const p of [/width:100%!important/,/max-width:100%!important/,/min-height:0!important/,/flex:0 1 auto!important/,/max-height:calc\(100% - 65px\)!important/,/object-fit:contain!important/,/object-position:center bottom!important/,/pointer-events:none!important/])assert.match(rule[1],p);
 assert.match(css,/\.new-enemies-side:not\(\.tb-summon-arc\)>\.new-enemy-item\{[^}]*padding-top:4px!important/);
 assert.match(css,/\.new-enemy-item:only-child>\.new-enemy-img\{width:100%!important;\}/);
 assert.match(css,/\.new-enemies-side:not\(\.tb-summon-arc\)>\.new-enemy-item>\.new-enemy-hp-bar\{\s*min-width:0!important/);
 assert.doesNotMatch(rule[1],/transform|clip-path|filter:|background|overflow:hidden/);
});
