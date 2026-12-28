'use strict';
// Real UI deck functions + real engine in a disposable VM, not a simulator or user account.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||path.join(__dirname,".."),read=n=>fs.readFileSync(path.join(root,n),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const copy=x=>JSON.parse(JSON.stringify(x)),noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(){let t=1700000000000;const E=createEngine(copy(config),{random:()=>.25,now:()=>t++}),r={...element(),contains:()=>true},fixedMath=Object.create(Math);fixedMath.random=()=>.25;let promptValue=null;
 const document={...element(),body:element(),documentElement:element(),getElementById:k=>k==='tbRpg'?r:null,createElement:()=>element()};
 class FixedDate extends Date{static now(){return 1700000000000}}
 const ctx={console,document,navigator:{},Math:fixedMath,Date:FixedDate,location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,prompt:()=>promptValue,confirm:()=>false,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(E),TowerboundRework:E,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','deck-pair-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));vm.runInContext(source.replace(marker,`window.loadoutHooks={deckAction:d=>deckAction({dataset:d}),validate:validateCardDeck,prepare:prepareBattleDeckForNewRun,ensure:ensureCardDecks,profile:()=>{profileTab="skills";return profileScreen()},model:()=>deckSearchModel(live(),readDeckSearchActive(live())),modal:(id)=>{deckView="all";deckSelectedCard=id;deckModalOpen=true;return profileScreen()},view:()=>{deckView="all";},presets:equipmentPresetsMarkup,click:handleModernClick};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Артур','duelist');qa.prepareSpecialization('sword_shield',25);const c=E.state.characters[0],h=ctx.loadoutHooks;
 const a=['duelist_parry','gear_power_surge',...Array(4).fill('strike'),...Array(4).fill('defend'),...Array(5).fill('dash')],b=[...Array(5).fill('strike'),...Array(5).fill('dash'),...Array(5).fill('defend')];c.unlockedCards=[...new Set([...(c.unlockedCards||[]),'duelist_riposte','duelist_parry','gear_power_surge'])];E.state.account.unlockedCards=[...new Set([...(E.state.account.unlockedCards||[]),'duelist_riposte','duelist_parry','gear_power_surge'])];
 c.cardDecks={active:'a',equipped:'a',list:[{id:'a',name:'Фарм',icon:0,cards:a},{id:'b',name:'Босс',icon:1,cards:b}]};
 assert.ok(h.validate(c,c.cardDecks.list[0]).valid);assert.ok(h.validate(c,c.cardDecks.list[1]).valid);
 return{qa,h,c,E,ctx,root:r,setPrompt:v=>{promptValue=v}};
}
const piles=c=>copy({runDeckIds:c.run.deckCardIds??null,deck:c.deck,hand:c.hand,discard:c.discard,exhaust:c.exhaustPile??[],energy:c.currentEnergy});
function action(f,data){f.h.deckAction(data)}
test('Actual live profile UI/card selection/modal, draft, source removal, deck change, no state writes when inspecting',async()=>{
 const f=await create(),{c,h,E}=f;c.run.active=false;h.prepare(c);c.run.active=true;
 // A 15-card valid saved deck; begin a draft with room by removing one ordinary card first.
 await action(f,{deckRemove:'dash'});h.view();h.profile();let before=JSON.stringify(E.state),run=piles(c);
 let model=h.model();const info=model.synergyById.duelist_riposte;
 assert.equal(info.pairs.filter(p=>p.sourceId==='duelist_parry').length,1);assert.equal(info.pairs.filter(p=>p.sourceId==='gear_power_surge').length,1);assert.ok(info.categories.length>=3);
 let markup=h.modal('duelist_riposte');assert.match(markup,/data-pair-source="duelist_parry"/);assert.match(markup,/data-pair-source="gear_power_surge"/);assert.match(markup,/Комбинация с картой/);assert.match(markup,/data-deck-add="duelist_riposte"/);assert.match(markup,/tb-dkx-close/);assert.match(markup,/tb-dk-pair-legend/);
 assert.equal(JSON.stringify(E.state),before,'guide should be read-only');
 await action(f,{deckAdd:'duelist_riposte'});markup=h.profile();assert.equal(c.cardDecks.drafts.find(x=>x.id==='a').cards.length,15);assert.deepEqual(piles(c),run);assert.equal(c.cardDecks.list[0].cards.includes('duelist_riposte'),false);
 await action(f,{deckRemove:'duelist_riposte'});await action(f,{deckRemove:'gear_power_surge'});model=h.model();assert.equal(model.synergyById.duelist_riposte.pairs.some(p=>p.sourceId==='gear_power_surge'),false);assert.equal(model.synergyById.duelist_riposte.pairs.some(p=>p.sourceId==='duelist_parry'),true);
 await action(f,{deckPick:'b'});h.view();markup=h.modal('duelist_riposte');assert.ok(!markup.includes('data-pair-source="duelist_parry"'));assert.ok(!markup.includes('data-pair-source="gear_power_surge"'));assert.deepEqual(piles(c),run);assert.equal(c.cardDecks.equipped,'a');
});
