'use strict';
// Real UI code + actual engine, isolated synthetic hero. No production state.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const copy=x=>JSON.parse(JSON.stringify(x)),noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId='duelist'){
 let seed=4,t=1700000000000;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const E=createEngine(copy(config),{random:rand,now:()=>t++}),r={...element(),contains:()=>true},fixedMath=Object.create(Math);fixedMath.random=rand;
 const document={...element(),body:element(),documentElement:element(),getElementById:k=>k==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},Math:fixedMath,location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(E),TowerboundRework:E,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.auditHooks={defaults:defaultDeckIds,validate:validateCardDeck,prepare:prepareBattleDeckForNewRun,ensure:ensureCardDecks,instance:createCardInstance,reward:rewardInstance,reset:resetCardBattle,collect:collectDeckCards,quick:typeof applyQuickDeck==="function"?applyQuickDeck:null,canRemove:typeof canRemoveRunCard==="function"?canRemoveRunCard:null,remove:typeof removeRunCard==="function"?removeRunCard:null,type:typeof displayCardType==="function"?displayCardType:null,desc:typeof cardDescriptionWithTraits==="function"?cardDescriptionWithTraits:null,rarity:typeof cardRarityLabel==="function"?cardRarityLabel:null};boot();`),ctx);
 await new Promise(setImmediate);ctx.TowerboundBalanceQA.createCharacter('Аудит',classId);return{E,ctx,c:E.state.characters[0],h:ctx.auditHooks};
}
test('all seven classes have a ready valid 15-card deck and quick selection',async()=>{
 for(const classId of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
  const {h,c}=await create(classId),d=h.ensure(c),deck=d.list[0];
  assert.equal(deck.cards.length,15,classId);assert.ok(h.validate(c,deck).valid,classId);
  assert.ok(deck.cards.some(id=>id.startsWith(classId+'_')),classId+' must retain own starter cards');
  assert.equal(h.quick(c),true);assert.equal(h.prepare(c),true);
  assert.deepEqual(copy(c.run.deckCardIds),copy(deck.cards));assert.equal(c.deck.length,15);
 }
});
test('quick selection preserves saved invalid legacy deck and never overwrites existing applied snapshot',async()=>{
 const {h,c,E}=await create();assert.equal(typeof h.quick,'function');
 const legacy=h.defaults('duelist').slice(0,10),prior={id:'old',name:'Ручная сборка',icon:2,cards:legacy},already={id:'existing',name:'Моя колода',icon:3,cards:h.defaults('duelist')};
 c.cardDecks={active:'old',equipped:null,list:[prior]};assert.equal(h.quick(c),true);assert.deepEqual(copy(c.cardDecks.list[0]),copy(prior));assert.equal(c.cardDecks.list.length,2);
 c.cardDecks={active:'existing',equipped:'existing',list:[already]};h.ensure(c);const before=copy(c.cardDecks);assert.equal(h.quick(c),true);assert.deepEqual(copy(c.cardDecks),before);
 c.cardDecks={active:'old',equipped:null,list:Array.from({length:5},(_,i)=>({...prior,id:'old'+i,name:'Сборка '+i}))};const same=copy(c.cardDecks.list);assert.equal(h.quick(c),false);assert.deepEqual(copy(c.cardDecks.list),same);
});
test('new encounter strips battle generated and saboteur statuses from all piles; keeps rewards, permanent curse and equipment',async()=>{
 const {h,c,E}=await create();const ids=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'x',equipped:'x',list:[{id:'x',name:'Тест',cards:ids}]};h.ensure(c);assert.equal(h.prepare(c),true);
 const reward=h.reward(h.instance('duelist_riposte'),'reward:gift'),curse=h.reward(h.instance('curse_wound'),'reward:curse'),equipment={...h.instance('gear_sword_cleave'),sourceType:'equipment',sourceItemId:'gear-1'},generated={...h.instance('strike'),battleGenerated:true},jammed={...h.instance('curse_wound'),sabotageSource:'raven'},slime={...h.instance('status_slime'),battleGenerated:true},auto={...h.instance('strike'),autoTemporary:true};
 c.deck.push(reward,curse,equipment,generated);c.hand.push(jammed);c.discard.push(slime);c.exhaustPile.push(auto);
 h.reset(c);assert.equal(c.deck.length,18);assert.ok([reward,curse,equipment].every(x=>c.deck.includes(x)));assert.ok(![generated,jammed,slime,auto].some(x=>c.deck.includes(x)));assert.equal(c.hand.length+c.discard.length+c.exhaustPile.length,0);
});
test('only surplus run cards and permanent curses can be removed; starter and equipment remain safe',async()=>{
 const {h,c}=await create();assert.equal(typeof h.canRemove,'function');h.quick(c);h.prepare(c);
 const base=c.deck.find(x=>x.id==='strike'),curse=h.reward(h.instance('curse_wound'),'dark:curse'),extra=h.reward(h.instance('duelist_riposte'),'bonus:gift'),gear={...h.instance('gear_sword_cleave'),sourceType:'equipment',sourceItemId:'g'};
 c.deck.push(curse,extra,gear);
 const e=x=>h.collect(c).find(row=>row.card===x);
 assert.equal(h.canRemove(c,e(base)),false);assert.equal(h.canRemove(c,e(gear)),false);
 assert.equal(h.canRemove(c,e(curse)),true);assert.equal(h.canRemove(c,e(extra)),true);
 assert.equal(h.remove(c,e(curse)),true);assert.equal(h.remove(c,e(extra)),true);assert.equal(h.remove(c,e(base)),false);
 h.reset(c);assert.equal(c.deck.length,16);assert.ok(c.deck.includes(gear));assert.ok(!c.deck.includes(curse));assert.ok(!c.deck.includes(extra));
});
test('readable localised card facts never duplicate traits and effect-only heal/buffs are not attacks',async()=>{
 const {h}=await create();assert.equal(typeof h.type,'function');
 assert.equal(h.type({type:'attack',effects:{heal:7,block:6}}),'defense');
 assert.equal(h.type({type:'attack',effects:{heal:7}}),'skill');
 assert.equal(h.type({type:'attack',effects:{buffHand:{damage:2}}}),'skill');
 assert.equal(h.type({type:'skill',effects:{damagePerEnergy:5}}),'attack');
 assert.equal(h.type({type:'attack',effects:{poison:5}}),'skill');
 assert.equal(h.desc({description:'Лечение 2 · Истощение · Истощение',exhaust:true}),'Лечение 2 · Истощение');
 assert.equal(h.rarity({rarity:'common'}),'Обычная');
 assert.equal(h.rarity({rarity:'rare'}),'Редкая');
});
