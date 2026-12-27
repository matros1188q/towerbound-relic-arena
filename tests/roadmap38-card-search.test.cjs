'use strict';
// Real catalog and active deck profile in a disposable UI VM. No source edits.
// Prospective pure API: filterDeckCards(hero, cards, owned, options).
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const copy=x=>JSON.parse(JSON.stringify(x)),noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(){
 let t=1700000000000;const E=createEngine(copy(config),{random:()=>.25,now:()=>t++}),r={...element(),contains:()=>true},fixedMath=Object.create(Math);fixedMath.random=()=>.25;
 const document={...element(),body:element(),documentElement:element(),getElementById:k=>k==='tbRpg'?r:null,createElement:()=>element()};
 class FixedDate extends Date{static now(){return 1700000000000}}
 const ctx={console,document,navigator:{},Math:fixedMath,Date:FixedDate,location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,prompt:()=>null,confirm:()=>false,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(E),TowerboundRework:E,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['locale-core','aaa-card-locale-en','tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.searchHooks={catalog:()=>CARD_DATABASE,filter:(c,cards,owned,opt)=>typeof filterDeckCards==='function'?filterDeckCards(c,cards,owned,opt):null,profile:()=>{profileTab="skills";return profileScreen()},select:id=>{deckSelectedCard=id},view:v=>{deckView=v},ensure:ensureCardDecks};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=E.state.characters[0],h=ctx.searchHooks;h.ensure(c);const catalog=Object.values(h.catalog());
 return {E,c,h,catalog,ctx,qa};
}
function ids(result){assert.ok(Array.isArray(result),'real filter API absent');return Array.from(result,x=>x.id);}
const inScope=(c,card)=>![card.classId,card.class_id].some(v=>v&&v!=='common'&&v!==c.classId);
const options={view:'all',type:'all',cost:'all',effect:'all',branch:'all',availability:'all',query:'',sort:'rarity'};
test('baseline real catalog contains mixed branch attack, defense, skill, X and actual status effects',async()=>{
 const {catalog,c}=await create(),pool=catalog.filter(card=>inScope(c,card));
 assert.ok(catalog.length>=462);assert.ok(pool.some(x=>x.costX||x.isXCost));assert.ok(pool.some(x=>x.effects?.poison>0));assert.ok(pool.some(x=>x.branchId==='bleed'));assert.ok(pool.some(x=>x.branchId==='poison'));
});
test('real collection exposes name search, actual effect, cost, branch and availability controls',async()=>{
 const {h}=await create();h.view('all');const markup=h.profile();
 for(const pattern of [/id="tbDeckSearch"/,/data-deck-effect/,/data-deck-cost/,/data-deck-branch/,/data-deck-availability/])assert.match(markup,pattern);
});
test('pure collection filter retains all same-class branches and common cards; rejects foreign alias',async()=>{
 const {h,c,catalog,E}=await create(),owned=new Set(catalog.map(x=>x.id)),before=JSON.stringify(E.state);
 const cards=[...catalog,{id:'bad-alias',name:'Foreign',classId:'common',class_id:'bishop',effects:{},type:'skill',cost:0}];
 const all=ids(h.filter(c,cards,owned,options));assert.equal(all.length,catalog.filter(card=>inScope(c,card)).length);assert.ok(!all.includes('bad-alias'));
 const matching=ids(h.filter(c,cards,owned,{...options,branch:'current'}));assert.ok(matching.length<all.length);
 assert.ok(matching.every(id=>{const x=h.catalog()[id];return (!x.branchId||x.branchId===c.branch)}));
 assert.equal(JSON.stringify(E.state),before,'filter does not unlock cards or alter deck/hero');
});
test('actual positive status and X filters have exact semantics, not fuzzy description matching',async()=>{
 const {h,c,catalog}=await create(),owned=new Set(catalog.map(x=>x.id));
 const poison=ids(h.filter(c,catalog,owned,{...options,effect:'poison'}));const expected=catalog.filter(x=>inScope(c,x)&&Number(x.effects?.poison)>0).map(x=>x.id).sort();
 assert.deepEqual(poison.sort(),expected);assert.ok(poison.length);
 const x=ids(h.filter(c,catalog,owned,{...options,cost:'x'}));assert.deepEqual(x.sort(),catalog.filter(z=>inScope(c,z)&&(z.costX||z.isXCost)).map(z=>z.id).sort());
 const zero=ids(h.filter(c,catalog,owned,{...options,cost:'0'}));assert.deepEqual(zero.sort(),catalog.filter(z=>inScope(c,z)&&!z.costX&&!z.isXCost&&Number(z.cost)===0).map(z=>z.id).sort());
 const compound=ids(h.filter(c,catalog,owned,{...options,type:'attack',cost:'1',effect:'poison',branch:'current'}));
 assert.ok(compound.includes('assassin_poison_mastery'),'direct damage skill shown as Attack must be found in the Attack group');assert.ok(compound.every(id=>{const x=h.catalog()[id];return ['damage','damageAll','damagePerEnergy','damagePerPoison','damagePerBleed','damageMissingHp','damagePerCardPlayed'].some(k=>Number(x.effects?.[k])>0)&&x.cost===1&&x.effects.poison>0&&(!x.branchId||x.branchId===c.branch)}));
});
test('Russian name/description search is case/ё/whitespace insensitive and no locked card text leak',async()=>{
 const {h,c,catalog}=await create(),card=catalog.find(x=>inScope(c,x)&&/ё/i.test(x.name))||catalog.find(x=>inScope(c,x)&&x.name.includes(' ')),token=card.name.trim().split(/\s+/)[0],q='  '+token.toUpperCase().replace(/Ё/g,'Е')+'  ';
 const owned=new Set([card.id]);assert.ok(ids(h.filter(c,catalog,owned,{...options,query:q})).includes(card.id));
 assert.ok(!ids(h.filter(c,catalog,new Set(),{...options,query:q})).includes(card.id),'unknown title never queryable');
 assert.deepEqual(ids(h.filter(c,catalog,new Set(),{...options,effect:'poison'})),[],'unopened effects not disclosed by filtering');
 assert.ok(ids(h.filter(c,catalog,new Set(),{...options,availability:'locked'})).length>0,'unopened collection is still browsable');
});
test('deck scope keeps unique existing tile IDs, no sorting mutates canonical/input arrays',async()=>{
 const {h,c,catalog,E}=await create(),deck=c.cardDecks.list[0],owned=new Set(catalog.map(x=>x.id));deck.cards=['strike','strike','defend','dash'];
 const before=JSON.stringify(E.state),order=catalog.map(x=>x.id);
 const result=ids(h.filter(c,catalog,owned,{...options,view:'deck',inDeck:deck.cards,sort:'name'}));assert.deepEqual(result.slice().sort(),['dash','defend','strike']);
 assert.equal(JSON.stringify(E.state),before);assert.deepEqual(catalog.map(x=>x.id),order);
 const second=ids(h.filter(c,catalog,owned,{...options,view:'deck',inDeck:deck.cards,sort:'name'}));assert.deepEqual(result,second);
});
test('stale foreign selected card cannot appear as detail outside currently visible filtered pool',async()=>{
 const {h,c,E,catalog}=await create(),foreign=catalog.find(x=>x.classId==='bishop');
 E.state.account.unlockedCards=[...(E.state.account.unlockedCards||[]),foreign.id];h.view('all');h.select(foreign.id);const markup=h.profile();
 assert.ok(!markup.includes('data-deck-add="'+foreign.id+'"'),'previous hero selection must not surface a foreign card in current hero');
});

test('English collection search matches displayed translations, retains Russian aliases and never discloses locked cards',async()=>{
 const {h,c,catalog,ctx}=await create();ctx.TowerboundLocale.setLanguage('en');const owned=new Set(['strike','defend','dash']);
 assert.equal(ctx.TowerboundLocale.card(h.catalog().strike).name,'Strike');
 assert.ok(ids(h.filter(c,catalog,owned,{...options,query:'strike'})).includes('strike'));
 assert.ok(ids(h.filter(c,catalog,owned,{...options,query:'deal 6 damage'})).includes('strike'));
 assert.ok(ids(h.filter(c,catalog,owned,{...options,query:'удар'})).includes('strike'));
 assert.ok(!ids(h.filter(c,catalog,new Set(),{...options,query:'strike'})).includes('strike'));
 assert.deepEqual(ids(h.filter(c,catalog,owned,{...options,view:'deck',inDeck:['strike','defend','dash'],sort:'name'})),['dash','defend','strike']);
});
