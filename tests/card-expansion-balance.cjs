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
const windows=[{label:'start',start:1,end:9},{label:'mid',start:91,end:99},{label:'end',start:231,end:239}];
const classes=Object.entries(balance.classes.classes).flatMap(([classId,definition])=>(definition.branches||[]).map(branch=>({classId,className:definition.name,branchId:branch.id,branchName:branch.name})));
assert.equal(classes.length,21);
const equipmentCardIds=character=>(character.gear||[]).filter(Boolean).map(item=>{
 const slot=String(item.slot||'');
 const label=[item.name,item.weaponType,item.armorType].filter(Boolean).join(' ').toLowerCase();
 if(slot==='weapon')return item.weaponType==='staff'||/посох|жезл|staff|wand/.test(label)||Number(item.stats?.spellPower)>0||(!item.weaponType&&['bishop','dragonkin','elemental','shaman'].includes(character.classId))?'gear_staff_bolt':'gear_sword_cleave';
 if(['chest','head','legs','hands'].includes(slot))return item.armorType==='mantle'||/мантия|robe|mantle|одеяни/.test(label)||(!item.armorType&&['bishop','dragonkin','elemental','shaman'].includes(character.classId))?'gear_evasion':'gear_iron_wall';
 if(slot==='accessory')return 'gear_power_surge';
 return null;
}).filter(Boolean);
const makeCard=(id,index)=>{
 const definition=cardDb[id];
 assert.ok(definition,'missing live card definition '+id);
 return{...definition,effects:{...(definition.effects||{})},isUpgraded:false,instanceId:'matrix-'+index+'-'+id};
};

// Card expansion balance experiment: how do the new cards change auto-battle results?
const expansion=require('../cards-expansion.js').cards;
const mulberry=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function runTrial(build,buildIndex,window,seed,extraIds){
   const setup=setupBuild(build.classId,build.branchId,window.start,window.start*1009+buildIndex*997+seed*7919);
   const {engine,character}=setup;
   character.run.stage=null;character.run.active=false;character.run.playerHp=engine.maxHp(character);
   character.progress.currentStage=window.start;
   character.progress.highestEver=window.end+10;
   character.run.runModifierId='last_stand';
   const starterIds=baseDecks[build.classId];
   const specializationIds=Object.values(cardDb).filter(card=>card.classId===build.classId&&card.branchId===build.branchId&&card.starter).slice(0,2).map(card=>card.id);
   character.deck=[...starterIds,...specializationIds,...extraIds,...equipmentCardIds(character)].map(makeCard);
   character.hand=[];character.discard=[];character.exhaustPile=[];character.energy=3;character.currentEnergy=3;
   character.bag.push({id:'qa-potion-a',type:'healing_potion',quantity:2},{id:'qa-potion-b',type:'healing_potion',quantity:2});
   const result=engine.autoBattle(character.id,{maxStages:9});

   return {cleared:result.cleared,hp:Math.round((Number(character.run.playerHp)||0)/Math.max(1,engine.maxHp(character))*100)};
}
const mode=process.argv[2]||'plus8';
const seeds=Number(process.env.SEEDS||3);
const slotKeys=[...new Set(Object.keys(expansion).map(id=>id.split('_x_')[1]))];
const branchCards=build=>Object.values(expansion).filter(card=>card.branchId===build.branchId);
const results={};
if(mode==='plus8'){
 for(const label of ['base','plus8']){
  let cleared=0,stages=0;const byClass={};
  for(const [buildIndex,build] of classes.entries())for(const window of windows)for(let seed=0;seed<seeds;seed++){
   let extra=[];
   if(label==='plus8'){const rnd=mulberry(seed*131+buildIndex),pool=branchCards(build).slice();for(let n=0;n<8;n++)extra.push(pool.splice(Math.floor(rnd()*pool.length),1)[0].id);}
   const r=runTrial(build,buildIndex,window,seed,extra);cleared+=r.cleared;stages+=9;byClass[build.classId+'/'+build.branchId+'/'+window.label]=(byClass[build.classId+'/'+build.branchId+'/'+window.label]||0)+r.cleared;
  }
  results[label]={cleared,stages,pct:Number((cleared/stages*100).toFixed(1)),byClass};
 }
 console.log(JSON.stringify({base:results.base.pct,plus8:results.plus8.pct}));
 const rows=Object.keys(results.base.byClass).map(key=>[key,results.base.byClass[key],results.plus8.byClass[key]]);
 console.log(rows.map(r=>r.join('\t')).join('\n'));
}else{
 // per-slot ablation: base deck + 3 copies of that slot card, mid and end windows
 const out=[];
 let baseline=0,baseStages=0;
 for(const [buildIndex,build] of classes.entries())for(const window of windows.slice(1))for(let seed=0;seed<seeds;seed++){baseline+=runTrial(build,buildIndex,window,seed,[]).cleared;baseStages+=9;}
 for(const slot of slotKeys){
  let cleared=0,stages=0;
  for(const [buildIndex,build] of classes.entries()){const card=branchCards(build).find(item=>item.id.endsWith('_x_'+slot));for(const window of windows.slice(1))for(let seed=0;seed<seeds;seed++){cleared+=runTrial(build,buildIndex,window,seed,[card.id,card.id,card.id]).cleared;stages+=9;}}
  out.push([slot,Number((cleared/stages*100).toFixed(1))]);
 }
 console.log('baseline',Number((baseline/baseStages*100).toFixed(1)));
 console.log(out.map(r=>r.join('\t')).join('\n'));
}
