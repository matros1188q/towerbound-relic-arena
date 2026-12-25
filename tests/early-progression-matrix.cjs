'use strict';
// Deterministic isolated replay-policy simulation. Uses real live card definitions,
// real fresh heroes and combat engine; not a claim about manual boss/UI difficulty.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const vm=require('node:vm');
const root=path.resolve(process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:path.join(__dirname,'..'));
const enginePath=path.join(root,'rpg-rework-v2.js');
let engineModule=require(enginePath);
const noDefense=process.argv.includes('--no-defense');
if(noDefense){
 // Test-only policy change, no altered rules: same exact deck and hand, but
 // decline all non-attack cards when the automated player chooses actions.
 const Module=require('node:module'),fixture=new Module(enginePath,module);
 fixture.filename=enginePath;fixture.paths=Module._nodeModulePaths(path.dirname(enginePath));
 const source=fs.readFileSync(enginePath,'utf8'),needle='.filter(item=>!item.card.effects?.unplayable&&';
 assert.equal(source.split(needle).length,2);
 fixture._compile(source.replace(needle,'.filter(item=>item.card.type==="attack"&&!item.card.effects?.unplayable&&'),enginePath);
 engineModule=fixture.exports;
}
const {createEngine}=engineModule;
const balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const start=ui.indexOf('const CARD_DATABASE_BASE=Object.freeze('),end=ui.indexOf('const CARD_DATABASE=Object.freeze(',start);
const defs=vm.runInNewContext('('+ui.slice(start+'const CARD_DATABASE_BASE=Object.freeze('.length,end).replace(/\)\s*;?\s*$/,'').trim()+')');
const starter=ui.match(/function defaultDeckIds\(classId\)\{const lists=(\{[^;]+\});/);
const base=vm.runInNewContext('('+starter[1]+')');
function rng(seed){let n=seed>>>0;return()=>((n=(n*1664525+1013904223)>>>0)/4294967296);}
for(const cls of Object.keys(base)){
 let wins=0,trials=0,turns=0,hpPct=0,poison=0,minHp=100,below80=0;
 for(const floor of [1,2,3,4,6,7,8,9])for(let seed=1;seed<=12;seed++){
  const e=createEngine(balance,{random:rng(floor*1009+seed*79),now:()=>Date.UTC(2026,11,25)});
  const id=e.createCharacter('QA',cls).id,c=e.state.characters[0];
  e.awardXp(c,Array.from({length:floor-1},(_,i)=>e.requiredXp(i+1)).reduce((a,b)=>a+b,0));
  const syntheticDrop={weapon:{attack:3},chest:{defense:3,health:25},head:{health:15},boots:{defense:2},hands:{attack:2},offhand:{defense:2},ring:{attack:2},amulet:{health:10},belt:{health:12}};
  if(e.equipmentSlotAvailable){for(const [slot,stats] of Object.entries(syntheticDrop)){if(e.equipmentSlotAvailable(c,{slot}))c.bag.push({id:'sim-'+slot,classId:cls,slot,stats,type:'equipment',rarity:'Обычная',itemLevel:1});}e.equipBest(id,{fillEmpty:true});}
  if(floor>=5&&e.equipmentSlotAvailable)e.chooseBranch(id,balance.classes.classes[cls].branches[0].id);
  c.run.playerHp=e.maxHp(c);c.progress.currentStage=floor;c.progress.highestEver=floor+50;
  c.run.runModifierId='last_stand';c.deck=[...base[cls],...['strike','defend','dash','heavy_blow','precise_shot']].map((id,i)=>({...defs[id],effects:{...defs[id].effects},instanceId:'sim-'+i}));c.hand=[];c.discard=[];c.exhaustPile=[];c.energy=3;c.currentEnergy=3;
  const maxStart=e.maxHp(c);const r=e.autoBattle(id,{maxStages:1});
  if(r.stopped?.includes('Босс требует'))continue;
  trials++;wins+=r.cleared;turns+=r.turns;const percent=100*Math.min(maxStart,Math.max(0,c.run.playerHp-(e.playerStatusDamage?e.maxHp(c)-maxStart:0)))/maxStart;hpPct+=percent;minHp=Math.min(minHp,percent);if(percent<80)below80++;poison+=r.statusDamage;
 }
 assert.equal(trials,96);if(!noDefense)assert.ok(wins>=90,cls+' early replay survival');console.log([cls,wins,trials,(turns/trials).toFixed(2),(hpPct/trials).toFixed(2),minHp.toFixed(2),below80,poison].join('\t'));
}
