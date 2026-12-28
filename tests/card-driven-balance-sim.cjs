'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {setupBuild}=require('./balance-sim.cjs');

const ui=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
const start=ui.indexOf('const CARD_DATABASE_BASE=Object.freeze(');
const art=ui.indexOf('const CARD_DATABASE=Object.freeze(',start);
assert.ok(start>=0&&art>start,'live card database is available for the simulation');
const literal=ui.slice(start+'const CARD_DATABASE_BASE=Object.freeze('.length,art).replace(/\)\s*;?\s*$/,'').trim();
const cardDb={...vm.runInNewContext('('+literal+')'),...require('../cards-expansion.js').cards};
const configDir=path.join(__dirname,'../configs/balance');
const balance=Object.fromEntries(fs.readdirSync(configDir).filter(file=>file.endsWith('.json')).map(file=>[file.slice(0,-5),JSON.parse(fs.readFileSync(path.join(configDir,file),'utf8'))]));
const baseDecks={
 assassin:['strike','strike','strike','defend','defend','dash','assassin_poison_blade','assassin_bleed','assassin_shadow','precise_shot'],
 bishop:['strike','strike','defend','defend','defend','dash','dash','bishop_prayer','bishop_divine_shield','bishop_smite'],
 dragonkin:['strike','strike','defend','defend','defend','dash','dash','dragonkin_flame','dragonkin_frost','rampage'],
 destroyer:['strike','strike','strike','strike','defend','defend','dash','destroyer_crush','destroyer_warcry','heavy_blow'],
 elemental:['strike','strike','defend','defend','dash','dash','elemental_chain','elemental_storm','elemental_meditation','inspiration'],
 duelist:['strike','strike','strike','strike','defend','defend','dash','duelist_parry','duelist_riposte','backstab'],
 shaman:['strike','strike','defend','defend','defend','dash','dash','shaman_totem','shaman_spirit','shaman_nature']
};
// --paired uses the same nine seeds for each build in the mid and late windows.
const paired=process.argv.includes('--paired'),seeds=paired?9:3;
const windows=[{label:'start',start:1,end:9},{label:'mid',start:91,end:99},{label:'end',start:231,end:239}].slice(paired?1:0);
const classes=Object.entries(balance.classes.classes).flatMap(([classId,definition])=>(definition.branches||[]).map(branch=>({classId,className:definition.name,branchId:branch.id,branchName:branch.name})));
assert.equal(classes.length,21);
function legalDeckForBuild(classId,branchId){
 const selected=baseDecks[classId].slice();
 const branchCards=Object.values(cardDb).filter(card=>
  card.classId===classId&&card.branchId===branchId&&
  card.type!=="curse"&&card.type!=="status"&&!card.effects?.unplayable
 );
 for(const card of branchCards){
  if(selected.length>=15)break;
  if(selected.includes(card.id))continue;
  const count=selected.filter(id=>id===card.id).length;
  const limit=card.id==="strike"||card.id==="defend"||card.id==="dash"?5:card.rarity==="legendary"?1:2;
  if(count<limit)selected.push(card.id);
 }
 assert.equal(selected.length,15,classId+"/"+branchId+" receives a legal 15-card deck");
 const counts=new Map();
 for(const id of selected){
  const card=cardDb[id];assert.ok(card,"missing live card "+id);
  const count=(counts.get(id)||0)+1;counts.set(id,count);
  const limit=["strike","defend","dash"].includes(id)?5:card.rarity==="legendary"?1:2;
  assert.ok(count<=limit,"deck copy limit respected for "+id);
 }
 return selected;
}

