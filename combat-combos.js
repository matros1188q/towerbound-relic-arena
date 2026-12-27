// Card combos: order of cards and statuses on the target. Every specialization has its own signature.
// Pure rules without DOM or storage; nothing here is saved.
(function(root){
 "use strict";
 const MAX_DAMAGE_BONUS=1.5;
 const STATUSES=["poison","bleed","burn","weak","vulnerable"];
 const num=value=>Math.max(0,Number(value)||0);
 const pct=value=>Math.round(value*100);
 const last=ctx=>ctx.history[ctx.history.length-1];
 const attack=ctx=>ctx.kind==="attack"&&!!ctx.target;
 const hpShare=unit=>unit&&Number(unit.maxHp)>0?num(unit.hp)/Number(unit.maxHp):1;

 // Available to every class.
 const COMMON=[
  {id:"wounds",name:"Заражённые раны",text:"+30% урона по цели с ядом и кровотечением",run:ctx=>attack(ctx)&&num(ctx.target.poison)>0&&num(ctx.target.bleed)>0?{damageBonus:.3}:null},
  {id:"finish",name:"Добивание",text:"+25% урона по цели, у которой 25% здоровья или меньше",run:ctx=>attack(ctx)&&hpShare(ctx.target)<=.25?{damageBonus:.25}:null},
  {id:"counter",name:"Контрудар",text:"+25% урона у атаки сразу после защиты",run:ctx=>attack(ctx)&&last(ctx)==="defense"?{damageBonus:.25}:null},
  {id:"rush",name:"Натиск",text:"+30% урона у третьей атаки подряд",run:ctx=>attack(ctx)&&ctx.history.length>=2&&ctx.history.slice(-2).every(kind=>kind==="attack")?{damageBonus:.3}:null},
  {id:"brace",name:"Против слабого",text:"+40% брони, если цель ослаблена",run:ctx=>ctx.kind==="defense"&&num(ctx.target?.weak)>0&&num(ctx.cardBlock)>0?{blockBonus:Math.ceil(ctx.cardBlock*.4)}:null}
 ];

 const sign=(name,text,run,once)=>({name,text,run,once:!!once});
 const SIGNATURES=Object.freeze({
  bleed:sign("Вскрытие ран","Атака по цели с 3+ кровотечения снимает его: +15% урона за каждый заряд",ctx=>attack(ctx)&&num(ctx.target.bleed)>=3?{damageBonus:Math.min(MAX_DAMAGE_BONUS,.15*ctx.target.bleed),consume:["bleed"]}:null),
  poison:sign("Эпидемия","Раз в ход: ядовитая карта по цели с 3+ яда переносит половину яда на остальных",ctx=>ctx.target&&num(ctx.cardPoison)>0&&num(ctx.target.poison)>=3&&ctx.others>0?{spread:{key:"poison",amount:Math.floor(ctx.target.poison/2)}}:null,true),
  execution:sign("Приговорённый","+60% урона по цели с 35% здоровья или меньше; добивание даёт 1 энергию",ctx=>attack(ctx)&&hpShare(ctx.target)<=.35?{damageBonus:.6,onKill:{energy:1}}:null),
  exorcism:sign("Изгнание","Атака по ослабленной цели: +30% урона и уязвимость",ctx=>attack(ctx)&&num(ctx.target.weak)>0?{damageBonus:.3,add:{vulnerable:1}}:null),
  healing:sign("Избыток света","Лечение сверх максимума здоровья превращается в броню",ctx=>num(ctx.cardHeal)>0&&num(ctx.hp)+num(ctx.cardHeal)>num(ctx.maxHp)?{overhealToBlock:true}:null),
  buffs:sign("Хорал","Раз в ход: атака, защита и навык за один ход дают 1 энергию и 1 карту",ctx=>{const kinds=new Set([...ctx.history,ctx.kind]);return kinds.size===3?{energy:1,draw:1}:null;},true),
  fire_dragon:sign("Пожар","Атака поджигает цель. Атака по горящей: +30% урона, огонь перекидывается на остальных",ctx=>!attack(ctx)?null:num(ctx.target.burn)>0?{damageBonus:.3,spread:ctx.others>0?{key:"burn",amount:2}:null}:{add:{burn:2}}),
  ice_dragon:sign("Ледяной панцирь","Защита против ослабленной цели даёт ещё +60% брони",ctx=>ctx.kind==="defense"&&num(ctx.target?.weak)>0&&num(ctx.cardBlock)>0?{blockBonus:Math.ceil(ctx.cardBlock*.6)}:null),
  black_dragon:sign("Пожирание","Атака по уязвимой цели: +15% урона, раз в ход лечит 4% здоровья",ctx=>attack(ctx)&&num(ctx.target.vulnerable)>0?{damageBonus:.15,healPercent:ctx.used.black_dragon?0:.04}:null),
  fists:sign("Серия ударов","Каждая третья атака за ход наносит на 80% больше урона",ctx=>attack(ctx)&&ctx.history.filter(kind=>kind==="attack").length%3===2?{damageBonus:.8}:null),
  greatsword:sign("Тяжёлый замах","Атака первой картой хода: +50% урона",ctx=>attack(ctx)&&!ctx.history.length?{damageBonus:.5}:null),
  wand_shield:sign("Заряженный щит","Пока на вас есть броня, атаки наносят на 40% больше урона",ctx=>attack(ctx)&&num(ctx.playerBlock)>0?{damageBonus:.4}:null),
  darkness:sign("Распад","+20% урона за каждый разный эффект на цели (от двух, до 60%)",ctx=>{if(!attack(ctx))return null;const count=STATUSES.filter(key=>num(ctx.target[key])>0).length;return count>=2?{damageBonus:Math.min(.6,.2*count)}:null;}),
  water:sign("Круговорот","Раз в ход: третья карта за ход возвращает 1 энергию",ctx=>ctx.history.length===2?{energy:1}:null,true),
  earth:sign("Обвал","Атака сразу после защиты: +50% урона и слабость цели",ctx=>attack(ctx)&&last(ctx)==="defense"?{damageBonus:.5,add:{weak:1}}:null),
  dual_swords:sign("Двойной ритм","Атака сразу после атаки: +25% урона и 2 кровотечения",ctx=>attack(ctx)&&last(ctx)==="attack"?{damageBonus:.25,add:{bleed:2}}:null),
  sword_shield:sign("Ответный выпад","Атака сразу после защиты: ещё +60% урона",ctx=>attack(ctx)&&last(ctx)==="defense"?{damageBonus:.6}:null),
  rapier:sign("Первый укол","Первая атака за ход: +30% урона и уязвимость",ctx=>attack(ctx)&&!ctx.history.includes("attack")?{damageBonus:.3,add:{vulnerable:1}}:null),
  spirits:sign("Жатва духов","Атака по цели с ядом и кровотечением: ещё +25% урона, раз в ход лечит 3%",ctx=>attack(ctx)&&num(ctx.target.poison)>0&&num(ctx.target.bleed)>0?{damageBonus:.25,healPercent:ctx.used.spirits?0:.03}:null),
  dark_gods:sign("Кровавая жертва","Когда здоровья 50% или меньше, атаки наносят на 40% больше урона",ctx=>attack(ctx)&&num(ctx.maxHp)>0&&ctx.hp/ctx.maxHp<=.5?{damageBonus:.4}:null),
  nature:sign("Прорастание","Раз в ход: не атакующая карта добавляет 2 яда всем отравленным врагам",ctx=>ctx.kind!=="attack"&&ctx.anyPoisoned?{spread:{key:"poison",amount:2,onlyPoisoned:true}}:null,true)
 });

 // Masteries reward a specific tactical decision, not a passive stat increase.
 // They require an active-branch card and share the existing persisted once/turn ledger.
 const hasTarget=ctx=>!!ctx.target&&num(ctx.target.hp)>0;
 const statusCount=ctx=>STATUSES.filter(key=>num(ctx.target?.[key])>0).length;
 const ownHp=ctx=>num(ctx.maxHp)>0?num(ctx.hp)/num(ctx.maxHp):1;
 const paid=ctx=>num(ctx.cardCost)>0;
 const MASTERIES=Object.freeze({
  bleed:sign("Кровавый посев","Раз в ход: карта ветки с кровотечением по цели с 3+ ран сохраняет накопленные раны вместо вскрытия и добавляет ещё 1.",ctx=>attack(ctx)&&num(ctx.cardBleed)>0&&num(ctx.target.bleed)>=3?{replaceSignature:true,add:{bleed:1}}:null,true),
  poison:sign("Концентрированная доза","Раз в ход: если остался один враг с 3+ яда, ядовитая карта ветки добавляет ещё 4 яда и 2 слабости.",ctx=>hasTarget(ctx)&&!ctx.others&&num(ctx.cardPoison)>0&&num(ctx.target.poison)>=3?{add:{poison:4,weak:2}}:null,true),
  execution:sign("Метка жертвы","Раз в ход: навык ветки по цели с 60% здоровья или больше накладывает 2 уязвимости, готовя казнь.",ctx=>hasTarget(ctx)&&ctx.kind==="skill"&&paid(ctx)&&hpShare(ctx.target)>=.6?{add:{vulnerable:2}}:null,true),
  exorcism:sign("Священная печать","Раз в ход: платный навык ветки по уязвимой цели накладывает 1 слабость на неё и остальных врагов.",ctx=>hasTarget(ctx)&&ctx.kind==="skill"&&paid(ctx)&&num(ctx.target.vulnerable)>0?{add:{weak:1},spread:{key:"weak",amount:1}}:null,true),
  healing:sign("Чудо милосердия","Раз в ход: карта ветки с лечением при здоровье до 65% восстанавливает ещё 2% максимума и даёт 2 брони.",ctx=>num(ctx.cardHeal)>0&&ownHp(ctx)<=.65?{healPercent:.02,blockBonus:2}:null,true),
  buffs:sign("Освящённый обряд","Раз в ход: платное постоянное благословение ветки сразу после защиты возвращает 1 энергию и даёт 3 брони.",ctx=>ctx.kind==="skill"&&paid(ctx)&&ctx.cardPower&&last(ctx)==="defense"?{energy:1,blockBonus:3}:null,true),
  fire_dragon:sign("Испепеление жара","Раз в ход: атака ветки за 2+ энергии без нового горения взрывает 4+ горения на цели, снимая его: +55% урона вместо пожара.",ctx=>attack(ctx)&&num(ctx.cardCost)>=2&&!num(ctx.cardBurn)&&num(ctx.target.burn)>=4?{replaceSignature:true,consume:["burn"],damageBonus:.55}:null,true),
  ice_dragon:sign("Зимнее кольцо","Раз в ход: защитная карта ветки против ослабленной цели даёт 3 брони и накладывает 1 слабость на остальных.",ctx=>ctx.kind==="defense"&&hasTarget(ctx)&&num(ctx.cardBlock)>0&&num(ctx.target.weak)>0?{blockBonus:3,spread:{key:"weak",amount:1}}:null,true),
  black_dragon:sign("Голод бездны","Раз в ход: ядовитая карта ветки по уязвимой цели при здоровье до 75% лечит ещё 2% максимума и ослабляет цель.",ctx=>hasTarget(ctx)&&ownHp(ctx)<=.75&&num(ctx.target.vulnerable)>0&&num(ctx.cardPoison)>0?{healPercent:.02,add:{weak:1}}:null,true),
  fists:sign("Ритм нокаута","Раз в ход: многоударная карта ветки после атаки даёт 1 карту и 3 брони.",ctx=>attack(ctx)&&num(ctx.cardHits)>=2&&last(ctx)==="attack"?{draw:1,blockBonus:3}:null,true),
  greatsword:sign("Разгон клинка","Раз в ход: первая атака ветки за 2+ энергии сразу после навыка наносит +30% урона и накладывает 1 уязвимость.",ctx=>attack(ctx)&&num(ctx.cardCost)>=2&&last(ctx)==="skill"&&!ctx.history.includes("attack")?{damageBonus:.3,add:{vulnerable:1}}:null,true),
  wand_shield:sign("Разряд бастиона","Раз в ход: атака ветки за 2+ энергии при 8+ брони расходует 4 текущей брони, чтобы нанести ещё +20% урона и наложить 1 слабость.",ctx=>attack(ctx)&&num(ctx.cardCost)>=2&&num(ctx.playerBlock)>=8?{blockCost:4,damageBonus:.2,add:{weak:1}}:null,true),
  darkness:sign("Заражение тенями","Раз в ход: платный навык ветки по цели с 2+ разными эффектами добавляет ей 1 уязвимость, остальным 1 слабость.",ctx=>hasTarget(ctx)&&ctx.kind==="skill"&&paid(ctx)&&statusCount(ctx)>=2?{add:{vulnerable:1},spread:{key:"weak",amount:1}}:null,true),
  water:sign("Возвратный поток","Раз в ход: защитная карта ветки после атаки и навыка (в любом порядке) даёт 1 карту и 4 брони.",ctx=>ctx.kind==="defense"&&num(ctx.cardBlock)>0&&ctx.history.includes("attack")&&ctx.history.includes("skill")?{draw:1,blockBonus:4}:null,true),
  earth:sign("Движение плит","Раз в ход: атака ветки сразу после двух защит наносит ещё +15% урона, даёт 4 брони и накладывает 1 слабость на остальных врагов.",ctx=>attack(ctx)&&ctx.history.slice(-2).length===2&&ctx.history.slice(-2).every(k=>k==="defense")?{damageBonus:.15,blockBonus:4,spread:{key:"weak",amount:1}}:null,true),
  dual_swords:sign("Игра лезвий","Раз в ход: атака ветки за 0–1 энергию сразу после атаки по цели с 2+ кровотечения наносит ещё +10% урона, даёт 1 карту и 1 кровотечение.",ctx=>attack(ctx)&&num(ctx.cardCost)<=1&&last(ctx)==="attack"&&num(ctx.target.bleed)>=2?{damageBonus:.1,draw:1,add:{bleed:1}}:null,true),
  sword_shield:sign("Возврат в стойку","Раз в ход: защитная карта ветки сразу после атаки даёт ещё 30% своей брони, 1 карту и накладывает 1 слабость на цель.",ctx=>ctx.kind==="defense"&&num(ctx.cardBlock)>0&&last(ctx)==="attack"?{blockBonus:Math.ceil(num(ctx.cardBlock)*.3),draw:1,add:{weak:1}}:null,true),
  rapier:sign("Выпад на открытие","Раз в ход: первая атака ветки после навыка по уязвимому врагу наносит ещё +15% урона; убийство возвращает 1 энергию.",ctx=>attack(ctx)&&last(ctx)==="skill"&&!ctx.history.includes("attack")&&num(ctx.target.vulnerable)>0?{damageBonus:.15,onKill:{energy:1}}:null,true),
  spirits:sign("Покров предков","Раз в ход: неатакующая карта ветки по цели с ядом и кровотечением лечит 2% максимума и переносит 1 кровотечение на остальных.",ctx=>hasTarget(ctx)&&ctx.kind!=="attack"&&num(ctx.target.poison)>0&&num(ctx.target.bleed)>0?{healPercent:.02,spread:{key:"bleed",amount:1}}:null,true),
  dark_gods:sign("Договор с бездной","Раз в ход: платный навык ветки при здоровье до 50% возвращает 1 энергию и накладывает 1 уязвимость на цель.",ctx=>hasTarget(ctx)&&ctx.kind==="skill"&&paid(ctx)&&ownHp(ctx)<=.5?{energy:1,add:{vulnerable:1}}:null,true),
  nature:sign("Связующие корни","Раз в ход: защитная карта ветки при наличии отравленных врагов даёт 4 брони и накладывает 1 слабость и 1 яд на каждого отравленного.",ctx=>ctx.kind==="defense"&&num(ctx.cardBlock)>0&&ctx.anyPoisoned?{blockBonus:4,spreads:[{key:"weak",amount:1,onlyPoisoned:true},{key:"poison",amount:1,onlyPoisoned:true}]}:null,true)
 });
 // The opening levels have a class-specific, once-per-turn play pattern.
 // Replaces the equivalent universal bonus where one already exists; the
 // specialization's signature/mastery takes over as soon as a path is chosen.
 const DOCTRINES=Object.freeze({
  assassin:{...sign("Кровавый ритм","До специализации · раз за ход: третья атака подряд даёт +20% урона и 1 кровотечение вместо Натиска.",ctx=>attack(ctx)&&ctx.history.slice(-2).length===2&&ctx.history.slice(-2).every(k=>k==="attack")?{damageBonus:.2,add:{bleed:1}}:null,true),replaces:"rush"},
  destroyer:{...sign("Слом стойки","До специализации · раз за ход: тяжёлая атака за 2+ энергии сразу после защиты расходует 2 брони: +15% урона и слабость вместо Контрудара.",ctx=>attack(ctx)&&last(ctx)==="defense"&&num(ctx.cardCost)>=2&&num(ctx.playerBlock)>=2?{blockCost:2,damageBonus:.15,add:{weak:1}}:null,true),replaces:"counter"},
  bishop:{...sign("Милосердный ответ","До специализации · раз за ход: атака после защиты при здоровье до 85% даёт +15% урона и восстанавливает 1% максимума вместо Контрудара.",ctx=>attack(ctx)&&last(ctx)==="defense"&&ownHp(ctx)<=.85?{damageBonus:.15,healPercent:.01}:null,true),replaces:"counter"},
  dragonkin:sign("Перемена стихии","До специализации · раз за ход: платная атака новой стихией даёт цели 1 слабость.",ctx=>attack(ctx)&&paid(ctx)&&["fire","ice","dark","lightning","water","earth"].includes(ctx.cardElement)&&ctx.cardElement!==ctx.activeElement?{add:{weak:1}}:null,true),
  elemental:sign("Магический контур","До специализации · раз за ход: платная магическая атака сразу после навыка добирает 1 карту.",ctx=>attack(ctx)&&paid(ctx)&&ctx.cardMagic&&last(ctx)==="skill"?{draw:1}:null,true),
  duelist:sign("Возврат в защиту","До специализации · раз за ход: платная защита сразу после атаки даёт ещё 30% своей брони (не больше 3 базовых).",ctx=>ctx.kind==="defense"&&paid(ctx)&&last(ctx)==="attack"&&num(ctx.cardBlock)>0?{blockBonus:Math.min(3,Math.ceil(num(ctx.cardBlock)*.3))}:null,true),
  shaman:sign("Шёпот тотема","До специализации · раз за ход: платный навык по уже отравленной цели добавляет 1 яд.",ctx=>ctx.kind==="skill"&&paid(ctx)&&hasTarget(ctx)&&num(ctx.target.poison)>0?{add:{poison:1}}:null,true)
 });
 const BRANCH_TACTICS=Object.freeze({
  bleed:["assassin","Накопи 3 раны → карта кровотечения сохраняет их → скейлер или сильный удар.","Ранний взрыв сжигает кровотечение; береги накопления под крупную цель."],
  poison:["assassin","Накопи 3 яда → ядовитой картой усили одиночную цель или зарази остальных.","Быстро умирающие враги не дают яду отработать; бери прямой урон."],
  execution:["assassin","Подготовь метку навыком на здоровой цели → доведи её до 35% → добей.","Без промежуточного урона и уязвимости казнь долго не включается."],
  exorcism:["bishop","Наложи уязвимость → платным навыком ослабь врагов → бей ослабленных.","Смена цели или очистка слабости мешают раскрутить связку."],
  healing:["bishop","Сначала защита → лечение при 65% и ниже → сверхлечение преврати в броню.","Лишний ход лечения без угрозы отдаёт инициативу; держи добивающую карту."],
  buffs:["bishop","Защита → платное благословение → атака, собери три типа действий.","Рука из одних усилений не реализует ни Хорал, ни накопленный урон."],
  fire_dragon:["dragonkin","Поджигай точечными атаками → накопи 4 горения → либо взорви тяжёлым ударом, либо распространи пожар.","Поспешный взрыв лишает будущего периодического урона."],
  ice_dragon:["dragonkin","Ослабь ключевого врага → сыграй защиту ветки → распространи слабость на свиту.","Без ослабления обычный блок не запускает Ледяной панцирь."],
  black_dragon:["dragonkin","Наложи уязвимость → при потере здоровья сыграй яд → атакуй отмеченную цель.","Против уже почти добитого врага лечение от уязвимости может не успеть."],
  fists:["destroyer","Собери две дешёвые атаки → многоударная карта ветки завершает серию.","Если рука тяжёлая или энергия ушла на защиту, серия рвётся."],
  greatsword:["destroyer","Выбери: тяжёлый клинок первой картой либо подготовительный навык перед ним.","Дешёвый первый удар теряет бонус Тяжёлого замаха; экономь энергию."],
  wand_shield:["destroyer","Накопи 8 брони → дорогая атака ветки тратит 4 на усиленный разряд.","Разряд уменьшает реальную защиту; читай намерение перед атакой."],
  darkness:["elemental","Собери два разных эффекта → платный навык ветки заражает цель → атакуй.","Повтор одного статуса не заменяет разнообразие; очищение замедляет билд."],
  water:["elemental","Атака + навык → защитная третья карта возвращает темп и добор.","Моноколода из атак не включает Возвратный поток; оставляй место поддержке."],
  earth:["elemental","Две защиты подряд → атака ветки запускает Движение плит и Обвал.","Рука без атаки после двух защит не превращает накопленный блок в давление."],
  dual_swords:["duelist","Наложи 2 раны → начни атаку → дешёвым ударом ветки продолжи танец.","Дорогие карты и лишние паузы разрывают цепочку; страхуйся защитой."],
  sword_shield:["duelist","Атака → защита ветки возвращает стойку → следующий ответный выпад.","Серия одних атак или блоков не использует сильную сторону ветки."],
  rapier:["duelist","Пометь врага уязвимостью → навык → первый удар ветки с усилением.","Слабый удар в начало хода расходует преимущество первого выпада."],
  spirits:["shaman","Собери на одной цели яд и раны → поддержка ветки разносит раны → добери атаку.","Одиночный статус не вызывает Жатву и Покров предков."],
  dark_gods:["shaman","При здоровье до 50% сыграй платный навык ветки → разыграй усиленную атаку.","Удерживать здоровье низким рискованно; держи блок и следи за смертельным ударом."],
  nature:["shaman","Отрави врага → защитой ветки усили живые корни и распространяй слабость.","Если живые враги ещё не отравлены, защита не активирует корни."]
 });
 function strategyGuide(classId,branch){
  const row=BRANCH_TACTICS[branch];
  return row&&row[0]===classId?{sequence:row[1],risk:row[2],signature:SIGNATURES[branch].name,mastery:MASTERIES[branch].name}:null;
 }
 // Only canonical equipped boss items supplied by the engine can enable
 // these conditional mastery riders. They never mutate the item or deck.
 const GEAR_MASTERY=Object.freeze({
  weapon:{name:"Орудие мастерства",text:"При срабатывании мастерства активной ветки добавляет 1 к первому наложенному на цель статусу; если статуса нет, даёт 2 базовых брони.",run:hit=>{const key=Object.keys(hit.add||{})[0];return key?{add:{[key]:1}}:{blockBonus:2};}},
  chest:{name:"Доспех мастерства",text:"При срабатывании мастерства активной ветки даёт 2 базовых брони.",run:()=>({blockBonus:2})},
  amulet:{name:"Талисман мастерства",text:"При срабатывании мастерства активной ветки добирает 1 карту.",run:()=>({draw:1})}
 });

 // Manual and automatic play agree on branch card identity and actual price.
 function cardContext(card,effects,cost){
  const e=effects||{};
  return {cardWeak:num(e.weak),cardArea:num(e.damageAll)>0,cardClass:card?.classId||card?.class_id||"common",cardBranch:card?.branchId||card?.branch_id||card?.specializationId||null,cardCost:num(cost),
   cardElement:String(e.element||e.damageType||card?.damageType||""),cardMagic:!!e.magic||card?.type==="spell"||["fire","ice","dark","lightning","water","earth","arcane"].includes(String(e.damageType||card?.damageType||"")),
   cardHits:Math.max(1,num(e.hits)),cardPower:!!(card?.isPower||card?.type==="power"),
   cardBlock:num(e.block),cardHeal:num(e.heal),cardPoison:num(e.poison),cardBleed:num(e.bleed),cardBurn:num(e.burn)};
 }

 function spendBlock(block,combo){return Math.max(0,num(block)-num(combo?.blockCost));}
 // Spend a prepared status with a paid finisher, or keep it for later turns.
 const FINISHERS=Object.freeze({
  bleed:["Рваная рана","bleed","heavy"],poison:["Вскрыть яд","poison","multi"],execution:["Приговор","vulnerable","heavy"],
  exorcism:["Изгнание","vulnerable","magic"],healing:["Отпущение","weak","shelter"],buffs:["Суд света","vulnerable","multi"],
  fire_dragon:["Вспышка","burn","heavy"],ice_dragon:["Ледяная броня","weak","shelter"],black_dragon:["Чёрная желчь","poison","heavy"],
  fists:["Шквал","bleed","multi"],greatsword:["Раскол","vulnerable","heavy"],wand_shield:["Рунный щит","weak","shelter"],
  darkness:["Ночь","weak","magic"],water:["Прилив","weak","heavy"],earth:["Обвал","vulnerable","guard"],
  dual_swords:["Ножницы","bleed","multi"],sword_shield:["Ответ щитом","weak","guard"],rapier:["Укол","vulnerable","cheap"],
  spirits:["Помощь духов","weak","shelter"],dark_gods:["Жертва","poison","magic"],nature:["Дикий огонь","burn","multi"]
 });
 const conditions={
  heavy:["атака за 2+ энергии",c=>attack(c)&&c.cardCost>=2],
  multi:["серия ударов одной картой",c=>attack(c)&&c.cardHits>1],
  magic:["магическая атака",c=>attack(c)&&c.cardMagic],
  guard:["атака при наличии брони",c=>attack(c)&&c.playerBlock>0],
  cheap:["атака за 1 энергию",c=>attack(c)&&c.cardCost===1],
  shelter:["защита",c=>c.kind==="defense"]
 };
 const statusNames={bleed:"кровотечение",weak:"слабость",vulnerable:"уязвимость",burn:"горение",poison:"яд"};
 function finisher(ctx){
  const entry=FINISHERS[ctx.branch];
  if(!entry||ctx.cardBranch!==ctx.branch||ctx.cardCost<1||ctx.cardClass!==ctx.classId)return null;
  const [name,key,mode]=entry, [when,test]=conditions[mode];
  if(!test(ctx)||!ctx.target?.[key])return null;
  const defense=mode==="shelter",bonus=defense?{blockBonus:5}:{damageBonus:.32};
  return {id:"release:"+ctx.branch,name,once:true,signature:true,
   text:when+" · расходуется "+statusNames[key]+" цели · "+(defense?"+5 базовой брони":"+32% урона"),
   run:()=>({...bonus,consume:[key]})};
 }
 function evaluate(input){
  const ctx={history:[],used:{},others:0,...input};
  const result={list:[],damageBonus:0,blockBonus:0,add:{},consume:[],spreads:[],healPercent:0,energy:0,draw:0,onKillEnergy:0,overhealToBlock:false,blockCost:0,once:[]};
  const signature=SIGNATURES[ctx.branch],mastery=MASTERIES[ctx.branch],masteryId="mastery:"+ctx.branch;
  const masteryHit=mastery&&ctx.cardBranch===ctx.branch&&!ctx.used[masteryId]?mastery.run(ctx):null;
  const doctrineId="doctrine:"+ctx.classId,doctrine=DOCTRINES[ctx.classId],ownCard=!ctx.cardClass||ctx.cardClass==="common"||ctx.cardClass===ctx.classId;
  const doctrineHit=doctrine&&!ctx.branch&&ownCard&&!ctx.used[doctrineId]?doctrine.run(ctx):null;
  const rules=COMMON.filter(rule=>!doctrineHit||rule.id!==doctrine.replaces);
  if(doctrineHit)rules.push({...doctrine,id:doctrineId,signature:true,run:()=>doctrineHit});
  if(signature&&!masteryHit?.replaceSignature)rules.push({...signature,id:ctx.branch,signature:true});
  if(masteryHit){
   rules.push({...mastery,id:masteryId,signature:true,mastery:true,run:()=>masteryHit});
   if(ctx.cardClass===ctx.classId&&strategyGuide(ctx.classId,ctx.branch))for(const slot of ["weapon","chest","amulet"]){
    const trait=GEAR_MASTERY[slot],id="gear-mastery:"+slot;
    if(Array.isArray(ctx.uniqueItemTactics)&&ctx.uniqueItemTactics.includes(slot)&&!ctx.used[id])rules.push({id,...trait,once:true,equipment:true,run:()=>trait.run(masteryHit)});
   }
  }
  const t=ctx.target,action=(ctx.intent||t?.intent)?.type;
  // Only counter a visible action. Boss enrage and damage deadlines take priority.
  function tactic(id,name,text,hit){
   rules.push({id:"response:"+id,name,text,once:true,run:()=>hit});
  }
  if(t&&ctx.cardWeak>0&&last(ctx)==="defense"&&!t.stunned&&
    ["heal","shield_ally","summon_minion","boss_summon","boss_guard","boss_mirror"].includes(action)){
   tactic("break","Срыв","Слабость после защиты отменяет действие цели",{interrupt:true});
  }
  if(ctx.kind==="defense"&&["boss_heavy","boss_double","boss_quake"].includes(action)&&last(ctx)==="skill")
   tactic("brace","Упор","Защита после навыка против мощного удара даёт +6 базовой брони",{blockBonus:6});
  // Pay for the final guard. Choir already rewards all three types.
  if(ctx.kind==="defense"&&ctx.cardBlock>0&&ctx.cardCost>0&&ctx.branch!=="buffs"&&
     ctx.history.at(-2)==="attack"&&last(ctx)==="skill")
   tactic("regroup","Перегруппировка","Атака → навык → платная защита: добери карту один раз за ход",{draw:1});
  if(attack(ctx)){
   if((t.role==="tank"||action==="boss_guard")&&ctx.cardMagic)
    tactic("pierce","Пробой","Магия против танка или подготовки щита · +20% урона",{damageBonus:.2});
   if((t.role==="healer"||action==="boss_drain")&&ctx.cardHits>1)
    tactic("hunt","Охота","Серия ударов по лекарю или при подготовке вампиризма · +25%",{damageBonus:.25});
   if((t.role==="poison"||t.role==="bleed")&&last(ctx)==="skill")
    tactic("clean","Точный удар","После навыка по отравителю или кровопускателю · +20%",{damageBonus:.2});
   if(ctx.cardArea&&ctx.others>0&&["boss_summon","summon_minion"].includes(action))
    tactic("wave","Разгон","Массовый удар во время призыва · +25%",{damageBonus:.25});
  }
  if(attack(ctx)&&ctx.cardCost>0){
   if(ctx.cardElement==="fire"&&num(t.poison)>0)
    tactic("fumes","Токсичный взрыв","Огонь по отравленной цели даёт +20% урона и поджигает остальных врагов",{damageBonus:.2,spread:{key:"burn",amount:2}});
   if(ctx.cardElement==="ice"&&num(t.burn)>0)
    tactic("thermal","Термошок","Лёд по горящей цели накладывает уязвимость",{add:{vulnerable:1}});
   if(ctx.cardElement==="lightning"&&num(t.weak)>0&&ctx.others>0)
    tactic("arc","Цепной разряд","Молния по ослабленной цели накладывает слабость на остальных",{spread:{key:"weak",amount:1}});
   if(ctx.classId==="assassin"&&num(t.bleed)>0&&hpShare(t)<=.35)
    tactic("execute","Алая казнь","По кровоточащей цели с 35% ОЗ или меньше урон выше на 20%",{damageBonus:.2});
   if(ctx.classId==="duelist"&&last(ctx)==="defense"&&num(t.weak)>0)
    tactic("riposte","Парирование","После защиты удар по ослабленной цели даёт 3 базовой брони",{blockBonus:3});
  }
  const release=finisher(ctx);
  if(release)rules.push(release);
  for(const rule of rules){
   if(rule.once&&ctx.used[rule.id])continue;
   const hit=rule.run(ctx);if(!hit)continue;
   if(rule===release&&(result.consume.includes(hit.consume[0])||result.damageBonus+num(hit.damageBonus)>MAX_DAMAGE_BONUS))continue;
   result.list.push({id:rule.id,name:rule.name,text:rule.text,signature:!!rule.signature,mastery:!!rule.mastery,equipment:!!rule.equipment});
   result.damageBonus+=num(hit.damageBonus);result.blockBonus+=num(hit.blockBonus);result.blockCost+=num(hit.blockCost);
   for(const [key,value] of Object.entries(hit.add||{}))result.add[key]=num(result.add[key])+value;
   result.consume.push(...(hit.consume||[]));
   for(const spread of (hit.spreads||[hit.spread]))if(spread&&spread.amount>0)result.spreads.push(spread);
   result.healPercent+=num(hit.healPercent);result.energy+=num(hit.energy);result.draw+=num(hit.draw);
   result.onKillEnergy+=num(hit.onKill?.energy);result.overhealToBlock=result.overhealToBlock||!!hit.overhealToBlock;
   if(hit.interrupt)result.interrupt=true;
   result.once.push(rule.id);
  }
  result.damageBonus=Math.min(MAX_DAMAGE_BONUS,result.damageBonus);
  return result;
 }
 // Short label for a card in hand: the signature first, then the damage bonus.
 function label(result){
  if(!result?.list.length)return "";
  if(result.interrupt)return "Срыв действия";
  if(result.list.some(x=>x.id==="response:regroup"))return "+1 карта";
  const spend=result.list.find(item=>item.id.startsWith("release:"));
  if(spend)return "−"+statusNames[FINISHERS[spend.id.slice(8)][1]]+(result.damageBonus?" +"+pct(result.damageBonus)+"%":" +5 брони");
  const main=result.list.find(item=>item.mastery)||result.list.find(item=>item.signature)||result.list[0];
  const more=result.list.length>1?" +"+(result.list.length-1):"";
  return main.name+more+(result.damageBonus>0?" · +"+pct(result.damageBonus)+"%":"");
 }
 function describe(result){if(!result?.list?.length)return "";return result.list.map(item=>item.text||item.name).join(" · ");}
 const api=Object.freeze({FINISHERS,COMMON,SIGNATURES,MASTERIES,DOCTRINES,GEAR_MASTERY,strategyGuide,cardContext,spendBlock,evaluate,label,describe});
 root.TowerboundCombos=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
