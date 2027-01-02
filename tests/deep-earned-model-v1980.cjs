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
assert.equal(coreSource.split('return{state,balance,hydrateSnapshot,accountRefugeView').length,2);
let instrumented=coreSource.replace('return{state,balance,hydrateSnapshot,accountRefugeView','return{__auditSimulateCards:(id,stage,plan)=>simulateAutoCardStage(getChar(id),stage,plan,getCombatStats(getChar(id))),state,balance,hydrateSnapshot,accountRefugeView');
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
const mobKind=plan=>plan.mobs[0]?.type;
function sum(cards,fn){return cards.reduce((s,c)=>s+fn(c),0)}
const cardValue=(c,branch)=>{let e=c.effects||{},cost=c.costX?2:Number(c.cost)||0;return ((Number(e.damage)||0)*(Number(e.hits)||1)+(Number(e.damageAll)||0)+(Number(e.damagePerEnergy)||0)*2+(Number(e.poison)||0)*3+(Number(e.bleed)||0)*2+(Number(e.burn)||0)*2+(Number(e.block)||0)*.65+(Number(e.heal)||0)*1.1+(Number(e.weak)||0)*2+(Number(e.vulnerable)||0)*2+(Number(e.draw)||0)*3+(Number(e.energy)||0)*5+Number(e.strength||0)*3)/(cost+.7)+(c.branchId===branch?4:0)};
const inst=id=>({...structuredClone(catalog[id]),instanceId:'audit-card-'+(++serial)});
const synchronizeGear=new Function('CARD_DATABASE','createCardInstance','ensureCardDeck',extract(' function inferredEquipmentCardId(',' function upgradeCardInstance(')+';return syncEquipmentCards;')(catalog,inst,c=>{for(const p of ["deck","hand","discard","exhaustPile"])if(!Array.isArray(c[p]))c[p]=[];});
function branchGrant(c,branch){let definitions=Object.values(catalog).filter(x=>x.classId===c.classId&&x.branchId===branch);c.unlockedCards=[...new Set([...(c.unlockedCards||[]),...definitions.map(x=>x.id)])];for(const d of definitions.filter(x=>x.starter).slice(0,2))if(!c.deck.some(x=>x.id===d.id))c.deck.push(inst(d.id));}
function allocate(engine,c){if(!c.branch)return;let branch=balance.classes.classes[c.classId].branches.find(x=>x.id===c.branch),available=Math.max(0,c.talentPoints-Object.values(c.talents||{}).reduce((a,b)=>a+b,0));for(const key of ['attack','health','defense','card_draw','critical'])for(const t of branch.talents.filter(x=>x.effect_template===key))while(available>0&&(c.talents[t.id]||0)<Math.min(3,t.max_rank||3)){engine.useTalentPoint(c.id,t.id,3);available--;}}
function run(classId,branch,seed){
 let random=rng(seed),rs=()=>random();nextRandom=rs;serial=0;
 const engine=core.createEngine(balance,{random:rs,now:()=>Date.parse('2026-12-30T06:00:00Z')});
 const {id}=engine.createCharacter('Audit hero',classId),c=engine.state.characters[0];
 const selected=defaultDeckIds(classId);engine.configureLoadoutCardRules(catalog,{[classId]:selected});
 c.cardDecks={active:"audit-default",equipped:null,list:[{id:"audit-default",name:"Earned 15",icon:0,cards:selected}],drafts:[]};assert.equal(engine.validateSavedDeck(id,c.cardDecks.list[0]).valid,true);engine.selectSavedDeck(id,"audit-default");
 c.deck=selected.map(inst);c.cardDeckVersion=3;assert.equal(c.deck.length,15);
 c.run.deckCardIds=[...selected];c.run.deckId="audit-default";c.run.deckName="Earned 15";
 const stats=[],fights=[];let failure=null;
 for(let floor=1;floor<=180;floor++){
  random=rng(seed*100000+floor*1000);if(c.level>=5&&!c.branch){engine.chooseBranch(id,branch);if(process.env.CONSERVATIVE!=='1')branchGrant(c,branch);}if(process.env.TALENTS==='1')throw Error("legacy talent allocator not used");
  engine.equipBest(id);const potQty=c.bag.filter(x=>x.type==="healing_potion").reduce((n,x)=>n+Number(x.quantity||0),0);if(potQty<2&&c.silver>=balance.economy.silver_store.heal_25)engine.purchase(id,"silver","heal_25");
  // Exact map generator, standard path, no reflection or optional branches.
  engine.beginStage(id,floor);const map=mapAPI.createMap(floor,'qa-'+seed+'-'+floor,{bossEvery:10,chapters:balance.chapters.chapters});c.run.expeditionMap=map;
  c.run.stage.expeditionRoute='standard';
  let floorStart={level:c.level,xp:c.xp,silver:c.silver,hp:c.run.playerHp,max:engine.maxHp(c)},floorFights=[],floorLoot=0,rewardIds=[];
  while(!map.completed){
   const available=mapAPI.availableNodes(map),node=available.find(n=>n.routeId==='standard')||available.find(n=>n.type==='boss');assert.ok(node,'standard route dead end');
   mapAPI.selectNode(map,node.id);
   if(['battle','elite','boss'].includes(node.type)){
    const final=node.type==='boss',actualBoss=final&&floor%10===0,kind=actualBoss?'boss':final||node.type==='elite'?'elite':'normal';
    const plan=engine.setExpeditionEncounter(id,kind,final,actualBoss);if(process.env.CONSERVATIVE!=='1')synchronizeGear(c);if(process.env.FIXTURES==="1"&&[150,160,170,171,172,173,180].includes(floor)){
     const name=classId+"-"+branch+"-"+seed+"-"+floor+"-"+node.id;
     fs.mkdirSync("fixtures",{recursive:true});
     const data={state:engine.state,plan,seed,floor,nodeId:node.id,kind:mobKind(plan),savedDeck:engine.equippedSavedDeck(id),hp:c.run.playerHp,max:engine.maxHp(c),lastPotionStage:c.run.lastPotionStage,gear:c.gear.filter(Boolean).length};
     fs.writeFileSync("fixtures/"+name+".json",JSON.stringify(data));
     console.log("LATE_FIXTURE "+JSON.stringify({name,hp:data.hp,max:data.max,lastPotion:data.lastPotionStage,kind:data.kind,level:c.level,xp:c.xp,gear:data.gear,deck:c.deck.length,silver:c.silver}));}

    const startHp=c.run.playerHp,maxHp=engine.maxHp(c),mob=plan.mobs[0],enemy=engine.cardEnemyStats(id,floor,mob);if(process.env.MANUAL_PRESSURE==='1'){enemy.hp=Math.round(enemy.hp*TowerboundDeckSynergy.enemyHpMultiplier(balance,mob));enemy.damage=Math.round(enemy.damage*TowerboundDeckSynergy.enemyDamageMultiplier(balance,mob));}
    // Card simulation on exact encounter; unlike autoBattle, award ordinary first-clear loot only after a modeled victory.
    const result=engine.__auditSimulateCards(id,floor,plan);
    const rec={floor,kind:mob.type,final,enemy:mob.name||mob.mobId,enemyHp:enemy.hp,enemyDamage:enemy.damage,startHp,maxHp,level:c.level,endHp:c.run.playerHp,...result};
    fights.push(rec);floorFights.push(rec);
    if(!result.won){failure=rec;break;}
    const reward=engine.finishEnemy(id,{targetIndex:0});floorLoot+=reward.loot?.length||0;
    if(reward.relicChoices?.length){engine.claimRelic(id,reward.relicChoices[0].id);}
    if(final)assert.equal(c.progress.highestEver,floor);
    if(final&&actualBoss&&floor%10===0&&reward.stageComplete&&reward.encounterComplete&&reward.playerHp>0){
     const offers=rewardFn(c,!!reward.bossFirstClear),eligible=offers.filter(x=>x&&x.id&&!x.eliteTrophy&&x.classId===c.classId&&(c.branch?x.branchId===c.branch:!x.branchId));
     const best=eligible.sort((a,b)=>cardValue(b,c.branch)-cardValue(a,c.branch))[0];
     if(best&&c.deck.filter(x=>x.sourceType!=='equipment').length<23&&cardValue(best,c.branch)>=8&&c.deck.filter(x=>x.id===best.id).length<2){c.deck.push(best);c.unlockedCards=[...new Set([...(c.unlockedCards||[]),best.id])];rewardIds.push(best.id);}
    }
   }else if(['cache','treasure'].includes(node.type)){const reward=engine.grantExpeditionReward(id,node.type);floorLoot+=reward.loot.length;}
   else if(node.type==='rest'){
    const max=engine.maxHp(c);
    if(c.run.playerHp<max*.85)c.run.playerHp=Math.min(max,c.run.playerHp+Math.round(max*.2));
    else{const candidate=c.deck.filter(card=>!card.isUpgraded&&card.upgradedEffects).sort((a,b)=>cardValue(b,c.branch)-cardValue(a,c.branch))[0];if(candidate)candidate.isUpgraded=true;}
   }else if(node.type==='merchant'&&c.run.playerHp<engine.maxHp(c)*.55){const price=Math.max(35,Math.round(35+floor*2))*2;if(c.silver>=price){c.silver-=price;c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+Math.round(engine.maxHp(c)*.5));}}
   else if(node.type==='event'&&node.eventKind==='healing')c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+Math.round(engine.maxHp(c)*.2));
   if(node.type!=='boss')mapAPI.completeCurrentNode(map);
  }
  stats.push({floor,level:c.level,xp:c.xp,xpGain:c.xp-floorStart.xp,silver:c.silver,netSilver:c.silver-floorStart.silver,hp:c.run.playerHp,maxHp:engine.maxHp(c),bp:engine.combatPower(c),gear:c.gear.filter(Boolean).length,deck:c.deck.length,earnedGearCards:c.deck.filter(x=>x.sourceType==='equipment').length,branchCards:c.deck.filter(card=>card.branchId===branch).length,loot:floorLoot,rewards:rewardIds,fights:floorFights.length,turns:sum(floorFights,a=>a.turns),cards:sum(floorFights,a=>a.cardsPlayed),potions:sum(floorFights,a=>a.potionsUsed),meanHpPct:sum(floorFights,a=>a.hpPct)/Math.max(1,floorFights.length)});
  if(failure)break;
  c.run.expeditionMap=null;
  if(floor%10===0&&c.run.playerHp<engine.maxHp(c)*.72&&engine.canUseCampStop(id,floor)){const before=c.run.playerHp;engine.useCampRest(id,floor);console.log("EARNED_CAMP "+JSON.stringify({floor,seed,before,after:c.run.playerHp,max:engine.maxHp(c)}));}
 }
 return {classId,branch,seed,highest:c.progress.highestEver,selectedBranch:c.branch,failure,stats,fights};
}
const seeds=(process.env.SEEDS||'17,43,89').split(',').map(Number),rows=[];
for(const [classId,cl] of Object.entries(balance.classes.classes))for(const branch of cl.branches.map(b=>typeof b==='string'?b:b.id))for(const seed of seeds){if(process.env.FILTER&&!((classId+'.'+branch).includes(process.env.FILTER)))continue;let row=run(classId,branch,seed);rows.push(row);console.log(JSON.stringify({classId,branch,seed,highest:row.highest,failure:row.failure&&[row.failure.floor,row.failure.hpPct,row.failure.turns],last:row.stats.at(-1),battles:row.fights.length}));}
fs.writeFileSync(process.env.OUTPUT||'curve-results.json',JSON.stringify(rows)); 
