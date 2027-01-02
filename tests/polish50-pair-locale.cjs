'use strict';
const assert=require('node:assert/strict');
const api=require('../deck-pair-synergy.js');
const make=(id,name,effects,extra={})=>({id,name,rarity:'common',cost:1,classId:'common',type:'skill',effects,...extra});
const hit={damage:5},block={block:5};
const cases=[
 ['poison-damage',{poison:2},{damagePerPoison:1.5}],['bleed-damage',{bleed:2},{damagePerBleed:2}],['bleed-heal',{bleed:2},{healPerBleed:1.5}],
 ['poison-bleed',{poison:2},{conditionalBleed:3}],['block-damage',block,{damage:5,bonusDamageIfBlock:2}],['next-hit',{nextAttackDamage:4},hit],
 ['vulnerable',{vulnerable:2},hit],['fury',{fury:2},hit],['spell-power',{spellPower:2},{damage:5,damageType:'dark'}],['strength',{strength:2},hit],['dexterity',{dexterity:2},block],
 ['energy-x',{energy:2},{damagePerEnergy:1.5},{},{costX:true}],['energy-support',{energy:2},hit,{},{cost:2}],['discount',{nextCardCostReduction:1},hit],['energy-draw',{energy:2},{draw:2}],
 ['played-count',{draw:1},{damagePerCardPlayed:1.5},{cost:0}],['counter',block,hit],['counter',block,hit,{}, {},'bishop',''],['counter',block,hit,{}, {},'duelist','sword_shield'],['counter',block,hit,{}, {},'elemental','earth'],
 ['brace',{weak:2},block],['brace',{weak:2},block,{}, {},'dragonkin','ice_dragon'],
 ['wounds-setup',{poison:2},{bleed:2}],['wounds',{poison:2,bleed:2},hit],['dual-rhythm',hit,hit,{}, {},'duelist','dual_swords'],
 ['charged-shield',block,hit,{}, {},'destroyer','wand_shield'],['exorcism',{weak:2},hit,{}, {},'bishop','exorcism'],['sprout',{poison:2},block,{}, {},'shaman','nature'],
 ['epidemic',{poison:3},{poison:2},{}, {},'assassin','poison'],['charges',hit,hit,{},{finisher:true},'duelist','rapier'],['faith',block,hit,{}, {},'bishop','healing'],
 ['magic-charge',block,{damage:5,damageType:'dark'}, {}, {},'elemental','darkness'],['rage',{fury:1},hit,{}, {},'destroyer','fists']
];
const numbers=s=>[...s.matchAll(/\d+(?:[.,]\d+)?%?/g)].map(m=>m[0].replace(',','.')).sort();
const en={getLanguage:()=>'en',card:c=>({...c,name:c.id==='a'?'Alpha':'Beta'})},ru={getLanguage:()=>'ru',card:c=>c};
const seen=new Set(),variants=[];
for(const [id,A,B,aExtra={},bExtra={},cls='assassin',branch=''] of cases){
 const a=make('a','Первая',A,aExtra),b=make('b','Вторая',B,bExtra),db={a,b},owned=new Set(['a','b']);
 const current=api.forCard(b,['a'],db,owned,cls,branch),row=current.pairs[0]?.relations.find(r=>r.id===id&&r.first==='a'&&r.second==='b');
 assert(row,'Actual canonical relation must exist: '+id+' / '+cls+' / '+branch);
 const original=JSON.stringify(current),translated=api.localizedRelation(row,db,en);
 assert(!/[А-Яа-яЁё]/.test(translated),id+' untranslated: '+translated);
 assert(translated.startsWith('«Alpha» → «Beta»: '),id+' canonical names');
 assert.deepEqual(numbers(translated),numbers(row.text),id+' numeric invariant');
 assert.equal(api.localizedRelation(row,db,ru),row.text,id+' RU byte invariant');
 assert.equal(JSON.stringify(current),original,id+' no relation mutation');
 assert.equal(api.localizedRelation({...row,id:'future-id'},db,en),row.text,'unknown rule fallback');
 assert.equal(api.localizedRelation({...row,text:row.text+' unknown'},db,en),row.text+' unknown','unknown exact template fallback');
 seen.add(id);variants.push([id,cls,branch]);
}
assert.equal(seen.size,29);assert.equal(variants.length,33);
for(const [id,cat] of Object.entries(api.categories)){assert.deepEqual(api.localizedCategory(id,'ru'),cat);assert(!/[А-Яа-яЁё]/.test(JSON.stringify(api.localizedCategory(id,'en'))));}
console.log('PASS 29 canonical pair relation IDs, 33 exact variants, category and fallback, numeric/identity invariants');
