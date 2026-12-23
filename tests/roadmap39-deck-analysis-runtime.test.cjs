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
 for(const name of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));vm.runInContext(source.replace(marker,`window.loadoutHooks={deckAction:d=>deckAction({dataset:d}),validate:validateCardDeck,prepare:prepareBattleDeckForNewRun,ensure:ensureCardDecks,profile:()=>{profileTab="skills";return profileScreen()},presets:equipmentPresetsMarkup,click:handleModernClick};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);const c=E.state.characters[0],h=ctx.loadoutHooks;
 const a=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')],b=[...a.slice(0,-1),'assassin_poison_blade'];
 c.cardDecks={active:'a',equipped:'a',list:[{id:'a',name:'Фарм',icon:0,cards:a},{id:'b',name:'Босс',icon:1,cards:b}]};
 assert.ok(h.validate(c,c.cardDecks.list[0]).valid);assert.ok(h.validate(c,c.cardDecks.list[1]).valid);
 return{qa,h,c,E,ctx,root:r,setPrompt:v=>{promptValue=v}};
}
const piles=c=>copy({runDeckIds:c.run.deckCardIds??null,deck:c.deck,hand:c.hand,discard:c.discard,exhaust:c.exhaustPile??[],energy:c.currentEnergy});
function action(f,data){f.h.deckAction(data)}
test('real profile analysis follows selected deck only, no analysis-only gameplay mutation',async()=>{
 const f=await create(),{c,h,E}=f;c.run.active=false;h.prepare(c);c.run.active=true;
 c.cardDecks.list[1].cards=[...Array(5).fill('strike'),...Array(5).fill('dash')];c.unlockedCards=[...new Set([...(c.unlockedCards||[]),'x_barrage'])];
 h.profile();const initial=JSON.stringify(E.state),run=piles(c),html=h.profile();assert.match(html,/data-deck-analysis="a"/);assert.match(html,/data-analysis-damage="5"/);assert.match(html,/data-analysis-block="10"/);assert.match(html,/data-analysis-draw="5"/);assert.equal(JSON.stringify(E.state),initial,'analysis render changed state');
 action(f,{deckPick:'b'});let next=h.profile();assert.match(next,/data-deck-analysis="b"/);assert.match(next,/data-analysis-average="0.5"/);assert.match(next,/data-analysis-block="5"/);assert.equal(c.cardDecks.equipped,'a');
 action(f,{deckAdd:'x_barrage'});next=h.profile();assert.match(next,/data-analysis-damage="6"/);assert.match(next,/data-analysis-average="0.5"/);assert.match(next,/data-cost-bin="X"[^>]*>[^]*?<b>1<\/b>/);assert.deepEqual(piles(c),run);assert.equal(c.cardDecks.list[1].cards.length,10,'saved deck stays untouched');assert.equal(c.cardDecks.drafts.find(x=>x.id==='b').cards.length,11);
 action(f,{deckRemove:'x_barrage'});next=h.profile();assert.match(next,/data-analysis-damage="5"/);assert.equal(c.cardDecks.list[1].cards.length,10);assert.equal(c.cardDecks.drafts.find(x=>x.id==='b').cards.length,10);assert.deepEqual(piles(c),run);assert.equal(c.cardDecks.equipped,'a');
});
