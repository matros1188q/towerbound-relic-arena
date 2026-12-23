'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.join(__dirname,".."),read=n=>fs.readFileSync(path.join(root,n),'utf8'),mod=n=>require(path.join(root,n));
const synergy=mod('deck-synergy.js'),combos=mod('combat-combos.js'),source=read('rpg-rework-ui.js');
const ctx={window:{TowerboundCardExpansion:mod('cards-expansion.js'),TowerboundBattleModCards:mod('cards-battle-mods.js'),TowerboundDeckSynergy:synergy}};vm.createContext(ctx);
vm.runInContext(source.slice(source.indexOf(' const CARD_DATABASE_BASE='),source.indexOf(' const ART_MAPPING='))+';this.cards=CARD_DATABASE;',ctx);
const db=ctx.cards,copy=v=>JSON.parse(JSON.stringify(v));
function analyze(ids,catalog=db,options={}){assert.equal(typeof synergy.analyzeDeck,'function','missing pure deck analysis');return synergy.analyzeDeck(ids,catalog,options)}
test('real base catalog: cost average excludes X, includes zero, uses copies and overlapping effect categories',()=>{
 const ids=['strike','strike','dash','x_barrage','defend','focus','bleed_x_armed','bleed_x_scaler','bleed_x_multi','unknown','curse_wound'];
 const prior=JSON.stringify([ids,db]),a=analyze(ids,db,{classId:'assassin',branch:'bleed'});assert.equal(JSON.stringify([ids,db]),prior);assert.equal(a.total,11);assert.equal(a.playable,9);assert.equal(a.unknownCount,1);assert.equal(a.invalidCount,1);assert.equal(a.fixedCount,8);assert.equal(a.xCount,1);assert.equal(a.averageCost,1);assert.deepEqual(a.costBuckets,{'0':1,'1':6,'2':1,'3+':0});
 assert.equal(a.damageCards,6);assert.equal(a.blockCards,3);assert.equal(a.drawCards,2);assert.equal(a.attackKind,6);assert.equal(a.defenseKind,2);assert.equal(a.skillKind,1);assert.ok(a.conditionalDamageCards>=2);assert.ok(!('damageTotal' in a),'do not claim fabricated sum of realized damage');
});
test('X-only or empty analysis reports null average, never treats X/unknown as free',()=>{
 for(const ids of [[],['x_barrage','vengeance_x'],['unknown'],['curse_wound']]){const a=analyze(ids);assert.equal(a.averageCost,null);assert.equal(a.fixedCount,0);assert.equal(a.costBuckets['0'],0);}
 const a=analyze(['dash']);assert.equal(a.averageCost,0);assert.equal(a.fixedCount,1);assert.equal(a.costBuckets['0'],1);
});
test('tags use exact live synergy thresholds and count two copies of same canonical ID',()=>{
 const ids=['poison_x_atk1','poison_x_atk1','poison_x_apply'];const a=analyze(ids,db,{classId:'assassin',branch:'poison'});const expected=synergy.summary({deck:ids.map(id=>({...db[id]}))}).find(t=>t.id==='poison');const actual=a.synergies.find(t=>t.id==='poison');assert.equal(actual.count,3);assert.equal(actual.tier,1);assert.equal(actual.next,6);assert.equal(actual.count,expected.count);assert.equal(actual.tier,expected.tier);assert.equal(a.branchCombo.name,combos.SIGNATURES.poison.name);assert.equal(a.branchCombo.text,combos.SIGNATURES.poison.text);
});
test('real combo classification differs from card.type, malformed price unknown and foreign card excluded',()=>{
 const catalog={hybrid:{id:'hybrid',classId:'assassin',type:'skill',cost:2,effects:{damage:3,block:5,draw:1}},blockAttack:{id:'blockAttack',type:'attack',cost:0,effects:{block:6}},dynamic:{id:'dynamic',type:'skill',cost:1,effects:{damagePerCardPlayed:4}},bad:{id:'bad',type:'skill',cost:'invalid',effects:{}},foreign:{id:'foreign',class_id:'bishop',type:'attack',cost:1,effects:{damage:3}},curse:{id:'curse',type:'curse',cost:0,effects:{unplayable:true}},x:{id:'x',isXCost:true,cost:0,type:'attack',effects:{damagePerEnergy:5}}};
 const a=analyze(Object.keys(catalog),catalog,{classId:'assassin'});assert.equal(a.total,7);assert.equal(a.playable,5);assert.equal(a.invalidCount,2);assert.equal(a.unknownCostCount,1);assert.equal(a.xCount,1);assert.equal(a.fixedCount,3);assert.equal(a.averageCost,1);assert.equal(a.damageCards,3);assert.equal(a.blockCards,2);assert.equal(a.drawCards,1);assert.equal(a.attackKind,2);assert.equal(a.defenseKind,1);assert.equal(a.skillKind,2);
});
test('all 617 production cards deterministic, fixed and X counts consistent, canonical definitions remain unchanged',()=>{
 const ids=Object.keys(db),prior=JSON.stringify(db),a=analyze(ids),b=analyze(ids);assert.deepEqual(copy(a),copy(b));assert.equal(JSON.stringify(db),prior);assert.equal(a.total,ids.length);assert.equal(a.xCount,ids.filter(id=>db[id].costX||db[id].isXCost).length);assert.equal(a.fixedCount+a.xCount+a.unknownCostCount,a.playable);assert.equal(a.attackKind+a.defenseKind+a.skillKind,a.playable);assert.ok(a.averageCost>=0&&a.averageCost<=3);
});

test('locked canonical cards omitted when ownership snapshot supplied, no effects leak into aggregates',()=>{const ids=['strike','x_barrage','defend'];const owned=new Set(['strike','defend']);const a=analyze(ids,db,{classId:'assassin',owned});assert.equal(a.playable,2);assert.equal(a.invalidCount,1);assert.equal(a.xCount,0);assert.equal(a.damageCards,1);assert.equal(a.averageCost,1);assert.equal(owned.size,2);});
