// Cards that change other cards (or themselves) during a single battle. Slay-the-Spire style.
// Battle-only changes live in card.battleBonus / card.battleUpgraded and are cleared in resetCardBattle().
(function(root){
 "use strict";
 const make=(id,name,type,rarity,cost,description,upgradedDescription,effects,upgradedEffects,extra)=>({id,name,classId:"common",type,rarity,cost,description,upgradedDescription,effects,upgradedEffects,battleMod:true,...(extra||{})});
 const list=[
  make("whetstone","Точильный камень","skill","common",0,"Все карты в руке получают +2 к урону и броне до конца боя · Истощение","Все карты в руке получают +3 к урону и броне до конца боя · Истощение",{buffHand:{damage:2,block:2}},{buffHand:{damage:3,block:3}},{exhaust:true}),
  make("forge_edge","Закалка клинка","skill","rare",1,"Все карты в руке получают +3 к урону до конца боя","Все карты в руке получают +5 к урону до конца боя",{buffHand:{damage:3}},{buffHand:{damage:5}}),
  make("armory","Оружейная","defense","rare",1,"5 брони. Улучшает 1 случайную карту в руке до конца боя","8 брони. Улучшает 2 случайные карты в руке до конца боя",{block:5,upgradeHand:1},{block:8,upgradeHand:2}),
  make("apotheosis_lite","Апофеоз","skill","epic",2,"Улучшает все карты в руке до конца боя · Истощение","Улучшает все карты в руке до конца боя и добирает 1 карту · Истощение",{upgradeHand:99},{upgradeHand:99,draw:1},{exhaust:true}),
  make("snowball","Снежный ком","attack","rare",1,"6 урона. После каждого розыгрыша +2 к урону этой карты до конца боя","8 урона. После каждого розыгрыша +3 к урону этой карты до конца боя",{damage:6,growDamage:2},{damage:8,growDamage:3}),
  make("growing_wall","Растущая стена","defense","common",1,"6 брони. После каждого розыгрыша +2 к броне этой карты до конца боя","8 брони. После каждого розыгрыша +3 к броне этой карты до конца боя",{block:6,growBlock:2},{block:8,growBlock:3}),
  make("chain_strike","Цепной удар","attack","common",1,"4 урона +3 за каждую карту, сыгранную ранее в этом ходу","5 урона +4 за каждую карту, сыгранную ранее в этом ходу",{damage:4,damagePerCardPlayed:3},{damage:5,damagePerCardPlayed:4}),
  make("crescendo","Крещендо","attack","epic",2,"8 урона +5 за каждую карту, сыгранную ранее в этом ходу","10 урона +6 за каждую карту, сыгранную ранее в этом ходу",{damage:8,damagePerCardPlayed:5},{damage:10,damagePerCardPlayed:6})
 ];
 const cards={};for(const card of list)cards[card.id]=card;
 root.TowerboundBattleModCards={cards};
 if(typeof module!=="undefined"&&module.exports)module.exports={cards};
})(typeof window!=="undefined"?window:globalThis);
