// Team tactics: how enemies in one group affect each other.
// Pure rules without DOM or storage. A mob only gets the optional `tactic` field.
(function(root){
 "use strict";
 const TACTICS=Object.freeze({
  guardian:{icon:"🛡️",name:"Защитник",hint:"союзники получают на 40% меньше прямого урона и урона от горения (яд и кровь обходят защиту)"},
  warlord:{icon:"🚩",name:"Знаменосец",hint:"союзники бьют на 30% сильнее; его гибель ослабляет их"},
  avenger:{icon:"💢",name:"Мститель",hint:"+30% урона за каждого павшего союзника"},
  summoner:{icon:"☠️",name:"Призыватель",hint:"каждый 2-й свой ход зовёт прислужника, максимум 2; не более 6 живых врагов"},
  executioner:{icon:"🪓",name:"Палач",hint:"+60% урона, если вы отравлены или истекаете кровью"},
  shielder:{icon:"🧱",name:"Щитоносец",hint:"каждый 2-й свой ход даёт щит самому раненому союзнику"},
  bomber:{icon:"💣",name:"Подрывник",hint:"при гибели взрывается: 10% вашего здоровья (не убивает)"},
  mirror:{icon:"🪞",name:"Зеркальщик",hint:"первый удар каждого хода по нему слабее на 50%"}
 });
 // Floors introduce one tactic at a time, then repeat; from floor 30 two are combined.
 const ORDER=["guardian","warlord","avenger","summoner","executioner","shielder","bomber","mirror"];
 const FIRST_STAGE=3,PAIR_STAGE=30,MAX_SUMMONS=2,MAX_ALIVE=6;
 const alive=enemy=>!!enemy&&enemy.alive!==false&&(enemy.hp===undefined||Number(enemy.hp)>0);
 const others=(enemy,enemies)=>(enemies||[]).filter(item=>item&&item!==enemy&&item.index!==enemy.index);

 function pickHost(mobs,tactic){
  const free=mobs.filter(mob=>!mob.tactic&&mob.type!=="boss");
  if(tactic==="guardian")return free.find(mob=>mob.role==="tank")||free[free.length-1];
  if(tactic==="executioner"){
   if(!mobs.some(mob=>mob.role==="poison"||mob.role==="bleed"||mob.mechanic==="poison"))return null;
   return free.find(mob=>mob.role!=="poison"&&mob.role!=="bleed");
  }
  return free.find(mob=>mob.role==="normal")||free.find(mob=>mob.role!=="healer")||free[0];
 }
 function assign(mobs,stage){
  const floor=Math.floor(Number(stage)||0);
  if(!Array.isArray(mobs)||mobs.length<2||floor<FIRST_STAGE)return mobs;
  if(mobs.some(mob=>mob.tactic||mob.champion||mob.type==="boss"))return mobs;
  const first=(floor-FIRST_STAGE)%ORDER.length;
  const wanted=floor>=PAIR_STAGE&&mobs.length>2?[ORDER[first],ORDER[(first+2)%ORDER.length]]:[ORDER[first]];
  for(const planned of wanted){
   // A full group leaves no room for minions, so it gets an avenger instead.
   const tactic=planned==="summoner"&&mobs.length>=MAX_ALIVE?"avenger":planned;
   const host=pickHost(mobs,tactic);if(host)host.tactic=tactic;}
  return mobs;
 }
 // One reciprocal, original pair. The death bonus is derived, never stacked.
 const LINK_MULTIPLIER=1.15;
 function validLinkMember(enemy){return !!enemy&&Number.isInteger(enemy.index)&&enemy.type!=="boss"&&!enemy.champion&&!enemy.summoned&&!/^(boss-add-|tactic-add-|elite-add-)/.test(String(enemy.id||""));}
 function linkPartner(enemy,enemies){
  if(!validLinkMember(enemy)||!Number.isInteger(enemy.linkPartnerIndex)||enemy.linkPartnerIndex===enemy.index)return null;
  const mate=(enemies||[]).find(e=>e?.index===enemy.linkPartnerIndex);
  return validLinkMember(mate)&&mate.linkPartnerIndex===enemy.index?mate:null;
 }
 function assignLinkedGroup(mobs,stage,serial=0){
  if(!Array.isArray(mobs)||mobs.length<2||Math.floor(Number(stage)||0)<30||Number(stage)%10===0||(Number(stage)+Number(serial||0))%7!==0)return mobs;
  if(mobs.some(m=>Number.isInteger(m?.linkPartnerIndex)||m?.type==="boss"||m?.champion))return mobs;
  const pair=mobs.filter(m=>validLinkMember(m)&&m.tactic!=="summoner"&&m.tactic!=="bomber").slice(0,2);
  if(pair.length!==2)return mobs;
  pair[0].linkPartnerIndex=pair[1].index;pair[1].linkPartnerIndex=pair[0].index;return mobs;
 }
 function projectLinkedDeaths(stage,enemies){
  const canonical=stage?.mobs||[],confirmed=new Set(stage?.killedIndices||[]);
  for(const enemy of enemies||[]){
   if(!enemy)continue;
   const source=canonical[enemy.index],partner=linkPartner(source,canonical);
   if(!source||source.index!==enemy.index||!partner||!validLinkMember(enemy)){delete enemy.linkPartnerIndex;delete enemy.linkDeathConfirmed;continue;}
   enemy.linkPartnerIndex=partner.index;
   if(confirmed.has(enemy.index)){enemy.linkDeathConfirmed=true;enemy.hp=0;enemy.alive=false;enemy.dead=true;enemy.pendingAttack=false;enemy.pendingAction=null;enemy.intent=null;}
   else delete enemy.linkDeathConfirmed;
  }
 }
 function linkedRupture(enemy,enemies){
  const mate=linkPartner(enemy,enemies);
  return alive(enemy)&&!!mate&&mate.linkDeathConfirmed===true&&mate.alive===false&&mate.dead===true&&Number(mate.hp)===0;
 }
 function linkState(enemy,enemies){
  const mate=linkPartner(enemy,enemies);if(!mate)return null;
  const broken=linkedRupture(enemy,enemies),partner=String(mate.name||"Противник "+(mate.index+1));
  return {partner,broken,name:broken?"Разрыв связи":"Связь рун",detail:broken?"Наносит и получает +15% прямого урона; яд и кровь без изменений.":"Напарник: "+partner+". После его гибели выживший наносит и получает +15% прямого урона (включая горение); яд и кровь без изменений."};
 }
 function damageTakenMultiplier(target,enemies){
  return (others(target,enemies).some(item=>alive(item)&&item.tactic==="guardian")?.6:1)*(linkedRupture(target,enemies)?LINK_MULTIPLIER:1);
 }
 function damageDealtMultiplier(enemy,enemies,player){
  let value=1;
  const rest=others(enemy,enemies);
  if(rest.some(item=>alive(item)&&item.tactic==="warlord"))value*=1.3;
  if(enemy.tactic==="avenger")value*=1+.3*rest.filter(item=>!alive(item)&&!item.fusionDormant).length;
  if(enemy.tactic==="executioner"&&((Number(player?.poisonStacks)||0)>0||(Number(player?.playerBleed)||0)>0))value*=1.6;
  return value*(linkedRupture(enemy,enemies)?LINK_MULTIPLIER:1);
 }
 // Applies the consequences of a death and returns a message for the player, if any.
 function onDeath(dead,enemies){
  const survivors=others(dead,enemies).filter(alive);
  const messages=[];
  if(dead.tactic==="warlord"&&survivors.length){for(const item of survivors)item.weak=(Number(item.weak)||0)+2;messages.push("🚩 Знамя пало: враги ослаблены на 2 хода");}
  if(dead.tactic==="bomber")messages.push("💣 Подрывник взорвался");
  if(dead.tactic==="guardian"&&survivors.length)messages.push(survivors.some(item=>item.tactic==="guardian")?"🛡️ Один из защитников пал":"🛡️ Защитник пал: союзники открыты");
  if(survivors.some(item=>item.tactic==="avenger"))messages.push("💢 Мститель в ярости: его урон растёт");
  return messages.join(" · ");
 }
 function shouldSummon(enemy,enemies){
  return enemy?.tactic==="summoner"&&Number(enemy.turnsTaken)%2===0&&(Number(enemy.summonsUsed)||0)<MAX_SUMMONS&&(enemies||[]).filter(alive).length<MAX_ALIVE;
 }
 // True when the summoner's next turn will be spent summoning (shown as its intent).
 function willSummonNext(enemy,enemies){
  return !!enemy&&shouldSummon({...enemy,turnsTaken:(Number(enemy.turnsTaken)||0)+1},enemies);
 }
 // Mirror: the first primary hit of each round is halved. Marks the round when it applies.
 function firstHitMultiplier(target,round,primary){
  if(!target||target.tactic!=="mirror"||!primary)return 1;
  if(target.mirrorRound===round)return 1;
  target.mirrorRound=round;return .5;
 }
 // Shielder: on its 2nd, 4th... turn returns the wounded ally to shield, otherwise null.
 function shieldTarget(enemy,enemies,preferredIndex){
  if(enemy?.tactic!=="shielder"||Number(enemy.turnsTaken)%2!==0)return null;
  const allies=others(enemy,enemies).filter(alive);
  if(!allies.length)return null;
  const preferred=preferredIndex==null?null:allies.find(item=>item.index===preferredIndex);
  if(preferred)return preferred;
  return allies.reduce((best,item)=>(Number(item.hp)/Math.max(1,Number(item.maxHp)||1))<(Number(best.hp)/Math.max(1,Number(best.maxHp)||1))?item:best,allies[0]);
 }
 function willShieldNext(enemy,enemies){
  return !!enemy&&!!shieldTarget({...enemy,turnsTaken:(Number(enemy.turnsTaken)||0)+1},enemies);
 }
 // The arena and tactical council use this read-only summary, not a second damage calculation.
 function tacticState(enemy,enemies,player){
  const tactic=TACTICS[enemy?.tactic];if(!tactic)return null;
  const rest=others(enemy,enemies),survivors=rest.filter(alive);
  const poisoned=(Number(player?.poisonStacks)||0)>0||(Number(player?.playerBleed)||0)>0;
  let compact=tactic.name,detail=tactic.hint;
  switch(enemy.tactic){
   case "guardian":compact=survivors.length?"Оберег −40%":"Нет союзников";break;
   case "warlord":compact=survivors.length?"Знамя +30%":"Нет союзников";break;
   case "avenger":compact="Ярость +"+30*rest.filter(item=>!alive(item)&&!item.fusionDormant).length+"%";break;
   case "summoner":compact="Призыв "+Math.min(MAX_SUMMONS,Number(enemy.summonsUsed)||0)+"/"+MAX_SUMMONS;break;
   case "executioner":compact=poisoned?"Казнь +60%":"Казнь условно";break;
   case "shielder":compact=enemy.intent?.type==="shield_ally"?"Щит +"+(Number(enemy.intent.amount)||0):"Щитоносец";break;
   case "bomber":compact="Взрыв 10%";break;
   case "mirror":compact=enemy.mirrorRound===(Number(player?.round)||1)?"Зеркало снято":"Зеркало −50%";break;
  }
  return {icon:tactic.icon,name:tactic.name,compact,detail};
 }

 // Five chapter tiers. Intent choices are made once from the previous observed
 // turn and immutable board data, never from unplayed cards or future inputs.
 const ADAPTIVE_START=8, ADAPTIVE_COOLDOWN=3;
 const ADAPTIVE_HELP=Object.freeze({
  brace:{name:"Читает натиск",text:"После серии атак ставит себе щит до 12% ОЗ вместо удара."},
  triage:{name:"Срочное лечение",text:"Лечит заранее выбранного раненого союзника вместо атаки. Удар по лекарю срывает лечение."},
  cover:{name:"Прикрытие союзника",text:"Даёт выбранному союзнику до 12% ОЗ щита, общий предел 18%. Уничтожение цели срывает защиту."},
  disrupt:{name:"Саботаж ритма",text:"Выбирает помеху по картам прошлого хода: навыки — слизь, серия атак — рана."},
  feint:{name:"Обход брони",text:"Удар слабее обычного на 15%, но 25% входящего урона обходит броню карт; слабость и барьеры действуют."},
  cleanse:{name:"Очищение союзника",text:"Вместо атаки снимает до 2 зарядов указанного яда или кровотечения. Цель фиксирована."}
 });
 const nonnegative=value=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0;
 function observePlayerTactics(history,block){
  const cards=(Array.isArray(history)?history:[]).slice(-20).filter(k=>["attack","defense","skill"].includes(k));
  return {attacks:cards.filter(k=>k==="attack").length,defenses:cards.filter(k=>k==="defense").length,skills:cards.filter(k=>k==="skill").length,block:nonnegative(block),played:cards.length};
 }
 const ratio=e=>nonnegative(e.hp)/Math.max(1,nonnegative(e.maxHp)||nonnegative(e.hp));
 const shieldCap=(e,fraction)=>Math.max(1,Math.round((nonnegative(e.maxHp)||nonnegative(e.hp)||1)*fraction));
 function adaptiveEligible(e,enemies){
  if(!alive(e)||e.stunned||!Number.isInteger(e.index)||e.type==="boss"||e.champion||e.summoned||/^(boss-add-|tactic-add-|elite-add-)/.test(String(e.id||"")))return false;
  if(["summon","reflect","teleport","berserk"].includes(e.mechanic))return false;
  const turn=nonnegative(e.turnsTaken)+1,prev=nonnegative(e.adaptiveLastPlannedTurn);
  return (!prev||turn-prev>=ADAPTIVE_COOLDOWN)&&!willSummonNext(e,enemies)&&!willShieldNext(e,enemies);
 }
 function planAdaptiveMobs({stage,enemies,history}={}){
  const floor=Math.floor(nonnegative(stage)),all=(Array.isArray(enemies)?enemies:[]).filter(alive);
  if(floor<ADAPTIVE_START||all.some(e=>e.type==="boss"))return {};
  const tier=Math.min(5,Math.ceil(floor/50)),available=all.filter(e=>adaptiveEligible(e,all)),candidates=[];
  const observed=nonnegative(history?.played)>0,opening=!observed&&tier>=4&&all.length>=2&&all.every(e=>nonnegative(e.turnsTaken)===0)&&all.some(e=>["tank","healer"].includes(e.role));
  if(!observed&&!opening)return {};
  const propose=(e,type,adaptive,priority,extra={})=>candidates.push({e,priority,decision:{type,adaptive,turn:nonnegative(e.turnsTaken)+1,...extra}});
  for(const e of available){
   const rest=all.filter(x=>x.index!==e.index),wounded=rest.filter(x=>ratio(x)<=.46).sort((a,b)=>ratio(a)-ratio(b)||a.index-b.index)[0];
   if(opening){
    if(["normal","bleed","poison"].includes(e.role))propose(e,"adaptive_feint","feint",85);
    if(tier>=5&&e.role==="tank"){
     const priority=rest.filter(x=>["healer","saboteur"].includes(x.role)&&nonnegative(x.shield)<shieldCap(x,.18)).sort((a,b)=>a.index-b.index)[0];
     if(priority)propose(e,"shield_ally","cover",90,{targetIndex:priority.index});
    }
    continue;
   }
   if(tier>=5&&["healer","tank"].includes(e.role)){
    const afflicted=all.flatMap(x=>["poison","bleed"].map(status=>({x,status,stacks:nonnegative(x[status])}))).filter(x=>x.stacks>=4).sort((a,b)=>b.stacks-a.stacks||a.x.index-b.x.index||a.status.localeCompare(b.status))[0];
    if(afflicted)propose(e,"adaptive_cleanse","cleanse",95,{targetIndex:afflicted.x.index,status:afflicted.status});
   }
   // Teach counterplay as soon as the adaptive system opens: rescue an almost
   // defeated ally even in chapter one. Later chapters act at wider thresholds.
   if(e.role==="healer"&&!e.provoked&&wounded&&(tier>=2||ratio(wounded)<=.20))propose(e,"heal","triage",90,{targetIndex:wounded.index});
   if(e.role==="tank"||e.tactic==="guardian"){
    const covered=rest.filter(x=>ratio(x)<=(tier>=2?.65:.25)&&nonnegative(x.shield)<shieldCap(x,.18)).sort((a,b)=>ratio(a)-ratio(b)||a.index-b.index)[0];
    if(covered)propose(e,"shield_ally","cover",80,{targetIndex:covered.index});
   }
   if(tier>=4&&["normal","tank","bleed","poison"].includes(e.role)&&(nonnegative(history.defenses)>=2||nonnegative(history.block)>=Math.max(8,Math.floor(floor/12))))propose(e,"adaptive_feint","feint",70);
   if(tier>=3&&e.role==="saboteur"&&(nonnegative(history.skills)>=2||nonnegative(history.attacks)>=3))propose(e,"sabotage","disrupt",65,{cardId:nonnegative(history.skills)>=2?"status_slime":"curse_wound"});
   const purePressure=tier>=2&&nonnegative(history.attacks)>=2&&nonnegative(history.defenses)===0&&nonnegative(history.skills)===0;
   if((nonnegative(history.attacks)>=3||purePressure)&&["normal","tank"].includes(e.role)&&nonnegative(e.shield)<shieldCap(e,.12))propose(e,"adaptive_brace","brace",45,{targetIndex:e.index});
  }
  candidates.sort((a,b)=>b.priority-a.priority||a.e.index-b.e.index);
  const out={},supportTargets=new Set(),budget=tier>=5&&all.length>=4?2:1;
  for(const {e,decision} of candidates){
   if(Object.keys(out).length>=budget)break;
   if(out[e.index]||decision.targetIndex!=null&&supportTargets.has(decision.targetIndex))continue;
   out[e.index]=decision;if(decision.targetIndex!=null)supportTargets.add(decision.targetIndex);
  }
  return out;
 }
 function adaptiveSupport(intent,enemy,enemies){
  const def=ADAPTIVE_HELP[intent?.adaptive],target=(enemies||[]).find(x=>x.index===intent?.targetIndex&&alive(x))||null;
  if(!def||!target||!alive(enemy))return{target:null,amount:0};
  let amount=0;
  if(intent.adaptive==="triage"&&!enemy.provoked&&target!==enemy&&enemy.role==="healer")amount=Math.min(Math.max(0,nonnegative(target.maxHp)-nonnegative(target.hp)),shieldCap(target,.2));
  if(intent.adaptive==="cover"&&target!==enemy)amount=Math.min(shieldCap(target,.12),Math.max(0,shieldCap(target,.18)-nonnegative(target.shield)));
  if(intent.adaptive==="brace"&&target===enemy)amount=Math.max(0,shieldCap(target,.12)-nonnegative(target.shield));
  if(intent.adaptive==="cleanse"&&["poison","bleed"].includes(intent.status))amount=Math.min(2,Math.floor(nonnegative(target[intent.status])));
  return{target,amount:Math.max(0,Math.floor(amount))};
 }
 function adaptiveDamageMultiplier(intent){return intent?.type==="adaptive_feint"&&intent.adaptive==="feint"?.85:1;}
 function resolveAdaptiveBlock(incoming,block,intent){
  incoming=nonnegative(incoming);block=nonnegative(block);
  const bypass=intent?.type==="adaptive_feint"&&intent.adaptive==="feint"?Math.floor(incoming*.25):0,absorbed=Math.min(block,Math.max(0,incoming-bypass));
  return {absorbed,incoming:incoming-absorbed,block:block-absorbed};
 }
 // A single telegraphed defensive manoeuvre, independent of the enemy card queue.
 const habits={
  "shadow-goblin":["Дымовая завеса","screen"],"grave-archer":["Запасная позиция","watch"],
  "ash-imp":["Зольный покров","screen"],"ash-wolf":["Круг стаи","watch"],
  "cursed-alchemist":["Живая склянка","mend"],"plague-witch":["Чумная нить","mend"],
  "swamp-reaper":["Жатва болот","mend"],"spider-matron":["Кокон","wall"],
  "blind-monk":["Отражение","watch"],"rune-golem":["Рунный заслон","wall"],
  "stone-minotaur":["Каменная дуга","wall"],"root-colossus":["Сплетение корней","mend"],
  "abyss-knight":["Клятва рыцаря","wall"],"soul-harvester":["Сбор душ","mend"],
  "void-hunter":["Шаг в пустоту","screen"]
 };
 ["Чаша печати","Гончая в засаде","Крыло ворона","Запертый ковчег","Рог охоты","Пепельный настой","Панцирь","Дым горна","Засада в иле","Песнь глубин","Морской туман","Коралловый щит","Грозовая броня","Порыв ветра","Змеиный эликсир","Завеса рун","Взгляд пустоты","Сумеречная дымка","Костяная ловушка","Вторая маска"].forEach((name,i)=>{
  habits["sentry-"+i]=[name,["mend","watch","screen","wall","watch","mend","wall","screen","watch","mend","screen","wall","wall","watch","mend","screen","mend","screen","watch","wall"][i]];
 });
 const patterns={
  screen:["Дымовая завеса","Щит на двоих","split","attack"],
  watch:["Засада","Волчья засада","single","defense"],
  mend:["Перевязка","Полевая помощь","heal","pair"],
  wall:["Укрепление","Живая стена","single","mixed"]
 };
 const counters={attack:["Атака","Сыграй атаку"],defense:["Защита","Сыграй защиту"],pair:["Две карты","Сыграй любые две карты"],mixed:["Два типа","Сыграй карты двух разных типов"]};
 function openingPlan(state){
  const list=state?.enemies;
  if(!Array.isArray(list)||!list.length||!(state.stage>=12)||state.round!==1||state.isPlayerTurn===false||state.actor?.type!=="player"||state.enemyQueueState||state.cardsPlayedThisTurn||state.turnCards?.length)return null;
  if(list.some(e=>!alive(e)||!(e.type==="normal"||e.type==="elite"&&e.mechanic==="berserk")||e.champion||e.summoned||e.fusedEnemy||e.livingEcho||e.trailNemesisId||e.trailHuntId||e.type==="normal"&&e.mechanic||Number.isInteger(e.linkPartnerIndex)||Number.isInteger(e.revivedFromIndex)||!Number.isInteger(e.index)||!(e.maxHp>0)||e.turnsTaken))return null;
  const team=list.length>1;
  const profile=e=>Object.hasOwn(habits,e.mobId)?habits[e.mobId]:null;
  const rank=e=>({mend:0,wall:1,screen:2,watch:3})[profile(e)?.[1]]??4;
  const source=list.filter(e=>e.type==="normal"&&!e.stunned&&profile(e)).sort((a,b)=>rank(a)-rank(b)||a.index-b.index)[0];
  if(!source)return null;
  const [solo,kind]=profile(source);
  let [,group,effect,counter]=patterns[kind];
  const ally=list.filter(e=>e!==source&&!e.stunned).sort((a,b)=>a.maxHp-b.maxHp||a.index-b.index)[0];
  if(team&&!ally)return null;
  const target=ally||source;
  if(team){
   const partner=profile(ally)?.[1];
   if(kind==="wall"&&ally.type==="elite"){group="Щит берсерка";counter="defense";}
   else if(kind==="watch"&&ally.role==="poison"){group="Ядовитая засада";counter="mixed";effect="split";}
   else if(kind==="mend"&&partner==="wall"){group="Полевой лазарет";counter="attack";}
   else if(kind==="screen"&&partner==="watch"){group="Скрытый дозор";counter="pair";}
   else if(kind==="wall"&&partner==="screen"){group="Дымовой бастион";effect="split";counter="attack";}
  }
  const name=team?group:solo;
  const units=(team&&effect==="split"?[source,target]:[target]).map(e=>({index:e.index,amount:Math.max(1,Math.round(e.maxHp*(team&&effect==="split"?.03:effect==="heal"?.06:.05)))}));
  return {name,source:source.index,units,counter,heal:effect==="heal",done:false};
 }
 function openingView(state){
  const p=state?.squadOpening;
  if(!p||p.done||state.round!==1||!Object.hasOwn(counters,p.counter)||!Array.isArray(p.units))return null;
  const get=i=>state.enemies.find(e=>e.index===i);
  const source=get(p.source),targets=p.units.map(u=>get(u.index));
  const cards=state.turnCards||[],pair=p.counter==="pair",mixed=p.counter==="mixed";
  const progress=pair?cards.length:mixed?new Set(cards).size:Number(cards.includes(p.counter)),need=pair||mixed?2:1;
  const broken=[source,...targets].some(e=>!alive(e)||e.stunned)||progress>=need;
  const [short,hint]=counters[p.counter];
  return {source,targets,broken,short,hint,progress:Math.min(progress,need),need};
 }
 function settleOpening(state){
  const view=openingView(state);
  if(!view)return null;
  const p=state.squadOpening;p.done=true;
  if(view.broken)return {broken:true,changes:[]};
  return {broken:false,changes:view.targets.map((e,i)=>{
   const key=p.heal?"hp":"shield",before=Number(e[key])||0;
   const limit=p.heal?e.maxHp:Math.round(e.maxHp*.18);
   const amount=Math.max(0,Math.min(p.units[i].amount,limit-before));
   e[key]=before+amount;
   if(e.index===state.targetIndex){if(p.heal)state.enemyHp=e.hp;else state.shield=e.shield;}
   return {index:e.index,amount};
  })};
 }
 const BOMB_FRACTION=.1;
 const api=Object.freeze({openingPlan,openingView,settleOpening,TACTICS,ORDER,ADAPTIVE_HELP,observePlayerTactics,planAdaptiveMobs,adaptiveSupport,adaptiveDamageMultiplier,resolveAdaptiveBlock,BOMB_FRACTION,LINK_MULTIPLIER,assignLinkedGroup,projectLinkedDeaths,linkState,linkPartner,firstHitMultiplier,shieldTarget,willShieldNext,assign,damageTakenMultiplier,damageDealtMultiplier,onDeath,shouldSummon,willSummonNext,tacticState});
 root.TowerboundTactics=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
