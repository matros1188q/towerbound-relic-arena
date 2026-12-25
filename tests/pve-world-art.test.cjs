'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const World=require('../pve-world-art.js'),P=require('../pve-perspective.js');
const all=Array.from({length:50},(_,i)=>World.profile('assets/arenas/vault-'+String(i+1).padStart(2,'0')+'.webp'));
assert.deepEqual(all.map(p=>p.id),Array.from({length:50},(_,i)=>i+1));
assert(all.every(p=>p.zoom>=108&&p.zoom<=148&&p.sourceHorizon>.6&&p.sourceHorizon<.8&&/^#[a-f0-9]{6}$/i.test(p.rim)));
assert(World.scaleEnemy({mobId:'ash-imp'})<World.scaleEnemy({type:'boss'}));
assert.equal(World.scaleEnemy({mobId:'rune-golem'}),100);
for(const [cls,branches] of Object.entries({assassin:['bleed','poison','execution'],bishop:['buffs','exorcism','healing'],dragonkin:['black_dragon','fire_dragon','ice_dragon'],destroyer:['fists','greatsword','wand_shield'],duelist:['dual_swords','rapier','sword_shield'],elemental:['darkness','earth','water'],shaman:['dark_gods','nature','spirits']}))for(const gender of ['male','female'])for(const branch of branches){
 const src=P.rearArt({classId:cls,gender,branch});assert.match(src,new RegExp(gender+'-'+cls+'-'+branch+'\\.webp$'));assert(fs.existsSync(path.resolve(__dirname,'..',src)));
}
assert.equal(P.rearArt({classId:'assassin',gender:'female'}),'./assets/characters/rear/female-assassin.webp');
assert.equal(P.rearArt({classId:'shaman'}),'./assets/characters/rear/male-shaman.webp');
assert.equal(Object.keys(P.SPECIALIZED).length,42);
assert.equal(Object.keys(World.foregroundArt).length,6);
for(const src of Object.values(World.foregroundArt))assert(fs.existsSync(path.resolve(__dirname,'..',src)));
console.log('50 existing arena profiles, scaled monsters and 42 approved specialized character assets and six original environment sprites PASS');
