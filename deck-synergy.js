// Run deckbuilding layer: card tags, deck thresholds, starter doctrines and longer-fight tuning.
// Pure rules without DOM or storage.
(function(root){
 "use strict";
 const TAGS=[
  {id:"bleed",label:"Кровотечение",icon:"🩸",thresholds:[3,6],
   test:card=>num(card?.effects?.bleed)>0||num(card?.upgradedEffects?.bleed)>0||card?.branchId==="bleed",
   hint:t=>t<2?"+1 ед. кровотечения":"+1 ед. кровотечения и +2 к урону атак"},
  {id:"poison",label:"Яд",icon:"☠",thresholds:[3,6],
   test:card=>num(card?.effects?.poison)>0||num(card?.upgradedEffects?.poison)>0||card?.branchId==="poison",
   hint:t=>t<2?"+1 ед. яда":"+1 ед. яда и +2 к урону атак"},
  {id:"burn",label:"Горение",icon:"🔥",thresholds:[3,6],
   test:card=>num(card?.effects?.burn)>0||num(card?.upgradedEffects?.burn)>0||card?.branchId==="fire_dragon",
   hint:t=>t<2?"+1 ед. горения":"+1 ед. горения и +2 к урону атак"},
  {id:"block",label:"Броня",icon:"🛡",thresholds:[3,6],
   test:card=>num(card?.effects?.block)>0||num(card?.upgradedEffects?.block)>0||num(card?.upgradedEffects?.block)>0||card?.type==="defense",
   hint:t=>t<2?"Карты брони дают +15% брони":"Карты брони дают +25% брони"},
  {id:"draw",label:"Добор",icon:"🎴",thresholds:[3,6],
   test:card=>num(card?.effects?.draw)>0||num(card?.upgradedEffects?.draw)>0||card?.effects?.draw===0&&card?.id==="dash",
   hint:t=>t<2?"Добор даёт на 1 карту больше":"Добор даёт на 2 карты больше"},
  {id:"energy",label:"Энергия",icon:"⚡",thresholds:[2,5],
   test:card=>num(card?.effects?.energy)>0||num(card?.upgradedEffects?.energy)>0,
   hint:t=>t<2?"Карты энергии дают на 1 ед. больше":"Карты энергии дают на 2 ед. больше"},
  {id:"combo",label:"Комбо",icon:"⚔",thresholds:[3,6],
   test:card=>num(card?.effects?.nextAttackDamage)>0||num(card?.effects?.hits)>1||num(card?.effects?.damagePerCardPlayed)>0||card?.finisher===true,
   hint:t=>t<2?"Карты усиления дают +2 к урону следующей атаки":"Карты усиления дают +4 к урону следующей атаки"},
  {id:"weak",label:"Слабость",icon:"💧",thresholds:[3,6],
   test:card=>num(card?.effects?.weak)>0||num(card?.upgradedEffects?.weak)>0,
   hint:t=>t<2?"+1 к наложению слабости":"+1 ед. слабости и +2 к прямому урону атак"},
  {id:"vulnerable",label:"Уязвимость",icon:"🎯",thresholds:[3,6],
   test:card=>num(card?.effects?.vulnerable)>0||num(card?.upgradedEffects?.vulnerable)>0,
   hint:t=>t<2?"+1 к наложению уязвимости":"+1 к наложению уязвимости, атаки игнорируют броню"},
  {id:"heal",label:"Лечение",icon:"💚",thresholds:[3,6],
   test:card=>num(card?.effects?.heal)>0||num(card?.upgradedEffects?.heal)>0||num(card?.effects?.healPerBleed)>0||card?.branchId==="healing",
   hint:t=>t<2?"Лечение +3":"Лечение +3 и +2 брони"}
 ];
 const TAG_MAP=Object.fromEntries(TAGS.map(tag=>[tag.id,tag]));
 const num=value=>Math.max(0,Number(value)||0);
 const cardsOf=character=>{
  if(!character)return[];
  const piles=["deck","hand","discard","exhaustPile"],seen=new Set(),out=[];
  for(const pile of piles)for(const card of character[pile]||[]){if(!card||typeof card!=="object"||seen.has(card))continue;seen.add(card);out.push(card);}
  return out;
 };
 function tagsForCard(card){
  if(!card)return[];
  return TAGS.filter(tag=>{try{return !!tag.test(card);}catch(_){return false;}}).map(tag=>tag.id);
 }
 function countsForCards(cards){
  const counts={};for(const tag of TAGS)counts[tag.id]=0;
  for(const card of cards||[])for(const id of tagsForCard(card))counts[id]++;
  return counts;
 }
 function tierFor(count,thresholds){return count>=thresholds[1]?2:count>=thresholds[0]?1:0;}
 function evaluateDeck(character){
  const counts=countsForCards(cardsOf(character)),tags={};
  for(const tag of TAGS)tags[tag.id]={count:counts[tag.id],tier:tierFor(counts[tag.id],tag.thresholds),thresholds:tag.thresholds,label:tag.label,icon:tag.icon,hint:tag.hint(tierFor(counts[tag.id],tag.thresholds))};
  return{counts,tags};
 }
 // Mutates a fresh effect copy for the played card. Never touches card definitions.
 function applyCardBonuses(character,card,effects){
  if(!character||!card||!effects)return[];
  const{tags}=evaluateDeck(character),applied=[],isAttack=/attack/i.test(String(card.type||""))||num(effects.damage)>0||num(effects.damageAll)>0;
  const addStatus=(key,amount,tier)=>{if(tier>0&&num(effects[key])>0){effects[key]=num(effects[key])+amount;applied.push(TAG_MAP[key].icon+" +"+amount);}};
  // A generic attack bonus strengthens existing damage channels. A pure
  // area attack never invents a second attack against the selected target.
  const boostDamage=amount=>{const area=num(effects.damageAll)>0,single=["damage","damagePerEnergy","damagePerPoison","damagePerBleed","damageMissingHp","damagePerCardPlayed"].some(key=>num(effects[key])>0);if(!area||single)effects.damage=num(effects.damage)+amount;if(area)effects.damageAll=num(effects.damageAll)+amount;};
  addStatus("bleed",1,tags.bleed.tier);addStatus("poison",1,tags.poison.tier);addStatus("burn",1,tags.burn.tier);addStatus("weak",1,tags.weak.tier);addStatus("vulnerable",1,tags.vulnerable.tier);
  if(isAttack&&tags.bleed.tier>=2){boostDamage(2);applied.push("🩸 +2 урона");}
  if(isAttack&&tags.poison.tier>=2){boostDamage(2);applied.push("☠ +2 урона");}
  if(isAttack&&tags.burn.tier>=2){boostDamage(2);applied.push("🔥 +2 урона");}
  if(num(effects.block)>0&&tags.block.tier>0){const pct=tags.block.tier>=2?.25:.15;effects.block=Math.round(num(effects.block)*(1+pct));applied.push("🛡 +"+Math.round(pct*100)+"% брони");}
  if(num(effects.draw)>0&&tags.draw.tier>0){effects.draw=num(effects.draw)+tags.draw.tier;applied.push("🎴 +"+tags.draw.tier+" добор");}
  if(num(effects.energy)>0&&tags.energy.tier>0){effects.energy=num(effects.energy)+tags.energy.tier;applied.push("⚡ +"+tags.energy.tier+" энергия");}
  if(num(effects.nextAttackDamage)>0&&tags.combo.tier>0){const bonus=tags.combo.tier>=2?4:2;effects.nextAttackDamage=num(effects.nextAttackDamage)+bonus;applied.push("⚔ +"+bonus+" к атаке");}
  if(num(effects.heal)>0&&tags.heal.tier>0){effects.heal=num(effects.heal)+3;if(tags.heal.tier>=2){effects.block=num(effects.block)+2;applied.push("💚 +3 к лечению, +2 к броне");}else applied.push("💚 +3 к лечению");}
  if(isAttack&&tags.vulnerable.tier>=2){effects.ignoreArmor=true;applied.push("🎯 броня игнорируется");}
  if(isAttack&&tags.weak.tier>=2&&(num(effects.damage)>0||num(effects.damageAll)>0)){boostDamage(2);applied.push("💧 +2 урона");}
  return applied;
 }
 function rewardWeight(card,character){
  if(!card||!character)return 1;const{counts}=evaluateDeck(character),tags=tagsForCard(card);let weight=card.signature?1.6:1;
  for(const id of tags){const tag=TAG_MAP[id],count=counts[id]||0;if(!tag)continue;if(count>0)weight+=.5;if(count+1===tag.thresholds[0]||count+1===tag.thresholds[1])weight+=1.25;}
  return weight;
 }
 function summary(character){
  const{tags}=evaluateDeck(character),items=[];
  for(const tag of TAGS){const entry=tags[tag.id];if(!entry.count)continue;const next=entry.tier===0?entry.thresholds[0]:entry.tier===1?entry.thresholds[1]:null;items.push({id:tag.id,label:tag.label,icon:tag.icon,count:entry.count,tier:entry.tier,next,text:entry.hint||""});}
  items.sort((a,b)=>b.tier-a.tier||b.count-a.count);
  return items;
 }
 function summaryHtml(character){
  const items=summary(character),locale=root.TowerboundLocale,en=locale?.getLanguage?.()==="en",t=value=>locale?.text?.(value)??value;
  if(!items.length)return '<p class="tb-synergy-empty">'+t('Собери 3 карты одного тега, чтобы включить синергию колоды.')+'</p>';
  return '<div class="tb-synergy-summary">'+items.map(item=>'<span class="tb-synergy-chip '+(item.tier?'is-active':'')+'"><b>'+item.icon+' '+t(item.label)+' '+item.count+(item.next?' / '+item.next:'')+'</b>'+(item.text?'<small>'+(!item.tier?(en?'Upcoming bonus: ':'Следующий бонус: '):'')+t(item.text)+'</small>':'<small>'+t('Синергия активна')+'</small>')+'</span>').join("")+'</div>';
 }

 // Card roles: quick read of what the card does for the deck.
 function cardRole(card){
  if(!card)return{id:"utility",label:"Утилита",icon:"✦"};
  const e=card.effects||{},u=card.upgradedEffects||{};
  const has=(k)=>num(e[k])>0||num(u[k])>0;
  if(String(card.type)==="curse"||e.unplayable)return{id:"curse",label:"Проклятие",icon:"☠"};
  if(has("heal")||has("healPerBleed"))return{id:"support",label:"Поддержка",icon:"💚"};
  if(has("draw")||has("energy")||has("nextAttackDamage")||has("spellPower")||has("fury"))return{id:"engine",label:"Движок",icon:"⚙"};
  if(has("damagePerPoison")||has("damagePerBleed")||has("damageMissingHp")||has("damagePerEnergy")||card.finisher)return{id:"payoff",label:"Выключатель",icon:"💥"};
  if(has("bleed")||has("poison")||has("burn")||has("weak")||has("vulnerable")||has("hits"))return{id:"enabler",label:"Включатель",icon:"✴"};
  if(has("block")||String(card.type)==="defense")return{id:"defense",label:"Защита",icon:"🛡"};
  if(has("damage")||has("damageAll"))return{id:"attack",label:"Атака",icon:"⚔"};
  return{id:"utility",label:"Утилита",icon:"✦"};
 }
 function roleBadge(card){const r=cardRole(card);return '<span class="tb-card-role role-'+r.id+'">'+r.icon+' '+r.label+'</span>';}
 // Signature cards: one rule-changing branch card per specialization.
 const SIG=(id,name,classId,branchId,cost,type,description,effects,rarity)=>({id,name,classId,branchId,type,rarity:rarity||"legendary",cost,description,upgradedDescription:description,effects,upgradedEffects:effects,signature:true,image:"./assets/cards/strike.png"});
 const SIGNATURE_CARDS={
  sig_bleed:SIG("sig_bleed","Багровая клятва","assassin","bleed",2,"attack","8 тёмного урона дважды · 5 ед. кровотечения",{damage:8,hits:2,bleed:5,damageType:"dark"}),
  sig_poison:SIG("sig_poison","Тысяча доз","assassin","poison",2,"attack","7 тёмного урона · 5 ед. яда · +2 урона за каждую единицу яда на цели",{damage:7,poison:5,damagePerPoison:2,damageType:"dark"}),
  sig_execution:SIG("sig_execution","Приговор без права","assassin","execution",2,"attack","11 тёмного урона · 2 ед. уязвимости · игнорирует броню",{damage:11,vulnerable:2,ignoreArmor:true,damageType:"dark"}),
  sig_exorcism:SIG("sig_exorcism","Соборный свет","bishop","exorcism",2,"attack","9 светлого урона всем врагам · 2 ед. слабости",{damageAll:9,weak:2,damageType:"light"}),
  sig_healing:SIG("sig_healing","Источник благодати","bishop","healing",2,"skill","восстанавливает 9 ОЗ · 8 брони",{heal:9,block:8}),
  sig_buffs:SIG("sig_buffs","Небесный хор","bishop","buffs",1,"skill","+2 энергии · добор 2 · +4 к урону следующей атаки",{energy:2,draw:2,nextAttackDamage:4}),
  sig_fire:SIG("sig_fire","Алое дыхание","dragonkin","fire_dragon",2,"attack","8 огненного урона всем врагам · 4 ед. горения",{damageAll:8,burn:4,damageType:"fire"}),
  sig_ice:SIG("sig_ice","Вечная мерзлота","dragonkin","ice_dragon",2,"defense","14 брони · 2 ед. слабости · +4 к урону следующей атаки",{block:14,weak:2,nextAttackDamage:4}),
  sig_black:SIG("sig_black","Пасть бездны","dragonkin","black_dragon",2,"attack","10 тёмного урона · 2 ед. уязвимости · восстанавливает 5 ОЗ",{damage:10,vulnerable:2,heal:5,damageType:"dark"}),
  sig_fists:SIG("sig_fists","Град тысячи рук","destroyer","fists",2,"attack","4 урона четыре раза",{damage:4,hits:4}),
  sig_greatsword:SIG("sig_greatsword","Раскол мира","destroyer","greatsword",3,"attack","16 урона · игнорирует броню",{damage:16,ignoreArmor:true}),
  sig_wand_shield:SIG("sig_wand_shield","Бастион арканы","destroyer","wand_shield",2,"defense","12 брони · +6 к урону следующей атаки · +2 силы магии",{block:12,nextAttackDamage:6,spellPower:2}),
  sig_darkness:SIG("sig_darkness","Затмение","elemental","darkness",2,"attack","8 тёмного урона всем врагам · 2 ед. слабости · 2 ед. уязвимости",{damageAll:8,weak:2,vulnerable:2,damageType:"dark"}),
  sig_water:SIG("sig_water","Великий круговорот","elemental","water",1,"skill","добор 3 · +1 энергия · 6 брони · восстанавливает 4 ОЗ",{draw:3,energy:1,block:6,heal:4}),
  sig_earth:SIG("sig_earth","Сердце горы","elemental","earth",2,"defense","12 брони · 2 ед. слабости · +1 энергия",{block:12,weak:2,energy:1}),
  sig_dual_swords:SIG("sig_dual_swords","Вихрь клинков","duelist","dual_swords",2,"attack","5 урона дважды · 3 ед. кровотечения · добор 1",{damage:5,hits:2,bleed:3,draw:1}),
  sig_sword_shield:SIG("sig_sword_shield","Несокрушимый ответ","duelist","sword_shield",2,"defense","10 брони · 6 урона · +5 к урону следующей атаки",{block:10,damage:6,nextAttackDamage:5}),
  sig_rapier:SIG("sig_rapier","Укол в сердце","duelist","rapier",2,"attack","9 урона · 2 ед. уязвимости · игнорирует броню · добор 1",{damage:9,vulnerable:2,ignoreArmor:true,draw:1}),
  sig_spirits:SIG("sig_spirits","Хоровод духов","shaman","spirits",2,"attack","7 урона · 3 ед. яда · 3 ед. кровотечения · восстанавливает 3 ОЗ",{damage:7,poison:3,bleed:3,heal:3}),
  sig_dark_gods:SIG("sig_dark_gods","Жертвенный залп","shaman","dark_gods",3,"attack","10 тёмного урона всем врагам · 2 ед. уязвимости · 1 ед. слабости",{damageAll:10,vulnerable:2,weak:1,damageType:"dark"}),
  sig_nature:SIG("sig_nature","Цветение яда","shaman","nature",2,"skill","4 ед. яда · 2 ед. слабости · восстанавливает 5 ОЗ · 6 брони",{poison:4,weak:2,heal:5,block:6})
 };
 function signatureForClass(classId,branchId){return Object.values(SIGNATURE_CARDS).filter(card=>(!classId||card.classId===classId)&&(!branchId||card.branchId===branchId));}

 // Starter doctrines: 3 cards per branch, replacing the last 3 slots of the class starter.
 const DOCTRINES={
  assassin:[
   {id:"bleed",name:"Кровопускание",description:"Кровотечение и снятие ран",cards:["assassin_bleed","assassin_bleed_mastery","assassin_bleed_utility"]},
   {id:"poison",name:"Отравитель",description:"Яд и взрыв токсинов",cards:["assassin_poison_blade","assassin_poison_mastery","assassin_poison_utility"]},
   {id:"execution",name:"Палач",description:"Добивание и уязвимость",cards:["assassin_shadow","assassin_execution_mastery","assassin_execution_utility"]}
  ],
  bishop:[
   {id:"exorcism",name:"Изгнание",description:"Слабость и очищение",cards:["bishop_smite","bishop_exorcism_mastery","bishop_exorcism_utility"]},
   {id:"healing",name:"Свет",description:"Лечение и броня",cards:["bishop_prayer","bishop_healing_mastery","bishop_healing_utility"]},
   {id:"buffs",name:"Хорал",description:"Энергия, добор и усиления",cards:["bishop_divine_shield","bishop_buffs_mastery","bishop_buffs_utility"]}
  ],
  dragonkin:[
   {id:"fire_dragon",name:"Огненный дракон",description:"Горение и массовый урон",cards:["dragonkin_flame","dragonkin_fire_dragon_mastery","dragonkin_fire_dragon_utility"]},
   {id:"ice_dragon",name:"Ледяной дракон",description:"Броня и слабость",cards:["dragonkin_frost","dragonkin_ice_dragon_mastery","dragonkin_ice_dragon_utility"]},
   {id:"black_dragon",name:"Чёрный дракон",description:"Тьма, уязвимость и лечение",cards:["dragonkin_meteor","dragonkin_black_dragon_mastery","dragonkin_black_dragon_utility"]}
  ],
  destroyer:[
   {id:"fists",name:"Кастеты",description:"Многоударность и усиление атаки",cards:["destroyer_crush","destroyer_fists_mastery","destroyer_fists_utility"]},
   {id:"greatsword",name:"Двуручный меч",description:"Тяжёлый урон и пробивание брони",cards:["destroyer_crush","destroyer_greatsword_mastery","destroyer_greatsword_utility"]},
   {id:"wand_shield",name:"Жезл и щит",description:"Броня и ответный удар",cards:["destroyer_warcry","destroyer_wand_shield_mastery","destroyer_wand_shield_utility"]}
  ],
  elemental:[
   {id:"darkness",name:"Тьма",description:"Уязвимость и распад",cards:["elemental_chain","elemental_darkness_mastery","elemental_darkness_utility"]},
   {id:"water",name:"Вода",description:"Добор, энергия и лечение",cards:["elemental_meditation","elemental_water_mastery","elemental_water_utility"]},
   {id:"earth",name:"Земля",description:"Броня и слабость",cards:["elemental_storm","elemental_earth_mastery","elemental_earth_utility"]}
  ],
  duelist:[
   {id:"dual_swords",name:"Парные мечи",description:"Атака после атаки",cards:["duelist_riposte","duelist_dual_swords_mastery","duelist_dual_swords_utility"]},
   {id:"sword_shield",name:"Меч и щит",description:"Защита и контратака",cards:["duelist_parry","duelist_sword_shield_mastery","duelist_sword_shield_utility"]},
   {id:"rapier",name:"Шпага",description:"Уязвимость и усиление атаки",cards:["duelist_parry","duelist_rapier_mastery","duelist_rapier_utility"]}
  ],
  shaman:[
   {id:"spirits",name:"Сила духов",description:"Яд, кровотечение и защита",cards:["shaman_spirit","shaman_spirits_mastery","shaman_spirits_utility"]},
   {id:"dark_gods",name:"Тёмные боги",description:"Урон и уязвимость",cards:["shaman_totem","shaman_dark_gods_mastery","shaman_dark_gods_utility"]},
   {id:"nature",name:"Сила природы",description:"Яд, слабость и лечение",cards:["shaman_nature","shaman_nature_mastery","shaman_nature_utility"]}
  ]
 };
 function doctrines(classId,database){
  const list=DOCTRINES[classId]||[];const db=database||{};
  return list.map(doc=>({...doc,cards:doc.cards.filter(id=>!!db[id])})).filter(doc=>doc.cards.length>0);
 }
 // Longer fights: more enemy HP, lower enemy damage, enrage after turn 4.
 const DEFAULT_TUNING={normal_hp_multiplier:2.8,elite_hp_multiplier:2.2,boss_hp_multiplier:2.8,normal_damage_multiplier:.65,elite_damage_multiplier:.7,boss_damage_multiplier:.75,enrage_start_turn:4,enrage_every:2,enrage_step:.08,boss_enrage_step:.05};
 function configFor(balance){return{...DEFAULT_TUNING,...(balance?.combat?.turn_length||{})};}
 function enemyHpMultiplier(balance,enemy){const cfg=configFor(balance),type=String(enemy?.type||"normal");if(type==="boss")return Number(cfg.boss_hp_multiplier)||1;if(type==="elite")return Number(cfg.elite_hp_multiplier)||1;return Number(cfg.normal_hp_multiplier)||1;}
 function enemyDamageMultiplier(balance,enemy){const cfg=configFor(balance),type=String(enemy?.type||"normal");if(type==="boss")return Number(cfg.boss_damage_multiplier)||1;if(type==="elite")return Number(cfg.elite_damage_multiplier)||1;return Number(cfg.normal_damage_multiplier)||1;}
 function enrageMultiplier(balance,turn,enemyType,enemies){
  const cfg=configFor(balance),start=Math.max(1,Number(cfg.enrage_start_turn)||4),t=Math.max(0,Number(turn)||0);if(t<start)return 1;
  const steps=Math.floor((t-start)/(Math.max(1,Number(cfg.enrage_every)||2)));
  const maxAlive=(enemies||[]).filter(enemy=>enemy&&enemy.alive&&Number(enemy.hp)>0).length;
  let step=Number(cfg.enrage_step)||0;if(enemyType==="boss")step=Number(cfg.boss_enrage_step)||step;if(maxAlive>=3)step*=.6;
  return 1+steps*step;
 }
 // Read-only analysis for the selected saved deck, not live combat piles. Canonical cards
 // are copied once per ID occurrence so actual tag rules count each legitimate copy.
 function analyzeDeck(ids,database,options={}){
  const list=Array.isArray(ids)?ids:[],catalog=database&&typeof database==='object'?database:{},cards=[];
  const out={total:list.length,playable:0,unknownCount:0,invalidCount:0,fixedCount:0,xCount:0,unknownCostCount:0,averageCost:null,costBuckets:{'0':0,'1':0,'2':0,'3+':0},damageCards:0,blockCards:0,drawCards:0,conditionalDamageCards:0,attackKind:0,defenseKind:0,skillKind:0,synergies:[],branchCombo:null};
  let fixedSum=0;const owned=options.owned instanceof Set?options.owned:Array.isArray(options.owned)?new Set(options.owned):null;
  for(const id of list){
   const card=typeof id==='string'&&Object.prototype.hasOwnProperty.call(catalog,id)?catalog[id]:null;
   if(!card||typeof card!=='object'){out.unknownCount++;continue;}
   const e=card.effects||{},foreign=options.classId&&[card.classId,card.class_id].some(value=>value&&value!=='common'&&value!==options.classId);
   if(foreign||(owned&&!owned.has(id))||['curse','status'].includes(card.type)||e.unplayable){out.invalidCount++;continue;}
   cards.push({...card});out.playable++;
   const x=!!(card.costX||card.isXCost);
   if(x)out.xCount++;
   else if(typeof card.cost==='number'&&Number.isSafeInteger(card.cost)&&card.cost>=0){out.fixedCount++;fixedSum+=card.cost;out.costBuckets[card.cost>=3?'3+':String(card.cost)]++;}
   else out.unknownCostCount++;
   // Match live isAttackCard() and cardKind() exactly for combo type counts.
   const attack=['damage','damageAll','damagePerEnergy','damagePerPoison','damagePerBleed','damageMissingHp'].some(key=>num(e[key])>0),block=num(e.block)>0,draw=num(e.draw)>0;
   const damage=attack||num(e.damagePerCardPlayed)>0;
   if(damage)out.damageCards++;if(block)out.blockCards++;if(draw)out.drawCards++;
   if(damage&&(x||['damagePerEnergy','damagePerPoison','damagePerBleed','damageMissingHp','damagePerCardPlayed','bonusDamageIfBlock'].some(key=>num(e[key])>0)))out.conditionalDamageCards++;
   if(attack)out.attackKind++;else if(block)out.defenseKind++;else out.skillKind++;
  }
  if(out.fixedCount)out.averageCost=fixedSum/out.fixedCount;
  out.synergies=summary({deck:cards});
  const signature=root.TowerboundCombos?.SIGNATURES?.[String(options.branch||'')];
  if(signature)out.branchCombo={name:signature.name,text:signature.text};
  return out;
 }
 const api=Object.freeze({analyzeDeck,TAGS,tagsForCard,countsForCards,evaluateDeck,applyCardBonuses,rewardWeight,summary,summaryHtml,doctrines,cardRole,roleBadge,SIGNATURE_CARDS,signatureForClass,DEFAULT_TUNING,configFor,enemyHpMultiplier,enemyDamageMultiplier,enrageMultiplier});
 root.TowerboundDeckSynergy=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