const makeCard=(id,index)=>{
 const definition=cardDb[id];
 assert.ok(definition,'missing live card definition '+id);
 return{...definition,effects:{...(definition.effects||{})},isUpgraded:false,instanceId:'matrix-'+index+'-'+id};
};
const rows=[];
let totalCleared=0,totalStages=0,totalCards=0,totalPotions=0,totalStatusDamage=0,totalBlock=0;
for(const [buildIndex,build] of classes.entries()){
 for(const window of windows){
  const trials=[];
  for(let seed=0;seed<seeds;seed++){
   const setup=setupBuild(build.classId,build.branchId,window.start,window.start*1009+(paired?0:buildIndex*997)+seed*7919);
   const {engine,character}=setup;
   // The legacy setup helper only assigns level, leaving XP at zero. An
   // actual auto victory awards XP and recalculates level, so the former
   // fixture incorrectly collapsed late heroes to level 1–3 after one win.
   const startingLevel=character.level;
   character.xp=Array.from({length:startingLevel-1},(_,i)=>engine.requiredXp(i+1)).reduce((sum,value)=>sum+value,0);
   engine.recalcLevel(character);
   assert.equal(character.level,startingLevel,'reference level agrees with earned XP before replay');
   character.run.stage=null;character.run.active=false;character.run.playerHp=engine.maxHp(character);
   character.progress.currentStage=window.start;
   character.progress.highestEver=window.end+10;
   character.run.runModifierId='last_stand';
   const deckIds=legalDeckForBuild(build.classId,build.branchId);
   character.deck=deckIds.map(makeCard);
   character.hand=[];character.discard=[];character.exhaustPile=[];character.energy=3;character.currentEnergy=3;
   character.bag.push({id:'qa-potion-a',type:'healing_potion',quantity:2},{id:'qa-potion-b',type:'healing_potion',quantity:2});
   const result=engine.autoBattle(character.id,{maxStages:9});
   assert.ok(character.level>=startingLevel,`${build.classId}/${build.branchId} floor ${window.start}: valid progression cannot regress after auto battle`);
   trials.push({seed,cleared:result.cleared,failedStage:result.failedStage,hpPct:Math.round((Number(character.run.playerHp)||0)/Math.max(1,engine.maxHp(character))*100),cardsPlayed:result.cardsPlayed,potionsUsed:result.potionsUsed,statusDamage:result.statusDamage,cardDamage:result.cardDamage,blockGenerated:result.blockGenerated,turns:result.turns});
  }
  const cleared=trials.map(item=>item.cleared).sort((a,b)=>a-b),median=cleared[Math.floor(seeds/2)],averageCards=trials.reduce((sum,item)=>sum+item.cardsPlayed,0)/trials.length,averageStatus=trials.reduce((sum,item)=>sum+item.statusDamage,0)/trials.length,averageBlock=trials.reduce((sum,item)=>sum+item.blockGenerated,0)/trials.length;
  totalCleared+=trials.reduce((sum,item)=>sum+item.cleared,0);totalStages+=trials.length*9;totalCards+=trials.reduce((sum,item)=>sum+item.cardsPlayed,0);totalPotions+=trials.reduce((sum,item)=>sum+item.potionsUsed,0);totalStatusDamage+=trials.reduce((sum,item)=>sum+item.statusDamage,0);totalBlock+=trials.reduce((sum,item)=>sum+item.blockGenerated,0);
  rows.push({classId:build.classId,branchId:build.branchId,deckSize:15,build:build.className+' · '+build.branchName,window:window.label,medianCleared:median,best:Math.max(...cleared),worst:Math.min(...cleared),averageCards:Number(averageCards.toFixed(1)),averagePotions:Number((trials.reduce((sum,item)=>sum+item.potionsUsed,0)/trials.length).toFixed(1)),averageStatusDamage:Number(averageStatus.toFixed(1)),averageBlock:Number(averageBlock.toFixed(1)),trials});
 }
}
if(paired)console.log(JSON.stringify(rows.map(r=>[r.branchId,r.window,r.trials.reduce((a,t)=>a+t.cleared,0)])));
console.log('CARD-DRIVEN AUTO-BATTLE MATRIX');
console.log('BUILD\tWINDOW\tMEDIAN CLEARED / 9\tWORST\tBEST\tAVG CARDS\tAVG POTIONS\tAVG STATUS DAMAGE\tAVG BLOCK');
for(const row of rows)console.log([row.build,row.window,row.medianCleared,row.worst,row.best,row.averageCards,row.averagePotions,row.averageStatusDamage,row.averageBlock].join('\t'));
console.log(JSON.stringify({audit:'card-driven-auto-battle-balance',builds:21,windows:windows.length,seedsPerWindow:seeds,totalTrials:rows.length*seeds,totalStages,clearedStages:totalCleared,clearRatePct:Number((totalCleared/Math.max(1,totalStages)*100).toFixed(2)),cardsPlayed:totalCards,potionsUsed:totalPotions,statusDamage:totalStatusDamage,blockGenerated:totalBlock}));
assert.ok(totalCards>0,'real deck cards must be played across the build matrix');
assert.ok(totalPotions>0,'available healing potions must be used by card-driven auto battle when needed');
assert.ok(totalStages>0&&totalCleared>=0,'card simulation returns bounded progression results');
assert.ok(rows.every(row=>row.trials.length===seeds),'each specialization/window has the requested number of deterministic seeds');
