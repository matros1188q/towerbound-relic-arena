'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('rpg-rework-ui.js','utf8');
const parts=[
 ['function runVisualCard(', 'function reserveDeckMarkup('],
 ['function reserveDeckMarkup(', 'function showRestNodeOverlay('],
 ['function cardFusionManeuverMarkup(', 'function openTactics(']
];
const cards={strike:{id:'strike',name:'Удар',description:'6 урона',rarity:'common'},defend:{id:'defend',name:'Защита',description:'5 брони',rarity:'common'},dash:{id:'dash',name:'Рывок',description:'3 брони',rarity:'common'},precise_shot:{id:'precise_shot',name:'Точный выстрел',description:'8 урона',rarity:'rare'}};
const C={cardDefinition:id=>cards[id],cardArtPath:c=>'./assets/cards/'+c.id+'.png',esc:x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),CARD_DATABASE:cards,engine:{RELICS_DATABASE:{}},customRelicArtPath:()=>null,reserveCardValid:()=>true,window:{TowerboundRunDeck:{reserve:r=>r||[],SECRETS:{},secret:()=>null}},combatManeuversEnabled:()=>true,positionName:()=> 'Обычная',COMBAT_POSITIONS:{close:{label:'Ближняя',detail:'Урон'},far:{label:'Дальняя',detail:'Магия'},cover:{label:'Укрытие',detail:'Броня'}},maneuverCardOffer:(c,k)=>k==='reaction'?{cost:1,block:6}:null};
for(const [a,b] of parts){const i=ui.indexOf(a),j=ui.indexOf(b,i);assert.ok(i>=0&&j>i,a+' exists');vm.runInNewContext(ui.slice(i,j),C);}
const reserve=C.reserveDeckMarkup({run:{},deckReserve:['strike'],classId:'assassin'}, {cards:['defend']});
assert.match(reserve,/data-deck-reserve-remove="strike"/);
assert.match(reserve,/assets\/cards\/strike\.png/);
assert.match(reserve,/tb-run-visual-card/);
const maneuver=C.combatManeuverMarkup({run:{},currentEnergy:3,hand:[cards.defend]},{round:1});
assert.match(maneuver,/assets\/cards\/strike\.png/);
assert.match(maneuver,/assets\/cards\/precise_shot\.png/);
assert.match(maneuver,/assets\/cards\/defend\.png/);
assert.match(maneuver,/data-maneuver="reaction"/);
assert.match(maneuver,/Слияние карт · нет сочетаний/,'single-card hand cannot show a fusion combination');
assert.match(ui,/tb-run-mutation-hero/);
assert.match(ui,/data-run-swap-preview/);
console.log('Real card art for reserve, mutation, positions, maneuver; actual data-action preserved PASS');
