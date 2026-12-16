// Run deckbuilding layer: card tags, deck thresholds, starter doctrines and longer-fight tuning.
// Pure rules without DOM or storage.
(function(root){
 "use strict";
 const TAGS=[
  {id:"bleed",label:"Кровотечение",icon:"🩸",thresholds:[3,6],
   test:card=>num(card?.effects?.bleed)>0||num(card?.upgradedEffects?.bleed)>0||card?.branchId==="bleed",
   hint:t=>t===1?"+1 к наложению кровотечения":"Атаки наносят +2 урона"},
  {id:"poison",label:"Яд",icon:"☠",thresholds:[3,6],
   test:card=>num(card?.effects?.poison)>0||num(card?.upgradedEffects?.poison)>0||card?.branchId==="poison",
   hint:t=>t===1?"+1 к наложению яда":"Атаки наносят +2 урона"},
  {id:"burn",label:"Горение",icon:"🔥",thresholds:[3,6],
   test:card=>num(card?.effects?.burn)>0||num(card?.upgradedEffects?.burn)>0||card?.branchId==="fire_dragon",
   hint:t=>t===1?"+1 к наложению горения":"Атаки наносят +2 урона"},
  {id:"block",label:"Броня",icon:"🛡",thresholds:[3,6],
   test:card=>num(card?.effects?.block)>0||num(card?.upgradedEffects?.block)>0||num(card?.upgradedEffects?.block)>0||card?.type==="defense",
   hint:t=>t===1?"Карты брони дают +15% брони":"Карты брони дают +25% брони"},
  {id:"draw",label:"Добор",icon:"🎴",thresholds:[3,6],
   test:card=>num(card?.effects?.draw)>0||num(card?.upgradedEffects?.draw)>0||card?.effects?.draw===0&&card?.id==="dash",
   hint:t=>t===1?"Карты добора добирают +1 карту":"Карты добора добирают ещё +1 карту"},
  {id:"energy",label:"Энергия",icon:"⚡",thresholds:[2,5],
   test:card=>num(card?.effects?.energy)>0||num(card?.upgradedEffects?.energy)>0,
   hint:t=>t===1?"Карты энергии дают +1 энергии":"Карты энергии дают ещё +1 энергии"},
  {id:"combo",label:"Комбо",icon:"⚔",thresholds:[3,6],
   test:card=>num(card?.effects?.nextAttackDamage)>0||num(card?.effects?.hits)>1||num(card?.effects?.damagePerCardPlayed)>0||card?.finisher===true,
   hint:t=>t===1?"Карты усиления дают +2 к следующей атаке":"Карты усиления дают +4 к следующей атаке"},
  {id:"weak",label:"Слабость",icon:"💧",thresholds:[3,6],
   test:card=>num(card?.effects?.weak)>0||num(card?.upgradedEffects?.weak)>0,
   hint:t=>t===1?"+1 к наложению слабости":"+1 к наложению слабости и +2 урона по ослабленным"},
  {id:"vulnerable",label:"Уязвимость",icon:"🎯",thresholds:[3,6],
   test:card=>num(card?.effects?.vulnerable)>0||num(card?.upgradedEffects?.vulnerable)>0,
   hint:t=>t===1?"+1 к наложению уязвимости":"+1 к наложению уязвимости, атаки игнорируют броню"},
  {id:"heal",label:"Лечение",icon:"💚",thresholds:[3,6],
   test:card=>num(card?.effects?.heal)>0||num(card?.upgradedEffects?.heal)>0||num(card?.effects?.healPerBleed)>0||card?.branchId==="healing",
   hint:t=>t===1?"Лечение +3":"Лечение +3 и +2 брони"}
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
  addStatus("bleed",1,tags.bleed.tier);addStatus("poison",1,tags.poison.tier);addStatus("burn",1,tags.burn.tier);addStatus("weak",1,tags.weak.tier);addStatus("vulnerable",1,tags.vulnerable.tier);
  if(isAttack&&tags.bleed.tier>=2){effects.damage=num(effects.damage)+2;if(num(effects.damageAll)>0)effects.damageAll=num(effects.damageAll)+2;applied.push("🩸 +2 урона");}
  if(isAttack&&tags.poison.tier>=2){effects.damage=num(effects.damage)+2;if(num(effects.damageAll)>0)effects.damageAll=num(effects.damageAll)+2;applied.push("☠ +2 урона");}
  if(isAttack&&tags.burn.tier>=2){effects.damage=num(effects.damage)+2;if(num(effects.damageAll)>0)effects.damageAll=num(effects.damageAll)+2;applied.push("🔥 +2 урона");}
  if(num(effects.block)>0&&tags.block.tier>0){const pct=tags.block.tier>=2?.25:.15;effects.block=Math.round(num(effects.block)*(1+pct));applied.push("🛡 +"+Math.round(pct*100)+"% брони");}
  if(num(effects.draw)>0&&tags.draw.tier>0){effects.draw=num(effects.draw)+tags.draw.tier;applied.push("🎴 +"+tags.draw.tier+" добор");}
  if(num(effects.energy)>0&&tags.energy.tier>0){effects.energy=num(effects.energy)+tags.energy.tier;applied.push("⚡ +"+tags.energy.tier+" энергия");}
  if(num(effects.nextAttackDamage)>0&&tags.combo.tier>0){const bonus=tags.combo.tier>=2?4:2;effects.nextAttackDamage=num(effects.nextAttackDamage)+bonus;applied.push("⚔ +"+bonus+" к атаке");}
  if(num(effects.heal)>0&&tags.heal.tier>0){effects.heal=num(effects.heal)+3;if(tags.heal.tier>=2){effects.block=num(effects.block)+2;applied.push("💚 +3 лечение, +2 броня");}else applied.push("💚 +3 лечение");}
  if(isAttack&&tags.vulnerable.tier>=2){effects.ignoreArmor=true;applied.push("🎯 броня игнорируется");}
  if(isAttack&&tags.weak.tier>=2&&num(effects.damage)>0){effects.damage=num(effects.damage)+2;applied.push("💧 +2 урона");}
  return applied;
 }
 function rewardWeight(card,character){
  if(!card||!character)return 1;const{counts}=evaluateDeck(character),tags=tagsForCard(card);let weight=1;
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
  const items=summary(character);if(!items.length)return '<p class="tb-synergy-empty">Собери 3 карты одного тега, чтобы включить синергию колоды.</p>';
  return '<div class="tb-synergy-summary">'+items.map(item=>'<span class="tb-synergy-chip '+(item.tier?'is-active':'')+'"><b>'+item.icon+' '+item.label+' '+item.count+(item.next?' / '+item.next:'')+'</b>'+(item.text?'<small>'+item.text+'</small>':'<small>Синергия активна</small>')+'</span>').join("")+'</div>';
 }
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
 const DEFAULT_TUNING={normal_hp_multiplier:2,elite_hp_multiplier:2.2,boss_hp_multiplier:2.8,normal_damage_multiplier:.65,elite_damage_multiplier:.7,boss_damage_multiplier:.75,enrage_start_turn:4,enrage_every:2,enrage_step:.08,boss_enrage_step:.05};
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
 const api=Object.freeze({TAGS,tagsForCard,countsForCards,evaluateDeck,applyCardBonuses,rewardWeight,summary,summaryHtml,doctrines,DEFAULT_TUNING,configFor,enemyHpMultiplier,enemyDamageMultiplier,enrageMultiplier});
 root.TowerboundDeckSynergy=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
