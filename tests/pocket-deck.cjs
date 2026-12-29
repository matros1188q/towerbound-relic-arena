const assert=require("node:assert/strict"),fs=require("node:fs");
const ui=fs.readFileSync(require.resolve("../rpg-rework-ui.js"),"utf8");
const core=require("../rpg-rework-v2.js"),balance=require("../configs/balance/bundle.json").configs;
const api=require("../deck-pair-synergy.js");
const engine=core.createEngine(balance);engine.createCharacter("Мастер","assassin");
const c=engine.state.characters[0];
const db={};
for(const [id,type,effects] of [["strike","attack",{damage:6}],["defend","defense",{block:5}],["dash","defense",{draw:1,block:3}],["toxin","attack",{poison:2,damage:4}],["sting","attack",{damagePerPoison:2}],["locked","skill",{}],["alien","attack",{damage:7}]]){
 db[id]={id,name:id,type,cost:1,effects,rarity:"common",classId:id==="alien"?"bishop":"assassin"};
}
const starter=[...Array(5).fill("strike"),...Array(4).fill("defend"),"dash"],slots=starter.concat(["defend","dash","dash","dash","dash"]);
engine.configureLoadoutCardRules(db,{assassin:starter});
engine.state.account.unlockedCards=["toxin","sting","alien"];
c.cardDecks={active:"a",list:[{id:"a",name:"Яд",cards:slots.slice()},{id:"b",name:"Тень",cards:starter.slice()}],drafts:[]};
engine.selectSavedDeck(c.id,"a");
const original=JSON.stringify(c.run),events={},nodes={};
const box={append(){},setAttribute(){},isConnected:true,addEventListener(k,f){events[k]=f},showModal(){this.open=true},remove(){this.isConnected=false},querySelector(sel){return nodes[sel]??={remove(){},focus(){},classList:{remove(){}}}},insertAdjacentHTML(_,html){this.sheet=html}};
const document={elementFromPoint:()=>({closest:()=>({dataset:{slot:"1"},classList:{add(){}}})}),getElementById:()=>null,createElement:t=>t==="dialog"?box:{style:{},remove(){}},body:{append(){}}};
function part(start,end){const a=ui.indexOf(start),b=ui.indexOf(end,a+1);assert(a>=0&&b>a,start);return ui.slice(a,b);}
const code=part("function deckCardLimit(","function linkedPresetDeck(")+part("function validateCardDeck(","function equippedCardDeckState(")+part("const DECK_EFFECT_LABELS=","function evolutionPanel(")+part("let pocketOwner=null;","async function deckAction(");
const bind=new Function("engine","c","CARD_DATABASE","document","window","starter",`
const DECK_MIN=10,DECK_MAX=15,DECK_SLOTS=5,defaultDeckIds=()=>starter,live=()=>c,actionAuthor=()=>"local",screen="profile",profileTab="skills",diagnosticLocalSaveFailed=false;
const cardArtPath=x=>x.id,displayCardType=x=>x.type,esc=String,cardDescriptionWithTraits=()=>"",classData=()=>({branches:[]}),deckModalOpen=false,deckView="all",deckFilter="all",deckCost="all",deckEffect="all",deckBranch="all",deckAvailability="open",deckQuery="",deckSort="cost";
let deckSelectedCard;const save=()=>{},notify=msg=>{throw Error(msg)},setTimeout=()=>0;
`+code+";return {openPocketEditor,pocketEdit,pocketCommit}");
const p=bind(engine,c,db,document,{TowerboundDeckPairSynergy:api},starter);
p.openPocketEditor(c);
assert(box.open);assert.equal((box.innerHTML.match(/data-pk="slot"/g)||[]).length,15);
assert(!box.innerHTML.includes('data-id="alien"'));assert(!box.innerHTML.includes('data-id="locked"'));
const click=(pk,id,slot)=>events.click({target:{classList:{contains:()=>false},closest:()=>({dataset:{pk,id,slot}})}});
const current=()=>c.cardDecks.drafts[0]?.cards||c.cardDecks.list[0].cards;
click("menu");assert(box.sheet.includes("Автосборка"));click("cols","5");assert(box.innerHTML.includes("repeat(5,minmax"));click("cols","3");
click("favorite","toxin");assert(box.innerHTML.includes("★ toxin"));click("focus","toxin");assert(box.innerHTML.includes("Связи · toxin"));assert(box.innerHTML.includes("data-link="));click("cancel");
click("pinMode");click("slot",null,"1");assert(box.innerHTML.includes("pinned"));click("auto");
for(const style of ["attack","guard","balanced"]){
 click("build",style);assert(box.sheet.includes("В черновик"));click("accept");assert.equal(current().length,15);
 assert.equal(current()[1],slots[1]);assert.deepEqual(engine.equippedSavedDeck(c.id).cards,slots);
 assert(engine.validateSavedDeck(c.id,{cards:current()}).valid);
 click("undo");assert.deepEqual(current(),slots);
}
click("slot",null,"1");assert.deepEqual(current(),slots);
click("pin","",1);click("swapMode");click("slot",null,"1");assert(box.sheet.includes("Вместо"));assert(box.sheet.includes("Связки +"));click("back");
click("hand");assert.equal((box.sheet.match(/<img/g)||[]).length,5);click("back");
click("compare");assert(box.sheet.includes("Сравнение"));click("back");
click("filter");assert(box.sheet.includes("Без розыгрышей"));click("back");
click("card","toxin");assert(box.innerHTML.includes("Замени карту"));click("slot",null,"1");
assert.equal(current()[1],"toxin");assert.deepEqual(engine.equippedSavedDeck(c.id).cards,slots);
click("undo");assert.deepEqual(current(),slots);assert.equal(c.cardDecks.drafts.length,0);
click("slot",null,"2");assert.equal(current().length,14);click("apply");assert.deepEqual(engine.equippedSavedDeck(c.id).cards,slots);
click("card","toxin");assert.equal(current().length,15);click("best");assert(box.innerHTML.includes('data-id="sting"'));
click("grip","sting");assert(box.sheet.includes("Комбинация с картой"));click("back");
click("analysis");assert(box.sheet.includes("Стоимость карт"));click("suggest");assert(box.sheet.includes("Варианты замены"));click("back");
click("apply");assert.equal(engine.equippedSavedDeck(c.id).cards.at(-1),"toxin");assert.equal(c.cardDecks.drafts.length,0);
assert.equal(JSON.stringify(c.run),original);
events.change({target:{hasAttribute:k=>k==="data-switch",value:"b"}});click("slot",null,"0");assert.equal(c.cardDecks.drafts.length,0);
click("card","toxin");assert.equal(c.cardDecks.drafts[0].cards.length,11);click("undo");assert.equal(c.cardDecks.drafts.length,0);
assert.throws(()=>p.pocketEdit(starter,0,null,new Set()));
assert.throws(()=>p.pocketEdit(starter,null,db.strike,new Set(starter)));
const d=c.cardDecks,saved=d.list[0],snap=JSON.stringify(d);
const grip={dataset:{pk:"grip",id:"toxin"},setPointerCapture(){}};
const start=()=>events.pointerdown({isPrimary:true,button:0,pointerId:7,clientX:20,clientY:410,target:{closest:()=>grip}});
start();events.pointermove({pointerId:7,clientX:90,clientY:60});events.pointercancel();assert.equal(d.drafts.length,0);
start();events.pointermove({pointerId:7,clientX:90,clientY:60});events.pointerup({pointerId:7,clientX:90,clientY:60});
assert.equal(d.drafts[0].cards[1],"toxin");click("undo");assert.equal(JSON.stringify(d),snap);
const select=engine.selectSavedDeck;engine.selectSavedDeck=()=>{throw Error("failed")};
assert.throws(()=>p.pocketCommit(c,d,saved,{...saved,cards:slots}),/failed/);
engine.selectSavedDeck=select;assert.equal(JSON.stringify(d),snap);
console.log("OK touch deck: slots, class and ownership, limits, swap, undo, recommendations, analysis, save and equip, rollback, live run");

