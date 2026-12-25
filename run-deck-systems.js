(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.TowerboundRunDeck=api;})(typeof globalThis==="object"?globalThis:null,function(){
 "use strict";
 const copy=x=>JSON.parse(JSON.stringify(x));
 const piles=["deck","hand","discard","exhaustPile"];
 const playable=card=>!!card&&!["status","curse"].includes(card.type)&&!card.effects?.unplayable&&card.sourceType!=="equipment"&&!card.battleTemporary&&!card.temporary&&!card.battleGenerated&&!card.sabotageSource&&!card.autoTemporary;
 function mutations(card,standard){
  if(!playable(card)||card.isUpgraded||card.mutation||card.costX||card.isXCost)return[];
  const base=card.effects||{},opts=[{id:"power",label:"Закалка",...copy(standard)}];
  const alter=(id,label,extra,desc)=>({id,label,effects:{...copy(base),...Object.fromEntries(Object.entries(extra).map(([k,v])=>[k,(Number(base[k])||0)+v]))},description:(card.description||card.name)+" · "+desc,generateCards:card.generateCards?copy(card.generateCards):null});
  if(card.type==="attack"){
   opts.push(alter("control","Подавление",{weak:2},"+2 слабости"),alter("guard","Защитный выпад",{block:5},"+5 брони"));
  }else if(card.type==="defense"){
   opts.push(alter("ward","Очищение клинка",{weak:1},"+1 слабость"),alter("flow","Боевой ритм",{draw:1},"+1 карта"));
  }else if(Number(card.cost)>0){
   opts.push(alter("guard","Оберег",{block:5},"+5 брони"),alter("flow","Прозрение",{draw:1},"+1 карта"));
  }else opts.push(alter("guard","Оберег",{block:5},"+5 брони"));
  return opts;
 }
 function applyMutation(card,choice,opts,node){
  if(!playable(card)||card.isUpgraded||card.mutation||!node)return false;
  const opt=opts.find(o=>o.id===choice);if(!opt)return false;
  card.isUpgraded=true;card.effects=copy(opt.effects);card.upgradedEffects=copy(opt.effects);
  card.description=opt.description;card.upgradedDescription=opt.description;
  if(opt.generateCards){card.generateCards=copy(opt.generateCards);card.upgradedGenerateCards=copy(opt.generateCards);}
  if(choice!=="power")delete card.upgradedExhaust;
  card.mutation={version:1,choice:opt.id,node:String(node),label:opt.label};return true;
 }
 function reserve(list,active,valid){
  return Array.from(new Set(Array.isArray(list)?list:[])).filter(id=>typeof id==="string"&&valid(id)&&!active.includes(id)).slice(0,3);
 }
 function swap(c,instanceId,incoming,valid,create){
  if(!c||!c.run||!Array.isArray(c.run.deckCardIds)||c.run.deckCardIds.length!==15)return false;
  const ids=c.run.deckCardIds,slots=reserve(c.run.deckReserve,ids,valid);if(!slots.includes(incoming))return false;
  if(piles.some(p=>(c[p]||[]).some(card=>card.id===incoming)))return false;
  const rows=piles.flatMap(p=>(c[p]||[]).map((card,index)=>({card,p,index})));
  const row=rows.find(row=>String(row.card.instanceId)===String(instanceId));
  if(!row||!playable(row.card)||row.card.isUpgraded||row.card.mutation||!ids.includes(row.card.id)||rows.filter(r=>r.card.id===row.card.id&&playable(r.card)).length!==ids.filter(id=>id===row.card.id).length)return false;
  const newCard=create(incoming);if(!newCard||newCard.id!==incoming||!playable(newCard))return false;
  const next=ids.slice();next[next.indexOf(row.card.id)]=incoming;
  c[row.p][row.index]=newCard;c.run.deckCardIds=next;
  c.run.deckReserve=reserve(slots.filter(id=>id!==incoming).concat(row.card.id),next,valid);
  return true;
 }
 const SECRETS={
 assassin:{name:"Ядовитая завеса",cards:["assassin_poison_blade","assassin_shadow"],relic:"ancient_assassin_eye",effect:{weak:2,block:4},text:"+2 слабости, +4 брони"},
 destroyer:{name:"Гром кузни",cards:["destroyer_crush","destroyer_warcry"],relic:"destroyer_greatsword_relic",effect:{vulnerable:2,block:5},text:"+2 уязвимости, +5 брони"},
 bishop:{name:"Завет света",cards:["bishop_prayer","bishop_divine_shield"],relic:"bishop_healing_relic",effect:{block:6,draw:1},text:"+6 брони, +1 карта"},
 dragonkin:{name:"Паровая чешуя",cards:["dragonkin_flame","dragonkin_frost"],relic:"dragonkin_fire_relic",effect:{burn:2,block:5},text:"+2 горения, +5 брони"},
 elemental:{name:"Грозовой круг",cards:["elemental_chain","elemental_storm"],relic:"elemental_earth_relic",effect:{weak:2,draw:1},text:"+2 слабости, +1 карта"},
 duelist:{name:"Зеркальная сталь",cards:["duelist_riposte","duelist_parry"],relic:"duelist_rapier_relic",effect:{block:7,draw:1},text:"+7 брони, +1 карта"},
 shaman:{name:"Дыхание духов",cards:["shaman_spirit","shaman_totem"],relic:"shaman_spirits_relic",effect:{poison:2,block:5},text:"+2 яда, +5 брони"}
 };
 function secret(c,state){const s=SECRETS[c?.classId];if(!s||!(c.relics||[]).includes(s.relic)||!(c.gear||[]).some(g=>g&&g.type==="equipment"&&(g.slot==="weapon"||g.slot===0)))return null;const ids=[...piles.flatMap(p=>c[p]||[]),state?.reservedReaction?.card,state?.chargedSpell?.card].filter(playable).map(card=>card.id);return s.cards.every(id=>ids.includes(id))?s:null;}
 function secretPlan(c,card,b){const s=secret(c,b);return !b||b.guildRaid||b.dailyBoss||b.towerFloor||b.secretBuildUsed||!s||!playable(card)||card?.id!==s.cards[0]?null:s;}
 return{mutations,applyMutation,reserve,swap,SECRETS,secret,secretPlan,playable};
});
