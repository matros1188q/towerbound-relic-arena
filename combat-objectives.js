// Optional battle objectives and path choice before a floor (Slay-the-Spire style risk/reward).
// Pure logic: the UI owns rendering, rewards and persistence.
(function(root){
 "use strict";
 const BOSS_EVERY=10;
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const PATHS=Object.freeze({
  standard:{id:"standard",label:"Обычный путь",description:"Без изменений.",hpMultiplier:1,damageMultiplier:1,healFraction:0,reward:false},
  danger:{id:"danger",label:"Опасная тропа",description:"Враги на 30% здоровее и на 25% сильнее бьют. После победы выбери награду: серебро, редкая карта или реликвия.",hpMultiplier:1.3,damageMultiplier:1.25,healFraction:0,reward:true},
  rest:{id:"rest",label:"Тихая тропа",description:"Сразу восстанавливает 20% здоровья, но враги бьют на 15% сильнее.",hpMultiplier:1,damageMultiplier:1.15,healFraction:.2,reward:false}
 });
 // Floors where the player picks a path: every second floor from the 3rd, never on boss floors.
 function pathChoiceAvailable(stage){stage=Math.floor(Number(stage)||0);return stage>=3&&stage%2===1&&stage%BOSS_EVERY!==0;}
 // Floors with an optional objective: every third floor, never on boss floors.
 function objectiveAvailable(stage){stage=Math.floor(Number(stage)||0);return stage>=3&&stage%3===0&&stage%BOSS_EVERY!==0;}
 const KINDS=["swift","vitality","economical","potionless"];
 function roll(stage,enemyCount,random){
  const count=clamp(Math.floor(Number(enemyCount)||1),1,7),rnd=typeof random==="function"?random:Math.random,kind=KINDS[Math.floor(rnd()*KINDS.length)%KINDS.length];
  if(kind==="swift"){const limit=clamp(3+count,4,8);return{id:"swift",label:"Быстрая победа",limit,description:"Победи за "+limit+" раундов или быстрее."};}
  if(kind==="vitality"){return{id:"vitality",label:"Почти без ран",limit:20,description:"Потеряй не больше 20% здоровья за бой."};}
  if(kind==="economical"){const limit=6+2*count;return{id:"economical",label:"Экономный бой",limit,description:"Сыграй не больше "+limit+" карт за бой."};}
  return{id:"potionless",label:"Без зелий",limit:0,description:"Победи, не используя лечебные зелья."};
 }
 // stats: {round,hpStart,hpNow,maxHp,cardsPlayed,potionUsed}
 function lostPercent(stats){const max=Math.max(1,Number(stats?.maxHp)||1);return Math.max(0,Math.round((Math.max(0,Number(stats?.hpStart)||0)-Math.max(0,Number(stats?.hpNow)||0))/max*100));}
 function failed(objective,stats){
  if(!objective)return false;
  if(objective.id==="swift")return(Number(stats?.round)||1)>objective.limit;
  if(objective.id==="vitality")return lostPercent(stats)>objective.limit;
  if(objective.id==="economical")return(Number(stats?.cardsPlayed)||0)>objective.limit;
  if(objective.id==="potionless")return!!stats?.potionUsed;
  return false;
 }
 function progress(objective,stats){
  if(!objective)return"";
  if(objective.id==="swift")return"раунд "+(Number(stats?.round)||1)+"/"+objective.limit;
  if(objective.id==="vitality")return"потеряно "+lostPercent(stats)+"%/"+objective.limit+"%";
  if(objective.id==="economical")return"карт "+(Number(stats?.cardsPlayed)||0)+"/"+objective.limit;
  return stats?.potionUsed?"зелье использовано":"зелья не тронуты";
 }
 // Reward choices for an objective: no relic, half the trial silver.
 function objectiveChoices(trialChoices){
  return(Array.isArray(trialChoices)?trialChoices:[]).filter(choice=>choice&&choice.id!=="relic").map(choice=>String(choice.id).startsWith("silver")?{...choice,amount:Math.max(1,Math.round((Number(choice.amount)||0)/2))}:choice);
 }
 const api={PATHS,KINDS,pathChoiceAvailable,objectiveAvailable,roll,failed,progress,lostPercent,objectiveChoices};
 root.TowerboundObjectives=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
