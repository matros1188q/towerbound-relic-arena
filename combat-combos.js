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

 function evaluate(input){
  const ctx={history:[],used:{},others:0,...input};
  const result={list:[],damageBonus:0,blockBonus:0,add:{},consume:[],spreads:[],healPercent:0,energy:0,draw:0,onKillEnergy:0,overhealToBlock:false,once:[]};
  const signature=SIGNATURES[ctx.branch];
  const rules=signature?[...COMMON,{...signature,id:ctx.branch,signature:true}]:COMMON;
  for(const rule of rules){
   if(rule.once&&ctx.used[rule.id])continue;
   const hit=rule.run(ctx);if(!hit)continue;
   result.list.push({id:rule.id,name:rule.name,text:rule.text,signature:!!rule.signature});
   result.damageBonus+=num(hit.damageBonus);result.blockBonus+=num(hit.blockBonus);
   for(const [key,value] of Object.entries(hit.add||{}))result.add[key]=num(result.add[key])+value;
   result.consume.push(...(hit.consume||[]));
   if(hit.spread&&hit.spread.amount>0)result.spreads.push(hit.spread);
   result.healPercent+=num(hit.healPercent);result.energy+=num(hit.energy);result.draw+=num(hit.draw);
   result.onKillEnergy+=num(hit.onKill?.energy);result.overhealToBlock=result.overhealToBlock||!!hit.overhealToBlock;
   result.once.push(rule.id);
  }
  result.damageBonus=Math.min(MAX_DAMAGE_BONUS,result.damageBonus);
  return result;
 }
 // Short label for a card in hand: the signature first, then the damage bonus.
 function label(result){
  if(!result?.list.length)return "";
  const main=result.list.find(item=>item.signature)||result.list[0];
  const more=result.list.length>1?" +"+(result.list.length-1):"";
  return main.name+more+(result.damageBonus>0?" · +"+pct(result.damageBonus)+"%":"");
 }
 function describe(result){if(!result?.list?.length)return "";return result.list.map(item=>item.text||item.name).join(" · ");}
 const api=Object.freeze({COMMON,SIGNATURES,evaluate,label,describe});
 root.TowerboundCombos=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
