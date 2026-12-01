// Team tactics: how enemies in one group affect each other.
// Pure rules without DOM or storage. A mob only gets the optional `tactic` field.
(function(root){
 "use strict";
 const TACTICS=Object.freeze({
  guardian:{icon:"🛡️",name:"Защитник",hint:"союзники получают на 40% меньше урона"},
  warlord:{icon:"🚩",name:"Знаменосец",hint:"союзники бьют на 30% сильнее; его гибель ослабляет их"},
  avenger:{icon:"💢",name:"Мститель",hint:"+30% урона за каждого павшего союзника"},
  summoner:{icon:"☠️",name:"Призыватель",hint:"каждый 2-й свой ход зовёт прислужника"},
  executioner:{icon:"🪓",name:"Палач",hint:"+60% урона, если вы отравлены или истекаете кровью"}
 });
 // Floors introduce one tactic at a time, then repeat; from floor 30 two are combined.
 const ORDER=["guardian","warlord","avenger","summoner","executioner"];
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
 function damageTakenMultiplier(target,enemies){
  return others(target,enemies).some(item=>alive(item)&&item.tactic==="guardian")?.6:1;
 }
 function damageDealtMultiplier(enemy,enemies,player){
  let value=1;
  const rest=others(enemy,enemies);
  if(rest.some(item=>alive(item)&&item.tactic==="warlord"))value*=1.3;
  if(enemy.tactic==="avenger")value*=1+.3*rest.filter(item=>!alive(item)).length;
  if(enemy.tactic==="executioner"&&((Number(player?.poisonStacks)||0)>0||(Number(player?.playerBleed)||0)>0))value*=1.6;
  return value;
 }
 // Applies the consequences of a death and returns a message for the player, if any.
 function onDeath(dead,enemies){
  const survivors=others(dead,enemies).filter(alive);
  if(!survivors.length)return "";
  if(dead.tactic==="warlord"){for(const item of survivors)item.weak=(Number(item.weak)||0)+2;return "🚩 Знамя пало: враги ослаблены на 2 хода";}
  if(dead.tactic==="guardian")return "🛡️ Защитник пал: союзники открыты";
  if(survivors.some(item=>item.tactic==="avenger"))return "💢 Мститель в ярости: его урон растёт";
  return "";
 }
 function shouldSummon(enemy,enemies){
  return enemy?.tactic==="summoner"&&Number(enemy.turnsTaken)%2===0&&(Number(enemy.summonsUsed)||0)<MAX_SUMMONS&&(enemies||[]).filter(alive).length<MAX_ALIVE;
 }
 // True when the summoner's next turn will be spent summoning (shown as its intent).
 function willSummonNext(enemy,enemies){
  return !!enemy&&shouldSummon({...enemy,turnsTaken:(Number(enemy.turnsTaken)||0)+1},enemies);
 }
 const api=Object.freeze({TACTICS,ORDER,assign,damageTakenMultiplier,damageDealtMultiplier,onDeath,shouldSummon,willSummonNext});
 root.TowerboundTactics=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
