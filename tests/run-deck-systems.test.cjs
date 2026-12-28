const assert=require("node:assert/strict");
const D=require("../run-deck-systems.js");
const card={id:"strike",instanceId:"1",type:"attack",cost:1,effects:{damage:6},description:"6 урона"};
const opts=D.mutations(card,{effects:{damage:9},description:"9 урона"});
assert.equal(opts.length,3);
assert.equal(opts[1].effects.damage,6);assert.equal(opts[1].effects.weak,2);
assert.equal(opts[2].effects.block,5);
assert(!D.applyMutation(card,"invalid",opts,"floor1"));
assert(D.applyMutation(card,"guard",opts,"floor1"));
assert.equal(card.upgradedEffects.block,5);assert.equal(card.mutation.choice,"guard");assert(!D.applyMutation(card,"power",opts,"floor1"));
const loaded=JSON.parse(JSON.stringify(card));assert.equal(loaded.upgradedEffects.block,5);
assert.equal(D.mutations(loaded,{}).length,0);
const valid=id=>["strike","defend","dash","other"].includes(id);
assert.deepEqual(D.reserve(["other","other","bad","dash","defend"],["strike"],valid),["other","dash","defend"]);
const c={run:{deckCardIds:Array(15).fill("strike"),deckReserve:["other"]},deck:Array.from({length:15},(_,i)=>({id:"strike",instanceId:String(i+1)})),hand:[],discard:[],exhaustPile:[]};
assert(!D.swap(c,"1","bad",valid,id=>({id,instanceId:"2"})));
const beforeSwap=JSON.stringify(c);assert.equal(D.swap(c,"1","other",valid,id=>({id,instanceId:"2"})),false,"reject new instance ID already used by another card");assert.equal(JSON.stringify(c),beforeSwap);
assert(D.swap(c,"1","other",valid,id=>({id,instanceId:"new-1"})));
assert.equal(c.run.deckCardIds.length,15);assert.equal(c.deck[0].id,"other");
assert.deepEqual(c.run.deckReserve,[]); // strike still in active deck, cannot enter reserve
assert(!D.swap(c,"2","other",valid,id=>({id})));
for(const origin of ["generated","jam"]){const x={...card,isUpgraded:false,mutation:null,battleOrigin:origin};assert.equal(D.playable(x),false,"provenance-only temporary card never becomes durable");assert.equal(D.mutations(x,{effects:{damage:10}}).length,0);}

for(const [classId,s] of Object.entries(D.SECRETS)){
 const hero={classId,relics:[s.relic],gear:[{slot:"weapon",type:"equipment"}],deck:s.cards.map(id=>({id})),hand:[]};
 assert(D.secret(hero)); assert(!D.secret({...hero,relics:[]})); assert(!D.secret({...hero,gear:[]}));
 assert(D.secretPlan(hero,{id:s.cards[0]},{}));assert(!D.secretPlan(hero,{id:s.cards[0]},{secretBuildUsed:true}));
 assert(!D.secretPlan(hero,{id:"strike"},{}));
}
console.log("run deck systems passed");
const fs=require("node:fs"),vm=require("node:vm"),src=fs.readFileSync(require("node:path").join(__dirname,"../rpg-rework-ui.js"),"utf8");
const start=src.indexOf(" function prepareCardBaseEffects("),end=src.indexOf(" function addTalentStatusEffects(",start);
const s=D.SECRETS.assassin,hero={classId:"assassin",relics:[s.relic],gear:[{type:"equipment",slot:"weapon"}],deck:s.cards.map(id=>({id}))};
const battle={};
const ctx={window:{TowerboundRunDeck:D},battle,applyEquipmentCardBonuses:(_c,e)=>e,applyTreeCardBonuses:(_c,e)=>e,cardEffects:c=>({...c.effects})};
vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
const original={id:s.cards[0],effects:{damage:4,poison:3}};
assert.equal(ctx.prepareCardBaseEffects(original,hero,{}).weak,2);
assert.equal(ctx.prepareCardBaseEffects(original,hero,{}).block,4);
assert(!battle.secretBuildUsed);assert.deepEqual(original.effects,{damage:4,poison:3});
battle.secretBuildUsed=true;assert.equal(ctx.prepareCardBaseEffects(original,hero,{}).weak,undefined);
assert(src.match(/PERSISTED_BATTLE_FIELDS=\[([^\]]+)\]/)[1].includes('"secretBuildUsed"'));
const old={classId:"assassin",deck:[{id:"strike"}]};assert.equal(D.secret(old),null);assert.deepEqual(D.reserve(undefined,[],valid),[]);
assert(!D.swap(old,"1","other",valid,id=>({id})));
assert.equal(D.mutations({...card,isUpgraded:false,mutation:null,battleGenerated:true},{}).length,0);
console.log("real card effect pipeline and old save tests passed");
assert(src.includes('const selected=c.run?.deckCardIds'));
const ensureStart=src.indexOf(" function ensureCardDeck(c){"),ensureEnd=src.indexOf("\n",ensureStart+1);
const base={...c,classId:"assassin",run:{...c.run},cardDeckVersion:3,energy:3,currentEnergy:3,cardArchive:[]};
const ec={window:{TowerboundRunDeck:D},CARD_DATABASE:{strike:{id:"strike"},other:{id:"other"}},currentEnergyLimit:()=>3,createCardInstance:id=>({id,instanceId:id+"-restore"}),cardDefinition:id=>["strike","other"].includes(id)?{id}:null,makeStarterDeck:()=>Array.from({length:15},()=>({id:"strike",instanceId:"legacy"})),gameRandom:()=>.5};
vm.createContext(ec);const tempLine=src.split("\n").find(x=>x.trimStart().startsWith("function isBattleTemporaryCard("));assert(tempLine);const scopeLine=src.split("\n").find(x=>x.trimStart().startsWith("function deckClassScope(")),allowedLine=src.split("\n").find(x=>x.trimStart().startsWith("function deckCardAllowed("));assert(scopeLine&&allowedLine);const limitLine=src.split("\n").find(x=>x.trimStart().startsWith("function deckCardLimit(")),planStart=src.indexOf(" function activeRunDeckPlan(c){");assert(limitLine&&planStart>=0);vm.runInContext([scopeLine,allowedLine,limitLine,tempLine,src.slice(planStart,ensureStart),src.slice(ensureStart,ensureEnd)].join("\n"),ec);
ec.ensureCardDeck(base);assert.equal(base.deck.length,15);assert.equal(base.deck.filter(card=>card.id==="other").length,1);assert.equal(base.deck.filter(card=>card.id==="strike").length,14);
console.log("real deck reconciliation preserves sideboard swap");

const bishop=D.SECRETS.bishop,bishopHero={classId:"bishop",relics:[bishop.relic],gear:[{type:"equipment",slot:"weapon"}],deck:[{id:bishop.cards[0]}]};
assert(D.secretPlan(bishopHero,bishopHero.deck[0],{reservedReaction:{card:{id:bishop.cards[1]}}}),"a reserved companion card is still in the active build");
