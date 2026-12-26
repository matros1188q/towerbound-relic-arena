'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
const cards={heavy_blow:{id:'heavy_blow',name:'Тяжёлый выпад',classId:'common',type:'attack',rarity:'rare',effects:{damage:15}},focus:{id:'focus',name:'Сосредоточение',classId:'common',type:'skill',rarity:'rare',effects:{draw:2}},assassin_shadow:{id:'assassin_shadow',name:'Шаг из тени',classId:'assassin',type:'skill',rarity:'rare',effects:{draw:1}},bishop_prayer:{id:'bishop_prayer',name:'Молитва',classId:'bishop',type:'skill',rarity:'rare',effects:{heal:5}}};
let time=Date.parse('2026-12-28T01:00Z');
let engine=createEngine(structuredClone(balance),{now:()=>time,random:()=>.4});engine.createCharacter('Chronicle QA','assassin');let hero=engine.state.characters[0],id=hero.id;
const configure=()=>engine.registerDiscoveryCatalog(cards);configure();hero.progress.highestEver=12;hero.progress.currentStage=13;
const view=(mode='event')=>engine.chronicleShopView(id,mode);
const qty=(type)=>hero.bag.filter(x=>x.type===type).reduce((a,b)=>a+(b.quantity||1),0);
const doOffer=(mode,key,predicate=x=>x.key===key,confirmed=true)=>{const offer=view(mode).rows.find(predicate);assert(offer,mode+' '+key);return engine.chronicleShopCommit(id,mode,offer.key,offer.token,confirmed)};
function dayClaims(){for(const q of balance.heroic.daily_quests){engine.recordDailyProgress(id,q.metric,q.target);assert.equal(engine.claimDailyQuest(id,q.id).eventSeals,2);}}
function weekClaims(){for(const q of balance.weekly_quests.quests){engine.recordWeeklyProgress(id,q.metric,q.target);assert.equal(engine.claimWeeklyQuest(id,q.id).eventSeals,8);}}
const saved=engine.saveSnapshot();assert.equal(view().seals,0);assert.deepEqual(engine.saveSnapshot(),saved,'view does not mint currency or write shop ledger');
assert.throws(()=>doOffer('event','materials'));assert.deepEqual(engine.saveSnapshot(),saved);
assert.throws(()=>engine.claimDailyQuest(id,balance.heroic.daily_quests[0].id));assert.equal(view().seals,0);
dayClaims();weekClaims();assert.equal(view().seals,62);
assert.throws(()=>engine.claimDailyQuest(id,balance.heroic.daily_quests[0].id));assert.equal(view().seals,62);
const alt=engine.createCharacter('Chronicle alt','bishop');const q=balance.heroic.daily_quests[0];engine.recordDailyProgress(alt.id,q.metric,q.target);assert.equal(engine.claimDailyQuest(alt.id,q.id).eventSeals,0,'no alt farm');engine.state.activeCharacterId=id;
for(let days=1;days<=6;days++){time+=86400000;dayClaims();}assert.equal(view().seals,98);
const diamonds=engine.state.account.diamonds,oldCore=qty('craft_material'),oldRefine=qty('refine_stone'),offer=view().rows.find(x=>x.key==='materials');
doOffer('event','materials');assert.equal(qty('craft_material'),oldCore+20);assert.equal(qty('refine_stone'),oldRefine+3);assert.equal(qty('chisel'),1);assert.equal(view().seals,86);assert.throws(()=>engine.chronicleShopCommit(id,'event',offer.key,offer.token));assert.throws(()=>doOffer('event','materials'));
doOffer('event','familiar',x=>x.kind==='familiar');assert.equal(view().seals,22);assert.equal(engine.familiarOffer(id).options.filter(x=>x.unlocked).length,1);assert.equal(engine.familiarChestOffer(id).last,null,'do not replace paid chest receipt');
doOffer('event','title',x=>x.kind==='title');assert.equal(view().seals,0);assert(engine.chronicleActiveTitle());assert.equal(engine.state.account.diamonds,diamonds);assert.equal(view().titles.length,1);
// Restore an in-place cloud save and validate stale purchase rejection, same wallet & inventory.
const reload=engine.saveSnapshot();for(const k of Object.keys(engine.state))delete engine.state[k];Object.assign(engine.state,reload);hero=engine.state.characters.find(x=>x.id===id);assert.equal(view().seals,0);assert.throws(()=>engine.chronicleShopCommit(id,'event',offer.key,offer.token));
// Next weekly rotation; earned ledger preserved while caps reset.
time+=86400000;dayClaims();weekClaims();assert.equal(view().seals,62);doOffer('event','card',x=>x.kind==='card');const unlocked=engine.state.account.unlockedCards;assert(unlocked.some(x=>cards[x]));assert.throws(()=>doOffer('event','card',x=>x.kind==='card'));doOffer('event','relic',x=>x.kind==='relic');assert(hero.relics.length===1);assert.equal(view().seals,18);
// Daily account exchange caps, resource balances, no reverse recipes, no negative values.
hero.bag.push({id:'cqa-core',type:'craft_material',quantity:100});let c0=qty('craft_material'),r0=qty('refine_stone');for(let i=0;i<3;i++)doOffer('exchange','cores');assert.equal(qty('craft_material'),c0-60);assert.equal(qty('refine_stone'),r0+6);assert.throws(()=>doOffer('exchange','cores'));
hero.silver=5000;doOffer('exchange','silver');assert.equal(hero.silver,4000);doOffer('exchange','silver');assert.equal(hero.silver,3000);assert.throws(()=>doOffer('exchange','silver'));
const type=balance.equipment.stone_types[0];hero.bag.push({id:'cqa-stones',type:'enhancement_stone',stoneType:type,level:1,quantity:5});doOffer('exchange','merge',x=>x.kind==='merge');assert(hero.bag.some(x=>x.type==='enhancement_stone'&&x.level===2));assert(!hero.bag.some(x=>x.id==='cqa-stones'));
const equipment=(key,rarity='Эпическая',extra={})=>({id:key,type:'equipment',slot:'weapon',name:'QA '+key,rarity,stats:{attack:10},itemLevel:1,refine:0,sockets:[],...extra});
hero.bag.push(equipment('locked','Обычная',{locked:true}),equipment('refined','Обычная',{refine:1}),equipment('boss','Обычная',{bossLoot:true}),equipment('legendary','Легендарная'));assert(!view('exchange').rows.some(x=>['locked','refined','boss','legendary'].includes(x.itemId)));
for(let i=0;i<5;i++)hero.bag.push(equipment('scrap-'+i));const before=engine.saveSnapshot();assert.throws(()=>doOffer('exchange','scrap:0',x=>x.key==='scrap:scrap-0',false));assert.deepEqual(engine.saveSnapshot(),before);for(let i=0;i<5;i++)doOffer('exchange','scrap:scrap-'+i);assert.equal(view('exchange').dust,40);assert(hero.bag.some(x=>x.id==='locked'));assert(hero.bag.some(x=>x.id==='refined'));
doOffer('exchange','relic',x=>x.kind==='relic');assert.equal(view('exchange').dust,10);assert.throws(()=>doOffer('exchange','card',x=>x.kind==='card'));
// Currency cannot be gained by rewinding the client date; malformed ledger disables the shops without replacing wallet.
const previous=engine.saveSnapshot();time-=86400000;assert(!view().valid);assert.throws(()=>doOffer('exchange','cores'));assert.deepEqual(engine.saveSnapshot(),previous);time+=86400000;
const valid=engine.saveSnapshot();engine.state.account.chronicleShop.seals=999;assert(!view().valid);assert.throws(()=>doOffer('event','materials'));engine.state.account.chronicleShop=valid.account.chronicleShop;
assert.equal(engine.state.account.diamonds,diamonds+balance.weekly_quests.quests.reduce((n,q)=>n+(q.reward.diamonds||0),0));assert.equal(engine.getRelicRecyclingSnapshot(id).dust,0,'echo dust untouched');
console.log('PASS earned-only seals, account-wide claims/caps, rotation, receipt tokens, safe equipment/stone exchange, card/relic/familiar/title delivery, legacy restore, clock and ledger guard');
