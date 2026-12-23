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
 const NON_ATTACK=new Set(["heal","sabotage","boss_guard","summon_minion","shield_ally","stunned"]);
 function bossPattern(archetype,phase,phases){
  const n=Math.max(1,Math.min(4,Math.floor(Number(phase)||1)));
  const own=PHASE_PATTERNS[archetype?.id]?.[n-2];
  const shared=(phases||[]).find(p=>Number(p.phase)===n)?.patterns;
  return n===1&&archetype?.pattern?.length?archetype.pattern:own||shared?.filter(x=>x!=="strong_hit")?.length&&shared||archetype?.pattern||["heavy"];
 }
 function strikeSequence(enemy,type,raw){
  if(enemy?.stunned||NON_ATTACK.has(type))return [];
  const first=Math.max(0,Number(raw)||0);
  const hits=[first];
  const follow=type==="boss_double"?.6:enemy?.type==="boss"&&Number(enemy.phase)>=2?.35:0;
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
 const api={autoTargetScore,autoIncoming,PHASE_PATTERNS,bossPattern,strikeSequence,stableSabotage,damageTaken,recordDamage,NON_ATTACK};
 root.TowerboundCombatDepth=api;if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
