/* TowerBound: enemy decks, battle-local deterministic draw and accepted plays. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.TowerboundEnemyCards=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const names=[
 ["Ржавый выпад","Подлый замах","Два клинка","Костяной заслон","Щит могильщика","Кровавая перевязь","Гнилая игла","Рваная рана","Шёпот могил","Проклятый обломок","Зов костей","Пепельное омовение"],
 ["Удар угольного клинка","Разлом доспеха","Танец углей","Обсидиановый панцирь","Заслон кузницы","Глоток жара","Пепельный яд","Раскол земли","Печать золы","Осколок шлака","Зов пепельных слуг","Очищающее пламя"],
 ["Лезвие скверны","Ложный выпад","Когти чумы","Болотное зеркало","Щит лоз","Глоток жизненной силы","Чумной шип","Кровавые корни","Порча болота","Липкая скверна","Зов трясины","Горькое очищение"],
 ["Разрез пустоты","Крушение печати","Двойной разлом","Зеркало бездны","Крепость рун","Похищение света","Едкие испарения","Алый разлом","Проклятие печатей","Искажённая руна","Порождение разлома","Поглощение порчи"],
 ["Коготь вечности","Гнев короны","Двойной приговор","Последний барьер","Покров короны","Пир теней","Дыхание бездны","Кровавое сотрясение","Приговор тьмы","Разрушение воли","Легион бездны","Безмолвное избавление"]
 ];
 const defs=[
 ["attack",1,"Наносит обычный урон противника.","strike"],
 ["boss_heavy",2,"Усиленный удар; тактический обман частично обходит броню.","backstab"],
 ["boss_double",2,"Два удара подряд; второй слабее первого.","assassin_execution_core"],
 ["defend",1,"Защитная стойка, барьер или отражение по типу противника.","defend"],
 ["shield_ally",1,"Накладывает щит на живого союзника.","bishop_divine_shield"],
 ["heal",2,"Лечит раненого союзника; вампир возвращает часть нанесённого урона.","bishop_healing_core"],
 ["poison",1,"Удар добавляет один стак яда, если нет сопротивления.","assassin_poison_blade"],
 ["bleed",1,"Удар накладывает кровотечение; сотрясение босса усиливает его.","assassin_bleed"],
 ["boss_hex",1,"Удар ослабляет следующие атаки героя.","bishop_exorcism_core"],
 ["sabotage",1,"Добавляет временную вредную карту героя.","assassin_shadow"],
 ["summon_minion",2,"Призывает прислужника, если позволяют лимит и место.","shaman_dark_gods_core"],
 ["adaptive_cleanse",1,"Снимает вредные эффекты с цели в пределах объявленного приёма.","bishop_healing_utility"]
 ];
 const catalog={};const pad=i=>String(i).padStart(2,"0"),id=(chapter,slot)=>"enemy_ch"+chapter+"_"+pad(slot);
 for(let chapter=1;chapter<=5;chapter++)for(let n=0;n<12;n++){
  const [action,cost,description,art]=defs[n],key=id(chapter,n+1);
  catalog[key]=Object.freeze({id:key,name:names[chapter-1][n],chapter,slot:n+1,action,cost,description,artPath:"./assets/cards/"+art+".png"});
 }
 Object.freeze(catalog);
 const slots={attack:1,boss_heavy:2,adaptive_feint:2,boss_double:3,defend:4,adaptive_brace:4,boss_guard:4,boss_mirror:4,boss_adaptive_shell:4,boss_adaptive_veil:4,shield_ally:5,boss_adaptive_rally:5,heal:6,boss_drain:6,boss_adaptive_mend:6,poison:7,boss_poison:7,bleed:8,boss_bleed:8,boss_quake:8,boss_hex:9,sabotage:10,boss_adaptive_jam:10,summon_minion:11,boss_summon:11,adaptive_cleanse:12,boss_adaptive_purge:12};
 const rolePools={normal:[1,1,2,3],poison:[7,7,1,2],bleed:[8,8,1,3],tank:[4,4,1,2,5,12],healer:[6,6,1,3,12],saboteur:[10,10,1,9]};
 const chapterFor=stage=>Math.max(1,Math.min(5,Math.ceil(Math.max(1,Number(stage)||1)/50)));
 const seedOf=enemy=>Array.from(String(enemy.id||enemy.mobId||enemy.index||0)).reduce((acc,char)=>Math.imul(acc,31)+char.charCodeAt(0)|0,0);
 function shuffle(list,seed){const out=list.slice();let x=seed|0;for(let i=out.length-1;i>0;i--){x=(Math.imul(x,1664525)+1013904223)|0;const j=(x>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
 function pool(enemy,chapter){
  let base=enemy.type==="boss"?Array.from({length:12},(_,i)=>i+1):(rolePools[enemy.role]||rolePools.normal).slice();
  if(enemy.type!=="boss"&&chapter>=2&&enemy.role==="normal")base.push(3);
  if(enemy.type!=="boss"&&chapter>=3&&enemy.role==="normal")base.push(2);
  if(enemy.tactic==="summoner")base.push(11);
  return base.map(slot=>id(chapter,slot));
 }
 function ensure(enemy,stage){
  const chapter=chapterFor(stage),prior=enemy.enemyCardDeck;
  if(prior?.version===1&&prior.chapter===chapter&&Array.isArray(prior.draw)&&Array.isArray(prior.hand)&&Array.isArray(prior.discard))return prior;
  const seed=seedOf(enemy)+chapter*65537+(Number(enemy.index)||0);
  return enemy.enemyCardDeck={version:1,chapter,seed,cycle:0,turn:0,energy:0,draw:shuffle(pool(enemy,chapter),seed),hand:[],discard:[],last:null};
 }
 function refill(d){if(!d.draw.length&&d.discard.length){d.draw=shuffle(d.discard,d.seed+(++d.cycle)*997);d.discard=[];}while(d.hand.length<3&&d.draw.length)d.hand.push(d.draw.shift());}
 function reserve(d,key){
  if(d.hand.includes(key))return;
  // Scripted boss phases and adaptive tactics take precedence over a random draw.
  // Search the existing deck, or add its required specialist card once.
  for(const stack of [d.draw,d.discard]){const n=stack.indexOf(key);if(n>=0){stack.splice(n,1);d.hand.push(key);return;}}
  d.hand.push(key);
 }
 function plan(enemy,stage,intent){
  const d=ensure(enemy,stage),turn=Number(intent.turn)||((Number(enemy.turnsTaken)||0)+1);
  if(d.turn!==turn){d.discard.push(...d.hand);d.hand=[];d.turn=turn;d.energy=2;d.last=null;refill(d);}
  let action=intent.type||"attack",cardId= null;
  // Normal role attacks select from the actual hand, including the role-specific
  // attack card. Scripted support, adaptations and boss responses stay authoritative.
  if(["attack","poison","bleed","sabotage"].includes(action)&&!intent.adaptive&&enemy.type!=="boss"){
   if(d.last?.requested===action&&d.last.turn===turn){action=d.last.action;cardId=d.last.id;}
   else{
    const supported=[1,2,3,...(action==="poison"?[7]:action==="bleed"?[8]:action==="sabotage"?[10]:[])];
    const drawn=d.hand.map(key=>catalog[key]).find(card=>card&&supported.includes(card.slot)&&card.cost<=d.energy);
    if(drawn){action=drawn.action;cardId=drawn.id;}
   }
  }
  cardId=cardId||id(d.chapter,slots[action]||1);
  const card=catalog[cardId];reserve(d,cardId);
  d.last={turn,id:cardId,requested:intent.type||"attack",action};
  return {...intent,type:action,enemyCardId:cardId,enemyCardCost:card.cost};
 }
 function accept(enemy,intent){
  const d=enemy.enemyCardDeck,card=catalog[intent?.enemyCardId],turn=Number(enemy.turnsTaken)||0;
  if(!d||!card||d.turn!==turn||d.last?.id!==card.id||d.last?.action!==intent.type||d.energy<card.cost||!d.hand.includes(card.id)||enemy.enemyCardLastPlayed?.turn===turn)return null;
  d.hand.splice(d.hand.indexOf(card.id),1);d.discard.push(card.id);d.energy-=card.cost;
  return enemy.enemyCardLastPlayed={id:card.id,turn,type:intent.type,cost:card.cost};
 }
 function damageMultiplier(enemy,action){if(enemy.type==="boss")return 1;return action==="boss_heavy"?1.15:action==="boss_double"?.65:1;}
 return Object.freeze({catalog,get:key=>catalog[key]||null,artPath:key=>catalog[key]?.artPath||"./assets/cards/strike.png",chapterFor,pool,plan,accept,damageMultiplier});
});
