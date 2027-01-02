(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.TowerboundReworkCore=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const clone=value=>JSON.parse(JSON.stringify(value));
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const dayKey=timestamp=>new Date(timestamp).toISOString().slice(0,10);
 const durableCombatCard=card=>!!card&&typeof card==="object"&&!card.autoTemporary&&!card.sabotageSource&&!card.battleGenerated&&card.battleTemporary!==true&&card.temporary!==true&&!["generated","jam"].includes(card.battleOrigin);
 // The entire real encounter, including summoned adds, must be cleared.
 // Swift routes still skip ordinary loot, but first-time boss milestones
 // always grant a small guaranteed existing material reward.
 function bossFirstClearReward(stage,firstClear,done,excluded){
  if(!stage||!firstClear||!done||excluded||stage.autoReplay||stage.temporaryEncounterType||stage.encounterResolution||stage.expedition&&!stage.expeditionFinal||!Array.isArray(stage.mobs)||!Array.isArray(stage.killedIndices))return 0;
  if(!stage.mobs.some(m=>m?.type==="boss")||!stage.mobs.every((_,i)=>stage.killedIndices.includes(i)))return 0;
  const floor=Math.max(1,Math.min(250,Math.floor(Number(stage.stage)||1)));
  return floor>=10?10+2*Math.floor((floor-1)/50):0;
 }

 // Gate wardens belong to expedition finals only. The ten-floor archive,
 // checkpoint and rematch IDs remain tied to the original campaign roster.
 const sentries=[
  ["Паломник печати","poison"],["Костяная гончая","bleed"],["Ворон-ключник","saboteur"],["Живой ковчег","tank"],
  ["Угольный рог","bleed"],["Ведьма костра","poison"],["Лавовый жук","tank"],["Тюремщик горна","saboteur"],
  ["Утопший копейщик","bleed"],["Сирена глубин","poison"],["Певчая отлива","saboteur"],["Рифовый страж","tank"],
  ["Громовой латник","tank"],["Сильфида бури","bleed"],["Латунный змей","poison"],["Ковач рун","saboteur"],
  ["Око пустоты","poison"],["Стрелок сумрака","saboteur"],["Жнец костей","bleed"],["Двуликий шут","tank"]
 ];
 const keepers=[
  ["Аурея Восковая","guard heavy double bleed","Семь свечей"],
  ["Бурый звонарь","quake guard double heavy","Погребальный звон"],
  ["Судья без лица","hex guard bleed heavy","Весы приговора"],
  ["Король терний","bleed drain guard double","Дикая охота"],
  ["Вулканар","heavy quake guard double","Разлом кальдеры"],
  ["Феникс Алара","drain double hex heavy","Второе пламя"],
  ["Бык Каторги","bleed heavy quake guard","Якорь каторги"],
  ["Аспид пепла","poison guard drain heavy","Пепельный яд"],
  ["Адмирал Нерей","double guard bleed heavy","Затонувший флот"],
  ["Отец глубин","hex drain quake guard","Голос пучины"],
  ["Чёрная Жемчужина","mirror poison double drain","Ожерелье утопленников"],
  ["Водолаз Тартар","guard quake heavy hex","Толща воды"],
  ["Ковач небес","double quake guard heavy","Четыре молота"],
  ["Серафим часов","mirror double hex guard","Обратный отсчёт"],
  ["Иней Вечный","guard hex heavy quake","Белая мгла"],
  ["Змей Грозовых Врат","quake double bleed heavy","Раскол небес"],
  ["Мать затмения","hex mirror drain heavy","Мёртвое солнце"],
  ["Древо плача","drain poison guard quake","Голоса корней"],
  ["Князь Кровавой Клятвы","bleed mirror heavy double","Цена короны"],
  ["Оракул орбит","mirror hex quake heavy","Парад миров"]
 ].map(([name,order,opening],i)=>{
  const [a,b,c,d]=order.split(" ");
  return {id:"warden-"+(20+i),name,stage:5+50*Math.floor(i/4)+10*(i%4),
   pattern:[a,b,c,d],cycles:[[a,b,c,d],[b,c,a,d],[c,a,d,b],[d,b,a,c]],
   phases:[opening,"Пробуждение","Натиск","Последний обет"],
   accent:["#ffd079","#ff9661","#6ee5d9","#93cfff","#e49aff"][Math.floor(i/4)],icon:"♛"};
 });
 function gateAt(stage){return keepers.find(k=>k.stage===Number(stage))||null;}
 function gateFor(enemy,stage){
  const gate=gateAt(stage);
  return gate&&enemy?.type==="boss"&&enemy.mobId===gate.id?gate:null;
 }
 function expeditionFoe(mob,stage,index,final,heroic,roles){
  const gate=final&&gateAt(stage);
  if(gate){
   Object.assign(mob,{type:"boss",role:"boss",mobId:gate.id,name:gate.name,mechanic:null,heroicTrait:null,roleIcon:"",speed:1});
   return;
  }
  // Alternate native and new creatures, rotating the opening lineup each floor.
  const chapter=Math.floor((stage-1)/50),slot=(stage-1+index*2)%5;
  if(slot===4||index%2||final||stage%10===0||chapter<0||chapter>4)return;
  const i=chapter*4+slot,[name,role]=sentries[i];
  Object.assign(mob,{mobId:"sentry-"+i,name,role,roleIcon:roles[role]?.icon||"",speed:roles[role]?.speed||1,
   heroicTrait:heroic?(role==="tank"?"reflector":role==="poison"?"volatile":null):null});
 }
 const copyRanks=[1,3,7,15,30];
 const lootSources=new Set(["reward","risk_reward","altar","trial","elite_trophy"]);
 const scaledFields=["damage","damageAll","damagePerEnergy","damagePerPoison","damagePerBleed","damagePerCardPlayed","block","heal","nextAttackDamage"];
 function cardEvolution(account,id){
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  const earned=account.cardFinds?.[id]??(lootSources.has(account.discoveryBook?.cards?.[id]?.obtained?.source)?1:0);
  const copies=count(account.tomeCopies?.[id])+count(earned);
  const stars=copyRanks.filter(n=>copies>=n).length;
  const choice=account.cardEvolutionPaths?.[id];
  return {copies,stars,next:copyRanks[stars],bonus:[0,0,5,10,15,15][stars],choice:stars===5&&["blood","guard"].includes(choice)?choice:null};
 }
 function countCardFind(account,id,source,instanceId){
  if(!lootSources.has(source)||!instanceId)return;
  const recent=account.cardFindReceipts||[];
  const receipt=JSON.stringify([id,instanceId]);
  if(recent.includes(receipt))return;
  const previous=account.cardFinds?.[id]??(lootSources.has(account.discoveryBook?.cards?.[id]?.obtained?.source)?1:0);
  (account.cardFinds??={})[id]=(Number.isSafeInteger(previous)&&previous>0?previous:0)+1;
  account.cardFindReceipts=[...recent.slice(-63),receipt];
 }
 function evolvedEffects(account,card,source){
  if(!account||!card?.id||["curse","status"].includes(card.type))return source;
  const {bonus,choice}=cardEvolution(account,card.id);
  if(!bonus)return source;
  const result={...source};
  let scaled=false;
  for(const key of scaledFields)if(Number(source[key])>0){
   result[key]=Number(source[key])*(100+bonus)/100;scaled=true;
  }
  if(!scaled)result.block=bonus/5;
  if(choice==="blood")result.bleed=(Number(result.bleed)||0)+2;
  if(choice==="guard")result.block=(Number(result.block)||0)+4;
  return result;
 }
 function familiarBond(c,id){
  const row=c.towerTrail?.bonds?.[id],kills=Math.min(150,Math.max(0,Number(row?.kills)||0));
  const age=kills>=75?3:kills>=15?2:1;
  const life={...row?.life};if(kills<150||![4,5].includes(life.form))delete life.form;
  return {kills,age,life,alternate:age>=2&&row?.alternate===true};
 }
 function createEngine(balance,options){
  options=options||{};
  if(!balance||!balance.combat||!balance.xp_curve||!balance.map||!balance.classes)throw new Error("Конфигурация баланса заполнена не полностью");
  // Optional additive feature, loaded before the core in the browser. Node
  // unit fixtures import the exact same module; older VM fixtures remain safe.
  const refugeNG=globalThis.TowerboundRefugeNG||(typeof module!=="undefined"&&module.exports&&typeof require==="function"?require("./refuge-ngplus.js"):null);
  const random=options.random||(typeof window!=="undefined"&&window.TowerboundDailyRandom)||Math.random;
  const now=options.now||Date.now;
  const state=options.state||{account:{diamonds:0,premiumUntil:0,unlocks:[],cosmetics:[]},bank:{silver:0,transfers:{}},characters:[],activeCharacterId:null};
  // Reserve generated IDs within the engine, even under a fixed clock/RNG
  // (daily replay or previews). Never rename an existing saved item.
  const issuedIds=new Set(),visitedIds=new WeakSet();
  const reserveExisting=value=>{if(!value||typeof value!=="object"||visitedIds.has(value))return;visitedIds.add(value);if(typeof value.id==="string")issuedIds.add(value.id);Object.values(value).forEach(reserveExisting);};
  reserveExisting(state);
  const id=()=>{const base="tb-"+now().toString(36)+"-"+Math.floor(random()*1000000000).toString(36);let candidate=base,n=0;while(issuedIds.has(candidate))candidate=base+"-"+(++n).toString(36);issuedIds.add(candidate);return candidate;};
  const CRAFT_MATERIAL_STACK_LIMIT=1000;
  // Private, bounded run-event summary. A friend share is a separate explicit
  // operation; do not export the existing PvP ghost/build or player save.
  function validFriendRunGhost(value,classId){
   if(!value||value.class_id!==classId||!["assassin","bishop","dragonkin","destroyer","elemental","duelist","shaman"].includes(classId)||!Number.isInteger(value.level)||value.level<1||value.level>100||!Number.isInteger(value.event_floor)||value.event_floor<1||value.event_floor>250||!["defeat","victory"].includes(value.outcome)||value.outcome==="victory"&&value.event_floor!==250||typeof value.heroic!=="boolean")return null;
   return{class_id:classId,level:value.level,event_floor:value.event_floor,outcome:value.outcome,heroic:value.heroic};
  }
  function friendRunGhostSummary(characterId){const c=getChar(characterId);return validFriendRunGhost(c.friendRunGhost,c.classId);}
  function recordFriendRunGhost(c,stage,outcome){
   if(!c.run?.active||!c.run.stage||c.run.id==="training"||c.run.stage.autoReplay||c.run.autoReplayDeathPending||c.run.stage.temporaryEncounterType||c.run.dailyChallengeActive)return;
   const value=validFriendRunGhost({class_id:c.classId,level:c.level,event_floor:stage,outcome,heroic:!!c.heroic},c.classId);
   if(value)c.friendRunGhost=value;
  }

  function normalizeCraftMaterialStacks(character){
   const source=Array.isArray(character.bag)?character.bag:[],normalized=[],materialItems=[];
   character.run=character.run||{};
   character.run.foundItemIds=Array.isArray(character.run.foundItemIds)?character.run.foundItemIds:[];
   const foundItemIds=character.run.foundItemIds,mergedMaterialIds=new Set();
   let insertAt=-1,total=0,hasBossLoot=false,trackedInRun=false,changed=false,sawMaterial=false,otherAfterMaterial=false;
   for(const item of source){
    if(!item||item.type!=="craft_material"){
     if(sawMaterial)otherAfterMaterial=true;
     normalized.push(item);continue;
    }
    if(otherAfterMaterial)changed=true;
    sawMaterial=true;
    const quantity=Math.max(0,Math.floor(Number(item.quantity)||1));
    if(!quantity){changed=true;continue;}
    if(!item.id){item.id=id();changed=true;}
    if(insertAt<0)insertAt=normalized.length;
    materialItems.push(item);
    mergedMaterialIds.add(item.id);
    total+=quantity;
    hasBossLoot=hasBossLoot||!!item.bossLoot;
    if(foundItemIds.includes(item.id)||(item.foundRunId&&item.foundRunId===character.run.id))trackedInRun=true;
   }
   if(materialItems.length&&total>0){
    const stackCount=Math.ceil(total/CRAFT_MATERIAL_STACK_LIMIT),stacks=[];
    if(materialItems.length!==stackCount)changed=true;
    let remaining=total;
    for(let index=0;remaining>0;index++){
     const quantity=Math.min(CRAFT_MATERIAL_STACK_LIMIT,remaining);
     const stack=materialItems[index]||{...clone(materialItems[0]),id:id()};
     if(!materialItems[index])changed=true;
     if(stack.quantity!==quantity)changed=true;
     stack.quantity=quantity;
     if(hasBossLoot){if(!stack.bossLoot)changed=true;stack.bossLoot=true;}
     else if(stack.bossLoot){changed=true;delete stack.bossLoot;}
     if(trackedInRun&&character.run.id&&stack.foundRunId!==character.run.id){stack.foundRunId=character.run.id;changed=true;}
     stacks.push(stack);
     remaining-=quantity;
    }
    normalized.splice(insertAt,0,...stacks);
    if(trackedInRun){
     const updatedFoundItemIds=foundItemIds.filter(foundId=>!mergedMaterialIds.has(foundId));
     for(const stack of stacks)if(!updatedFoundItemIds.includes(stack.id))updatedFoundItemIds.push(stack.id);
     if(updatedFoundItemIds.length!==foundItemIds.length||updatedFoundItemIds.some((foundId,index)=>foundId!==foundItemIds[index]))changed=true;
     character.run.foundItemIds=updatedFoundItemIds;
    }
   }else if(materialItems.length){changed=true;}
   character.bag=normalized;
   return changed;
  }
  function addCraftMaterialStack(character,amount,metadata){
   const total=Math.max(0,Math.floor(Number(amount)||0));
   if(!total)return[];
   character.bag=Array.isArray(character.bag)?character.bag:[];
   let remaining=total;const changes=[];
   for(const stack of character.bag){
    if(!stack||stack.type!=="craft_material")continue;
    const current=Math.max(0,Math.floor(Number(stack.quantity)||0));
    const space=CRAFT_MATERIAL_STACK_LIMIT-current;
    if(space<=0)continue;
    const added=Math.min(space,remaining);
    stack.quantity=current+added;remaining-=added;
    if(metadata?.bossLoot)stack.bossLoot=true;
    changes.push({item:stack,added});
    if(!remaining)break;
   }
   while(remaining>0){
    const added=Math.min(CRAFT_MATERIAL_STACK_LIMIT,remaining),item={id:id(),type:"craft_material",quantity:added};
    if(metadata?.foundRunId)item.foundRunId=metadata.foundRunId;
    if(metadata?.bossLoot)item.bossLoot=true;
    character.bag.push(item);changes.push({item,added});remaining-=added;
   }
   return changes;
  }
  // A stale character schema flag can survive an older cloud hydration even
  // after real v3 loot has been acquired. The item's own current schema is
  // authoritative for retirement; only old gear belongs in the archive.
  function migrateEquipmentV3(character,priorGear){
   if((Number(character.equipmentSystemVersion)||0)<3){
    const current=item=>!!item&&item.type==="equipment"&&item.equipmentVersion===3&&item.legacyEquipment!==true;
    const modernOwned=priorGear.some(current)||character.bag.some(current);
    const retired=[...priorGear.filter(item=>item&&item.type!=="cosmetic"&&!current(item)),...character.bag.filter(item=>item?.type==="equipment"&&!current(item))];
    if(retired.length){
     const archive=Array.isArray(character.legacyEquipmentArchive)?character.legacyEquipmentArchive.slice():[];
     for(const item of retired){
      const existing=item.id?archive.findIndex(previous=>previous?.id===item.id):-1;
      if(existing<0)archive.push(clone(item));else archive[existing]=clone(item);
     }
     character.legacyEquipmentArchive=archive.slice(-180);
    }
    character.gear=priorGear.map(item=>item&&(item.type==="cosmetic"||current(item))?item:null);
    character.bag=character.bag.filter(item=>!item||item.type!=="equipment"||current(item));
    if(character.run?.snapshot&&typeof character.run.snapshot==="object"){
     // Use actual retained equipped items, not stale snapshot-only IDs or
     // inventory items. This keeps modern gear without resurrecting sold loot.
     character.run.snapshot.gear=modernOwned?Array.from({length:9},(_,i)=>character.gear[i]?clone(character.gear[i]):null):Array(9).fill(null);
    }
    if(!modernOwned||!character.equipmentGuaranteedAtStage||typeof character.equipmentGuaranteedAtStage!=="object"||Array.isArray(character.equipmentGuaranteedAtStage))character.equipmentGuaranteedAtStage={};
    character.equipmentSystemVersion=3;
   }else character.gear=priorGear;
  }
  // Shared schema normalization used at first load and authenticated rehydration.
  function normalizeHydratedState(){
  state.account={diamonds:0,premiumUntil:0,unlocks:[],cosmetics:[],unlockedCards:[],xp:0,pvpPoints:0,ghosts:[],pvpDaily:null,starterPackClaimed:false,equipmentCollection:{},...(state.account||{})};state.account.equipmentCollection=state.account.equipmentCollection&&typeof state.account.equipmentCollection==="object"&&!Array.isArray(state.account.equipmentCollection)?state.account.equipmentCollection:{};
  state.account.unlockedCards=Array.isArray(state.account.unlockedCards)?state.account.unlockedCards:[];
  state.bank=state.bank||{silver:0,transfers:{}};
  state.characters=state.characters||[];
  // Legacy letters belonged to the account. Preserve them once on the oldest hero.
  if(state.account.liraName && state.characters.length){
   const first=state.characters[0];
   if(!first.liraName || Number(first.liraName.n)<Number(state.account.liraName.n))first.liraName={...state.account.liraName};
   delete state.account.liraName;
  }
  for(const [id,n] of Object.entries(state.account.tomeCopies||{})){
   if(Number.isSafeInteger(n)&&n>0&&!state.account.unlockedCards.includes(id))state.account.unlockedCards.push(id);
  }
  state.characters.forEach(character=>{character.gender=character.gender==="female"?"female":"male";const priorGear=Array.isArray(character.gear)?character.gear:[];character.bag=Array.isArray(character.bag)?character.bag:[];migrateEquipmentV3(character,priorGear);character.gear=character.gear.slice(0,9);while(character.gear.length<9)character.gear.push(null);character.bag.forEach(item=>{if(item&&item.slot==="accessory")item.slot="amulet";});character.gear.forEach(item=>{if(item&&item.slot==="accessory")item.slot="amulet";});character.run=character.run||{};character.run.foundItemIds=Array.isArray(character.run.foundItemIds)?character.run.foundItemIds:[];normalizeCraftMaterialStacks(character);if(!Object.prototype.hasOwnProperty.call(character.run,"snapshot"))character.run.snapshot=null;character.run.campStopsUsed=Array.isArray(character.run.campStopsUsed)?character.run.campStopsUsed:[];character.deck=Array.isArray(character.deck)?character.deck:[];character.unlockedCards=Array.isArray(character.unlockedCards)?character.unlockedCards:[];character.relics=Array.isArray(character.relics)?character.relics:[];character.hand=Array.isArray(character.hand)?character.hand:[];character.discard=Array.isArray(character.discard)?character.discard:[];character.exhaustPile=Array.isArray(character.exhaustPile)?character.exhaustPile:[];character.combo=Math.max(0,Number(character.combo)||0);character.rage=Math.max(0,Number(character.rage)||0);character.charges=Math.max(0,Number(character.charges)||0);character.talents=character.talents&&typeof character.talents==="object"&&!Array.isArray(character.talents)?character.talents:{};character.talentPoints=Math.max(0,Number(character.talentPoints)||0,talentPointsForLevel(character.level));recalcParagon(character);});
  
  for(const c of state.characters){if(Object.prototype.hasOwnProperty.call(c,"friendRunGhost")){const summary=validFriendRunGhost(c.friendRunGhost,c.classId);if(summary)c.friendRunGhost=summary;else delete c.friendRunGhost;}}
  state.stash=Array.isArray(state.stash)?state.stash:[];
  state.season=state.season||null;
  state.weeklyRating=state.weeklyRating||[];
  }
  normalizeHydratedState();
  const classTable=balance.classes.classes;
  const RELICS_DATABASE=Object.freeze({
   bloodstone:{id:"bloodstone",name:"Кровавый камень",description:"В начале боя наносит 5 базового физического урона всем врагам. Учитываются уязвимости, сопротивление и щиты.",icon:"🩸",effect:{type:"start_damage_all",value:5}},
   steel_heart:{id:"steel_heart",name:"Стальное сердце",description:"В начале боя даёт 10 брони.",icon:"🛡️",effect:{type:"start_block",value:10}},
   greed:{id:"greed",name:"Жадность",description:"+50% серебра за бой, но −10% здоровья при входе в бой.",icon:"🪙",effect:{type:"gold_and_hp_tradeoff",value:{goldMultiplier:1.5,hpPenalty:0.1}}},
   assassin_blade:{id:"assassin_blade",name:"Клинок убийцы",description:"Первая атакующая карта в бою наносит двойной урон.",icon:"🗡️",effect:{type:"first_attack_multiplier",value:2}},
   scholar_lens:{id:"scholar_lens",name:"Линза мудреца",description:"Даёт дополнительный добор карты в начале боя.",icon:"🔮",effect:{type:"start_draw",value:1}},
   phoenix_feather:{id:"phoenix_feather",name:"Перо феникса",description:"В начале боя восстанавливает 5 здоровья.",icon:"🔥",effect:{type:"start_heal",value:5}},
   frost_sigil:{id:"frost_sigil",name:"Морозная печать",description:"В начале боя накладывает 1 слабость на всех врагов.",icon:"❄️",effect:{type:"start_weak_all",value:1}},
   war_drums:{id:"war_drums",name:"Боевые барабаны",description:"Все атакующие карты наносят на 2 урона больше.",icon:"🥁",effect:{type:"card_attack_bonus",value:2}},
   mirror_shard:{id:"mirror_shard",name:"Осколок зеркала",description:"Все карты защиты дают на 2 брони больше.",icon:"🪞",effect:{type:"card_block_bonus",value:2}},
   arcane_prism:{id:"arcane_prism",name:"Чародейская призма",description:"Усиливает магические карты на 2 урона.",icon:"💠",effect:{type:"card_spell_power",value:2}},
   hunter_mark:{id:"hunter_mark",name:"Метка охотника",description:"За победу над элитным противником получаешь на 25% больше серебра.",icon:"🎯",effect:{type:"elite_gold_multiplier",value:1.25}},
   lucky_coin:{id:"lucky_coin",name:"Счастливая монета",description:"В начале боя добирает 1 дополнительную карту.",icon:"🍀",effect:{type:"start_draw",value:1}},
   ancient_assassin_eye:{id:"ancient_assassin_eye",name:"Око Безмолвной Охоты",description:"Древняя реликвия Убийцы. В начале боя добирает 1 карту.",icon:"👁️",classId:"assassin",effect:{type:"start_draw",value:1}},
   ancient_bishop_chalice:{id:"ancient_bishop_chalice",name:"Чаша Первого Света",description:"Древняя реликвия Епископа. В начале боя восстанавливает 12 здоровья.",icon:"🏆",classId:"bishop",effect:{type:"start_heal",value:12}},
   ancient_dragon_heart:{id:"ancient_dragon_heart",name:"Сердце Древнего Дракона",description:"Древняя реликвия Драконита. В начале боя даёт 14 брони.",icon:"🐉",classId:"dragonkin",effect:{type:"start_block",value:14}},
   ancient_destroyer_gauntlet:{id:"ancient_destroyer_gauntlet",name:"Кулак Прародителя",description:"Древняя реликвия Разрушителя. Атакующие карты наносят +3 урона.",icon:"✊",classId:"destroyer",effect:{type:"card_attack_bonus",value:3}},
   ancient_elemental_prism:{id:"ancient_elemental_prism",name:"Призма Семи Истоков",description:"Древняя реликвия Владыки стихий. Магические карты усилены на 3 урона.",icon:"🔮",classId:"elemental",effect:{type:"card_spell_power",value:3}},
   ancient_duelist_mirror:{id:"ancient_duelist_mirror",name:"Зеркало Последнего Выпада",description:"Древняя реликвия Дуэлянта. Карты защиты дают +3 брони.",icon:"🪞",classId:"duelist",effect:{type:"card_block_bonus",value:3}},
   ancient_shaman_totem:{id:"ancient_shaman_totem",name:"Тотем Корней Мира",description:"Древняя реликвия Шамана. В начале боя накладывает слабость на всех врагов.",icon:"🪵",classId:"shaman",effect:{type:"start_weak_all",value:1}},
   assassin_bleed_relic:{id:"assassin_bleed_relic",name:"Клык алой жатвы",description:"Кровотечение: резонанс накладывает на 1 стак больше кровотечения.",icon:"🩸",classId:"assassin",branchId:"bleed",effect:{type:"branch_synergy_bonus",value:1}},
   assassin_poison_relic:{id:"assassin_poison_relic",name:"Флакон чёрного миазма",description:"Яды: резонанс накладывает на 1 стак больше яда.",icon:"☠️",classId:"assassin",branchId:"poison",effect:{type:"branch_synergy_bonus",value:1}},
   assassin_execution_relic:{id:"assassin_execution_relic",name:"Печать последнего приговора",description:"Уничтожение: резонанс усиливается на 1 ступень.",icon:"⚔️",classId:"assassin",branchId:"execution",effect:{type:"branch_synergy_bonus",value:1}},
   bishop_exorcism_relic:{id:"bishop_exorcism_relic",name:"Кадило изгнания",description:"Изгнание: резонанс накладывает на 1 стак больше слабости.",icon:"✝️",classId:"bishop",branchId:"exorcism",effect:{type:"branch_synergy_bonus",value:1}},
   bishop_healing_relic:{id:"bishop_healing_relic",name:"Чаша милосердия",description:"Лечение: резонанс восстанавливает дополнительно 1 HP.",icon:"💚",classId:"bishop",branchId:"healing",effect:{type:"branch_synergy_bonus",value:1}},
   bishop_buffs_relic:{id:"bishop_buffs_relic",name:"Гимн вечной доблести",description:"Усиления: резонанс повышает силу ещё на 10%.",icon:"📜",classId:"bishop",branchId:"buffs",effect:{type:"branch_synergy_bonus",value:1}},
   dragonkin_fire_relic:{id:"dragonkin_fire_relic",name:"Сердце первородного пламени",description:"Огненный дракон: резонанс накладывает на 1 стак больше горения.",icon:"🔥",classId:"dragonkin",branchId:"fire_dragon",effect:{type:"branch_synergy_bonus",value:1}},
   dragonkin_ice_relic:{id:"dragonkin_ice_relic",name:"Осколок вечной мерзлоты",description:"Ледяной дракон: резонанс даёт дополнительную броню.",icon:"❄️",classId:"dragonkin",branchId:"ice_dragon",effect:{type:"branch_synergy_bonus",value:1}},
   dragonkin_black_relic:{id:"dragonkin_black_relic",name:"Око чёрной кометы",description:"Чёрный дракон: резонанс усиливает поглощение жизненной силы.",icon:"🌑",classId:"dragonkin",branchId:"black_dragon",effect:{type:"branch_synergy_bonus",value:1}},
   destroyer_fists_relic:{id:"destroyer_fists_relic",name:"Костяные кастеты титана",description:"Кастеты: резонанс усиливает удар или защитную стойку.",icon:"👊",classId:"destroyer",branchId:"fists",effect:{type:"branch_synergy_bonus",value:1}},
   destroyer_greatsword_relic:{id:"destroyer_greatsword_relic",name:"Руна раскалывателя гор",description:"Двуручный меч: резонанс усиливает пробивающий удар.",icon:"🗡️",classId:"destroyer",branchId:"greatsword",effect:{type:"branch_synergy_bonus",value:1}},
   destroyer_wand_shield_relic:{id:"destroyer_wand_shield_relic",name:"Сердцевина рунического бастиона",description:"Жезл и щит: резонанс усиливает броню и следующую атаку.",icon:"🛡️",classId:"destroyer",branchId:"wand_shield",effect:{type:"branch_synergy_bonus",value:1}},
   elemental_darkness_relic:{id:"elemental_darkness_relic",name:"Слеза бездны",description:"Тьма: резонанс усиливает уязвимость противника.",icon:"🌘",classId:"elemental",branchId:"darkness",effect:{type:"branch_synergy_bonus",value:1}},
   elemental_water_relic:{id:"elemental_water_relic",name:"Жемчужина прилива",description:"Вода: резонанс даёт дополнительный добор и энергию.",icon:"💧",classId:"elemental",branchId:"water",effect:{type:"branch_synergy_bonus",value:1}},
   elemental_earth_relic:{id:"elemental_earth_relic",name:"Ядро древней горы",description:"Земля: резонанс укрепляет броню и ослабляет врага.",icon:"🪨",classId:"elemental",branchId:"earth",effect:{type:"branch_synergy_bonus",value:1}},
   duelist_dual_swords_relic:{id:"duelist_dual_swords_relic",name:"Парные клинки ветра",description:"Парные мечи: резонанс усиливает удар и добор.",icon:"⚔️",classId:"duelist",branchId:"dual_swords",effect:{type:"branch_synergy_bonus",value:1}},
   duelist_sword_shield_relic:{id:"duelist_sword_shield_relic",name:"Эгида последнего стража",description:"Меч и щит: резонанс укрепляет защиту и контратаку.",icon:"🛡️",classId:"duelist",branchId:"sword_shield",effect:{type:"branch_synergy_bonus",value:1}},
   duelist_rapier_relic:{id:"duelist_rapier_relic",name:"Игла идеального рипоста",description:"Шпага: резонанс усиливает точный выпад.",icon:"🤺",classId:"duelist",branchId:"rapier",effect:{type:"branch_synergy_bonus",value:1}},
   shaman_spirits_relic:{id:"shaman_spirits_relic",name:"Тотем тысячи голосов",description:"Духи: резонанс усиливает яд и кровотечение.",icon:"🪶",classId:"shaman",branchId:"spirits",effect:{type:"branch_synergy_bonus",value:1}},
   shaman_dark_gods_relic:{id:"shaman_dark_gods_relic",name:"Идол голодного божества",description:"Тёмные боги: резонанс усиливает урон и уязвимость.",icon:"🗿",classId:"shaman",branchId:"dark_gods",effect:{type:"branch_synergy_bonus",value:1}},
   shaman_nature_relic:{id:"shaman_nature_relic",name:"Сердце корневого леса",description:"Природа: резонанс усиливает яд, слабость и лечение.",icon:"🌿",classId:"shaman",branchId:"nature",effect:{type:"branch_synergy_bonus",value:1}},
  });
  // Echoes are inert, character-local receipts. Never inspect a real relic as
  // salvageable, even if a legacy save contains duplicate permanent IDs.
  const RELIC_ECHO_CAP=25;
  const echoFloor=stage=>Number.isInteger(stage)&&stage>=1&&stage<=Math.min(250,Number(balance.map.total_stages)||250)&&stage%Math.max(1,Number(balance.map.boss_every)||10)===0;
  const echoId=(character,stage)=>"relic-echo-"+String(character.id)+"-"+stage;
  // Ordinary consumables only. Fixed weekly offer IDs are also the idempotency
  // key; the immutable receipts stay outside run/checkpoint and survive refill.
  const DUST_OFFERS=Object.freeze([
   Object.freeze({id:"heal25",name:"Зелье исцеления · 25%",cost:1,quantity:1,type:"healing_potion",healFraction:.25}),
   Object.freeze({id:"antidotes",name:"Противоядие ×2",cost:1,quantity:2,type:"antidote"})
  ]);
  function dustWeekAt(time){const d=new Date(time);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):null;}
  const dustReceiptId=(character,week,offerId)=>"dust-exchange:"+String(character.id)+":"+week+":"+offerId;
  function dustExchangeReceipts(character,ledger){
   const rows=ledger.exchangeReceipts===undefined?[]:ledger.exchangeReceipts;
   if(!Array.isArray(rows)||rows.length>RELIC_ECHO_CAP)return null;
   const ids=new Set();let spent=0,lastWeek="";
   for(const row of rows){
    const offer=DUST_OFFERS.find(item=>item.id===row?.offerId);
    if(!row||!offer||!Number.isFinite(row.createdAt)||row.createdAt<0||row.week!==dustWeekAt(row.createdAt)||typeof row.week!=="string"||row.week<lastWeek||row.id!==dustReceiptId(character,row.week,row.offerId)||ids.has(row.id)||row.cost!==offer.cost||row.quantity!==offer.quantity)return null;
    ids.add(row.id);spent+=row.cost;lastWeek=row.week;
   }
   return {rows,spent,lastWeek};
  }
  function relicRecyclingLedger(character){
   const data=character.relicRecycling;
   if(data===undefined)return{version:1,dust:0,echoes:[]};
   if(!data||data.version!==1||!Number.isInteger(data.dust)||data.dust<0||data.dust>RELIC_ECHO_CAP||!Array.isArray(data.echoes)||data.echoes.length>RELIC_ECHO_CAP)return null;
   const floors=new Set(),ids=new Set();let recycled=0;
   for(const row of data.echoes){
    if(!row||!echoFloor(row.stage)||row.id!==echoId(character,row.stage)||floors.has(row.stage)||ids.has(row.id)||typeof row.relicId!=="string"||!Object.hasOwn(RELICS_DATABASE,row.relicId)||typeof row.locked!=="boolean"||typeof row.recycled!=="boolean"||!Number.isFinite(row.createdAt)||row.createdAt<0||row.recycled&&(!Number.isFinite(row.recycledAt)||row.recycledAt<row.createdAt)||!row.recycled&&row.recycledAt!=null)return null;
    floors.add(row.stage);ids.add(row.id);if(row.recycled)recycled++;
   }
   const exchange=dustExchangeReceipts(character,data);if(!exchange||data.dust+exchange.spent!==recycled)return null;
   return data;
  }
  function getRelicRecyclingSnapshot(characterId){
   const character=getChar(characterId),data=relicRecyclingLedger(character);
   return data?{valid:true,dust:data.dust,capacity:RELIC_ECHO_CAP,echoes:clone(data.echoes)}:{valid:false,dust:0,capacity:RELIC_ECHO_CAP,echoes:[],reason:"Журнал эх повреждён; разбор приостановлен."};
  }
  function grantEmptyBossEcho(character,stageData,stage){
   if(!echoFloor(stage)||stageData.temporaryEncounterType||stageData.autoReplay||character.run.dailyChallengeActive||stageData.expedition&&!stageData.expeditionFinal||stageData.expeditionRoute==="swift")return null;
   const ledger=relicRecyclingLedger(character);if(!ledger||ledger.echoes.length>=RELIC_ECHO_CAP||ledger.echoes.some(row=>row.stage===stage))return null;
   const eligible=Object.values(RELICS_DATABASE).filter(relic=>relicEligible(relic,character)&&(character.relics||[]).includes(relic.id)).map(relic=>relic.id).sort();
   if(!eligible.length)return null;
   const row={id:echoId(character,stage),stage,relicId:eligible[(Math.floor(stage/Math.max(1,Number(balance.map.boss_every)||10))-1)%eligible.length],locked:false,recycled:false,createdAt:now()};
   ledger.echoes.push(row);character.relicRecycling=ledger;return clone(row);
  }
  function editableRelicEcho(characterId,id){
   const character=getChar(characterId);
   if(state.activeCharacterId!==character.id||character.run.stage)throw new Error("Эха можно менять только у выбранного героя между боями");
   const ledger=relicRecyclingLedger(character);if(!ledger)throw new Error("Журнал эх повреждён; разбор приостановлен");
   const row=ledger.echoes.find(item=>item.id===id&&!item.recycled);
   if(!row)throw new Error("Это эхо недоступно");
   return {character,ledger,row};
  }
  function setRelicEchoLock(characterId,id,value){
   if(typeof value!=="boolean")throw new Error("Неверное состояние защиты");
   const {character,ledger,row}=editableRelicEcho(characterId,id);row.locked=value;character.relicRecycling=ledger;return clone(row);
  }
  function recycleRelicEcho(characterId,id,options={}){
   if(options.confirmed!==true)throw new Error("Подтверди разбор эха");
   const {character,ledger,row}=editableRelicEcho(characterId,id);
   if(row.locked)throw new Error("Эхо защищено");
   if(ledger.dust>=RELIC_ECHO_CAP)throw new Error("Хранилище праха заполнено");
   const time=now();row.recycled=true;row.recycledAt=Math.max(row.createdAt,time);ledger.dust++;character.relicRecycling=ledger;
   return {quantity:1,dust:ledger.dust,echo:clone(row)};
  }
  function dustDeliveryPlan(character,offer,receiptId){
   const bag=character.bag;if(!Array.isArray(bag))return{reason:"Рюкзак повреждён"};
   const next=bag.slice();let addCount=offer.quantity;
   if(offer.type==="healing_potion"){
    const index=bag.findIndex(item=>item?.type==="healing_potion"&&item.healFraction===offer.healFraction),limit=Number(balance.healing.potion_stack_limit)+Math.max(0,Number(character.potionCapacityBonus)||0);
    if(!Number.isFinite(limit)||limit<1)return{reason:"Недоступна вместимость зелий"};
    if(index>=0){const item=bag[index];if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity+offer.quantity>limit)return{reason:"Стопка лечебных зелий заполнена"};next[index]={...item,quantity:item.quantity+offer.quantity};addCount=0;}
   }
   // Receipt-derived item IDs do not consume either game RNG or the item ID generator.
   const occupied=new Set([...(state.stash||[]),...(state.characters||[]).flatMap(c=>[...(c.bag||[]),...(c.gear||[])])].map(item=>item?.id).filter(Boolean));
   for(let i=0;i<addCount;i++){const id=receiptId+":item:"+i;if(occupied.has(id))return{reason:"Предмет этой операции уже существует"};next.push({id,type:offer.type,quantity:1,...(offer.type==="healing_potion"?{healFraction:offer.healFraction}:{})});}
   return{bag:next};
  }
  function dustExchangeView(character,time){
   const ledger=relicRecyclingLedger(character),week=dustWeekAt(time),receipts=ledger&&dustExchangeReceipts(character,ledger);
   const nextReset=week?Date.parse(week+"T00:00:00Z")+7*86400000:null;
   const baseReason=!ledger||!receipts?"Журнал праха повреждён":!week||week<receipts.lastWeek?"Дата обмена недоступна":state.activeCharacterId!==character.id||character.run.stage?"Обмен доступен между боями у выбранного героя":null;
   const offers=DUST_OFFERS.map(offer=>{
    const id=dustReceiptId(character,week,offer.id),used=!!receipts?.rows.some(row=>row.id===id);
    const reason=baseReason||(used?"Лимит недели исчерпан":ledger.dust<offer.cost?"Недостаточно праха":dustDeliveryPlan(character,offer,id).reason||null);
    return {...offer,remaining:used?0:1,available:!reason,reason};
   });
   return {valid:!!ledger&&!!receipts,dust:ledger?.dust||0,week,nextReset,offers,receipts:receipts?clone(receipts.rows):[]};
  }
  function getRelicDustExchangeSnapshot(characterId){return dustExchangeView(getChar(characterId),now());}
  function exchangeRelicDust(characterId,offerId,expectedWeek,options={}){
   if(options.confirmed!==true)throw new Error("Подтверди обмен праха");
   const character=getChar(characterId),time=now(),view=dustExchangeView(character,time),offer=view.offers.find(item=>item.id===offerId);
   if(!view.week||expectedWeek!==view.week)throw new Error("Неделя обмена обновилась; открой обменник снова");
   if(!offer||!offer.available)throw new Error(offer?.reason||"Неизвестный обмен");
   const ledger=relicRecyclingLedger(character),existing=dustExchangeReceipts(character,ledger),id=dustReceiptId(character,view.week,offer.id);
   const delivery=dustDeliveryPlan(character,offer,id);if(delivery.reason)throw new Error(delivery.reason);
   const row={id,week:view.week,offerId:offer.id,cost:offer.cost,quantity:offer.quantity,createdAt:time};
   // Prepare both sides before committing; no purchase/refund, external callback,
   // random loot, separate save or partial mutation.
   const next={...ledger,dust:ledger.dust-offer.cost,exchangeReceipts:[...existing.rows,row]};
   character.bag=delivery.bag;character.relicRecycling=next;
   return {receipt:clone(row),dust:next.dust};
  }
  function relicEligible(relic,character){return !!relic&&(!relic.classId||(relic.classId===character.classId&&(!relic.branchId||relic.branchId===character.branch))); }
  const interpolation=(rows,value,xKey,yKey)=>{
   if(!Array.isArray(rows)||!rows.length)return 0;
   const sorted=rows.slice().sort((a,b)=>a[xKey]-b[xKey]);
   if(value<=sorted[0][xKey])return sorted[0][yKey];
   for(let i=1;i<sorted.length;i++){
    if(value<=sorted[i][xKey]){
     const a=sorted[i-1],b=sorted[i],t=(value-a[xKey])/(b[xKey]-a[xKey]);
     return a[yKey]+(b[yKey]-a[yKey])*t;
    }
   }
   const a=sorted[sorted.length-2]||sorted[0],b=sorted[sorted.length-1];
   if(a===b)return b[yKey];
   const t=(value-a[xKey])/(b[xKey]-a[xKey]);
   return a[yKey]+(b[yKey]-a[yKey])*t;
  };
  const accountLevel=()=>Math.min(balance.account.level_cap,1+Math.floor((state.account.xp||0)/balance.account.xp_per_level));
  // Election receipts contain only a closed poll ID and a curated modifier
  // ID. Never accept arbitrary effect values from the network and never
  // rewrite a character's deep-copied, locked run.season.
  function applySeasonElection(receipt){
   const length=(balance.seasons.season_length_days||90)*86400000,seasonId=Math.floor(now()/length);
   if(receipt?.source!=="closed_season_poll"||!Number.isSafeInteger(receipt.seasonId)||receipt.seasonId!==seasonId)return false;
   if(receipt.selectedChoice===null)return true; // no votes, preserve original selection
   const modifier=(balance.seasons.modifiers||[]).find(m=>m.id===receipt.selectedChoice);
   if(!modifier)return false;
   if(state.season?.id===seasonId){
    state.season.modifier=clone(modifier);
   }else state.season={id:seasonId,startedAt:seasonId*length,modifier:clone(modifier),firstClearRewardClaimed:false};
   return true;
  }
  const ensureSeason=()=>{
   const length=(balance.seasons.season_length_days||90)*86400000,seasonId=Math.floor(now()/length);
   if(!state.season||state.season.id!==seasonId){
    const pool=balance.seasons.modifiers||[],index=pool.length?Math.floor(random()*pool.length):0;
    state.season={id:seasonId,startedAt:seasonId*length,modifier:pool[index]?clone(pool[index]):null,firstClearRewardClaimed:false};
   }
   return state.season;
  };
  const dailyModifierForNow=()=>{
   const pool=balance.heroic.map_modifiers||[];
   return pool.length?clone(pool[Math.floor(now()/86400000)%pool.length]):null;
  };
  const temporaryModifierScopes=new Set(["training","guildRaid","dailyBoss","tower"]);
  const selectedModifier=id=>{
   const selected=(balance.run_modifiers?.modifiers||[]).find(item=>item.id===id);
   return selected?{...selected,...(selected.effects||{})}:null;
  };
  function modifierSources(season,daily,chosen,excluded=false){
   const seen=new Set(),entries=[];
   for(const [source,modifier] of [["season",season],["daily",daily],["run",chosen]]){
    const status=!modifier?"pending":excluded?"excluded":seen.has(modifier.id)?"duplicate":"active";
    if(status==="active")seen.add(modifier.id);
    // Normalize the old locked labels/effects in the derived plan, not in saved data.
    const normalized=modifier?.id==="swift_enemies"?{...modifier,name:"Натиск врагов +20%",enemy_damage_multiplier:1.2}:modifier?.id==="arcane_hunt"?{...modifier,description:"Первая платная карта боя −1 энергия, обычный лут −20%.",first_paid_card_discount:1}:modifier;
    entries.push({source,modifier:normalized||null,status});
   }
   return entries;
  }
  const runModifiers=character=>modifierSources(character.run?.season?.modifier,character.run?.dailyModifier,selectedModifier(character.run?.runModifierId),temporaryModifierScopes.has(character.run?.stage?.temporaryEncounterType)).filter(entry=>entry.status==="active").map(entry=>entry.modifier);
  // Read-only planning: no selecting/RNG/season roll, no state writes. The
  // same source precedence as combat/economy: season > day > one run choice.
  function getRunModifierPlan(characterId,candidateId){
   const c=state.characters.find(x=>x.id===(characterId||state.activeCharacterId));
   if(!c)throw new Error("Персонаж не найден");
   const run=c.run||{},locked=!!(run.active||run.stage),scope=run.stage?.temporaryEncounterType||"campaign",excluded=temporaryModifierScopes.has(scope);
   const offered=Array.isArray(run.offeredModifierIds)?run.offeredModifierIds:[];
   if(candidateId!==undefined&&(locked||!offered.includes(candidateId)||!selectedModifier(candidateId)))throw new Error(locked?"Условия текущего забега зафиксированы":"Выбери один из предложенных модификаторов");
   const seasonId=Math.floor(now()/((balance.seasons.season_length_days||90)*86400000));
   const season=locked?run.season?.modifier:(state.season?.id===seasonId?state.season.modifier:null);
   const daily=locked?run.dailyModifier:dailyModifierForNow();
   const selectedId=candidateId??run.runModifierId??(!locked?offered[0]:null),selected=selectedModifier(selectedId);
   const entries=modifierSources(season,daily,selected,excluded),active=entries.filter(entry=>entry.status==="active").map(entry=>entry.modifier);
   const product=key=>active.reduce((value,m)=>value*(m[key]||1),1);
   const multipliers={xp:product("reward_xp_multiplier"),silver:product("reward_silver_multiplier"),enemyDamage:product("enemy_damage_multiplier"),eliteChance:product("elite_chance_multiplier"),normalLoot:product("normal_loot_multiplier"),eliteLoot:product("elite_loot_multiplier"),cursed:active.filter(m=>m.id==="cursed_levels").reduce((v,m)=>v*(m.cursed_stage_multiplier||1),1),bossNoPotion:active.some(m=>m.boss_no_potion)};
   return clone({scope,locked,maxActive:3,maxSelected:1,legacyDailyChallenge:locked&&!excluded&&run.dailyChallengeActive?{id:String(run.dailyChallengeModifier||""),xpMultiplier:2}:null,autoSelected:!locked&&candidateId===undefined&&!run.runModifierId&&!!selected,selectedId:selected?.id||null,entries,activeIds:active.map(m=>m.id),multipliers});
  }
  const weekKey=()=>{const d=new Date(now());d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);};
  // Roadmap 47: distinct account-wide artisan journal. Only actual paid crafts and
  // actual material grants below can write progress; existing public weekly counters cannot.
  const ARTISAN_CONTRACTS=Object.freeze([
   {id:"craft",name:"Камень мастера",target:3,description:"Создай 3 камня усиления I уровня из ядер монстров.",metricLabel:"Создано камней",seal:"Печать ремесленника"},
   {id:"gather",name:"Поставка ядер",target:50,description:"Получи 50 ядер монстров за первую ручную победу над боссом этажа.",metricLabel:"Получено ядер",seal:"Печать добытчика"}
  ]);
  const ARTISAN_HISTORY_CAP=104;
  function validArtisanWeek(value){
   if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
   const d=new Date(value+"T00:00:00Z");
   return Number.isFinite(d.getTime())&&d.getUTCDay()===1&&d.toISOString().slice(0,10)===value;
  }
  function emptyArtisanLedger(week,history=[]){return {version:1,week,craftIds:[],dropReceipts:[],claims:[],history};}
  function artisanLedger(){
   const data=state.account.artisanContracts;
   if(data==null)return null;
   if(!data||data.version!==1||!validArtisanWeek(data.week)||!Array.isArray(data.craftIds)||data.craftIds.length>3||!Array.isArray(data.dropReceipts)||data.dropReceipts.length>50||!Array.isArray(data.claims)||data.claims.length>2||!Array.isArray(data.history)||data.history.length>ARTISAN_HISTORY_CAP)return false;
   if(data.craftIds.some(id=>typeof id!=="string"||!id||id.length>160)||new Set(data.craftIds).size!==data.craftIds.length)return false;
   const drops=new Set();let gathered=0;
   for(const row of data.dropReceipts){
    if(!row||typeof row.heroId!=="string"||!row.heroId||row.heroId.length>160||!Number.isInteger(row.stage)||row.stage<1||row.stage>Number(balance.map.total_stages)||row.stage%Math.max(1,Number(balance.map.boss_every)||10)!==0||!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>50)return false;
    const key=JSON.stringify([row.heroId,row.stage]);if(drops.has(key)||gathered>=50)return false;drops.add(key);gathered+=row.quantity;
   }
   const receipts=new Set();
   for(const [entries,current] of [[data.claims,true],[data.history,false]])for(const row of entries){
    if(!row||!validArtisanWeek(row.week)||!ARTISAN_CONTRACTS.some(x=>x.id===row.contractId)||row.id!==row.week+":"+row.contractId||receipts.has(row.id)||current&&row.week!==data.week||!current&&row.week>=data.week)return false;
    if(current&&(row.contractId==="craft"?data.craftIds.length<3:gathered<50))return false;
    receipts.add(row.id);
   }
   return data;
  }
  function artisanContext(){
   let current=null;try{current=weekKey();}catch(_){}
   const stored=artisanLedger();if(stored===false||!validArtisanWeek(current))return {valid:false,clockBlocked:true,ledger:emptyArtisanLedger(current||"")};
   if(!stored)return {valid:true,clockBlocked:false,ledger:emptyArtisanLedger(current)};
   if(current<stored.week)return {valid:true,clockBlocked:true,ledger:stored};
   if(current===stored.week)return {valid:true,clockBlocked:false,ledger:stored};
   const earliest=new Date(Date.parse(current+"T00:00:00Z")-52*7*86400000).toISOString().slice(0,10);
   const history=[...stored.history,...stored.claims].filter(row=>row.week>=earliest).sort((a,b)=>a.id.localeCompare(b.id)).slice(-ARTISAN_HISTORY_CAP);
   return {valid:true,clockBlocked:false,ledger:emptyArtisanLedger(current,history)};
  }
  function artisanProgress(ledger,id){return id==="craft"?ledger.craftIds.length:Math.min(50,ledger.dropReceipts.reduce((n,row)=>n+row.quantity,0));}
  function getArtisanContracts(cid){
   const c=getChar(cid),ctx=artisanContext(),ledger=ctx.ledger,contracts=ARTISAN_CONTRACTS.map(def=>{
    const progress=artisanProgress(ledger,def.id),claimed=ledger.claims.some(row=>row.contractId===def.id),complete=progress>=def.target;
    return {...def,progress,complete,claimed,canClaim:ctx.valid&&!ctx.clockBlocked&&!c.run.stage&&complete&&!claimed};
   });
   return {valid:ctx.valid,clockBlocked:ctx.clockBlocked,week:ledger.week,contracts,seals:clone([...ledger.history,...ledger.claims])};
  }
  function claimArtisanContract(cid,contractId,expectedWeek){
   const c=getChar(cid),ctx=artisanContext(),ledger=ctx.ledger,def=ARTISAN_CONTRACTS.find(q=>q.id===contractId);
   if(!def||!ctx.valid||ctx.clockBlocked||expectedWeek!==undefined&&expectedWeek!==ledger.week||c.run.stage||artisanProgress(ledger,contractId)<def.target||ledger.claims.some(row=>row.contractId===contractId))throw new Error("Печать контракта пока недоступна");
   // Journal seal only. No silver, power, XP, sellable item, unlock or currency.
   const receipt={id:ledger.week+":"+def.id,week:ledger.week,contractId:def.id};
   state.account.artisanContracts={...ledger,claims:[...ledger.claims,receipt]};return {...receipt,seal:def.seal};
  }
  function recordArtisanCraft(character,stone,cost,remaining){
   if(options.recordArtisanContracts===false||character.run?.stage?.temporaryEncounterType||remaining!==0||!Number.isInteger(cost)||cost<1||stone?.level!==1||typeof stone.id!=="string"||!stone.id||stone.id.length>160||!character.bag.includes(stone))return;
   const canonical=(balance.equipment.stone_types||[]).find(type=>type.id===stone.stoneType?.id&&type.class_id===character.classId&&type.branch_id===character.branch);
   if(!canonical||Object.keys(canonical).length!==Object.keys(stone.stoneType).length||Object.keys(canonical).some(key=>JSON.stringify(canonical[key])!==JSON.stringify(stone.stoneType[key])))return;
   const ctx=artisanContext(),ledger=ctx.ledger;if(!ctx.valid||ctx.clockBlocked||ledger.craftIds.length>=3||ledger.craftIds.includes(stone.id))return;
   state.account.artisanContracts={...ledger,craftIds:[...ledger.craftIds,stone.id]};
  }
  function recordArtisanDrop(character,stageData,stage,enemy,firstClear,materials){
   if(options.recordArtisanContracts===false||!firstClear||enemy?.type!=="boss"||stageData.temporaryEncounterType||stageData.autoReplay||character.run.dailyChallengeActive||stageData.expedition&&!stageData.expeditionFinal||stageData.expeditionRoute==="swift"||!Number.isInteger(stage)||stage<1||stage>Number(balance.map.total_stages)||stage%Math.max(1,Number(balance.map.boss_every)||10)!==0)return;
   const quantity=Math.min(50,materials.filter(item=>item?.type==="craft_material"&&Number.isInteger(item.quantity)&&item.quantity>0).reduce((sum,item)=>sum+item.quantity,0));
   if(quantity<1||typeof character.id!=="string"||!character.id||character.id.length>160)return;
   const ctx=artisanContext(),ledger=ctx.ledger;if(!ctx.valid||ctx.clockBlocked||artisanProgress(ledger,"gather")>=50||ledger.dropReceipts.some(row=>row.heroId===character.id&&row.stage===stage))return;
   state.account.artisanContracts={...ledger,dropReceipts:[...ledger.dropReceipts,{heroId:character.id,stage,quantity}]};
  }
  function weeklyState(c){const key=weekKey();if(!state.account.weekly||state.account.weekly.week!==key)state.account.weekly={week:key,progress:{},claimed:[]};return state.account.weekly;}
  function recordWeeklyProgress(c,metric,n){const w=weeklyState(c);w.progress[metric]=(w.progress[metric]||0)+Math.max(0,Number(n)||0);return w.progress[metric];}function recordWeeklyRun(c){if(c.run.weeklyCompletionCounted)return false;recordWeeklyProgress(c,"runs_completed",1);c.run.weeklyCompletionCounted=true;return true;}
  function weeklySnapshot(cid){const c=getChar(cid),w=weeklyState(c);return(balance.weekly_quests?.quests||[]).map(q=>({...clone(q),week:w.week,progress:w.progress[q.metric]||0,complete:(w.progress[q.metric]||0)>=q.target,claimed:w.claimed.includes(q.id)}));}
  function claimWeeklyQuest(cid,qid){const c=getChar(cid),w=weeklyState(c),q=weeklySnapshot(cid).find(x=>x.id===qid);if(!q||!q.complete||q.claimed)throw new Error("Еженедельное задание пока недоступно");w.claimed.push(qid);c.silver+=(q.reward.silver||0);if(q.reward.silver)syncCheckpointSilver(c);state.account.diamonds+=(q.reward.diamonds||0);const eventSeals=grantChronicleSeal("weekly",qid);return {...clone(q.reward),eventSeals};}
  function runModifierOptions(cid){const c=getChar(cid);if(c.run.active||c.run.stage)return[];if(!Array.isArray(c.run.offeredModifierIds)||c.run.offeredModifierIds.length!==3){const pool=(balance.run_modifiers?.modifiers||[]).slice(),picked=[];while(pool.length&&picked.length<3)picked.push(pool.splice(Math.floor(random()*pool.length),1)[0].id);c.run.offeredModifierIds=picked;}return c.run.offeredModifierIds.map(id=>(balance.run_modifiers.modifiers||[]).find(x=>x.id===id)).filter(Boolean).map(clone);}
  function setRunModifier(cid,mid){const c=getChar(cid);if(c.run.active||c.run.stage)throw new Error("Перед началом забега выбери модификатор");const m=(balance.run_modifiers?.modifiers||[]).find(x=>x.id===mid);if(!m)throw new Error("Неизвестный модификатор");if(!runModifierOptions(cid).some(x=>x.id===mid))throw new Error("Выбери один из трёх предложенных модификаторов");c.run.runModifierId=mid;return clone(m);}
  function reviveFromDeath(cid){const c=getChar(cid);if(c.run.autoReplayDeathPending)throw new Error("Сначала подтверди смерть персонажа");if(!c.run.stage)throw new Error("Нет активного боя для воскрешения");if(c.run.playerHp>0)throw new Error("Воскрешение доступно только после гибели");if(c.run.rescueUsed)throw new Error("В этом забеге воскрешение уже использовано");const stage=c.run.stage.stage||c.progress.currentStage,price=Math.max(5,Math.min(50,Math.round(5+(stage-50)*.225)));if((state.account.diamonds||0)<price)throw new Error("Нужно "+price+" алмазов");state.account.diamonds-=price;c.run.rescueUsed=true;c.run.playerHp=Math.max(1,Math.round(maxHp(c)*.5));c.run.active=true;return{price,hp:c.run.playerHp,maxHp:maxHp(c)};}
  function chapterForStage(stage){return(balance.chapters?.chapters||[]).find(x=>stage>=x.stages[0]&&stage<=x.stages[1])||null;}
  function buyCosmeticChest(cid){const chest=(balance.cosmetics?.chests||[]).find(x=>x.id===cid);if(!chest)throw new Error("Неизвестный сундук");const owned=state.account.cosmetics||(state.account.cosmetics=[]),pool=(balance.cosmetics.items||[]).filter(x=>chest.pool.includes(x.id)&&!owned.includes(x.id));if(!pool.length)throw new Error("Сбор сундука завершён");if((state.account.diamonds||0)<chest.price)throw new Error("Недостаточно алмазов");const item=pool[Math.floor(random()*pool.length)];state.account.diamonds-=chest.price;owned.push(item.id);return clone(item);}
  function equipCosmetic(cosmeticId){const item=(balance.cosmetics?.items||[]).find(x=>x.id===cosmeticId);if(!item||!(state.account.cosmetics||[]).includes(cosmeticId))throw new Error("Этот облик ещё не открыт");state.account.activeCosmetics=state.account.activeCosmetics||{};state.account.activeCosmetics[item.type]=item.id;return clone(item);}
  // Earned account cosmetics only; no purchase, RNG or character/card mutation.
  const cardAppearanceCatalog=()=>[{id:"classic",name:"Классика",requiredFloor:0},...(balance.cosmetics?.items||[]).filter(item=>item?.type==="card_appearance"&&["card_engraved","card_runic"].includes(item.id))];
  const ownsCardAppearance=id=>id==="classic"||Array.isArray(state.account.cosmetics)&&state.account.cosmetics.includes(id);
  function activeCardAppearance(){
   const selected=state.account.activeCosmetics?.card_appearance;
   return cardAppearanceCatalog().some(item=>item.id===selected)&&ownsCardAppearance(selected)?selected:"classic";
  }
  function cardAppearanceOptions(){
   const highest=(state.characters||[]).reduce((max,c)=>Math.max(max,Math.max(0,Number(c.progress?.highestEver)||0)),0),selected=activeCardAppearance();
   return cardAppearanceCatalog().map(item=>{const requiredFloor=Number(item.requiredFloor)||0,owned=ownsCardAppearance(item.id);return{id:item.id,name:item.name,requiredFloor,available:owned||highest>=requiredFloor,owned,active:selected===item.id};});
  }
  function unlockCardAppearance(id){
   const item=cardAppearanceOptions().find(row=>row.id===id);
   if(!item||!item.available)throw new Error("Оформление ещё не открыто");
   if(!item.owned){if(!Array.isArray(state.account.cosmetics))state.account.cosmetics=[];state.account.cosmetics.push(item.id);}
   return cardAppearanceOptions().find(row=>row.id===id);
  }
  function equipCardAppearance(id){
   const item=cardAppearanceOptions().find(row=>row.id===id);
   if(!item||!item.owned)throw new Error("Сначала открой оформление");
   if(!state.account.activeCosmetics||typeof state.account.activeCosmetics!=="object"||Array.isArray(state.account.activeCosmetics))state.account.activeCosmetics={};
   if(id==="classic")delete state.account.activeCosmetics.card_appearance;else state.account.activeCosmetics.card_appearance=id;
   return cardAppearanceOptions().find(row=>row.id===id);
  }
  const difficultyOf=character=>balance.difficulty.modes[character.difficulty||balance.difficulty.default]||balance.difficulty.modes.normal;
  const rarityKey=rarity=>({Обычная:"common",Редкая:"rare",Эпическая:"epic",Легендарная:"legendary",Богоподобная:"godlike"}[rarity]||String(rarity||"common").toLowerCase());
  const stageSilver=(stage,enemyType)=>{const rewards=balance.economy?.silver_drop||{},brackets=rewards.stage_brackets||balance.mobs.silver_brackets||[],base=brackets.find(x=>stage>=x.min&&stage<=x.max)?.amount||0,multiplier=Number(rewards[enemyType==="boss"?"boss":enemyType==="elite"?"elite":"normal"]??1);return Math.max(0,base*multiplier);};
  const resourceConfig=balance.resources||{starting_fraction:0.58,action_costs:{attack_skill:22,counter:18,ultimate:42},regeneration:{auto_attack:3,kill:5,potion:25}};
  const damageTypes=balance.mobs.damage_types||["fire","ice","dark","physical"];
  // The actual creature, not its position in today's roster, determines its known
  // elemental matchup. Keep the existing +/-10% tuning and legacy fallback.
  // Three distinct affinities per ordinary chapter; each sentry chapter has all four.
  const creatureWeakness=Object.freeze({
   "shadow-goblin":"fire","grave-archer":"physical","ash-imp":"ice",
   "ash-wolf":"ice","cursed-alchemist":"dark","plague-witch":"physical",
   "swamp-reaper":"fire","spider-matron":"physical","blind-monk":"dark",
   "rune-golem":"ice","stone-minotaur":"dark","root-colossus":"fire",
   "abyss-knight":"physical","soul-harvester":"fire","void-hunter":"ice",
   ...Object.fromEntries(["fire","physical","dark","ice","ice","physical","dark","fire","fire","ice","physical","dark","dark","physical","ice","fire","physical","fire","ice","dark"].map((kind,i)=>["sentry-"+i,kind]))
  });
  const oppositeAffinity=Object.freeze({fire:"ice",ice:"fire",dark:"physical",physical:"dark"});
  function bindCreatureAffinity(mob){
   if(!mob||mob.type==="boss"||!Object.hasOwn(creatureWeakness,mob.mobId))return mob;
   const weakness=creatureWeakness[mob.mobId],resistance=oppositeAffinity[weakness];
   if(damageTypes.includes(weakness)&&damageTypes.includes(resistance)){mob.weakness=weakness;mob.resistance=resistance;}
   return mob;
  }
  const damageTypeMultiplier=(target,type)=>{
   if(target?.weakness===type)return balance.mobs.vulnerability_multiplier||1.5;
   if(target?.resistance===type)return balance.mobs.resistance_multiplier||0.5;
   return 1;
  };
  const itemLevelForStage=stage=>Math.max(balance.item_level.min,Math.min(balance.item_level.max,Math.floor(Number(stage)||1)));
  function dropEligibility(enemy,stage,heroic){
   const eliteOrBoss=enemy?.type==="elite"||enemy?.type==="boss";
   return{
    chisel:true,
    enhancementStone:eliteOrBoss&&stage>=balance.equipment.stone_unlock_stage,
    craftMaterials:enemy?.type==="elite"?balance.materials.drops.elite_materials:enemy?.type==="boss"?balance.materials.drops.boss_materials:0,
    refineStone:stage>=balance.equipment.refine_unlock_stage,
    armorScroll:!!heroic,
    weaponScroll:!!heroic&&eliteOrBoss
   };
  }
  function bossPhaseInfo(currentHp,maxHp){
   const ratio=clamp((Number(currentHp)||0)/Math.max(1,Number(maxHp)||1),0,1);
   const phase=ratio>0.70?1:ratio>0.30?2:ratio>0.10?3:4;
   const config=(balance.bosses.phases||[]).find(item=>item.phase===phase)||{phase};
   return{...clone(config),ratio};
  }
  function resolveReaction(telegraphType,counterId,classId,baseDamage){
   const configured=counterId?balance.skills.counter_abilities[classId]:null;
   const counter=configured&&configured.id===counterId?configured:null;
   let damageMultiplier=counter?0.5:1,cleansesPoison=false;
   if(telegraphType==="aoe"&&counter)damageMultiplier=0;
   else if(telegraphType==="poison"&&counter){damageMultiplier=0;cleansesPoison=true;}
   else if(counter){
    if(["evade","absorb_all","stun","riposte"].includes(counter.effect))damageMultiplier=0;
    else if(counter.effect==="damage_reduction"||counter.effect==="slow")damageMultiplier=1-(counter.damage_reduction||0.5);
    if(counter.effect==="cleanse")cleansesPoison=true;
   }
   return{
    damageMultiplier,
    damage:Math.max(0,Math.round(Math.max(0,Number(baseDamage)||0)*damageMultiplier)),
    cleansesPoison,
    stunSeconds:counter?.effect==="stun"?counter.duration_seconds||0:0,
    attackSpeedReduction:counter?.effect==="slow"?counter.speed_reduction||0:0,
    slowSeconds:counter?.effect==="slow"?counter.duration_seconds||0:0,
    riposteMultiplier:counter?.effect==="riposte"?counter.damage_multiplier||1:0,
    counterName:counter?.name||null
   };
  }
  const equipmentItemLevelBonus=character=>(character.gear||[]).reduce((sum,item)=>sum+(item?Math.min(balance.item_level.max,item.itemLevel||item.item_level||0)*balance.item_level.stat_bonus_per_level:0),0);
  const publishGhost=(character,reason)=>{
   const stats=pvpSnapshot(character.id),expiry=now()+balance.pvp.ghost_ttl_days*86400000;
   const ghost={id:id(),characterId:character.id,name:character.name,classId:character.classId,branch:character.branch,level:character.level,bp:combatPower(character),tier:tierForBp(combatPower(character)).id,skillLoadout:clone(character.skillLoadout||[]),talents:clone(character.talents||{}),deck:clone([...(character.deck||[]),...(character.hand||[]),...(character.discard||[]),...(character.exhaustPile||[])]),stats:{attack:stats.attack,defense:stats.defense,maxHp:stats.maxHp,controlDurationMultiplier:stats.controlDurationMultiplier,normalized:true},gear:clone(character.gear||[]),reason,createdAt:now(),expiresAt:expiry};
   state.account.ghosts=(state.account.ghosts||[]).filter(item=>item.characterId!==character.id&&item.expiresAt>now());
   state.account.ghosts.unshift(ghost);state.account.ghosts=state.account.ghosts.slice(0,100);
   return clone(ghost);
  };
  function publishGhostSnapshot(characterId,reason){return publishGhost(getChar(characterId),reason||"exit");}
  function weeklyKey(){return Math.floor(now()/(7*86400000));}
  function submitWeeklyRating(characterId){
   const character=getChar(characterId),week=weeklyKey();
   state.weeklyRating=state.weeklyRating.filter(entry=>entry.week===week&&entry.characterId!==characterId);
   state.weeklyRating.push({week,characterId,name:character.name,classId:character.classId,combatPower:combatPower(character),completionMs:character.stats.completionMs||0,updatedAt:now()});
   state.weeklyRating.sort((a,b)=>b.combatPower-a.combatPower||a.completionMs-b.completionMs);
   state.weeklyRating=state.weeklyRating.filter(entry=>entry.week===week).slice(0,balance.heroic.weekly_rating.top||100);
   return clone(state.weeklyRating);
  }
  function weeklyLeaderboard(){return clone(state.weeklyRating.filter(entry=>entry.week===weeklyKey()).sort((a,b)=>b.combatPower-a.combatPower||a.completionMs-b.completionMs).slice(0,balance.heroic.weekly_rating.top||100));}
  const tierForBp=bp=>(balance.bp.tiers.find(tier=>bp>=tier.min&&(tier.max===null||bp<=tier.max))||balance.bp.tiers[0]);
  const getChar=id=>{
   const character=state.characters.find(item=>item.id===(id||state.activeCharacterId));
   if(!character)throw new Error("Персонаж не найден");
   character.run=character.run||{};
   character.relics=Array.isArray(character.relics)?character.relics:[];
   character.run.pendingRelicChoices=Array.isArray(character.run.pendingRelicChoices)?character.run.pendingRelicChoices:null;
   character.buffs=character.buffs||{};
   character.potionCapacityBonus=character.potionCapacityBonus||0;
   character.dailyChest=character.dailyChest||{lastOpenedAt:0};
   return character;
  };
  function activeBuff(character,kind){
   const value=character.buffs&&character.buffs[kind];
   return value&&value.expiresAt>now()?value:null;
  }
  function ensureDaily(character){
   const date=dayKey(now());
   if(!character.daily||character.daily.date!==date)character.daily={date,progress:{},claimed:[],boss:{started:false,completed:false}};
   return character.daily;
  }
  function recordDailyProgress(characterId,metric,amount){
   const character=getChar(characterId),daily=ensureDaily(character),increment=Math.max(0,Math.floor(amount||1));
   daily.progress[metric]=(daily.progress[metric]||0)+increment;
   character.stats[metric]=(character.stats[metric]||0)+increment;
   return daily.progress[metric];
  }
  function dailySnapshot(characterId){
   const character=getChar(characterId),daily=ensureDaily(character);
   const quests=balance.heroic.daily_quests.map(quest=>({...clone(quest),progress:daily.progress[quest.metric]||0,complete:(daily.progress[quest.metric]||0)>=quest.target,claimed:daily.claimed.includes(quest.id)}));
   return{date:daily.date,modifier:dailyModifierForNow(),quests,boss:clone(daily.boss)};
  }
  // Daily receipts belong to the hero. The weekly milestone counts distinct UTC dates across the account.
  function activityView(cid){
   const c=getChar(cid),day=ensureDaily(c),week=weeklyState(c);
   const floors=Math.max(0,Number(day.progress.stages_cleared)||0),elite=Number(day.progress.elite_kills)>0;
   const calendar=c.progression?.calendar,checked=calendar?.lastDay===day.date;
   const taken=Number.isInteger(day.chainStep)&&day.chainStep>=0&&day.chainStep<=3?day.chainStep:0;
   const rows=[
    ["Забери награду календаря или пройди этаж",checked?1:floors,1,30],
    ["Пройди три этажа",floors,3,60],
    ["Пройди пять этажей или победи элиту",elite?5:floors,5,90]
   ].map(([label,value,target,silver],i)=>({id:String(i+1),label,silver,progress:Math.min(value,target),target,claimed:i<taken,ready:i===taken&&value>=target}));
   const days=Array.from(new Set((Array.isArray(week.chainDays)?week.chainDays:[]).filter(d=>typeof d==="string"&&d>=week.week&&d<=day.date&&/^\d{4}-\d{2}-\d{2}$/.test(d))));
   return {date:day.date,week:week.week,taken,rows,days,checked,calendarDay:checked?Number(calendar.streak)||1:0,
    milestone:{id:"week",label:"Заверши цепочку в четыре разных дня",progress:Math.min(4,days.length),target:4,silver:350,claimed:!!week.chainPaid,ready:days.length>=4&&!week.chainPaid}};
  }
  function claimActivity(cid,key,date){
   const c=getChar(cid),v=activityView(cid),weekly=key==="week",row=weekly?v.milestone:v.rows.find(x=>x.id===key);
   if(date!==v.date||!row?.ready||c.run?.id==="training"||c.run?.dailyChallengeActive||c.run?.stage?.temporaryEncounterType)throw new Error("Обнови задания и проверь условия награды");
   const next=Number(c.silver)+row.silver;
   if(!Number.isSafeInteger(next)||next<0)throw new Error("Не удалось начислить серебро");
   if(weekly)state.account.weekly.chainPaid=true;
   else{
    c.daily.chainStep=v.taken+1;
    if(c.daily.chainStep===3&&!v.days.includes(date))state.account.weekly.chainDays=[...v.days,date];
   }
   c.silver=next;syncCheckpointSilver(c);
   return {silver:row.silver,weekly};
  }
  function recordBranchUse(cid,branch){
   const c=getChar(cid),stage=c.run?.stage,active=typeof c.branch==="object"?c.branch?.id:c.branch;
   if(!branch||branch!==active||!c.run?.active||!stage?.expedition||stage.autoReplay||stage.temporaryEncounterType||stage.encounterResolution||c.run.id==="training"||c.run.dailyChallengeActive)return false;
   recordDailyProgress(cid,"branch_skills_used",1);
   recordWeeklyProgress(c,"branch_skills_used",1);
   return true;
  }
  function dailyChestSnapshot(characterId){
   const character=getChar(characterId),lastOpenedAt=Math.max(0,Number(character.dailyChest?.lastOpenedAt)||0);
   const readyAt=lastOpenedAt+24*60*60*1000,remainingMs=Math.max(0,readyAt-now());
   return{lastOpenedAt,readyAt,remainingMs,available:remainingMs===0};
  }
  function claimDailyChest(characterId){
   const character=getChar(characterId),snapshot=dailyChestSnapshot(characterId);
   if(!snapshot.available)throw new Error("Ежедневный сундук уже открыт. Подожди 24 часа.");
   const rewardPool=[
    {type:"silver",amount:50+Math.floor(random()*51)},
    {type:"potion",amount:1},
    {type:"materials",amount:10}
   ];
   const reward=clone(rewardPool[Math.min(rewardPool.length-1,Math.floor(random()*rewardPool.length))]);
   if(reward.type==="silver"){character.silver=(character.silver||0)+reward.amount;syncCheckpointSilver(character);}
   if(reward.type==="potion"){
    const stack=character.bag.find(item=>item.type==="healing_potion");
    if(stack)stack.quantity=(stack.quantity||1)+1;
    else character.bag.push({id:id(),type:"healing_potion",quantity:1});
   }
   if(reward.type==="materials")addCraftMaterialStack(character,reward.amount);
   character.dailyChest={lastOpenedAt:now(),lastReward:clone(reward)};
   return{...clone(reward),...dailyChestSnapshot(characterId)};
  }
  function claimDailyQuest(characterId,questId){
   const character=getChar(characterId),daily=ensureDaily(character),quest=balance.heroic.daily_quests.find(item=>item.id===questId);
   if(!quest)throw new Error("Неизвестное ежедневное задание");
   if(daily.claimed.includes(questId))throw new Error("Награда за ежедневное задание уже получена");
   if((daily.progress[quest.metric]||0)<quest.target)throw new Error("Ежедневное задание ещё не выполнено");
   daily.claimed.push(questId);character.silver+=quest.reward_silver||0;if(quest.reward_silver)syncCheckpointSilver(character);
   const eventSeals=grantChronicleSeal("daily",questId);return{questId,rewardSilver:quest.reward_silver||0,silver:character.silver,eventSeals};
  }
  function startDailyBoss(characterId,currency){
   const character=getChar(characterId),daily=ensureDaily(character),cost=balance.heroic.daily_boss_cost||{};
   if(daily.boss.started)throw new Error("Сегодня ты уже сражался с ежедневным боссом");
   const wallet=currency==="diamonds"?"diamonds":"silver",amount=cost[wallet]||0;
   if(wallet==="silver"){
    if(character.silver<amount)throw new Error("Недостаточно серебра для битвы с ежедневным боссом");
    character.silver-=amount;if(amount)syncCheckpointSilver(character);
   }else{
    if(state.account.diamonds<amount)throw new Error("На аккаунте недостаточно алмазов для битвы с ежедневным боссом");
    state.account.diamonds-=amount;
   }
   daily.boss.started=true;daily.boss.currency=wallet;daily.boss.startedAt=now();
   return{...clone(balance.heroic.daily_boss),currency:wallet,cost:amount};
  }
  function completeDailyBoss(characterId,won){
   const character=getChar(characterId),daily=ensureDaily(character);
   if(!daily.boss.started||daily.boss.completed)throw new Error("Ежедневный босс сейчас недоступен");
   daily.boss.completed=true;daily.boss.won=!!won;
   if(!won)return{won:false,reward:null};
   const reward=balance.heroic.daily_boss_reward||{};
   character.silver+=reward.silver||0;if(reward.silver)syncCheckpointSilver(character);state.account.diamonds+=reward.diamonds||0;
   return{won:true,reward:clone(reward),silver:character.silver,diamonds:state.account.diamonds};
  }
  function pvpRankStats(tierId){
   const tier=(balance.bp.tiers||[]).find(x=>x.id===tierId)||balance.bp.tiers[0];
   const rankLevel=({bronze:20,silver:40,gold:60,platinum:80,diamond:100})[tier?.id]||40;
   const anchors=balance.character_curves.level_to_stage_anchors||[],divisor=balance.character_curves.base_divisor||1.5,pvp=balance.pvp;
   const attack=Math.max(1,Math.round(interpolation(anchors,rankLevel,"level","dps")/divisor*balance.combat.attack_interval*pvp.damage_multiplier));
   const maxHp=Math.max(1,Math.round(interpolation(anchors,rankLevel,"level","hp")/divisor*pvp.health_multiplier));
   const defense=Math.round(balance.classes.base_stats.base_defense+(rankLevel-1)*balance.classes.base_stats.defense_per_level);
   return{tier:tier?.id||"bronze",rankLevel,attack,maxHp,defense,controlDurationMultiplier:pvp.control_duration_multiplier};
  }
  function pvpSnapshot(characterId){
   const character=getChar(characterId),tier=tierForBp(combatPower(character)),stats=pvpRankStats(tier.id);
   return{classId:character.classId,level:character.level,tier:tier.id,attack:stats.attack,defense:stats.defense,maxHp:stats.maxHp,controlDurationMultiplier:stats.controlDurationMultiplier,normalized:true,gearImpact:false,source:"pvp"};
  }
  function requiredXp(level){
   const curve=balance.xp_curve;
   if(level>=75&&curve.post_75_xp_per_level)return curve.post_75_xp_per_level;
   const earlyMultiplier=level<(curve.early_level_cap||1)?(curve.early_level_multiplier||1):1;
   return Math.max(1,Math.round((curve.base_required+curve.per_level*Math.pow(level,curve.exponent))*curve.base_multiplier*earlyMultiplier));
  }
  function levelForXp(total){
   let level=1,remaining=Math.max(0,Number(total)||0);
   while(level<balance.xp_curve.max_level&&remaining>=requiredXp(level)){remaining-=requiredXp(level);level++;}
   return level;
  }
  const equipmentSlotNames=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"];
   function equipmentSlotKey(value){const slot=Number.isInteger(value)?equipmentSlotNames[value]:String(value||"").toLowerCase();return slot==="legs"?"boots":slot==="accessory"?"amulet":equipmentSlotNames.includes(slot)?slot:null;}
   // Canonical existing boss-only relic definitions on already selected V3 drops.
   // Do not trust a serialized effects payload as a second source of combat stats.
   function uniqueEquipmentDefinition(classId,slot,rarity){
    if(!classId||!Object.prototype.hasOwnProperty.call(classTable,classId)||!slot)return null;
    return (classTable[classId].unique_items||[]).find(spec=>spec.unique===true&&spec.boss_only===true&&spec.quality===rarity&&equipmentSlotKey(spec.slot)===slot)||null;
   }
   function getUniqueEquipmentProperty(item){
    if(!item||item.type!=="equipment"||item.legacyEquipment||!item.uniqueId)return null;
    const classId=item.classId||item.class_id,slot=equipmentSlotKey(item.slot);
    if(item.classId&&item.class_id&&item.classId!==item.class_id)return null;
    const spec=uniqueEquipmentDefinition(classId,slot,item.rarity);
    if(!spec||item.uniqueId!==spec.id)return null;
    const effect=({weapon:"specializationDamage",chest:"damageReduction",amulet:"specializationPower"})[slot];
    const amount=Number(spec.effects?.[effect]),max=({specializationDamage:.25,damageReduction:.75,specializationPower:.30})[effect];
    if(!effect||!Number.isFinite(amount)||amount<=0||amount>max)return null;
    const percent=Math.round(amount*100)+"%",labels={specializationDamage:"Урон карт специализации",damageReduction:"Снижение входящего урона",specializationPower:"Сила резонанса"};
    const descriptions={specializationDamage:"Карты активной специализации: +"+percent+" к урону. Общий предел бонуса 25%.",damageReduction:"+"+percent+" к снижению входящего урона. Общий предел 75%.",specializationPower:"+"+percent+" к силе резонанса активной специализации: урон, блок, лечение и усиление следующей атаки (округление, предел 15%). В автобою — усиление урона, блока, лечения и следующей атаки карт активной ветки (предел 30%)."};
    const comboApi=globalThis.TowerboundCombos||(typeof module!=="undefined"&&module.exports?require("./combat-combos.js"):null),tactic=comboApi?.GEAR_MASTERY?.[slot];
    return{id:spec.id,name:spec.name,effect,amount,label:labels[effect],description:descriptions[effect]+(tactic?" "+tactic.name+": "+tactic.text+" Не чаще одного раза за ход. Только PvE.":""),...(tactic?{tactic:{slot,name:tactic.name,text:tactic.text}}:{})};
   }
   function getMasteryEquipmentTactics(characterOrId){
    const c=typeof characterOrId==="string"?getChar(characterOrId):characterOrId;
    if(!c||!Array.isArray(c.gear))return [];
    const slots=new Set();
    for(const item of c.gear){
     if(!item||!item.uniqueId||(item.classId||item.class_id)!==c.classId)continue;
     const property=getUniqueEquipmentProperty(item);
     if(property?.tactic)slots.add(property.tactic.slot);
    }
    return ["weapon","chest","amulet"].filter(slot=>slots.has(slot));
   }
   function equipmentTotals(character){
    const result={attack:0,defense:0,health:0,crit:0,critDamage:0,damageBonus:0,healthPercent:0,spellPower:0,fireDamage:0,iceDamage:0,darkDamage:0,fireResist:0,iceResist:0,darkResist:0,physicalResist:0,attackSpeed:0,setPieces:{},itemLevelBonus:0,uniqueSpecializationDamage:0,uniqueSpecializationPower:0,uniqueDamageReduction:0,uniqueItemTactics:[]};
    for(const item of character.gear||[]){
     if(!item||item.legacyEquipment)continue;
     result.itemLevelBonus+=Math.min(balance.item_level.max,item.itemLevel||item.item_level||0)*balance.item_level.stat_bonus_per_level;
     const refineMultiplier=1+Math.max(0,Number(item.refine)||0)*.05;
     for(const key of ["attack","defense","health","crit","critDamage","damageBonus","healthPercent","spellPower","fireDamage","iceDamage","darkDamage","fireResist","iceResist","darkResist","physicalResist"]){const base=Number(item.stats?.[key])||0;result[key]+=((key==="attack"||key==="defense"||key==="health")?base*refineMultiplier:base);}
     for(const socket of ((Array.isArray(item.installedGems)&&item.installedGems.length)?item.installedGems:(item.sockets||[]))){const stone=socket.stoneType||socket.stone_type||{},level=socket.level||1;result.attack+=(stone.attack_per_level||0)*level;result.defense+=(stone.defense_per_level||0)*level;result.health+=(stone.health_per_level||0)*level;result.crit+=(stone.crit_per_level||0)*level;result.spellPower+=(stone.spell_power_per_level||0)*level;result.fireDamage+=(stone.fire_damage_per_level||0)*level;result.iceDamage+=(stone.ice_damage_per_level||0)*level;result.darkDamage+=(stone.dark_damage_per_level||0)*level;}
     if(item.enchant){const weapon=item.slot==="weapon"||item.slot===0,labels=weapon?["+15% магической атаки","+15% физической атаки","+15% скорости атаки","+15% шанса крита"]:["+5% магического урона","+5% физического урона","+5% магической защиты","+5% физической защиты"],bonus=(balance.equipment.enchant_bonuses?.[weapon?"weapon":"armor"]||[])[labels.indexOf(item.enchant)]||{};result.attack+=Math.round((item.stats?.attack||0)*((bonus.magic_attack||0)+(bonus.physical_attack||0)));result.attackSpeed+=bonus.attack_speed||0;result.crit+=bonus.critical_chance||0;result.critDamage+=bonus.critical_damage||0;result.fireDamage+=bonus.magic_damage||0;result.iceDamage+=bonus.physical_damage||0;result.defense+=Math.round((item.stats?.defense||0)*((bonus.magic_defense||0)+(bonus.physical_defense||0)));}
     if((item.classId||item.class_id)===character.classId){const property=getUniqueEquipmentProperty(item);if(property){const key=({specializationDamage:"uniqueSpecializationDamage",specializationPower:"uniqueSpecializationPower",damageReduction:"uniqueDamageReduction"})[property.effect];result[key]+=property.amount;if(property.tactic&&!result.uniqueItemTactics.includes(property.tactic.slot))result.uniqueItemTactics.push(property.tactic.slot);}}
     if(item.setId)result.setPieces[item.setId]=(result.setPieces[item.setId]||0)+1;
    }return result;
   }
   // A stance belongs to the hero. Old presets leave the current stance intact.
   function setStanceId(character){
    return ["guard","breach","insight"].includes(character?.setStance)?character.setStance:"guard";
   }
   function setStancePlan(character,pieces){
    const rank=pieces>=9?3:pieces>=6?2:pieces>=3?1:0;
    const options=[
     {id:"guard",name:"Бастион",block:[0,4,7,10][rank]},
     {id:"breach",name:"Прорыв",vulnerable:rank?1:0,block:[0,0,2,4][rank]},
     {id:"insight",name:"Предвидение",draw:rank?1:0,block:[0,0,2,4][rank]}
    ];
    return {rank,options,active:options.find(x=>x.id===setStanceId(character))};
   }
   function chooseSetStance(characterId,id){
    const c=getChar(characterId),plan=setBonusTotals(c).stance;
    if(!plan.rank||!plan.options.some(x=>x.id===id))throw new Error("Для выбора тактики наденьте три части комплекта");
    c.setStance=id;
    return setStancePlan(c,plan.rank*3).active;
   }
   function setBonusTotals(character){
    const rarityRank={"Обычная":1,"Редкая":2,"Эпическая":3,"Легендарная":4,"Богоподобная":5},rarityNames=["Обычная","Редкая","Эпическая","Легендарная","Богоподобная"];
    const items=(character.gear||[]).filter(item=>item&&!item.legacyEquipment&&item.type!=="cosmetic"&&(item.classId||item.class_id)===character.classId),bySlot=new Map();
    for(const item of items){const slot=equipmentSlotKey(item.slot);if(slot&&!bySlot.has(slot))bySlot.set(slot,item);}
    const pieces=bySlot.size,complete=equipmentSlotNames.every(slot=>bySlot.has(slot)),branch=typeof character.branch==="object"?(character.branch?.id||character.branch?.branchId):character.branch||null;
    const total={damage:0,damageReduction:0,skillPower:0,specializationDamage:0,specializationPower:0,attack:0,health:0,defense:0,crit:0,attackSpeed:0,pieces,requiredPieces:9,complete,rarity:null,classId:character.classId,branch,bonuses:[]};
    total.stance=setStancePlan(character,pieces);
    if(!complete)return total;const weakest=Math.min(...equipmentSlotNames.map(slot=>rarityRank[bySlot.get(slot)?.rarity]||0)),tier=rarityNames[weakest-1];if(!tier)return total;
    const config=balance.equipment.set_bonus_by_rarity?.[rarityKey(tier)];if(!config)return total;
    total.rarity=tier;total.setId=character.classId+".set."+rarityKey(tier);
    for(const [key,value] of Object.entries(config)){if(!(key in total))continue;total[key]=Math.max(0,Number(value)||0);total.bonuses.push({key,value:total[key],rarity:tier,label:({damage:"Урон",health:"Здоровье",defense:"Защита",skillPower:"Сила карт",crit:"Шанс критического удара",damageReduction:"Снижение входящего урона"})[key]||key});}
    total.specialEffect="Полный комплект "+tier+" · редкость комплекта определяется самым слабым предметом";return total;
   }
   function equipmentCardBonusTotals(character){
    const branchId=typeof character.branch==="object"?(character.branch?.id||character.branch?.branchId):character.branch,config=balance.equipment.branch_card_bonuses?.[character.classId]?.[branchId];
    if(!config)return{branch:branchId||null,label:null,effect:null,amount:0,pieces:0,description:"Выбери специализацию, чтобы открыть бонусы карт."};
    const rarityScale=balance.equipment.card_bonus_rarity_scale||{},items=(character.gear||[]).filter(item=>item&&!item.legacyEquipment&&(item.classId||item.class_id)===character.classId&&["Эпическая","Легендарная","Богоподобная"].includes(item.rarity));
    const amount=Number(items.reduce((sum,item)=>sum+(Number(config.per_item)||0)*(Number(rarityScale[item.rarity])||0),0).toFixed(2));
    return{branch:branchId,label:config.label||"Бонус карт",effect:config.effect||null,amount,pieces:items.length,description:config.description||""};
   }
   function equipmentCardBonusForCard(character,card){
    const branchId=typeof character.branch==="object"?(character.branch?.id||character.branch?.branchId):character.branch;
    if(!branchId||String(card?.branchId||card?.branch_id||"")!==String(branchId))return null;
    if(card?.classId&&card.classId!=="common"&&card.classId!==character.classId)return null;
    const bonus=equipmentCardBonusTotals(character);return bonus.amount>0&&bonus.effect?bonus:null;
   }
   function getSetBonuses(characterId){return clone(setBonusTotals(getChar(characterId)));}function getEquipmentCardBonuses(characterId){return clone(equipmentCardBonusTotals(getChar(characterId)));}function getEquipmentCardBonus(characterId,card){return clone(equipmentCardBonusForCard(getChar(characterId),card));}
  function talentBonusTotals(character){
   const result={attack:0,health:0,crit:0,defense:0,attackSpeed:0,cardDraw:0,skillPower:0};
   const values=balance.classes.talent_bonuses||{},branch=(classTable[character.classId].branches||[]).find(entry=>entry.id===character.branch);
   for(const talent of branch?.talents||[]){
    const ranks=character.talents?.[talent.id]||0,key=talent.effect_template;
    if(key==="attack")result.attack+=ranks*(values.attack_per_rank||0);
    if(key==="health")result.health+=ranks*(values.health_per_rank||0);
    if(key==="critical")result.crit+=ranks*(values.crit_chance_per_rank||0);
    if(key==="defense")result.defense+=ranks*(values.defense_per_rank||0);
    if(key==="card_draw")result.cardDraw+=ranks*(values.card_draw_per_rank||0);
    if(key==="skill_power")result.skillPower+=ranks*(values.skill_power_per_rank||0);
   }
   return result;
  }
  function paragonBonusTotals(character){
   const config=balance.paragon||{},rates=config.bonuses||{},allocated=character?.paragon?.stats||{},allowed=Array.isArray(config.stats)?config.stats:[];
   const cap=Math.max(0,Number(config.max_points_per_stat)||100),unlocked=levelForXp(Number(character?.xp)||0)>=Number(config.unlock_level||100),points={};
   for(const stat of allowed)points[stat]=unlocked?clamp(Math.floor(Number(allocated[stat])||0),0,cap):0;
   const spent=Object.values(points).reduce((sum,value)=>sum+value,0),available=Math.max(0,(Number(character?.paragon?.level)||0)*Math.max(1,Number(config.points_per_level)||1)-spent);
   const bonus=(key,stat)=>points[stat]*Math.max(0,Number(rates[key])||0);
   return{points,spent,available,attack:bonus("attack_per_point","attack"),health:bonus("health_per_point","health"),defense:bonus("defense_per_point","defense"),critical:bonus("critical_per_point","critical"),resistance:bonus("resistance_per_point","resistance")};
  }
  function recalcParagon(character){
   const config=balance.paragon||{},paragon=character.paragon||(character.paragon={level:0,xp:0,stats:{}});
   paragon.stats=paragon.stats&&typeof paragon.stats==="object"&&!Array.isArray(paragon.stats)?paragon.stats:{};
   const perPoint=Math.max(1,Number(config.xp_per_point)||500000),unlock=Math.max(1,Number(config.unlock_level)||100),maxPoints=Math.max(0,Number(config.max_level)||100);
   const threshold=Array.from({length:Math.max(0,unlock-1)},(_,index)=>requiredXp(index+1)).reduce((sum,value)=>sum+value,0);
   const totalXp=Number(character.level||0)>=unlock?Math.max(0,(Number(character.xp)||0)-threshold):0;
   const unlockPoints=Number(character.level||0)>=unlock?Math.max(0,Number(config.points_on_unlock)||0):0;
   const earned=Math.min(maxPoints,unlockPoints+Math.floor(totalXp/perPoint));
   const earnedByXp=Math.max(0,earned-unlockPoints);
   paragon.level=earned;paragon.xp=earned>=maxPoints?0:totalXp-earnedByXp*perPoint;
   const allowed=Array.isArray(config.stats)?config.stats:[];
   for(const key of Object.keys(paragon.stats))if(!allowed.includes(key))delete paragon.stats[key];
   const perStatCap=Math.max(0,Number(config.max_points_per_stat)||100),pointsPerLevel=Math.max(1,Number(config.points_per_level)||1);
   let spent=0;
   for(const stat of allowed){const rank=clamp(Math.floor(Number(paragon.stats[stat])||0),0,perStatCap);if(rank>0)paragon.stats[stat]=rank;else delete paragon.stats[stat];spent+=rank;}
   const available=earned*pointsPerLevel;
   if(spent>available){
    for(const stat of allowed.slice().reverse()){
     const rank=Number(paragon.stats[stat])||0,remove=Math.min(rank,spent-available);
     if(remove>0){const next=rank-remove;if(next>0)paragon.stats[stat]=next;else delete paragon.stats[stat];spent-=remove;}
     if(spent<=available)break;
    }
   }
   character.stats=character.stats||{};
   return paragon;
  }
  // Version 2 changes only the opening career. Existing in-flight runs retain
  // their old numbers until a safe new-run boundary. No XP or gear is migrated.
  const usesSmoothProgression=character=>Number(character?.progressionCurveVersion)===2;
  const branchGrowthFraction=character=>usesSmoothProgression(character)?clamp((Number(character.level)-4)/6,0,1):1;
  function branchMultiplier(character,key){
   const cfg=balance.classes.branch_stat_bonuses?.[character.classId+"."+(character.branch||"")],full=Number(cfg?.[key]||1);
   return 1+(full-1)*branchGrowthFraction(character);
  }
  function openingHealthBase(character,curve,legacyBase){
   const level=Number(character.level);
   if(!usesSmoothProgression(character)||!(level>1&&level<10)||!Array.isArray(curve))return legacyBase;
   const divisor=balance.character_curves.base_divisor||1.5,first=interpolation(curve,1,"level","hp")/divisor,end=interpolation(curve,10,"level","hp")/divisor;
   if(!(first>0&&end>=first&&Number.isFinite(first)&&Number.isFinite(end)))return legacyBase;
   // Geometric interpolation gives an equal percentage increase per level,
   // keeping both authored ends (1 and 10) and the late curve exactly intact.
   return first*Math.pow(end/first,(level-1)/9);
  }
  function maxHp(character){
   const stats=balance.classes.base_stats,gear=equipmentTotals(character),talent=talentBonusTotals(character);
   const curve=balance.character_curves.level_to_stage_anchors;
   const legacyBase=curve?.length?interpolation(curve,character.level,"level","hp")/(balance.character_curves.base_divisor||1.5):
    stats.base_health+Math.max(0,character.level-1)*stats.health_per_level;
   const base=openingHealthBase(character,curve,legacyBase);
   const progression=character.progression||{},runeHealth=(progression.runewords||[]).reduce((value,word)=>value*(1+(word.health||0)),1),paragon=paragonBonusTotals(character);
   const sets=setBonusTotals(character),branchHp=branchMultiplier(character,"max_hp_multiplier");return Math.max(1,Math.round((base*(1+gear.itemLevelBonus)+gear.health)*(1+talent.health)*(1+gear.healthPercent)*(1+sets.health)*(1+paragon.health)*(1+(progression.bonusHp||0))*runeHealth*branchHp*(1+Math.max(0,Number(character.guildBuffs?.hp)||0)*.03)*(balance.combat.turn_based?.player_hp_multiplier??1)));
  }
  function getCombatStats(characterOrId){
   const character=typeof characterOrId==="string"?getChar(characterOrId):characterOrId;
   const stats=balance.classes.base_stats,gear=equipmentTotals(character),talent=talentBonusTotals(character),sets=setBonusTotals(character),paragon=paragonBonusTotals(character);
   const anchors=balance.character_curves.level_to_stage_anchors;
   const baseDps=anchors?.length?interpolation(anchors,character.level,"level","dps")/(balance.character_curves.base_divisor||1.5):
    stats.base_attack+(character.level-1)*stats.attack_per_level;
   const dps=Math.max(1,(baseDps*(1+gear.itemLevelBonus)+gear.attack)*(1+talent.attack)*(1+paragon.attack));
   const attack=Math.max(1,Math.round(dps*balance.combat.attack_interval*(1+sets.attack)*(1+Math.max(0,Number(character.guildBuffs?.attack)||0)*.02)));
   const branchStats=balance.classes.branch_stat_bonuses?.[character.classId+"."+(character.branch||"")]||{},defense=Math.round((stats.base_defense+(character.level-1)*stats.defense_per_level+gear.defense)*(1+talent.defense)*(1+sets.defense)*(1+paragon.defense)*branchMultiplier(character,"defense_multiplier")*(1+Math.max(0,Number(character.guildBuffs?.defense)||0)*.02));
   const critChance=clamp((balance.combat.player_damage.crit_chance||0)+gear.crit+talent.crit+sets.crit+Math.max(0,Number(character.guildBuffs?.crit_chance)||0)*.01+paragon.critical,0,0.05+(balance.combat.player_damage.gear_crit_chance_bonus_cap||0.25)+paragon.critical);
   const critMultiplier=(balance.combat.player_damage.crit_multiplier||1.5)+Math.min(balance.combat.player_damage.crit_damage_bonus_cap||0.5,gear.critDamage)+Math.max(0,Number(character.guildBuffs?.crit_damage)||0)*.05;
   const earlyBonus=balance.combat.early_branch_bonuses||{},earlyTargets=earlyBonus.targets?.[character.classId]||[],bonusBranch=character.branch||character.simBranch,isEarlyBonusTarget=character.level<=Number(earlyBonus.max_level||0)&&(earlyTargets.includes(bonusBranch)||(!character.branch&&(earlyBonus.pre_branch_classes||[]).includes(character.classId)));
   const branchOverride=earlyBonus.branch_overrides?.[character.classId]?.[bonusBranch]||{},branchDamageMultiplier=branchMultiplier(character,"damage_multiplier");
   const earlyScale=key=>{
    const target=isEarlyBonusTarget?Number(branchOverride[key]??earlyBonus[key]??1):1;
    if(!usesSmoothProgression(character))return target;
    const novice=(earlyBonus.pre_branch_classes||[]).includes(character.classId)?Number(earlyBonus[key]??1):1;
    const eased=character.branch?novice+(target-novice)*branchGrowthFraction(character):target;
    const taper=clamp((Number(earlyBonus.max_level||0)+1-Number(character.level))/Math.max(1,Number(earlyBonus.max_level||0)+1-10),0,1);
    return 1+(eased-1)*taper;
   },branchDamageBonus=earlyScale("skill_damage_multiplier"),basicAttackDamageMultiplier=earlyScale("basic_attack_multiplier");
   return{attack,dps,defense,armor:defense,maxHp:maxHp(character),healingMultiplier:branchMultiplier(character,"healing_multiplier"),critChance,critMultiplier,
    speed:1+talent.attackSpeed+gear.attackSpeed+sets.attackSpeed,attackSpeedMultiplier:1+talent.attackSpeed+gear.attackSpeed+sets.attackSpeed,damageMultiplier:(1+gear.damageBonus+sets.damage+sets.skillPower+talent.skillPower)*branchDamageBonus*branchDamageMultiplier,specializationDamage:Math.min(.25,Math.max(0,Number(sets.specializationDamage)||0)+gear.uniqueSpecializationDamage),specializationPower:Math.min(.30,Math.max(0,Number(sets.specializationPower)||0)+gear.uniqueSpecializationPower),basicAttackDamageMultiplier:basicAttackDamageMultiplier*branchDamageMultiplier,
    damageReduction:Math.min(0.75,sets.damageReduction+gear.uniqueDamageReduction+paragon.resistance),paragonBonuses:clone(paragon),uniqueItemEffects:{specializationDamage:gear.uniqueSpecializationDamage,specializationPower:gear.uniqueSpecializationPower,damageReduction:gear.uniqueDamageReduction},uniqueItemTactics:["weapon","chest","amulet"].filter(slot=>gear.uniqueItemTactics.includes(slot)),spellPower:gear.spellPower,weaponDamage:gear.attack,magicDamage:gear.spellPower,fireDamage:gear.fireDamage,
    iceDamage:gear.iceDamage,darkDamage:gear.darkDamage,resists:{fire:gear.fireResist,ice:gear.iceResist,dark:gear.darkResist,physical:gear.physicalResist},
    setPieces:clone(gear.setPieces),glow:getRefinementGlow(character),itemLevelBonus:gear.itemLevelBonus};
  }
  function getRefinementGlow(character){
   const items=(character.gear||[]).filter(Boolean);
   if(!items.length||items.length!==(character.gear||[]).length)return null;
   const value=Math.min(...items.map(item=>item.refine||0));
   return balance.equipment.glow_tiers.find(tier=>value>=tier.min&&value<=tier.max)?.color||null;
  }
  function combatPower(character){
   const base=interpolation(balance.bp.base_by_level,character.level,"level","bp");
   const weight=interpolation(balance.bp.item_level_bp_per_level,character.level,"level","weight");
   const rarity=balance.bp.rarity_bp_per_item||{};
   const gear=(character.gear||[]).filter(Boolean).reduce((sum,item)=>{
    const rarityPower=rarity[rarityKey(item.rarity)]||rarity[item.rarity]||0;
    const itemLevelPower=Math.min(balance.item_level.max,item.itemLevel||item.item_level||0)*weight;
    const stats=item.stats||{};
    const itemStatPower=Math.max(1,Math.round((stats.attack||0)*.25+(stats.defense||0)*.35+(stats.health||0)*.015+(stats.crit||0)*75+(stats.damageBonus||0)*1000+(stats.healthPercent||0)*100+(stats.critDamage||0)*30+(stats.spellPower||0)*.2));
    return sum+rarityPower+itemLevelPower+itemStatPower;
   },0);
   const talents=talentBonusTotals(character),paragon=paragonBonusTotals(character);
   const talentWeight=talents.attack*.5+talents.health*.35+talents.defense*.5+talents.crit*2+talents.attackSpeed*.8+talents.skillPower*.6+paragon.attack*.5+paragon.health*.35+paragon.defense*.5+paragon.critical*2+paragon.resistance;
   const talentPower=Math.round(base*Math.max(0,talentWeight));
   return Math.round(base+gear+talentPower);
  }
  function talentPointsForLevel(level){
   const value=Math.max(1,Math.floor(Number(level)||1));
   return value<7?0:value<10?1:Math.min(101,value-9)+Math.max(0,Math.floor((value-110)/10));
  }
  function recalcLevel(character){
   const previous=character.level;
   character.level=levelForXp(character.xp);
   character.talentPoints=talentPointsForLevel(character.level);
   let spent=Object.values(character.talents||{}).reduce((sum,value)=>sum+value,0);
   if(spent>character.talentPoints){
    for(const key of Object.keys(character.talents||{}).reverse()){
     while(character.talents[key]>0&&spent>character.talentPoints){character.talents[key]--;spent--;}
     if(character.talents[key]<=0)delete character.talents[key];
     if(spent<=character.talentPoints)break;
    }
   }
   if(character.level<5)character.branch=null;
   const paragon=recalcParagon(character);
   return{previous,level:character.level,lost:Math.max(0,previous-character.level),talentPoints:character.talentPoints,paragon:paragon.level};
  }
  function createCharacter(name,classId,gender="male"){
   const classData=classTable[classId];
   if(!classData)throw new Error("Неизвестный класс персонажа");
   const nickname=String(name||"").trim();
   if(nickname.length<2||nickname.length>18)throw new Error("Имя героя должно содержать от 2 до 18 символов");
   if(state.characters.length>=balance.account.max_characters)throw new Error("Лимит персонажей исчерпан (максимум: "+balance.account.max_characters+")");
   if(state.characters.some(item=>item.name.toLowerCase()===nickname.toLowerCase()))throw new Error("Персонаж с таким именем уже существует");
   const starter=!state.account.starterPackClaimed,mode=balance.difficulty.modes[balance.difficulty.default],legacyEligible=state.characters.some(x=>x.level>=100);
   const character={
    id:id(),name:nickname,classId,gender:gender==="female"?"female":"male",progressionCurveVersion:2,level:1,xp:0,talentPoints:0,branch:null,talents:{},skillUpgrades:{},unlockedSkills:(classData.base_skills||[]).filter(skill=>skill.type==="active"&&skill.unlock_level<=1).map(skill=>skill.id),activeSkillId:(classData.base_skills||[]).find(skill=>skill.type==="active"&&skill.unlock_level<=1)?.id||null,skillLoadout:(()=>{const first=(classData.base_skills||[]).find(skill=>skill.type==="active"&&skill.unlock_level<=1);return first?[first.id]:[];})(),deck:[],hand:[],discard:[],energy:3,currentEnergy:3,cardDeckVersion:0,combo:0,rage:0,charges:0,faith:0,element:"fire",magicCharge:0,totem:0,resource:0,resourceMax:resourceConfig.max_resource_by_class?.[classId]||classTable[classId].resource_max||100,legacyBonus:legacyEligible?0.5:0,legacyBonusUntil:legacyEligible?50:0,legacyGranted:legacyEligible,
    silver:balance.account.starter_pack.silver??balance.economy.starting_silver,
    bag:[{id:id(),type:"healing_potion",quantity:balance.economy.starting_potions??balance.account.starter_pack.healing_potions??3}],
    gear:Array(9).fill(null),equipmentSystemVersion:3,equipmentGuaranteedAtStage:{},relics:[],heroic:false,buffs:{},potionCapacityBonus:0,daily:null,difficulty:balance.difficulty.default,
    potionBelt:Array(balance.healing.potion_belt_slots).fill(null),dailyChest:{lastOpenedAt:0},achievements:[],loreRead:[],tutorial:{completed:false,step:0,rewardClaimed:false},
    progress:{highestEver:0,currentStage:1,checkpoints:[]},
    run:{active:false,id:null,experience:0,foundItemIds:[],stage:null,playerHp:0,snapshot:null,pendingRelicChoices:null,campStopsUsed:[],checkpointHeals:0,healingPenaltyFrom:0,healingPenaltyUntil:0,lastPotionStage:null,speed2:false,lives:mode.lives,buffs:{}},
    paragon:{level:0,xp:0,stats:{}},pity:{legendaryMisses:0,godlikeMisses:0},stats:{kills:0,elapsedMs:0,completionMs:0,pvpWins:0}
   };
   
   character.run.playerHp=maxHp(character);
   state.characters.push(character);state.activeCharacterId=character.id;
   if(starter){
    state.account.starterPackClaimed=true;
    state.account.premiumUntil=Math.max(state.account.premiumUntil||0,now()+balance.account.starter_pack.premium_hours*3600000);
   }
   return clone(character);
  }
  function getSkillUnlocks(character,catalog){
   return (catalog||[]).filter(skill=>skill.class_id===character.classId&&
    (!skill.branch_id||!character.branch||skill.branch_id===character.branch)&&character.level>=skill.unlock_level).map(skill=>skill.id);
  }
  function skillAvailable(character,skill){
   if(!character||!skill)return false;
   const unlockLevel=Number.isFinite(Number(skill.unlock_level))?Number(skill.unlock_level):1;
   return character.level>=unlockLevel&&(!skill.branch_id||!character.branch||character.branch===skill.branch_id);
  }
  const familiarCatalog=Object.freeze([
   {id:"wolf",name:"Пепельный волк",floor:0,chance:.10,effect:"heal",description:"10% в начале боя: восстановить 5% максимального здоровья."},
   {id:"raven",name:"Ворон сумрака",floor:3,chance:.05,effect:"free",description:"5% на розыгрыш платной карты без расхода энергии (не X). Не более раза за бой."},
   {id:"bat",name:"Ночная летучая мышь",floor:6,chance:.10,effect:"draw",description:"10% в начале боя: взять дополнительную карту."},
   {id:"golem",name:"Каменный фамильяр",floor:9,chance:.10,effect:"block",description:"10% в начале боя: получить броню в размере 3% максимального здоровья."},
   {id:"owl",name:"Сова затмения",floor:12,chance:.10,effect:"weak",description:"10% в начале боя: наложить 1 слабость на основного врага."}
  ]);
  const familiarById=value=>familiarCatalog.find(f=>f.id===value);
  // One account-wide collection. Preserve only companions that were actually selected before the paid collection was introduced.
  // A cloud/local restore replaces the live state in place without rebuilding
  // this engine. Normalize the account collection at its read/write boundary
  // as well as startup, preserving the original pre-paid-collection migration.
  function ensureFamiliarChest(){
   const account=state.account,previous=account.familiarChest;
   const legacy=!Object.prototype.hasOwnProperty.call(account,"familiarChest");
   if(previous?.version===1&&Array.isArray(previous.owned)&&previous.owned.every(familiarById)&&new Set(previous.owned).size===previous.owned.length&&Object.prototype.hasOwnProperty.call(previous,"last")&&previous.last!==undefined)return previous;
   const owned=new Set((Array.isArray(previous?.owned)?previous.owned:[]).filter(familiarById));
   if(legacy)for(const c of state.characters){const f=familiarById(c.towerTrail?.familiar);if(f&&Number(c.progress?.highestEver)>=f.floor)owned.add(f.id);}
   return account.familiarChest={version:1,owned:[...owned],last:previous?.last||null};
  }
  ensureFamiliarChest();
  const familiarChestCost=100,regularChance=.99/13;
  const familiarRewards=Object.freeze([
   ...familiarCatalog.map(f=>({id:f.id,kind:"familiar",name:f.name,amount:1,chance:regularChance})),
   {id:"refine",kind:"refine_stone",name:"Камень заточки ×10",amount:10,chance:regularChance},
   {id:"enhance",kind:"enhancement_stone",name:"Камень усиления V",amount:1,chance:regularChance},
   ...[50,20,10].map(amount=>({id:"diamond-"+amount,kind:"diamonds",name:amount+" кристаллов",amount,chance:regularChance})),
   ...[50000,20000,10000].map(amount=>({id:"silver-"+amount,kind:"silver",name:amount.toLocaleString("ru-RU")+" серебра",amount,chance:regularChance})),
   {id:"jackpot",kind:"diamonds",name:"500 кристаллов",amount:500,chance:.01,jackpot:true}
  ]);
  function ownsFamiliar(value){return !!familiarById(value)&&ensureFamiliarChest().owned.includes(value);}
  function familiarChestOffer(c){const collection=ensureFamiliarChest();return{cost:familiarChestCost,balance:state.account.diamonds,owned:[...collection.owned],rewards:clone(familiarRewards),last:clone(collection.last)};}
  function openFamiliarChest(c){
   if(c.run?.stage?.uiBattleSnapshot)throw new Error("Сундук доступен между боями");
   const wallet=Number(state.account.diamonds),silver=Number(c.silver);
   if(!Number.isSafeInteger(wallet)||wallet<familiarChestCost)throw new Error("Нужно 100 донатных кристаллов");
   if(!Number.isSafeInteger(silver)||silver<0||silver>Number.MAX_SAFE_INTEGER-50000||wallet>Number.MAX_SAFE_INTEGER-500)throw new Error("Недопустимый баланс");
   const roll=options.random?random():globalThis.crypto?.getRandomValues?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/4294967296:random();
   if(!Number.isFinite(roll)||roll<0||roll>=1)throw new Error("Не удалось определить награду");
   const reward=familiarRewards[roll>=.99?13:Math.min(12,Math.floor(roll/regularChance))];
   let item=null,duplicate=reward.kind==="familiar"&&ownsFamiliar(reward.id);
   if(reward.kind==="enhancement_stone"){
    const types=(balance.equipment.stone_types||[]).filter(type=>type.class_id===c.classId&&(!c.branch||type.branch_id===c.branch));
    const type=types[Math.floor(Math.max(0,Math.min(.999999999,random()))*types.length)];
    if(!type)throw new Error("Нет камня для класса героя");
    item={id:id(),type:"enhancement_stone",stoneType:clone(type),level:5,quantity:1};
   }else if(reward.kind==="refine_stone")item={id:id(),type:"refine_stone",quantity:10};
   const receipt={id:id(),characterId:c.id,reward:clone(reward),duplicate,compensation:duplicate?10000:0,item:clone(item),at:now()};
   const collection=ensureFamiliarChest();
   // Commit debit, prize and receipt synchronously, before any presentation plays.
   state.account.diamonds=wallet-familiarChestCost+(reward.kind==="diamonds"?reward.amount:0);
   if(reward.kind==="silver"||duplicate){c.silver=silver+(duplicate?10000:reward.amount);syncCheckpointSilver(c);}
   if(reward.kind==="familiar"&&!duplicate)collection.owned.push(reward.id);
   if(item)c.bag.push(item);
   collection.last=receipt;
   return clone(receipt);
  }

  function trailLedger(c){
   if(!c.towerTrail||typeof c.towerTrail!=="object"||Array.isArray(c.towerTrail))c.towerTrail={version:1,familiar:null,nemesis:null,trophies:[],nemesisHistory:[],nemesisKills:0};
   const t=c.towerTrail;
   if(!Array.isArray(t.trophies))t.trophies=[];
   if(!Array.isArray(t.nemesisHistory))t.nemesisHistory=[];
   return t;
  }
  function trailHash(key){let h=2166136261;for(const x of String(key)){h=Math.imul(h^x.charCodeAt(0),16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return ((h^h>>>16)>>>0)/4294967296;}
  function trailEligible(c,data=c.run?.stage){
   return !!(c.run?.active&&c.run.id&&c.run.id!=="training"&&data&&!data.autoReplay&&!data.temporaryEncounterType&&!c.run.dailyChallengeActive&&!c.run.autoReplayDeathPending&&!data.secretFloorNodeId);
  }
  function trailEncounterKey(c,data){
   const map=c.run.expeditionMap;
   return JSON.stringify([c.id,c.run.id,data.stage,data.expedition?map?.seed||"":null,data.expedition?map?.currentNodeId||data.expeditionEncounterIndex||0:null]);
  }
  const huntGear=Object.freeze([
   {id:"hunt-0",itemId:"legendary-hunt-silver-fang",name:"Клык серебряного хищника",effect:"heal",description:"В начале боя восстанавливает 1,5% максимального здоровья."},
   {id:"hunt-1",itemId:"legendary-hunt-nameless-medallion",name:"Медальон безымянного охотника",effect:"block",description:"В начале боя даёт броню: 2% максимального здоровья (не более 40)."},
   {id:"hunt-2",itemId:"legendary-hunt-crimson-seal",name:"Печать багрового следа",effect:"bleed",description:"В начале боя накладывает 1 кровотечение на основного врага."},
   {id:"hunt-3",itemId:"legendary-hunt-twilight-lens",name:"Линза сумеречного пожирателя",effect:"draw",description:"В начале боя берёшь 1 дополнительную карту."},
   {id:"hunt-4",itemId:"legendary-hunt-cursed-crown",name:"Коронная кость проклятого вожака",effect:"weak",description:"В начале боя накладывает 1 слабость на основного врага."}
  ]);
  const huntItemById=value=>huntGear.find(item=>item.itemId===value);
  function ownsHuntItem(c,item){
   if(!item)return false;
   const index=huntGear.indexOf(item),floor=huntFloors[index];
   return trailLedger(c).trophies.some(t=>t?.id===item.id&&Number.isInteger(t.floor)&&t.floor>=floor&&t.floor<floor+4);
  }
  function huntGearView(c){
   const ledger=trailLedger(c),selected=huntItemById(ledger.selectedHuntTrophy);
   return {selected:ownsHuntItem(c,selected)?selected.itemId:null,items:huntGear.filter(item=>ownsHuntItem(c,item)).map(item=>({...item,rarity:"Легендарная"}))};
  }
  function chooseHuntTrophy(c,value){
   if(c.run?.stage?.uiBattleSnapshot)throw new Error("Сменить охотничий трофей можно между боями");
   if(value!==null&&!ownsHuntItem(c,huntItemById(value)))throw new Error("Сначала добудь этот трофей в охоте");
   trailLedger(c).selectedHuntTrophy=value;
   return huntGearView(c);
  }
  function huntTrophyOpening(c){
   const stage=c.run?.stage;
   if(!trailEligible(c,stage))return null;
   const key=trailEncounterKey(c,stage);
   if(stage.huntTrophyV1?.key===key)return null;
   const item=huntItemById(trailLedger(c).selectedHuntTrophy),eligible=!stage.uiBattleSnapshot&&ownsHuntItem(c,item);
   const record=stage.huntTrophyV1={key,itemId:eligible?item.itemId:null,receipt:null};
   if(!eligible)return null;
   const max=maxHp(c),amount=item.effect==="heal"?Math.max(0,Math.min(max-c.run.playerHp,Math.floor(max*.015))):item.effect==="block"?Math.min(40,Math.max(1,Math.floor(max*.02))):1;
   if(item.effect==="heal")c.run.playerHp+=amount;
   return record.receipt={itemId:item.itemId,name:item.name,effect:item.effect,amount};
  }
  function familiarOffer(c){const ledger=trailLedger(c);return {selected:ownsFamiliar(ledger.familiar)?ledger.familiar:null,options:familiarCatalog.map(f=>({...f,bond:familiarBond(c,f.id),unlocked:ownsFamiliar(f.id)})),nemesis:clone(ledger.nemesis||null),history:clone(ledger.nemesisHistory.slice(-5)),trophies:clone(ledger.trophies),huntGear:huntGearView(c)};}
  function chooseFamiliar(c,value){if(value&&c.towerTrail?.bonds?.[value]?.life?.until)throw new Error("Сначала заверши экспедицию");if(value!==null&&!ownsFamiliar(value))throw new Error("Фамильяр ещё не открыт");if(c.run?.stage?.uiBattleSnapshot)throw new Error("Сменить фамильяра можно между боями");trailLedger(c).familiar=value;return familiarOffer(c);}
  function lockFamiliar(c,stage=c.run?.stage){
   if(!trailEligible(c,stage))return null;
   const key=trailEncounterKey(c,stage);
   if(stage.familiarV1?.key===key)return stage.familiarV1;
   // Old saved battles cannot gain a new opening proc on upgrade.
   const f=familiarById(trailLedger(c).familiar),available=f&&ownsFamiliar(f.id)&&!c.towerTrail?.bonds?.[f.id]?.life?.until&&!stage.uiBattleSnapshot;
   return stage.familiarV1={key,id:available?f.id:null,...(available?familiarBond(c,f.id):{}),opened:false,attempts:0,proc:null};
  }
  function familiarOpening(c){
   const record=lockFamiliar(c),f=familiarById(record?.id);
   if(!record||record.opened)return null;
   record.opened=true;
   if(!f||f.effect==="free"||trailHash(record.key+":"+f.id+":opening")>=f.chance)return null;
   const max=maxHp(c),amount=f.effect==="heal"?Math.max(0,Math.min(max-c.run.playerHp,Math.floor(max*.05))):f.effect==="block"?Math.max(1,Math.floor(max*.03)):1;
   if(f.effect==="heal")c.run.playerHp+=amount;
   return record.proc={name:f.name,effect:f.effect,amount};
  }
  function familiarPrice(c,cost,isX){const rec=c.run?.stage?.familiarV1;return !!(trailEligible(c)&&rec?.key===trailEncounterKey(c,c.run.stage)&&rec.id==="raven"&&!rec.proc&&cost>0&&!isX&&trailHash(rec.key+":raven:card:"+rec.attempts)<.05);}
  function familiarSpend(c,cost,isX){const rec=c.run?.stage?.familiarV1;if(!trailEligible(c)||rec?.key!==trailEncounterKey(c,c.run.stage)||rec.id!=="raven"||rec.proc||cost<=0||isX)return null;const free=familiarPrice(c,cost,isX);rec.attempts++;return free?(rec.proc={name:familiarById("raven").name,effect:"free",amount:cost}):null;}
  const huntNames=["Серебряный хищник","Безымянный охотник","Хранитель багрового следа","Пожиратель сумерек","Проклятый вожак"];
  const huntFloors=[7,27,67,117,177];
  function trailRoom(c,data,mob,room,kind,finalFloor){
   if(!trailEligible(c,data)||finalFloor||kind!=="normal"||room?.type!=="battle"||mob.type!=="normal"||!room||room.status!=="current"||data.expeditionRoute==="swift"||Number(c.progress.highestEver)>=Number(data.stage))return;
   const ledger=trailLedger(c),key=trailEncounterKey(c,data),floor=Number(data.stage),n=ledger.nemesis;
   if(n&&!n.defeated&&floor>=n.returnFloor&&(!n.key||n.key===key||floor>Number(n.lastFloor||0))){
    n.key=key;n.lastFloor=floor;
    const rank=Math.min(3,Math.max(1,Number(n.wins)||1));
    mob.grudge=rank;
    Object.assign(mob,{mobId:n.mobId||mob.mobId,role:n.role||mob.role,name:["","Мститель","Неумолимый","Бич Башни"][rank]+" · "+String(n.name).replace(/^Мститель · /,""),roleIcon:balance.mobs.roles?.[n.role]?.icon||"",speed:balance.mobs.roles?.[n.role]?.speed||1,trailNemesisId:n.id});return;
   }
   const index=huntFloors.findIndex((start,i)=>floor>=start&&floor<start+4&&!ledger.trophies.some(t=>t.id==="hunt-"+i));
   if(index>=0&&trailHash(c.id+":"+floor+":hunt")<.45){mob.name=huntNames[index];mob.trailHuntId="hunt-"+index;}
  }
  function trailDeath(c){
   const stage=c.run?.stage;if(!trailEligible(c,stage)||Number(c.run.playerHp)>0||!stage.expedition||stage.expeditionFinal||stage.boss)return;
   const killer=stage.mobs?.find(m=>m.index===stage.trailKillerIndex);
   if(!killer||killer.type!=="normal"||stage.killedIndices?.includes(killer.index))return;
   const ledger=trailLedger(c),key=trailEncounterKey(c,stage);
   if(ledger.lastDeathKey===key)return;
   ledger.lastDeathKey=key;
   let n=ledger.nemesis;
   if(n&&!n.defeated){
    if(killer.trailNemesisId===n.id){
     n.wins=Math.min(999,(Number(n.wins)||1)+1);
     n.duels=[...(n.duels||[n.deathFloor]),Number(stage.stage)].slice(-5);
    }
    n.returnFloor=Math.min(249,Math.max(2,Number(stage.stage)+1));n.key=null;
    return;
   }
   if((Number(ledger.nemesisKills)||0)>=10)return;
   const roles=["normal","tank","poison","healer","bleed","saboteur"];
   const name=String(killer.name||balance.mobs.roles?.[killer.role]?.name||"Противник").slice(0,60);
   ledger.nemesis={id:"nemesis-"+(Number(ledger.nemesisKills)||0),name:"Мститель · "+name,mobId:killer.mobId||null,role:roles.includes(killer.role)?killer.role:"normal",wins:1,deathFloor:Number(stage.stage),returnFloor:Math.min(249,Math.max(2,Number(stage.stage)+1)),key:null,defeated:false};
  }
  function trailWin(c,stage,enemy){
   if(!trailEligible(c,stage)||!stage.expedition||stage.expeditionFinal||stage.expeditionRoute==="swift"||Number(c.progress.highestEver)>=Number(stage.stage)||enemy.type!=="normal")return null;
   const ledger=trailLedger(c),key=trailEncounterKey(c,stage),n=ledger.nemesis;
   if(enemy.trailNemesisId&&n&&!n.defeated&&n.id===enemy.trailNemesisId&&n.key===key){
    n.defeated=true;ledger.nemesisKills=(Number(ledger.nemesisKills)||0)+1;
    ledger.nemesisHistory.push({...n,victoryFloor:stage.stage});ledger.nemesisHistory=ledger.nemesisHistory.slice(-10);
    return {name:n.name,quantity:3};
   }
   const i=huntFloors.findIndex((_,index)=>enemy.trailHuntId==="hunt-"+index);
   if(i>=0&&Number(stage.stage)>=huntFloors[i]&&Number(stage.stage)<huntFloors[i]+4&&!ledger.trophies.some(t=>t.id===enemy.trailHuntId)){
    const item=huntGear[i];
    ledger.trophies.push({id:enemy.trailHuntId,name:huntNames[i],floor:Number(stage.stage),reward:"5 ядер монстра",itemId:item.itemId});
    return {name:huntNames[i],quantity:5,legendaryTrophy:{itemId:item.itemId,name:item.name,rarity:"Легендарная",description:item.description}};
   }
   return null;
  }
  function stagePlan(character,stage){
   const map=balance.map,boss=stage%map.boss_every===0,range=(map.gauntlet_ranges||[]).find(item=>stage>=item.min&&stage<=item.max);
   let count=map.boss_mob_count;
   if(!boss){
    const allowed=range?.allowed||[3,5],weights=range?.weights||[0.625,0.375],roll=random();
    let total=0;count=allowed[allowed.length-1]||map.normal_mob_count;
    for(let i=0;i<allowed.length;i++){total+=weights[i]||0;if(roll<total){count=allowed[i];break;}}
   }
   const modifiers=runModifiers(character);
   const eliteChance=Math.min(1,map.elite_chance*modifiers.reduce((multiplier,modifier)=>multiplier*(modifier.elite_chance_multiplier||1),1));
   const eliteIndex=!boss&&random()<eliteChance?Math.floor(random()*count):-1;
   const roleConfig=balance.mobs.roles||{},roleOrder=roleConfig.guaranteed_order||["healer","poison","tank"],chapter=chapterForStage(stage),chapterMobs=chapter?.mob_pool||chapter?.mobs||[];
   // Every mob of the chapter appears on the floor at least once (shuffled first), extra slots are random.
   const floorMobIds=[];
   if(chapterMobs.length){
    const shuffled=[...chapterMobs];
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
    for(let index=0;index<count;index++)floorMobIds.push(index<shuffled.length?shuffled[index]:chapterMobs[Math.floor(random()*chapterMobs.length)]);
   }
   return{stage,boss,count,mobs:Array.from({length:count},(_,index)=>{
    const baseRole=boss?"boss":roleOrder[index]||roleConfig.normal_remainder||"normal";
    let role=baseRole;
    if(!boss&&baseRole==="normal"){
     let roleSeed=0;
     for(const seedChar of String(character.id)+":"+stage+":"+index+":saboteur")roleSeed=(Math.imul(roleSeed,31)+seedChar.charCodeAt(0))>>>0;
     const saboteurChance=Math.max(0,Math.min(1,Number(roleConfig.saboteur_chance??.22)));
     if(roleSeed/4294967296<saboteurChance)role="saboteur";
    }
    const weakness=damageTypes[(stage+index)%damageTypes.length],resistance=damageTypes[(stage+index+(roleConfig.assignment_resistance_offset||2))%damageTypes.length];
    const mob={
     index,type:boss?"boss":index===eliteIndex?"elite":"normal",
     mobId:floorMobIds[index]??null,
     role,heroicTrait:character.heroic?(role==="healer"?"medic":role==="tank"?"reflector":role==="poison"?"volatile":null):null,runShieldFraction:runModifiers(character).reduce((v,m)=>Math.max(v,m.all_enemies_shield_fraction||0),0),roleIcon:roleConfig[role]?.icon||"",speed:roleConfig[role]?.speed||1,
     mechanic:index===eliteIndex?map.elite_mechanics[Math.floor(random()*map.elite_mechanics.length)]:null,
     weakness,resistance,
     statMultiplier:character.heroic?map.heroic_stat_multiplier:1
    };
    return character.run?.dailyChallengeActive?mob:bindCreatureAffinity(mob);
   })};
  }
  function campStopEligible(character,stageValue){
   const stage=Number(stageValue),bossEvery=Math.max(1,Number(balance.map.boss_every)||10);
   return Number.isInteger(stage)&&stage>0&&stage<=character.progress.highestEver&&!character.run.stage&&(stage%bossEvery===0||stage%50===0);
  }
  function canUseCampStop(characterId,stage){
   const character=getChar(characterId),used=Array.isArray(character.run.campStopsUsed)?character.run.campStopsUsed:[];
   return campStopEligible(character,stage)&&!used.includes(Number(stage));
  }
  function checkpointDurableDeck(character){
   const cardPool=[
    ...(character.deck||[]),...(character.hand||[]),...(character.discard||[]),...(character.exhaustPile||[])
   ],seen=new Set();
   return cardPool.filter(card=>{
    if(!durableCombatCard(card))return false;
    const key=card.instanceId||String(card.id||"card")+"-"+seen.size;
    if(seen.has(key))return false;
    seen.add(key);return true;
   });
  }
  // Durable silver transactions are not rewound with a failed encounter.
  // Keep the existing valid checkpoint scope, without copying live battle gear,
  // card piles, relics or health from an unrelated shop/reward transaction.
  function syncCheckpointSilver(character){
   const snapshot=character.run?.snapshot,checkpointStage=Number(snapshot?.stage),progressStage=Number(character.progress?.currentStage);
   const silver=Number(character.silver);
   if(!snapshot||!Number.isInteger(checkpointStage)||checkpointStage<1||!Number.isInteger(progressStage)||checkpointStage>progressStage||!Number.isSafeInteger(silver)||silver<0)return false;
   snapshot.silver=silver;return true;
  }
  function syncCheckpointSnapshot(character,options){
   const snapshot=character.run?.snapshot;
   const checkpointStage=Number(snapshot?.stage),progressStage=Number(character.progress?.currentStage);
   if(!snapshot||!Number.isFinite(checkpointStage)||!Number.isFinite(progressStage)||checkpointStage>progressStage)return false;
   const includeHealth=options===true||options?.includeHealth===true;
   const deck=checkpointDurableDeck(character);
   if(includeHealth)snapshot.hp=Math.max(0,Math.min(maxHp(character),Number(character.run.playerHp)||0));
   snapshot.silver=Math.max(0,Number(character.silver)||0);
   snapshot.deck=clone(deck);
   snapshot.relics=clone(character.relics||[]);
   snapshot.gear=clone(character.gear||[]);
   return true;
  }
  function useCampRest(characterId,stage){
   const character=getChar(characterId),stageNumber=Number(stage);
   if(!canUseCampStop(characterId,stageNumber))throw new Error("Привал на этом этапе недоступен или уже использован");
   const maximum=maxHp(character),before=Math.max(0,Math.min(maximum,Number(character.run.playerHp)||0));
   const after=Math.min(maximum,before+Math.round(maximum*.3));
   character.run.playerHp=after;
   character.run.campStopsUsed=Array.isArray(character.run.campStopsUsed)?character.run.campStopsUsed:[];
   character.run.campStopsUsed.push(stageNumber);
   syncCheckpointSnapshot(character,{includeHealth:true});
   return{stage:stageNumber,restored:after-before,hp:after,maxHp:maximum};
  }
  function claimCampForge(characterId,stage){
   const character=getChar(characterId),stageNumber=Number(stage);
   if(!canUseCampStop(characterId,stageNumber))throw new Error("Привал на этом этапе недоступен или уже использован");
   character.run.campStopsUsed=Array.isArray(character.run.campStopsUsed)?character.run.campStopsUsed:[];
   character.run.campStopsUsed.push(stageNumber);
   return{stage:stageNumber,used:true};
  }
  let seasonElectionGate=null;
  function setSeasonElectionGate(fn){seasonElectionGate=typeof fn==="function"?fn:null;}
  function beginRun(character){
   if(character.run.active)return;
   if(seasonElectionGate&&!seasonElectionGate())throw new Error("Проверяем выбор сезона. Повтори попытку через несколько секунд.");
   character.progressionCurveVersion=2;
   if(!character.run.runModifierId){const offered=runModifierOptions(character.id);if(offered.length)character.run.runModifierId=offered[0].id;}
   const season=ensureSeason(),difficulty=difficultyOf(character);
   character.run={...character.run,active:true,id:id(),experience:0,foundItemIds:[],stage:null,rescueUsed:false,weeklyCompletionCounted:false,campStopsUsed:[],
    checkpointHeals:0,healingPenaltyFrom:0,healingPenaltyUntil:0,speed2:false,lives:difficulty.lives,playerHp:maxHp(character),
    difficulty:character.difficulty||balance.difficulty.default,season:clone(season),dailyModifier:dailyModifierForNow(),startedAt:now()};
  }
  // Character-local, non-power mastery: unique genuine Tower boss gates only.
  function masteryGate(stage){
   const every=Math.max(1,Math.floor(Number(balance.map.boss_every)||10));
   return Number.isInteger(stage)&&stage>=every&&stage<=Number(balance.map.total_stages)&&stage%every===0;
  }
  function masteryBranch(character,branch){
   return typeof branch==="string"&&(classTable[character.classId]?.branches||[]).some(entry=>(typeof entry==="string"?entry:entry.id)===branch);
  }
  function masteryReceipts(character){
   const journal=character.classMastery,found=new Map();
   if(journal?.version!==1||journal.classId!==character.classId||!Array.isArray(journal.receipts))return [];
   for(const record of journal.receipts){
    if(!record||!["normal","heroic"].includes(record.mode)||!masteryGate(record.stage)||!masteryBranch(character,record.branch))continue;
    const id=record.mode+":"+record.stage;
    if(record.id!==id||found.has(id))continue;
    found.set(id,{id,mode:record.mode,stage:record.stage,branch:record.branch});
   }
   return [...found.values()].sort((a,b)=>a.mode===b.mode?a.stage-b.stage:a.mode==="normal"?-1:1);
  }
  function getClassMastery(characterId){
   const c=getChar(characterId),receipts=masteryReceipts(c);
   const capacity=Math.floor(Number(balance.map.total_stages)/Math.max(1,Math.floor(Number(balance.map.boss_every)||10)));
   const normal=receipts.filter(r=>r.mode==="normal").length,heroic=receipts.length-normal;
   const milestones=[["normal",1,"Посвящённый"],["normal",5,"Адепт"],["normal",15,"Ветеран"],["normal",25,"Мастер класса"],["heroic",3,"Мастер-герой"],["heroic",10,"Великий мастер"],["heroic",25,"Легенда класса"]]
    .filter(([,target])=>target<=capacity).map(([mode,target,title])=>({mode,target,title,earned:(mode==="normal"?normal:heroic)>=target}));
   const rank=milestones.filter(m=>m.earned).at(-1)?.title||"Ученик";
   const branches=(classTable[c.classId]?.branches||[]).map(entry=>typeof entry==="string"?entry:entry.id).map(branch=>({branch,normal:receipts.filter(r=>r.branch===branch&&r.mode==="normal").length,heroic:receipts.filter(r=>r.branch===branch&&r.mode==="heroic").length}));
   return {classId:c.classId,receipts,rank,normal,heroic,capacity,milestones,branches};
  }
  // Only actual #41 gate receipts or historical awarded checkpoint receipts
  // prove eligibility. A skip/unlocked floor or aggregate kill count is not evidence.
  function getBossRematchCatalog(characterId){
   const character=getChar(characterId),receipts=masteryReceipts(character),eligible=new Set(receipts.map(r=>r.stage)),every=Math.max(1,Math.floor(Number(balance.map.boss_every)||10)),total=Math.max(0,Number(balance.map.total_stages)||0),roster=balance.bosses?.archetypes||[];
   if(Array.isArray(character.progress?.checkpointRewards))for(const r of character.progress.checkpointRewards){
    if(r&&masteryGate(r.stage)&&Number.isFinite(r.claimedAt)&&r.claimedAt>0&&Number.isFinite(r.silver)&&r.silver>0)eligible.add(r.stage);
   }
   const journal=character.bossRematchVictories,won=new Map();
   if(journal?.version===1&&journal.classId===character.classId&&Array.isArray(journal.receipts))for(const r of journal.receipts){if(r&&masteryGate(r.floor)&&typeof r.bossId==="string"&&!won.has(r.floor))won.set(r.floor,r.bossId);}
   const rows=[];
   for(let floor=every;floor<=total;floor+=every){
    const boss=roster[(Math.floor(floor/every)-1)%Math.max(1,roster.length)];
    const bossId=typeof boss?.id==="string"?boss.id:"warden",bossName=typeof boss?.name==="string"?boss.name:"Босс";
    const admitted=eligible.has(floor)&&!!boss?.id;
    rows.push({floor,bossId,bossName,eligible:admitted,victory:admitted&&won.get(floor)===bossId});
   }
   return rows;
  }
  // Boss records reuse authentic #41 receipts. Optional best-result snapshots
  // are local, bounded metadata; never grant a reward or infer old combat results.
  function archiveBestResults(character,receipts){
   const rows=character.classMastery?.bestResults,byId=new Map(),duplicates=new Set(),ids=new Set(receipts.map(r=>r.id));
   if(!Array.isArray(rows))return byId;
   const safeDeck=ids=>ids===null||Array.isArray(ids)&&ids.length===15&&ids.every(id=>typeof id==="string"&&/^[a-z0-9._-]{1,120}$/i.test(id));
   for(const row of rows){
    if(!row||!ids.has(row.id)||row.classId!==character.classId||!masteryBranch(character,row.branch)||!Number.isInteger(row.level)||row.level<1||row.level>Number(balance.xp_curve.max_level||100)||!Number.isInteger(row.rounds)||row.rounds<1||row.rounds>120||!safeDeck(row.deckIds))continue;
    if(byId.has(row.id)){duplicates.add(row.id);continue;}
    byId.set(row.id,{id:row.id,classId:row.classId,branch:row.branch,level:row.level,rounds:row.rounds,deckIds:row.deckIds===null?null:row.deckIds.slice()});
   }
   for(const id of duplicates)byId.delete(id);
   return byId;
  }
  function bossArchiveRecord(character,stageData,evidence,id){
   const context=stageData.masteryContext,snapshot=stageData.uiBattleSnapshot;
   // The live UI supplies the finishing round only if the previous committed
   // combat snapshot agrees. Recovery/engine-only calls have no measured result.
   if(!evidence||evidence.version!==1||evidence.runId!==character.run.id||evidence.stage!==stageData.stage||evidence.encounterIndex!==(Number(stageData.expeditionEncounterIndex)||0)||evidence.classId!==character.classId||evidence.branch!==context.branch||!Number.isInteger(evidence.level)||evidence.level<1||evidence.level>character.level||evidence.level>Number(balance.xp_curve.max_level||100)||!Number.isInteger(evidence.rounds)||evidence.rounds<1||evidence.rounds>120||evidence.completedTurns!==evidence.rounds-1||!snapshot||snapshot.round!==evidence.rounds||snapshot.combatState?.playerTurnCount!==evidence.completedTurns||!Array.isArray(snapshot.enemies)||!snapshot.enemies.some(enemy=>enemy?.type==="boss")||snapshot.combatState?.guildRaid||snapshot.combatState?.dailyBoss||snapshot.combatState?.towerFloor)return null;
   // This is the selected run deck, not upgraded/generated temporary cards, and
   // not its editable/user-named preset. Missing canonical IDs are not fabricated.
   const ids=character.run.deckCardIds,deckIds=Array.isArray(ids)&&ids.length===15&&ids.every(key=>typeof key==="string"&&/^[a-z0-9._-]{1,120}$/i.test(key))&&validateSavedDeck(character.id,{cards:ids}).valid?ids.slice():null;
   return {id,classId:character.classId,branch:context.branch,level:evidence.level,rounds:evidence.rounds,deckIds};
  }
  function getBossVictoryArchive(characterId){
   const character=getChar(characterId),view=getClassMastery(characterId),best=archiveBestResults(character,view.receipts),grouped=new Map(),roster=balance.bosses?.archetypes||[],every=Math.max(1,Math.floor(Number(balance.map.boss_every)||10));
   for(const receipt of view.receipts){
    let row=grouped.get(receipt.stage);
    if(!row){const boss=roster[(Math.floor(receipt.stage/every)-1)%Math.max(1,roster.length)];row={stage:receipt.stage,bossId:typeof boss?.id==="string"?boss.id:"warden",bossName:typeof boss?.name==="string"?boss.name:"Босс Башни",normal:null,heroic:null};grouped.set(receipt.stage,row);}
    row[receipt.mode]={...receipt,best:best.get(receipt.id)||null};
   }
   return {capacity:view.capacity,normal:view.normal,heroic:view.heroic,entries:[...grouped.values()].sort((a,b)=>a.stage-b.stage)};
  }
  function recordClassMastery(character,stageData,evidence){
   const context=stageData.masteryContext,stage=stageData.stage,mode=character.heroic?"heroic":"normal";
   if(!context||context.version!==1||context.stage!==stage||context.runId!==character.run.id||context.classId!==character.classId||context.branch!==character.branch||context.mode!==mode||!masteryBranch(character,context.branch)||!masteryGate(stage)||!stageData.boss||stageData.temporaryEncounterType||stageData.autoReplay||stageData.encounterResolution||stageData.expedition&&(!stageData.expeditionFinal||stageData.expeditionRoute==="swift")||!character.run.active||!(Number(character.run.playerHp)>0))return;
   const killed=new Set(stageData.killedIndices);
   if(!stageData.mobs.length||!stageData.mobs.every((_,index)=>killed.has(index))||!stageData.mobs.some((mob,index)=>mob.type==="boss"&&killed.has(index)))return;
   const receipts=masteryReceipts(character),id=mode+":"+stage;
   const earned=receipts.some(r=>r.id===id),best=archiveBestResults(character,receipts),previous=best.get(id),candidate=bossArchiveRecord(character,stageData,evidence,id);
   const improves=!!candidate&&(!previous||candidate.rounds<previous.rounds);
   if(earned&&!improves)return;
   if(!earned)receipts.push({id,mode,stage,branch:context.branch});
   if(improves)best.set(id,candidate);
   character.classMastery={version:1,classId:character.classId,receipts,...(best.size?{bestResults:[...best.values()]}:{})};
  }
  function ngPlusLegacyProof(c){return masteryReceipts(c).some(row=>row.stage===250);}
  function newGamePlusView(characterId){
   const c=getChar(characterId);
   if(!refugeNG)return {unlocked:false,active:false,achievements:[],frontier:0,bestFloor:0,completed:0};
   const v=refugeNG.view(c,ngPlusLegacyProof(c));
   return {...v,unlocked:v.unlocked&&Number(c.progress.highestEver)>=250};
  }
  function ngPlusSafeBoundary(c){
   const r=c.run||{};
   return !r.stage&&!r.autoReplayDeathPending&&!r.dailyChallengeActive&&!(r.active&&Number(r.playerHp)<=0)&&!r.pendingTrial&&!r.pendingChampion&&!r.pendingEchoStage&&!r.pendingRelicChoices?.length&&!r.bonusReward&&!c.pendingCardReward?.length;
  }
  function startNewGamePlus(characterId){
   const c=getChar(characterId),view=newGamePlusView(characterId);
   if(!view.unlocked)throw new Error("Сначала победи настоящего босса 250-го этажа Башни");
   if(view.active)throw new Error("Новая игра+ уже начата");
   if(!ngPlusSafeBoundary(c))throw new Error("Сначала заверши бой и получи все награды");
   const next=refugeNG.start(c,true);
   if(!next)throw new Error("Не удалось начать Новую игру+");
   const oldRun=c.run||{},difficulty=difficultyOf(c);
   // Start a fresh run only. Character/account wallets, levels, cards saved
   // in named builds, collection, gear, bags, skills and career record stay intact.
   c.run={active:false,id:null,experience:0,foundItemIds:[],stage:null,playerHp:maxHp(c),
    snapshot:null,pendingRelicChoices:null,campStopsUsed:[],checkpointHeals:0,healingPenaltyFrom:0,healingPenaltyUntil:0,lastPotionStage:null,speed2:false,lives:difficulty.lives,
    buffs:oldRun.buffs||{},ngPlusAttempt:next.attempt};
   c.progress.currentStage=1;
   c.deck=[];c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=0;c.currentEnergy=Number(c.energy)||3;
   return newGamePlusView(characterId);
  }
  function abandonNewGamePlus(characterId){
   const c=getChar(characterId);
   if(!refugeNG?.isActive(c))return false;
   if(!ngPlusSafeBoundary(c))throw new Error("Сначала заверши бой и получи все награды");
   // No refunded items or resources; return to ordinary rules at this floor.
   return refugeNG.abandoned(c);
  }

  function beginStage(characterId,requestedStage,options){
   const character=getChar(characterId);
   if(character.run.autoReplayDeathPending||character.run.active&&Number(character.run.playerHp)<=0)throw new Error("Сначала подтверди смерть персонажа");
   const stage=requestedStage||character.progress.currentStage;
   const highest=character.progress.highestEver;
   const skipFloors=options?.skipFloors===true;
   if(refugeNG?.isActive(character)&&(skipFloors||!refugeNG.floorAllowed(character,stage)||highest<250))throw new Error("Новая игра+: только следующий этаж без пропусков");
   if(skipFloors&&(character.run.stage||stage>highest||stage<1))throw new Error("Неверная начальная точка пропуска этажей");
   if(!skipFloors&&stage>highest+1)throw new Error("Этаж станет доступен после прохождения предыдущего");
   if(stage<1||stage>balance.map.total_stages)throw new Error("Указан неверный этаж на карте");
   // A page refresh can leave the persisted run.stage in localStorage while
   // the UI battle object is recreated. Re-entering that same stage is a
   // resume operation, not a second stage start.
   if(character.run.stage){
    // The saved stage is authoritative; map selection may be stale after reload.
    return clone(character.run.stage);
   }
   beginRun(character);
   const plan=stagePlan(character,stage),previousStage=character.run.stage;
   character.run.stage={...plan,enemyIndex:0,targetIndex:0,killedIndices:[],potionUsedTargets:[],potionSlotUsed:false,startedAt:now(),bossPhase:1};
   if(refugeNG?.isActive(character))character.run.stage.ngPlusAttempt=character.newGamePlusV1.attempt;
   if(plan.boss&&masteryGate(stage)&&masteryBranch(character,character.branch))character.run.stage.masteryContext={version:1,stage,runId:character.run.id,classId:character.classId,branch:character.branch,mode:character.heroic?"heroic":"normal"};
   const relics=(character.relics||[]).map(relicId=>RELICS_DATABASE[relicId]).filter(Boolean);
   const sumEffect=type=>relics.reduce((sum,relic)=>sum+(relic.effect?.type===type?Number(relic.effect.value)||0:0),0);
   const maxEffect=type=>relics.reduce((value,relic)=>relic.effect?.type===type?Math.max(value,Number(relic.effect.value)||0):value,0);
   const greed=relics.find(relic=>relic.effect?.type==="gold_and_hp_tradeoff");
   const classRelicPieces=relics.filter(relic=>relic.classId===character.classId).length;
   character.run.stage.relicSetPieces=classRelicPieces;
   character.run.stage.relicSetBonuses={two:classRelicPieces>=2,three:classRelicPieces>=3,four:classRelicPieces>=4};
   character.run.stage.relicStartingBlock=sumEffect("start_block")+(classRelicPieces>=3?6:0);
   character.run.stage.relicStartDamage=sumEffect("start_damage_all");
   character.run.stage.relicStartWeak=sumEffect("start_weak_all")+(classRelicPieces>=4&&character.classId==="shaman"?1:0);
   character.run.stage.relicStartingDraw=sumEffect("start_draw")+(classRelicPieces>=2?1:0);
   character.run.stage.relicStartHeal=sumEffect("start_heal")+(classRelicPieces>=4&&character.classId==="bishop"?8:0);
   character.run.stage.relicFirstAttackMultiplier=Math.max(maxEffect("first_attack_multiplier"),classRelicPieces>=4&&character.classId==="assassin"?2:0);
   character.run.stage.relicAttackBonus=sumEffect("card_attack_bonus")+(classRelicPieces>=4&&character.classId==="destroyer"?2:0);
   character.run.stage.relicBlockBonus=sumEffect("card_block_bonus")+(classRelicPieces>=4&&character.classId==="duelist"?2:0);
   character.run.stage.relicSpellPower=sumEffect("card_spell_power")+(classRelicPieces>=4&&character.classId==="elemental"?2:0);
   if(classRelicPieces>=4&&character.classId==="dragonkin")character.run.stage.relicStartingBlock+=8;
   character.run.stage.relicBranchSynergyBonus=relics.reduce((sum,relic)=>sum+(relic.effect?.type==="branch_synergy_bonus"&&relic.classId===character.classId&&relic.branchId===character.branch?Math.max(0,Number(relic.effect.value)||0):0),0);
   character.run.stage.relicHpPenalty=Number(greed?.effect?.value?.hpPenalty)||0;
   if(character.run.stage.relicHpPenalty>0){
    const hpBase=Math.min(Number(character.run.playerHp)||maxHp(character),maxHp(character));
    character.run.playerHp=Math.max(1,Math.round(hpBase*(1-Math.min(.9,character.run.stage.relicHpPenalty))));
   }
   if(character.run.stage.relicStartHeal>0&&!character.run.stage.relicStartHealApplied){
    character.run.playerHp=Math.min(maxHp(character),Math.max(0,Number(character.run.playerHp)||0)+character.run.stage.relicStartHeal);
    character.run.stage.relicStartHealApplied=true;
   }
   const startFraction=resourceConfig.starting_fraction??0.58;
   character.resource=Math.min(character.resourceMax,Math.max(character.resource||0,Math.round(character.resourceMax*startFraction)));
   character.run.speed2=false;
   return clone(character.run.stage);
  }
  function autoReplayReason(characterId){
   const c=getChar(characterId),run=c.run,floor=Number(c.progress.currentStage),cap=Number(c.progress.highestEver)-balance.auto_battle.highest_ever_offset;
   if(refugeNG?.isActive(c))return "В Новой игре+ автобой отключён";
   if(run.autoReplayDeathPending||run.active&&(!(Number(run.playerHp)>0)))return "Сначала подтверди смерть персонажа";
   if(!difficultyOf(c).auto_battle)return "В режиме «Хардкор» автобой отключён";
   if(run.stage)return "Автобой нельзя включить во время ручного боя";
   if(!Number.isInteger(floor)||floor<1||floor>cap||floor>balance.map.total_stages)return "Нет ранее пройденных этапов для авто-боя";
   if(floor%Math.max(1,Number(balance.map.boss_every)||10)===0)return "Босс требует ручного боя";
   if(run.dailyChallengeActive||run.pendingTrial||run.pendingChampion||run.bonusReward||c.pendingCardReward?.length||run.pendingRelicChoices?.length||run.pendingEchoStage)return "Сначала заверши особое событие или получи награды";
   if(run.mapEvents?.[floor]&&!run.completedMapEvents?.includes(floor))return "Особое событие требует ручного решения";
   const map=run.expeditionMap;if(Number(map?.stage)===floor&&map.currentNodeId!=="start")return "Продолжи текущий маршрут вручную";
   return "";
  }
  function beginAutoReplayStage(characterId){
   const reason=autoReplayReason(characterId);if(reason)throw new Error(reason);
   const c=getChar(characterId),floor=c.progress.currentStage;
   beginStage(characterId,floor);const stage=c.run.stage;
   stage.autoReplay={version:1,stage:floor,runId:String(c.run.id||"run"),originalMobs:stage.mobs.map(mob=>({type:mob.type}))};
   return clone(stage);
  }
  function validAutoReplay(c,stage){
   const replay=stage?.autoReplay,floor=Number(stage?.stage),original=replay?.originalMobs;
   return replay?.version===1&&Number(replay.stage)===floor&&String(replay.runId)===String(c.run.id||"run")&&!stage.expedition&&!stage.boss&&!stage.temporaryEncounterType&&Number(c.progress.currentStage)===floor&&floor<=Number(c.progress.highestEver)-balance.auto_battle.highest_ever_offset&&floor%Math.max(1,Number(balance.map.boss_every)||10)!==0&&difficultyOf(c).auto_battle&&Array.isArray(original)&&original.length>0&&original.length<=stage.mobs.length&&original.every((m,i)=>["normal","elite"].includes(m.type)&&stage.mobs[i]?.type===m.type);
  }
  function finishAutoReplayEnemy(c,stage,targetIndex){
   if(!validAutoReplay(c,stage)||!(Number(c.run.playerHp)>0)||c.run.autoReplayDeathPending)throw new Error("Автобой недоступен · подтверди результат боя");
   stage.killedIndices.push(targetIndex);
   const done=stage.killedIndices.length>=stage.mobs.length,next=stage.mobs.findIndex((_,i)=>!stage.killedIndices.includes(i));
   let xp=0;stage.targetIndex=next;stage.enemyIndex=done?stage.mobs.length:next;stage.potionSlotUsed=!done&&(stage.potionUsedTargets||[]).includes(next);
   // Exactly the previous replay economy: one aggregate award at successful floor completion,
   // not per enemy, and no extra rewards from newly supported summons (original plan only).
   if(done){
    const floor=stage.stage,mult=xpMultiplier(c,floor,{auto:true}),original=stage.autoReplay.originalMobs,clear=balance.xp_curve.stage_clear_xp;
    xp=awardXp(c,(original.reduce((sum,mob)=>sum+enemyXp(mob,floor),0)+clear.base+floor*clear.per_stage)*mult).amount;
    c.stats.kills=(c.stats.kills||0)+original.length;c.progress.currentStage=floor+1;c.run.stage=null;
    for(const pile of ["deck","hand","discard","exhaustPile"])c[pile]=(c[pile]||[]).filter(durableCombatCard);
   }
   return {xp,silver:0,loot:[],autoEquipped:0,autoReplay:true,stageComplete:done,encounterComplete:done,killedIndex:targetIndex,nextTargetIndex:done?null:next,progress:clone(c.progress),playerHp:c.run.playerHp,firstClear:false,relicChoices:[]};
  }
  function secretFloorEligible(stage){return Number.isInteger(stage)&&stage>=17&&stage<=237&&stage%20===17&&stage%Math.max(1,Number(balance.map.boss_every)||10)!==0;}
  function secretFloorReceipts(c){return Array.from(new Set((Array.isArray(c.secretFloorReceipts)?c.secretFloorReceipts:[]).filter(secretFloorEligible))).sort((a,b)=>a-b);}
  function hasSecretFloorReceipt(characterId,stage){return secretFloorReceipts(getChar(characterId)).includes(Number(stage));}
  function canUseSecretFloor(characterId,stage){
   const c=getChar(characterId),run=c.run||{};stage=Number(stage);
   return secretFloorEligible(stage)&&!secretFloorReceipts(c).includes(stage)&&!run.stage?.autoReplay&&!run.stage?.temporaryEncounterType&&run.id!=="training"&&!run.dailyChallengeActive&&!run.pendingTrial&&!run.pendingChampion&&!c.pendingCardReward?.length&&!run.pendingRelicChoices?.length&&!run.bonusReward;
  }
  function currentSecretFloorNode(c){
   const run=c.run||{},map=run.expeditionMap,node=map?.nodes?.find(x=>x.id===map.currentNodeId);
   if(!node||node.secretFloor!==true||node.status!=="current"||Number(map.stage)!==Number(run.stage?.stage))return null;
   const source=map.nodes.find(x=>x.id===node.secretFrom),ordinary=map.nodes.find(x=>x.routeId==="standard"&&x.layer===3),rejoin=map.nodes.find(x=>x.id===node.secretRejoin);
   if(!secretFloorEligible(Number(map.stage))||Number(map.stage)!==Number(run.stage?.stage)||typeof map.seed!=="string"||node.id!=="secret-"+map.stage||node.status!=="current"||node.type!=="elite"||node.routeId!=="secret"||node.layer!==3||!Array.isArray(node.next)||node.next.length!==1||node.next[0]!==node.secretRejoin||source?.routeId!=="standard"||source.layer!==2||source.status!=="cleared"||!ordinary||!source.next?.includes(ordinary.id)||!source.next?.includes(node.id)||rejoin?.routeId!=="standard"||rejoin.layer!==4||!ordinary.next?.includes(rejoin.id))throw new Error("Тайное ответвление больше недоступно");
   return node;
  }
  function setExpeditionEncounter(characterId,kind,finalFloor,actualBoss){
   const character=getChar(characterId),stage=character.run?.stage;
   if(!stage)throw new Error("Сначала начни этаж");
   if(stage.autoReplay)throw new Error("Сначала заверши начатый автобой");
   const secret=currentSecretFloorNode(character);
   if(secret&&(!canUseSecretFloor(characterId,stage.stage)||kind!=="elite"||finalFloor||actualBoss))throw new Error("Тайный зал уже пройден или сейчас недоступен");
   if(!Array.isArray(stage.expeditionMobTemplates)||!stage.expeditionMobTemplates.length)stage.expeditionMobTemplates=clone(stage.mobs||[]);
   const templates=stage.expeditionMobTemplates;
   const map=character.run.expeditionMap,room=map?.nodes?.find(node=>node.id===map.currentNodeId);
   // Reflected fights reuse the existing chapter creatures, but rotate the
   // encounter lineup deterministically. The final gate and secret receipt
   // never change identity; stats and reward formulas stay untouched.
   const reflected=!!(!finalFloor&&!secret&&map?.living?.version===1&&room?.status==="current"&&room.livingWorld==="reflection"&&room.id==="mirror-"+room.livingOrigin&&map.nodes.some(node=>node.id===room.livingOrigin&&!node.livingWorld));
   const encounterIndex=Math.abs(Number(stage.expeditionEncounterIndex)||0);
   const template=templates[(encounterIndex+(reflected?1:0))%templates.length]||templates[0]||{};
   actualBoss=actualBoss===undefined?!!finalFloor:!!actualBoss;const type=actualBoss?"boss":kind==="elite"?"elite":"normal";
   const mob={...clone(template),index:0,type,role:actualBoss?"boss":(template.role==="boss"?"normal":template.role||"normal"),mechanic:type==="elite"?(template.mechanic||balance.map.elite_mechanics[0]):template.mechanic};
   delete stage.secretFloorNodeId;delete stage.secretFloorMapSeed;
   if(secret){stage.secretFloorNodeId=secret.id;stage.secretFloorMapSeed=character.run.expeditionMap.seed;}
   if(!secret&&!actualBoss&&!stage.temporaryEncounterType){
    expeditionFoe(mob,Number(stage.stage),encounterIndex+(reflected?1:0),finalFloor,character.heroic,balance.mobs.roles||{});
    if(gateFor(mob,stage.stage))actualBoss=true;
   }
   stage.expedition=true;stage.expeditionFinal=!!finalFloor;delete stage.arenaObject;delete stage.chapterEnvironment;delete stage.uiBattleSnapshot;delete stage.encounterResolution;delete stage.relicOpeningApplied;delete stage.relicFirstAttackConsumed;
   stage.expeditionEncounterIndex=(Number(stage.expeditionEncounterIndex)||0)+1;
   trailRoom(character,stage,mob,room,kind,finalFloor);
   if(!stage.temporaryEncounterType&&!character.run.dailyChallengeActive)bindCreatureAffinity(mob);
   stage.mobs=[mob];stage.count=1;stage.boss=!!actualBoss;
   stage.killedIndices=[];stage.potionUsedTargets=[];stage.potionSlotUsed=false;stage.enemyIndex=0;stage.targetIndex=0;stage.startedAt=now();
   return clone(stage);
  }
  function grantExpeditionReward(characterId,kind){
   const character=getChar(characterId),stage=Math.max(1,Number(character.run?.stage?.stage)||Number(character.progress.currentStage)||1);
   return grantExpeditionRewardAt(character,kind,stage);
  }
  // A ritual is an alternative floor clear, never an enemy kill or a boss archive receipt.
  function livingRitualOffer(characterId){
   const c=getChar(characterId),run=c.run,map=run?.expeditionMap,data=run?.stage,floor=Number(map?.stage),living=map?.living,evo=living?.evolution,combat=living?.combat;
   if(!run?.active||!data||!Number.isInteger(floor)||floor<20||floor>=balance.map.total_stages||floor%Math.max(1,Number(balance.map.boss_every)||10)===0||gateAt(floor)||balance.map.checkpoints.includes(floor)||Number(c.progress.currentStage)!==floor||Number(c.progress.highestEver)>=floor)return null;
   if(Number(data.stage)!==floor||data.autoReplay||data.temporaryEncounterType||data.expeditionFinal||data.uiBattleSnapshot||run.autoReplayDeathPending||run.pendingChampion||run.pendingTrial||run.dailyChallengeActive||run.bonusReward||living?.version!==1||living.ritual||map.completed||map.boss?.status!=="locked"||combat?.flight||combat?.oath&&!combat.oath.failed||living.adventures?.quest?.phase==="active")return null;
   const current=map.nodes?.find(n=>n.id===map.currentNodeId);if(!current||current.status!=="cleared"||!current.next?.includes("boss")||living.path?.at(-1)!==current.id)return null;
   const ids=["real","reflection"].map(world=>{
    const id=evo?.runes?.[world],node=map.nodes?.find(n=>n.id===id);
    const key=JSON.stringify([String(map.seed),String(id)]);
    if(!id||node?.status!=="cleared"||!living.path.includes(id)||!evo.receipts?.includes(key)||!evo.history?.some(h=>h.id===id&&h.key===key&&h.world===world&&h.route!=="swift"&&["battle_won","blockade_survived","blockade_completed","portal_sealed","portal_destroyed","event_investigated"].includes(h.outcome)))return null;
    return id;
   });
   if(ids.some(x=>!x)||ids[0]===ids[1])return null;
   const healthCost=Math.max(1,Math.ceil(maxHp(c)*.15));if(Number(run.playerHp)<=healthCost)return null;
   return {floor,healthCost,sourceNodeId:current.id,runeIds:ids};
  }
  function completeLivingRitual(characterId){
   const offer=livingRitualOffer(characterId);if(!offer)return null;
   const c=getChar(characterId),run=c.run,map=run.expeditionMap,living=map.living,stage=offer.floor;
   // Commit the exact map frontier before any reward or progression; a replay cannot re-enter.
   living.ritual={kind:"twin-runes",floor:stage,seed:map.seed,sourceNodeId:offer.sourceNodeId,runeIds:offer.runeIds.slice(),healthCost:offer.healthCost};
   map.currentNodeId="boss";map.boss.status="cleared";map.completed=true;living.path.push("boss");map.discovered=Array.from(new Set([...(map.discovered||[]),"boss"]));
   run.playerHp-=offer.healthCost;
   const reward=grantExpeditionRewardAt(c,"cache",stage);
   c.progress.highestEver=stage;c.progress.currentStage=stage+1;c.stats.highest_stage=Math.max(c.stats.highest_stage||0,stage);
   if(c.difficulty==="hardcore")c.stats.hardcore_clears=(c.stats.hardcore_clears||0)+1;
   if(c.heroic)c.stats.heroic_clears=(c.stats.heroic_clears||0)+1;
   recordDailyProgress(c.id,"stages_cleared",1);recordWeeklyProgress(c,"stages_cleared",1);if(c.heroic)recordWeeklyProgress(c,"heroic_stages",1);submitWeeklyRating(c.id);
   run.stage=null;syncCheckpointSnapshot(c);
   living.ritual.reward={xp:reward.xp,silver:reward.silver,lootCount:reward.loot.length};
   return {...reward,stageComplete:true,ritual:true,healthCost:offer.healthCost};
  }
  function grantLivingOathReward(characterId,receipt){
   const character=getChar(characterId),map=character.run?.expeditionMap,combat=map?.living?.combat,oath=combat?.oath;
   if(!receipt||!map?.completed||map.boss?.status!=="cleared"||!combat?.final?.firstClear||!oath?.claimed||oath.failed||oath.rewardGranted||receipt.floor!==map.stage||receipt.id!==oath.id||receipt.receiptKey!==["living-oath",map.seed,map.stage,oath.id].join("|")||Number(character.progress.highestEver)<Number(map.stage)||character.run.stage)return null;
   oath.rewardGranted=true;
   const reward=grantExpeditionRewardAt(character,"oath-cache",Math.max(1,Number(map.stage)||1));
   oath.reward={xp:reward.xp,silver:reward.silver,lootCount:reward.loot.length};
   return reward;
  }
  function grantExpeditionRewardAt(character,kind,stage){
   const special=kind==="hidden-cache"||kind==="oath-cache",elite=special||kind==="cache"||kind==="elite",enemy={type:elite?"elite":"normal",role:"normal"};
   const multiplier=xpMultiplier(character,stage,{speed2:false});
   const baseXp=special?Math.round(30+stage*3):kind==="treasure"?Math.round(8+stage*1.2):kind==="cache"?Math.round(12+stage*1.8):Math.round(5+stage*.7);
   const gained=awardXp(character,Math.round(baseXp*multiplier));
   const silver=Math.max(1,Math.round(stageSilver(stage,elite?"elite":"normal")*(special?3.5:kind==="treasure"?1.5:kind==="cache"?1.2:.5)));
   character.silver+=silver;
   let loot=[];
   if(kind==="treasure"||kind==="cache"||special){
    loot=rollLoot(character,enemy,stage,false,false,kind==="treasure"?"expedition_treasure":"expedition_cache")||[];
    // rollLoot/createDrop already insert the obtained item, found ID and discovery statistics.
   }
   if(special){
    const quantity=kind==="oath-cache"?8:6;
    const chunks=addCraftMaterialStack(character,quantity,{foundRunId:character.run.id});
    character.run.foundItemIds=Array.isArray(character.run.foundItemIds)?character.run.foundItemIds:[];
    for(const chunk of chunks){
     if(!character.run.foundItemIds.includes(chunk.item.id))character.run.foundItemIds.push(chunk.item.id);
     loot.push({...clone(chunk.item),name:"Ядро монстра",quantity:chunk.added});
    }
    character.stats.items_found=(character.stats.items_found||0)+1;
   }
   return{xp:gained.amount,silver,loot:clone(loot)};
  }
  // Fused participants remain canonical reward slots, but only their leader is targetable.
  // The absorbed slot is payable only after its original partner is defeated.
  function fusionLeaderFor(stage,index){
   const mobs=stage?.mobs||[],leader=mobs[index]?.fusionLeaderIndex;
   return Number.isInteger(leader)&&leader>=0&&leader<index&&mobs[leader]?.fusionPartnerIndex===index?leader:null;
  }
  function stageTargetable(stage,index){
   return !!stage?.mobs?.[index]&&!(stage.killedIndices||[]).includes(index)&&fusionLeaderFor(stage,index)===null;
  }
  function currentEnemy(character){
   if(!character.run.stage)throw new Error("Сейчас нет активного боя");
   const stage=character.run.stage,killed=new Set(stage.killedIndices||[]);
   const requested=stage.targetIndex??stage.enemyIndex;
   const index=stageTargetable(stage,requested)?requested:stage.mobs.findIndex((_,i)=>stageTargetable(stage,i));
   return index<0?null:stage.mobs[index];
  }
  function selectTarget(characterId,index){
   const character=getChar(characterId),stage=character.run.stage;
   if(!stage)throw new Error("Сейчас нет активного боя");
   if(!Number.isInteger(index)||index<0||index>=stage.mobs.length)throw new Error("Неверная цель");
   const killed=new Set(stage.killedIndices||[]);
   if(!stageTargetable(stage,index))index=stage.mobs.findIndex((_,i)=>stageTargetable(stage,i));
   if(index<0)return null;
   stage.targetIndex=index;stage.enemyIndex=index;
   stage.potionSlotUsed=(stage.potionUsedTargets||[]).includes(index);
   return clone(stage.mobs[index]);
  }
  function resolvedExpeditionEncounter(character){
   const stage=character.run?.stage,map=character.run?.expeditionMap,resolution=stage?.encounterResolution;
   if(!stage?.expedition||stage.expeditionFinal||resolution?.kind!=="blockade"||resolution.rounds!==3||!map||Number(map.stage)!==Number(stage.stage)||String(resolution.mapSeed)!==String(map.seed)||!resolution.nodeId)return false;
   const node=(map.nodes||[]).find(item=>item.id===resolution.nodeId);
   return node?.type==="battle"&&node.status==="cleared";
  }
  function sanitizeActiveStage(characterId){
   const character=getChar(characterId),stage=character.run.stage;
   if(!stage)return{active:false,completed:false,targetIndex:null};
   const savedCombat=stage.uiBattleSnapshot?.combatState;
   if(["guildRaid","dailyBoss","tower"].includes(stage.temporaryEncounterType)||savedCombat?.guildRaid||savedCombat?.dailyBoss)return{active:false,completed:false,temporary:true,targetIndex:null,processed:[]};
   if(stage.autoReplay&&(character.run.autoReplayDeathPending||!(Number(character.run.playerHp)>0))){character.run.autoReplayDeathPending=true;delete stage.uiBattleSnapshot;return{active:false,completed:false,dead:true,targetIndex:null,processed:[]};}
   // A saved defeat is authoritative before reconciling visual zero-HP enemies.
   // Native card play checks fatal reflected/self damage before paying victories.
   if(typeof character.run.rebirthOffer==="boolean"||character.run.autoReplayDeathPending||character.run.active&&!(Number(character.run.playerHp)>0))return{active:false,completed:false,dead:true,targetIndex:null,processed:[]};
   if(resolvedExpeditionEncounter(character)){delete stage.uiBattleSnapshot;return{active:false,completed:false,escaped:true,targetIndex:null,processed:[]};}
   stage.killedIndices=Array.isArray(stage.killedIndices)?stage.killedIndices:[];
   stage.potionUsedTargets=Array.isArray(stage.potionUsedTargets)?stage.potionUsedTargets:[];
   const snapshot=stage.uiBattleSnapshot&&Array.isArray(stage.uiBattleSnapshot.enemies)?stage.uiBattleSnapshot:null;
   const snapshotDead=(enemy)=>!!enemy&&typeof enemy.hp==="number"&&Number.isFinite(enemy.hp)&&enemy.hp<=0;
   const deadIndexes=stage.mobs.map((_,index)=>index).filter(index=>{
    const leader=fusionLeaderFor(stage,index),source=leader===null?index:leader;
    // A leader's defeat authorizes exactly both original rewards, even after an
    // interrupted write between paying the leader and paying its absorbed ally.
    return (leader!==null&&stage.killedIndices.includes(leader))||!!snapshot&&snapshotDead(snapshot.enemies.find(enemy=>enemy?.index===source)||(snapshot.enemies[source]?.index==null?snapshot.enemies[source]:null));
   });
   const processed=[];
   for(const index of deadIndexes){
    if(index<0||index>=stage.mobs.length||stage.killedIndices.includes(index))continue;
    const result=finishEnemy(characterId,{targetIndex:index,speed2:!!character.run.speed2});
    processed.push(index);
    if(result.stageComplete)return{active:false,completed:true,targetIndex:null,processed};
    // Expedition encounters complete independently of the floor. Do not restore
    // an arena whose final enemy was already rewarded during save recovery.
    if(result.encounterComplete)return{active:false,completed:false,encounterComplete:true,targetIndex:null,processed};
   }
   const current=character.run.stage;
   if(!current)return{active:false,completed:true,targetIndex:null,processed};
   const aliveIndexes=current.mobs.map((_,i)=>i).filter(i=>stageTargetable(current,i));
   if(!aliveIndexes.length)return{active:false,completed:!current.expedition,encounterComplete:!!current.expedition,targetIndex:null,processed};
   const preferred=snapshot?.targetIndex??current.targetIndex??current.enemyIndex;
   const targetIndex=aliveIndexes.includes(preferred)?preferred:aliveIndexes[0];
   current.targetIndex=targetIndex;current.enemyIndex=targetIndex;
   current.potionSlotUsed=current.potionUsedTargets.includes(targetIndex);
   if(snapshot){
    snapshot.targetIndex=targetIndex;
    snapshot.enemies=snapshot.enemies.map(enemy=>enemy&&current.killedIndices.includes(enemy.index)?{...enemy,hp:0,alive:false,dead:true}:enemy);
   }
   return{active:true,completed:false,targetIndex,processed};
  }
  function getEnemyStats(characterId,stage,enemy,options={}){
   const character=getChar(characterId),floor=Math.max(1,Number(stage)||1);
   let hp=15+(floor*2),damage=4+(floor*.5);
   if(enemy?.type==="elite"){
    hp*=balance.mobs.elite.hp_multiplier;
    const role=String(enemy.role||"normal");
    const roleMultiplier=balance.mobs.elite.role_damage_multipliers?.[role];
    damage*=Number.isFinite(Number(roleMultiplier))?Number(roleMultiplier):balance.mobs.elite.damage_multiplier;
   }
   if(enemy?.type==="boss"){
    if(gateFor(enemy,floor)){
     hp*=floor===5?3:4;damage*=floor===5?1.25:1.55;
    }else{hp*=balance.bosses.hp_multiplier;damage*=balance.bosses.damage_multiplier;}
    if(stage<=balance.bosses.newbie_exception.max_stage)damage*=Math.max(1,Number(balance.bosses.newbie_exception.damage_multiplier)||1);
   }
   const heroic=character.heroic?balance.heroic.mob_stat_multiplier:1;
   const modifiers=options.ignoreRunModifiers||temporaryModifierScopes.has(enemy?.modifierScope)?[]:runModifiers(character);
   // Campaign difficulty: +2% enemy HP per stage above 1 (about x4.6 at stage 185, x5.9 at 250). Damage is unchanged. Raw lookups (enemy.raw) skip it.
   const difficulty=enemy?.raw?1:1+0.02*(floor-1);
   hp=Math.max(1,Math.round(hp*heroic*difficulty*(balance.combat.turn_based?.enemy_hp_multiplier??1)));
   const rampConfig=balance.combat.turn_based?.enemy_damage_ramp;const rampTop=Math.max(1,Number(rampConfig?.max_stage)||1),rampPeak=Math.max(1,Number(rampConfig?.multiplier_at_max_stage)||1);const rampFactor=1+(Math.min(floor,rampTop)/rampTop)*(rampPeak-1);
   damage=Math.max(1,Math.round(damage*heroic*(enemy?.raw?1:1+0.005*(floor-1))*(balance.combat.turn_based?.enemy_damage_multiplier??1)*rampFactor));
   for(const modifier of modifiers){
    if(modifier.enemy_damage_multiplier)damage=Math.round(damage*modifier.enemy_damage_multiplier);
    if(modifier.id==="cursed_levels"&&stage%10===5){hp=Math.round(hp*modifier.cursed_stage_multiplier);damage=Math.round(damage*modifier.cursed_stage_multiplier);}
   }
   // Early campaign pressure had a steep 10-floor cliff just as equipment opened.
   // Preserve almost the same first-floor durability, then taper through the
   // first 40 floors. Standard enemy attacks become a meaningful reason to
   // defend, without touching boss/elite cards, final builds or side modes.
   const oldEarlyPressure=floor<=10&&enemy?.type==="normal"&&!enemy.raw&&!enemy.modifierScope;
   const ordinaryCampaign=enemy?.type==="normal"&&!enemy.raw&&!enemy.modifierScope&&!options.ignoreRunModifiers&&!character.run?.stage?.temporaryEncounterType&&!character.run?.dailyChallengeActive&&!enemy.trailNemesisId&&!enemy.trailHuntId&&!enemy.champion&&!character.run?.pendingTrial&&!character.run?.pendingChampion;
   if(ordinaryCampaign&&floor<41){
    const taper=(41-floor)/40;
    const starterTaper=Math.max(0,(11-floor)/10);
    hp=Math.round(hp*(1+Math.max(.45*starterTaper,.40*taper)));
    damage=Math.round(damage+Math.max(12*starterTaper,13.5*taper));
    // Living Tower rooms usually contain one foe instead of the traditional
    // floor's group of three. Ramp only nonfinal ordinary solo encounters
    // after floor 3, at a fixed floor-based rate (never scale to player gear).
    const encounter=character.run?.stage;
    if(encounter?.expedition===true&&!encounter.expeditionFinal&&encounter.mobs?.length===1){
     const soloRamp=Math.max(0,Math.min(1,(floor-3)/6));
     damage+=Math.round(36*soloRamp*taper);
    }
   }else if(oldEarlyPressure&&!ordinaryCampaign){
    // Leave pre-existing variant/side-mode stats unchanged.
    const taper=(11-floor)/10;
    hp=Math.round(hp*(1+.45*taper));
    damage=Math.round(damage+12*taper);
   }
   const speedMultiplier=modifiers.reduce((multiplier,modifier)=>{
    const configured=Number(modifier.enemy_attack_speed_multiplier);
    return multiplier*(Number.isFinite(configured)&&configured>0?configured:1);
   },1);
   const configuredInterval=Number(balance.combat.attack_interval);
   const baseInterval=Number.isFinite(configuredInterval)&&configuredInterval>0?configuredInterval:1;
   hp=Math.max(1,Math.round(hp*Math.max(.1,Number(enemy?.trialHpMultiplier)||1)));
   damage=Math.max(1,Math.round(damage*Math.max(.1,Number(enemy?.trialDamageMultiplier)||1)));
   if(enemy?.fusedEnemy===true)damage=Math.max(1,Math.round(damage*1.5));
   else if(Number.isInteger(enemy?.revivedFromIndex))damage=Math.max(1,Math.round(damage*.75));
   if(enemy?.trailNemesisId||enemy?.trailHuntId){const wrath=clamp((Number(enemy.grudge)||1)-1,0,2);
    hp=Math.max(1,Math.round(hp*(1.15+.04*wrath)));damage=Math.max(1,Math.round(damage*(1.08+.02*wrath)));}
   const ngStage=character.run?.stage;
   if(refugeNG?.isActive(character)&&ngStage?.ngPlusAttempt===character.newGamePlusV1.attempt&&Number(ngStage.stage)===floor&&!ngStage.temporaryEncounterType&&!ngStage.autoReplay&&!character.run.dailyChallengeActive&&!enemy?.raw&&!enemy?.modifierScope&&!options.ignoreRunModifiers){
    hp=Math.max(1,Math.round(hp*refugeNG.HP_FACTOR));damage=Math.max(1,Math.round(damage*refugeNG.DAMAGE_FACTOR));
   }
   const safeSpeedMultiplier=Number.isFinite(speedMultiplier)&&speedMultiplier>0?speedMultiplier:1;
   const attackInterval=baseInterval/safeSpeedMultiplier;
   const attackIntervalMs=Math.round(attackInterval*1000);
   return{hp,damage,attackInterval,attackIntervalMs:Number.isFinite(attackIntervalMs)&&attackIntervalMs>0?attackIntervalMs:1000,weakness:enemy?.weakness||null,resistance:enemy?.resistance||null,role:enemy?.role||"normal"};
  }
  // Card combat has a different pace than the older skill simulator. Fixed
  // floor anchors (never the player's gear) keep leveling and equipment meaningful.
  const campaignPacingAnchors=[
   {stage:1,normalHp:1,eliteHp:1,bossHp:1,normalDamage:1,eliteDamage:1,bossDamage:1},
   {stage:10,normalHp:1.04,eliteHp:1,bossHp:1,normalDamage:1.10,eliteDamage:1.05,bossDamage:1},
   {stage:30,normalHp:1.15,eliteHp:1.15,bossHp:.48,normalDamage:1.30,eliteDamage:1.25,bossDamage:1.05},
   {stage:80,normalHp:1.25,eliteHp:1.30,bossHp:.62,normalDamage:1.55,eliteDamage:1.50,bossDamage:1.10},
   {stage:130,normalHp:1.40,eliteHp:1.45,bossHp:.68,normalDamage:1.80,eliteDamage:1.75,bossDamage:1.15},
   {stage:180,normalHp:1.55,eliteHp:1.90,bossHp:.78,normalDamage:2.6,eliteDamage:2.4,bossDamage:1.35},
   {stage:210,normalHp:1.75,eliteHp:2.05,bossHp:.95,normalDamage:2.8,eliteDamage:2.55,bossDamage:1.40},
   {stage:250,normalHp:2.20,eliteHp:2.40,bossHp:1.30,normalDamage:3.0,eliteDamage:2.70,bossDamage:1.45}
  ];
  function cardEnemyStats(characterId,stage,enemy,options={}){
   const base=getEnemyStats(characterId,stage,enemy,options);const character=getChar(characterId);
   if(options.legacy||options.ignoreRunModifiers||enemy?.raw||enemy?.modifierScope||character.run?.dailyChallengeActive||/^(boss|elite|tactic)-add-/.test(String(enemy?.id||"")))return base;
   const type=enemy?.type==="boss"?"boss":enemy?.type==="elite"?"elite":"normal",floor=clamp(Math.floor(Number(stage)||1),1,250);
   const hpFactor=interpolation(campaignPacingAnchors,floor,"stage",type+"Hp"),damageFactor=interpolation(campaignPacingAnchors,floor,"stage",type+"Damage");
   return {...base,hp:Math.max(1,Math.round(base.hp*hpFactor)),damage:Math.max(1,Math.round(base.damage*damageFactor))};
  }
  function playerStatusRules(stage){
   const rules=balance.combat.turn_based?.status_damage||{};
   const early=Math.max(0,Math.min(1,(11-Math.max(1,Number(stage)||11))/10));
   return {...rules,poison_per_stack_max_hp_fraction:Math.max(0,Number(rules.poison_per_stack_max_hp_fraction??.02))*(1-.5*early)};
  }
  function playerStatusDamage(character,stage,poisonStacks,bleedStacks){
   const rules=playerStatusRules(stage),maximum=maxHp(character),poisonTick=Math.round(maximum*rules.poison_per_stack_max_hp_fraction*Math.max(0,Number(poisonStacks)||0)),bleedTick=Math.round(maximum*Math.max(0,Number(rules.bleed_per_stack_max_hp_fraction??.0125))*Math.max(0,Number(bleedStacks)||0));
   return {poisonTick,bleedTick,tick:Math.min(poisonTick+bleedTick,Math.round(maximum*Math.max(0,Math.min(.25,Number(rules.combined_max_hp_fraction??.1)))))};
  }
  function bishopFaithDamagePerPoint(character,stage=character?.progress?.currentStage,options={}){
   if(options.legacy||character?.classId!=="bishop"||!["healing","buffs"].includes(character.branch))return 3;
   return 3+Math.round((character.branch==="buffs"?5:2)*clamp((70-Math.max(1,Number(stage)||1))/40,0,1));
  }
  function cardHealAmount(character,base,options={}){
   const heal=Math.max(0,Number(base)||0);if(!heal||!character)return 0;
   const maximum=maxHp(character),bishop=character.classId==="bishop";
   const branch=balance.classes.branch_stat_bonuses?.[character.classId+"."+(character.branch||"")];
   const branchScale=branchMultiplier(character,"healing_multiplier");
   if(options.legacy)return bishop?heal*Math.min(9,Math.max(1.6,maximum/220))*branchScale:heal;
   // Flat printed card points must remain useful throughout the 250 floors.
   // Bishop keeps its stronger scaling; every other healing class now scales too.
   const scale=bishop?Math.max(1.6,maximum/105):Math.max(1,maximum/150);
   return Math.min(maximum*(bishop?.22:.16),heal*scale*branchScale);
  }
  function cardBlockAmount(character,base,stats=getCombatStats(character),options={}){
   const points=Math.max(0,Number(base)||0);if(!points||!character)return 0;
   const defense=Math.max(0,Number(stats.defense)||0),legacy=1+defense/100;
   if(options.legacy)return points*legacy;
   const maximum=maxHp(character),defenseBonus=.35*defense/(defense+500);
   // Higher-level health pools and defense both contribute, without scaling
   // directly to the enemy or destroying the advantage of earned equipment.
   const scale=Math.max(legacy,maximum/360*(1+defenseBonus));
   return Math.min(maximum*.22,points*scale);
  }
  function capBossDamage(target,rawDamage,alreadyDealt,kind){
   const raw=Math.max(0,Number(rawDamage)||0);if(target?.type!=="boss")return raw;
   const perHitLimit=kind==="ultimate"?.8:.6;
   const cap=Math.max(1,Number(target.maxHp)||0)*perHitLimit;
   return Math.min(raw,cap);
  }
  function basicAttackStats(characterId){
   const character=getChar(characterId),stats=getCombatStats(character);let multiplier=.75;
   if(["assassin","duelist","destroyer"].includes(character.classId))multiplier=1;
   else if(["bishop","elemental"].includes(character.classId))multiplier=.5;
   else if(character.classId==="dragonkin")multiplier=character.branch==="fire_dragon"?1:character.branch==="black_dragon"?.5:.75;
   else if(character.classId==="shaman")multiplier=character.branch==="nature"?1:character.branch==="dark_gods"?.5:.75;
   return{multiplier,damage:Math.max(1,Math.round(stats.attack*multiplier*(stats.basicAttackDamageMultiplier||1))),resourceGain:15};
  }
  function restoreResource(characterId,amount){const character=getChar(characterId),before=character.resource;character.resource=Math.min(character.resourceMax,character.resource+Math.max(0,Number(amount)||0));return{before,resource:character.resource,gained:character.resource-before};}
  function mitigationMultiplier(defense,attackerLevel){
   const armor=Math.max(0,Number(defense)||0),level=Math.max(1,Number(attackerLevel)||1);
   return 1-Math.min(0.75,armor/(armor+100+10*level));
  }
  function resistanceMultiplier(resistance,attackerLevel){
   return mitigationMultiplier(resistance,attackerLevel);
  }
  function applyVampirism(characterId,damage){
   const character=getChar(characterId),classId=character.classId;
   let fraction=balance.combat.vampirism?.default_fraction??0.01;
   if(classId==="bishop")fraction=0;
   else if(["destroyer","assassin","duelist"].includes(classId))fraction=balance.combat.vampirism?.damage_dealer_fraction??0.0175;
   else if(classId==="dragonkin"&&character.branch==="ice_dragon")fraction=balance.combat.vampirism?.ice_tank_fraction??0.01;
   const branchFraction=balance.combat.vampirism?.by_branch?.[classId]?.[character.branch];if(Number.isFinite(Number(branchFraction)))fraction=Number(branchFraction);
   const healed=Math.max(0,Math.floor(Math.max(0,damage)*fraction));
   const before=character.run.playerHp;character.run.playerHp=Math.min(maxHp(character),before+healed);
   return{healed:character.run.playerHp-before,hp:character.run.playerHp,fraction};
  }
  function xpMultiplier(character,stage,flags){
   flags=flags||{};
   const firstClear=stage>character.progress.highestEver;
   let multiplier=flags.auto?balance.auto_battle.experience_multiplier:(firstClear?balance.xp_curve.first_clear_multiplier:balance.xp_curve.replay_multiplier);
   if(flags.speed2){if(firstClear)throw new Error("Ускорение ×2 недоступно при первом прохождении этажа");multiplier*=balance.combat.speed_2x_experience_multiplier;}
   const penaltyFrom=character.run.healingPenaltyFrom||0;
   if(penaltyFrom>0&&stage>=penaltyFrom&&stage<=character.run.healingPenaltyUntil)multiplier*=balance.xp_curve.healing_penalty_multiplier;
   const buff=activeBuff(character,"xp");if(buff)multiplier*=buff.multiplier;
   multiplier*=1+Math.max(0,Number(character.guildDailyBonus?.exp_bonus_percent)||0)/100;
   multiplier*=1+Math.max(0,Number(character.guildBuffs?.experience)||0)*.02;
   multiplier*=1+Math.max(0,accountLevel()-1)*balance.account.xp_silver_bonus_per_level;
   multiplier*=1+(globalThis.TBHearth?.bonus(state)[0]||0)/100;
   multiplier*=1+(character.progression?.permanentXpBonus||0);
   for(const modifier of runModifiers(character))if(modifier.reward_xp_multiplier)multiplier*=modifier.reward_xp_multiplier;
   if(character.run?.dailyChallengeActive)multiplier*=2;
   return multiplier;
  }
  function awardXp(character,amount){
   const legacyCap=character.legacyBonusUntil?Array.from({length:Math.max(0,character.legacyBonusUntil-1)},(_,i)=>requiredXp(i+1)).reduce((sum,x)=>sum+x,0):0;
   const legacyRemaining=Math.max(0,legacyCap-character.xp),legacyAmount=Math.min(Math.max(0,amount),legacyRemaining),value=Math.max(0,Math.round(legacyAmount*(1+(character.legacyBonus||0))+Math.max(0,amount-legacyRemaining))),before=character.level,beforeTalentPoints=Number(character.talentPoints)||0;
   const hpBefore=maxHp(character);
   character.xp+=value;character.run.experience+=value;
   state.account.xp=Math.max(0,(state.account.xp||0)+value);
   recalcLevel(character);
   const paragon=character.paragon||(character.paragon={level:0,xp:0,stats:{}});
   character.stats.account_level=accountLevel();
   if(character.level>before&&character.run?.playerHp>0)character.run.playerHp=Math.min(maxHp(character),character.run.playerHp+Math.max(0,maxHp(character)-hpBefore));
   const levelUp=character.level>before,gainedTalentPoints=Math.max(0,(Number(character.talentPoints)||0)-beforeTalentPoints);
   if(levelUp&&typeof window!=="undefined"&&typeof window.TowerboundLevelUpModal==="function")window.TowerboundLevelUpModal(character.level,gainedTalentPoints,character,before);
   return{amount:value,total:character.xp,level:character.level,levelUp,accountLevel:accountLevel(),accountXp:state.account.xp,paragonLevel:paragon.level};
  }
  function enemyXp(enemy,stage){
   const table=balance.xp_curve.mob_xp;
   let amount;
   if(enemy.type==="boss")amount=table.boss_base+stage*table.boss_per_stage;
   else if(enemy.type==="elite")amount=table.elite_base+stage*table.elite_per_stage;
   else amount=table.normal_base+stage*table.normal_per_stage;
   return amount*(stage<=15?(balance.xp_curve.early_mob_xp_multiplier||1):1);
  }
  function equipmentCardId(item){
   const slot=Number.isInteger(item?.slot)?(["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"][item.slot]||""):String(item?.slot||"");
   const label=[item?.name,item?.weaponType,item?.armorType,item?.typeName].filter(Boolean).join(" ").toLowerCase();
   if(slot==="weapon")return item?.weaponType==="staff"||/посох|жезл|staff|wand/.test(label)||Number(item?.stats?.spellPower)>0?"gear_staff_bolt":"gear_sword_cleave";
   if(["chest","head","legs","boots","hands"].includes(slot))return item?.armorType==="mantle"||/мантия|robe|mantle|одеяни/.test(label)?"gear_evasion":"gear_iron_wall";
   if(["amulet","accessory","ring","belt"].includes(slot))return "gear_power_surge";
   if(slot==="offhand")return item?.offhandType==="weapon"?"gear_sword_cleave":"gear_iron_wall";
   return null;
  }
  function pickDropTarget(character){return{classId:character.classId,branch:typeof character.branch==="object"?(character.branch?.id||character.branch?.branchId):character.branch||null};}
   function equipmentOwnedItems(character){return[...(character.bag||[]),...(character.gear||[]).filter(Boolean)].filter(item=>item&&item.type==="equipment"&&!item.legacyEquipment&&(item.classId||item.class_id)===character.classId);}
   function missingEquipmentSlots(character,rarity){const owned=new Set(equipmentOwnedItems(character).filter(item=>item.rarity===rarity).map(item=>equipmentSlotKey(item.slot)).filter(Boolean));return equipmentSlotNames.filter(slot=>!owned.has(slot));}

    // Account discovery history stores only a catalog identity and first proof.
    // Inventory, deck, unlocks, relic powers and cloud serialization stay authoritative.
    const DISCOVERY_RARITIES=["Обычная","Редкая","Эпическая","Легендарная","Богоподобная"];
    const DISCOVERY_EQUIPMENT_SOURCES=new Set(["loot","expedition_treasure","expedition_cache","endless","pvp_shop","craft","mythic","restored_owned"]);
    const DISCOVERY_CARD_SOURCES=new Set(["reward","risk_reward","altar","trial","elite_trophy","specialization_starter","starter_deck","merchant_access","boss_access","event_shop_access","altar_access","restored_owned"]);
    const DISCOVERY_RELIC_SOURCES=new Set(["boss_reward","merchant","trial","event","tower","pvp_shop","restored_owned"]);
    let discoveryCatalog=null,generatedDiscoveryCards=new Set();
    function discoveryMetadata(source,floor,storedTime){
     const legacy=source==="restored_owned",at=storedTime===undefined?now():storedTime,n=Number(floor);
     return{source,firstAt:legacy||!Number.isFinite(at)||at<0||at>8640000000000000?null:Math.floor(at),floor:legacy||!Number.isSafeInteger(n)||n<1||n>1000000?null:n};
    }
    function cleanDiscoveryMetadata(record,sources){
     if(!record||!sources.has(record.source))return null;
     return discoveryMetadata(record.source,record.floor,Number.isFinite(record.firstAt)?record.firstAt:null);
    }
    function cleanCardDiscovery(record,kind){
     const result=cleanDiscoveryMetadata(record,DISCOVERY_CARD_SOURCES);if(!result)return null;
     const access=["merchant_access","boss_access","event_shop_access","altar_access"].includes(result.source);return (kind==="accessed")===access?result:null;
    }
    function discoveryBookState(){
     const old=state.account.discoveryBook;
     if(!old||old.version!==1||typeof old!=="object"||Array.isArray(old))state.account.discoveryBook={version:1,cards:{},relics:{},items:{}};
     const b=state.account.discoveryBook;for(const key of ["cards","relics","items"])if(!b[key]||typeof b[key]!=="object"||Array.isArray(b[key]))b[key]={};
     return b;
    }
    function knownDiscoveryCard(id){
     const definition=typeof id==="string"&&discoveryCatalog&&Object.prototype.hasOwnProperty.call(discoveryCatalog,id)?discoveryCatalog[id]:null;
     return definition&&!["curse","status"].includes(definition.type)&&!definition.effects?.unplayable&&!id.startsWith("gear_")?definition:null;
    }
    function durableDiscoveryCard(card,legacy=false){
     return !!(card&&typeof card==="object"&&knownDiscoveryCard(card.id)&&!card.autoTemporary&&!card.battleGenerated&&!card.sabotageSource&&card.sourceType!=="equipment"&&(!legacy||!generatedDiscoveryCards.has(card.id)));
    }
    function discoveryPiles(c){return ["deck","hand","discard","exhaustPile","cardArchive"].flatMap(key=>Array.isArray(c?.[key])?c[key]:[]);}
    function recordCardDiscovery(characterId,id,options={}){
     const c=getChar(characterId),kind=options.kind,source=options.source;
     if(!knownDiscoveryCard(id)||!["obtained","accessed"].includes(kind)||!DISCOVERY_CARD_SOURCES.has(source))return false;
     const accesses=["merchant_access","boss_access","event_shop_access","altar_access"].includes(source);
     if((kind==="accessed")!==accesses)return false;
     if(kind==="obtained"&&!discoveryPiles(c).some(card=>durableDiscoveryCard(card,source==="restored_owned")&&card.id===id&&(!options.instanceId||card.instanceId===options.instanceId)))return false;
     if(kind==="accessed"&&!(Array.isArray(state.account.unlockedCards)&&state.account.unlockedCards.includes(id))&&!(Array.isArray(c.unlockedCards)&&c.unlockedCards.includes(id)))return false;
     const book=discoveryBookState(),entry=Object.prototype.hasOwnProperty.call(book.cards,id)?book.cards[id]:null;
     if(kind==="obtained")countCardFind(state.account,id,source,options.instanceId);
     if(cleanCardDiscovery(entry?.[kind],kind))return false;
     book.cards[id]={...(entry?.obtained?{obtained:cleanCardDiscovery(entry.obtained,"obtained")}:{}),...(entry?.accessed?{accessed:cleanCardDiscovery(entry.accessed,"accessed")}:{}),[kind]:discoveryMetadata(source,options.floor,source==="restored_owned"?null:undefined)};
     return true;
    }
    function knownDiscoveryRelic(id){return typeof id==="string"&&Object.prototype.hasOwnProperty.call(RELICS_DATABASE,id);}
    function recordRelicDiscovery(characterId,id,options={}){
     const c=getChar(characterId),source=options.source;
     if(!knownDiscoveryRelic(id)||!DISCOVERY_RELIC_SOURCES.has(source)||!(Array.isArray(c.relics)&&c.relics.includes(id))&&!(Array.isArray(state.account.relics)&&state.account.relics.includes(id)))return false;
     const book=discoveryBookState();if(cleanDiscoveryMetadata(book.relics[id],DISCOVERY_RELIC_SOURCES))return false;
     book.relics[id]=discoveryMetadata(source,options.floor,source==="restored_owned"?null:undefined);return true;
    }
    function recordEquipmentDiscovery(characterId,itemId,options={}){
     const c=getChar(characterId),item=[...(c.bag||[]),...(c.gear||[]).filter(Boolean)].find(x=>x?.id===itemId);
     if(!item||!DISCOVERY_EQUIPMENT_SOURCES.has(options.source))return false;
     return recordEquipmentCollection(c,item,options);
    }
    function recordGenericChestDiscovery(characterId,itemId,legacy=false){
     const c=getChar(characterId),item=[...(c.bag||[]),...(c.gear||[]).filter(Boolean)].find(x=>x?.id===itemId);
     // Explicit existing legacy chest archetype only, not unbounded item names/IDs.
     const slot=equipmentSlotKey(item?.slot);
     if(!slot||!item?.unique||item.rarity!=="Эпическая"||item.name!=="Реликвия Бездонной короны"||!item.stats)return false;
     const book=discoveryBookState(),key="epic_chest:"+slot;if(cleanDiscoveryMetadata(book.items[key],new Set(["epic_chest","restored_owned"])))return false;
     book.items[key]=discoveryMetadata(legacy?"restored_owned":"epic_chest",null,legacy?null:undefined);return true;
    }
    function reconcileDiscoveryBook(){
     if(!state.account)return false;
     const before=JSON.stringify([state.account.discoveryBook||null,state.account.equipmentCollection||{}]),book=discoveryBookState(),gear=state.account.equipmentCollection||(state.account.equipmentCollection={});
     // Existing collection keys are authoritative, even after the gear was sold.
     for(const classId of Object.keys(classTable))for(const rarity of DISCOVERY_RARITIES)for(const slot of equipmentSlotNames){
      const key=[classId,rarity,slot].join("|"),entry=gear[key];if(entry&&typeof entry==="object"&&!Array.isArray(entry))entry.discovery=cleanDiscoveryMetadata(entry.discovery,DISCOVERY_EQUIPMENT_SOURCES)||discoveryMetadata("restored_owned",null,null);
     }
     for(const c of state.characters||[]){
      for(const item of [...(c.bag||[]),...(c.gear||[]).filter(Boolean)])if(item?.type==="equipment"&&!item.legacyEquipment)recordEquipmentCollection(c,item,{source:"restored_owned"});
      for(const item of [...(c.bag||[]),...(c.gear||[]).filter(Boolean)])if(item?.unique&&item.name==="Реликвия Бездонной короны")recordGenericChestDiscovery(c.id,item.id,true);
      for(const id of Array.isArray(c.relics)?c.relics:[])recordRelicDiscovery(c.id,id,{source:"restored_owned"});
      if(discoveryCatalog&&!book.cardsLegacyImported)for(const card of discoveryPiles(c))if(durableDiscoveryCard(card,true))recordCardDiscovery(c.id,card.id,{kind:"obtained",source:"restored_owned",instanceId:card.instanceId});
     }
     // Stash is same account; only actual class-tagged equipment can seed the class map.
     for(const item of Array.isArray(state.stash)?state.stash:[])if(item?.type==="equipment"&&!item.legacyEquipment&&(item.classId||item.class_id))recordEquipmentCollection({classId:item.classId||item.class_id},item,{source:"restored_owned"});
     for(const id of Array.isArray(state.account.relics)?state.account.relics:[])if(knownDiscoveryRelic(id)&&!cleanDiscoveryMetadata(book.relics[id],DISCOVERY_RELIC_SOURCES))book.relics[id]=discoveryMetadata("restored_owned",null,null);
     // Normalize bounded metadata, never remove underlying possessions/unlocks.
     if(discoveryCatalog){book.cardsLegacyImported=true;const normalized={};for(const id of Object.keys(discoveryCatalog))if(knownDiscoveryCard(id)){const old=book.cards[id],obtained=cleanCardDiscovery(old?.obtained,"obtained"),accessed=cleanCardDiscovery(old?.accessed,"accessed");if(obtained||accessed)normalized[id]={...(obtained?{obtained}:{}),...(accessed?{accessed}:{})};}book.cards=normalized;}
     const relics={};for(const id of Object.keys(RELICS_DATABASE)){const clean=cleanDiscoveryMetadata(book.relics[id],DISCOVERY_RELIC_SOURCES);if(clean)relics[id]=clean;}book.relics=relics;
     const items={};for(const slot of equipmentSlotNames){const key="epic_chest:"+slot,clean=cleanDiscoveryMetadata(book.items[key],new Set(["epic_chest","restored_owned"]));if(clean)items[key]=clean;}book.items=items;
     state.account.discoveryBook={version:1,cardsLegacyImported:book.cardsLegacyImported===true,cards:book.cards,relics:book.relics,items:book.items};
     const after=JSON.stringify([state.account.discoveryBook||null,state.account.equipmentCollection||{}]);return before!==after;
    }
    function registerDiscoveryCatalog(catalog){
     if(!catalog||typeof catalog!=="object"||Array.isArray(catalog))return false;
     discoveryCatalog=catalog;generatedDiscoveryCards=new Set();
     for(const card of Object.values(catalog)){for(const spec of Array.isArray(card?.generateCards)?card.generateCards:[]){if(typeof spec?.id==="string")generatedDiscoveryCards.add(spec.id);}if(typeof card?.generate==="string")generatedDiscoveryCards.add(card.generate);}
     reconcileDiscoveryBook();return true;
    }
    function getDiscoveryBook(characterId){
     const c=getChar(characterId),book=state.account.discoveryBook||{},equipment=[],cards=[],relics=[],items=[],ownedCards=new Set(),available=new Set(Array.isArray(state.account.unlockedCards)?state.account.unlockedCards:[]),ownedRelics=new Set(Array.isArray(state.account.relics)?state.account.relics:[]);
     for(const hero of state.characters||[]){for(const id of Array.isArray(hero.unlockedCards)?hero.unlockedCards:[])available.add(id);for(const card of discoveryPiles(hero))if(durableDiscoveryCard(card))ownedCards.add(card.id);for(const id of Array.isArray(hero.relics)?hero.relics:[])ownedRelics.add(id);}
     for(const classId of Object.keys(classTable))for(const rarity of DISCOVERY_RARITIES)for(const slot of equipmentSlotNames){
      const key=[classId,rarity,slot].join("|"),entry=state.account.equipmentCollection?.[key];if(!entry||typeof entry!=="object"||Array.isArray(entry))continue;
      equipment.push({id:key,classId,rarity,slot,variant:Array.isArray(entry.variants)?String(entry.variants[0]||"").slice(0,40):"",branchId:Array.isArray(entry.branchIds)?String(entry.branchIds[0]||"").slice(0,40):"",discovery:cleanDiscoveryMetadata(entry.discovery,DISCOVERY_EQUIPMENT_SOURCES)||discoveryMetadata("restored_owned",null,null)});
     }
     if(discoveryCatalog)for(const id of Object.keys(discoveryCatalog)){if(!knownDiscoveryCard(id))continue;const entry=book.cards?.[id],obtained=cleanCardDiscovery(entry?.obtained,"obtained"),accessed=cleanCardDiscovery(entry?.accessed,"accessed");if(obtained||accessed||available.has(id)||ownedCards.has(id))cards.push({id,obtained,accessed,available:available.has(id),owned:ownedCards.has(id)});}
     for(const id of Object.keys(RELICS_DATABASE)){const discovery=cleanDiscoveryMetadata(book.relics?.[id],DISCOVERY_RELIC_SOURCES);if(discovery||ownedRelics.has(id))relics.push({id,discovery:discovery||discoveryMetadata("restored_owned",null,null),owned:ownedRelics.has(id),ownedBySelected:(c.relics||[]).includes(id)});}
     for(const slot of equipmentSlotNames){const id="epic_chest:"+slot,discovery=cleanDiscoveryMetadata(book.items?.[id],new Set(["epic_chest","restored_owned"]));if(discovery)items.push({id,slot,discovery});}
     return{equipment,equipmentTotal:Object.keys(classTable).length*DISCOVERY_RARITIES.length*equipmentSlotNames.length,cards,relics,items};
    }
    function recordEquipmentCollection(character,item){
     const options=arguments[2]||{};
     if(!character||!item||item.type!=="equipment"||item.legacyEquipment||!DISCOVERY_RARITIES.includes(item.rarity))return false;
     const classId=String(item.classId||item.class_id||character.classId||""),slot=equipmentSlotKey(item.slot);
     if(!classId||!Object.prototype.hasOwnProperty.call(classTable,classId)||!slot)return false;
     const key=[classId,item.rarity,slot].join("|"),collection=state.account.equipmentCollection||(state.account.equipmentCollection={});
     const source=DISCOVERY_EQUIPMENT_SOURCES.has(options.source)?options.source:"restored_owned",legacy=source==="restored_owned";
     const existing=collection[key],entry=existing&&typeof existing==="object"&&!Array.isArray(existing)?existing:(collection[key]={key,classId,rarity:item.rarity,slot,firstFoundAt:legacy?null:now(),name:String(item.name||""),variants:[],branchIds:[]});
     if(!cleanDiscoveryMetadata(entry.discovery,DISCOVERY_EQUIPMENT_SOURCES))entry.discovery=discoveryMetadata(source,options.floor,legacy?null:entry.firstFoundAt);
     const variant=slot==="offhand"?String(item.offhandType||"standard"):slot==="weapon"?String(item.weaponType||"standard"):"standard";
     if(!Array.isArray(entry.variants))entry.variants=[];
     if(!entry.variants.includes(variant))entry.variants.push(variant);
     if(!Array.isArray(entry.branchIds))entry.branchIds=[];
     const branchId=String(item.branchId||item.branch||"");if(branchId&&!entry.branchIds.includes(branchId))entry.branchIds.push(branchId);
     if(!entry.name&&item.name)entry.name=String(item.name);
     if(!legacy)entry.lastFoundAt=now();
     return true;
    }
    function equipmentCollectionSnapshot(characterId){
     const character=getChar(characterId),entries=state.account.equipmentCollection||{},rarities=["Обычная","Редкая","Эпическая","Легендарная","Богоподобная"],classes={};
     let collected=0;
     for(const classId of Object.keys(classTable)){
      const slots={};
      for(const rarity of rarities){
       const found=[];
       for(const slot of equipmentSlotNames){const key=[classId,rarity,slot].join("|");if(entries[key]){found.push(slot);collected++;}}
       slots[rarity]={collected:found.length,total:equipmentSlotNames.length,found};
      }
      classes[classId]={name:classTable[classId]?.name||classId,slots};
     }
     return{classId:character.classId,entries:clone(entries),classes,rarities,slotNames:clone(equipmentSlotNames),collected,total:Object.keys(classTable).length*rarities.length*equipmentSlotNames.length,variants:Object.values(entries).reduce((sum,entry)=>sum+(Array.isArray(entry.variants)?entry.variants.length:0),0)};
    }
    function equipmentPresetsFor(character){
     character.equipmentPresets=Array.isArray(character.equipmentPresets)?character.equipmentPresets:[];
     return character.equipmentPresets;
    }
    function presetBranchId(c){return typeof c.branch==="object"?(c.branch?.id||c.branch?.branchId||null):c.branch||null;}
    function normalizedPresetName(value){return String(value??"").normalize("NFC").trim().replace(/\s+/g," ");}
    // Catalog registration is runtime-only; saved decks remain stable IDs. Both live UI
    // and direct engine preset application use this same read-only validation.
    let loadoutCardRules=null;
    function configureLoadoutCardRules(catalog,starterDecks){
     if(!catalog||typeof catalog!=="object"||!starterDecks||typeof starterDecks!=="object")return false;
     loadoutCardRules={catalog,starterDecks};return true;
    }
    function validateSavedDeck(characterId,deck){
     const c=getChar(characterId),rules=loadoutCardRules;if(!rules)return{valid:false,reason:"Каталог карт ещё не загружен"};
     if(!deck)return{valid:false,reason:"Колода для боя ещё не выбрана."};
     const cards=Array.isArray(deck.cards)?deck.cards:[];if(cards.length!==15)return{valid:false,reason:"Для использования колоды нужно ровно 15 карт (сейчас "+cards.length+")."};
     const owned=new Set([...(Array.isArray(state.account.unlockedCards)?state.account.unlockedCards:[]),...(rules.starterDecks[c.classId]||[])]),counts=new Map();
     for(const hero of state.characters||[])for(const id of Array.isArray(hero.unlockedCards)?hero.unlockedCards:[])owned.add(id);
     for(const id of cards){const card=typeof id==="string"&&Object.prototype.hasOwnProperty.call(rules.catalog,id)?rules.catalog[id]:null;
      if(!card)return{valid:false,reason:"В сборке есть неизвестная карта."};
      if([card.classId,card.class_id].some(value=>value&&value!=="common"&&value!==c.classId)||["curse","status"].includes(card.type)||card.effects?.unplayable)return{valid:false,reason:"Карта не предназначена для колоды этого героя: "+String(card.name||id)+"."};
      if(!owned.has(id))return{valid:false,reason:"В сборке есть закрытая карта: "+String(card.name||id)+"."};
      const limit=["strike","defend","dash"].includes(id)?5:(card.rarity==="legendary"||card.eliteTrophy)?1:2,count=(counts.get(id)||0)+1;counts.set(id,count);
      if(count>limit)return{valid:false,reason:"Слишком много копий карты: "+String(card.name||id)+"."};
     }
     return{valid:true,reason:""};
    }
    function savedDeckSnapshot(deck){return{ id:deck.id,name:deck.name,cards:clone(deck.cards) };}
    function migrateEquippedDeck(characterId){
     const c=getChar(characterId),d=c.cardDecks;if(!d||Object.prototype.hasOwnProperty.call(d,"equippedSnapshot"))return;
     const matches=(Array.isArray(d.list)?d.list:[]).filter(x=>x&&x.id===d.equipped);
     d.equippedSnapshot=matches.length===1&&Array.isArray(matches[0].cards)?savedDeckSnapshot(matches[0]):null;
    }
    function equippedSavedDeck(characterId){
     const c=getChar(characterId),d=c.cardDecks;migrateEquippedDeck(characterId);
     if(!d?.equipped||!d.equippedSnapshot||d.equippedSnapshot.id!==d.equipped||!Array.isArray(d.list)||d.list.filter(x=>x?.id===d.equipped).length!==1)return null;
     return clone(d.equippedSnapshot);
    }
    function selectSavedDeck(characterId,deckId){
     const c=getChar(characterId),d=c.cardDecks,matches=(Array.isArray(d?.list)?d.list:[]).filter(x=>x&&x.id===deckId);
     if(matches.length!==1)throw new Error("Колода не найдена или её ID повторяется");
     const deck=matches[0],validation=validateSavedDeck(characterId,deck);if(!validation.valid)throw new Error(validation.reason);
     d.equipped=deck.id;d.equippedSnapshot=savedDeckSnapshot(deck);return clone(d.equippedSnapshot);
    }
    function selectedDeckMatches(c,deck){
     const applied=equippedSavedDeck(c.id);return !!applied&&applied.id===deck?.id&&applied.name===deck.name&&JSON.stringify(applied.cards)===JSON.stringify(deck.cards)&&validateSavedDeck(c.id,applied).valid;
    }
    function presetLinkedDeck(c,deckId){
     if(deckId==null||deckId==="")return null;
     const matches=(Array.isArray(c.cardDecks?.list)?c.cardDecks.list:[]).filter(deck=>deck&&String(deck.id)===String(deckId));
     if(matches.length!==1)throw new Error("Связанная колода не найдена или её ID повторяется");
     const deck=matches[0],validation=validateSavedDeck(c.id,deck);if(!validation.valid)throw new Error(validation.reason);return deck;
    }
    function planEquipmentPreset(c,preset){
     const errors=Array(9).fill(""),selected=Array(9).fill(null),all=[...(c.gear||[]).filter(Boolean),...(c.bag||[])],byId=new Map(),duplicates=new Set(),used=new Set();let reason="",deck=null;
     for(const item of all){if(!item?.id)continue;const key=String(item.id);if(byId.has(key))duplicates.add(key);else byId.set(key,item);}
     if(c.level<10)reason="Наборы экипировки открываются после 10 уровня";
     else if(c.run?.stage)reason="Наборы меняются только между боями. Сначала заверши этап.";
     else if(preset.classId&&preset.classId!==c.classId)reason="Этот набор предназначен для другого класса";
     else if((preset.branchId||null)!==presetBranchId(c))reason="Набор сохранён для другой специализации. Сначала переключи специализацию героя.";
     else if(duplicates.size)reason="Повторяющийся ID предмета. Снаряжение сохранено без изменений";
     else if(equipmentPresetsFor(c).filter(entry=>String(entry?.id)===String(preset.id)).length!==1)reason="ID набора повторяется";
     if(!Array.isArray(preset.slots)||preset.slots.length!==9)reason=reason||"Набор повреждён: требуется 9 слотов";
     for(let index=0;index<9;index++){
      const raw=preset.slots?.[index];if(raw==null||raw==="")continue;const key=String(raw),item=byId.get(key);
      if(used.has(key)||duplicates.has(key))errors[index]="Повторяющийся ID предмета";
      else if(!item||item.type!=="equipment"||item.legacyEquipment||!item.stats||!item.rarity)errors[index]="Не хватает доступного предмета из набора: "+(index+1)+" слот";
      else if(equipmentSlotIndex(item)!==index)errors[index]="Слот предмета в наборе не совпадает. Набор не применён.";
      else if((item.classId||item.class_id)&&(item.classId||item.class_id)!==c.classId)errors[index]="В наборе найден предмет другого класса";
      else selected[index]=item;
      used.add(key);
     }
     if(selected[0]?.twoHanded&&selected[6])errors[0]=errors[6]="Двуручное оружие конфликтует со второй рукой. Набор не применён.";
     try{deck=presetLinkedDeck(c,preset.deckId);}catch(error){reason=reason||error.message;}
     reason=reason||errors.find(Boolean)||"";
     const ready=errors.map(error=>!error),gearCurrent=ready.every(Boolean)&&selected.every((item,i)=>String(item?.id||"")===String(c.gear?.[i]?.id||""));
     return{ready,errors,reason,canApply:!reason,selected,deck,gearCurrent,current:gearCurrent&&(!preset.setStance||setStanceId(preset)===setStanceId(c))&&(!preset.deckId||selectedDeckMatches(c,deck))&&!reason};
    }
    function getEquipmentPresets(characterId){
     const character=getChar(characterId);
     return clone(equipmentPresetsFor(character).filter(p=>p&&typeof p==="object").map(preset=>{
      const {ready,errors,reason,canApply,gearCurrent,current,deck}=planEquipmentPreset(character,preset);
      return{...preset,ready,errors,reason,canApply,gearCurrent,current,deckName:deck?.name||null};
     }));
    }
    function saveEquipmentPreset(characterId,name,options={}){
     const character=getChar(characterId),label=normalizedPresetName(name);
     if(character.level<10)throw new Error("Наборы экипировки открываются после 10 уровня");
     if(label.length<2||label.length>22)throw new Error("Название набора должно содержать от 2 до 22 символов");
     assertUniqueItemLayout(character);
     const presets=equipmentPresetsFor(character),branchId=presetBranchId(character),explicitDeck=Object.prototype.hasOwnProperty.call(options||{},"deckId"),deck=explicitDeck?presetLinkedDeck(character,options.deckId):null;
     const slots=Array.from({length:9},(_,index)=>character.gear?.[index]?.id||null);
     const existing=presets.find(p=>p&&p.branchId===branchId&&normalizedPresetName(p.name).toLocaleLowerCase("ru")===label.toLocaleLowerCase("ru"));
     if(existing){existing.setStance=setStanceId(character);existing.slots=slots;if(explicitDeck)existing.deckId=deck?.id??null;existing.updatedAt=now();return clone(existing);}
     if(presets.length>=5)throw new Error("Можно хранить не более пяти наборов экипировки на персонажа");
     const baseId=id();let presetId=baseId,suffix=1;while(presets.some(p=>String(p?.id)===presetId))presetId=baseId+"-"+(suffix++);
     const preset={id:presetId,name:label,classId:character.classId,branchId,slots,setStance:setStanceId(character),deckId:deck?.id??null,createdAt:now(),updatedAt:now()};
     presets.push(preset);return clone(preset);
    }
    function applyEquipmentPreset(characterId,presetId){
     const character=getChar(characterId);assertUniqueItemLayout(character);const presets=equipmentPresetsFor(character),matches=presets.filter(entry=>String(entry?.id)===String(presetId));
     if(matches.length!==1)throw new Error("Набор экипировки не найден или его ID повторяется");
     const preset=matches[0],plan=planEquipmentPreset(character,preset);
     if(!plan.canApply)throw new Error(plan.reason);
     // Validate the entire future layout before moving anything. Deliberate swaps may move
     // locked/refined/gemmed items intact; no salvage, consumption or item copying occurs.
     const selected=plan.selected,selectedItems=new Set(selected.filter(Boolean)),oldItems=[...(character.bag||[]),...(character.gear||[]).filter(Boolean)];
     for(const item of selected)if(item)bindItemOnUse(characterId,item.id);
     character.bag=oldItems.filter(item=>item&&!selectedItems.has(item));character.gear=selected;
     if(preset.setStance)character.setStance=setStanceId(preset);
     if(plan.deck)selectSavedDeck(characterId,plan.deck.id); // next run only; never rebuild live card piles
     if(character.run?.playerHp>0)character.run.playerHp=Math.min(character.run.playerHp,maxHp(character));
     syncCheckpointSnapshot(character);
     return{preset:clone(preset),gear:clone(character.gear),equipped:character.gear.filter(Boolean).length,deckId:plan.deck?.id??null};
    }
    function deleteEquipmentPreset(characterId,presetId){
     const presets=equipmentPresetsFor(getChar(characterId)),index=presets.findIndex(entry=>String(entry?.id)===String(presetId));
     if(index<0||presets.filter(entry=>String(entry?.id)===String(presetId)).length!==1)throw new Error("Набор экипировки не найден или его ID повторяется");
     return clone(presets.splice(index,1)[0]);
    }
    reconcileDiscoveryBook();
    function nativeJewelryStats(slot,rarity){
     const large=({"Обычная":.025,"Редкая":.035,"Эпическая":.05,"Легендарная":.07,"Богоподобная":.09})[rarity]||.025;
     if(slot==="ring")return{critDamage:large,damageBonus:({"Обычная":.02,"Редкая":.03,"Эпическая":.045,"Легендарная":.06,"Богоподобная":.08})[rarity]||.02};
     return{crit:({"Обычная":.01,"Редкая":.015,"Эпическая":.02,"Легендарная":.025,"Богоподобная":.035})[rarity]||.01,healthPercent:large};
    }
    function createDrop(character,rarity,options){
    options=options||{};const target=options.target||pickDropTarget(character),itemLevel=itemLevelForStage(options.itemLevel||character.progress.currentStage||1),slots=missingEquipmentSlots(character,rarity);
    const slot=options.slot&&slots.includes(equipmentSlotKey(options.slot))?equipmentSlotKey(options.slot):slots[Math.floor(random()*slots.length)];if(!slot)return null;
    const rarityScale={"Обычная":1,"Редкая":1.4,"Эпическая":1.9,"Легендарная":2.6,"Богоподобная":3.4}[rarity]||1,physicalWeapon=(8+itemLevel*.3)*rarityScale,magicWeapon=(10+itemLevel*.28)*rarityScale;
    const slotNames={weapon:"Оружие",chest:"Броня",head:"Шлем",boots:"Ботинки",legs:"Ботинки",hands:"Перчатки",amulet:"Ожерелье",offhand:"Вторая рука",ring:"Кольцо",belt:"Пояс",accessory:"Ожерелье"},rarityNames={"Обычная":"Обычный","Редкая":"Редкий","Эпическая":"Эпический","Легендарная":"Легендарный","Богоподобная":"Богоподобный"};
    const className=classTable[target.classId]?.name||target.classId,branch=(classTable[target.classId]?.branches||[]).find(entry=>entry.id===target.branch),branchName=branch?.name||"Путь героя";
    const magic=["bishop","elemental","shaman"].includes(target.classId)||["fire_dragon","ice_dragon","black_dragon","wand_shield"].includes(target.branch);
    const twoHanded=slot==="weapon"&&target.classId==="destroyer"&&target.branch==="greatsword",offhandType=slot==="offhand"?((target.branch==="dual_swords"||target.branch==="fists")?"weapon":(["sword_shield","wand_shield","ice_dragon"].includes(target.branch)||target.classId==="bishop"?"shield":"focus")):null;
    const armorWeights={chest:{hp:1.55,def:1.35},head:{hp:1,def:1},hands:{hp:.8,def:.85},boots:{hp:1.05,def:1},belt:{hp:1.2,def:.9},offhand:{hp:.72,def:.78}},armor=armorWeights[slot],stats={};
    if(slot==="weapon"||(slot==="offhand"&&offhandType==="weapon"))stats[magic?"spellPower":"attack"]=Math.max(1,Math.round((magic?magicWeapon:physicalWeapon)*(slot==="offhand"?.48:1)));
    else if(armor){stats.health=Math.max(1,Math.round((12+itemLevel*.75)*rarityScale*armor.hp));stats.defense=Math.max(1,Math.round((2+itemLevel*.12)*rarityScale*armor.def));}
    else if(slot==="ring"||slot==="amulet")Object.assign(stats,nativeJewelryStats(slot,rarity));
    const setId=target.classId+".set."+rarityKey(rarity);
    const item={id:id(),type:"equipment",name:options.name||rarityNames[rarity]+" · "+className+" · "+slotNames[slot],rarity,classId:target.classId,branch:target.branch||null,branchId:target.branch||null,branchName,setId,equipmentSet:true,equipmentVersion:3,twoHanded,offhandType,itemLevel,slot,
     weaponType:slot==="weapon"?(options.weaponType||(magic?"staff":"sword")):undefined,armorType:["chest","head","hands","boots"].includes(slot)?(options.armorType||(["bishop","dragonkin","elemental","shaman"].includes(target.classId)?"mantle":"heavy")):undefined,
     stats:{...stats,...(options.stats||{})},uniqueEffects:options.effects?clone(options.effects):null,cardId:options.cardId||null,refine:0,sockets:[],socketsAvailable:0,enchant:null,bossLoot:!!options.bossLoot,foundRunId:character.run?.id||null};
    if(options.bossLoot&&rarity==="Легендарная"){const spec=uniqueEquipmentDefinition(target.classId,slot,rarity);if(spec){item.uniqueId=spec.id;const property=getUniqueEquipmentProperty(item);if(property){item.name=property.name;item.uniqueEffects={[property.effect]:property.amount};}else delete item.uniqueId;}}
    item.cardId=item.cardId||equipmentCardId(item);character.bag=character.bag||[];character.bag.push(item);recordEquipmentCollection(character,item,{source:options.discoverySource||"loot",floor:Object.prototype.hasOwnProperty.call(options,"discoveryFloor")?options.discoveryFloor:options.itemLevel});character.run=character.run||{};character.run.foundItemIds=Array.isArray(character.run.foundItemIds)?character.run.foundItemIds:[];character.run.foundItemIds.push(item.id);character.stats=character.stats||{};character.stats.items_found=(character.stats.items_found||0)+1;return item;
   }
   function rollLoot(character,enemy,stage,firstClear,automatic,discoverySource="loot"){
     if(automatic||!character?.classId)return[];
     const rules=balance.equipment.drop_rules||{},dropBuff=activeBuff(character,"drop");
     const dropMultiplier=(1+(globalThis.TBHearth?.bonus(state)[1]||0)/100)*(dropBuff?dropBuff.multiplier:1)*(1+Math.max(0,Number(character.guildDailyBonus?.drop_bonus_percent)||0)/100)*(1+Math.max(0,Number(character.guildBuffs?.drop)||0)*.02)*runModifiers(character).reduce((v,m)=>v*(enemy?.type==="elite"?(m.elite_loot_multiplier||1):m.normal_loot_multiplier||1),1);
     const floor=Math.max(1,Math.floor(Number(stage)||1)),kind=["normal","elite","boss"].includes(enemy?.type)?enemy.type:"normal";
     character.equipmentGuaranteedAtStage=character.equipmentGuaranteedAtStage&&typeof character.equipmentGuaranteedAtStage==="object"?character.equipmentGuaranteedAtStage:{};
     const order=["godlike","legendary","epic","rare","common"];let chosen=null,guaranteed=false;
     if(firstClear){
      for(const key of order){
       const rule=rules[key],scheduled=rule?.guaranteed_stages||[],catchUpFloor=scheduled.length?scheduled[scheduled.length-1]:Infinity;
       if(!rule||rule.endless_only||floor<Number(rule.min_stage)||floor>Number(rule.max_stage)||!(scheduled.includes(floor)||floor>=catchUpFloor))continue;
       if(Number(character.equipmentGuaranteedAtStage[key])===floor||!missingEquipmentSlots(character,rule.rarity).length)continue;
       chosen=key;guaranteed=true;break;
      }
     }
     if(!chosen){
      for(const key of order){
       const rule=rules[key];if(!rule||rule.endless_only||floor<Number(rule.min_stage)||floor>Number(rule.max_stage)||!missingEquipmentSlots(character,rule.rarity).length)continue;
       const chance=Math.max(0,Number(rule.chance?.[kind])||0);
       if(chance>0&&random()<Math.min(1,chance*dropMultiplier)){chosen=key;break;}
      }
     }
     const loot=[];
     if(chosen){
      const rule=rules[chosen],missing=missingEquipmentSlots(character,rule.rarity),slot=missing[Math.floor(random()*missing.length)];
      const item=createDrop(character,rule.rarity,{bossLoot:kind==="boss",itemLevel:floor,slot,target:pickDropTarget(character),discoverySource,discoveryFloor:floor});
      if(item){loot.push(item);if(firstClear&&guaranteed)character.equipmentGuaranteedAtStage[chosen]=floor;}
     }
     // The purchased token pre-arms the old counter. Do not introduce a passive pity
     // economy or reorder the existing random/guaranteed drop; consume only on a real
     // eligible manual campaign boss that can deliver a legendary item.
     const legendary=rules.legendary,threshold=Math.max(1,Number(balance.drop_tables.boss_pity_misses)||5)-1;
     if(kind==="boss"&&legendary&&!legendary.endless_only&&floor>=Number(legendary.min_stage)&&floor<=Number(legendary.max_stage)&&!character.run?.stage?.temporaryEncounterType&&!character.run?.dailyChallengeActive&&Number(character.pity?.legendaryMisses)>=threshold){
      let delivered=loot.some(item=>item.rarity===legendary.rarity);
      if(!delivered){const missing=missingEquipmentSlots(character,legendary.rarity);
       if(missing.length){const slot=missing[Math.floor(random()*missing.length)],item=createDrop(character,legendary.rarity,{bossLoot:true,itemLevel:floor,slot,target:pickDropTarget(character),discoverySource,discoveryFloor:floor});if(item){loot.push(item);delivered=true;}}
      }
      if(delivered)character.pity.legendaryMisses=0;
     }
     return loot;
    }
    function rollEndlessEquipmentDrop(characterId,floor,enemyType){
    const character=getChar(characterId),rule=balance.equipment.drop_rules?.godlike,stage=Math.floor(Number(floor)||0),kind=["normal","elite","boss"].includes(enemyType)?enemyType:"normal";
    if(!rule||stage<Number(rule.min_stage)||!rule.endless_only)return null;const missing=missingEquipmentSlots(character,rule.rarity);if(!missing.length)return null;
    const chance=Math.max(0,Number(rule.chance?.[kind])||0);if(random()>=chance)return null;
    const slot=missing[Math.floor(random()*missing.length)],item=createDrop(character,rule.rarity,{bossLoot:true,itemLevel:stage,slot,target:pickDropTarget(character),discoverySource:"endless",discoveryFloor:stage});return item?clone(item):null;
   }
   function finishEnemy(characterId,flags){
   flags=flags||{};
   const character=getChar(characterId),stageData=character.run?.stage;
   if(!stageData||!Array.isArray(stageData.mobs)||resolvedExpeditionEncounter(character))throw new Error("Нет активного этапа для завершения");
   const targetIndex=Number.isInteger(flags.targetIndex)?flags.targetIndex:(stageData.targetIndex??stageData.enemyIndex),enemy=stageData.mobs[targetIndex],stage=stageData.stage;
   if(!enemy)throw new Error("Эта цель больше не активна");
   const summitMaxHp=stageData.boss&&stage>=160&&flags.bossArchiveEvidence?maxHp(character):0;
   let summitNotices=[];
   const ngRun=!!(refugeNG?.isActive(character)&&!stageData.temporaryEncounterType&&!character.run.dailyChallengeActive);
   if(ngRun&&(stageData.ngPlusAttempt!==character.newGamePlusV1.attempt||!refugeNG.floorAllowed(character,stage)||Number(character.progress.highestEver)<250||stageData.autoReplay||!character.run.active||!(Number(character.run.playerHp)>0)))throw new Error("Новая игра+: нарушена последовательность этажей");
   if(ngRun&&stage===250&&(!stageData.expedition||stageData.expeditionFinal)&&(!stageData.boss||!stageData.mobs.some(enemy=>enemy.type==="boss")))throw new Error("Новая игра+: необходимо победить босса 250-го этажа");

   stageData.killedIndices=stageData.killedIndices||[];
   if(stageData.killedIndices.includes(targetIndex))throw new Error("Этот противник уже повержен");
   const mergedLeader=fusionLeaderFor(stageData,targetIndex);
   if(mergedLeader!==null&&!stageData.killedIndices.includes(mergedLeader))throw new Error("Слияние ещё не повержено");
   // A necromancer's echo is a combat-only enemy. Its original reward, already
   // paid to a unique canonical index, must never be earned a second time.
   const rewardless=Number.isInteger(enemy.revivedFromIndex)&&enemy.revivedFromIndex>=0&&enemy.revivedFromIndex<targetIndex;
   if(stageData.autoReplay)return finishAutoReplayEnemy(character,stageData,targetIndex);
   const secret=currentSecretFloorNode(character);
   if(secret||stageData.secretFloorNodeId){
    if(!secret||stageData.secretFloorNodeId!==secret.id||stageData.secretFloorMapSeed!==character.run.expeditionMap.seed||!stageData.expedition||stageData.expeditionFinal||stageData.boss||enemy.type!=="elite"||stageData.mobs.length!==1||!canUseSecretFloor(characterId,stage))throw new Error("Тайный зал не может быть завершён повторно");
   }
   const potionUsed=(stageData.potionUsedTargets||[]).includes(targetIndex);
   const firstClear=stage>character.progress.highestEver;
   const use2x=flags.speed2===undefined?!!character.run.speed2:!!flags.speed2;
   const multiplier=xpMultiplier(character,stage,{speed2:use2x}),quickExpedition=!!stageData.expedition&&stageData.expeditionRoute==="swift";
   const gained=rewardless||quickExpedition&&!stageData.expeditionFinal?{amount:0}:awardXp(character,quickExpedition?Math.max(1,Math.round(enemyXp(enemy,stage)*multiplier*(enemy.type==="boss"?.5:.25))):enemyXp(enemy,stage)*multiplier*(flags.overkillBonus?1.1:1));
   const loot=rewardless||quickExpedition?[]:rollLoot(character,enemy,stage,firstClear,false);
   const materials=[],dropBuff=activeBuff(character,"drop"),dropMultiplier=(1+(globalThis.TBHearth?.bonus(state)[1]||0)/100)*(dropBuff?dropBuff.multiplier:1)*(1+Math.max(0,Number(character.guildDailyBonus?.drop_bonus_percent)||0)/100)*(1+Math.max(0,Number(character.guildBuffs?.drop)||0)*.02),eligibility=rewardless||quickExpedition?{chisel:false,enhancementStone:false,craftMaterials:0,refineStone:false,armorScroll:false,weaponScroll:false}:dropEligibility(enemy,stage,character.heroic);
   const addMaterial=item=>{
    if(item.type==="craft_material"){
     const chunks=addCraftMaterialStack(character,item.quantity,{foundRunId:character.run.id,bossLoot:item.bossLoot});
     character.run.foundItemIds=Array.isArray(character.run.foundItemIds)?character.run.foundItemIds:[];
     for(const chunk of chunks){if(!character.run.foundItemIds.includes(chunk.item.id))character.run.foundItemIds.push(chunk.item.id);materials.push({...clone(chunk.item),quantity:chunk.added});}
    }else{character.bag.push(item);character.run.foundItemIds.push(item.id);materials.push(item);}
    character.stats.items_found=(character.stats.items_found||0)+1;
   };
   const pursuitReward=rewardless?null:trailWin(character,stageData,enemy);
   if(pursuitReward)addMaterial({id:id(),type:"craft_material",quantity:pursuitReward.quantity,foundRunId:character.run.id,bossLoot:false});
   if(eligibility.chisel&&random()<Math.min(1,balance.equipment.chisel_drop_chance*dropMultiplier))
    addMaterial({id:id(),type:"chisel",quantity:1,foundRunId:character.run.id,bossLoot:enemy.type==="boss"});
   if(eligibility.enhancementStone&&character.branch&&random()<Math.min(1,balance.equipment.stone_drop_chance*dropMultiplier)){
    const slot=random()<0.5?"weapon":"armor";
    const stonePool=balance.equipment.stone_types.filter(type=>type.class_id===character.classId&&type.branch_id===character.branch&&type.slot===slot);
    const stoneType=clone(stonePool[Math.floor(random()*stonePool.length)]||{id:character.classId+"."+character.branch+"."+slot,class_id:character.classId,branch_id:character.branch,slot,attack_per_level:slot==="weapon"?1.5:0,defense_per_level:slot==="armor"?1:0,health_per_level:slot==="armor"?3:0});
    addMaterial({id:id(),type:"enhancement_stone",stoneType,level:1,foundRunId:character.run.id,bossLoot:enemy.type==="boss"});
   }
   if(eligibility.craftMaterials){
    const quantity=eligibility.craftMaterials;
    addMaterial({id:id(),type:"craft_material",quantity,foundRunId:character.run.id,bossLoot:enemy.type==="boss"});
   }
   if(eligibility.refineStone&&random()<Math.min(1,balance.equipment.refine_stone_drop_chance*dropMultiplier))
    addMaterial({id:id(),type:"refine_stone",quantity:1,foundRunId:character.run.id,bossLoot:enemy.type==="boss"});
   if(eligibility.armorScroll&&random()<Math.min(1,balance.equipment.enchantment.armor_scroll_chance*dropMultiplier))
    addMaterial({id:id(),type:"enchant_scroll",slot:"armor",foundRunId:character.run.id,bossLoot:enemy.type==="boss"});
   if(eligibility.weaponScroll&&random()<Math.min(1,balance.equipment.enchantment.weapon_scroll_chance*dropMultiplier))
    addMaterial({id:id(),type:"enchant_scroll",slot:"weapon",foundRunId:character.run.id,bossLoot:enemy.type==="boss"});
   const autoResult=character.level>=2?equipBest(character.id,{fillEmpty:true}):{equipped:0};
   const equippedIds=new Set((character.gear||[]).filter(Boolean).map(item=>item.id));
   for(const item of loot){if(item.type==="equipment")item.disposition=item.autoSalvaged?"salvaged":equippedIds.has(item.id)?"equipped":"bag";else if(item.type==="auto_salvage")item.disposition="salvaged";else item.disposition="bag";}
   if(!rewardless)character.stats.kills++;
   if(enemy.type==="boss"){character.stats.boss_kills=(character.stats.boss_kills||0)+1;if(!potionUsed)character.stats.potionless_bosses=(character.stats.potionless_bosses||0)+1;}
   const silverBuff=activeBuff(character,"silver"),rewardMultiplier=runModifiers(character).reduce((value,modifier)=>value*(modifier.reward_silver_multiplier||1),1);
   const accountBonus=1+Math.max(0,accountLevel()-1)*balance.account.xp_silver_bonus_per_level;
   const relicGoldMultiplier=(character.relics||[]).reduce((value,relicId)=>{
    const effect=RELICS_DATABASE[relicId]?.effect;
    if(effect?.type==="gold_and_hp_tradeoff")return value*Math.max(1,Number(effect.value?.goldMultiplier)||1);
    if(effect?.type==="gold_multiplier")return value*Math.max(1,Number(effect.value)||1);
    if(effect?.type==="elite_gold_multiplier"&&enemy.type==="elite")return value*Math.max(1,Number(effect.value)||1);
    return value;
   },1);
   const silverBase=rewardless?0:stageSilver(stage,enemy.type),firstClearStageBonus=firstClear&&(!stageData.expedition||!!stageData.expeditionFinal)&&stageData.killedIndices.length+1>=stageData.mobs.length?stageSilver(stage,"normal")*Math.max(0,Number(balance.economy?.silver_drop?.first_clear_stage_bonus)||0):0;
   const silver=Math.round((silverBase+firstClearStageBonus)*accountBonus*(silverBuff?silverBuff.multiplier:1)*rewardMultiplier*relicGoldMultiplier*(1+(globalThis.TBHearth?.bonus(state)[2]||0)/100));
   character.silver+=silver;
   if(enemy.type==="elite"){recordDailyProgress(character.id,"elite_kills",1);recordWeeklyProgress(character,"elite_kills",1);}
   if(enemy.type==="boss")recordWeeklyProgress(character,"boss_kills",1);
   if(enemy.type==="elite"||enemy.type==="boss")recordWeeklyProgress(character,"elite_boss_kills",1);
   if(!rewardless){recordWeeklyProgress(character,"kills",1);character.resource=Math.min(character.resourceMax,character.resource+(resourceConfig.regeneration?.kill||5));}
   stageData.killedIndices.push(targetIndex);
   const partner=stageData.familiarV1;
   if(!rewardless&&!quickExpedition&&partner?.opened&&familiarById(partner.id)&&trailEligible(character,stageData)){
    const bonds=trailLedger(character).bonds??={};
    const bond=familiarBond(character,partner.id);
    bonds[partner.id]={...bonds[partner.id],kills:Math.min(150,bond.kills+1),alternate:bond.alternate,life:{...bond.life,result:stageData.killedIndices.length>=stageData.mobs.length?"win":bond.life.result}};
   }
   if(!rewardless)recordArtisanDrop(character,stageData,stage,enemy,firstClear,materials);
   const encounterComplete=stageData.killedIndices.length>=stageData.mobs.length,done=encounterComplete&&(!stageData.expedition||!!stageData.expeditionFinal);
   // A real boss reward belongs to the completed encounter, not to whichever
   // enemy happened to die last. Summoned adds may outlive their boss.
   const killedSet=new Set(stageData.killedIndices);
   const completedBoss=done&&!quickExpedition&&!stageData.temporaryEncounterType&&!stageData.encounterResolution&&stageData.mobs.length>0&&stageData.mobs.every((_,index)=>killedSet.has(index))&&stageData.mobs.some((mob,index)=>mob.type==="boss"&&killedSet.has(index));
   const victoryCores=bossFirstClearReward(stageData,firstClear,done,character.run.dailyChallengeActive||character.run.id==="training");
   let bossFirstClear=null;
   if(victoryCores>0){
    const from=materials.length;
    addMaterial({id:id(),type:"craft_material",quantity:victoryCores,foundRunId:character.run.id,bossLoot:true});
    const quantity=materials.slice(from).reduce((sum,item)=>sum+Math.max(0,Number(item.quantity)||0),0);
    if(quantity>0)bossFirstClear={stage,quantity};
   }
   if(encounterComplete)for(const pile of ["deck","hand","discard","exhaustPile"])character[pile]=(character[pile]||[]).filter(durableCombatCard);

   // One cumulative, class-specific guild mission counter. The server captures
   // a fresh cloud baseline at explicit enrollment; legacy stats are not backfilled.
   if(character.run.active&&character.run.id!=="training"&&!stageData.temporaryEncounterType&&!stageData.autoReplay&&!character.run.dailyChallengeActive){
    const type=enemy.type,qualifies=({assassin:true,bishop:done,dragonkin:type==="boss",destroyer:type==="elite",elemental:type==="normal",duelist:encounterComplete&&!(stageData.potionUsedTargets||[]).length,shaman:type==="elite"||type==="boss"})[character.classId];
    if(qualifies&&(!rewardless||character.classId==="bishop"||character.classId==="duelist")){
     const old=character.guildTaskV1;
     if(old===undefined)character.guildTaskV1=1;
     else if(Number.isSafeInteger(old)&&old>=0&&old<1000000000)character.guildTaskV1=old+1;
    }
   }
   if(secret&&encounterComplete)character.secretFloorReceipts=[...secretFloorReceipts(character),Number(stage)].sort((a,b)=>a-b);
   const nextTarget=stageData.mobs.findIndex((item,index)=>stageTargetable(stageData,index));
   stageData.enemyIndex=done?stageData.mobs.length:nextTarget;
   if(!done){
    if(stageData.targetIndex===targetIndex)stageData.targetIndex=nextTarget;
    stageData.potionSlotUsed=(stageData.potionUsedTargets||[]).includes(stageData.targetIndex);
   }
   if(done){
    const firstGateReward=typeof globalThis!=="undefined"?globalThis.TowerboundAaaStory?.firstGateReward(character,stageData,firstClear,gateFor):null;
    if(firstGateReward){
     addMaterial({id:id(),type:"refine_stone",quantity:firstGateReward.refineStone,foundRunId:character.run.id,bossLoot:true});
     addMaterial({id:id(),type:"healing_potion",quantity:firstGateReward.potions,foundRunId:character.run.id,bossLoot:true});
     character.campaignFirstGateReward={version:1,stage:5,claimedAt:now()};
    }
    if(summitMaxHp)summitNotices=refugeNG?.recordSummit?.(character,stageData,flags.bossArchiveEvidence,summitMaxHp)||[];
    if(!quickExpedition&&!flags.bossArchiveEvidence?.training&&!flags.training){
     const decorNotices=globalThis.TBHearth?.awardDecor?.(state,character,stageData);
     if(decorNotices?.length)summitNotices=[...summitNotices,...decorNotices];
    }
    if(ngRun)refugeNG.advance(character,stageData);
    else{recordClassMastery(character,stageData,flags.bossArchiveEvidence);refugeNG?.recordTowerClear(character,stageData);}
    if(use2x)character.stats.speed_runs=(character.stats.speed_runs||0)+1;
    const clear=balance.xp_curve.stage_clear_xp;
    const bonus=(clear.base+stage*clear.per_stage+(enemy.type==="boss"||completedBoss?clear.boss_bonus:0))*multiplier;
    var clearAward=quickExpedition?{amount:0}:awardXp(character,bonus);
    if(stage===balance.map.total_stages&&(enemy.type==="boss"||completedBoss))recordFriendRunGhost(character,stage,"victory");

    character.progress.highestEver=Math.max(character.progress.highestEver,stage);
    character.stats.highest_stage=Math.max(character.stats.highest_stage||0,stage);
    if(character.difficulty==="hardcore")character.stats.hardcore_clears=(character.stats.hardcore_clears||0)+1;
    if(character.heroic)character.stats.heroic_clears=(character.stats.heroic_clears||0)+1;
    recordDailyProgress(character.id,"stages_cleared",1);recordWeeklyProgress(character,"stages_cleared",1);if(character.heroic)recordWeeklyProgress(character,"heroic_stages",1);submitWeeklyRating(character.id);
    if(difficultyOf(character).checkpoints&&balance.map.checkpoints.includes(stage)&&!character.progress.checkpoints.includes(stage)){character.progress.checkpoints.push(stage);const checkpointReward=balance.map.checkpoint_reward_silver||{base:250,per_stage:5};const checkpointSilver=Math.max(0,Math.round((Number(checkpointReward.base)||0)+(Number(checkpointReward.per_stage)||0)*stage));character.silver=(Number(character.silver)||0)+checkpointSilver;character.progress.checkpointRewards=Array.isArray(character.progress.checkpointRewards)?character.progress.checkpointRewards:[];character.progress.checkpointRewards.push({stage,silver:checkpointSilver,claimedAt:now()});}
    if(stage>character.progress.currentStage-1)character.progress.currentStage=stage+1;
    character.run.stage=null;
    if(stage>=balance.seasons.reward_first_clear_stage&&!character.run.seasonRewardClaimed&&firstClear){
     character.stats.season_clear=Math.max(character.stats.season_clear||0,stage);
     const reward=balance.seasons.season_reward_cosmetic;
     if(reward&&!state.account.cosmetics.includes(reward))state.account.cosmetics.push(reward);
     if(character.run.season&&character.run.season.id===ensureSeason().id)ensureSeason().firstClearRewardClaimed=true;
     character.run.seasonRewardClaimed=true;
    }
    if(stage>=balance.map.total_stages&&firstClear)recordWeeklyRun(character);
    if(ngRun&&stage>=balance.map.total_stages){
     character.run.active=false;character.progress.currentStage=balance.map.total_stages;
     character.run.runModifierId=null;character.run.offeredModifierIds=null;
    }else if(stage>=balance.heroic.unlock_after_stage&&!character.heroic){
     if(combatPower(character)>=balance.bp.heroic_min_bp){
      character.heroic=true;character.run.lives=balance.difficulty.modes[character.difficulty].lives;
      character.progress.currentStage=1;character.progress.highestEver=balance.map.total_stages;
     }else{
      character.heroicUnlocked=true;character.progress.currentStage=balance.map.total_stages;
     }
     publishGhost(character,"stage_250_clear");
    }else if(stage>=balance.map.total_stages&&character.heroic){
     character.run.active=false;character.stats.runs_completed=(character.stats.runs_completed||0)+1;recordWeeklyRun(character);character.run.runModifierId=null;character.run.offeredModifierIds=null;publishGhost(character,"stage_250_clear");
    }
   }
   let relicChoices=[],relicEcho=null;
   if(completedBoss&&!stageData.mobs.some(m=>gateFor(m,stage))&&!character.run.pendingRelicChoices?.length){
    const ownedRelics=new Set(character.relics||[]);
    const availableRelics=Object.values(RELICS_DATABASE).filter(relic=>!ownedRelics.has(relic.id)&&relicEligible(relic,character));
    let relicSeed=0;
    for(const char of String(character.id)+":"+stage)relicSeed=(Math.imul(relicSeed,31)+char.charCodeAt(0))>>>0;
    while(relicChoices.length<3&&availableRelics.length){
     relicSeed=(Math.imul(relicSeed,1664525)+1013904223)>>>0;
     const choiceIndex=relicSeed%availableRelics.length;
     relicChoices.push(availableRelics.splice(choiceIndex,1)[0]);
    }
    character.run.pendingRelicChoices=relicChoices.map(relic=>relic.id);character.run.pendingRelicDiscoveryFloor=stage;
    character.run.pendingRelicOffer=null;
    if(relicChoices.length)bossRelicOffer(character,stage);
    if(firstClear&&!relicChoices.length)relicEcho=grantEmptyBossEcho(character,stageData,stage);
   }
   const bossEvery=Math.max(1,Number(balance.map.boss_every)||10);
   if(completedBoss&&stage%bossEvery===0&&difficultyOf(character).checkpoints){
    character.run.snapshot={stage:character.progress.currentStage,hp:character.run.playerHp,silver:character.silver,deck:clone(checkpointDurableDeck(character)),relics:clone(character.relics||[]),gear:clone(character.gear||[]),createdAt:now()};
   }
   syncCheckpointSnapshot(character);
   return{...(summitNotices.length?{summitNotices}:{}),xp:gained.amount+(done?(clearAward?.amount||0):0),loot:clone(loot.concat(materials)),silver,autoEquipped:autoResult.equipped,...(pursuitReward?{pursuitReward:clone(pursuitReward)}:{}),stageComplete:done,encounterComplete,killedIndex:targetIndex,nextTargetIndex:done?null:stageData.targetIndex,progress:clone(character.progress),playerHp:character.run.playerHp,firstClear,...(bossFirstClear?{bossFirstClear}:{}),relicChoices:clone(relicChoices),...(relicEcho?{relicEcho}:{})};
  }
  function potionHealFraction(potion){const value=Number(potion?.healFraction);return Number.isFinite(value)&&value>0&&value<=1?value:balance.healing.potion_heal_fraction;}
  function selectedHealingPotion(character,stackId){return character.bag.find(item=>(!stackId||item.id===stackId)&&item.type==="healing_potion"&&item.quantity>0);}
  function potionHealAmount(characterId,stackId){const character=getChar(characterId),potion=selectedHealingPotion(character,stackId);if(!potion)throw new Error("Нет доступных лечебных зелий");return Math.round(maxHp(character)*potionHealFraction(potion));}
  function useHealingPotion(characterId,stackId){
   const character=getChar(characterId),stage=character.run.stage;
   if(character.run.autoReplayDeathPending)throw new Error("Сначала подтверди смерть персонажа");
   if(!stage)throw new Error("Лечебное зелье можно использовать только во время боя");
   if(stage.temporaryEncounterType==="tower"&&stage.endlessChallengeMode)throw new Error("В испытании Башни зелья запрещены");
   const currentStage=Math.max(1,Number(character.progress?.currentStage)||1);
   let lastPotionStage=character.run.lastPotionStage;
   // If death/checkpoint recovery moved the hero back below the saved potion floor,
   // discard the stale cooldown marker instead of locking potions until that floor is reached again.
   if(lastPotionStage!==null&&lastPotionStage!==undefined&&Number.isFinite(Number(lastPotionStage))&&currentStage<Number(lastPotionStage)){
    character.run.lastPotionStage=null;lastPotionStage=null;
   }
   if(lastPotionStage!==null&&lastPotionStage!==undefined&&Number.isFinite(Number(lastPotionStage))&&currentStage-Number(lastPotionStage)<5)throw new Error("Зелье можно использовать раз в 5 этажей. Подождите.");
   const targetIndex=stage.targetIndex??stage.enemyIndex;
   const noBossPotion=stage.temporaryEncounterType==="tower"?stage.temporaryBossNoPotion===true:runModifiers(character).some(modifier=>modifier.boss_no_potion);
   // The modifier covers the whole boss encounter, even when an add is selected
   // or the boss is already defeated but its summoned enemies are still alive.
   if(stage.mobs.some(mob=>mob?.type==="boss")&&noBossPotion)throw new Error("Ежедневный или сезонный модификатор запрещает зелья в битвах с боссами");
   if(!difficultyOf(character).potion_belt)throw new Error("В режиме «Хардкор» пояс с зельями отключён");
   stage.potionUsedTargets=stage.potionUsedTargets||[];
   if(stage.potionUsedTargets.includes(targetIndex))throw new Error("Лечебное зелье против этого врага уже использовано");
   const potion=selectedHealingPotion(character,stackId);
   if(!potion)throw new Error("Нет доступных лечебных зелий");
   potion.quantity--;stage.potionUsedTargets.push(targetIndex);stage.potionSlotUsed=true;
   const healFraction=potionHealFraction(potion);
   character.run.playerHp=Math.min(maxHp(character),character.run.playerHp+Math.round(maxHp(character)*healFraction));
   character.resource=Math.min(character.resourceMax,character.resource+(resourceConfig.regeneration?.potion||25));
   character.bag=character.bag.filter(item=>item.quantity!==0);
   character.run.lastPotionStage=currentStage;
   return character.run.playerHp;
  }
  function potionBeltSnapshot(characterId){
   const character=getChar(characterId),slots=balance.healing.potion_belt_slots;
   return Array.from({length:slots},(_,index)=>{const itemId=character.potionBelt?.[index]||null,stack=character.bag.find(item=>item.id===itemId&&item.type==="healing_potion"),available=stack?itemQuantity(stack):0;return{slot:index,itemId:available?itemId:null,available};});
  }
  function assignPotionBelt(characterId,slot,itemId){
   const character=getChar(characterId);
   if(!difficultyOf(character).potion_belt)throw new Error("В режиме «Хардкор» пояс с зельями отключён");
   if(!Number.isInteger(slot)||slot<0||slot>=balance.healing.potion_belt_slots)throw new Error("Неверная ячейка пояса с зельями");
   if(!character.bag.some(item=>item.id===itemId&&item.type==="healing_potion"&&itemQuantity(item)>0))throw new Error("Стопка лечебных зелий не найдена");
   character.potionBelt=character.potionBelt||Array(balance.healing.potion_belt_slots).fill(null);
   character.potionBelt[slot]=itemId;return clone(potionBeltSnapshot(characterId));
  }
  function usePotionBelt(characterId,slot){
   const character=getChar(characterId),entry=potionBeltSnapshot(characterId)[slot];
   if(!entry)throw new Error("Неверная ячейка пояса с зельями");
   if(!entry.itemId)throw new Error("Сначала назначь стопку зелий в эту ячейку пояса");
   if(!character.bag.some(item=>item.id===entry.itemId&&item.type==="healing_potion"&&item.quantity>0))throw new Error("В назначенной стопке не осталось зелий");
   return useHealingPotion(characterId,entry.itemId);
  }
  function setDifficulty(characterId,difficulty){
   const character=getChar(characterId),definition=balance.difficulty.modes[difficulty];
   if(!definition)throw new Error("Неизвестный уровень сложности");
   if(character.run.active||character.run.stage)throw new Error("Сложность можно менять только между забегами");
   character.difficulty=difficulty;character.run.lives=definition.lives;character.run.playerHp=maxHp(character);return difficulty;
  }
  function checkpointHeal(characterId){
   const character=getChar(characterId),checkpoint=character.progress.currentStage-1,nextStage=character.progress.currentStage;
   if(character.run.autoReplayDeathPending)throw new Error("Сначала подтверди смерть персонажа");
   if(character.run.stage)throw new Error("Лечение на контрольной точке недоступно во время боя");
   if(!difficultyOf(character).checkpoints)throw new Error("В режиме «Хардкор» контрольные точки отключены");
   if(!balance.map.checkpoints.includes(checkpoint))throw new Error("Лечение доступно только сразу после контрольной точки");
   if(character.run.healingPenaltyUntil>=nextStage)throw new Error("Штраф к опыту ещё действует");
   if(character.run.checkpointHeals>=balance.healing.max_checkpoint_heals_per_run)throw new Error("Лимит лечения на контрольной точке исчерпан");
   character.run.playerHp=Math.min(maxHp(character),character.run.playerHp+Math.round(maxHp(character)*balance.healing.checkpoint_heal_fraction));
   syncCheckpointSnapshot(character,{includeHealth:true});
   character.run.healingPenaltyFrom=checkpoint===balance.map.total_stages?0:nextStage;
   character.run.healingPenaltyUntil=checkpoint===balance.map.total_stages?0:nextStage+balance.healing.checkpoint_penalty_stages-1;
   character.run.checkpointHeals++;
   return{hp:character.run.playerHp,checkpoint,penaltyUntil:character.run.healingPenaltyUntil,remaining:Math.max(0,character.run.healingPenaltyUntil-nextStage+1)};
  }
  function speed2Allowed(characterId,stage){
   const character=getChar(characterId),target=stage||character.progress.currentStage;
   return target<=character.progress.highestEver&&character.progress.highestEver>0;
  }
  function setSpeed2(characterId,enabled,stage){
   const character=getChar(characterId);
   if(enabled&&!speed2Allowed(characterId,stage||character.run.stage?.stage))throw new Error("Ускорение ×2 доступно только на уже пройденных этажах");
   character.run.speed2=!!enabled;
   return character.run.speed2;
  }
  function combatIntervalMs(characterId){
   const character=getChar(characterId),base=balance.combat.attack_interval*1000;
   return character.run.speed2?base/balance.combat.speed_2x_multiplier:base;
  }
  function deathPreview(characterId){
   const character=getChar(characterId),difficulty=difficultyOf(character);
   const loss=Math.round(character.run.experience*difficulty.xp_loss_fraction);
   const levelAfter=levelForXp(Math.max(0,character.xp-loss));
   const lossWeights=balance.difficulty.item_loss_by_rarity||[];
   const eligible=character.bag.filter(item=>!item.bossLoot&&lossWeights.some(entry=>entry.rarity===item.rarity));
   return{experienceLoss:loss,levelsLost:Math.max(0,character.level-levelAfter),itemLossChance:eligible.length?difficulty.item_loss_chance:0,eligibleItems:eligible.length,projectedLevel:levelAfter,difficulty:character.difficulty||balance.difficulty.default,lives:character.run.lives||difficulty.lives};
  }
  function prepareRebirth(characterId){
   const c=getChar(characterId);
   if(typeof c.run.rebirthOffer!=="boolean")c.run.rebirthOffer=random()<0.5;
   return c.run.rebirthOffer;
  }
  function confirmDeath(characterId,gift){
   const c=getChar(characterId),offer=c.run.rebirthOffer;
   if(offer===true&&![0,1,2].includes(gift))throw new Error("Выбери один дар");
   if(offer!==true&&gift!=null)throw new Error("Дар недоступен");
   const result=resolveDeath(characterId,offer===false);
   if(typeof offer==="boolean"){
    delete c.run.rebirthOffer;
    delete c.run.expeditionMap;
    if(offer){
     const p=c.progression||(c.progression={});
     if(gift===0){c.silver=(Number(c.silver)||0)+250;syncCheckpointSilver(c);}
     if(gift===1)p.permanentXpBonus=(Number(p.permanentXpBonus)||0)+.1;
     if(gift===2)p.permanentAttackBonus=(Number(p.permanentAttackBonus)||0)+.05;
     p.reincarnationGift=["Монеты феникса","Осколок времени","Кровь титана"][gift];
    }
   }
   return result;
  }
  function resolveDeath(characterId,skipCheckpoint){
   const character=getChar(characterId),preview=deathPreview(characterId),difficulty=difficultyOf(character);
   const autoReplayDeath=!!character.run.autoReplayDeathPending||!!character.run.stage?.autoReplay&&!(Number(character.run.playerHp)>0);
   if(character.lastDeath?.autoReplay&&!autoReplayDeath&&Number(character.run.playerHp)>0)throw new Error("Смерть уже подтверждена");
   delete character.run.autoReplayDeathPending;
   const deathStage=Math.max(1,Number(character.run.stage?.stage||character.progress.currentStage)||1);
   const bossEvery=Math.max(1,Number(balance.map.boss_every)||10);
   let checkpoint=character.run.snapshot&&typeof character.run.snapshot==="object"?clone(character.run.snapshot):null;
   // Backfill a checkpoint for older saves that reached a boss before checkpoint snapshots were persisted.
   if(!checkpoint&&difficulty.checkpoints){
    const previousBossStage=Math.floor((deathStage-1)/bossEvery)*bossEvery;
    if(previousBossStage>0)checkpoint={stage:previousBossStage+1,hp:maxHp(character),silver:character.silver,deck:clone(checkpointDurableDeck(character)),relics:clone(character.relics||[]),gear:clone(character.gear||[]),createdAt:now(),legacyFallback:true};
   }
   const wasActive=!!character.run.active;
   if(!autoReplayDeath&&Number(character.run.playerHp)<=0&&Number.isInteger(character.run.stage?.stage))recordFriendRunGhost(character,character.run.stage.stage,"defeat");

   if(!autoReplayDeath){
    const partner=character.run.stage?.familiarV1;
    if(partner?.opened&&familiarById(partner.id)&&trailEligible(character)&&character.run.playerHp<=0){
     const rows=trailLedger(character).bonds??={},row=rows[partner.id]??={};
     row.life={...row.life,result:"loss"};
    }
    trailDeath(character);
   }
   const ghost=publishGhost(character,"death");
   character.xp=Math.max(0,character.xp-preview.experienceLoss);recalcLevel(character);
   const lossWeights=balance.difficulty.item_loss_by_rarity||[];
   const eligible=character.bag.filter(item=>!item.bossLoot&&lossWeights.some(entry=>entry.rarity===item.rarity));
   let lost=null;
   const lossChance=difficulty.item_loss_chance;
   if(eligible.length&&lossChance>0&&random()<lossChance){
    const entries=balance.difficulty.item_loss_by_rarity||[],weighted=eligible.map(item=>({item,weight:entries.find(x=>x.rarity===item.rarity)?.weight||0})).filter(x=>x.weight>0);
    if(weighted.length){
     const total=weighted.reduce((n,x)=>n+x.weight,0),roll=random()*total;let acc=0;
     const selected=weighted.find(x=>(acc+=x.weight)>roll)||weighted[weighted.length-1];
     lost=selected.item;character.bag=character.bag.filter(item=>item.id!==lost.id);
    }
   }
   const livesBefore=Math.max(1,Math.min(difficulty.lives,character.run.lives||difficulty.lives));
   const livesRemaining=livesBefore-1;
   character.lastDeath={...preview,...(autoReplayDeath?{autoReplay:true}:{}),itemLossChance:lossChance,lostItem:lost?lost.name:null,livesLost:1,livesRemaining,runEnded:false,ghostId:ghost.id};
   character.run.stage=null;character.run.experience=0;character.run.foundItemIds=[];
   character.run.healingPenaltyFrom=0;character.run.healingPenaltyUntil=0;character.run.checkpointHeals=0;character.run.speed2=false;
   if(checkpoint&&!skipCheckpoint){
    const checkpointStage=Math.max(1,Math.min(balance.map.total_stages,Number(checkpoint.stage)||1));
    character.progress.currentStage=checkpointStage;
    if(Array.isArray(checkpoint.relics))character.relics=clone(checkpoint.relics);
    if(Array.isArray(checkpoint.gear))character.gear=clone(checkpoint.gear);
    character.run.playerHp=Math.max(1,Math.min(maxHp(character),Number(checkpoint.hp)||maxHp(character)));
    character.silver=Math.max(0,Number(checkpoint.silver)||0);
    character.deck=Array.isArray(checkpoint.deck)?clone(checkpoint.deck):[];
    character.hand=[];character.discard=[];character.exhaustPile=[];character.cardDeckVersion=3;
    // Keep the last defeated-boss checkpoint until a later boss replaces it.
    character.run.snapshot=clone(checkpoint);
    character.run.lives=livesRemaining>0?livesRemaining:difficulty.lives;
    character.run.active=true;
    character.lastDeath={...character.lastDeath,livesRemaining:character.run.lives,runEnded:false,checkpointRestored:true,checkpointStage};
    return clone(character.lastDeath);
   }
   if(wasActive){character.stats.runs_completed=(character.stats.runs_completed||0)+1;recordWeeklyRun(character);}
   character.run.snapshot=null;character.run.active=false;character.run.lives=difficulty.lives;
   character.run.runModifierId=null;character.run.offeredModifierIds=null;character.run.starterCardChoices=[];
   character.run.dailyChallengeActive=false;character.run.dailyChallengeDate=null;
   character.progress.currentStage=1;
   character.deck=[];character.hand=[];character.discard=[];character.exhaustPile=[];character.cardDeckVersion=0;
   character.run.playerHp=maxHp(character);
   character.lastDeath={...character.lastDeath,livesRemaining:difficulty.lives,runEnded:true,checkpointRestored:false,checkpointStage:null};
   return clone(character.lastDeath);
  }
  function voluntaryRestart(characterId){
   const character=getChar(characterId);
   if(refugeNG?.isActive(character))throw new Error("Сначала явно заверши Новую игру+");
   if(character.run.autoReplayDeathPending)throw new Error("Сначала подтверди смерть персонажа");
   if(character.run.stage)throw new Error("Перезапуск доступен только между этажами");
   publishGhost(character,"restart");
   const difficulty=difficultyOf(character);
   if(character.run.active){character.stats.runs_completed=(character.stats.runs_completed||0)+1;recordWeeklyRun(character);}
   character.run.active=false;character.run.experience=0;character.run.foundItemIds=[];character.run.snapshot=null;character.run.starterCardChoices=[];character.run.runModifierId=null;character.run.offeredModifierIds=null;
   character.run.healingPenaltyFrom=0;character.run.healingPenaltyUntil=0;character.run.checkpointHeals=0;character.run.campStopsUsed=[];character.run.speed2=false;character.run.lives=difficulty.lives;
   character.progress.currentStage=balance.death.new_run_stage;character.run.playerHp=maxHp(character);
   return clone(character.progress);
  }
  function simulateAutoCardStage(character,stage,plan,stats){
   const allCards=[...(character.deck||[]),...(character.hand||[]),...(character.discard||[]),...(character.exhaustPile||[])],seen=new Set(),cards=[];
   for(const card of allCards)if(durableCombatCard(card)&&!seen.has(card)){seen.add(card);cards.push(card);}
   if(!cards.length){
    const make=(id,cost,effects,type)=>({id,name:id,type,cost,effects});
    cards.push(...Array.from({length:5},()=>make("strike",1,{damage:6},"attack")),
     ...Array.from({length:4},()=>make("defend",1,{block:5},"defense")),
     make("dash",0,{block:3,draw:1},"skill"));
   }
   const shuffle=list=>{const out=list.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
   const combatDepth=globalThis.TowerboundCombatDepth||(typeof module!=="undefined"&&module.exports?require("./combat-depth.js"):null);
   const comboApi=globalThis.TowerboundCombos||(typeof module!=="undefined"&&module.exports?require("./combat-combos.js"):null);
   const tacticsApi=globalThis.TowerboundTactics||(typeof module!=="undefined"&&module.exports?require("./combat-tactics.js"):null);
   const enemyCardApi=globalThis.TowerboundEnemyCards||(typeof module!=="undefined"&&module.exports?require("./enemy-cards.js"):null);
   let lastTactics=null,adaptiveChoices={},enemyCardChoices={};
   const generatedCatalog=globalThis.TowerboundCards?.database||globalThis.TowerboundCardExpansion?.cards||{};
   const generatedDefinition=id=>generatedCatalog[id]||allCards.find(item=>item.id===id);
   // All encounter upgrades and growth belong to physical copies, never the saved deck.
   const battleMods=new Map(),modFor=card=>{if(!battleMods.has(card))battleMods.set(card,{damage:0,block:0,upgraded:false});return battleMods.get(card);};
   const autoEffects=card=>{
    const mod=battleMods.get(card),source=(card?.isUpgraded||mod?.upgraded)?(card.upgradedEffects||generatedDefinition(card.id)?.upgradedEffects||card.effects||{}):(card?.effects||{}),e={...source};
    const damageKey=Number(e.damageAll)>0&&!["damage","damagePerEnergy","damagePerPoison","damagePerBleed","damageMissingHp","damagePerCardPlayed"].some(key=>Number(e[key])>0)?"damageAll":"damage";
    if(Number(e[damageKey])>0)e[damageKey]=Number(e[damageKey])+Math.max(0,Number(mod?.damage)||0)+(Number(card?.magicNumber)||0);
    if(Number(e.block)>0)e.block=Number(e.block)+Math.max(0,Number(mod?.block)||0)+(Number(card?.magicNumber)||0);
    return evolvedEffects(state.account,card,e);
   };
   const generationSpecs=card=>{
    const upgraded=(card.isUpgraded||battleMods.get(card)?.upgraded)&&!card.mutation?(card.upgradedGenerateCards||generatedDefinition(card.id)?.upgradedGenerateCards):null;
    return Array.isArray(upgraded)?upgraded:Array.isArray(card.generateCards)?card.generateCards:card.generate?[{id:card.generate,count:1}]:[];
   };
   const generationValue=(card,handSize)=>{
    let room=Math.max(0,10-handSize+1),value=0;
    for(const spec of generationSpecs(card)){const definition=generatedDefinition(spec.id),count=Math.min(room,5,Math.max(0,Math.floor(Number(spec.count)||0)));if(!definition||!count)continue;
     const e=definition.effects||{};value+=count*Math.max(0,(Number(e.damage)||0)+(Number(e.damageAll)||0)+(Number(e.block)||0)*.4+(Number(e.draw)||0)*2+(Number(e.energy)||0)*3);room-=count;
    }
    return value;
   };
   let history=[],usedCombos={},playerPoison=0,playerBleed=0,nextJammed=[];
   const isAttack=e=>["damage","damageAll","damagePerEnergy","damagePerPoison","damagePerBleed","damageMissingHp"].some(k=>Number(e?.[k])>0);
   const resourceSpent=new Set(),resourceProducer=card=>{const fx=autoEffects(card);return !isAttack(fx)&&((Number(fx.draw)||0)>0||(Number(fx.energy)||0)>0);};
   const healingBase=(effects,target)=>Math.max(0,Number(effects.heal)||0)+Math.max(0,Number(target?.bleed)||0)*Math.max(0,Number(effects.healPerBleed)||0);
   let battleStrength=0,battleDexterity=0;
   let draw=shuffle(cards),hand=[],discard=[],exhaust=[],synergyProcs=0,energy=Math.max(1,Math.min(6,Number(character.energy)||3)),hp=Math.max(1,Math.min(maxHp(character),Number(character.run.playerHp)||maxHp(character))),block=0,turns=0,cardsPlayed=0,cardDamage=0,statusDamage=0,blockGenerated=0,nextAttackDamage=0,spellPowerBonus=0,potionsUsed=0;
   const enemies=plan.mobs.map((mob,index)=>{const value=cardEnemyStats(character.id,stage,mob);return{...mob,index,hp:value.hp,maxHp:value.hp,damage:value.damage,alive:true,poison:0,bleed:0,burn:0,weak:0,vulnerable:0,guardCharges:0,turnsTaken:0,shield:0};});
   const drawCards=count=>{let drawn=0;for(let n=0;n<count;n++){if(hand.length>=10)break;if(!draw.length&&discard.length){const eligible=[],held=[];for(const card of discard)(resourceSpent.has(card)?held:eligible).push(card);draw=shuffle(eligible);discard=held;}if(!draw.length)break;hand.push(draw.shift());drawn++;}return drawn;};
   const damage=(target,raw,type,ignoreArmor)=>{if(!target?.alive||target.hp<=0)return 0;let value=Math.max(0,Math.round(raw*damageTypeMultiplier(target,type||"physical")*(target.vulnerable>0?1.5:1)));if(!ignoreArmor&&target.role==="tank"&&target.guardCharges>0){value=Math.round(value*(1-(balance.mobs.roles.tank.shield_fraction||.1)));target.guardCharges--;}if(target.type==="boss")value=capBossDamage(target,value,0);if(Number(target.shield)>0){const absorbed=Math.min(value,Number(target.shield));target.shield-=absorbed;value-=absorbed;}const dealt=Math.min(target.hp,value);target.hp=Math.max(0,target.hp-value);if(target.hp<=0)target.alive=false;if(dealt>0){if(target.role==="healer")target.provoked=true;character.run.playerHp=hp;applyVampirism(character.id,dealt);hp=character.run.playerHp;}return dealt;};
   const alive=()=>enemies.filter(enemy=>enemy.alive&&enemy.hp>0);
   const chooseTarget=()=>alive().sort((a,b)=>a.type==="boss"?-1:b.type==="boss"?1:combatDepth?combatDepth.autoTargetScore(a)-combatDepth.autoTargetScore(b):a.hp/a.maxHp-b.hp/b.maxHp)[0]||null;
   const comboFor=(card,target,cost)=>{const e=autoEffects(card),kind=isAttack(e)?"attack":Number(e.block)>0?"defense":"skill";const branch=typeof character.branch==="object"?character.branch?.id||character.branch?.branchId:character.branch;return {kind,combo:comboApi?.evaluate({classId:character.classId,activeElement:character.element||"fire",uniqueItemTactics:stats.uniqueItemTactics,branch,kind,history,used:usedCombos,target,intent:enemyCardChoices[target.index]||adaptiveChoices[target.index],others:alive().filter(x=>x!==target).length,anyPoisoned:alive().some(x=>Number(x.poison)>0),hp,maxHp:maxHp(character),playerBlock:block,cardBlock:Number(e.block)||0,cardHeal:healingBase(e,target),cardPoison:Number(e.poison)||0,...comboApi.cardContext?.(card,e,cost)})};};
   const playScore=(card,target,freeCardAvailable,playedThisTurn)=>{const e=autoEffects(card),cost=freeCardAvailable&&!(card.isXCost||card.costX)?0:(card.isXCost||card.costX)?energy:Math.max(0,Number(card.cost)||0),expectedIncoming=alive().reduce((sum,enemy)=>sum+Math.max(1,Math.round(enemy.damage*mitigationMultiplier(stats.defense,stage))),0),attackCards=hand.filter(item=>item.type==="attack"||Number(item.effects?.damage)>0||Number(item.effects?.damageAll)>0).length,magicCards=hand.filter(item=>["fire","ice","dark","lightning","water","earth","arcane"].includes(String(item.effects?.damageType||item.damageType||"").toLowerCase())).length;let score=((Number(e.damage)||0)+(Number(e.damageAll)||0)*Math.max(1,alive().length))+(Number(e.damagePerEnergy)||0)*((card.isXCost||card.costX)?energy:0)+(Number(e.damagePerPoison)||0)*(target?.poison||0)+(Number(e.damagePerBleed)||0)*(target?.bleed||0)+(Number(e.damageMissingHp)||0)*Math.max(0,maxHp(character)-hp)+(Number(e.damagePerCardPlayed)||0)*playedThisTurn;score*=Math.max(1,Number(e.hits)||1)*Math.max(.1,stats.damageMultiplier||1)*(1+Math.max(0,Number(stats.attack)||0)/100);score+=Math.max(0,Number(e.poison)||0)*3+Math.max(0,Number(e.bleed)||0)*2.5+Math.max(0,Number(e.burn)||0)*2.5+Math.max(0,Number(e.vulnerable)||0)*Math.max(2,target?.hp*.035||2)+Math.max(0,Number(e.weak)||0)*expectedIncoming*.12;const blockNeed=Math.max(0,expectedIncoming-block),usefulBlock=Math.min(cardBlockAmount(character,e.block,stats),blockNeed);score+=usefulBlock*(hp<maxHp(character)*.35?1.2:hp<maxHp(character)*.7?.8:.25);score+=Math.min(cardHealAmount(character,healingBase(e,target)),Math.max(0,maxHp(character)-hp))*(hp<maxHp(character)*.85?1.7:0);score+=Math.max(0,Number(e.draw)||0)*(hand.length<3?3:1.5)+Math.max(0,Number(e.energy)||0)*5;score+=Math.max(0,Number(e.nextAttackDamage)||0)*(attackCards?2.5:0);score+=Math.max(0,Number(e.fury)||0)*(character.classId==="destroyer"?9:0);score+=Math.max(0,Number(e.spellPower)||0)*(magicCards?2.5:0);score+=Math.max(0,Number(e.totem)||0)*(character.classId==="shaman"?4:0);score+=Math.max(0,Number(e.stun)||0)*expectedIncoming*.35;const otherHand=hand.filter(item=>item!==card&&!["curse","status"].includes(item.type)),scale=Math.max(.1,stats.damageMultiplier||1)*(1+Math.max(0,Number(stats.attack)||0)/100);
    if(e.buffHand)for(const item of otherHand){const current=autoEffects(item);if(Number(current.damage)>0||Number(current.damageAll)>0)score+=Math.max(0,Number(e.buffHand.damage)||0)*scale*2;if(Number(current.block)>0)score+=Math.max(0,Number(e.buffHand.block)||0)*2;}
    if(Number(e.upgradeHand)>0){const gains=otherHand.filter(item=>!item.isUpgraded&&!battleMods.get(item)?.upgraded&&item.upgradedEffects).map(item=>{const before=autoEffects(item),after=item.upgradedEffects;return Math.max(0,Number(after.damage||0)-Number(before.damage||0))*scale*2+Math.max(0,Number(after.block||0)-Number(before.block||0))*2+Math.max(0,Number(after.heal||0)-Number(before.heal||0))*2+Math.max(0,Number(after.energy||0)-Number(before.energy||0))*5+Math.max(0,Number(after.draw||0)-Number(before.draw||0))*2;});score+=gains.sort((a,b)=>b-a).slice(0,Math.floor(Number(e.upgradeHand))).reduce((a,v)=>a+v,0);}
    score+=generationValue(card,hand.length)*Math.max(.1,stats.damageMultiplier||1)*(1+Math.max(0,Number(stats.attack)||0)/100);return{score,cost};};
   const tryAutoPotion=()=>{
    if(hp>maxHp(character)*.38||!difficultyOf(character).potion_belt)return false;
    const last=character.run.lastPotionStage;
    if(last!==null&&last!==undefined&&Number.isFinite(Number(last))&&stage-Number(last)<5)return false;
    const potion=character.bag.find(item=>item.type==="healing_potion"&&Number(item.quantity)>0);
    if(!potion)return false;
    potion.quantity--;if(potion.quantity<=0)character.bag=character.bag.filter(item=>item.id!==potion.id);
    hp=Math.min(maxHp(character),hp+Math.round(maxHp(character)*potionHealFraction(potion)));
    character.run.lastPotionStage=stage;potionsUsed++;return true;
   };
   drawCards(Math.max(5,Number(character.cardDrawPerTurn)||5));
   while(turns<120&&hp>0&&alive().length){
    turns++;history=[];usedCombos={};tryAutoPotion();
    adaptiveChoices=!character.run.dailyChallengeActive?(tacticsApi?.planAdaptiveMobs?.({stage,enemies,history:lastTactics})||{}):{};
    for(const enemy of alive()){const decision=adaptiveChoices[enemy.index];if(decision)enemy.adaptiveLastPlannedTurn=decision.turn;}
    enemyCardChoices={};
    if(enemyCardApi&&!character.run.dailyChallengeActive&&!character.run.stage?.temporaryEncounterType)for(const enemy of alive()){
     const turn=enemy.turnsTaken+1,adaptive=adaptiveChoices[enemy.index];
     const ally=enemy.role==="healer"&&!enemy.provoked&&turn%2===0?alive().filter(other=>other!==enemy&&other.hp<other.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]:null;
     const base=adaptive||{turn,type:enemy.role==="poison"?"poison":enemy.role==="bleed"?"bleed":enemy.role==="saboteur"?"sabotage":enemy.role==="tank"&&turn%3===0?"defend":ally?"heal":"attack",...(ally?{targetIndex:ally.index}:{}),...(enemy.role==="saboteur"?{cardId:random()<.5?"curse_wound":"status_slime"}:{})};
     enemyCardChoices[enemy.index]=enemyCardApi.plan(enemy,stage,base,enemyCardApi.isMirror(enemy)?cards:null);
    }
    if(character.classId==="shaman")character.totem=Math.min(3,(Number(character.totem)||0)+1);
    let freeCardAvailable=character.classId==="shaman"&&Number(character.totem)>=3,playedThisTurn=0;
    while(playedThisTurn<20&&hp>0&&alive().length){
     const target=chooseTarget();if(!target)break;
     const candidates=hand.map((card,index)=>{const score=playScore(card,target,freeCardAvailable,playedThisTurn),combo=comboFor(card,target,score.cost).combo;return {card,index,...score,score:(score.score*(1+(Number(combo?.damageBonus)||0))+(Number(combo?.energy)||0)*5+(Number(combo?.draw)||0)*3+((Number(combo?.blockBonus)||0)-(Number(combo?.blockCost)||0))*.4+(combo?.interrupt?target.damage:0))/Math.max(.48,score.cost)};})
      .filter(item=>!autoEffects(item.card).unplayable&&!["curse","status"].includes(item.card.type)&&item.cost<=energy&&!(character.classId==="duelist"&&(item.card.finisher||autoEffects(item.card).finisher)&&Number(character.charges||0)<3))
      .sort((a,b)=>b.score-a.score);
     // Avoid wasting the remaining energy on a single expensive card when a setup can precede it.
     const best=candidates[0];if(!best||best.score<=0)break;
     const card=hand.splice(best.index,1)[0],effects=autoEffects(card),resolvedCombo=comboFor(card,target,best.cost),combo=resolvedCombo.combo,xCost=!!(card.isXCost||card.costX),spent=best.cost;
     if(freeCardAvailable&&!xCost&&Number(card.cost)>0){character.totem=Math.max(0,Number(character.totem)-3);freeCardAvailable=false;}else energy=Math.max(0,energy-best.cost);cardsPlayed++;playedThisTurn++;
     if(resourceProducer(card))resourceSpent.add(card);if(card.exhaust||card.upgradedExhaust||!durableCombatCard(card))exhaust.push(card);else discard.push(card);
     history.push(resolvedCombo.kind);if(combo?.list?.length){for(const key of combo.once)usedCombos[key]=true;synergyProcs++;}
     const attack=isAttack(effects);
     const isMagic=!!(card.id==="elemental_storm"||effects.magic||card.magic||card.type==="spell"||["fire","ice","dark","lightning","water","earth","arcane"].includes(String(effects.damageType||card.damageType||"").toLowerCase()));
     let classFlat=character.classId==="destroyer"?Math.max(0,Number(character.rage)||0):0,classMultiplier=1;
     if(character.classId==="bishop"&&attack){classFlat+=Math.max(0,Number(character.faith)||0)*bishopFaithDamagePerPoint(character,stage);character.faith=0;}
     if(character.classId==="assassin"&&attack&&Number(character.combo)>0){classMultiplier*=1+Math.min(3,Number(character.combo)||0)*.5;character.combo=0;}
     const finisher=!!(card.finisher||effects.finisher||(card.tags||[]).includes("finisher"));
     if(character.classId==="duelist"&&attack&&finisher&&Number(character.charges)>=3){classMultiplier*=3;character.charges-=3;}
     if(character.classId==="elemental"&&isMagic&&Number(character.magicCharge)>0){classMultiplier*=1+Math.min(10,Number(character.magicCharge)||0)*.1;character.magicCharge=0;}
     const dynamic=(Number(effects.damagePerPoison)||0)*(target.poison||0)+(Number(effects.damagePerBleed)||0)*(target.bleed||0)+(Number(effects.damageMissingHp)||0)*Math.max(0,maxHp(character)-hp)/Math.max(1,(1+Math.max(0,Number(stats.attack)||0)/100)*Math.max(.1,Number(stats.damageMultiplier)||1));
     const sharedFlat=(Number(effects.bonusDamageIfBlock)>0&&block>0?Number(effects.bonusDamageIfBlock):0)+(Number(effects.damageFlat)||0),areaBase=Number(effects.damageAll)>0?Number(effects.damageAll)+sharedFlat:0,primaryBase=(Number(effects.damage)||0)+(xCost?(Number(effects.damagePerEnergy)||0)*spent:0)+dynamic+(Number(effects.damagePerCardPlayed)||0)*Math.max(0,playedThisTurn-1),singleBase=primaryBase>0||!areaBase&&sharedFlat>0?primaryBase+sharedFlat:0;
     // Keep simulated auto-battles in parity with the live card UI: specialization set bonuses
     // only amplify cards explicitly tagged for the active branch.
     const specializationCard=!!character.branch&&(card.branchId===character.branch||card.specializationId===character.branch);
     const specializationDamage=specializationCard?Math.max(0,Number(stats.specializationDamage)||0):0;
     const specializationPower=specializationCard?Math.max(0,Number(stats.specializationPower)||0):0;
     // The live card resolver adds weapon refinement to every actual attack,
     // treats spell power/magic equipment as percentage scaling, and honors
     // guild magic buffs. Auto replay previously silently dropped these stats
     // (and incorrectly treated spell power as flat base damage).
     const weaponRefine=Math.max(0,Number((character.gear||[]).find(item=>item&&(item.slot==="weapon"||item.slot===0))?.refine)||0),spellPower=isMagic?Math.max(0,Number(spellPowerBonus)||0):0,magicEquipment=isMagic&&!character.run.dailyChallengeActive?Math.max(0,Number(stats.magicDamage)||0):0,guildMagic=isMagic?1+Math.max(0,Number(character.guildBuffs?.magic_attack)||0)*.02:1;
     const rawFor=base=>attack&&base>0?Math.max(0,Math.round((base+classFlat+battleStrength+nextAttackDamage+weaponRefine*2)*(1+(Math.max(0,Number(stats.attack)||0)+spellPower+magicEquipment)/100)*Math.max(.1,Number(stats.damageMultiplier)||1)*(1+specializationDamage)*(1+specializationPower)*classMultiplier*guildMagic)):0,comboScale=1+(Number(combo?.damageBonus)||0),singleRaw=Math.round(rawFor(singleBase)*comboScale),areaRaw=rawFor(areaBase);if(attack)nextAttackDamage=0;
     if(combo?.interrupt&&target.alive)target.stun=1;

     const type=effects.damageType||card.damageType||"physical";
     if(singleRaw>0)cardDamage+=damage(target,singleRaw,type,!!effects.ignoreArmor);
     if(areaRaw>0){for(const enemy of alive())cardDamage+=damage(enemy,enemy===target?Math.round(areaRaw*comboScale):areaRaw,type,!!effects.ignoreArmor);}
     const hits=Math.max(1,Math.floor(Number(effects.hits)||1));if(hits>1&&singleRaw>0)for(let n=1;n<hits&&target.alive;n++)cardDamage+=damage(target,singleRaw,type,!!effects.ignoreArmor);
     for(const key of combo?.consume||[])if(target)target[key]=0;
     if(attack){
      if(character.classId==="assassin"){character.autoAssassinAttacks=(Number(character.autoAssassinAttacks)||0)+1;if(character.autoAssassinAttacks>=3){character.combo=Math.min(3,(Number(character.combo)||0)+1);character.autoAssassinAttacks=0;synergyProcs++;}}
      if(character.classId==="duelist")character.charges=Math.min(5,(Number(character.charges)||0)+1);
     }
     if(character.classId==="destroyer"&&attack)character.rage=Math.min(10,(Number(character.rage)||0)+1);if(Number(effects.fury)>0&&character.classId==="destroyer")character.rage=Math.min(10,(Number(character.rage)||0)+Number(effects.fury));if(Number(effects.spellPower)>0)spellPowerBonus+=Number(effects.spellPower);if(Number(effects.nextAttackDamage)>0)nextAttackDamage+=Math.round(Number(effects.nextAttackDamage)*(1+specializationPower));synergyProcs++;
     if(character.classId==="bishop"&&healingBase(effects,target)>0)character.faith=Math.min(5,(Number(character.faith)||0)+1);
     if(character.classId==="elemental"&&isMagic&&!Number(effects.damagePerEnergy))character.magicCharge=Math.min(10,(Number(character.magicCharge)||0)+1);
     const cardElement=String(effects.element||effects.damageType||card.damageType||"");if(character.classId==="dragonkin"&&["fire","ice","dark","lightning","water","earth"].includes(cardElement)&&cardElement!==String(character.element||"fire")){character.element=cardElement;const shiftBlock=Math.max(5,Math.round(cardBlockAmount(character,5,stats)));block+=shiftBlock;blockGenerated+=shiftBlock;}
     if(character.classId==="shaman"&&Number(effects.totem)>0)character.totem=Math.min(3,(Number(character.totem)||0)+Number(effects.totem));
     const healBase=healingBase(effects,target),targets=Number(effects.damageAll)>0?alive():[target];
     for(const enemy of targets)for(const key of ["poison","bleed","burn","weak","vulnerable"])if(Number(effects[key])>0)enemy[key]=Math.max(0,Number(enemy[key])||0)+Math.floor(Number(effects[key]));
     if(Number(effects.conditionalBleed)>0&&target.poison>0)target.bleed+=Number(effects.conditionalBleed);
     if(Number(effects.stun)>0)target.stun=Math.max(Number(target.stun)||0,Number(effects.stun));
     if(Number(effects.strength)>0)battleStrength+=Math.floor(Number(effects.strength));if(Number(effects.dexterity)>0)battleDexterity+=Math.floor(Number(effects.dexterity));
     if(Number(combo?.blockCost)>0)block=comboApi.spendBlock(block,combo);
     if(Number(effects.block)>0||Number(combo?.blockBonus)>0){const value=Math.max(0,Math.round(cardBlockAmount(character,(Number(effects.block)||0)+battleDexterity,stats)*(1+specializationPower)+cardBlockAmount(character,combo?.blockBonus,stats)));block+=value;blockGenerated+=value;}
     if(healBase>0){const heal=Math.max(1,Math.round(cardHealAmount(character,healBase)*(1+specializationPower)));if(combo?.overhealToBlock){const extra=Math.max(0,hp+heal-maxHp(character));block+=extra;blockGenerated+=extra;}hp=Math.min(maxHp(character),hp+heal);}
     if(combo){if(target.alive)for(const [key,value] of Object.entries(combo.add||{}))target[key]=(Number(target[key])||0)+value;
      for(const spread of combo.spreads||[])for(const enemy of alive()){if(spread.onlyPoisoned?!(Number(enemy.poison)>0):enemy===target)continue;enemy[spread.key]=(Number(enemy[spread.key])||0)+spread.amount;}
      if(combo.healPercent>0)hp=Math.min(maxHp(character),hp+Math.max(1,Math.round(maxHp(character)*combo.healPercent)));
      energy=Math.min(5,energy+(Number(combo.energy)||0)+(target.hp<=0?(Number(combo.onKillEnergy)||0):0));if(combo.draw>0)drawCards(combo.draw);
     }
     if(Number(effects.energy)>0)energy=Math.min(5,energy+Math.floor(Number(effects.energy)));
     if(Number(effects.draw)>0)drawCards(effects.draw);if(effects.statuses&&typeof effects.statuses==="object")for(const enemy of targets)for(const [key,value] of Object.entries(effects.statuses))if(["poison","bleed","burn","weak","vulnerable"].includes(key)&&Number(value)>0)enemy[key]=(Number(enemy[key])||0)+Math.floor(Number(value));
     if(Number(effects.growDamage)>0)modFor(card).damage+=Number(effects.growDamage);
     if(Number(effects.growBlock)>0)modFor(card).block+=Number(effects.growBlock);
     const buffTargets=hand.filter(item=>item!==card&&!["curse","status"].includes(item.type));
     if(effects.buffHand)for(const item of buffTargets){const mod=modFor(item);mod.damage+=Math.max(0,Number(effects.buffHand.damage)||0);mod.block+=Math.max(0,Number(effects.buffHand.block)||0);}
     if(Number(effects.upgradeHand)>0){const pool=buffTargets.filter(item=>!item.isUpgraded&&!battleMods.get(item)?.upgraded&&item.upgradedEffects);for(let n=0;pool.length&&n<Math.floor(Number(effects.upgradeHand));n++){const item=pool.splice(Math.floor(random()*pool.length),1)[0];modFor(item).upgraded=true;}}
     const generators=generationSpecs(card);
     for(const spec of generators)for(let n=0;n<Math.min(5,Math.max(0,Math.floor(Number(spec.count)||0)));n++)if([...draw,...hand,...discard].filter(item=>item.battleGenerated).length<6){const definition=generatedDefinition(spec.id);if(definition)(hand.length<10?hand:discard).push({...clone(definition),autoTemporary:true,battleGenerated:true});}
     if(hp<=0)break;
    }
    if(!alive().length||hp<=0)break;
    lastTactics=tacticsApi?.observePlayerTactics?.(history,block)||null;
    // End-of-turn damage-over-time happens before enemy initiative, matching the card battle.
    for(const enemy of alive()){
     const burn=Math.max(0,Number(enemy.burn)||0),shieldBurn=Math.min(Math.max(0,Number(enemy.shield)||0),burn);enemy.shield=Math.max(0,(Number(enemy.shield)||0)-shieldBurn);
     const tick=(Number(enemy.poison)||0)+(Number(enemy.bleed)||0)+burn-shieldBurn;
     if(tick>0){const dealt=Math.min(enemy.hp,tick);enemy.hp-=dealt;statusDamage+=dealt;if(enemy.hp<=0)enemy.alive=false;}
     enemy.poison=Math.max(0,(Number(enemy.poison)||0)-1);enemy.bleed=Math.max(0,(Number(enemy.bleed)||0)-1);enemy.burn=0;
    }
    if(!alive().length)break;
    for(const enemy of alive()){
     enemy.turnsTaken++;
     const decay=()=>{enemy.weak=Math.max(0,(Number(enemy.weak)||0)-1);enemy.vulnerable=Math.max(0,(Number(enemy.vulnerable)||0)-1);};
     if(Number(enemy.stun)>0){enemy.stun--;decay();continue;}
     const planned=enemyCardChoices[enemy.index]||(adaptiveChoices[enemy.index]?.turn===enemy.turnsTaken?adaptiveChoices[enemy.index]:null);
     if(planned?.enemyCardId&&!enemyCardApi.accept(enemy,planned)){decay();continue;}
     if(planned?.enemyMirrorCard&&planned.type==="boss_guard"){enemy.shield=Math.max(0,Number(enemy.shield)||0)+Math.max(1,Math.round(enemy.maxHp*.1));decay();continue;}
     if(planned?.type==="heal"&&!planned.adaptive){const ally=alive().find(x=>x.index===planned.targetIndex&&x.hp<x.maxHp);if(ally&&!enemy.provoked)ally.hp=Math.min(ally.maxHp,ally.hp+Math.round(ally.maxHp*.2));enemy.provoked=false;decay();continue;}
     if(planned&&["heal","shield_ally","adaptive_brace","adaptive_cleanse"].includes(planned.type)){
      const {target,amount}=tacticsApi.adaptiveSupport(planned,enemy,enemies);
      if(target&&amount>0){if(planned.type==="heal")target.hp=Math.min(target.maxHp,target.hp+amount);else if(planned.type==="adaptive_cleanse")target[planned.status]=Math.max(0,(Number(target[planned.status])||0)-amount);else target.shield=(Number(target.shield)||0)+amount;}
      if(planned.type==="heal")enemy.provoked=false;decay();continue;
     }
     if(!planned&&enemy.role==="healer"&&!enemy.provoked&&enemy.turnsTaken%2===0){const ally=alive().filter(other=>other.index!==enemy.index&&other.hp<other.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];if(ally){ally.hp=Math.min(ally.maxHp,ally.hp+Math.round(ally.maxHp*.2));enemy.weak=Math.max(0,(Number(enemy.weak)||0)-1);enemy.vulnerable=Math.max(0,(Number(enemy.vulnerable)||0)-1);continue;}}
     if(planned?.type==="sabotage"||enemy.role==="saboteur"&&!planned?.enemyCardId){
      nextJammed.push({id:planned?.cardId||(random()<.5?"curse_wound":"status_slime"),type:"status",cost:0,effects:{unplayable:true},autoTemporary:true});enemy.weak=Math.max(0,(Number(enemy.weak)||0)-1);enemy.vulnerable=Math.max(0,(Number(enemy.vulnerable)||0)-1);continue;
     }
     if(enemy.role==="tank"&&enemy.turnsTaken%3===0)enemy.guardCharges=Math.max(1,enemy.guardCharges||0);
     const statusRules=balance.combat.turn_based?.status_damage||{};
     if(enemy.role==="healer")enemy.provoked=false;
     if(planned?.type==="poison"||enemy.role==="poison"&&!planned)playerPoison=Math.min(Math.max(1,Number(statusRules.poison_max_stacks)||4),playerPoison+1);
     if(planned?.type==="bleed"||enemy.role==="bleed"&&!planned)playerBleed=Math.min(Math.max(1,Number(statusRules.bleed_max_stacks)||3),playerBleed+1);
     const raw=Math.max(1,Math.round(enemy.damage*(enemy.weak>0?.75:1)*(tacticsApi?.adaptiveDamageMultiplier?.(planned)||1)*(enemyCardApi?.damageMultiplier(enemy,planned?.type)||1))),mitigation=mitigationMultiplier(stats.defense,stage);
     let incoming=combatDepth?combatDepth.autoIncoming(raw,mitigation,stats.damageReduction):Math.max(0,Math.round(raw*mitigation*(1-Math.min(.75,Math.max(0,Number(stats.damageReduction)||0)))));
     const routed=tacticsApi?.resolveAdaptiveBlock?.(incoming,block,planned)||{block:Math.max(0,block-incoming),incoming:Math.max(0,incoming-block)};block=routed.block;incoming=routed.incoming;
     hp=Math.max(0,hp-incoming);
     if(planned?.type==="boss_double"&&hp>0){const secondRaw=Math.max(1,Math.round(raw*.6));let second=combatDepth?combatDepth.autoIncoming(secondRaw,mitigation,stats.damageReduction):Math.round(secondRaw*mitigation*(1-Math.min(.75,Math.max(0,Number(stats.damageReduction)||0))));const absorbed=Math.min(block,second);block-=absorbed;hp=Math.max(0,hp-(second-absorbed));}
     enemy.weak=Math.max(0,(Number(enemy.weak)||0)-1);enemy.vulnerable=Math.max(0,(Number(enemy.vulnerable)||0)-1);
     if(hp<=0)break;
    }
    const statusTick=playerStatusDamage(character,stage,playerPoison,playerBleed).tick;
    hp=Math.max(0,hp-statusTick);playerPoison=Math.max(0,playerPoison-1);playerBleed=Math.max(0,playerBleed-1);
    energy=Math.max(1,Math.min(6,Number(character.energy)||3))+(energy>=1?1:0);block=0;character.run.playerHp=hp;resourceSpent.clear();
    for(const card of hand)if(!card.retain){if(card.ethereal)exhaust.push(card);else discard.push(card);}
    hand=hand.filter(card=>card.retain);
    hand.push(...nextJammed.slice(0,Math.max(0,10-hand.length)));nextJammed=[];
    drawCards(Math.max(0,5-hand.length));
   }
   character.run.playerHp=hp;
   // Preserve deck composition and upgrades after the simulated fight; the next stage reshuffles every pile.
   character.deck=[...draw,...hand,...discard,...exhaust].filter(durableCombatCard);
   character.hand=[];character.discard=[];character.exhaustPile=[];
   return{won:alive().length===0&&hp>0,turns,cardsPlayed,cardDamage,statusDamage,blockGenerated,synergyProcs,potionsUsed,hpPct:hp/Math.max(1,maxHp(character))*100};
  }
  function autoBattle(characterId,options){
   options=options||{};
   const character=getChar(characterId),limit=Math.min(options.maxStages||balance.auto_battle.default_max_stages,balance.auto_battle.default_max_stages);
   if(character.run.autoReplayDeathPending||character.run.active&&!(Number(character.run.playerHp)>0))throw new Error("Сначала подтверди смерть персонажа");
   if(character.run.stage)throw new Error("Автобой нельзя включить во время ручного боя");
   if(!difficultyOf(character).auto_battle)throw new Error("В режиме «Хардкор» автобой отключён");
   if(!character.run.runModifierId){const offered=runModifierOptions(character.id);if(offered.length)character.run.runModifierId=offered[0].id;}
   const ceiling=character.progress.highestEver-balance.auto_battle.highest_ever_offset;
   const result={cleared:0,xp:0,stopped:null,cardsPlayed:0,cardDamage:0,statusDamage:0,blockGenerated:0,synergyProcs:0,potionsUsed:0,turns:0,failedStage:null};
   if(ceiling<character.progress.currentStage){result.stopped="Нет ранее пройденных этапов для авто-боя";return result;}
   beginRun(character);
   while(result.cleared<limit&&character.progress.currentStage<=ceiling){
    const stage=character.progress.currentStage,plan=stagePlan(character,stage);
    if(plan.boss){result.stopped="Босс требует ручного боя";break;}
    const stats=getCombatStats(character),fight=simulateAutoCardStage(character,stage,plan,stats);
    result.cardsPlayed+=fight.cardsPlayed;result.cardDamage+=fight.cardDamage;result.statusDamage+=fight.statusDamage;result.blockGenerated+=fight.blockGenerated;result.synergyProcs+=fight.synergyProcs;result.potionsUsed+=fight.potionsUsed;result.turns+=fight.turns;
    if(!fight.won){if(!(Number(character.run.playerHp)>0))character.run.autoReplayDeathPending=true;result.failedStage=stage;result.stopped="Авто-бой остановлен: колода не справилась с этапом "+stage;break;}
    let stageXp=0;
    for(const enemy of plan.mobs)stageXp+=enemyXp(enemy,stage)*xpMultiplier(character,stage,{auto:true});
    const clear=balance.xp_curve.stage_clear_xp;
    stageXp+=(clear.base+stage*clear.per_stage)*xpMultiplier(character,stage,{auto:true});
    const gained=awardXp(character,stageXp);result.xp+=gained.amount;result.cleared++;
    character.stats.kills=(character.stats.kills||0)+plan.mobs.length;
    character.progress.highestEver=Math.max(character.progress.highestEver,stage);character.progress.currentStage=stage+1;
    if(difficultyOf(character).checkpoints&&balance.map.checkpoints.includes(stage)&&!character.progress.checkpoints.includes(stage))character.progress.checkpoints.push(stage);
   }
   if(!result.stopped)result.stopped="Достигнут лимит авто-боя";
   return result;
  }
    function mergeStones(characterId,stoneType,level){
   const character=getChar(characterId),count=balance.equipment.stone_merge_count,targetLevel=Number(level)||1;
   if(targetLevel>=balance.equipment.stone_max_level)throw new Error("Достигнут максимальный уровень камня усиления");
   const keyOf=value=>{if(value==null)return "";if(typeof value!=="object")return String(value);return String(value.id||[value.class_id||value.classId||"",value.branch_id||value.branchId||"",value.slot||""].join("|"));};
   const typeKey=keyOf(stoneType);
   const stones=character.bag.filter(item=>item.type==="enhancement_stone"&&item.locked!==true&&itemQuantity(item)>0&&(Number(item.level)||1)===targetLevel&&keyOf(item.stoneType)===typeKey);
   const total=stones.reduce((sum,item)=>sum+itemQuantity(item),0);
   if(total<count)throw new Error("Недостаточно подходящих камней усиления");
   let remaining=count;
   for(const stone of stones){
    if(remaining<=0)break;
    const quantity=itemQuantity(stone),used=Math.min(remaining,quantity);
    remaining-=used;consumeBagQuantity(character,stone,used);
   }
   const result={id:id(),type:"enhancement_stone",stoneType:clone(stones[0].stoneType||stoneType),level:targetLevel+1};
   character.bag.push(result);return clone(result);
  }
  function craftStone(characterId,stoneType){
   const character=getChar(characterId),recipe=balance.materials.stone_crafting,cost=recipe.materials_per_level_1;
   if(!stoneType||stoneType.class_id!==character.classId||stoneType.branch_id!==character.branch)throw new Error("Выбери камень для текущей специализации класса");
   let remaining=cost;const stacks=character.bag.filter(item=>item.type==="craft_material"&&(item.quantity||0)>0);
   if(stacks.reduce((sum,item)=>sum+item.quantity,0)<cost)throw new Error("Недостаточно материалов для создания предмета");
   for(const stack of stacks){if(!remaining)break;const used=Math.min(remaining,stack.quantity);stack.quantity-=used;remaining-=used;}
   character.bag=character.bag.filter(item=>item.type!=="craft_material"||item.quantity>0);
   const stone={id:id(),type:"enhancement_stone",stoneType:clone(stoneType),level:1};character.bag.push(stone);character.stats.materials_crafted=(character.stats.materials_crafted||0)+1;recordArtisanCraft(character,stone,cost,remaining);return clone(stone);
  }
  function addSocket(characterId,itemId){
   const character=getChar(characterId),item=character.gear.find(entry=>entry&&entry.id===itemId)||character.bag.find(entry=>entry&&entry.id===itemId);
   if(!item)throw new Error("Предмет экипировки не найден");
   if((item.socketsAvailable||0)>=balance.equipment.max_sockets)throw new Error("Достигнуто максимальное количество гнёзд");
   if(!item.stats||!item.rarity)throw new Error("Долото можно использовать только на экипировке");
   const chisel=character.bag.find(entry=>entry.type==="chisel"&&Number(entry.quantity??1)>0);
   if(!chisel)throw new Error("В рюкзаке нет долота");
   const installed=Array.isArray(item.installedGems)?item.installedGems.length:(Array.isArray(item.sockets)?item.sockets.length:0);
   if((Number(item.socketsAvailable)||0)>=balance.equipment.max_sockets)throw new Error("Достигнут максимум гнёзд");
   if((Number(item.socketsAvailable)||0)<installed)throw new Error("Сначала проверь состояние гнёзд предмета");
   if(Number(chisel.quantity)>1)chisel.quantity=Number(chisel.quantity)-1;
   else character.bag=character.bag.filter(entry=>entry.id!==chisel.id);
   item.socketsAvailable=(Number(item.socketsAvailable)||0)+1;syncCheckpointSnapshot(character);return clone(item);
  }
  function insertGem(characterId,itemId,stoneId){
   const character=getChar(characterId);assertUniqueItemLayout(character);
   const item=character.gear.find(entry=>entry&&entry.id===itemId)||character.bag.find(entry=>entry&&entry.id===itemId&&entry.type==="equipment");
   const stone=character.bag.find(entry=>entry&&entry.id===stoneId&&entry.type==="enhancement_stone");
   if(!item)throw new Error("Предмет экипировки не найден");
   if(!stone||!itemQuantity(stone))throw new Error("Камень отсутствует в рюкзаке");
   if(stone.locked===true)throw new Error("Камень защищён. Сначала сними защиту");
   const installedSource=Array.isArray(item.installedGems)&&item.installedGems.length
    ?item.installedGems:(Array.isArray(item.sockets)?item.sockets:[]);
   const openSockets=Math.max(0,Number(item.socketsAvailable)||0);
   if(openSockets<=installedSource.length)throw new Error("Нет свободного гнезда. Сначала просверли гнездо долотом.");
   const stoneType=stone.stoneType||stone.stone_type;
   if(!stoneType||typeof stoneType!=="object")throw new Error("У камня повреждены данные");
   const classId=stoneType.class_id||stoneType.classId;
   const stoneBranch=stoneType.branch_id||stoneType.branchId;
   const branches=classTable[character.classId]?.branches||[];
   const activeBranch=typeof character.branch==="number"?branches[character.branch]?.id:(character.branch&&typeof character.branch==="object"?character.branch.id:character.branch);
   if(classId!==character.classId||String(stoneBranch||"")!==String(activeBranch||""))throw new Error("Камень не подходит к текущей специализации");
   const weapon=item.slot==="weapon"||item.slot===0;
   if(stoneType.slot==="weapon"&&!weapon)throw new Error("Этот камень предназначен только для оружия");
   if(stoneType.slot==="armor"&&weapon)throw new Error("Этот камень предназначен только для брони");
   const gem={stoneType:clone(stoneType),level:Math.max(1,Number(stone.level)||1),stoneId:stone.id};
   item.installedGems=installedSource.map(entry=>clone(entry));
   item.installedGems.push(gem);
   item.sockets=item.installedGems.map(entry=>clone(entry));
   consumeBagQuantity(character,stone,1);
   syncCheckpointSnapshot(character);return clone(item);
  }
  function socketStone(characterId,itemId,stoneId){return insertGem(characterId,itemId,stoneId);}
  function extractGem(characterId,itemId,gemIndex){
   const character=getChar(characterId),item=character.gear.find(entry=>entry&&entry.id===itemId)||character.bag.find(entry=>entry&&entry.id===itemId);
   if(!item)throw new Error("Предмет экипировки не найден");
   const gems=Array.isArray(item.installedGems)&&item.installedGems.length?item.installedGems:(Array.isArray(item.sockets)?item.sockets:[]);
   if(!Number.isInteger(gemIndex)||gemIndex<0||gemIndex>=gems.length)throw new Error("Камень в этом гнезде не найден");
   const gem=gems[gemIndex],stoneType=gem?.stoneType||gem?.stone_type;
   if(!stoneType)throw new Error("Невозможно извлечь камень: данные повреждены");
   item.installedGems=gems.map(entry=>clone(entry));item.installedGems.splice(gemIndex,1);
   item.sockets=item.installedGems.map(entry=>clone(entry));
   const returned={id:id(),type:"enhancement_stone",stoneType:clone(stoneType),level:Math.max(1,Number(gem.level)||1)};
   character.bag.push(returned);syncCheckpointSnapshot(character);return clone(returned);
  }
  const REFINEMENT_HISTORY_LIMIT=50;
  function refinementHistoryRows(character){
   const rows=Array.isArray(character.refinementHistory)?character.refinementHistory:[];
   return rows.filter(row=>row&&row.itemId!=null&&Number.isFinite(row.time)&&Math.abs(row.time)<=8640000000000000&&Number.isFinite(row.before)&&(row.after===null||Number.isFinite(row.after))&&Number.isFinite(row.chance)&&row.chance>=0&&row.chance<=1&&typeof row.success==="boolean"&&typeof row.destroyed==="boolean").slice(0,REFINEMENT_HISTORY_LIMIT);
  }
  function normalizeRefinementHistory(){
  for(const character of state.characters){if(Array.isArray(character.refinementHistory)){const rows=refinementHistoryRows(character);if(rows.length!==character.refinementHistory.length)character.refinementHistory=rows;}}
  }
  normalizeRefinementHistory();
  function getRefinementHistory(characterId,itemId){
   const rows=refinementHistoryRows(getChar(characterId));return clone(itemId==null?rows:rows.filter(row=>String(row.itemId)===String(itemId)));
  }
  function recordRefinementAttempt(character,row){
   // Preview engines run the identical operation but never create journal entries.
   if(options.recordRefinementHistory===false)return;
   character.refinementHistory=[row,...refinementHistoryRows(character)].slice(0,REFINEMENT_HISTORY_LIMIT);
  }
  function refinementChance(character,tier,settings,time=now()){
   const buff=character.buffs?.refine;
   return clamp(tier.chance+(settings?.chanceBonus||0)+(buff&&buff.expiresAt>time?buff.chanceBonus:0),0,1);
  }
  function refine(characterId,itemId,settings){
   settings=settings||{};
   const character=getChar(characterId);assertUniqueItemLayout(character);const item=character.gear.find(entry=>entry&&entry.id===itemId)||character.bag.find(entry=>entry&&entry.id===itemId);
   if(!item)throw new Error("Предмет экипировки не найден");
   if(item.refine>=balance.equipment.refine_max)throw new Error("Достигнут максимальный уровень заточки");
   const tier=balance.equipment.refine_tiers.find(entry=>item.refine>=entry.from&&item.refine<=entry.to);
   if(!tier)throw new Error("Для предмета не настроен уровень заточки");
   const refineStone=character.bag.find(entry=>entry.type==="refine_stone"&&itemQuantity(entry)>0);
   if(!refineStone)throw new Error("В рюкзаке нет камня заточки");
   const safeItem=character.bag.find(entry=>(entry.type==="safe_refine"||entry.type==="refine_guard")&&itemQuantity(entry)>0);
   const safe=!!safeItem;
   if(item.locked===true&&tier.failure==="destroy"&&!safe)throw new Error("Предмет защищён. Для опасной заточки нужен камень страховки или снятие защиты");
   consumeBagQuantity(character,refineStone,1);
   item.refine=Math.max(0,Number(item.refine)||0);
   const before=item.refine,time=now(),chance=refinementChance(character,tier,settings,time);
   const success=random()<chance;
   if(success){item.refine++;character.stats.refine_success=(character.stats.refine_success||0)+1;}
   else if(!safe){
    if(tier.failure==="minus_one")item.refine=Math.max(0,item.refine-1);
    if(tier.failure==="reset_ten")item.refine=10;
    if(tier.failure==="destroy"){
     character.gear=character.gear.map(entry=>entry&&entry.id===itemId?null:entry);
     character.bag=character.bag.filter(entry=>entry.id!==itemId);
    }
   }
   if(!success&&safeItem)consumeBagQuantity(character,safeItem,1);
   const destroyed=tier.failure==="destroy"&&!success&&!safe,guardCost=!success&&safeItem?1:0;
   // No new clock or RNG request: the recorded chance/time are precisely those used by the roll.
   recordRefinementAttempt(character,{time,itemId:item.id,itemName:String(item.name||"Предмет экипировки"),rarity:String(item.rarity||""),slot:item.slot??null,itemLevel:Number(item.itemLevel)||null,before,after:destroyed?null:item.refine,chance,success,destroyed,refineStoneCost:1,guardCost,guardType:guardCost?safeItem.type:null,failureRule:tier.failure});
   syncCheckpointSnapshot(character);
   return{success,destroyed,refine:item.refine};
  }
  function reforgeOptions(characterId,itemId){
   const c=getChar(characterId);assertUniqueItemLayout(c);
   if(c.run?.stage||c.run?.id==="training")throw new Error("Перековка доступна только вне боя");
   const item=[...(c.gear||[]),...(c.bag||[])].find(x=>x?.id===itemId);
   if(!item||item.type!=="equipment"||item.legacyEquipment||item.uniqueId||item.uniqueEffects||item.effects||item.equipmentVersion!==3||itemQuantity(item)!==1||(item.classId||item.class_id)!==c.classId||[item.classId,item.class_id].some(key=>key&&key!==c.classId))throw new Error("Предмет не подходит для перековки");
   if(Object.prototype.hasOwnProperty.call(item,"reforge"))throw new Error("Предмет уже перекован");
   const slot=equipmentSlotKey(item.slot),rarity=item.rarity;
   if(!["ring","amulet"].includes(slot))throw new Error("Перековка пока доступна для колец и ожерелий");
   if(!["Обычная","Редкая","Эпическая","Легендарная","Богоподобная"].includes(rarity)||!Number.isInteger(item.itemLevel)||item.itemLevel<balance.item_level.min||item.itemLevel>balance.item_level.max)throw new Error("Некорректная экипировка");
   const native=nativeJewelryStats(slot,rarity),stats=item.stats;
   if(!stats||Object.keys(stats).length!==2||Object.entries(native).some(([k,v])=>!Object.prototype.hasOwnProperty.call(stats,k)||stats[k]!==v))throw new Error("Особые параметры предмета нельзя перековать");
   const other=nativeJewelryStats(slot==="ring"?"amulet":"ring",rarity),cost=Math.max(balance.materials.stone_crafting.materials_per_level_1,2*balance.materials.salvage[rarity]);
   if(!Number.isSafeInteger(cost)||cost<1)throw new Error("Стоимость перековки не настроена");
   const rows=slot==="ring"?[{from:"critDamage",to:"healthPercent",value:other.healthPercent},{from:"damageBonus",to:"crit",value:other.crit}]:[{from:"healthPercent",to:"critDamage",value:other.critDamage},{from:"crit",to:"damageBonus",value:native.crit}];
   const available=(c.bag||[]).filter(x=>x?.type==="craft_material"&&x.locked!==true&&!!x.id&&itemQuantity(x)).reduce((n,x)=>n+itemQuantity(x),0);
   return{item,c,slot,cost,available,rows};
  }
  function getReforgeOptions(characterId,itemId){
   try{const p=reforgeOptions(characterId,itemId);return{ok:true,cost:p.cost,available:p.available,options:p.rows.map(row=>({...row,oldValue:p.item.stats[row.from]}))};}
   catch(error){return{ok:false,error:error.message,options:[]};}
  }
  function planReforge(characterId,request){
   if(!request||Object.keys(request).some(k=>!["kind","itemId","from","to","expected"].includes(k))||request.kind!=="reforge")throw new Error("Неверное действие перековки");
   const p=reforgeOptions(characterId,request.itemId),option=p.rows.find(x=>x.from===request.from&&x.to===request.to);
   if(!option)throw new Error("Недоступная замена параметра");
   if(p.available<p.cost)throw new Error("Недостаточно ядер монстра: нужно "+p.cost);
   let left=p.cost;const inputs=[];
   for(const stack of p.c.bag){if(stack?.type!=="craft_material"||stack.locked===true||!stack.id||!itemQuantity(stack))continue;const count=Math.min(left,itemQuantity(stack));inputs.push({stack,count});left-=count;if(!left)break;}
   if(left)throw new Error("Недостаточно ядер монстра");
   const index=p.c.gear.indexOf(p.item),equipped=index>=0,stats=clone(p.item.stats);delete stats[option.from];stats[option.to]=option.value;
   // This opaque local comparison token is kept in UI memory, never emitted as a DOM attribute or journal.
   const current=clone(p.c),before=getCombatStats(current),hp=p.c.run?.playerHp??null;
   const expected=JSON.stringify([characterId,p.c.classId,p.c.branch,p.c.run?.id||null,p.c.run?.stage||null,equipped?index:"bag",p.item,option,p.cost,inputs.map(x=>[x.stack,x.count]),before,hp]);
   let nextHp=hp;if(equipped&&hp>0){current.gear[index].stats=clone(stats);nextHp=Math.min(hp,maxHp(current));}
   return{...p,option,stats,expected,inputs,equipped,nextHp};
  }
  function applyReforge(characterId,request){
   const p=planReforge(characterId,request);
   if(typeof request.expected!=="string"||p.expected!==request.expected)throw new Error("Условия перековки изменились. Открой предпросмотр заново.");
   const beforeStats=clone(p.item.stats),afterStats=clone(p.stats);
   // All inputs and item location were validated before the first write.
   for(const {stack,count} of p.inputs)consumeBagQuantity(p.c,stack,count);
   p.item.stats=afterStats;p.item.reforge={version:1,from:p.option.from,to:p.option.to};
   if(p.equipped&&p.c.run?.playerHp>0)p.c.run.playerHp=p.nextHp;
   syncCheckpointSnapshot(p.c);
   return{itemId:p.item.id,beforeStats,afterStats:clone(afterStats),expected:p.expected,cost:p.cost,equipped:p.equipped};
  }
  // Simulate the original operations on a detached engine. Never mutate the live
  // character, use the daily RNG, write storage or invoke live save/reward hooks.
  function previewEquipmentOperation(characterId,request={}){
   const time=now(),source=clone(state),make=(draw)=>{
    const detached=createEngine(balance,{state:clone(source),random:()=>draw,now:()=>time,recordRefinementHistory:false,recordArtisanContracts:false});
    // A preview predicts an operation on the current live inventory, not on
    // the inventory produced by a new save-load migration. The detached
    // engine can otherwise archive visible equipped items from a live cloud
    // character whose migration marker is absent. Copy only the exact
    // already-loaded holdings back into the detached copy (never live state).
    const original=source.characters.find(c=>c.id===characterId),copy=detached.state.characters.find(c=>c.id===characterId);
    if(original&&copy){copy.bag=clone(original.bag||[]);copy.gear=clone(original.gear||[]);}
    if(loadoutCardRules)detached.configureLoadoutCardRules(loadoutCardRules.catalog,loadoutCardRules.starterDecks);
    if(typeof window!=="undefined")window.TowerboundProgression?.decoratePracticeEngine?.(detached);
    return detached;
   };
   const hero=e=>e.state.characters.find(c=>c.id===characterId);
   const snapshot=e=>{
    const c=hero(e);return{combatStats:clone(e.getCombatStats(c)),maxHp:e.maxHp(c),combatPower:e.combatPower(c),setBonuses:e.getSetBonuses(c.id),cardBonuses:e.getEquipmentCardBonuses(c.id),glow:e.getRefinementGlow(c),currentHp:c.run?.playerHp??null,
     cardRefineAttack:2*Math.max(0,Number(c.gear?.find(item=>item&&(item.slot==="weapon"||item.slot===0))?.refine)||0),
     cardRefineBlock:3*(c.gear||[]).filter(item=>item&&["chest","head","legs","hands",1,2,3,4].includes(item.slot)).reduce((sum,item)=>sum+Math.max(0,Number(item.refine)||0),0)};
   };
   let before;
   try{
    const first=make(0),c=hero(first);if(!c)throw new Error("Персонаж не найден");
    before=snapshot(first);
    const originalBag=clone(c.bag||[]),originalGear=clone(c.gear||[]);
    const consumed=e=>originalBag.filter(item=>["refine_stone","safe_refine","refine_guard","chisel","enhancement_stone",...(request.kind==="reforge"?["craft_material"]:[])].includes(item.type)).map(item=>{
     const remaining=hero(e).bag.find(entry=>entry.id===item.id),quantity=Math.max(0,(Number(item.quantity)||1)-(remaining?(Number(remaining.quantity)||1):0));
     return{id:item.id,type:item.type,quantity};
    }).filter(item=>item.quantity>0);
    const perform=(e)=>{
     let result;
     switch(request.kind){
      case "equip":result=e.equipItem(characterId,request.itemId);break;
      case "preset":result=e.applyEquipmentPreset(characterId,request.presetId);break;
      case "unequip":result=e.unequipItem(characterId,request.slot);break;
      case "refine":result=e.refine(characterId,request.itemId,request.refineSettings);break;
      case "socket":result=e.addSocket(characterId,request.itemId);break;
      case "gem":result=e.insertGem(characterId,request.itemId,request.stoneId);break;
      case "extract":result=e.extractGem(characterId,request.itemId,request.gemIndex);break;
      case "reforge":{const expected=planReforge(characterId,request).expected;result=e.applyReforge(characterId,{...request,expected});break;}
      default:throw new Error("Неизвестное действие экипировки");
     }
     return{after:snapshot(e),costs:consumed(e),result,displacedItems:originalGear.filter(item=>item&&!hero(e).gear.some(x=>x?.id===item.id)&&hero(e).bag.some(x=>x.id===item.id)).map(item=>({id:item.id,name:item.name||null,slot:item.slot}))};
    };
    if(request.kind!=="refine")return{ok:true,before,...perform(first)};
    const item=originalGear.find(x=>x?.id===request.itemId)||originalBag.find(x=>x.id===request.itemId);
    const tier=balance.equipment.refine_tiers.find(t=>item&&item.refine>=t.from&&item.refine<=t.to);
    // Invalid requests are validated in the real operation rather than duplicating its errors.
    if(!tier){perform(first);throw new Error("Для предмета не настроен уровень заточки");}
    const chance=refinementChance(c,tier,request.refineSettings,time);
    const branch=e=>{const outcome=perform(e);return{...outcome,...outcome.result};};
    const success=chance>0?branch(first):null;
    const failure=chance<1?branch(make(1)):null;
    return{ok:true,before,chance,success,failure};
   }catch(error){return{ok:false,before,error:error.message||"Не удалось рассчитать изменение"};}
  }
  function rollEnchantScroll(characterId,itemId){
   const character=getChar(characterId),item=character.gear.find(entry=>entry&&entry.id===itemId)||character.bag.find(entry=>entry&&entry.id===itemId);
   if(!character.heroic)throw new Error("Зачарование доступно только в героическом режиме");
   if(!item)throw new Error("Предмет экипировки не найден");
   const weapon=item.slot==="weapon"||item.slot===0;
   const scroll=character.bag.find(entry=>entry.type==="enchant_scroll"&&entry.slot===(weapon?"weapon":"armor"));
   if(!scroll)throw new Error("В рюкзаке нет подходящего свитка зачарования");
   return weapon?["+15% магической атаки","+15% физической атаки","+15% скорости атаки","+15% шанса крита"]:
    ["+5% магического урона","+5% физического урона","+5% магической защиты","+5% физической защиты"];
  }
  function applyEnchant(characterId,itemId,choice,choices){
   const character=getChar(characterId),item=character.gear.find(entry=>entry&&entry.id===itemId)||character.bag.find(entry=>entry&&entry.id===itemId);
   if(!character.heroic)throw new Error("Зачарование доступно только в героическом режиме");
   if(!item||!Array.isArray(choices)||choices.length!==4||!Number.isInteger(choice)||choice<0||choice>=4)throw new Error("Неверный выбор зачарования");
   const weapon=item.slot==="weapon"||item.slot===0;
   const scroll=character.bag.find(entry=>entry.type==="enchant_scroll"&&entry.slot===(weapon?"weapon":"armor"));
   if(!scroll)throw new Error("В рюкзаке нет подходящего свитка зачарования");
   character.bag=character.bag.filter(entry=>entry.id!==scroll.id);
   item.enchant=choices[choice];character.stats.enchants_applied=(character.stats.enchants_applied||0)+1;syncCheckpointSnapshot(character);return clone(item);
  }
  function activateItem(characterId,itemId){
   const character=getChar(characterId),item=character.bag.find(entry=>entry.id===itemId);
   if(!item)throw new Error("Предмет не найден в рюкзаке");
   if(item.type==="healing_potion")throw new Error("Лечебные зелья можно использовать только во время боя");
   const key=item.itemId||item.type;
   if(balance.economy.consumables?.[key]?.kind==="pity"&&Number(character.pity?.legendaryMisses)>=Math.max(1,Number(balance.drop_tables.boss_pity_misses)||5)-1)throw new Error("Гарантия легендарной добычи уже заряжена");
   bindItemOnUse(characterId,itemId);
   if(key==="pvp_talent_reset"){character.talents={};character.bag=character.bag.filter(entry=>entry.id!==itemId);return{activated:key,expiresAt:null};}
   const definition=balance.economy.consumables?.[key];
   if(!definition)throw new Error("У этого предмета нет активного эффекта");
   const expiresAt=now()+(definition.duration_minutes||0)*60000;
   if(["xp","drop","refine","silver"].includes(definition.kind)){
    character.buffs=character.buffs||{};
    character.buffs[definition.kind]={multiplier:definition.multiplier||1,chanceBonus:definition.chance_bonus||0,expiresAt};
   }else if(definition.kind==="repair"){
    if(character.run.stage)throw new Error("Наборы для ремонта можно использовать только между боями");
    character.run.playerHp=Math.min(maxHp(character),character.run.playerHp+Math.round(maxHp(character)*(definition.heal_fraction||0)));
    syncCheckpointSnapshot(character,{includeHealth:true});
   }else if(definition.kind==="potion_capacity"){
    character.potionCapacityBonus+=definition.quantity||0;
   }else if(definition.kind==="stone_cache"){
    if(!character.branch)throw new Error("Перед открытием тайника выбери специализацию");
    const pool=balance.equipment.stone_types.filter(type=>type.class_id===character.classId&&type.branch_id===character.branch);
    if(!pool.length)throw new Error("Для этой специализации нет подходящих камней");
    for(let i=0;i<(definition.quantity||1);i++)character.bag.push({id:id(),type:"enhancement_stone",stoneType:clone(pool[i%pool.length]),level:1});
   }else if(definition.kind==="socket"){
    const target=character.gear.find(entry=>entry&&(entry.socketsAvailable||0)<balance.equipment.max_sockets);
    if(!target)throw new Error("Ни на одном надетом предмете нет места для нового гнезда");
    target.socketsAvailable=(target.socketsAvailable||0)+1;
   }else if(definition.kind==="pity"){
    character.pity=character.pity&&typeof character.pity==="object"?character.pity:{legendaryMisses:0,godlikeMisses:0};character.pity.legendaryMisses=Math.max(Number(character.pity.legendaryMisses)||0,Math.max(1,Number(balance.drop_tables.boss_pity_misses)||5)-1);
   }else if(definition.kind==="safe_refine"){
    item.type="safe_refine";item.itemId=null;return{activated:key,expiresAt:null};
   }else if(definition.kind==="rescue"){
    item.type="one_rescue";item.itemId=null;return{activated:key,expiresAt:null};
   }else if(definition.kind==="map_hint"){
    character.buffs.mapHint={expiresAt:now()+86400000};
   }else if(definition.kind==="megaphone"){
    throw new Error("Рупор тратится при отправке сообщения в мировой чат");
   }else throw new Error("Эффект этого предмета не поддерживается");
   character.bag=character.bag.filter(entry=>entry.id!==itemId);
   return{activated:key,expiresAt};
  }
  function purchase(characterId,store,catalogItem){
   const character=getChar(characterId),shop=balance.economy[store+"_store"];
   if(!shop)throw new Error("Неизвестный магазин");
   let entry=shop[catalogItem],price=entry;
   if(entry===undefined&&Array.isArray(shop.extra))entry=shop.extra.find(item=>item.id===catalogItem);
   if(entry&&typeof entry==="object")price=entry.price;
   if(!Number.isFinite(price))throw new Error("Неизвестный товар");
   if(store==="silver"){
    if(character.silver<price)throw new Error("Недостаточно серебра");
    character.silver-=price;
   }else{
    if(state.account.diamonds<price)throw new Error("На аккаунте недостаточно алмазов");
    state.account.diamonds-=price;
   }
   if(catalogItem.startsWith("heal_")){
    const fraction=Number(catalogItem.split("_")[1])/100;
    const stack=character.bag.find(item=>item.type==="healing_potion"&&item.healFraction===fraction);
    if(stack&&stack.quantity>=balance.healing.potion_stack_limit+character.potionCapacityBonus){
     if(store==="silver")character.silver+=price;else state.account.diamonds+=price;
     throw new Error("Стопка лечебных зелий заполнена");
    }
    if(stack)stack.quantity=Math.min(balance.healing.potion_stack_limit+character.potionCapacityBonus,stack.quantity+1);
    else character.bag.push({id:id(),type:"healing_potion",healFraction:fraction,quantity:1});
   }else if(catalogItem.startsWith("premium_")){
    const days=Number(catalogItem.split("_")[1].replace("d",""))||7;
    state.account.premiumUntil=Math.max(state.account.premiumUntil||0,now())+days*86400000;
   }else if(entry&&typeof entry==="object")character.bag.push({id:id(),type:entry.effect||catalogItem,itemId:catalogItem,quantity:1});
   else character.bag.push({id:id(),type:catalogItem,quantity:1});
   if(store==="silver")syncCheckpointSilver(character);
   return{characterSilver:character.silver,accountDiamonds:state.account.diamonds,premiumUntil:state.account.premiumUntil};
  }
  function transferSilver(fromId,toId,amount){
   const donor=getChar(fromId),receiver=getChar(toId),value=Math.floor(Number(amount));
   if(donor.id===receiver.id)throw new Error("Нельзя переводить серебро тому же персонажу");
   if(!Number.isFinite(value)||value<=0||donor.silver<value)throw new Error("Неверная сумма перевода или недостаточно серебра");
   const date=dayKey(now()),key=donor.id+":"+date;
   const record=state.bank.transfers[key]||{sent:0,startingBalance:donor.silver};
   const limit=Math.floor(record.startingBalance*balance.economy.bank_daily_donor_fraction);
   if(record.sent+value>limit)throw new Error("Достигнут дневной лимит переводов");
   const fee=Math.ceil(value*balance.economy.bank_fee),received=value-fee;
   donor.silver-=value;receiver.silver+=received;state.bank.silver+=fee;
   record.sent+=value;state.bank.transfers[key]=record;
   syncCheckpointSilver(donor);syncCheckpointSilver(receiver);
   return{sent:value,fee,received,donorSilver:donor.silver,receiverSilver:receiver.silver};
  }
  function chooseBranch(characterId,branchId,price){
   const character=getChar(characterId),available=classTable[character.classId].branches.map(entry=>typeof entry==="string"?entry:entry.id);
   if(character.level<5)throw new Error("Специализация открывается на 5 уровне");
   if(!available.includes(branchId))throw new Error("Неизвестная специализация");
   if(character.branch===branchId)return branchId;
   const cost=character.branch===null?0:(price===undefined?balance.classes.respec_cost:price);
   if(character.silver<cost)throw new Error("Недостаточно серебра для смены специализации");
   const hpBefore=maxHp(character);character.silver-=cost;if(cost>0)syncCheckpointSilver(character);character.branch=branchId;const hpAfter=maxHp(character);if(character.run&&Number(character.run.playerHp)>0)character.run.playerHp=Math.min(hpAfter,Math.max(0,character.run.playerHp+hpAfter-hpBefore));return branchId;
  }
  function resetTalents(characterId){
   const character=getChar(characterId),cost=balance.classes.talent_reset_cost;
   if(character.silver<cost)throw new Error("Недостаточно серебра для сброса талантов");
   character.silver-=cost;if(cost>0)syncCheckpointSilver(character);character.talents={};return clone(character.talents);
  }
  function useTalentPoint(characterId,talentId,maxRank){
   const character=getChar(characterId),spent=Object.values(character.talents).reduce((sum,value)=>sum+value,0);
   const max=maxRank||3;
   if(!character.branch)throw new Error("Перед вложением очков в ветку выбери специализацию");
   if(spent>=character.talentPoints)throw new Error("Нет свободных очков талантов");
   if((character.talents[talentId]||0)>=max)throw new Error("Талант уже улучшен до максимального уровня");
   character.talents[talentId]=(character.talents[talentId]||0)+1;
   character.stats.talents_spent=(character.stats.talents_spent||0)+1;
   return character.talents[talentId];
  }
  function ensurePvpDaily(){
   const date=dayKey(now());
   if(!state.account.pvpDaily||state.account.pvpDaily.date!==date)state.account.pvpDaily={date,duels:0,pending:null};
   return state.account.pvpDaily;
  }
  // The actual online duel is an explicitly shared, bounded score snapshot.
  // Never publish bag, item IDs, card instances, talent ranks or account fields.
  const PVP_SCORE_LIMIT=10000,PVP_SKILL_LIMIT=1000,PVP_STAT_LIMIT=2147483647;
  const pvpBound=(value,min,max)=>Math.max(min,Math.min(max,Math.round(Number(value)||0)));
  const pvpBranch=(classId,branch)=>typeof branch==="string"&&(classTable[classId]?.branches||[]).some(b=>(typeof b==="string"?b:b.id)===branch)?branch:null;
  function canonicalPvpDeckScore(character){
   const cards=[],seen=new Set();
   for(const pile of [character.deck,character.hand,character.discard,character.exhaustPile]){
    if(!Array.isArray(pile))continue;
    for(const card of pile){if(cards.length>=30)break;if(!durableCombatCard(card))continue;const key=card.instanceId||card;if(seen.has(key))continue;seen.add(key);cards.push(card);}
   }
   if(!cards.length)cards.push(...Array.from({length:10},()=>({rarity:"common"})));
   const rarity={common:1,uncommon:2,rare:4,epic:7,legendary:10,godlike:12,обычная:1,редкая:4,эпическая:7,легендарная:10,богоподобная:12};let score=cards.length*1.5,poison=false,bleed=false;
   for(const card of cards){const effects=card.effects||card.upgradedEffects||{},tags=Array.isArray(card.tags)?card.tags.slice(0,12):[];score+=rarity[String(card.rarity||"common").toLowerCase()]||1;if(Number(effects.poison)>0||Number(effects.damagePerPoison)>0||tags.some(tag=>/poison|яд/i.test(String(tag)))||/poison|яд/i.test(String(card.name||"")))poison=true;if(Number(effects.bleed)>0||Number(effects.damagePerBleed)>0||tags.some(tag=>/bleed|кров/i.test(String(tag)))||/bleed|кров/i.test(String(card.name||"")))bleed=true;}
   if(poison&&bleed)score+=18;
   for(const item of (Array.isArray(character.gear)?character.gear.slice(0,9):[]).filter(Boolean)){score+=pvpBound(item.refine,0,Number(balance.equipment.refine_max)||20)*1.5;score+=pvpBound(item.itemLevel||item.item_level,0,120)*.08;score+=({Обычная:1,Редкая:2,Эпическая:4,Легендарная:6,Богоподобная:8}[item.rarity]||0);score+=pvpBound(item.stats?.attack,0,100000)*.025+pvpBound(item.stats?.defense,0,100000)*.015;}
   return Math.min(PVP_SCORE_LIMIT,Math.max(0,Math.round(score*10)/10));
  }
  function createPvpGhostBuild(characterId){
   const c=getChar(characterId),stats=getCombatStats(c),loadout=Array.isArray(c.skillLoadout)?c.skillLoadout.slice(0,4):[];
   const skillScore=Math.min(PVP_SKILL_LIMIT,loadout.length*5+(balance.combos?.combos||[]).filter(combo=>combo.class===c.classId&&combo.chain.every(slot=>!!loadout[Number(String(slot).replace("slot",""))-1])).reduce((sum,combo)=>sum+combo.chain.length*8,0));
   return {id:String(c.id),name:String(c.name||"Герой").trim().slice(0,24)||"Герой",classId:c.classId,level:pvpBound(c.level,1,100),bp:pvpBound(combatPower(c),0,PVP_STAT_LIMIT),maxStage:pvpBound(c.progress?.highestEver,0,250),stats:{attack:pvpBound(stats.attack,0,PVP_STAT_LIMIT),defense:pvpBound(stats.defense,0,PVP_STAT_LIMIT),maxHp:pvpBound(stats.maxHp,1,PVP_STAT_LIMIT),normalized:false},build:{version:1,visibility:"public",branch:pvpBranch(c.classId,c.branch),deckScore:canonicalPvpDeckScore(c),skillScore}};
  }
  function verifiedPvpSnapshot(source){
   const b=source?.build,s=source?.stats;
   const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max,score=(value,max)=>typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=max;
   if(!source||typeof source.id!=="string"||!source.id||source.id.length>120||!classTable[source.classId]||typeof source.name!=="string"||!source.name.trim()||source.name.length>24||!integer(source.level,1,100)||!integer(source.bp,0,PVP_STAT_LIMIT)||!integer(source.maxStage,0,250)||!s||!integer(s.maxHp,1,PVP_STAT_LIMIT)||!integer(s.attack,0,PVP_STAT_LIMIT)||!integer(s.defense,0,PVP_STAT_LIMIT)||!b||b.version!==1||b.visibility!=="public"||Object.keys(b).sort().join(",")!=="branch,deckScore,skillScore,version,visibility"||b.branch!==pvpBranch(source.classId,b.branch)||!score(b.deckScore,PVP_SCORE_LIMIT)||!score(b.skillScore,PVP_SKILL_LIMIT))throw new Error("Данные реального соперника не прошли проверку");
   return {id:source.id,name:source.name,classId:source.classId,level:source.level,bp:source.bp,maxStage:source.maxStage,stats:{attack:s.attack,defense:s.defense,maxHp:s.maxHp,normalized:false},build:{version:1,visibility:"public",branch:b.branch,deckScore:b.deckScore,skillScore:b.skillScore}};
  }
  function pvpReceiptId(pending){return pending?.version===1?pending.id:pending?"legacy:"+String(pending.opponentId||"")+":"+String(pending.startedAt||0):null;}
  function getPvpPending(){const daily=state.account.pvpDaily,pending=daily?.date===dayKey(now())?daily.pending:null;return pending?clone({...pending,receiptId:pvpReceiptId(pending)}):null;}
  function discardPvpDuel(characterId,expectedId,author){
   getChar(characterId);const daily=ensurePvpDaily(),pending=daily.pending;
   if(typeof author!=="string"||!author||author==="local"&&!pending?.opponent?.bot||!pending||pvpReceiptId(pending)!==expectedId||pending.version===1&&pending.author!==author)throw new Error("Вызов уже устарел или принадлежит другому аккаунту");
   daily.pending=null;return true;
  }
  function matchmakePvp(characterId,externalOpponent,author){
   if(!balance.pvp.enabled)throw new Error("Сражения с игроками отключены");
   const character=getChar(characterId),daily=ensurePvpDaily(),premium=state.account.premiumUntil>now();
   const limit=premium?balance.pvp.daily_duels.premium:balance.pvp.daily_duels.free;
   if(daily.duels>=limit)throw new Error("На сегодня лимит дуэлей исчерпан");
   const bp=combatPower(character),tier=tierForBp(bp),tierIndex=balance.bp.tiers.findIndex(item=>item.id===tier.id);
   let opponent,ownSnapshot=null;
   const modern=externalOpponent?.build?.version===1||author!==undefined;
   if(modern){
    if(typeof author!=="string"||!author||author==="local"||!externalOpponent?.online||externalOpponent.bot||externalOpponent.id===author||externalOpponent.id===character.id||!Number.isFinite(externalOpponent.expiresAt)||externalOpponent.expiresAt<=now())throw new Error("Данные реального соперника не прошли проверку");
    ownSnapshot=verifiedPvpSnapshot(createPvpGhostBuild(characterId));
    opponent=verifiedPvpSnapshot(externalOpponent);
    if(Math.abs(opponent.bp-ownSnapshot.bp)>Math.max(1,ownSnapshot.bp*.15))throw new Error("Данные реального соперника не прошли проверку");
    opponent={...opponent,online:true,bot:false,updatedAt:Number.isFinite(externalOpponent.updatedAt)?externalOpponent.updatedAt:null,expiresAt:externalOpponent.expiresAt};
   }else if(externalOpponent){
    const stats=externalOpponent.stats||{},opponentBp=Number(externalOpponent.bp);
    if(!externalOpponent.online||externalOpponent.bot||!externalOpponent.id||externalOpponent.id===character.id||
      !balance.classes.classes[externalOpponent.classId]||!Number.isFinite(opponentBp)||
      Math.abs(opponentBp-bp)>Math.max(1,bp*.15)||!Number.isFinite(Number(stats.attack))||
      !Number.isFinite(Number(stats.maxHp))||!Number.isFinite(Number(stats.defense))){
     throw new Error("Данные реального соперника не прошли проверку");
    }
    opponent=clone(externalOpponent);
   }else{
    const valid=state.account.ghosts.filter(ghost=>ghost.expiresAt>now()&&ghost.characterId!==character.id);
    let opponents=valid.filter(ghost=>Math.abs(balance.bp.tiers.findIndex(item=>item.id===ghost.tier)-tierIndex)<=balance.pvp.matchmaking.tier_window);
    let window=balance.pvp.matchmaking.tier_window;
    if(!opponents.length){window=balance.pvp.matchmaking.expand_to_tier_window;opponents=valid.filter(ghost=>Math.abs(balance.bp.tiers.findIndex(item=>item.id===ghost.tier)-tierIndex)<=window);}
    opponent=opponents.length?clone(opponents[Math.floor(random()*opponents.length)]):{
     id:"bot-"+id(),bot:true,name:"Страж арены",classId:"bot",bp,level:character.level,tier:tier.id,
     stats:{...pvpRankStats(tier.id),normalized:true}
    };
   }
   if(daily.pending)throw new Error("Сначала заверши текущую дуэль");
   daily.duels++;daily.pending=modern?{version:1,id:id(),author,characterId:character.id,opponentId:opponent.id,opponent:clone(opponent),ownSnapshot:clone(ownSnapshot),startedAt:now(),tier:tier.id}:{opponentId:opponent.id,opponent:clone(opponent),startedAt:now(),tier:tier.id};
   return{opponent,duelsRemaining:limit-daily.duels,points:state.account.pvpPoints||0,tier,bot:!!opponent.bot};
  }
  // Synthetic arena opponents are explicitly marked as AI, never published as users.
  const arenaNames=["Морвен","Сайрен","Астериус","Воронар","Равенна","Дракор","Тальмор","Ноктюрн","Эльвар","Серис","Вельгор","Мираэль","Кайрос","Тенебрис","Лиандра","Варрик"];
  const arenaTitles=["из Пепла","из Тени","из Бездны","из Кузни","из Руин","из Льда","из Башни","из Ночи"];
  const arenaActions=Object.freeze(["attack","guard","technique"]),arenaCosts=Object.freeze({attack:1,guard:0,technique:2});
  function matchmakePvpBot(characterId,author){
   if(!balance.pvp.enabled||typeof author!=="string"||!author)throw new Error("Арена недоступна");
   const c=getChar(characterId),daily=ensurePvpDaily(),limit=state.account.premiumUntil>now()?balance.pvp.daily_duels.premium:balance.pvp.daily_duels.free;
   if(daily.pending)throw new Error("Сначала заверши текущую дуэль");if(daily.duels>=limit)throw new Error("На сегодня лимит дуэлей исчерпан");
   if(c.run?.stage?.uiBattleSnapshot||c.run?.stage?.temporaryEncounterType)throw new Error("Заверши текущий бой");
   const own=verifiedPvpSnapshot(createPvpGhostBuild(characterId)),pick=a=>a[Math.min(a.length-1,Math.floor(random()*a.length))],min=Math.ceil(own.bp*.85),max=Math.floor(own.bp*1.15),bp=min+Math.floor(random()*(max-min+1)),factor=own.bp>0?bp/own.bp:1;
   const classId=pick(Object.keys(classTable)),branches=classTable[classId].branches||[],branch=own.level>=10&&branches.length?(typeof branches[0]==="string"?pick(branches):pick(branches).id):null;
   const name=pick(arenaNames)+" "+pick(arenaTitles),level=pvpBound(own.level+Math.floor((factor-1)*Math.max(3,own.level/2)),1,100),kind={assassin:[1.1,.85,.95],bishop:[.85,1.05,1.1],dragonkin:[1.04,1,1.02],destroyer:[1.12,.96,1.02],elemental:[1.06,.9,.98],duelist:[1.02,1.02,.98],shaman:[.92,1.04,1.08]}[classId]||[1,1,1];
   const opponent=verifiedPvpSnapshot({id:"arena-ai-"+id(),name,classId,level,bp,maxStage:own.maxStage,stats:{attack:pvpBound(own.stats.attack*factor*kind[0],0,PVP_STAT_LIMIT),defense:pvpBound(own.stats.defense*factor*kind[1],0,PVP_STAT_LIMIT),maxHp:pvpBound(own.stats.maxHp*factor*kind[2],1,PVP_STAT_LIMIT)},build:{version:1,visibility:"public",branch,deckScore:Math.min(PVP_SCORE_LIMIT,own.build.deckScore*factor),skillScore:Math.min(PVP_SKILL_LIMIT,own.build.skillScore*factor)}});
   opponent.bot=true;opponent.online=false;opponent.gender=random()<.5?"female":"male";
   const tier=tierForBp(own.bp);daily.duels++;daily.pending={version:1,id:id(),author,characterId:c.id,opponentId:opponent.id,opponent,ownSnapshot:own,startedAt:now(),tier:tier.id};
   return{opponent:clone(opponent),duelsRemaining:limit-daily.duels,points:state.account.pvpPoints||0,tier,bot:true};
  }
  function arenaSession(cid,receipt,author){const c=getChar(cid),daily=ensurePvpDaily(),p=daily.pending;
   if(!p||p.version!==1||p.id!==receipt||p.author!==author||p.characterId!==c.id||author==="local"&&!p.opponent?.bot)throw new Error("Вызов уже устарел или принадлежит другому герою");
   const own=verifiedPvpSnapshot(p.ownSnapshot),enemy=verifiedPvpSnapshot(p.opponent);if(own.id!==c.id||own.classId!==c.classId||enemy.id!==p.opponentId||Math.abs(enemy.bp-own.bp)>Math.max(1,own.bp*.15))throw new Error("Данные дуэли не прошли проверку");
   return{c,daily,p,own,enemy};}
  function arenaIntent(p,round){const bias={assassin:["attack","technique","attack","guard"],bishop:["guard","technique","guard","attack"],dragonkin:["attack","guard","attack","technique"],destroyer:["attack","attack","guard","technique"],elemental:["technique","attack","technique","guard"],duelist:["guard","attack","technique","attack"],shaman:["technique","guard","technique","attack"]}[p.opponent.classId]||arenaActions;return bias[Math.floor(trailHash(p.id+":"+round)*bias.length)];}
  function arenaView(p){return{...clone(p.arena),actions:[...arenaActions],costs:clone(arenaCosts),intent:arenaIntent(p,p.arena.round)};}
  function startArenaDuel(cid,receipt,author){const {p,own,enemy}=arenaSession(cid,receipt,author);if(!p.arena){const ratio=(enemy.bp+1)/(own.bp+1);p.arena={version:1,round:1,energy:2,heroHp:100,heroMax:100,enemyHp:Math.max(85,Math.min(115,Math.round(100*ratio))),enemyMax:Math.max(85,Math.min(115,Math.round(100*ratio))),log:[]};}return arenaView(p);}
  function playArenaRound(cid,receipt,author,expectedRound,action){
   const {c,daily,p,own,enemy}=arenaSession(cid,receipt,author),a=p.arena;
   if(!a||a.version!==1||a.round!==expectedRound||!arenaActions.includes(action)||arenaCosts[action]>a.energy)throw new Error("Ход уже завершён или карта недоступна");
   const intent=arenaIntent(p,a.round),matrix={attack:{attack:15,guard:5,technique:24},guard:{attack:12,guard:4,technique:7},technique:{attack:10,guard:23,technique:17}},fatigue=Math.max(0,a.round-9)*2;
   const strength=(s,o)=>Math.max(.82,Math.min(1.18,Math.sqrt((s.bp+1)/(o.bp+1))*(1+Math.max(-.04,Math.min(.04,(s.build.deckScore-o.build.deckScore)/2500)))));
   const dealt=Math.max(1,Math.round((matrix[action][intent]+fatigue)*strength(own,enemy))),taken=Math.max(1,Math.round((matrix[intent][action]+fatigue)*strength(enemy,own)));
   a.energy=Math.min(3,a.energy-arenaCosts[action]+1);a.heroHp=Math.max(0,a.heroHp-taken);a.enemyHp=Math.max(0,a.enemyHp-dealt);a.log.push({round:a.round,action,intent,dealt,taken});
   if(a.heroHp===0||a.enemyHp===0||a.round>=18){const heroRatio=a.heroHp/a.heroMax,enemyRatio=a.enemyHp/a.enemyMax,won=heroRatio>enemyRatio||heroRatio===enemyRatio&&trailHash(p.id+":tie")>=.5;
    const final=settlePvpDuel(c,daily,won),result={...final,finished:true,rounds:a.round,duelId:p.id,opponent:p.opponent.name,bot:!!p.opponent.bot,heroHp:a.heroHp,enemyHp:a.enemyHp,log:clone(a.log)};daily.lastArena=clone(result);return result;}
   a.round++;return{finished:false,duel:arenaView(p)};
  }
  function resolvePvpDuel(characterId,won){
   const character=getChar(characterId),daily=ensurePvpDaily();
   // Legacy offline API retained; recorded online duels cannot award a caller-supplied result.
   if(daily.pending?.version===1)throw new Error("Записанная дуэль требует проверки результата");
   return settlePvpDuel(character,daily,won);
  }
  function settlePvpDuel(character,daily,won){
   if(!daily.pending)throw new Error("Сейчас нет активной дуэли");
   character.stats.pvp_duels=(character.stats.pvp_duels||0)+1;
   const reward=won?balance.pvp.win_points:balance.pvp.loss_points;
   state.account.pvpPoints=(state.account.pvpPoints||0)+reward;
   if(won){character.stats.pvpWins=(character.stats.pvpWins||0)+1;character.stats.pvp_wins=(character.stats.pvp_wins||0)+1;}
   const result={won:!!won,pointsAwarded:reward,totalPoints:state.account.pvpPoints,opponentId:daily.pending.opponentId};
   daily.pending=null;return result;
  }
  function simulatePvpDuel(characterId,expectedId,author){
   const character=getChar(characterId),daily=ensurePvpDaily(),pending=daily.pending;
   if(!pending?.opponent)throw new Error("Данные о сопернике недоступны");
   const tier=(balance.bp.tiers||[]).find(x=>x.id===pending.tier)||balance.bp.tiers[0];
   if(pending.version===1){
    if(pending.arena||pending.opponent?.bot)throw new Error("Заверши пошаговую дуэль");
    if(pending.id!==expectedId||pending.author!==author||pending.characterId!==character.id||author==="local")throw new Error("Вызов уже устарел или принадлежит другому персонажу");
    const own=verifiedPvpSnapshot(pending.ownSnapshot),enemy=verifiedPvpSnapshot(pending.opponent);
    if(own.id!==character.id||own.classId!==character.classId||enemy.id!==pending.opponentId||enemy.id===author||Math.abs(enemy.bp-own.bp)>Math.max(1,own.bp*.15))throw new Error("Данные записанной дуэли не прошли проверку");
    const mitigation=defense=>1-Math.min(.75,defense/(defense+1000));
    const damage=s=>Math.max(1,s.stats.attack*(1+s.build.skillScore/100)*(1+s.build.deckScore/100));
    const toEnemy=Math.max(1,Math.ceil(enemy.stats.maxHp/(damage(own)*mitigation(enemy.stats.defense)))),toOwn=Math.max(1,Math.ceil(own.stats.maxHp/(damage(enemy)*mitigation(own.stats.defense))));
    let tie=2166136261;for(const ch of pending.id)tie=Math.imul(tie^ch.charCodeAt(0),16777619)>>>0;
    const won=toEnemy<toOwn||(toEnemy===toOwn&&(tie&1)===1);
    const result=settlePvpDuel(character,daily,won);
    return {...result,duelId:expectedId,rounds:Math.min(toEnemy,toOwn),opponent:enemy.name,normalized:false,tier:tier?.name||"Ранг",stats:clone(enemy.stats),skillScore:own.build.skillScore,opponentSkillScore:enemy.build.skillScore,deckScore:own.build.deckScore,opponentDeckScore:enemy.build.deckScore,verification:"local_recorded_snapshot"};
   }
   if(author!==undefined)throw new Error("Старый вызов без записанной сборки. Отмени его без награды.");
   const comboScore=(classId,loadout)=>{const selected=loadout||[];return selected.length*5+(balance.combos.combos||[]).filter(combo=>combo.class===classId&&combo.chain.every(slot=>!!selected[Number(String(slot).replace("slot",""))-1])).reduce((sum,combo)=>sum+combo.chain.length*8,0);};
   const deckScore=(deck,gear)=>{const cards=Array.isArray(deck)?deck:[],rarity={common:1,uncommon:2,rare:4,epic:7,legendary:10,godlike:12,обычная:1,редкая:4,эпическая:7,легендарная:10,богоподобная:12};let score=Math.min(30,cards.length)*1.5,hasPoison=false,hasBleed=false;for(const card of cards){const effects=card?.effects||card?.upgradedEffects||{},tags=Array.isArray(card?.tags)?card.tags:[];score+=rarity[String(card?.rarity||"common").toLowerCase()]||1;if(Number(effects.poison)>0||Number(effects.damagePerPoison)>0||tags.some(tag=>/poison|яд/i.test(String(tag)))||/poison|яд/i.test(String(card?.name||"")))hasPoison=true;if(Number(effects.bleed)>0||Number(effects.damagePerBleed)>0||tags.some(tag=>/bleed|кров/i.test(String(tag)))||/bleed|кров/i.test(String(card?.name||"")))hasBleed=true;}if(hasPoison&&hasBleed)score+=18;for(const item of (gear||[]).filter(Boolean)){score+=Math.max(0,Number(item.refine)||0)*1.5;score+=Math.min(120,Number(item.itemLevel||item.item_level)||0)*.08;score+=({Обычная:1,Редкая:2,Эпическая:4,Легендарная:6,Богоподобная:8}[item.rarity]||0);score+=(Number(item.stats?.attack)||0)*.025+(Number(item.stats?.defense)||0)*.015;}return Math.round(score*10)/10;};
   const own=comboScore(character.classId,character.skillLoadout),enemy=comboScore(pending.opponent.classId,pending.opponent.skillLoadout);
   const ownStats=getCombatStats(character),enemyStats=pending.opponent.stats||pvpRankStats(tier?.id);
   const ownDeck=deckScore([...(character.deck||[]),...(character.hand||[]),...(character.discard||[]),...(character.exhaustPile||[])],character.gear||[]),enemyDeck=deckScore(Array.isArray(pending.opponent.deck)&&pending.opponent.deck.length?pending.opponent.deck:Array.from({length:10},()=>({rarity:"common"})),pending.opponent.gear||[]);
   const mitigation=defense=>1-Math.min(.75,Math.max(0,Number(defense)||0)/(Math.max(0,Number(defense)||0)+1000));
   const ownDamage=Math.max(1,ownStats.attack*(1+own/100)*(1+ownDeck/100)),enemyDamage=Math.max(1,(Number(enemyStats.attack)||1)*(1+enemy/100)*(1+enemyDeck/100));
   const roundsToDefeatEnemy=Math.max(1,Math.ceil((Number(enemyStats.maxHp)||1)/(ownDamage*mitigation(enemyStats.defense))));
   const roundsToDefeatPlayer=Math.max(1,Math.ceil(ownStats.maxHp/(enemyDamage*mitigation(ownStats.defense))));
   const won=roundsToDefeatEnemy<roundsToDefeatPlayer||(roundsToDefeatEnemy===roundsToDefeatPlayer&&random()>=.5);
   const result=resolvePvpDuel(characterId,won);
   return{...result,rounds:Math.max(roundsToDefeatEnemy,roundsToDefeatPlayer),opponent:pending.opponent.name||"Соперник",normalized:!!enemyStats.normalized,tier:tier?.name||"Ранг",stats:{attack:enemyStats.attack,maxHp:enemyStats.maxHp,defense:enemyStats.defense},skillScore:own,opponentSkillScore:enemy,deckScore:ownDeck,opponentDeckScore:enemyDeck};
  }
  function purchasePvpItem(characterId,itemId){
   const character=getChar(characterId),item=(balance.pvp_store.items||[]).find(entry=>entry.id===itemId);
   if(!item)throw new Error("Неизвестный товар магазина дуэлей");
   if(item.kind==="character_item"&&item.classId!==character.classId)throw new Error("Этот эпический предмет предназначен для другого класса");
   if(item.kind==="cosmetic"&&(state.account.cosmetics||[]).includes(item.id))throw new Error("Этот облик уже открыт");
   if(item.kind==="account_relic"&&(state.account.relics||[]).includes(item.id))throw new Error("Эта реликвия уже получена");
   if(item.kind==="character_item"&&(state.account.classEpics||[]).includes(item.classId))throw new Error("Эпическая награда этого класса уже получена");
   if((state.account.pvpPoints||0)<item.price)throw new Error("Недостаточно очков дуэлей");
   state.account.pvpPoints-=item.price;
   if(item.kind==="cosmetic"){state.account.cosmetics.push(item.id);return{item:clone(item),account:true,points:state.account.pvpPoints};}
   if(item.kind==="account_relic"){state.account.relics=state.account.relics||[];state.account.relics.push(item.id);return{item:clone(item),account:true,points:state.account.pvpPoints};}
   if(item.kind==="character_item"){
    if(item.classId!==character.classId)throw new Error("Этот эпический предмет предназначен для другого класса");
    const created=createDrop(character,item.rarity,{name:item.name,slot:"weapon",itemLevel:item.itemLevel,discoverySource:"pvp_shop",discoveryFloor:null});
    state.account.classEpics=state.account.classEpics||[];state.account.classEpics.push(character.classId);
    return{item:created,account:false,points:state.account.pvpPoints};
   }
   if(item.kind==="consumable"){
    character.bag.push({id:id(),type:item.consumableType||item.id,itemId:item.consumableId||item.id,quantity:1});
    return{item:clone(item),account:false,points:state.account.pvpPoints};
   }
   throw new Error("Этот тип товара не поддерживается магазином дуэлей");
  }
  function stashDeposit(characterId,itemId){
   const character=getChar(characterId);assertUniqueItemLayout(character);const item=character.bag.find(entry=>entry.id===itemId);
   const rank={Обычная:0,Редкая:1,Эпическая:2,Легендарная:3,Богоподобная:4};
   if(!item||rank[item.rarity]===undefined||rank[item.rarity]<rank[balance.stash.min_rarity])throw new Error("В общий тайник можно положить только эпические и более редкие предметы");
   if(item.bound)throw new Error("Привязанные предметы нельзя передавать");
   if(state.stash.length>=balance.stash.slots)throw new Error("Общий тайник заполнен");
   character.bag=character.bag.filter(entry=>entry.id!==itemId);
   state.stash.push({...item,stashOwner:character.id,transfers:0});return clone(item);
  }
  function stashWithdraw(characterId,itemId){
   const character=getChar(characterId),index=state.stash.findIndex(entry=>entry.id===itemId);
   if(index<0)throw new Error("Предмет в тайнике не найден");
   const item=state.stash[index],date=dayKey(now());
   if(item.lastTransferDate===date)throw new Error("Этот предмет уже передавали сегодня");
   if(character.bag.some(entry=>entry.id===item.id)||character.gear.some(entry=>entry?.id===item.id))throw new Error("Предмет уже принадлежит этому персонажу");
   state.stash.splice(index,1);character.bag.push({...item,bound:false,transfers:(item.transfers||0)+1,lastTransferDate:date});
   return clone(item);
  }
  function bindItemOnUse(characterId,itemId){
   const character=getChar(characterId),item=character.bag.find(entry=>entry.id===itemId)||character.gear.find(entry=>entry&&entry.id===itemId);
   if(!item)throw new Error("Предмет не найден");
   if(item.stashOwner||item.transfers>0)item.bound=true;
   return clone(item);
  }
  function deleteCharacter(characterId,typedName,confirmed){
   const character=getChar(characterId);
   if(!confirmed||typedName!==character.name)throw new Error("Для подтверждения введи точное имя персонажа и подтверди действие дважды");
   state.characters=state.characters.filter(entry=>entry.id!==characterId);
   if(state.activeCharacterId===characterId)state.activeCharacterId=state.characters[0]?.id||null;
   return true;
  }
  function resetCharacter(characterId,typedName,confirmed){
   const old=getChar(characterId);
   if(!confirmed||typedName!==old.name)throw new Error("Для подтверждения введи точное имя персонажа и подтверди действие дважды");
   const name=old.name,classId=old.classId,difficulty=old.difficulty;
   const index=state.characters.findIndex(entry=>entry.id===characterId);
   state.characters.splice(index,1);
   const previousActive=state.activeCharacterId,created=createCharacter(name,classId),live=state.characters.find(entry=>entry.id===created.id);
   live.difficulty=difficulty;live.run.lives=difficultyOf(live).lives;
   state.account.starterPackClaimed=true;
   if(previousActive!==characterId)state.activeCharacterId=previousActive;
   return clone(live);
  }
  function tutorialStep(characterId,step){
   const character=getChar(characterId),tutorial=character.tutorial||(character.tutorial={completed:false,step:0,rewardClaimed:false});
   if(tutorial.completed)throw new Error("Обучение уже завершено");
   if(step==="skip"){tutorial.completed=true;tutorial.step=balance.tutorial.steps;return{completed:true,skipped:true};}
   const next=Math.min(balance.tutorial.steps,tutorial.step+1);
   if(step!==undefined&&Number(step)!==next)throw new Error("Выполняй шаги обучения по порядку");
   tutorial.step=next;
   if(next>=balance.tutorial.steps)tutorial.completed=true;
   return clone(tutorial);
  }
  function claimTutorialReward(characterId){
   const character=getChar(characterId),tutorial=character.tutorial;
   if(!tutorial?.completed||tutorial.rewardClaimed)throw new Error("Награда за обучение недоступна");
   character.silver+=balance.tutorial.reward.silver;
   character.bag.push({id:id(),type:"healing_potion",quantity:balance.tutorial.reward.healing_potions});
   tutorial.rewardClaimed=true;return{silver:character.silver,reward:clone(balance.tutorial.reward)};
  }
  function achievementClaimed(character,id){
   return Array.isArray(character.achievements)&&character.achievements.some(item=>item===id||item?.id===id);
  }
  function achievementNumber(value){
   if(typeof value!=="number"&&!(typeof value==="string"&&/^\d+(?:\.\d+)?$/.test(value.trim())))return 0;
   const n=Number(value);return Number.isFinite(n)&&n>=0&&Number.isSafeInteger(Math.floor(n))?Math.floor(n):0;
  }
  function achievementMetric(character,metric){
   // These three milestones are based on committed actions, never inferred
   // from level, old battle snapshots, inventory contents or UI counters.
   if(metric==="blockade_survival_once"){
    const proof=character.unusualAchievements?.blockade,stage=proof?.stage,bossEvery=Math.max(1,Number(balance.map.boss_every)||10);
    return proof?.version===1&&proof.kind==="blockade"&&proof.rounds===3&&Number.isInteger(stage)&&stage>=6&&stage<=Number(balance.map.total_stages)&&stage%bossEvery!==0&&stage%3!==0&&typeof proof.nodeId==="string"&&proof.nodeId.length>0&&proof.nodeId.length<=128&&typeof proof.mapSeed==="string"&&proof.mapSeed.length>0&&proof.mapSeed.length<=128?1:0;
   }
   if(metric==="relic_echo_recycled"||metric==="dust_distinct_exchanges"){
    const ledger=relicRecyclingLedger(character);if(!ledger)return 0;
    if(metric==="relic_echo_recycled")return ledger.echoes.filter(row=>row.recycled).length;
    const receipts=dustExchangeReceipts(character,ledger);return receipts?new Set(receipts.rows.map(row=>row.offerId)).size:0;
   }
   const derived={highest_stage:character.progress?.highestEver,lore_read:Array.isArray(character.loreRead)?character.loreRead.length:0,paragon_level:character.paragon?.level,account_level:accountLevel(),season_clear:character.stats?.season_clear};
   const value=Object.hasOwn(derived,metric)?derived[metric]:Object.hasOwn(character.stats||{},metric)?character.stats[metric]:Object.hasOwn(character.progress||{},metric)?character.progress[metric]:0;
   return achievementNumber(value);
  }
  function achievementState(characterId,achievementId){
   const character=getChar(characterId),entry=balance.achievements.achievements.find(item=>item.id===achievementId);
   if(!entry)throw new Error("Неизвестное достижение");
   const target=achievementNumber(entry.target),progress=achievementMetric(character,entry.metric),claimed=achievementClaimed(character,achievementId),valid=Number.isInteger(entry.target)&&target>0&&(character.achievements===undefined||Array.isArray(character.achievements));
   return {id:entry.id,progress,target,claimed,ready:valid&&!claimed&&progress>=target};
  }
  function claimAchievement(characterId,achievementId){
   const character=getChar(characterId),entry=balance.achievements.achievements.find(item=>item.id===achievementId);
   if(!entry)throw new Error("Неизвестное достижение");
   const status=achievementState(characterId,achievementId);
   if(status.claimed)throw new Error("Награда за достижение уже получена");
   if(!status.ready)throw new Error("Условие достижения ещё не выполнено");
   // Medal-only reward is the durable claimed achievement itself, not a fake
   // inventory cosmetic or a gameplay stat bonus.
   if(!Array.isArray(character.achievements))character.achievements=[];
   character.achievements.push(achievementId);
   const silver=achievementNumber(entry.reward?.silver);if(silver){character.silver+=silver;syncCheckpointSilver(character);}
   for(const cosmetic of entry.reward?.cosmetic||[])if(!state.account.cosmetics.includes(cosmetic))state.account.cosmetics.push(cosmetic);
   return clone(entry.reward||{silver:0,cosmetic:[]});
  }
  function readLore(characterId,loreId){
   const character=getChar(characterId),entry=balance.lore.entries.find(item=>item.id===loreId);
   if(!entry)throw new Error("Неизвестная запись хроник");
   if(character.progress.highestEver<entry.unlock_stage)throw new Error("Эта запись хроник ещё недоступна");
   character.loreRead=character.loreRead||[];
   if(character.loreRead.includes(loreId))return{xp:0,alreadyRead:true};
   character.loreRead.push(loreId);character.stats.lore_read=(character.stats.lore_read||0)+1;const reward=awardXp(character,entry.xp_reward||balance.lore.read_xp_reward);
   return{xp:reward.amount,level:character.level};
  }
  function logCombatEvent(characterId,event){
   const character=getChar(characterId),settings=state.account.settings||balance.settings;
   if(settings.combatLogEnabled===false||settings.combat_log_toggle===false)return false;
   character.combatLog=character.combatLog||[];
   character.combatLog.push({at:now(),event:String(event).slice(0,240)});
   character.combatLog=character.combatLog.slice(-balance.settings.combat_log_max_events);
   return true;
  }
  function saveSettings(values){
   state.account.settings={...(state.account.settings||{}),...values};return clone(state.account.settings);
  }
  function assignParagon(characterId,stat){
   const character=getChar(characterId),config=balance.paragon||{},allowed=config.stats||[];
   if(character.level<(Number(config.unlock_level)||100))throw new Error("Парагон открывается на 100 уровне персонажа");
   if(!allowed.includes(stat))throw new Error("Неизвестная характеристика парагона");
   const paragon=recalcParagon(character),pointsPerLevel=Math.max(1,Number(config.points_per_level)||1);
   const spent=Object.values(paragon.stats||{}).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0);
   if(spent>=paragon.level*pointsPerLevel)throw new Error("Нет свободных очков парагона");
   const rank=Math.max(0,Number(paragon.stats[stat])||0),cap=Math.max(0,Number(config.max_points_per_stat)||100);
   if(rank>=cap)throw new Error("Достигнут предел вложения в эту характеристику");
   paragon.stats[stat]=rank+1;return clone(paragon);
  }
  function resetParagon(characterId){
   const character=getChar(characterId),cost=balance.paragon.reset_cost_silver;
   if(character.silver<cost)throw new Error("Недостаточно серебра для сброса парагона");
   character.silver-=cost;if(cost>0)syncCheckpointSilver(character);character.paragon.stats={};return clone(character.paragon);
  }
  function equipmentSlotIndex(item){
   if(Number.isInteger(item?.slot))return item.slot>=0&&item.slot<9?item.slot:-1;
   return ({weapon:0,chest:1,head:2,legs:3,boots:3,hands:4,accessory:5,amulet:5,offhand:6,ring:7,belt:8})[item?.slot]??-1;
  }
  function equipmentSlotUnlockLevel(item){
   const slot=equipmentSlotIndex(item);
   return [2,2,4,4,4,8,2,8,8][slot]??Infinity;
  }
  function equipmentSlotAvailable(character,item){return character.level>=equipmentSlotUnlockLevel(item);}
  function equipmentScore(item){
   const s=item?.stats||{};return (s.attack||0)+(s.defense||0)*1.5+(s.health||0)*.08+(s.crit||0)*100+(s.critDamage||0)*30+(s.damageBonus||0)*500+(s.healthPercent||0)*100+(s.spellPower||0)*1.1+(s.fireDamage||0)+(s.iceDamage||0)+(s.darkDamage||0)+((s.fireResist||0)+(s.iceResist||0)+(s.darkResist||0)+(s.physicalResist||0))*.5;
  }
  function equipItem(characterId,itemId){
   const character=getChar(characterId);assertUniqueItemLayout(character);const item=character.bag.find(entry=>entry.id===itemId);
   if(!item||!item.stats||!item.rarity)throw new Error("Этот предмет нельзя надеть");if(item.legacyEquipment)throw new Error("Старое снаряжение выведено из игры");if((item.classId||item.class_id)&&(item.classId||item.class_id)!==character.classId)throw new Error("Этот предмет предназначен для другого класса");
   const slot=equipmentSlotIndex(item);if(slot<0)throw new Error("Неизвестный слот экипировки");
   if(!equipmentSlotAvailable(character,item))throw new Error("Этот слот откроется на "+equipmentSlotUnlockLevel(item)+" уровне");
   if(slot===6&&character.gear[0]?.twoHanded)throw new Error("Двуручное оружие занимает вторую руку");
   item.cardId=item.cardId||equipmentCardId(item);
   bindItemOnUse(characterId,itemId);const old=character.gear[slot];character.gear[slot]=item;character.bag=character.bag.filter(entry=>entry.id!==itemId);if(old){old.cardId=old.cardId||equipmentCardId(old);character.bag.push(old);}
   if(slot===0&&item.twoHanded&&character.gear[6]){character.bag.push(character.gear[6]);character.gear[6]=null;}
   if(character.run.playerHp>0)character.run.playerHp=Math.min(character.run.playerHp,maxHp(character));syncCheckpointSnapshot(character);return clone(item);
  }
  // Item protection is persistent item metadata, checked at the engine boundary.
  function assertUniqueItemLayout(character){
   const ids=new Set();
   for(const item of [...(character.bag||[]),...(character.gear||[])]){
    if(!item?.id)continue;const key=String(item.id);
    if(ids.has(key))throw new Error("Повторяющийся ID предмета. Снаряжение сохранено без изменений");
    ids.add(key);
   }
  }
  function itemQuantity(item){const n=item?.quantity==null?1:Number(item.quantity);return Number.isSafeInteger(n)&&n>0?n:0;}
  function isEquipmentItem(item){return !!(item&&item.stats&&item.rarity&&(item.type==="equipment"||equipmentSlotIndex(item)>=0));}
  function itemProtection(character,item){
   const preset=!!item?.id&&Array.isArray(character.equipmentPresets)&&character.equipmentPresets.some(p=>Array.isArray(p?.slots)&&p.slots.some(value=>value!=null&&String(value)===String(item.id)));
   const locked=item?.locked===true,refined=Number(item?.refine)>0,gemmed=!!((Array.isArray(item?.installedGems)&&item.installedGems.length)||(Array.isArray(item?.sockets)&&item.sockets.length)),enchanted=!!item?.enchant;
   const boss=item?.bossLoot===true,valuable=equipmentRarityScore(item)>=3;
   const unique=!!getUniqueEquipmentProperty(item);
   return{locked,preset,refined,gemmed,enchanted,boss,valuable,unique,autoPinned:locked||preset||refined||gemmed||enchanted||unique,autoProtected:locked||preset||refined||gemmed||enchanted||boss||valuable||unique};
  }
  function protectionForItem(characterId,itemId){
   const character=getChar(characterId),item=[...(character.bag||[]),...(character.gear||[])].find(x=>x?.id===itemId);
   if(!item)throw new Error("Предмет не найден");
   return itemProtection(character,item);
  }
  function setItemLock(characterId,itemId,value){
   const character=getChar(characterId);assertUniqueItemLayout(character);const item=[...(character.bag||[]),...(character.gear||[])].find(x=>x?.id===itemId);
   if(!item)throw new Error("Предмет не найден");
   if(!isEquipmentItem(item)&&item.type!=="enhancement_stone")throw new Error("Защита доступна для снаряжения и камней усиления");
   item.locked=value===undefined?!item.locked:!!value;
   syncCheckpointSnapshot(character);return clone(item);
  }
  function salvagePermission(character,item,options={}){
   if(!isEquipmentItem(item)||!itemQuantity(item))return{allowed:false,reason:"Разбирать можно только экипировку"};
   const p=itemProtection(character,item);
   if(p.locked)return{allowed:false,reason:"Предмет защищён. Сначала сними защиту"};
   if(p.boss||p.unique)return{allowed:false,reason:"Награду босса или уникальный предмет нельзя разобрать"};
   if(p.preset)return{allowed:false,reason:"Предмет сохранён в наборе экипировки"};
   if(!Number.isFinite(balance.materials.salvage[item.rarity]))return{allowed:false,reason:"Предмет этой редкости нельзя разобрать"};
   if(options.automatic&&p.autoProtected)return{allowed:false,reason:"Ценный предмет исключён из автоматического разбора"};
   return{allowed:true,needsConfirmation:p.refined||p.gemmed||p.enchanted||p.valuable};
  }
  function canSalvageItem(characterId,itemId,options){
   const c=getChar(characterId),item=c.bag.find(x=>x&&x.id===itemId);
   return salvagePermission(c,item,options);
  }
  function consumeBagQuantity(character,item,count=1){
   const quantity=itemQuantity(item);
   if(!Number.isSafeInteger(count)||count<=0||count>quantity||!character.bag.includes(item))throw new Error("Недостаточно предметов");
   if(count===quantity)character.bag.splice(character.bag.indexOf(item),1);else item.quantity=quantity-count;
  }
  // Inventory chests are owned items, separate from shop and daily reward purchases.
  function inventoryChestKind(item){
   if(!item||item.slot!=null)return null;
   if(item.type==="epic_chest")return"epic";
   if(["secret_chest","secret_room_chest","secret_cache"].includes(item.type))return"secret";
   if(["treasure_chest","treasure_cache"].includes(item.type))return item.name==="Сундук тайной комнаты"?"secret":"treasure";
   return null;
  }
  function inventoryChestDescription(item){
   const kind=inventoryChestKind(item);
   if(kind==="secret")return"Награда: 12 ядер монстра, 2 камня заточки и 1 долото.";
   if(kind==="treasure")return"Награда: 6 ядер монстра, 1 камень заточки и 100 серебра.";
   if(kind==="epic")return"Одна эпическая Реликвия Бездонной короны в случайной ячейке, уровня героя.";
   return null;
  }
  function openInventoryChest(characterId,itemId){
   const character=getChar(characterId);assertUniqueItemLayout(character);
   const source=character.bag.find(item=>item?.id===itemId),kind=inventoryChestKind(source);
   if(typeof itemId!=="string"||!itemId||!kind)throw new Error("Сундук не найден в рюкзаке");
   if(source.locked===true)throw new Error("Сундук защищён");
   const quantity=itemQuantity(source);
   if(!quantity)throw new Error("Некорректное количество сундуков");
   // Build the reward transaction on a new bag. A quantity is consumed only
   // after every reward has been prepared. Existing full/locked stacks survive.
   const bag=character.bag.slice(),occupied=new Set([...bag,...character.gear].filter(Boolean).map(item=>item.id));
   const nextId=()=>{let key=id();while(occupied.has(key))key=id();occupied.add(key);return key;};
   const sourceIndex=bag.indexOf(source);
   if(quantity===1)bag.splice(sourceIndex,1);else bag[sourceIndex]={...source,quantity:quantity-1};
   const rewards=[],addStack=(type,amount,limit)=>{
    let left=amount;
    for(let i=0;i<bag.length&&left;i++){
     const stack=bag[i],current=itemQuantity(stack);
     if(stack?.type!==type||stack.locked===true||!current||current>=limit)continue;
     const added=Math.min(left,limit-current);bag[i]={...stack,quantity:current+added};left-=added;
    }
    while(left){const added=Math.min(left,limit);bag.push({id:nextId(),type,quantity:added});left-=added;}
    rewards.push({type,quantity:amount});
   };
   const silver=kind==="treasure"?100:0,ownedSilver=Number(character.silver);
   if(silver&&(!Number.isFinite(ownedSilver)||ownedSilver<0||ownedSilver+silver>Number.MAX_SAFE_INTEGER))throw new Error("Не удалось зачислить серебро");
   if(kind==="epic"){
    // Keep the existing battle pass chest reward/archetype and its discovery.
    const lv=Math.max(1,Number(character.level)||1),slots=["weapon","chest","head","legs","hands","accessory"];
    const item={id:nextId(),name:"Реликвия Бездонной короны",rarity:"Эпическая",slot:slots[Math.min(slots.length-1,Math.floor(random()*slots.length))],itemLevel:lv,stats:{attack:Math.round(lv*2.4),defense:Math.round(lv*1.7),health:Math.round(lv*5)},bossLoot:true,unique:true,sockets:[],socketsAvailable:0,refine:0};
    bag.push(item);rewards.push(clone(item));
   }else{
    addStack("craft_material",kind==="secret"?12:6,CRAFT_MATERIAL_STACK_LIMIT);
    addStack("refine_stone",kind==="secret"?2:1,Number.MAX_SAFE_INTEGER);
    if(kind==="secret")addStack("chisel",1,Number.MAX_SAFE_INTEGER);
   }
   const previousBag=character.bag,previousSilver=character.silver,previousSnapshot=character.run?.snapshot;
   const previousBook=state.account.discoveryBook,hasBook=Object.prototype.hasOwnProperty.call(state.account,"discoveryBook");
   // Prepare ancillary persistence on copies as well. This leaves a complete
   // rollback even if a malformed legacy checkpoint/discovery book rejects it.
   let nextSnapshot=previousSnapshot;
   if(silver&&previousSnapshot){
    const prepared={...character,bag,silver:ownedSilver+silver,run:{...character.run,snapshot:clone(previousSnapshot)}};
    syncCheckpointSnapshot(prepared);nextSnapshot=prepared.run.snapshot;
   }
   const nextBook=kind==="epic"&&previousBook!=null?clone(previousBook):previousBook;
   try{
    character.bag=bag;if(silver){character.silver=ownedSilver+silver;if(previousSnapshot)character.run.snapshot=nextSnapshot;}
    if(kind==="epic"){state.account.discoveryBook=nextBook;recordGenericChestDiscovery(characterId,rewards[0].id);}
   }catch(error){
    character.bag=previousBag;character.silver=previousSilver;
    if(silver&&previousSnapshot)character.run.snapshot=previousSnapshot;
    if(kind==="epic"){if(hasBook)state.account.discoveryBook=previousBook;else delete state.account.discoveryBook;}
    throw error;
   }
   return{kind,remaining:quantity-1,silver,rewards};
  }
  // Workshop plans are read-only until every required unlocked unit is present.
  function workshopStonePlan(character,quantity,level){
   const plan=[];let left=quantity;
   for(const item of character.bag||[]){
    if(item?.type!=="enhancement_stone"||item.locked===true||level!=null&&Number(item.level)!==level||!itemQuantity(item))continue;
    const count=Math.min(left,itemQuantity(item));plan.push({item,count});left-=count;if(!left)break;
   }
   if(left)throw new Error("Недостаточно незаблокированных камней: нужно "+quantity);
   return plan;
  }
  function workshopStoneInputs(characterId,quantity,level){
   const c=getChar(characterId);if(!Number.isInteger(quantity)||![1,3,10].includes(quantity))throw new Error("Неверное количество камней");
   return workshopStonePlan(c,quantity,level).map(({item,count})=>({item:clone(item),count}));
  }
  function consumeWorkshopStones(characterId,inputs){
   const c=getChar(characterId),plan=[],seen=new Set();
   if(!Array.isArray(inputs)||!inputs.length)throw new Error("Не выбраны камни");
   for(const input of inputs){
    const item=c.bag.find(x=>x&&x.id===input?.item?.id),count=Number(input?.count);
    if(!item||item.type!=="enhancement_stone"||item.locked===true||seen.has(item.id)||!Number.isSafeInteger(count)||count<=0||count>itemQuantity(item)||JSON.stringify(item)!==JSON.stringify(input.item))throw new Error("Набор камней изменился или предмет защищён");
    seen.add(item.id);plan.push({item,count});
   }
   for(const {item,count} of plan)consumeBagQuantity(c,item,count);
   return clone(inputs);
  }
  function legendaryWorkshopInputs(characterId){
   const c=getChar(characterId);
   const items=c.bag.filter(x=>x?.id&&isEquipmentItem(x)&&x.rarity==="Эпическая"&&!x.uniqueId&&!x.bossLoot&&!itemProtection(c,x).autoPinned&&itemQuantity(x)===1&&(!x.classId||x.classId===c.classId)&&(!x.class_id||x.class_id===c.classId));
   return clone(items);
  }
  function forgeLegendaryWorkshop(characterId,inputs){
   const c=getChar(characterId),available=legendaryWorkshopInputs(characterId);
   if(!Array.isArray(inputs)||inputs.length!==4||new Set(inputs.map(x=>x?.id)).size!==4||
     inputs.some(x=>!available.some(y=>y.id===x?.id&&JSON.stringify(y)===JSON.stringify(x))))throw new Error("Нужны четыре разных свободных эпических предмета. Проверь защиту и состав.");
   const chosen=inputs.map(x=>c.bag.find(y=>y?.id===x.id)),result=chosen[0];
   for(const item of chosen)consumeBagQuantity(c,item,1);
   result.rarity="Легендарная";result.crafted=true;
   for(const k of Object.keys(result.stats))if(Number.isFinite(result.stats[k])&&result.stats[k]>0)result.stats[k]=Math.ceil(result.stats[k]*1.25);
   c.bag.push(result);recordEquipmentCollection(c,result,{source:"craft"});syncCheckpointSnapshot(c);return clone(result);
  }
  function mythicWorkshopInputs(characterId){
   const c=getChar(characterId),items=c.bag.filter(item=>isEquipmentItem(item)&&item.rarity==="Легендарная"&&!itemProtection(c,item).autoPinned&&!item.bossLoot&&itemQuantity(item)===1);
   if(items.length<4)throw new Error("Нужны 4 свободных легендарных предмета без защиты, заточки и камней в рюкзаке");
   return clone(items.slice(0,4));
  }
  function forgeMythicWorkshop(characterId,inputs){
   const c=getChar(characterId);
   if(!Array.isArray(inputs)||inputs.length!==4||new Set(inputs.map(x=>x?.id)).size!==4)throw new Error("Нужны 4 разных легендарных предмета");
   const chosen=inputs.map(entry=>c.bag.find(x=>x?.id===entry?.id));
   if(chosen.some((item,i)=>!isEquipmentItem(item)||item.rarity!=="Легендарная"||itemProtection(c,item).autoPinned||item.bossLoot||itemQuantity(item)!==1||JSON.stringify(item)!==JSON.stringify(inputs[i])))throw new Error("Предмет защищён или набор изменился");
   const result=chosen[0];for(const item of chosen)consumeBagQuantity(c,item,1);
   result.rarity="Богоподобная";result.name=(result.name||"Легендарный предмет")+" · Вознесённый";
   Object.keys(result.stats||{}).forEach(k=>{if(Number.isFinite(result.stats[k]))result.stats[k]=Math.round(result.stats[k]*1.5);});
   c.bag.push(result);recordEquipmentCollection(c,result,{source:"mythic"});syncCheckpointSnapshot(c);return clone(result);
  }
  function equipmentRarityScore(item){return({"Обычная":1,"Редкая":2,"Эпическая":3,"Легендарная":4,"Богоподобная":5}[item?.rarity]||0);}
  function equipBest(characterId,options={}){
   const character=getChar(characterId),oldGear=(character.gear||[]).filter(Boolean),oldBag=(character.bag||[]).filter(Boolean);
   const unchanged=extra=>({equipped:0,gear:clone(character.gear||[]),bag:oldBag.length,...extra});
   if(character.level<2)return unchanged({locked:true});
   const all=[...oldBag,...oldGear],ids=new Set();
   // An inconsistent duplicate ID must never be silently discarded by equipment selection.
   for(const item of all){if(!item?.id)continue;const key=String(item.id);if(ids.has(key))return unchanged({conflict:true});ids.add(key);}
   const valid=item=>{const cls=item?.classId||item?.class_id,slot=item?.slot;return !!(item?.id&&item.stats&&item.rarity&&!item.legacyEquipment&&(!Number.isInteger(slot)||slot>=0&&slot<9)&&equipmentSlotIndex(item)>=0&&(!cls||cls===character.classId));};
   const pinned=new Map();
   for(let slot=0;slot<9;slot++){
    const item=character.gear?.[slot];
    if(valid(item)&&equipmentSlotIndex(item)===slot&&(options.fillEmpty||itemProtection(character,item).autoPinned||!equipmentSlotAvailable(character,item)))pinned.set(slot,item);
   }
   if(pinned.get(0)?.twoHanded&&pinned.has(6))return unchanged({conflict:true});
   const candidates=all.filter(item=>valid(item)&&equipmentSlotAvailable(character,item)&&!itemProtection(character,item).autoPinned),chosen=new Map(pinned);
   for(let slot=0;slot<9;slot++){
    if(chosen.has(slot))continue;
    const options=candidates.filter(item=>equipmentSlotIndex(item)===slot&&!(slot===0&&pinned.has(6)&&item.twoHanded)).sort((a,b)=>
     equipmentScore(b)-equipmentScore(a)||equipmentRarityScore(b)-equipmentRarityScore(a)||(Number(b.itemLevel)||0)-(Number(a.itemLevel)||0));
    if(options[0])chosen.set(slot,options[0]);
   }
   if(chosen.get(0)?.twoHanded)chosen.delete(6);
   const selected=new Set(chosen.values());
   // Partition source objects, including malformed/ineligible worn gear, rather
   // than deduplicating by IDs or only recovering items from candidate slots.
   character.gear=Array.from({length:9},(_,slot)=>chosen.get(slot)||null);
   character.gear.forEach(item=>{if(item){item.cardId=item.cardId||equipmentCardId(item);if(oldBag.includes(item)&&(item.stashOwner||item.transfers>0))item.bound=true;}});
   character.bag=all.filter(item=>!selected.has(item));
   if(character.run.playerHp>0)character.run.playerHp=Math.min(character.run.playerHp,maxHp(character));
   syncCheckpointSnapshot(character);
   return{equipped:character.gear.filter(Boolean).length,gear:clone(character.gear),bag:character.bag.length};
  }
  function unequipItem(characterId,slotValue){
   const character=getChar(characterId);assertUniqueItemLayout(character);const slot=equipmentSlotIndex({slot:slotValue});
   if(slot<0||slot>=9)throw new Error("Неизвестный слот экипировки");
   const item=character.gear[slot];
   if(!item)throw new Error("В этом слоте нет предмета");
   item.cardId=item.cardId||equipmentCardId(item);
   character.gear[slot]=null;character.bag=character.bag||[];character.bag.push(item);
   if(character.run.playerHp>0)character.run.playerHp=Math.min(character.run.playerHp,maxHp(character));
   syncCheckpointSnapshot(character);
   return clone(item);
  }
  function purchaseRelic(characterId,relicId){
   const character=getChar(characterId),relic=RELICS_DATABASE[relicId];
   if(!relic)throw new Error("Реликвия не найдена");
   if(!relicEligible(relic,character))throw new Error("Эта реликвия предназначена для другой специализации");
   if((character.relics||[]).includes(relicId))throw new Error("Эта реликвия уже принадлежит персонажу");
   if(Number(character.silver)<300)throw new Error("Недостаточно серебра: нужно 300");
   character.silver-=300;character.relics.push(relicId);recordRelicDiscovery(character.id,relicId,{source:"merchant"});
   syncCheckpointSnapshot(character,{includeHealth:true});
   return clone(relic);
  }
  // Keep old pendingRelicChoices as the authoritative persisted choice list.
  // A serial is only assigned for an actual pending list (including legacy saves).
  function bossRelicOffer(character,stage=null){
   const choices=[...new Set((character.run.pendingRelicChoices||[]).filter(id=>typeof id==="string"&&RELICS_DATABASE[id]))].slice(0,3);
   if(!character.run.pendingRelicChoices?.length)return null;
   let offer=character.run.pendingRelicOffer;
   if(offer?.version!==1||offer.characterId!==character.id||typeof offer.id!=="string"||!Array.isArray(offer.choices)||offer.choices.join("\0")!==choices.join("\0")){
    const serial=Math.max(0,Number.isSafeInteger(character.relicRewardOfferSerial)?character.relicRewardOfferSerial:0)+1;
    character.relicRewardOfferSerial=serial;
    offer=character.run.pendingRelicOffer={version:1,id:String(character.id)+":relic:"+serial,characterId:character.id,stage:Number.isInteger(stage)&&stage>0?stage:null,choices};
   }
   const available=choices.filter(id=>!character.relics.includes(id)&&relicEligible(RELICS_DATABASE[id],character));
   return clone({...offer,available});
  }
  function getBossRelicOffer(characterId){return bossRelicOffer(getChar(characterId));}
  function dismissUnavailableBossRelicOffer(characterId,expectedOfferId){
   const character=getChar(characterId),offer=bossRelicOffer(character);
   if(!offer||offer.id!==expectedOfferId||offer.available.length)throw new Error("Сначала выбери доступную реликвию");
   character.run.pendingRelicChoices=null;character.run.pendingRelicOffer=null;delete character.run.pendingRelicDiscoveryFloor;return true;
  }
  function claimRelic(characterId,relicId,expectedOfferId){
   const character=getChar(characterId),choices=Array.isArray(character.run.pendingRelicChoices)?character.run.pendingRelicChoices:[];
   const offer=bossRelicOffer(character);
   if(expectedOfferId!==undefined&&offer?.id!==expectedOfferId)throw new Error("Предложение награды уже устарело");
   if(!choices.includes(relicId)||!offer?.choices.includes(relicId))throw new Error("Эта реликвия не входит в награду босса");
   if((character.relics||[]).includes(relicId))throw new Error("Эта реликвия уже принадлежит персонажу");
   const relic=RELICS_DATABASE[relicId];if(!relic)throw new Error("Реликвия не найдена");
   if(!relicEligible(relic,character))throw new Error("Эта реликвия предназначена для другой специализации");
   character.relics.push(relicId);recordRelicDiscovery(character.id,relicId,{source:"boss_reward",floor:character.run.pendingRelicDiscoveryFloor});character.run.pendingRelicChoices=null;character.run.pendingRelicOffer=null;delete character.run.pendingRelicDiscoveryFloor;
   syncCheckpointSnapshot(character,{includeHealth:true});
   return clone(relic);
  }
  function salvageGrayItems(characterId,options={}){
   const character=getChar(characterId),threshold=Number(options.maxItemLevel);
   try{assertUniqueItemLayout(character);}catch(_){return{count:0,materials:0,conflict:true};}
   const gray=(character.bag||[]).filter(item=>item?.rarity==="Обычная"&&salvagePermission(character,item,{automatic:true}).allowed&&(!options.automatic||!Number.isFinite(threshold)||Number(item.itemLevel||1)<threshold));
   const count=gray.reduce((sum,item)=>sum+itemQuantity(item),0),quantity=gray.reduce((sum,item)=>sum+(balance.materials.salvage[item.rarity]||0)*itemQuantity(item),0);
   if(!count)return{count:0,materials:0};
   character.bag=character.bag.filter(item=>!gray.includes(item));addCraftMaterialStack(character,quantity);
   character.stats.items_salvaged=(character.stats.items_salvaged||0)+count;recordWeeklyProgress(character,"items_salvaged",count);return{count,materials:quantity,itemIds:gray.map(item=>item.id)};
  }
  function salvageItem(characterId,itemId,options={}){
   const character=getChar(characterId);assertUniqueItemLayout(character);const item=character.bag.find(entry=>entry?.id===itemId),permission=salvagePermission(character,item,options);
   if(!permission.allowed)throw new Error(permission.reason);
   if(permission.needsConfirmation&&options.confirmed!==true)throw new Error("Подтверди разбор ценного предмета: улучшения будут утрачены");
   const quantity=balance.materials.salvage[item.rarity],rarity=item.rarity;
   consumeBagQuantity(character,item,1);addCraftMaterialStack(character,quantity);
   character.stats.items_salvaged=(character.stats.items_salvaged||0)+1;recordWeeklyProgress(character,"items_salvaged",1);
   return{quantity,rarity};
  }
  function leaderboard(){
   return state.characters.map(character=>({id:character.id,name:character.name,classId:character.classId,level:character.level,combatPower:combatPower(character),completionMs:character.stats.completionMs||0}))
    .sort((a,b)=>b.combatPower-a.combatPower||a.completionMs-b.completionMs);
  }
  function saveSnapshot(){return clone(state);}
    // Event and altar shops deliberately share a single account ledger. Purchases
  // never spend, grant, or convert premium diamonds. Only claim receipts mint seals.
  // All caps are UTC civil-day/ISO-week and account-wide; old saves lack this ledger.
  const CHRONICLE_TITLES=Object.freeze([{id:"scribe",name:"Летописец Башни"},{id:"keeper",name:"Хранитель Хроник"},{id:"pilgrim",name:"Странник Печатей"}]);
  const chronicleNumber=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000;
  const chronicleDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d);
  function chronicleContext(){
   const time=now(),day=Number.isFinite(time)?dayKey(time):"",week=Number.isFinite(time)?weekKey():"",old=state.account?.chronicleShop;
   const initial={version:1,seq:0,day,week,seals:0,dust:0,sealsEarned:0,sealsSpent:0,dustEarned:0,dustSpent:0,dailyEarn:[],weeklyEarn:[],dailyUse:{},weeklyUse:{},titles:[],activeTitle:null,lastReceipt:null};
   if(!state.account||!Number.isFinite(time))return{valid:false,reason:"Дата магазина недоступна",ledger:initial};
   if(old===undefined)return{valid:true,ledger:initial};
   const usage=(value,limits)=>value&&typeof value==="object"&&!Array.isArray(value)&&Object.entries(value).every(([k,n])=>Object.hasOwn(limits,k)&&Number.isSafeInteger(n)&&n>=0&&n<=limits[k]);
   const list=(value,valid)=>Array.isArray(value)&&new Set(value).size===value.length&&value.every(valid);
   const dailyLimits={cores:3,silver:2,merge:3,scrap:5,dustCard:1,dustRelic:1},weekLimits={skin:1,frame:1,familiar:1,title:1,materials:1,guard:1,card:1,relic:1};
   if(!old||old.version!==1||![old.seq,old.seals,old.dust,old.sealsEarned,old.sealsSpent,old.dustEarned,old.dustSpent].every(chronicleNumber)||old.seals+old.sealsSpent!==old.sealsEarned||old.dust+old.dustSpent!==old.dustEarned||!chronicleDate(old.day)||!chronicleDate(old.week)||!list(old.dailyEarn,x=>(balance.heroic?.daily_quests||[]).some(q=>q.id===x))||!list(old.weeklyEarn,x=>(balance.weekly_quests?.quests||[]).some(q=>q.id===x))||!usage(old.dailyUse,dailyLimits)||!usage(old.weeklyUse,weekLimits)||!list(old.titles,x=>CHRONICLE_TITLES.some(t=>t.id===x))||old.activeTitle!==null&&!old.titles.includes(old.activeTitle))return{valid:false,reason:"Журнал обменов повреждён; операции приостановлены",ledger:initial};
   if(day<old.day||week<old.week)return{valid:false,reason:"Дата устройства отстаёт от последней операции",ledger:clone(old)};
   const ledger=clone(old);if(day!==ledger.day){ledger.day=day;ledger.dailyEarn=[];ledger.dailyUse={};}if(week!==ledger.week){ledger.week=week;ledger.weeklyEarn=[];ledger.weeklyUse={};}
   return{valid:true,ledger};
  }
  function grantChronicleSeal(period,questId){
   // Called only after the existing genuine quest claim succeeds, never on a view or preview.
   if(options.recordArtisanContracts===false)return 0;
   const ctx=chronicleContext(),l=ctx.ledger,weekly=period==="weekly",list=weekly?l.weeklyEarn:l.dailyEarn,amount=weekly?8:2;
   if(!ctx.valid||list.includes(questId)||!chronicleNumber(l.sealsEarned+amount)||!chronicleNumber(l.seq+1))return 0;
   list.push(questId);l.seals+=amount;l.sealsEarned+=amount;l.seq++;
   l.lastReceipt={id:"chronicle-quest:"+l.seq,kind:period,name:"Печати за задание",amount,date:l.day};state.account.chronicleShop=l;return amount;
  }
  const chronicleActiveTitle=()=>{const l=chronicleContext().ledger;return CHRONICLE_TITLES.find(t=>t.id===l.activeTitle)?.name||"";};
  function chronicleToken(l,mode,key){return [l.day,l.week,l.seq,mode,key].join("|");}
  const chronicleAmount=(bag,predicate)=>bag.filter(x=>x?.locked!==true&&predicate(x)).reduce((n,x)=>n+itemQuantity(x),0);
  const chronicleStoneKey=x=>typeof x?.stoneType?.id==="string"?x.stoneType.id:"";
  function chronicleCards(c){
   // All rare-card unlock floors are <=12; require that milestone to avoid bypassing story gates.
   if(Math.max(Number(c.progress?.highestEver)||0,Number(c.progress?.currentStage)||0)<12)return[];
   const owned=new Set([...(Array.isArray(state.account.unlockedCards)?state.account.unlockedCards:[]),...(state.characters||[]).flatMap(h=>Array.isArray(h.unlockedCards)?h.unlockedCards:[])]);
   return Object.values(discoveryCatalog||{}).filter(x=>x&&x.rarity==="rare"&&!x.eliteTrophy&&!x.signature&&!x.starter&&knownDiscoveryCard(x.id)&&!owned.has(x.id)&&[x.classId,x.class_id].every(v=>!v||v==="common"||v===c.classId)&&(!x.branchId||x.branchId===c.branch)).sort((a,b)=>a.id.localeCompare(b.id));
  }
  function chronicleRelics(c){return Object.values(RELICS_DATABASE).filter(r=>relicEligible(r,c)&&!(c.relics||[]).includes(r.id)).sort((a,b)=>a.id.localeCompare(b.id));}
  function chronicleRotate(items,l,limit=1){if(!items.length)return[];const start=Math.floor(Date.parse(l.week+"T00:00:00Z")/604800000)%items.length;return [...items.slice(start),...items.slice(0,start)].slice(0,limit);}
  function chronicleShopView(characterId,mode){
   const c=getChar(characterId),ctx=chronicleContext(),l=ctx.ledger,bag=Array.isArray(c.bag)?c.bag:[];
   const blocked=ctx.reason||((state.activeCharacterId!==c.id||c.run?.stage||c.run?.id==="training"||c.run?.dailyChallengeActive)?"Доступно у выбранного героя между этажами":null);
   const rows=[],ownedCosmetic=Array.isArray(state.account.cosmetics)?state.account.cosmetics:[],cardPool=chronicleCards(c),relicPool=chronicleRelics(c);
   function add(key,group,kind,name,description,cost,unit,limit,extra={},reason=null){
    const event=mode==="event",used=(event?l.weeklyUse:l.dailyUse)[group]||0,remaining=Math.max(0,limit-used);
    const canAfford=unit==="seals"?l.seals>=cost:unit==="dust"?l.dust>=cost:unit==="silver"?Number(c.silver)>=cost:unit==="cores"?chronicleAmount(bag,x=>x.type==="craft_material")>=cost:unit==="stones"?chronicleAmount(bag,x=>x.type==="enhancement_stone"&&chronicleStoneKey(x)===extra.stoneId&&Number(x.level||1)===extra.level)>=cost:true;
    const why=blocked||(remaining===0?"Лимит исчерпан":reason||(!canAfford?"Недостаточно ресурсов":null));
    rows.push({key,group,kind,name,description,cost,unit,remaining,limit,available:!why,reason:why,token:chronicleToken(l,mode,key),...extra});
   }
   if(mode==="event"){
    const items=Array.isArray(balance.cosmetics?.items)?balance.cosmetics.items:[];
    for(const [kind,cost] of [["weapon_skin",40],["frame",35]]){
     const group=kind==="weapon_skin"?"skin":"frame",item=chronicleRotate(items.filter(x=>x.type===kind),l)[0];
     if(item)add(group+":"+item.id,group,"cosmetic",item.name,"Коллекционный облик · только внешний вид",cost,"seals",1,{itemId:item.id},ownedCosmetic.includes(item.id)?"Уже в коллекции":null);
    }
    const familiar=chronicleRotate(familiarCatalog,l)[0];if(familiar)add("familiar:"+familiar.id,"familiar","familiar",familiar.name,familiar.description,64,"seals",1,{itemId:familiar.id},ownsFamiliar(familiar.id)?"Уже в коллекции":null);
    const title=chronicleRotate(CHRONICLE_TITLES,l)[0];if(title)add("title:"+title.id,"title","title",title.name,"Почётный титул аккаунта · без боевых бонусов",22,"seals",1,{itemId:title.id},l.titles.includes(title.id)?"Титул уже получен":null);
    add("materials","materials","material_bundle","Сундук хрониста","Гарантированно: 20 ядер монстра, 3 камня заточки, 1 долото",12,"seals",1);
    add("guard","guard","guard","Печать кузнеца","Защищает предмет при одной неудачной заточке",24,"seals",1);
    for(const card of chronicleRotate(cardPool,l,3))add("card:"+card.id,"card","card",card.name,"Редкая карта в коллекцию аккаунта · один выбор за неделю",18,"seals",1,{itemId:card.id});
    for(const relic of chronicleRotate(relicPool,l,3))add("relic:"+relic.id,"relic","relic",relic.name,relic.description,26,"seals",1,{itemId:relic.id});
   }else if(mode==="exchange"){
    add("cores","cores","cores","Камни заточки ×2","20 ядер монстра → 2 камня заточки",20,"cores",3);
    add("silver","silver","silver","Ядра монстра ×10","1000 серебра → 10 ядер монстра",1000,"silver",2);
    const count=Math.max(1,Number(balance.equipment.stone_merge_count)||5),max=Math.max(1,Number(balance.equipment.stone_max_level)||5),keys=new Set();
    for(const stone of bag){const stoneId=chronicleStoneKey(stone),level=Number(stone?.level||1),type=(balance.equipment.stone_types||[]).find(x=>x.id===stoneId),key="merge:"+stoneId+":"+level;if(stone?.type!=="enhancement_stone"||stone.locked===true||!type||!Number.isSafeInteger(level)||level<1||level>=max||keys.has(key))continue;keys.add(key);add(key,"merge","merge",type.name||"Камень усиления","Камни ур. "+level+" ×"+count+" → 1 камень ур. "+(level+1),count,"stones",3,{stoneId,level,itemId:stone.id});}
    for(const item of bag){const rarity={"Обычная":1,"Редкая":3,"Эпическая":8,common:1,rare:3,epic:8}[item?.rarity],p=itemProtection(c,item),permit=salvagePermission(c,item);if(!rarity||!permit.allowed||p.autoPinned||p.boss||p.unique||!item.id)continue;add("scrap:"+item.id,"scrap","scrap",item.name||"Снаряжение","Разбор 1 предмета → "+rarity+" праха переплавки",1,"item",5,{itemId:item.id,dustGain:rarity});}
    for(const card of chronicleRotate(cardPool,l,6))add("dust-card:"+card.id,"dustCard","card",card.name,"Разблокирует выбранную редкую карту аккаунта",15,"dust",1,{itemId:card.id});
    for(const relic of chronicleRotate(relicPool,l,6))add("dust-relic:"+relic.id,"dustRelic","relic",relic.name,relic.description,30,"dust",1,{itemId:relic.id});
   }
   return{valid:ctx.valid,reason:blocked,seals:l.seals,dust:l.dust,day:l.day,week:l.week,nextDay:Date.parse(l.day+"T00:00:00Z")+86400000,nextWeek:Date.parse(l.week+"T00:00:00Z")+604800000,rows,titles:CHRONICLE_TITLES.filter(t=>l.titles.includes(t.id)).map(t=>({...t,active:l.activeTitle===t.id,token:chronicleToken(l,"title",t.id)})),lastReceipt:l.lastReceipt,dailyEarned:[...l.dailyEarn],weeklyEarned:[...l.weeklyEarn]};
  }
  function chronicleEquipTitle(characterId,titleId,token){const c=getChar(characterId),ctx=chronicleContext(),l=ctx.ledger;if(!ctx.valid||state.activeCharacterId!==c.id||c.run?.stage||token!==chronicleToken(l,"title",titleId)||!l.titles.includes(titleId)||!chronicleNumber(l.seq+1))throw new Error("Титул недоступен");l.activeTitle=titleId;l.seq++;state.account.chronicleShop=l;return{title:chronicleActiveTitle()};}
  function chronicleShopCommit(characterId,mode,key,token,confirmed=false){
   if(!["event","exchange"].includes(mode))throw new Error("Неизвестный магазин");
   const c=getChar(characterId),view=chronicleShopView(characterId,mode),offer=view.rows.find(x=>x.key===key),ctx=chronicleContext(),l=ctx.ledger;
   if(!offer||!ctx.valid||token!==offer.token||token!==chronicleToken(l,mode,key))throw new Error("Предложение изменилось. Открой магазин заново");
   if(!offer.available)throw new Error(offer.reason||"Операция недоступна");
   if(offer.kind==="scrap"&&!confirmed)throw new Error("Подтверди разбор предмета");
   if(!chronicleNumber(l.seq+1))throw new Error("Лимит журнала");
   assertUniqueItemLayout(c);const bag=c.bag.map(x=>x==null?x:clone(x)),occupied=new Set([...(state.stash||[]),...(state.characters||[]).flatMap(h=>[...(h.bag||[]),...(h.gear||[])])].map(x=>x?.id).filter(Boolean));
   const receiptId="chronicle:"+String(c.id)+":"+(l.seq+1);let serial=0;
   const nextId=()=>{let value=receiptId+":"+(++serial);while(occupied.has(value))value=receiptId+":"+(++serial);occupied.add(value);return value;};
   function consume(predicate,count){for(let i=0;i<bag.length&&count>0;){const item=bag[i];if(item?.locked===true||!predicate(item)||!itemQuantity(item)){i++;continue;}const used=Math.min(itemQuantity(item),count);count-=used;if(used===itemQuantity(item))bag.splice(i,1);else{item.quantity=itemQuantity(item)-used;i++;}}if(count)throw new Error("Ресурсы изменились");}
   function give(type,quantity,extra={}){const limit=type==="craft_material"?CRAFT_MATERIAL_STACK_LIMIT:1000;let left=quantity;if(type==="craft_material")for(const item of bag){if(item?.type!==type||item.locked===true||!itemQuantity(item)||itemQuantity(item)>=limit)continue;const n=Math.min(left,limit-itemQuantity(item));item.quantity=itemQuantity(item)+n;left-=n;if(!left)return;}while(left){const n=Math.min(limit,left);bag.push({id:nextId(),type,quantity:n,...extra});left-=n;}}
   let silver=c.silver,cosmetics=null,familiar=null,card=null,relic=null,scrap=false;
   if(offer.unit==="seals"){l.seals-=offer.cost;l.sealsSpent+=offer.cost;}else if(offer.unit==="dust"){l.dust-=offer.cost;l.dustSpent+=offer.cost;}else if(offer.unit==="silver"){if(!Number.isSafeInteger(silver)||silver<offer.cost)throw new Error("Недостаточно серебра");silver-=offer.cost;}else if(offer.unit==="cores")consume(x=>x.type==="craft_material",offer.cost);
   switch(offer.kind){
    case "cosmetic":cosmetics=[...(Array.isArray(state.account.cosmetics)?state.account.cosmetics:[]),offer.itemId];break;
    case "familiar":familiar=offer.itemId;break;
    case "title":l.titles.push(offer.itemId);l.activeTitle=offer.itemId;break;
    case "material_bundle":give("craft_material",20);give("refine_stone",3);give("chisel",1);break;
    case "guard":give("refine_guard",1);break;
    case "cores":give("refine_stone",2);break;
    case "silver":give("craft_material",10);break;
    case "merge":{const type=(balance.equipment.stone_types||[]).find(x=>x.id===offer.stoneId);if(!type)throw new Error("Камень недоступен");consume(x=>x.type==="enhancement_stone"&&chronicleStoneKey(x)===offer.stoneId&&Number(x.level||1)===offer.level,offer.cost);give("enhancement_stone",1,{stoneType:clone(type),level:offer.level+1});break;}
    case "scrap":{const original=c.bag.find(x=>x?.id===offer.itemId);if(!original||!salvagePermission(c,original).allowed||itemProtection(c,original).autoPinned)throw new Error("Предмет защищён");consume(x=>x.id===offer.itemId,1);if(!chronicleNumber(l.dustEarned+offer.dustGain))throw new Error("Хранилище праха заполнено");l.dust+=offer.dustGain;l.dustEarned+=offer.dustGain;scrap=true;break;}
    case "card":card=offer.itemId;break;
    case "relic":relic=offer.itemId;break;
    default:throw new Error("Неизвестный товар");
   }
   const counts=mode==="event"?l.weeklyUse:l.dailyUse;counts[offer.group]=(counts[offer.group]||0)+1;l.seq++;
   const receipt={id:receiptId,mode,key,name:offer.name,date:l.day,cost:offer.cost,unit:offer.unit};l.lastReceipt=receipt;
   // Everything is prepared and validated above; no RNG, refunds or duplicate debit.
   c.bag=bag;c.silver=silver;if(cosmetics)state.account.cosmetics=cosmetics;if(familiar)ensureFamiliarChest().owned.push(familiar);
   if(card){state.account.unlockedCards=[...new Set([...(Array.isArray(state.account.unlockedCards)?state.account.unlockedCards:[]),card])];recordCardDiscovery(c.id,card,{kind:"accessed",source:mode==="event"?"event_shop_access":"altar_access"});}
   if(relic){c.relics=[...(c.relics||[]),relic];recordRelicDiscovery(c.id,relic,{source:"event"});}
   if(scrap){c.stats.items_salvaged=(c.stats.items_salvaged||0)+1;recordWeeklyProgress(c,"items_salvaged",1);}
   state.account.chronicleShop=l;syncCheckpointSnapshot(c,{includeHealth:true});return{receipt:clone(receipt),seals:l.seals,dust:l.dust};
  }

  // Read-only appearance for existing familiar art. A locked species uses
  // its juvenile preview; no ownership, bond, progression or selection writes.
  function familiarArtView(c,id){
   const f=familiarById(id);if(!f)return null;
   const owned=Array.isArray(state.account.familiarChest?.owned)&&state.account.familiarChest.owned.includes(id);
   const bond=owned?familiarBond(c,id):{age:1,life:{}};
   return {id:f.id,age:bond.age,form:bond.life?.form||bond.age};
  }
  function accountRefugeView(){
   if(!refugeNG)return null;
   const achievementList=balance.achievements?.achievements||[],known=achievementList.map(x=>x.id);
   // Familiar ownership normalization is the established account migration.
   ensureFamiliarChest();
   const v=refugeNG.refugeView(state,known);
   const trophies=v.heroes.flatMap(c=>huntGear.filter((item,index)=>(c.towerTrail?.trophies||[]).some(t=>t?.id===item.id&&Number.isInteger(t.floor)&&t.floor>=huntFloors[index]&&t.floor<huntFloors[index]+4)).map(item=>({heroId:c.id,heroName:c.name,itemId:item.itemId,name:item.name})));
   const medals=v.heroes.flatMap(c=>achievementList.filter(x=>Array.isArray(c.achievements)&&c.achievements.includes(x.id)).map(x=>({heroId:c.id,heroName:c.name,id:x.id,name:x.name})));
   return {selected:v.selected,decorations:v.decorations,heroes:v.heroes.map(c=>({id:c.id,name:c.name,classId:c.classId,gender:c.gender,level:c.level,highestEver:c.progress?.highestEver||0,newGamePlus:newGamePlusView(c.id)})),
    familiars:v.familiars.map(id=>{
     const bonds=v.heroes.map(c=>({heroId:c.id,bond:familiarBond(c,id)}));
     const age=Math.max(1,...bonds.map(x=>x.bond.age));
     // Preserve the account-wide maximum age. If multiple heroes mastered a
     // different visual form, prefer the active hero's valid form; otherwise
     // keep the first valid mastered form in the existing roster order.
     const mastered=bonds.filter(x=>x.bond.age===age&&[4,5].includes(x.bond.life?.form));
     const appearance=mastered.find(x=>x.heroId===state.activeCharacterId)||mastered[0];
     return {id,name:familiarById(id).name,age,form:appearance?.bond.life.form||age};
    }),trophies,medals};
  }
  function selectRefugeDecoration(id){return !!refugeNG?.selectDecoration(state,id,(balance.achievements?.achievements||[]).map(x=>x.id));}
  // Auth/cloud hydration preserves the live engine object and its registered
  // card catalog/handlers. Apply exactly the same legacy migrations as boot.
  // Never expose a partially migrated snapshot if a malformed record throws.
  function hydrateSnapshot(snapshot){
   if(!snapshot||typeof snapshot!=="object"||!Array.isArray(snapshot.characters))throw new Error("Сохранение не содержит список персонажей");
   const raw=JSON.stringify(snapshot),candidate=JSON.parse(raw),previous={...state};
   Object.values(candidate).forEach(reserveExisting);
   function replace(next){for(const key of Object.keys(state))delete state[key];Object.assign(state,next);}
   try{
    replace(candidate);normalizeHydratedState();ensureFamiliarChest();normalizeRefinementHistory();
    return JSON.stringify(state)!==raw;
   }catch(error){replace(previous);throw error;}
  }
  return{state,balance,hydrateSnapshot,accountRefugeView,selectRefugeDecoration,newGamePlusView,startNewGamePlus,abandonNewGamePlus,chronicleShopView,chronicleShopCommit,chronicleActiveTitle,chronicleEquipTitle,matchmakePvpBot,startArenaDuel,playArenaRound,familiarChestOffer:characterId=>familiarChestOffer(getChar(characterId)),openFamiliarChest:characterId=>openFamiliarChest(getChar(characterId)),familiarOffer:characterId=>familiarOffer(getChar(characterId)),familiarArtView:(characterId,id)=>{const c=state.characters.find(hero=>hero.id===characterId);return c?familiarArtView(c,id):null},chooseFamiliar:(characterId,value)=>chooseFamiliar(getChar(characterId),value),familiarOpening:characterId=>familiarOpening(getChar(characterId)),chooseHuntTrophy:(characterId,value)=>chooseHuntTrophy(getChar(characterId),value),huntTrophyOpening:characterId=>huntTrophyOpening(getChar(characterId)),familiarPrice:(characterId,cost,isX)=>familiarPrice(getChar(characterId),cost,isX),familiarSpend:(characterId,cost,isX)=>familiarSpend(getChar(characterId),cost,isX),accountLevel,getClassMastery,getBossRematchCatalog,getBossVictoryArchive,dropEligibility,damageTypeMultiplier,bossPhaseInfo,resolveReaction,createCharacter,getChar:(idValue)=>clone(getChar(idValue)),normalizeCraftMaterialStacks:()=>{let changed=0;state.characters.forEach(character=>{if(normalizeCraftMaterialStacks(character))changed++;});return changed;},requiredXp,levelForXp,talentPointsForLevel,maxHp,combatPower,getCombatStats,getRefinementGlow,recalcLevel,
   gateAt,gateFor,getSkillUnlocks,skillAvailable,stagePlan,beginStage,setExpeditionEncounter,canUseSecretFloor,hasSecretFloorReceipt,grantExpeditionReward,grantLivingOathReward,livingRitualOffer,completeLivingRitual,currentEnemy,selectTarget,sanitizeActiveStage,getEnemyStats,cardEnemyStats,playerStatusRules,playerStatusDamage,cardHealAmount,cardBlockAmount,bishopFaithDamagePerPoint,mitigationMultiplier,resistanceMultiplier,capBossDamage,basicAttackStats,restoreResource,applyVampirism,combatIntervalMs,finishEnemy,useHealingPotion,potionHealAmount,potionBeltSnapshot,assignPotionBelt,usePotionBelt,setDifficulty,checkpointHeal,
   speed2Allowed,setSpeed2,xpMultiplier,awardXp,deathPreview,prepareRebirth,confirmDeath,voluntaryRestart,autoBattle,autoReplayReason,beginAutoReplayStage,
   rollLoot,rollEndlessEquipmentDrop,equipmentSlotUnlockLevel,equipmentSlotAvailable,mergeStones,craftStone,equipItem,equipBest,unequipItem,chooseSetStance,getSetBonuses,getEquipmentCardBonuses,getEquipmentCardBonus,getUniqueEquipmentProperty,getMasteryEquipmentTactics,getEquipmentCollection:equipmentCollectionSnapshot,getDiscoveryBook,registerDiscoveryCatalog,reconcileDiscoveryBook,recordCardDiscovery,recordRelicDiscovery,recordEquipmentDiscovery,recordGenericChestDiscovery,getEquipmentPresets,saveEquipmentPreset,applyEquipmentPreset,deleteEquipmentPreset,configureLoadoutCardRules,validateSavedDeck,migrateEquippedDeck,equippedSavedDeck,selectSavedDeck,selectedDeckMatches,purchaseRelic,claimRelic,getBossRelicOffer,dismissUnavailableBossRelicOffer,RELICS_DATABASE,relicEligible,getRelicRecyclingSnapshot,setRelicEchoLock,recycleRelicEcho,getRelicDustExchangeSnapshot,exchangeRelicDust,salvageGrayItems,salvageItem,setItemLock,protectionForItem,canSalvageItem,inventoryChestKind,inventoryChestDescription,openInventoryChest,workshopStoneInputs,consumeWorkshopStones,legendaryWorkshopInputs,forgeLegendaryWorkshop,mythicWorkshopInputs,forgeMythicWorkshop,addSocket,insertGem,socketStone,extractGem,refine,getRefinementHistory,previewEquipmentOperation,getReforgeOptions,applyReforge,rollEnchantScroll,applyEnchant,purchase,transferSilver,bindItemOnUse,
   chooseBranch,resetTalents,useTalentPoint,canUseCampStop,useCampRest,claimCampForge,leaderboard,saveSnapshot,activateItem,
   activityView,claimActivity,recordBranchUse,recordDailyProgress,dailySnapshot,claimDailyQuest,dailyChestSnapshot,claimDailyChest,startDailyBoss,completeDailyBoss,pvpSnapshot,
   ensurePvpDaily,matchmakePvp,resolvePvpDuel,simulatePvpDuel,createPvpGhostBuild,getPvpPending,discardPvpDuel,purchasePvpItem,publishGhostSnapshot,friendRunGhostSummary,submitWeeklyRating,weeklyLeaderboard,stashDeposit,stashWithdraw,deleteCharacter,resetCharacter,
   tutorialStep,claimTutorialReward,claimAchievement,achievementState,readLore,logCombatEvent,saveSettings,assignParagon,resetParagon,
   syncCheckpointSilver:(characterId)=>syncCheckpointSilver(getChar(characterId)),syncCheckpointSnapshot:(characterId,options)=>syncCheckpointSnapshot(getChar(characterId),options),
   setRunModifier,runModifierOptions,getRunModifierPlan,applySeasonElection,setSeasonElectionGate,reviveFromDeath,weeklySnapshot,recordWeeklyProgress:(characterId,metric,amount)=>recordWeeklyProgress(getChar(characterId),metric,amount),claimWeeklyQuest,getArtisanContracts,claimArtisanContract,buyCosmeticChest,equipCosmetic,cardAppearanceOptions,activeCardAppearance,unlockCardAppearance,equipCardAppearance,chapterForStage};
 }
 return{familiarBond,cardEvolution,evolvedEffects,countCardFind,createEngine,bossFirstClearReward,durableCombatCard};
});
if(typeof window!=="undefined"){
 window.TowerboundReworkReady=(async()=>{
  const names=["combat","xp_curve","map","elite_mechanics","death","healing","auto_battle","drop_tables","equipment","economy","heroic","pvp","classes","skill_effects","mobs","bosses","character_curves","item_level","bp","difficulty","materials","account","stash","tutorial","achievements","lore","settings","seasons","paragon","pvp_store","resources","skills","combos","procs","run_modifiers","heroic_mobs","chapters","weekly_quests","cosmetics","skill_combos"];
  let balance;
  try{
   const response=await fetch("./configs/balance/bundle.json?v=1888");
   if(!response.ok)throw new Error("Не удалось загрузить общий пакет конфигураций");
   const payload=await response.json();
   if(!payload||!payload.configs||names.some(name=>!Object.prototype.hasOwnProperty.call(payload.configs,name)))throw new Error("Общий пакет конфигураций неполный");
   balance=payload.configs;
  }catch(bundleError){
   console.warn("[Towerbound] bundled balance unavailable; using individual files",bundleError);
   const loaded=await Promise.all(names.map(async name=>{
    const response=await fetch("./configs/balance/"+name+".json?v="+(name==="classes"?"1888":"14"));
    if(!response.ok)throw new Error("Не удалось загрузить конфигурацию баланса: "+name);
    return[name,await response.json()];
   }));
   balance=Object.fromEntries(loaded);
  }
  // Call again after authenticated cloud restore, which may have delivered
  // only an old save key after the engine was already created.
  function readPersisted(){
   try{
    const stored=localStorage.getItem("tb-rpg-v2");
    if(stored!==null)return JSON.parse(stored);
    window.TowerboundSaveManager?.migrateLegacy?.();
    const converted=localStorage.getItem("tb-rpg-v2");
    if(converted!==null)return JSON.parse(converted);
    const legacy=JSON.parse(localStorage.getItem("tb-rpg-v1")||"null");
    if(!legacy||!Array.isArray(legacy.chars)||!legacy.chars.length)return null;
    const classMap={warden:"destroyer",ranger:"duelist",arcanist:"elemental",reaper:"assassin"};
    const branchMap={
     assassin:["bleed","poison","execution"],bishop:["exorcism","healing","buffs"],
     dragonkin:["fire_dragon","ice_dragon","black_dragon"],destroyer:["fists","greatsword","wand_shield"],
     elemental:["darkness","water","earth"],duelist:["dual_swords","sword_shield","rapier"],
     shaman:["spirits","dark_gods","nature"]
    };
    const mapItem=item=>{
     if(!item||typeof item!=="object")return item;
     const stats=item.stats||item.stat||{};
     const mapped={...item,stats:{attack:stats.attack??stats.atk??0,defense:stats.defense??stats.def??0,health:stats.health??stats.hp??0},
      sockets:Array.isArray(item.sockets)?item.sockets:[],socketsAvailable:item.socketsAvailable||0,
      refine:item.refine||0,bossLoot:!!item.bossLoot};
     // The original v1 renderer had untyped numeric-slot loot, not the
     // modern equipment tag. Retire it into the same v3 archive as other
     // old gear, retaining its original slot and complete stat values.
     if(item.type==="equipment"||Number.isInteger(item.slot)&&item.slot>=0&&item.slot<6&&item.stat&&typeof item.stat==="object"){
      mapped.type="equipment";mapped.legacySlot=item.slot; mapped.legacyStats={...stats};
     }
     if(item.type==="potion"||item.type==="heal")mapped.type="healing_potion";
     if(mapped.type==="healing_potion")mapped.quantity=item.quantity||1;
     delete mapped.stat;
     return mapped;
    };
    const characters=legacy.chars.map(old=>{
     const classId=classMap[old.cls]||old.cls;
     if(!balance.classes.classes[classId])return null;
     const branches=branchMap[classId]||[];
     const branchIndex=Number.isInteger(old.branch)?old.branch:(/^\d+$/.test(String(old.branch))?Number(old.branch):-1);
     const branch=branches.includes(old.branch)?old.branch:(branchIndex>=0?branches[branchIndex]||null:null);
     const gear=(old.gear||[]).map(item=>item?mapItem(item):null);
     const bag=(old.bag||[]).map(mapItem).filter(Boolean);
     if(!bag.some(item=>item.type==="healing_potion"))bag.push({id:"legacy-potions-"+old.id,type:"healing_potion",quantity:balance.healing.starting_potions});
     const level=Math.min(balance.xp_curve.max_level,Math.max(1,old.level||1));
     const best=Math.max(0,(old.bestStage||1)-1,(old.stage||1)-1);
     return{
      id:old.id||"legacy-"+Math.random().toString(36).slice(2),name:old.name||"Герой",classId,gender:"male",legacyClassId:old.cls,
      level,xp:Math.max(0,old.xp||0),talentPoints:Math.max(0,level-1),branch,
      talents:{},legacyTalents:old.tal||{},unlockedSkills:[],resource:0,
      resourceMax:balance.classes.classes[classId].resource_max||100,
      silver:Math.max(0,Number(old.silver??balance.economy.starting_silver)||0),
      bag,gear:gear.length?gear.concat(Array(Math.max(0,9-gear.length)).fill(null)).slice(0,9):Array(9).fill(null),
      heroic:!!old.heroic,progress:{highestEver:best,currentStage:Math.max(1,Math.min(250,old.stage||1)),checkpoints:[50,100,150,200,250].filter(stage=>best>=stage)},
      run:{active:false,id:null,experience:0,foundItemIds:[],stage:null,playerHp:balance.classes.base_stats.base_health,
       checkpointHeals:0,healingPenaltyFrom:0,healingPenaltyUntil:0,lastPotionStage:null,speed2:false,lives:balance.death.lives_per_run||3,buffs:{}},
      pity:{legendaryMisses:old.legendaryMisses||0,godlikeMisses:old.godlikeMisses||0},
      stats:{kills:old.kills||0,elapsedMs:0,completionMs:0}
     };
    }).filter(Boolean);
    const active=legacy.active||legacy.chars.find(x=>x.id===legacy.active)?.id||characters[0]?.id||null;
    const account={diamonds:legacy.chars.reduce((sum,char)=>sum+Math.max(0,char.diamonds||0),0),
     premiumUntil:legacy.chars.reduce((max,char)=>Math.max(max,char.ext?.premiumUntil||0),0),unlocks:[],cosmetics:[]};
    const migrated={account,bank:{silver:0,transfers:{}},characters,activeCharacterId:active};
    return migrated;
   }catch(error){console.warn("[Towerbound] legacy save migration skipped",error);return null;}
  }
  window.TowerboundReworkReadPersisted=readPersisted;
  const persisted=readPersisted();
  const engine=window.TowerboundReworkCore.createEngine(balance,{state:persisted||undefined});
  // Write only the fully normalized canonical result, never delete the old
  // source key. If local storage is unavailable, the original remains intact.
  if(persisted&&localStorage.getItem("tb-rpg-v2")===null){
   try{localStorage.setItem("tb-rpg-v2",JSON.stringify(engine.state));}catch(error){window.TowerboundErrorJournal?.record("LOCAL_WRITE_FAILED",{error});console.warn("[Towerbound] legacy canonical save unavailable; source retained");}
  }
  window.TowerboundRework=engine;
  window.saveTowerboundRework=()=>localStorage.setItem("tb-rpg-v2",JSON.stringify(engine.state));
  return engine;
 })().catch(error=>{window.TowerboundReworkLoadError=error;console.error("[Towerbound rework v2] config load failed",error);return null;});
}
// 2000h release gate: keep legacy-before-2000h-fixes immutable; gameplay changes stay on feature/2000h-fixes.
