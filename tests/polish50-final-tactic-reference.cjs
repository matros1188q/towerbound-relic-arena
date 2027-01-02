"use strict";
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const root=path.resolve(process.env.TB_ROOT||path.join(__dirname,'..'));
const source=(name)=>fs.readFileSync(path.join(root,name),'utf8');
const readModule=name=>require(path.join(root,name));
for(const file of ['cards-expansion.js','cards-battle-mods.js','card-unlocks.js','deck-synergy.js','combat-depth.js','combat-combos.js','combat-tactics.js','enemy-cards.js','living-tower-chapters.js','tower-expedition-map.js','refuge-ngplus.js'])readModule(file);
globalThis.TowerboundAaaStory=readModule('aaa-onboarding.js');
const balance=JSON.parse(source('configs/balance/bundle.json')).configs;
const ui=source('rpg-rework-ui.js');
const extract=(start,end)=>ui.slice(ui.indexOf(start),ui.indexOf(end,ui.indexOf(start)));
let nextRandom=()=>.5,serial=0;
const window=globalThis;
const catalog=new Function('window',extract(' const CARD_DATABASE_BASE=',' const ART_MAPPING=')+';return CARD_DATABASE;')(window);
globalThis.TowerboundCards={database:catalog};
const defaultDeckIds=new Function(extract(' function defaultDeckIds(','\n function ',)+';return defaultDeckIds;')(); // single line function
const rewardFn=new Function('window','CARD_DATABASE','gameRandom','createCardInstance','unlockedCardIds',extract(' function cardClassFor(',' function captureRewardVisual(')+';'+extract(' function eligibleRewardCard(',' function ensurePendingCardRewardOffer(')+';return (c,first)=>generateCardReward(c,first,eligibleRewardCard);')(window,catalog,()=>nextRandom(),id=>({...structuredClone(catalog[id]),instanceId:'audit-card-'+(++serial)}),()=>[]);
const coreSource=source('rpg-rework-v2.js');
assert.equal(coreSource.split('return{state,balance,accountRefugeView').length,2);
let instrumented=coreSource.replace('return{state,balance,accountRefugeView','return{__auditSimulateCards:(id,stage,plan)=>simulateAutoCardStage(getChar(id),stage,plan,getCombatStats(getChar(id))),state,balance,accountRefugeView');
if(process.env.MANUAL_PRESSURE==='1'){
 const from='const value=cardEnemyStats(character.id,stage,mob);return{...mob,index,hp:value.hp,maxHp:value.hp,damage:value.damage';
 const to='const pre=cardEnemyStats(character.id,stage,mob),value={hp:Math.max(1,Math.round(pre.hp*globalThis.TowerboundDeckSynergy.enemyHpMultiplier(balance,mob))),damage:Math.max(1,Math.round(pre.damage*globalThis.TowerboundDeckSynergy.enemyDamageMultiplier(balance,mob)))};return{...mob,index,hp:value.hp,maxHp:value.hp,damage:value.damage';
 assert.equal(instrumented.split(from).length,2);instrumented=instrumented.replace(from,to);
 const turnCap='while(turns<120&&hp>0&&alive().length)';
 assert.equal(instrumented.split(turnCap).length,2);instrumented=instrumented.replace(turnCap,'while(turns<(plan.mobs.some(m=>m.type==="boss")?16:120)&&hp>0&&alive().length)');
}
const mod=new Module(path.join(root,'__audit-core.cjs'),module);mod.filename=path.join(root,'__audit-core.cjs');mod.paths=module.paths;mod._compile(instrumented,mod.filename);
const core=mod.exports,mapAPI=globalThis.TowerboundExpeditionMap;
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function sum(cards,fn){return cards.reduce((s,c)=>s+fn(c),0)}
const cardValue=(c,branch)=>{let e=c.effects||{},cost=c.costX?2:Number(c.cost)||0;return ((Number(e.damage)||0)*(Number(e.hits)||1)+(Number(e.damageAll)||0)+(Number(e.damagePerEnergy)||0)*2+(Number(e.poison)||0)*3+(Number(e.bleed)||0)*2+(Number(e.burn)||0)*2+(Number(e.block)||0)*.65+(Number(e.heal)||0)*1.1+(Number(e.weak)||0)*2+(Number(e.vulnerable)||0)*2+(Number(e.draw)||0)*3+(Number(e.energy)||0)*5+Number(e.strength||0)*3)/(cost+.7)+(c.branchId===branch?4:0)};
const inst=id=>({...structuredClone(catalog[id]),instanceId:'audit-card-'+(++serial)});
const synchronizeGear=new Function('CARD_DATABASE','createCardInstance','ensureCardDeck',extract(' function inferredEquipmentCardId(',' function upgradeCardInstance(')+';return syncEquipmentCards;')(catalog,inst,c=>{for(const p of ["deck","hand","discard","exhaustPile"])if(!Array.isArray(c[p]))c[p]=[];});
function branchGrant(c,branch){let definitions=Object.values(catalog).filter(x=>x.classId===c.classId&&x.branchId===branch);c.unlockedCards=[...new Set([...(c.unlockedCards||[]),...definitions.map(x=>x.id)])];for(const d of definitions.filter(x=>x.starter).slice(0,2))if(!c.deck.some(x=>x.id===d.id))c.deck.push(inst(d.id));}
function allocate(engine,c){if(!c.branch)return;let branch=balance.classes.classes[c.classId].branches.find(x=>x.id===c.branch),available=Math.max(0,c.talentPoints-Object.values(c.talents||{}).reduce((a,b)=>a+b,0));for(const key of ['attack','health','defense','card_draw','critical'])for(const t of branch.talents.filter(x=>x.effect_template===key))while(available>0&&(c.talents[t.id]||0)<Math.min(3,t.max_rank||3)){engine.useTalentPoint(c.id,t.id,3);available--;}}