const catalog=require('../cards-expansion.js').cards;
let specs=0;
for(const cls of new Set(Object.values(catalog).map(x=>x.classId))){
 const available=Object.values(catalog).filter(x=>x.classId===cls);
 const initial=available.slice(0,15).map(x=>x.id);
 const game=core.createEngine(balance);game.createCharacter("Мастер",cls);
 const hero=game.state.characters[0];game.configureLoadoutCardRules(catalog,{[cls]:initial});
 game.state.account.unlockedCards=Object.keys(catalog);
 hero.cardDecks={active:"one",list:[{id:"one",name:"Сборка",cards:initial}],drafts:[]};
 for(const branch of new Set(available.map(x=>x.branchId))){
  hero.branch=branch;specs++;
  bind(game,hero,catalog,document,{TowerboundDeckPairSynergy:api},initial).openPocketEditor(hero);
  click("pinMode");click("slot",null,0);click("auto");
  for(const style of ["balanced","guard","attack","branch"]){
   click("build",style);click("accept");
   const draft=hero.cardDecks.drafts[0];
   assert(draft&&game.validateSavedDeck(hero.id,draft).valid,cls+" "+branch+" "+style);
   assert.equal(draft.cards[0],initial[0]);assert(draft.cards.every(id=>catalog[id].classId===cls));
   if(style==="branch")assert(draft.cards.some(id=>catalog[id].branchId===branch));
   click("undo");assert.equal(hero.cardDecks.drafts.length,0);
  }
 }
}
assert.equal(specs,21);console.log("OK 84 proposals across 21 specializations");
