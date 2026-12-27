'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
function setup(random=()=>.5){
 const e=createEngine(structuredClone(balance),{random,now:()=>1700000000000});e.createCharacter('QA','assassin');const c=e.state.characters[0];
 c.silver=100000;e.state.account.diamonds=1000;return{e,c};
}
test('Purchased 10/25/35/50% selected potions heal their own amount and cooldown/rejected stacks consume nothing',()=>{
 for(const fraction of [.1,.25,.35,.5]){
  const {e,c}=setup(),store=fraction<=.25?'silver':'diamond';
  e.purchase(c.id,store,'heal_'+Math.round(fraction*100));const potion=c.bag.find(x=>x.type==='healing_potion'&&x.healFraction===fraction);assert.ok(potion);
  e.beginStage(c.id,1);const maximum=e.maxHp(c);c.run.playerHp=1;const qty=potion.quantity;
  assert.equal(e.useHealingPotion(c.id,potion.id),1+Math.round(maximum*fraction));
  assert.equal(potion.quantity,qty-1);const before=JSON.stringify(c.bag);
  assert.throws(()=>e.useHealingPotion(c.id),/раз в 5 этажей/);assert.equal(JSON.stringify(c.bag),before);
 }
 const {e,c}=setup();e.beginStage(c.id,1);c.run.playerHp=e.maxHp(c);const stock=c.bag.find(x=>x.type==='healing_potion'),qty=stock.quantity;
 assert.throws(()=>e.useHealingPotion(c.id,'no-such-item'),/Нет доступных/);assert.equal(stock.quantity,qty);
 assert.equal(e.useHealingPotion(c.id,stock.id),e.maxHp(c));assert.equal(stock.quantity,qty-1,'full HP use preserved for resource, exactly one bottle');
});
test('Pity token purchased for 79 crystals preserves natural epic guarantee and is consumed exactly once on eligible campaign boss',()=>{
 let {e,c}=setup();const starting=e.state.account.diamonds;e.purchase(c.id,'diamond','pity_token');assert.equal(e.state.account.diamonds,starting-79);
 const token=c.bag.find(x=>x.itemId==='pity_token');assert.ok(token);e.activateItem(c.id,token.id);
 const charged=c.pity.legendaryMisses;assert.equal(charged,balance.drop_tables.boss_pity_misses-1);
 assert.ok(!c.bag.some(x=>x.id===token.id));
 e=createEngine(structuredClone(balance),{state:JSON.parse(JSON.stringify(e.state)),random:()=>.5,now:()=>1700000000000});c=e.state.characters[0];assert.equal(c.pity.legendaryMisses,charged,'persisted charge resumes exactly');
 e.rollLoot(c,{type:'boss'},140,true,false);assert.equal(c.pity.legendaryMisses,charged,'ineligible floor preserves charge');
 e.rollLoot(c,{type:'elite'},151,false,false);assert.equal(c.pity.legendaryMisses,charged,'elite not boss');
 assert.deepEqual(e.rollLoot(c,{type:'boss'},150,true,true),[]);assert.equal(c.pity.legendaryMisses,charged,'automatic excluded');
 c.run.stage={temporaryEncounterType:'tower'};e.rollLoot(c,{type:'boss'},150,false,false);c.run.stage=null;assert.equal(c.pity.legendaryMisses,charged,'temporary encounter excluded');
 e.purchase(c.id,'diamond','pity_token');const second=c.bag.find(x=>x.itemId==='pity_token');assert.throws(()=>e.activateItem(c.id,second.id),/гаранти/i);assert.ok(c.bag.some(x=>x.id===second.id),'stacking charge cannot destroy another purchased token');
 const drops=e.rollLoot(c,{type:'boss'},150,true,false);assert.equal(drops.filter(x=>x.rarity==='Легендарная').length,1);assert.equal(drops.filter(x=>x.rarity==='Эпическая').length,1,'ordinary guaranteed epic remains');assert.equal(c.pity.legendaryMisses,0);
 assert.equal(e.rollLoot(c,{type:'boss'},160,false,false).filter(x=>x.rarity==='Легендарная').length,0);
});
test('Natural legend consumes pity without duplicate; completed set preserves charge',()=>{
 const {e,c}=setup(()=>0);e.purchase(c.id,'diamond','pity_token');e.activateItem(c.id,c.bag.find(x=>x.itemId==='pity_token').id);
 let drops=e.rollLoot(c,{type:'boss'},150,false,false);assert.equal(drops.filter(x=>x.rarity==='Легендарная').length,1);assert.equal(c.pity.legendaryMisses,0);
 for(let i=0;i<8;i++)e.rollLoot(c,{type:'boss'},160+i,false,false);
 const legends=c.bag.filter(x=>x.rarity==='Легендарная');assert.equal(legends.length,9);assert.equal(new Set(legends.map(x=>x.slot)).size,9);
 e.purchase(c.id,'diamond','pity_token');e.activateItem(c.id,c.bag.find(x=>x.itemId==='pity_token').id);const charge=c.pity.legendaryMisses;
 assert.equal(e.rollLoot(c,{type:'boss'},170,false,false).filter(x=>x.rarity==='Легендарная').length,0);assert.equal(c.pity.legendaryMisses,charge);
 c.bag=c.bag.filter(x=>x.id!==legends[0].id);drops=e.rollLoot(c,{type:'boss'},180,false,false);assert.equal(drops.filter(x=>x.rarity==='Легендарная').length,1);assert.equal(c.pity.legendaryMisses,0);
});

test('Old auto simulation drinks exact oldest potion strength, preserving legacy default if saved without fraction',()=>{
 const Module=require('node:module'),fs=require('node:fs'),path=require('node:path');
 const filename=require.resolve('../rpg-rework-v2.js'),source=fs.readFileSync(filename,'utf8'),marker='turns++;history=[];usedCombos={};tryAutoPotion();';
 assert.equal(source.split(marker).length,2);const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));
 const heals=[];globalThis.__auditPotionDelta=delta=>heals.push(delta);
 try{
  mod._compile(source.replace(marker,'turns++;history=[];usedCombos={};const potionBefore=hp;if(tryAutoPotion())globalThis.__auditPotionDelta(hp-potionBefore);'),filename);
  for(const fraction of [.1,.25,.35,.5,undefined]){
   const e=mod.exports.createEngine(structuredClone(balance),{random:()=>.5,now:()=>1700000000000});e.createCharacter('QA','assassin');const c=e.state.characters[0];
   c.progress.currentStage=1;c.progress.highestEver=40;c.run.active=true;c.run.playerHp=1;c.bag=c.bag.filter(x=>x.type!=='healing_potion');
   c.bag.unshift({id:'selected-oldest',type:'healing_potion',quantity:1,...(fraction===undefined?{}:{healFraction:fraction})});
   c.bag.push({id:'later-50',type:'healing_potion',quantity:1,healFraction:.5});
   const expected=Math.round(e.maxHp(c)*(fraction??balance.healing.potion_heal_fraction));heals.length=0;
   e.autoBattle(c.id,{maxStages:1});assert.equal(heals[0],expected);assert.ok(c.bag.some(x=>x.id==='later-50'&&x.quantity===1));
  }
 }finally{delete globalThis.__auditPotionDelta;}
});
