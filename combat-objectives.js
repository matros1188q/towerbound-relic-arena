// Optional battle objectives with a bonus reward (Slay-the-Spire style risk/reward). Route choice lives in tower-expedition-map.js.
// Pure logic: the UI owns rendering, rewards and persistence.
(function(root){
 "use strict";
 const BOSS_EVERY=10;
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 // Floors with an optional objective: every third floor, never on boss floors.
 function objectiveAvailable(stage){stage=Math.floor(Number(stage)||0);return stage>=3&&stage%3===0&&stage%BOSS_EVERY!==0;}
 const KINDS=["swift","vitality","economical","potionless","flawless"];
 function roll(stage,enemyCount,random,options){
  const count=clamp(Math.floor(Number(enemyCount)||1),1,7),rnd=typeof random==="function"?random:Math.random,pool=[...KINDS];if(stage>=10&&options?.summoner)pool.push("no_reinforcements");if(stage>=10&&options?.canBlock)pool.push("guard_master");const kind=pool[Math.floor(rnd()*pool.length)%pool.length];
  if(kind==="no_reinforcements")return{id:kind,label:"Сорви призыв",limit:0,description:"Не дай призывателю вызвать подкрепление."};
  if(kind==="guard_master")return{id:kind,label:"Стальная защита",limit:2,description:"Полностью поглоти бронёй две атаки противников."};
  if(kind==="swift"){const limit=clamp(3+count,4,8);return{id:"swift",label:"Быстрая победа",limit,description:"Победи за "+limit+" раундов или быстрее."};}
  if(kind==="vitality"){return{id:"vitality",label:"Почти без ран",limit:20,description:"Получи суммарно не больше 20% максимального здоровья урона."};}
  if(kind==="economical"){const limit=6+2*count;return{id:"economical",label:"Экономный бой",limit,description:"Сыграй не больше "+limit+" карт за бой."};}
  if(kind==="flawless")return{id:"flawless",label:"Безупречный бой",limit:0,description:"Не получи ни одного урона за бой."};
  return{id:"potionless",label:"Без зелий",limit:0,description:"Победи, не используя лечебные зелья."};
 }
 // stats: {round,hpStart,hpNow,maxHp,cardsPlayed,potionUsed}
 function damageTaken(stats){return Number.isFinite(stats?.damageTaken)?Math.max(0,stats.damageTaken):Math.max(0,(Number(stats?.hpStart)||0)-(Number(stats?.hpNow)||0));}
 function lostPercent(stats,objective){const max=Math.max(1,Number(objective?.basis==='start'?stats?.hpStart:stats?.maxHp)||1);return Math.ceil(damageTaken(stats)/max*100);}
 function failed(objective,stats){
  if(!objective)return false;
  if(objective.id==="swift")return(Number(stats?.round)||1)>objective.limit;
  if(objective.id==="vitality")return lostPercent(stats,objective)>objective.limit;
  if(objective.id==="economical")return(Number(stats?.cardsPlayed)||0)>objective.limit;
  if(objective.id==="potionless")return!!stats?.potionUsed;
  if(objective.id==="flawless")return damageTaken(stats)>0;
  if(objective.id==="no_reinforcements")return (Number(stats?.summons)||0)>0;
  if(objective.id==="guard_master")return (Number(stats?.fullBlocks)||0)<objective.limit;
  if(objective.id==="rescue")return(Number(stats?.round)||1)>Math.max(1,Number(objective.limit)||5);
  return false;
 }
 function progress(objective,stats){
  if(!objective)return"";
  if(objective.id==="swift")return"раунд "+(Number(stats?.round)||1)+"/"+objective.limit;
  if(objective.id==="vitality")return"потеряно "+lostPercent(stats,objective)+"%/"+objective.limit+"%";
  if(objective.id==="economical")return"карт "+(Number(stats?.cardsPlayed)||0)+"/"+objective.limit;
  if(objective.id==="flawless")return damageTaken(stats)===0?"без урона":"урон получен";
  if(objective.id==="no_reinforcements")return stats?.summons?"подкрепление призвано":"призыва не было";
  if(objective.id==="guard_master")return (Number(stats?.fullBlocks)||0)>=objective.limit?"✓ защита выполнена":"блоков "+Math.min(objective.limit,Number(stats?.fullBlocks)||0)+"/"+objective.limit;
  if(objective.id==="rescue")return"освободить до раунда "+Math.max(1,Number(objective.limit)||5);
  return stats?.potionUsed?"зелье использовано":"зелья не тронуты";
 }
 // Reward choices for an objective: no relic, half the trial silver.
 function objectiveChoices(trialChoices){
  return(Array.isArray(trialChoices)?trialChoices:[]).filter(choice=>choice&&choice.id!=="relic").map(choice=>String(choice.id).startsWith("silver")?{...choice,amount:Math.max(1,Math.round((Number(choice.amount)||0)/2))}:choice);
 }
 const api={KINDS,objectiveAvailable,roll,failed,progress,lostPercent,damageTaken,objectiveChoices};
 root.TowerboundObjectives=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
