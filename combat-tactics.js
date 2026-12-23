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
  if(enemy.tactic==="avenger")value*=1+.3*rest.filter(item=>!alive(item)).length;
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
   case "avenger":compact="Ярость +"+30*rest.filter(item=>!alive(item)).length+"%";break;
   case "summoner":compact="Призыв "+Math.min(MAX_SUMMONS,Number(enemy.summonsUsed)||0)+"/"+MAX_SUMMONS;break;
   case "executioner":compact=poisoned?"Казнь +60%":"Казнь условно";break;
   case "shielder":compact=enemy.intent?.type==="shield_ally"?"Щит +"+(Number(enemy.intent.amount)||0):"Щитоносец";break;
   case "bomber":compact="Взрыв 10%";break;
   case "mirror":compact=enemy.mirrorRound===(Number(player?.round)||1)?"Зеркало снято":"Зеркало −50%";break;
  }
  return {icon:tactic.icon,name:tactic.name,compact,detail};
 }
 const BOMB_FRACTION=.1;
 const api=Object.freeze({TACTICS,ORDER,BOMB_FRACTION,LINK_MULTIPLIER,assignLinkedGroup,projectLinkedDeaths,linkState,linkPartner,firstHitMultiplier,shieldTarget,willShieldNext,assign,damageTakenMultiplier,damageDealtMultiplier,onDeath,shouldSummon,willSummonNext,tacticState});
 root.TowerboundTactics=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
