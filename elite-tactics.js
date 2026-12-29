/* Elite cards: bounded role specialties and trophies tied to a genuine first-clear victory. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.TowerboundEliteTactics=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const profiles={
  normal:{action:"boss_heavy",name:"Тяжёлый выпад",detail:"Усиленный удар. Подготовь броню или оглуши противника.",slot:2,pool:[1,2,2,3,1],trophy:["Выпад палача","attack",{damage:9}, "Урон 9."]},
  tank:{action:"boss_guard",name:"Крепость",detail:"Враг поставит барьер на 10% своего здоровья, но не атакует.",slot:4,pool:[1,2,4,4,5,12],trophy:["Стойка стража","defense",{block:9},"Броня 9."]},
  healer:{action:"boss_drain",name:"Похищение сил",detail:"Нанесёт удар и восстановит половину реально потерянного героем здоровья. Броня не даст ему лечиться.",slot:6,pool:[1,3,6,6,4,12],trophy:["Кровавая перевязь","skill",{heal:6,block:3},"Лечение 6 · Броня 3."]},
  poison:{action:"boss_hex",name:"Ядовитая порча",detail:"Удар накладывает слабость на следующий ход. Оглушение срывает приём.",slot:7,pool:[1,2,7,7,9],trophy:["Гнилая игла","attack",{damage:5,poison:2},"Урон 5 · Яд 2."]},
  bleed:{action:"boss_double",name:"Двойной разрез",detail:"Два удара подряд вместо кровотечения. Второй наносит 60% первого.",slot:8,pool:[1,3,3,8,8],trophy:["Рваная рана","attack",{damage:6,bleed:2},"Урон 6 · Кровотечение 2."]},
  saboteur:{action:"boss_hex",name:"Сломленная воля",detail:"Удар ослабляет следующие атаки героя вместо засорения руки.",slot:9,pool:[1,2,9,10,10],trophy:["Сломленная воля","attack",{damage:5,weak:1},"Урон 5 · Слабость 1."]}
 };
 const cards={},roleFor=enemy=>Object.prototype.hasOwnProperty.call(profiles,enemy?.role)?enemy.role:"normal";
 const trophyId=role=>"elite_trophy_"+role;
 for(const [role,p] of Object.entries(profiles)){
  const [name,type,effects,text]=p.trophy,id=trophyId(role),art="enemy_ch1_"+String(p.slot).padStart(2,"0");
  cards[id]={id,name:"Трофей · "+name,classId:"common",rarity:"rare",type,cost:1,effects:{...effects},description:text+" Трофей элитного противника. Только одна копия в колоде.",eliteTrophy:true,expansion:true,image:"./assets/cards/enemy/"+art+".webp",sourceEnemyCardId:art};
 }
 function pool(enemy){return profiles[roleFor(enemy)].pool.slice();}
 function plan(enemy,intent){
  if(enemy?.type!=="elite"||!intent||intent.adaptive||intent.bossReactionId||intent.enemyMirrorCard||enemy.tactic==="mirror"||enemy.champion&&enemy.name==="Зеркальный Страж")return intent;
  if(!["attack","poison","bleed","defend","sabotage"].includes(intent.type))return intent;
  // Same fixed window each fight, no random reroll, existing support/role/adaptive
  // moves win priority. The first two turns teach the player the ordinary deck.
  if(Math.max(1,Number(intent.turn)||1)%3!==0||enemy.mechanic==="summon"&&!enemy.eliteSummoned)return intent;
  const p=profiles[roleFor(enemy)];return {...intent,type:p.action,eliteTactic:p.name,eliteDetails:p.detail};
 }
 // Phase II is stored on the enemy, alongside its deck, in the existing battle snapshot.
 const lastStands=Object.freeze({
  normal:["Последний рубеж","AD","атака → защита","щит до 6% макс. ОЗ"],
  tank:["Бастион","AA","две атаки","щит до 10% макс. ОЗ"],
  healer:["Второе дыхание","CCC","три карты","лечение до 8% макс. ОЗ"],
  poison:["Противоядие","DA","защита → атака","снимет до 3 яда и получит щит до 4%"],
  bleed:["Сгусток крови","XY","два разных типа карт","снимет до 3 кровотечения и восстановит до 4% ОЗ"],
  saboteur:["Ложный след","NC","защита или навык → любая карта","снимет 1 уязвимость и получит щит до 5%"]
 });
 function eligible(e){
  return e?.type==="elite"&&e.alive===true&&e.hp>0&&e.maxHp>0&&!e.champion&&!e.summoned&&!e.fusedEnemy&&!e.trailNemesisId&&!e.trailHuntId&&!e.livingEcho&&!Number.isInteger(e.revivedFromIndex)&&!Number.isInteger(e.linkPartnerIndex);
 }
 function enterStand(e,state){
  if(!eligible(e)||e.lastStandV1||e.hp*2>e.maxHp||!state.isPlayerTurn||state.actor?.type!=="player"||state.enemyQueueState||!Number.isInteger(state.round))return false;
  e.lastStandV1={deadline:state.round+Number(!!state.turnCards?.length),broken:false,spent:false};
  return true;
 }
 function standView(e,state){
  if(!eligible(e)||!e.lastStandV1)return null;
  const phase=e.lastStandV1,role=roleFor(e),[name,pattern,hint,risk]=lastStands[role];
  let step=0,first="";
  for(const kind of state.turnCards||[]){
   if(!["attack","defense","skill"].includes(kind))continue;
   const token=pattern[step];
   if(token==="X")first=kind;
   if(token==="X"||token==="C"||token==="Y"&&kind!==first||token==="A"&&kind==="attack"||token==="D"&&kind==="defense"||token==="N"&&kind!=="attack")step++;
  }
  const done=phase.broken||step===pattern.length;
  const last=!state.enemies.some(x=>x!==e&&x.alive&&x.hp>0);
  const next=({A:"Атака",D:"Защита",N:"Защита / навык",C:"Карта",X:"Любой тип",Y:"Другой тип"})[pattern[step]];
  return {role,name,hint,risk,next,step,need:pattern.length,done,last,ready:done&&last&&e.hp*5<=e.maxHp,deadline:phase.deadline,spent:phase.spent};
 }
 function settleStand(e,state){
  const v=standView(e,state),phase=e?.lastStandV1;
  if(!v||phase.settled===state.round)return null;
  phase.settled=state.round;
  if(v.ready){
   phase.broken=true;e.hp=0;
   if(e.index===state.targetIndex)state.enemyHp=0;
   return v.name+" · противник сдался";
  }
  if(v.done){
   if(phase.broken)return null;
   phase.broken=true;return v.name+" · стойка сломлена. Последний элитник сдастся при 20% ОЗ или ниже в конце хода.";
  }
  if(v.spent||state.round<v.deadline)return null;
  if(e.stunned){phase.spent=true;return v.name+" · оглушение сорвало приём";}
  phase.spent=true;
  const heal=v.role==="healer"||v.role==="bleed";
  const rate=({normal:6,tank:10,healer:8,poison:4,bleed:4,saboteur:5})[v.role];
  const field=heal?"hp":"shield",before=Number(e[field])||0;
  const amount=Math.max(0,Math.min(Math.max(1,Math.round(e.maxHp*rate/100)),(heal?e.maxHp:Math.round(e.maxHp*.18))-before));
  e[field]=before+amount;
  if(e.index===state.targetIndex){if(heal)state.enemyHp=e.hp;else state.shield=e.shield;}
  const cleanse=({poison:["poison","яд",3],bleed:["bleed","кровотечение",3],saboteur:["vulnerable","уязвимость",1]})[v.role];
  let msg=v.name+" · "+(heal?"ОЗ":"щит")+" +"+amount;
  if(cleanse){const [key,label,max]=cleanse,n=Math.min(max,Math.max(0,Number(e[key])||0));if(n){e[key]-=n;msg+=" · "+label+" −"+n;}}
  return msg;
 }
 function offeredFloors(c){return [...new Set((Array.isArray(c?.eliteTrophyOfferFloors)?c.eliteTrophyOfferFloors:[]).map(Number).filter(x=>Number.isInteger(x)&&x>=1&&x<=250))].sort((a,b)=>a-b);}
 function candidate(c,enemy,stage,result,{eligible=true,owned=[]}={}){
  const floor=Number(stage?.stage),role=roleFor(enemy),id=trophyId(role);
  if(!eligible||!c?.run?.active||c.run.id==="training"||c.run.dailyChallengeActive||enemy?.type!=="elite"||stage?.mobs?.[enemy.index]?.type!=="elite"||stage.autoReplay||stage.temporaryEncounterType||stage.expeditionRoute==="swift"||!result?.firstClear||result.killedIndex!==enemy.index||!Number.isInteger(floor)||floor<1||floor>250||offeredFloors(c).includes(floor)||owned.includes(id))return null;
  return {id,floor,role};
 }
 function available(c,receipt,owned=[]){return !!receipt&&cards[receipt.id]&&Number.isInteger(receipt.floor)&&receipt.floor>=1&&receipt.floor<=250&&!offeredFloors(c).includes(receipt.floor)&&!owned.includes(receipt.id);}
 function markOffered(c,receipt){if(!available(c,receipt))return false;c.eliteTrophyOfferFloors=[...offeredFloors(c),receipt.floor].sort((a,b)=>a-b);return true;}
 return Object.freeze({lastStands,enterStand,standView,settleStand,profiles,cards,roleFor,trophyId,pool,plan,candidate,available,markOffered,offeredFloors});
});
