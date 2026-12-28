(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.TowerboundDeepBuilds=api;})(typeof globalThis==="object"?globalThis:null,function(){
 "use strict";
 const slots=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"],slotNames={weapon:"Оружие",chest:"Доспех",head:"Шлем",boots:"Сапоги",hands:"Перчатки",amulet:"Амулет",offhand:"Вторая рука",ring:"Кольцо",belt:"Пояс"};
 const familiars={wolf:{name:"Пепельный волк",floor:0},raven:{name:"Ворон сумрака",floor:3},bat:{name:"Ночная летучая мышь",floor:6},golem:{name:"Каменный фамильяр",floor:9},owl:{name:"Сова затмения",floor:12}};
 const conditions={bleed:"на той же цели есть кровотечение",poison:"на той же цели есть яд",burn:"на той же цели есть горение",weak:"на той же цели есть слабость",vulnerable:"та же цель уязвима",block:"у героя есть броня"};
 const effectNames={damage:"баз. урона",block:"баз. брони",draw:"карта",heal:"баз. лечения",weak:"слабости",vulnerable:"уязвимости",bleed:"кровотечения",poison:"яда",burn:"горения"};
 const rows=[
  ["assassin","bleed","Кровавая стая","wolf","hands","assassin_bleed_relic","apply","scaler","bleed",{bleed:2,block:3}],
  ["assassin","poison","Чёрное противоядие","raven","ring","assassin_poison_relic","apply","heavy","poison",{poison:2,block:4}],
  ["assassin","execution","Последнее перо","owl","weapon","assassin_execution_relic","vuln","finish","vulnerable",{damage:4,weak:1}],
  ["bishop","exorcism","Печать ночного хора","bat","amulet","bishop_exorcism_relic","weaken","heavy","weak",{damage:3,vulnerable:1}],
  ["bishop","healing","Завет пепельного волка","wolf","belt","bishop_healing_relic","heal","blockdraw","block",{heal:4,block:4}],
  ["bishop","buffs","Небесный бастион","golem","chest","bishop_buffs_relic","strength","armed",null,{block:5,draw:1}],
  ["dragonkin","fire_dragon","Перо живого огня","raven","weapon","dragonkin_fire_relic","apply","aoe","burn",{burn:2}],
  ["dragonkin","ice_dragon","Ледяное перо совы","owl","head","dragonkin_ice_relic","block1","apply","block",{block:5,weak:1}],
  ["dragonkin","black_dragon","Чёрная линька","bat","ring","dragonkin_black_relic","apply","scaler","poison",{poison:2,weak:1}],
  ["destroyer","fists","Каменный шквал","golem","hands","destroyer_fists_relic","cheap","multi",null,{block:4,bleed:1}],
  ["destroyer","greatsword","Коготь сокрушителя","wolf","weapon","destroyer_greatsword_relic","block1","heavy","block",{vulnerable:1,damage:3}],
  ["destroyer","wand_shield","Сумрачный оберег","raven","offhand","destroyer_wand_shield_relic","blockdraw","atk1","block",{block:6}],
  ["elemental","darkness","Затмение бездны","owl","amulet","elemental_darkness_relic","weaken","scaler","weak",{damage:4,weak:1}],
  ["elemental","water","Живая вода","bat","belt","elemental_water_relic","block1","heal","block",{draw:1,block:4}],
  ["elemental","earth","Каменное сердце","golem","chest","elemental_earth_relic","block1","armed","block",{weak:1,block:5}],
  ["duelist","dual_swords","Танец ворона","raven","hands","duelist_dual_swords_relic","cheap","multi",null,{bleed:1,draw:1}],
  ["duelist","sword_shield","Несгибаемый страж","golem","offhand","duelist_sword_shield_relic","retain","scaler","block",{block:5,vulnerable:1}],
  ["duelist","rapier","Око клинка","owl","weapon","duelist_rapier_relic","vuln","finish","vulnerable",{damage:3,draw:1}],
  ["shaman","spirits","Шёпот крыльев","bat","amulet","shaman_spirits_relic","weaken","scaler","weak",{draw:1,block:4}],
  ["shaman","dark_gods","Пир теней","raven","ring","shaman_dark_gods_relic","apply","heavy","poison",{poison:1,weak:1}],
  ["shaman","nature","Песнь корней","wolf","boots","shaman_nature_relic","block1","heal","block",{heal:4,block:5}]
 ];
 const gearModes={bleed:"pair",poison:"rune",execution:"refine",exorcism:"rune",healing:"pair",buffs:"refine",fire_dragon:"rune",ice_dragon:"pair",black_dragon:"refine",fists:"pair",greatsword:"refine",wand_shield:"rune",darkness:"rune",water:"pair",earth:"refine",dual_swords:"pair",sword_shield:"refine",rapier:"rune",spirits:"refine",dark_gods:"rune",nature:"pair"};
 const BUILDS=Object.freeze(Object.fromEntries(rows.map(([classId,branch,name,familiar,slot,relic,first,second,condition,effect])=>[branch,Object.freeze({classId,branch,name,familiar,slot,gearMode:gearModes[branch],pairedSlot:slot==="weapon"?"chest":"weapon",relic,first:branch+"_x_"+first,second:branch+"_x_"+second,condition,effect:Object.freeze(effect),text:Object.entries(effect).map(([key,v])=>"+"+v+" "+effectNames[key]).join(", ")})])));
 const playable=card=>!!card&&!["status","curse"].includes(card.type)&&!card.effects?.unplayable&&card.sourceType!=="equipment"&&!card.battleTemporary&&!card.temporary&&!card.battleGenerated&&!card.sabotageSource&&!card.autoTemporary&&!card.reaction&&!card.arenaObjectAction;
 const branchOf=c=>typeof c?.branch==="object"?c.branch?.id||c.branch?.branchId:c?.branch;
 const gearSlot=value=>Number.isInteger(value)?slots[value]:value==="legs"?"boots":value==="accessory"?"amulet":value;
 function gearMatches(c,r){
  const gear=(Array.isArray(c?.gear)?c.gear:[]).filter(item=>item&&item.type==="equipment"&&!item.legacyEquipment&&(item.classId||item.class_id)===r.classId);
  const main=gear.find(item=>gearSlot(item.slot)===r.slot);if(!main)return false;
  if(r.gearMode==="pair")return gear.some(item=>gearSlot(item.slot)===r.pairedSlot&&item!==main&&(!item.id||!main.id||item.id!==main.id));
  if(r.gearMode==="rune"){
   const gems=Array.isArray(main.installedGems)&&main.installedGems.length?main.installedGems:Array.isArray(main.sockets)?main.sockets:[];
   return Number(main.refine)>=6||gems.some(gem=>{const stone=gem?.stoneType||gem?.stone_type;return stone?.class_id===r.classId&&stone?.branch_id===r.branch&&Number(gem.level)>=1;});
  }
  return Number(main.refine)>=3;
 }
 function gearLabel(r){
  if(r.gearMode==="pair")return slotNames[r.slot]+" + "+slotNames[r.pairedSlot]+" своего класса (оба надеты)";
  if(r.gearMode==="rune")return slotNames[r.slot]+" своего класса: заточка +6 или вставленный камень этой специализации";
  return slotNames[r.slot]+" своего класса, заточенный на +3 и выше";
 }
 function cardsIn(c,state){return [...["deck","hand","discard","exhaustPile"].flatMap(p=>Array.isArray(c?.[p])?c[p]:[]),state?.reservedReaction?.card,state?.chargedSpell?.card].filter(playable).map(card=>card.id);}
 function lockedFamiliar(c){const stage=c?.run?.stage,rec=stage?.familiarV1,map=c?.run?.expeditionMap;if(!c?.run?.active||!c.run.id||!stage||!rec?.opened)return null;const key=JSON.stringify([c.id,c.run.id,stage.stage,stage.expedition?map?.seed||"":null,stage.expedition?map?.currentNodeId||stage.expeditionEncounterIndex||0:null]);return rec.key===key?rec.id:null;}
 function requirements(c,recipe=BUILDS[branchOf(c)],state=null,deckIds=null){
  if(!recipe)return {ready:false,branch:false,relic:false,familiar:false,gear:false,first:false,second:false};
  const ids=Array.isArray(deckIds)?deckIds:cardsIn(c,state);
  const selected=state?lockedFamiliar(c):c?.towerTrail?.familiar;
  const checks={branch:recipe.classId===c?.classId&&recipe.branch===branchOf(c),relic:Array.isArray(c?.relics)&&c.relics.includes(recipe.relic),familiar:selected===recipe.familiar,gear:gearMatches(c,recipe),first:ids.includes(recipe.first),second:ids.includes(recipe.second)};
  return {...checks,ready:Object.values(checks).every(Boolean)};
 }
 function legend(c,r,state=null,deckIds=null){
  const cards=new Set((Array.isArray(deckIds)?deckIds:cardsIn(c,state)).filter(id=>typeof id==="string"&&id.startsWith(r.branch+"_x_"))).size;
  const gear=new Set((c.gear||[]).filter(i=>i&&i.type==="equipment"&&!i.legacyEquipment&&(i.classId||i.class_id)===r.classId).map(i=>gearSlot(i.slot)).filter(s=>slots.includes(s))).size;
  const ready=cards>=5&&gear>=3&&requirements(c,r,state,deckIds).ready;
  const extra=r.branch==="bleed"?{damage:5,bleed:2}:r.condition==="block"||r.slot==="chest"?{block:7,heal:2}:r.effect.damage||r.effect.bleed||r.effect.burn||r.effect.poison?{damage:6,block:2}:{block:5,draw:1};
  const text=Object.entries(extra).map(([k,n])=>"+"+n+" "+effectNames[k]).join(", ");
  return {ready,cards,gear,extra,text};
 }
 function validBattle(c,state){
  const stage=c?.run?.stage;return !!(c&&state&&stage&&state.characterId===c.id&&Number(state.stage)===Number(stage.stage)&&state.actor?.type==="player"&&!state.guildRaid&&!state.dailyBoss&&!state.towerFloor&&!state.training&&!state.endlessChallenge&&!c.run.dailyChallengeActive&&!stage.temporaryEncounterType&&!stage.autoReplay&&!stage.secretFloorNodeId&&lockedFamiliar(c)&&Number.isInteger(Number(state.round))&&Number(state.round)>0);
 }
 function matchingTarget(r,state,record,target){
  if(!r.condition)return true;
  if(r.condition==="block")return Number(state.cardBlock)>0;
  return !!(target&&target.alive&&Number(target.hp)>0&&target.index===record.targetIndex&&Number(target[r.condition])>0);
 }
 function plan(c,card,target,state){
  if(!validBattle(c,state)||!playable(card))return null;
  const r=BUILDS[branchOf(c)],record=state.deepBuildV1;
  if(!r||!requirements(c,r,state).ready||record?.used||card.classId!==r.classId||card.branchId!==r.branch)return null;
  if(card.id===r.first)return{kind:"prime",id:r.branch,name:r.name,round:Number(state.round),targetIndex:target?.index??null};
  if(card.id!==r.second||record?.id!==r.branch||Number(record?.armedRound)!==Number(state.round)||!matchingTarget(r,state,record,target))return null;
  const tier=legend(c,r,state),effect={...r.effect};
  if(tier.ready)for(const [k,n] of Object.entries(tier.extra))effect[k]=(effect[k]||0)+n;
  return{kind:"trigger",id:r.branch,name:tier.ready?"★ "+r.name:r.name,text:r.text+(tier.ready?", "+tier.text:""),effect,round:Number(state.round),targetIndex:target?.index??null};
 }
 function apply(c,card,target,state,effects){const p=plan(c,card,target,state);if(p?.kind==="trigger")for(const [key,value] of Object.entries(p.effect))effects[key]=(Number(effects[key])||0)+value;return p;}
 function commit(c,card,target,state){
  const p=plan(c,card,target,state);if(!p)return null;
  state.deepBuildV1=p.kind==="prime"?{id:p.id,armedRound:p.round,targetIndex:p.targetIndex,used:false}:{id:p.id,armedRound:p.round,targetIndex:p.targetIndex,used:true};
  return p;
 }
 return Object.freeze({BUILDS,slots:slotNames,familiars,conditions,gearLabel,requirements,legend,plan,apply,commit});
});
