'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('map battle capsule keeps existing art but removes both competing rectangular decorations',()=>{
 const css=read('marked-map-fix.css');
 assert.match(css,/\.tb-home-start-button::before[\s\S]*?\.tb-home-start-button::after[\s\S]*?content:none!important/);
 assert.match(css,/\.tb-home-start-button:focus-visible/);
 assert.match(css,/\.tb-home-start-button\{[\s\S]*?box-shadow:none!important/);
});
test('existing avatar painting and five realistic tower stages replace primitive decorations',()=>{
 const css=read('marked-map-fix.css');
 assert.match(css,/avatar-ring\.png/);assert.match(css,/tb-home-profile-copy > b\[data-tbv2132-emblem\]::before/);
 assert.match(css,/tb-home-sub > \.tbv2134-medal/);
 assert.match(css,/asset-polish\/tower-cutout\.webp/);
 for(let i=1;i<=5;i++)assert.ok(css.includes('data-tb210-cinema-chapter="'+i+'"'));
 assert.match(css,/v210-tower-model \.tb-art-tower-portrait\{display:none!important/);
 assert.match(css,/v210-tower-model progress/);
});
