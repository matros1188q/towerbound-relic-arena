'use strict';
// This stylesheet may not contain a declaration active on phones/touch screens.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),postcss=require('postcss');
const root=path.resolve(__dirname,'..'),css=fs.readFileSync(path.join(root,'desktop-adaptive.css'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const guarded=q=>/min-width:\s*900px/.test(q)&&/hover:\s*hover/.test(q)&&/pointer:\s*fine/.test(q);
let count=0;postcss.parse(css).walkDecls(decl=>{let p=decl.parent,ok=false;while(p){if(p.type==='atrule'&&p.name==='media'&&guarded(p.params))ok=true;p=p.parent;}assert.ok(ok,'Desktop declaration outside fine-pointer media guard: '+decl.prop);count++});
assert.ok(count>0);const link=html.match(/<link[^>]*href="(\.\/desktop-adaptive\.css\?v=\d+)"[^>]*media="([^"]+)"[^>]*>/);
assert.ok(link&&guarded(link[2]),'Desktop stylesheet also guarded at link boundary');
assert.ok(sw.includes(link[1]),'exact desktop stylesheet cached');
assert.ok(html.indexOf(link[0])>html.lastIndexOf('combat-reference-layout.css'),'desktop layer follows current ordinary layout');
console.log(count,'desktop declarations, double guarded; mobile/touch layout excluded.');
