'use strict';
const fs=require('node:fs');
const ui=fs.readFileSync('rpg-rework-ui.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('card-codex.css','utf8');
for(const [source,needle,label] of [
 [ui,'tb-deck-hub','card library root'],
 [ui,'tb-dk-grid','card library grid'],
 [ui,'tb-dk-card','card library entries'],
 [ui,'tb-dk-detail-card','card artwork frame'],
 [html,'card-codex.css?v=1','stylesheet link'],
 [css,'tb-codex-art','card art styling'],
 [css,'@media(max-width:380px)','small-screen layout']
]) if(!source.includes(needle)) throw new Error(label+' missing');
if(ui.includes('tb-equipment-screen tb-codex-collection-page')) throw new Error('equipment screen incorrectly inherits card library styling');
if(ui.includes('tb-card-codex-redesign-v1')) throw new Error('Legacy codex override remains');
console.log('Card library and equipment styling boundary checks passed.');
