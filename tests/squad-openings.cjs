const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../combat-tactics.js");
const ui=fs.readFileSync(require.resolve("../rpg-rework-ui.js"),"utf8");
const bind=new Function("battle","window","campaignBattle","logCombatEvent","showFloatingText","enemySupportName",
 "const trainingSession=false,guildRaid=false,dailyBossSession=false,towerFloorSession=false;"+ui.slice(ui.indexOf(" function planSquadOpening("),ui.indexOf(" function planEnemyIntents("))+";return {planSquadOpening,squadText,settleSquadOpening}");
const api=b=>bind(b,{TowerboundTactics:T},()=>!b.guildRaid,()=>{},()=>{},e=>e.mobId);
const make=(...ids)=>({stage:12,round:1,actor:{type:"player"},targetIndex:0,turnCards:[],enemies:ids.map((mobId,index)=>({type:"normal",index,hp:90,maxHp:100,alive:true,mobId,turnsTaken:0}))});
const c={run:{stage:{}}};
const ids=["shadow-goblin","grave-archer","ash-imp","ash-wolf","cursed-alchemist","plague-witch","swamp-reaper","spider-matron","blind-monk","rune-golem","stone-minotaur","root-colossus","abyss-knight","soul-harvester","void-hunter",...Array.from({length:20},(_,i)=>"sentry-"+i)];
for(const id of ids){
 for(const team of [false,true]){
  const b=team?make(id,"ash-wolf"):make(id);
  api(b).planSquadOpening(c);
  assert(b.squadOpening);assert(api(b).squadText().includes("первого хода"));
  const before=JSON.stringify(b);
  api(b).planSquadOpening(c);assert.equal(JSON.stringify(b),before);
  const copy=JSON.parse(before);
  copy.turnCards=["attack","defense"];
  assert(T.openingView(copy).broken);assert(T.settleOpening(copy).broken);
  assert.deepEqual(copy.enemies,b.enemies);
  api(b).settleSquadOpening();
  assert(b.enemies.some(x=>x.shield>0||x.hp>90));assert.equal(T.settleOpening(b),null);
 }
}
for(const change of [{stage:11},{round:2},{cardsPlayedThisTurn:1},{enemyQueueState:{}},{lyraGuard:{}},{guildRaid:true}]){
 const b=Object.assign(make("ash-wolf"),change);
 api(b).planSquadOpening(c);assert(!b.squadOpening);
}
for(const change of [{type:"boss"},{summoned:true},{linkPartnerIndex:0},{champion:true},{type:"elite",mechanic:"reflect"}]){
 const b=make("ash-wolf","ash-imp");Object.assign(b.enemies[1],change);assert(!T.openingPlan(b));
}
const b=make("ash-wolf","rune-golem");Object.assign(b.enemies[0],{type:"elite",mechanic:"berserk",shield:17});
api(b).planSquadOpening(c);assert.equal(b.squadOpening.source,1);assert.equal(b.squadOpening.name,"Щит берсерка");
for(const change of [{hp:0},{alive:false},{stunned:true}]){
 const saved=JSON.parse(JSON.stringify(b));Object.assign(saved.enemies[0],change);assert(T.settleOpening(saved).broken);
}
api(b).settleSquadOpening();assert.equal(b.shield,18);
const m=make("plague-witch");m.enemies[0].hp=99;api(m).planSquadOpening(c);api(m).settleSquadOpening();assert.equal(m.enemyHp,100);
console.log("OK 35 solo and 35 group plans, reload, counters, cancelled support, shield and healing limits");

for(const [ids,name,key,n] of [
 [["ash-wolf","grave-archer"],"Ядовитая засада","mixed",2],
 [["cursed-alchemist","rune-golem"],"Полевой лазарет","attack",1],
 [["shadow-goblin","ash-wolf"],"Скрытый дозор","pair",2],
 [["abyss-knight","ash-imp"],"Дымовой бастион","attack",2]
]){
 const scene=make(...ids);scene.enemies[1].role="poison";
 const p=T.openingPlan(scene);assert.deepEqual([p.name,p.counter,p.units.length],[name,key,n]);
}
console.log("OK paired role variants");