const {setupBuild}=require('./balance-sim.cjs');
const classId=process.env.FILTER;fs.mkdirSync('fixtures',{recursive:true});
for(const br of balance.classes.classes[classId].branches.filter(b=>classId==="assassin"?b.id==="bleed":(b.id==="spirits"||b.id==="nature"))){
 const branch=br.id,seed=17,{engine,character:c}=setupBuild(classId,branch,250,250100+17);serial=0;
 const level=c.level;c.xp=Array.from({length:level-1},(_,i)=>engine.requiredXp(i+1)).reduce((a,b)=>a+b,0);engine.recalcLevel(c);assert.equal(c.level,level);
 c.run.stage=null;c.run.active=false;c.gear=Array(9).fill(null);c.bag=(c.bag||[]).filter(x=>x.type!=="equipment");c.run.foundItemIds=[];c.progress.highestEver=249;c.progress.currentStage=250;
 const attempts={boss:0,elite:0},rolls=[];const slots=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"];for(let i=0;i<1200;i++){const kind=i%2===0?"boss":"elite",floor=kind==="boss"?240:249;attempts[kind]++;const drops=engine.rollLoot(c,{type:kind},floor,false,false);rolls.push(...drops.map(d=>({id:d.id,slot:d.slot,rarity:d.rarity,itemLevel:d.itemLevel,version:d.equipmentVersion,kind,floor})));if(slots.every(slot=>c.bag.some(x=>x.type==="equipment"&&x.slot===slot&&x.rarity==="Легендарная")))break;}const selected=[];for(const slot of slots){if(slot==="offhand"&&c.gear[0]?.twoHanded)continue;const item=c.bag.find(x=>x.slot===slot&&x.rarity==="Легендарная")||c.bag.find(x=>x.slot===slot&&x.rarity==="Эпическая");assert(item,"missing factory slot "+slot);assert.equal(item.equipmentVersion,3);engine.equipItem(c.id,item.id);selected.push({id:item.id,slot:item.slot,rarity:item.rarity,itemLevel:item.itemLevel,equipmentVersion:item.equipmentVersion,stats:item.stats,refine:item.refine});}assert.equal(c.gear.length,9);assert.equal(c.gear.filter(Boolean).length,c.gear[0]?.twoHanded?8:9);c.run.playerHp=engine.maxHp(c);console.log("CURRENT_FACTORY_NOT_EARNED "+JSON.stringify({classId,branch,attempts,dropCount:rolls.length,selected}));
 const choices={"bleed":["sig_bleed","assassin_bleed_edge","assassin_bleed_edge","bleed_x_cheap","bleed_x_cheap","bleed_x_scaler","bleed_x_scaler","bleed_x_multi","bleed_x_multi","bleed_x_vuln","bleed_x_vuln","bleed_x_energy","bleed_x_energy","bleed_x_blockdraw","bleed_x_heavy"],"spirits":["sig_spirits","shaman_spirits_edge","shaman_spirits_edge","spirits_x_cheap","spirits_x_cheap","spirits_x_multi","spirits_x_multi","spirits_x_vuln","spirits_x_vuln","spirits_x_energy","spirits_x_energy","spirits_x_scaler","spirits_x_scaler","spirits_x_armed","spirits_x_draw"],"nature":["nature_x_cheap","nature_x_cheap","nature_x_multi","nature_x_multi","nature_x_vuln","nature_x_vuln","nature_x_energy","nature_x_energy","nature_x_apply","nature_x_apply","shaman_nature_edge","shaman_nature_edge","nature_x_heavy","nature_x_armed","nature_x_draw"]}[branch];assert.equal(choices.length,15);for(const id of choices){const x=catalog[id];assert(x&&x.classId===classId&&x.branchId===branch,"bad selected "+id);assert(globalThis.TowerboundCardUnlocks.isUnlocked(x,250),"locked selected "+id);}c.deck=choices.map(inst);c.hand=[];c.discard=[];c.exhaustPile=[];c.unlockedCards=[];c.cardDeckVersion=3;synchronizeGear(c);
 c.bag.push({id:'qa-potion-a',type:'healing_potion',quantity:2},{id:'qa-potion-b',type:'healing_potion',quantity:2});
 engine.beginStage(c.id,250);const map=mapAPI.createMap(250,'qa-canonical-'+seed+'-250',{bossEvery:10,chapters:balance.chapters.chapters});c.run.expeditionMap=map;
 const plan=engine.setExpeditionEncounter(c.id,'boss',true,true);assert(plan.boss);assert.equal(plan.stage,250);
 fs.writeFileSync('fixtures/'+classId+'-'+branch+'-'+seed+'-250.json',JSON.stringify({state:engine.state,plan,seed,floor:250}));
 console.log('CANONICAL_REFERENCE '+JSON.stringify({classId,branch,level,HP:engine.maxHp(c),gear:c.gear.filter(Boolean).length,deck:c.deck.map(x=>x.id),power:engine.combatPower(c)}));
}
