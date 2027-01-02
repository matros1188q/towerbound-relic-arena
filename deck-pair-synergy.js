// Read-only deckbuilding guidance. Rules mirror combat runtime; no changes to combat or saves.
(function(root){"use strict";
const categories=Object.freeze({
 poison:{label:"Яд",short:"Яд"},bleed:{label:"Кровотечение",short:"Кр."},guard:{label:"Защита",short:"Щит"},
 power:{label:"Усиление урона",short:"Ур."},energy:{label:"Энергия",short:"Эн."},draw:{label:"Добор",short:"Доб."},
 resource:{label:"Ресурс класса",short:"Кл."},combo:{label:"Последовательность карт",short:"Св."}
});
const positive=v=>Math.max(0,Number(v)||0),e=c=>c.effects||{},cost=c=>positive(c.cost),x=c=>!!(c.costX||c.isXCost),
 attack=c=>["damage","damageAll","damagePerEnergy","damagePerPoison","damagePerBleed","damageMissingHp"].some(k=>positive(e(c)[k])),
 hit=c=>attack(c)||positive(e(c).damagePerCardPlayed)>0,
 magic=c=>c.id==="elemental_storm"||e(c).magic||c.magic||c.type==="spell"||["arcane","fire","ice","dark","lightning","water","earth"].includes(String(e(c).damageType||c.damageType||"").toLowerCase()),
 finisher=c=>!!(c.finisher||e(c).finisher||c.tags?.includes("finisher")),
 defense=c=>!attack(c)&&positive(e(c).block)>0,
 valid=(c,owned,cls)=>!!c&&owned.has(c.id)&&!["curse","status"].includes(c.type)&&!e(c).unplayable&&![c.classId,c.class_id].some(v=>v&&v!=="common"&&v!==cls);
const fmt=n=>String(n).replace(".",",");
function ordered(a,b,cls,branch,add){
 const A=e(a),B=e(b),p=k=>positive(A[k]),q=k=>positive(B[k]);
 function rule(id,cat,kind,text){add({id,category:cat,kind,first:a.id,second:b.id,text:"«"+a.name+"» → «"+b.name+"»: "+text});}
 if(p("poison")&&q("damagePerPoison"))rule("poison-damage","poison","mechanic","урон второй карты растёт на "+fmt(q("damagePerPoison"))+" баз. ед. за каждый сохраняющийся заряд яда на той же цели.");
 if(p("bleed")&&q("damagePerBleed"))rule("bleed-damage","bleed","mechanic","урон второй карты растёт на "+fmt(q("damagePerBleed"))+" баз. ед. за каждый сохраняющийся заряд кровотечения на той же цели.");
 if(p("bleed")&&q("healPerBleed"))rule("bleed-heal","bleed","mechanic","лечение второй картой получает "+fmt(q("healPerBleed"))+" баз. ед. за каждый сохраняющийся заряд кровотечения на выбранной цели.");
 if(p("poison")&&q("conditionalBleed"))rule("poison-bleed","poison","conditional","если цель всё ещё отравлена, вторая карта дополнительно накладывает "+fmt(q("conditionalBleed"))+" ед. кровотечения.");
 if(p("block")&&q("bonusDamageIfBlock")&&(q("damage")||q("damageAll")))rule("block-damage","guard","mechanic","если ваша броня сохранилась, вторая карта добавляет "+fmt(q("bonusDamageIfBlock"))+" баз. ед. урона.");
 if(p("nextAttackDamage")&&hit(b))rule("next-hit","power","mechanic","первая карта прибавляет "+fmt(p("nextAttackDamage"))+" к базовому урону следующей карты, наносящей урон. Не расходуйте усиление другой атакой.");
 if(p("vulnerable")&&hit(b))rule("vulnerable","power","mechanic","пока на той же цели есть уязвимость, входящий урон умножается на 1,5 до щитов и ограничений.");
 if(p("fury")&&hit(b))rule("fury","power","mechanic","первая карта временно повышает урон; разыграйте удар, пока усиление действует.");
 if(p("spellPower")&&hit(b)&&magic(b))rule("spell-power","power","mechanic","сила магии первой карты повышает магический урон второй до конца боя.");
 if(p("strength")&&hit(b))rule("strength","power","mechanic","первая карта увеличивает силу, которая входит в расчёт урона второй карты.");
 if(p("dexterity")&&q("block"))rule("dexterity","guard","mechanic","ловкость первой карты прибавляется к расчёту брони второй.");
 if(!x(a)&&p("energy")>cost(a)&&x(b)&&q("damagePerEnergy"))rule("energy-x","energy","mechanic","первая карта даёт чистый прирост энергии до лимита. Если потратить эту энергию на X-карту, каждая единица даёт "+fmt(q("damagePerEnergy"))+" баз. ед. урона.");
 if(!x(a)&&p("energy")>cost(a)&&!x(b)&&cost(b)>=2)rule("energy-support","energy","support","чистый прирост энергии может помочь оплатить дорогую карту, если энергии не хватает и лимит не достигнут.");
 if(p("nextCardCostReduction")&&!x(b)&&cost(b)>0)rule("discount","energy","mechanic","первая карта снижает цену следующих карт. Сыграйте вторую до расходования скидки.");
 if(!x(a)&&p("energy")>cost(a)&&q("draw"))rule("energy-draw","draw","support","одна карта пополняет энергию, другая добирает карты. Это помогает разыграть больше карт, если есть свободные места в руке и энергия не упирается в лимит.");
 if(!x(a)&&cost(a)===0&&q("damagePerCardPlayed"))rule("played-count","draw","mechanic","бесплатная карта увеличивает число сыгранных карт в этом ходу; вторая получает "+fmt(q("damagePerCardPlayed"))+" баз. ед. урона за ранее сыгранную карту.");
 // combat-combos.js COMMON counter/brace and specific signatures; use cardKind exactly.
 if(defense(a)&&attack(b))rule("counter","combo","conditional","сыграйте защиту и сразу атаку в одном ходу по живой цели: «Контрудар» добавляет 25% урона"+(!branch&&["bishop","destroyer"].includes(cls)?" (пока особый приём класса не заменил этот бонус)":"")+(branch==="sword_shield"?" и «Ответный выпад» дополнительно 60%":branch==="earth"?" и «Обвал» дополнительно 50% и слабость":"")+". Общий бонус ограничен правилами боя.");
 if(p("weak")&&defense(b))rule("brace","guard","conditional","защита против ещё ослабленной цели получает 40% дополнительной базовой брони"+(branch==="ice_dragon"?" и 60% от «Ледяного панциря»":"")+".");
 if(p("poison")&&!p("bleed")&&q("bleed")&&!q("poison"))rule("wounds-setup","combo","support","наложите яд и кровотечение на одну цель. Пока оба эффекта сохранены, следующая атакующая карта может активировать «Заражённые раны» (+30% урона). Для полного эффекта нужна ещё одна атака.");
 if(p("poison")&&p("bleed")&&attack(b))rule("wounds","combo","conditional","по той же живой цели с ядом и кровотечением сработают «Заражённые раны»: +30% урона.");
 if(branch==="dual_swords"&&attack(a)&&attack(b))rule("dual-rhythm","combo","conditional","две атаки подряд в одном ходу активируют «Двойной ритм»: вторая получает +25% урона и накладывает 2 кровотечения.");
 if(branch==="wand_shield"&&p("block")&&attack(b))rule("charged-shield","guard","conditional","пока сохраняется ваша броня, «Заряженный щит» повышает урон атак на 40%.");
 if(branch==="exorcism"&&p("weak")&&attack(b))rule("exorcism","power","conditional","по ещё ослабленной цели «Изгнание» даёт +30% урона и уязвимость.");
 if(branch==="nature"&&p("poison")&&!attack(b))rule("sprout","poison","conditional","раз в ход неатакующая карта добавляет 2 яда уже отравленным врагам («Прорастание»).");
 if(branch==="poison"&&p("poison")>=3&&q("poison"))rule("epidemic","poison","conditional","если на цели осталось 3+ яда и есть другие враги, «Эпидемия» раз в ход переносит половину яда на них.");
 if(cls==="duelist"&&attack(a)&&!finisher(a)&&attack(b)&&finisher(b))rule("charges","resource","conditional","обычная атака даёт 1 заряд. Накопите 3 (одной карты недостаточно): вторая требует 3 заряда, тратит их и наносит тройной урон.");
 if(cls==="bishop"&&!attack(a)&&(p("heal")||(!x(a)&&cost(a)>0&&p("block")&&!p("healPerBleed")))&&attack(b)&&!q("damageMissingHp"))rule("faith","resource","mechanic","первая карта даёт 1 веру (для платной защиты); следующая атака тратит накопленную веру и получает дополнительный урон.");
 if(cls==="elemental"&&!x(a)&&cost(a)>0&&!attack(a)&&!magic(a)&&magic(b)&&hit(b))rule("magic-charge","resource","mechanic","платная немагическая неатакующая карта даёт 1 магический заряд; следующий магический удар тратит заряды и получает +10% урона за каждый (до 10 зарядов).");
 if(cls==="destroyer"&&p("fury")&&hit(b))rule("rage","resource","mechanic","усиление также накапливает ярость Разрушителя; накопленная ярость прибавляется к базовому урону последующих ударов.");
}
function forCard(card,deckIds,db,owned,cls,branch=""){
 const pairs=[],counts=Object.create(null);
 if(!valid(card,owned,cls))return {pairs,categories:[],count:0};
 for(const id of [...new Set(deckIds||[])]){
  const source=db[id];if(id===card.id||!valid(source,owned,cls))continue;
  const relations=[],seen=new Set(),add=r=>{const key=[r.id,r.first,r.second].join("|");if(!seen.has(key)){seen.add(key);relations.push(r);}};
  ordered(source,card,cls,branch,add);ordered(card,source,cls,branch,add);
  if(!relations.length)continue;
  pairs.push({sourceId:source.id,sourceName:source.name,relations});
  for(const key of new Set(relations.map(r=>r.category)))counts[key]=(counts[key]||0)+1;
 }
 return {pairs,count:pairs.length,categories:Object.keys(categories).filter(k=>counts[k]).map(k=>({id:k,...categories[k],count:counts[k]}))};
}

// Presentation-only English renderers. The canonical relation object and Russian
// rule descriptions stay unchanged; unknown/unmatched relations retain their source.
const categoryEN=Object.freeze({
 poison:{label:"Poison",short:"Psn"},bleed:{label:"Bleed",short:"Bld"},guard:{label:"Defense",short:"Blk"},
 power:{label:"Damage boost",short:"Dmg"},energy:{label:"Energy",short:"Eng"},draw:{label:"Draw",short:"Drw"},
 resource:{label:"Class resource",short:"Cls"},combo:{label:"Card sequence",short:"Seq"}
});
const englishRule=Object.freeze({
 "poison-damage":[/^урон второй карты растёт на ([\d,]+) баз\. ед\. за каждый сохраняющийся заряд яда на той же цели\.$/,n=>"The second card gains "+n+" base damage per remaining Poison stack on the same target."],
 "bleed-damage":[/^урон второй карты растёт на ([\d,]+) баз\. ед\. за каждый сохраняющийся заряд кровотечения на той же цели\.$/,n=>"The second card gains "+n+" base damage per remaining Bleed stack on the same target."],
 "bleed-heal":[/^лечение второй картой получает ([\d,]+) баз\. ед\. за каждый сохраняющийся заряд кровотечения на выбранной цели\.$/,n=>"The second card gains "+n+" base healing per remaining Bleed stack on the selected target."],
 "poison-bleed":[/^если цель всё ещё отравлена, вторая карта дополнительно накладывает ([\d,]+) ед\. кровотечения\.$/,n=>"If the target is still poisoned, the second card applies an additional "+n+" Bleed."],
 "block-damage":[/^если ваша броня сохранилась, вторая карта добавляет ([\d,]+) баз\. ед\. урона\.$/,n=>"If your Block remains, the second card adds "+n+" base damage."],
 "next-hit":[/^первая карта прибавляет ([\d,]+) к базовому урону следующей карты, наносящей урон\. Не расходуйте усиление другой атакой\.$/,n=>"The first card adds "+n+" to the next damaging card’s base damage. Do not spend the boost on another attack."],
 "vulnerable":[/^пока на той же цели есть уязвимость, входящий урон умножается на 1,5 до щитов и ограничений\.$/,()=> "While Vulnerable remains on the same target, incoming damage is multiplied by 1.5 before shields and caps."],
 "fury":[/^первая карта временно повышает урон; разыграйте удар, пока усиление действует\.$/,()=> "The first card temporarily increases damage; play the attack while the boost lasts."],
 "spell-power":[/^сила магии первой карты повышает магический урон второй до конца боя\.$/,()=> "The first card’s Spell Power increases the second card’s magic damage until the battle ends."],
 "strength":[/^первая карта увеличивает силу, которая входит в расчёт урона второй карты\.$/,()=> "The first card increases Strength, which contributes to the second card’s damage."],
 "dexterity":[/^ловкость первой карты прибавляется к расчёту брони второй\.$/,()=> "The first card’s Dexterity contributes to the second card’s Block."],
 "energy-x":[/^первая карта даёт чистый прирост энергии до лимита\. Если потратить эту энергию на X-карту, каждая единица даёт ([\d,]+) баз\. ед\. урона\.$/,n=>"The first card provides a net Energy gain up to the cap. Spend that Energy on the X-cost card for "+n+" base damage per unit."],
 "energy-support":[/^чистый прирост энергии может помочь оплатить дорогую карту, если энергии не хватает и лимит не достигнут\.$/,()=> "Net Energy gain can help pay for an expensive card when Energy is insufficient and the cap has not been reached."],
 "discount":[/^первая карта снижает цену следующих карт\. Сыграйте вторую до расходования скидки\.$/,()=> "The first card reduces the cost of following cards. Play the second before the discount is spent."],
 "energy-draw":[/^одна карта пополняет энергию, другая добирает карты\. Это помогает разыграть больше карт, если есть свободные места в руке и энергия не упирается в лимит\.$/,()=> "One card restores Energy, the other draws cards. This helps you play more if there is space in your hand and Energy is not at the cap."],
 "played-count":[/^бесплатная карта увеличивает число сыгранных карт в этом ходу; вторая получает ([\d,]+) баз\. ед\. урона за ранее сыгранную карту\.$/,n=>"The free card increases the number of cards played this turn; the second gains "+n+" base damage per previously played card."],
 "counter":[/^сыграйте защиту и сразу атаку в одном ходу по живой цели: «Контрудар» добавляет 25% урона( \(пока особый приём класса не заменил этот бонус\)| и «Ответный выпад» дополнительно 60%| и «Обвал» дополнительно 50% и слабость)?\. Общий бонус ограничен правилами боя\.$/,extra=>"Play a defense then immediately an attack in the same turn against a living target: Counterattack adds 25% damage"+({" (пока особый приём класса не заменил этот бонус)":" (unless the class-specific move replaces that bonus)"," и «Ответный выпад» дополнительно 60%":" and Riposte adds another 60%"," и «Обвал» дополнительно 50% и слабость":" and Rockslide adds another 50% plus Weakness"}[extra]||"")+". The total bonus is capped by combat rules."],
 "brace":[/^защита против ещё ослабленной цели получает 40% дополнительной базовой брони( и 60% от «Ледяного панциря»)?\.$/,extra=>"Defense against a still weakened target gains 40% additional base Block"+(extra?" and 60% from Ice Carapace":"")+"."],
 "wounds-setup":[/^наложите яд и кровотечение на одну цель\. Пока оба эффекта сохранены, следующая атакующая карта может активировать «Заражённые раны» \(\+30% урона\)\. Для полного эффекта нужна ещё одна атака\.$/,()=> "Apply Poison and Bleed to the same target. While both remain, the next attack card may trigger Infected Wounds (+30% damage). One more attack is needed for the full effect."],
 "wounds":[/^по той же живой цели с ядом и кровотечением сработают «Заражённые раны»: \+30% урона\.$/,()=> "Infected Wounds triggers against the same living target with Poison and Bleed: +30% damage."],
 "dual-rhythm":[/^две атаки подряд в одном ходу активируют «Двойной ритм»: вторая получает \+25% урона и накладывает 2 кровотечения\.$/,()=> "Two attacks in a row during the same turn trigger Dual Rhythm: the second gains +25% damage and applies 2 Bleed."],
 "charged-shield":[/^пока сохраняется ваша броня, «Заряженный щит» повышает урон атак на 40%\.$/,()=> "While your Block remains, Charged Shield increases attack damage by 40%."],
 "exorcism":[/^по ещё ослабленной цели «Изгнание» даёт \+30% урона и уязвимость\.$/,()=> "Exorcism gives +30% damage and Vulnerable against a still weakened target."],
 "sprout":[/^раз в ход неатакующая карта добавляет 2 яда уже отравленным врагам \(«Прорастание»\)\.$/,()=> "Once per turn, a non-attack card adds 2 Poison to already poisoned enemies (Sprout)."],
 "epidemic":[/^если на цели осталось 3\+ яда и есть другие враги, «Эпидемия» раз в ход переносит половину яда на них\.$/,()=> "If the target has 3+ Poison remaining and other enemies are present, Epidemic spreads half the Poison to them once per turn."],
 "charges":[/^обычная атака даёт 1 заряд\. Накопите 3 \(одной карты недостаточно\): вторая требует 3 заряда, тратит их и наносит тройной урон\.$/,()=> "A normal attack gives 1 Charge. Accumulate 3 (one card is not enough): the second requires and spends 3 Charges and deals triple damage."],
 "faith":[/^первая карта даёт 1 веру \(для платной защиты\); следующая атака тратит накопленную веру и получает дополнительный урон\.$/,()=> "The first card gives 1 Faith (for a paid defense); the next attack spends accumulated Faith and gains additional damage."],
 "magic-charge":[/^платная немагическая неатакующая карта даёт 1 магический заряд; следующий магический удар тратит заряды и получает \+10% урона за каждый \(до 10 зарядов\)\.$/,()=> "A paid non-magic, non-attack card gives 1 Magic Charge; the next magic hit spends the charges and gains +10% damage each (up to 10 charges)."],
 "rage":[/^усиление также накапливает ярость Разрушителя; накопленная ярость прибавляется к базовому урону последующих ударов\.$/,()=> "The boost also builds the Destroyer’s Rage; accumulated Rage is added to the base damage of subsequent hits."]
});
function localizedCategory(id,lang){return lang==="en"?categoryEN[id]||categories[id]:categories[id];}
function localizedRelation(relation,db,locale){
 if(locale?.getLanguage?.()!=="en"||!relation?.text)return relation?.text||"";
 const first=db?.[relation.first],second=db?.[relation.second],rule=englishRule[relation.id];
 if(!first||!second||!rule)return relation.text;
 const prefix="«"+first.name+"» → «"+second.name+"»: ";
 if(!relation.text.startsWith(prefix))return relation.text;
 const m=relation.text.slice(prefix.length).match(rule[0]);
 if(!m)return relation.text;
 const name=c=>locale.card?.(c)?.name||c.name;
 const args=m.slice(1).map(v=>v&&/^[\d,]+$/.test(v)?v.replace(",","."):v);
 return "«"+name(first)+"» → «"+name(second)+"»: "+rule[1](...args);
}

const api=Object.freeze({categories,forCard,localizedCategory,localizedRelation});
root.TowerboundDeckPairSynergy=api;
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);

