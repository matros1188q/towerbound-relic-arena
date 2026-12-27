/* Pure rules for predictable enemy intent, distinct boss phases and damage accounting.
   Both manual combat and simulation use these rules without changing save schema. */
(function(root){
 "use strict";
 const PHASE_PATTERNS=Object.freeze({
  "abyss-queen":[["poison","double","guard","hex"],["hex","poison","quake","heavy"],["poison","double","hex","heavy"]],
  "ash-patriarch":[["quake","guard","heavy","double"],["quake","heavy","hex","guard"],["heavy","quake","double","heavy"]],
  "bone-colossus":[["guard","heavy","guard","double"],["guard","quake","double","heavy"],["guard","heavy","double","guard"]],
  "ice-abbot":[["hex","guard","double","heavy"],["hex","quake","heavy","hex"],["hex","double","mirror","heavy"]],
  "mirror-executioner":[["mirror","guard","double","heavy"],["mirror","hex","heavy","drain"],["mirror","double","heavy","mirror"]],
  "root-titan":[["guard","quake","heavy","poison"],["quake","guard","drain","heavy"],["quake","guard","double","heavy"]],
  "soul-devourer":[["drain","hex","guard","double"],["drain","quake","drain","hex"],["drain","heavy","double","hex"]],
  "void-hunter-boss":[["double","poison","guard","double"],["double","hex","quake","heavy"],["double","poison","double","heavy"]],
  "crimson-regent":[["bleed","double","guard","heavy"],["bleed","quake","drain","heavy"],["bleed","double","heavy","bleed"]],
  "heart-of-tower":[["summon","guard","quake","double"],["quake","mirror","hex","heavy"],["heavy","mirror","quake","double"]]
 });
 // Reaction profiles are deliberately data-driven: heroes learn each boss's specific
 // prior-round habit to avoid, while ordinary phases/patterns remain the fallback.
 const CONDITIONS=Object.freeze({
  unguarded:{text:"в прошлом ходу 2+ атаки, без защиты и брони",test:h=>h.attacks>=2&&h.defenses===0&&h.block===0},
  skill2:{text:"в прошлом ходу 2+ навыка",test:h=>h.skills>=2},
  skill3:{text:"в прошлом ходу 3+ навыка",test:h=>h.skills>=3},
  attack2:{text:"в прошлом ходу 2+ атаки",test:h=>h.attacks>=2},
  attack3:{text:"в прошлом ходу 3+ атаки",test:h=>h.attacks>=3},
  attack4:{text:"в прошлом ходу 4+ атаки",test:h=>h.attacks>=4},
  support2:{text:"в прошлом ходу защита и навык",test:h=>h.defenses>=1&&h.skills>=1},
  attackDef:{text:"в прошлом ходу атака и защита",test:h=>h.attacks>=1&&h.defenses>=1},
  unguardedAggression:{text:"в прошлом ходу 3+ атаки без остатка брони",test:h=>h.attacks>=3&&h.block===0},
  idle:{text:"в прошлом ходу 0–1 карта",test:h=>h.played<=1},
  quiet:{text:"в прошлом ходу 1–2 карты",test:h=>h.played>=1&&h.played<=2},
  noBlockCombo:{text:"в прошлом ходу 2+ карты, включая атаку, без остатка брони",test:h=>h.played>=2&&h.attacks>=1&&h.block===0},
  balanced:{text:"в прошлом ходу атака, защита и навык",test:h=>h.attacks>=1&&h.defenses>=1&&h.skills>=1},
  tempo:{text:"в прошлом ходу 4+ карты",test:h=>h.played>=4},
  def2:{text:"в прошлом ходу 2+ защиты",test:h=>h.defenses>=2},
  blockBig:{text:"в прошлом ходу осталось 12+ брони",test:h=>h.block>=12},
  fortress:{text:"в прошлом ходу 2+ защиты и осталось 12+ брони",test:h=>h.defenses>=2&&h.block>=12},
  attackSkill:{text:"в прошлом ходу атака и навык",test:h=>h.attacks>=1&&h.skills>=1},
  noAttack:{text:"в прошлом ходу 2+ карты без атаки",test:h=>h.played>=2&&h.attacks===0},
  tempo5:{text:"в прошлом ходу 5+ карт",test:h=>h.played>=5},
  allSkill:{text:"в прошлом ходу 2+ навыка и ни одной атаки",test:h=>h.skills>=2&&h.attacks===0}
 });
 const REACTION_EFFECTS=Object.freeze({
  boss_poison:"ядовитый удар; +1 яд до лимита",
  boss_bleed:"удар и +1 кровотечение до лимита",
  boss_quake:"сотрясение и +2 кровотечения до лимита",
  boss_hex:"удар и слабость до 2 ходов",
  boss_heavy:"мощный, заранее отмеченный удар",
  boss_double:"два удара; второй — 60% первого",
  boss_drain:"вампиризм; лечение на 50% первого непоглощённого урона",
  boss_adaptive_shell:"укрепляет собственный щит вместо удара (до 8% ОЗ, общий щит не выше 14%)",
  boss_adaptive_rally:"даёт выбранному союзнику до 10% щита вместо удара",
  boss_adaptive_mend:"лечит выбранного раненого союзника до 12% его ОЗ вместо удара",
  boss_adaptive_purge:"снимает часть своих отрицательных эффектов после обычного тика; вместо удара",
  boss_adaptive_veil:"готовит отражение 25% следующего удара; сам не атакует",
  boss_adaptive_jam:"подбрасывает временную помеху в руку/сброс до конца боя; не атакует"
 });
 const PURGES=Object.freeze({
  affliction:{poison:2,bleed:2},bleed:{bleed:3},hex:{weak:2,vulnerable:2}
 });
 const profile=(name,condition,type,variant=null,limit=2)=>Object.freeze({name,condition,type,variant,limit,
  hint:"Триггер: "+CONDITIONS[condition].text+". Ответ: "+REACTION_EFFECTS[type]+". Не чаще раза в 3 хода, максимум "+limit+" за бой; только до финальной фазы."});
 const BOSS_REACTIONS=Object.freeze({
  "abyss-queen":profile("Ядовитая расплата","unguarded","boss_poison"),
  "ash-patriarch":profile("Омовение пеплом","skill2","boss_adaptive_purge","affliction"),
  "bone-colossus":profile("Костяная крепость","attack3","boss_adaptive_shell"),
  "ice-abbot":profile("Ледяное отречение","support2","boss_hex"),
  "mirror-executioner":profile("Зеркальный суд","attack4","boss_adaptive_veil",null,1),
  "root-titan":profile("Общие корни","attackDef","boss_adaptive_rally"),
  "soul-devourer":profile("Голод душ","unguardedAggression","boss_drain"),
  "void-hunter-boss":profile("Охота на слабых","idle","boss_double"),
  "crimson-regent":profile("Кровавая дань","noBlockCombo","boss_bleed"),
  "heart-of-tower":profile("Пульс искажения","balanced","boss_adaptive_jam","curse_wound"),
  "warden-20":profile("Восковая печать","tempo","boss_adaptive_shell"),
  "warden-21":profile("Погребальный зов","def2","boss_quake"),
  "warden-22":profile("Знак приговора","skill2","boss_adaptive_jam","status_slime"),
  "warden-23":profile("Сброс терний","attack2","boss_adaptive_purge","bleed"),
  "warden-24":profile("Разлом кальдеры","blockBig","boss_quake"),
  "warden-25":profile("Тёплый пепел","attack3","boss_adaptive_mend"),
  "warden-26":profile("Таран якоря","fortress","boss_heavy"),
  "warden-27":profile("Зола в лёгких","skill3","boss_poison"),
  "warden-28":profile("Приказ флота","balanced","boss_adaptive_rally"),
  "warden-29":profile("Притяжение пучины","quiet","boss_drain"),
  "warden-30":profile("Чёрное отражение","attackSkill","boss_adaptive_veil",null,1),
  "warden-31":profile("Толща воды","noAttack","boss_adaptive_shell"),
  "warden-32":profile("Молот за молотом","tempo5","boss_double"),
  "warden-33":profile("Сломанные часы","allSkill","boss_adaptive_jam","curse_wound"),
  "warden-34":profile("Стирание инея","def2","boss_adaptive_purge","hex"),
  "warden-35":profile("Грозовая рана","unguardedAggression","boss_bleed"),
  "warden-36":profile("Затмение воли","tempo","boss_hex"),
  "warden-37":profile("Сок живых корней","support2","boss_adaptive_mend"),
  "warden-38":profile("Клятва крови","attackSkill","boss_bleed"),
  "warden-39":profile("Предвидение","balanced","boss_adaptive_veil",null,1)
 });
 const NON_ATTACK=new Set(["heal","sabotage","card_theft","boss_guard","summon_minion","shield_ally","stunned",
  "adaptive_brace","adaptive_cleanse","enemy_fuse","enemy_fuse_wait","enemy_revive","boss_adaptive_shell","boss_adaptive_rally","boss_adaptive_mend","boss_adaptive_purge","boss_adaptive_veil","boss_adaptive_jam"]);
 const int=(value,cap=20)=>Math.max(0,Math.min(cap,Math.floor(Number(value)||0)));
 function normalBossHistory(raw){
  if(!raw||typeof raw!=="object"||!["attacks","defenses","skills","block","played"].every(k=>typeof raw[k]==="number"&&Number.isFinite(raw[k])&&raw[k]>=0))return null;
  const attacks=int(raw.attacks),defenses=int(raw.defenses),skills=int(raw.skills);
  return{attacks,defenses,skills,block:int(raw.block,Number.MAX_SAFE_INTEGER),played:int(raw.played)};
 }
 const living=e=>!!e&&e.alive!==false&&Number(e.hp)>0;
 const ratio=e=>Number(e.hp)/Math.max(1,Number(e.maxHp)||1);
 function reactionShield(enemy,fraction,cap){
  if(!living(enemy))return 0;
  const m=Math.max(1,Number(enemy.maxHp)||1);
  return Math.max(0,Math.min(Math.max(1,Math.round(m*fraction)),Math.max(1,Math.round(m*cap))-Math.max(0,Number(enemy.shield)||0)));
 }
 function reactionHeal(enemy){
  return living(enemy)?Math.max(0,Math.min(Math.max(1,Math.round((Number(enemy.maxHp)||1)*.12)),(Number(enemy.maxHp)||1)-Number(enemy.hp))):0;
 }
 function reactionAlly(enemy,enemies,type){
  const valid=(enemies||[]).filter(e=>living(e)&&e.index!==enemy.index&&Number.isInteger(e.index)&&(type==="boss_adaptive_mend"?reactionHeal(e)>0:reactionShield(e,.10,.15)>0));
  return valid.sort((a,b)=>ratio(a)-ratio(b)||a.index-b.index)[0]||null;
 }
 function planBossReaction(id,ctx){
  const p=BOSS_REACTIONS[id],enemy=ctx?.enemy,turn=Math.max(1,Math.floor(Number(ctx?.turn)||1)),history=normalBossHistory(ctx?.history);
  if(!p||!ctx?.enabled||!enemy||turn<2)return null;
  // A record (even an empty decision) is made before the player acts. The
  // next planner calls and reloads can update amounts, never choose again.
  const prior=enemy.bossReactionPlan;
  if(prior?.turn===turn&&prior.profileId===id){
   if(prior.type===p.type)return{turn,profileId:id,type:p.type,targetIndex:Number.isInteger(prior.targetIndex)?prior.targetIndex:null};
   return{turn,profileId:id,type:null,targetIndex:null};
  }
  if(!history)return null;
  const empty={turn,profileId:id,type:null,targetIndex:null};
  if(ctx.phaseSurge||ctx.fatal||Number(ctx.phase)>=4||int(enemy.bossReactionUsed,2)>=p.limit||
   (Number(enemy.bossReactionLastTurn)>0&&turn-Number(enemy.bossReactionLastTurn)<3)||!CONDITIONS[p.condition].test(history))return empty;
  if(p.type==="boss_adaptive_purge"&&!Object.keys(PURGES[p.variant]||{}).some(k=>Number(enemy[k])>0))return empty;
  if(p.type==="boss_adaptive_veil"&&Number(enemy.reflectTurns)>0)return empty;
  if(p.type==="boss_adaptive_shell"&&!reactionShield(enemy,.08,.14))return empty;
  const support=p.type==="boss_adaptive_mend"||p.type==="boss_adaptive_rally",ally=support&&reactionAlly(enemy,ctx.enemies,p.type);
  if(support&&!ally)return empty;
  return{turn,profileId:id,type:p.type,targetIndex:support?ally.index:null};
 }
 function bossReactionOutcome(plan,enemy,enemies){
  const p=plan&&BOSS_REACTIONS[plan.profileId];
  if(!p||p.type!==plan.type)return null;
  const result={type:p.type,name:p.name,detail:p.hint,amount:0,targetIndex:plan.targetIndex};
  const ally=(enemies||[]).find(e=>living(e)&&e.index===plan.targetIndex&&e.index!==enemy.index);
  if(p.type==="boss_adaptive_shell"){result.amount=enemy.armorPartBroken?reactionShield(enemy,.04,.10):reactionShield(enemy,.08,.14);}
  if(p.type==="boss_adaptive_rally")result.amount=reactionShield(ally,.10,.15);
  if(p.type==="boss_adaptive_mend")result.amount=reactionHeal(ally);
  if(p.type==="boss_adaptive_purge")result.remove={...PURGES[p.variant]};
  if(p.type==="boss_adaptive_jam")result.cardId=p.variant;
  return result;
 }
 function recordBossReaction(enemy,intent){
  const plan=enemy?.bossReactionPlan,p=plan&&BOSS_REACTIONS[plan.profileId];
  if(!p||plan.type!==p.type||intent?.type!==p.type||intent.bossReactionId!==plan.profileId||
   Number(intent.turn)!==Number(enemy.turnsTaken)||plan.turn!==Number(enemy.turnsTaken)||enemy.bossReactionLastTurn===plan.turn||int(enemy.bossReactionUsed,2)>=p.limit||
   (Number(enemy.bossReactionLastTurn)>0&&plan.turn-Number(enemy.bossReactionLastTurn)<3))return null;
  return {bossReactionUsed:Math.min(p.limit,int(enemy.bossReactionUsed,2)+1),bossReactionLastTurn:plan.turn};
 }
 function bossPattern(archetype,phase,phases){
  const n=Math.max(1,Math.min(4,Math.floor(Number(phase)||1)));
  const own=PHASE_PATTERNS[archetype?.id]?.[n-2];
  const shared=(phases||[]).find(p=>Number(p.phase)===n)?.patterns;
  return n===1&&archetype?.pattern?.length?archetype.pattern:own||shared?.filter(x=>x!=="strong_hit")?.length&&shared||archetype?.pattern||["heavy"];
 }
 // Heavy attacks are a deliberate alternative to a weaken+draw card, once per
 // elite/boss enemy. The deadline is a separate defeat condition, never a hit.
 const PREPARED_ATTACKS=Object.freeze({boss_heavy:"Мощный удар",boss_double:"Двойной удар",boss_quake:"Сотрясение"});
 function preparedAttackInfo(enemy,intent=enemy?.intent){
  if(!living(enemy)||enemy.stunned||enemy.preparedAttackInterrupted||!["boss","elite"].includes(enemy.type)||!intent||intent.bossFatal||!Object.hasOwn(PREPARED_ATTACKS,intent.type))return null;
  const turn=Math.max(1,(Number(enemy.turnsTaken)||0)+1),damage=Math.max(0,Number(intent.damage)||0);
  if(Number(intent.turn)!==turn||damage<=0)return null;
  return {label:intent.phaseSurge?"Отложить мощный удар ярости":PREPARED_ATTACKS[intent.type],damage,detail:"Прерывание · ослабляющая карта вместо слабости и добора, 1 раз за бой по этой цели."+(intent.phaseSurge?" Ярость отложится, но не исчезнет.":"")};
 }
 // Deliberate anatomy targets, distinct from Bone Colossus' shield plate.
 // A broken part records zero durability permanently; the default fight HP is unchanged.
 const BOSS_ANATOMY=Object.freeze({
  "ash-patriarch":Object.freeze({id:"staff",name:"Посох патриарха",short:"Посох",brokenText:"Посох сломан",effect:"Мощный удар и сотрясение −25% урона"}),
  "ice-abbot":Object.freeze({id:"crystal",name:"Ледяной кристалл",short:"Кристалл",brokenText:"Кристалл сломан",effect:"Проклятие без слабости; ярость фаз сохраняется"}),
  "void-hunter-boss":Object.freeze({id:"blade",name:"Парный клинок",short:"Клинок",brokenText:"Клинок сломан",effect:"Двойной удар становится одиночным"})
 });
 function bossAnatomy(target,archetype=target?.bossArchetype){
  const profile=target?.type==="boss"&&Object.hasOwn(BOSS_ANATOMY,archetype)?BOSS_ANATOMY[archetype]:null;
  if(!profile||!(Number(target.maxHp)>0))return null;
  const max=Math.max(1,Math.ceil(Number(target.maxHp)*.1)),saved=target.anatomyPartId===profile.id&&Number.isFinite(target.anatomyPartHp);
  const hp=saved?Math.max(0,Math.min(max,Math.floor(target.anatomyPartHp))):max;
  return {...profile,max,hp,broken:hp===0};
 }
 function partDamageScale(enemy,type,enabled){
  return enabled&&bossAnatomy(enemy)?.broken&&enemy.bossArchetype==="ash-patriarch"&&["boss_heavy","boss_quake"].includes(type)?.75:1;
 }
 function partBlocksHex(enemy,enabled){return !!(enabled&&bossAnatomy(enemy)?.broken&&enemy.bossArchetype==="ice-abbot");}
 function partBlocksDouble(enemy,enabled){return !!(enabled&&bossAnatomy(enemy)?.broken&&enemy.bossArchetype==="void-hunter-boss");}
 function strikeSequence(enemy,type,raw,anatomyEnabled=false){
  if(enemy?.stunned||NON_ATTACK.has(type))return [];
  const first=Math.max(0,Number(raw)||0);
  const hits=[first];
  const follow=type==="boss_double"?(partBlocksDouble(enemy,anatomyEnabled)?0:.6):enemy?.type==="boss"&&Number(enemy.phase)>=2?.35:0;
  if(follow>0)hits.push(Math.max(1,Math.round(first*follow)));
  return hits;
 }
 function stableSabotage(previous,turn,random){
  if(previous?.type==="sabotage"&&(previous.turn===turn||previous.turn===undefined)&&["curse_wound","status_slime"].includes(previous.cardId))return previous.cardId;
  return random()<.5?"curse_wound":"status_slime";
 }
 function damageTaken(before,after){return Math.max(0,(Number(before)||0)-(Number(after)||0));}
 function recordDamage(stats,before,after){
  const out={...(stats||{})};
  const prior=Number.isFinite(out.damageTaken)?Math.max(0,out.damageTaken):damageTaken(out.hpStart,before);
  out.damageTaken=prior+damageTaken(before,after);return out;
 }
 function autoTargetScore(enemy){
  const ratio=Math.max(0,Number(enemy.hp)||0)/Math.max(1,Number(enemy.maxHp)||1);
  const priority={healer:.52,saboteur:.36,poison:.18,bleed:.18}[enemy.role]||0;
  const tactic={guardian:.42,warlord:.43,summoner:.42,shielder:.26}[enemy.tactic]||0;
  return ratio-priority-tactic;
 }
 function autoIncoming(raw,mitigation,reduction){return Math.max(0,Math.round((Number(raw)||0)*Math.max(0,Number(mitigation)||0)*(1-Math.max(0,Math.min(.75,Number(reduction)||0)))));}
 const api={BOSS_ANATOMY,bossAnatomy,partDamageScale,partBlocksHex,partBlocksDouble,preparedAttackInfo,autoTargetScore,autoIncoming,PHASE_PATTERNS,bossPattern,strikeSequence,stableSabotage,damageTaken,recordDamage,NON_ATTACK,BOSS_REACTIONS,planBossReaction,bossReactionOutcome,recordBossReaction};
 root.TowerboundCombatDepth=api;if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
