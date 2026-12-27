'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('rpg-rework-ui.js','utf8'),start=src.indexOf('function enhancementStoneSlot('),end=src.indexOf('function newSemanticItemArtPath(',start);
assert.ok(start>=0&&end>start);
const c={NEW_ITEM_ART_ROOT:'./assets/item-art/',esc:String};vm.createContext(c);vm.runInContext(src.slice(start,end),c);
const types=require('../configs/balance/equipment.json').stone_types;
for(const t of types)for(let level=1;level<=5;level++){
 const item={type:'enhancement_stone',stoneType:t,level},p=c.enhancementStoneArtPath(item),html=c.enhancementStoneArtwork(item);
 assert.ok(fs.existsSync(p),p+' exists');assert.ok(p.includes(t.slot==='weapon'?(level>=3?'red_crystal':'ruby'):(level>=3?'blue_crystal':'sapphire')),t.id+' level '+level);
 assert.match(html,new RegExp('data-level="'+level+'"'));assert.ok(html.includes(p));assert.ok(html.includes(t.slot==='weapon'?'ico-attack':'ico-defense'));
 assert.deepEqual(c.enhancementStoneArtPath({...item,stoneType:undefined,stone_type:{id:t.id}}),p,'legacy snake case and canonical id fallback');
}
assert.ok(c.enhancementStoneArtPath({type:'enhancement_stone',level:1}).includes('violet_crystal'),'untyped stone never pretends to be armor');
console.log('PASS '+types.length*5+' canonical stone-level combinations, legacy aliases, exact approved asset paths and neutral fallback');
