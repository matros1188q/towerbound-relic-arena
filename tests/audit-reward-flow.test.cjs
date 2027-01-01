'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync('rpg-rework-ui.js','utf8'),polish=fs.readFileSync('towerbound-polish.js','utf8'),lira=fs.readFileSync('lira-companion.js','utf8'),progress=fs.readFileSync('progression-24.js','utf8');
test('specialization action names actual branch and keeps disclosure open',()=>{
 assert.doesNotMatch(src,/<b>Сменить класс<\/b>/);
 assert.match(src,/pendingBranchId\?' open'/);
 assert.match(src,/Изменить специализацию/);
});
test('single reward pipeline blocks stacking and restores all persisted choices',()=>{
 const start=src.indexOf('function pumpRewardFlow('),end=src.indexOf('function showLevelUpModal(',start);
 assert.ok(start>=0&&end>start,'missing reward pump');
 let events=[],busy=false,c={id:'a',pendingCardReward:[1],run:{bonusReward:{choices:[1]},pendingRelicChoices:[1],pendingEchoStage:10}};
 const ctx=vm.createContext({live:()=>c,battle:null,screen:'map',document:{querySelector:()=>busy?{}:null},showCardRewardScreen:()=>events.push('card'),showBonusRewardOverlay:()=>events.push('bonus'),showPendingBossRelicOffer:()=>{events.push('relic');return true},showEchoOfPastScreen:()=>{events.push('echo');return true},pendingRewardReturn:new Map(),flushLevelUpNotice:()=>{events.push('level');return true}});
 vm.runInContext(src.slice(start,end),ctx);
 busy=true;assert.equal(ctx.pumpRewardFlow(),true);assert.deepEqual(events,[]);
 busy=false;ctx.pumpRewardFlow();assert.deepEqual(events,['card']);c.pendingCardReward=null;
 ctx.pumpRewardFlow();assert.deepEqual(events,['card','bonus']);c.run.bonusReward=null;
 ctx.pumpRewardFlow();c.run.pendingRelicChoices=null;ctx.pumpRewardFlow();c.run.pendingEchoStage=null;ctx.pumpRewardFlow();
 assert.deepEqual(events,['card','bonus','relic','echo','level']);
 ctx.battle={};assert.equal(ctx.pumpRewardFlow(),false);assert.equal(events.length,5);
});
test('no duplicate legacy levelup or automatic interruptions from Lira',()=>{
 assert.match(polish,/!window\.TowerboundLevelUpModal/);
 assert.doesNotMatch(lira,/if\(firstArrival\)show\(line\)/);
 assert.match(lira,/pendingLine.*choiceReceipts/s);
});
test('locked endings display no actual names or consequences',()=>{
 assert.match(progress,/Неизвестный исход/);
 assert.match(progress,/x\.unlocked\?loreText\(x\.name\)/);assert.match(progress,/e\.status===\x27chosen\x27\?e\.label:\x27Неизвестный исход\x27/);
});
test('reward options reveal price, description and card cost',()=>{
 assert.match(src,/choice\.amount.*серебра/s);
 const cardReward=src.slice(src.indexOf("function showCardRewardScreen("),src.indexOf("function showRelicAcquiredScreen("));
 assert.doesNotMatch(cardReward,/data-card-reward-risk/);
 assert.match(cardReward,/cardDescriptionWithTraits\(card\)/);
 assert.match(cardReward,/card\.cost/);
 assert.match(src,/choice\.card\.description/);
 assert.match(src,/RELICS_DATABASE\?\.\[choice\.relicId\]/);
});

test('encounter receipt combines only actual engine receipts across multiple kills',()=>{
 const a=src.indexOf('function appendEncounterReceipt('),b=src.indexOf('function applyDefeatedEnemyReactions(',a);
 const ctx=vm.createContext({});vm.runInContext(src.slice(a,b),ctx);
 const battle={};
 ctx.appendEncounterReceipt(battle,{xp:97,silver:10,loot:[{id:'one'}]},10);
 ctx.appendEncounterReceipt(battle,{xp:123,silver:20,loot:[{id:'two'}]},25);
 assert.deepEqual(JSON.parse(JSON.stringify(battle.uiRewardReceipt)),{xp:220,silver:35,loot:[{id:'one'},{id:'two'}]});
});
