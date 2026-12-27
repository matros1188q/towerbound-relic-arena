'use strict';
// Real UI deck functions + real engine in a disposable VM, not a simulator or user account.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const copy=x=>JSON.parse(JSON.stringify(x)),noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(){let t=1700000000000;const E=createEngine(copy(config),{random:()=>.25,now:()=>t++}),r={...element(),contains:()=>true},fixedMath=Object.create(Math);fixedMath.random=()=>.25;let promptValue=null;
 const document={...element(),body:element(),documentElement:element(),getElementById:k=>k==='tbRpg'?r:null,createElement:()=>element()};
 class FixedDate extends Date{static now(){return 1700000000000}}
 const ctx={console,document,navigator:{},Math:fixedMath,Date:FixedDate,location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,prompt:()=>promptValue,confirm:()=>false,TowerboundDialog:{ask:async(...args)=>args.length>=4?promptValue:false},__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(E),TowerboundRework:E,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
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
function action(f,data){return f.h.deckAction(data)}
test('RED drafting equipped deck cannot invalidate committed next-run deck',async()=>{
 const f=await create(),{c,h}=f,original=copy(c.cardDecks.list[0]);await action(f,{deckRemove:'dash'});
 assert.deepEqual(copy(c.cardDecks.list[0]),original,'saved deck stays intact during draft');
 c.run.active=false;c.run.stage=null;assert.equal(h.prepare(c),true);assert.deepEqual(copy(c.run.deckCardIds),original.cards);
});
test('RED draft save validates 15 cards; save is distinct from application, cancel discards only pending changes',async()=>{
 const f=await create(),{c,h}=f,original=copy(c.cardDecks.list[0]);await action(f,{deckRemove:'dash'});await action(f,{deckSave:'a'});assert.deepEqual(copy(c.cardDecks.list[0]),original);
 await action(f,{deckAdd:'assassin_poison_blade'});await action(f,{deckSave:'a'});const saved=copy(c.cardDecks.list[0]);assert.equal(saved.cards.at(-1),'assassin_poison_blade');
 c.run.active=false;c.run.stage=null;assert.equal(h.prepare(c),true);assert.deepEqual(copy(c.run.deckCardIds),original.cards,'save never silently applies new version');
 await action(f,{deckReset:'1'});await action(f,{deckCancel:'a'});assert.deepEqual(copy(c.cardDecks.list[0]),saved);
 await action(f,{deckEquip:'a'});c.run.active=false;c.run.stage=null;assert.equal(h.prepare(c),true);assert.deepEqual(copy(c.run.deckCardIds),saved.cards);
});
test('RED per-deck drafts survive serialization and switching without aliasing, explicit cancellation',async()=>{
 const f=await create(),{c,h}=f,original=copy(c.cardDecks.list);await action(f,{deckRemove:'dash'});await action(f,{deckPick:'b'});f.setPrompt('Новый босс');await action(f,{deckRename:'1'});
 const persisted=copy(c.cardDecks);c.cardDecks=persisted;h.ensure(c);assert.deepEqual(copy(c.cardDecks.list),original);
 await action(f,{deckPick:'a'});await action(f,{deckAdd:'assassin_bleed'});await action(f,{deckSave:'a'});assert.equal(c.cardDecks.list[0].cards.at(-1),'assassin_bleed','draft card removal survives reload');
 await action(f,{deckPick:'b'});await action(f,{deckSave:'b'});assert.equal(c.cardDecks.list[1].name,'Новый босс','independent rename survives reload');
 await action(f,{deckReset:'1'});await action(f,{deckCancel:'b'});assert.equal(c.cardDecks.list[1].cards.length,15);
});
test('baseline active run card piles remain immutable while editing, saving, applying future selection',async()=>{
 const f=await create(),{c,h}=f;c.run.active=false;h.prepare(c);c.run.active=true;c.hand=c.deck.splice(0,3);c.discard=c.deck.splice(0,2);c.exhaustPile=c.deck.splice(0,1);c.currentEnergy=1;const before=piles(c);
 await action(f,{deckPick:'b'});await action(f,{deckRemove:'dash'});await action(f,{deckAdd:'assassin_bleed'});await action(f,{deckSave:'b'});await action(f,{deckEquip:'b'});assert.deepEqual(piles(c),before);assert.equal(h.prepare(c),true);assert.deepEqual(piles(c),before);
});
test('RED preset links committed saved deck, never an unfinished draft',async()=>{
 const f=await create(),{c,E}=f;const preset=E.saveEquipmentPreset(c.id,'Набор',{deckId:'b'});await action(f,{deckPick:'b'});await action(f,{deckRemove:'dash'});
 assert.equal(E.getEquipmentPresets(c.id).find(x=>x.id===preset.id).canApply,true);E.applyEquipmentPreset(c.id,preset.id);assert.equal(c.cardDecks.equipped,'b');
});
test('legacy migration is one-time, applied snapshot detached and exact after save/reload; stale/foreign save rejected',async()=>{
 const f=await create(),{c,h,E}=f;h.ensure(c);const applied=copy(c.cardDecks.equippedSnapshot);assert.deepEqual(applied.cards,c.cardDecks.list[0].cards);assert.notEqual(c.cardDecks.equippedSnapshot.cards,c.cardDecks.list[0].cards);
 await action(f,{deckRemove:'dash'});await action(f,{deckAdd:'assassin_poison_blade'});const pending=copy(c.cardDecks);
 await action(f,{deckSave:'a',deckOwner:'foreign'});await action(f,{deckSave:'b'});assert.deepEqual(copy(c.cardDecks),pending);
 await action(f,{deckSave:'a',deckOwner:c.id,deckTarget:'a'});assert.deepEqual(copy(c.cardDecks.equippedSnapshot),applied);
 const copied=createEngine(copy(config),{state:copy(E.state),random:()=>.25});assert.deepEqual(copy(copied.equippedSavedDeck(c.id)),applied);
 c.cardDecks.equippedSnapshot=null;c.run.active=false;assert.equal(h.prepare(c),false,'malformed new snapshot cannot silently replace selected version');await action(f,{deckEquip:'a'});assert.equal(h.prepare(c),true);
});
test('linked preset applies newly saved version only on explicit preset apply, keeps current active run',async()=>{
 const f=await create(),{c,h,E}=f;c.run.active=false;h.prepare(c);c.run.active=true;const original=piles(c),p=E.saveEquipmentPreset(c.id,'Фарм',{deckId:'a'});assert.equal(E.getEquipmentPresets(c.id).find(x=>x.id===p.id).current,true);
 await action(f,{deckRemove:'dash'});await action(f,{deckAdd:'assassin_poison_blade'});await action(f,{deckSave:'a'});assert.equal(E.getEquipmentPresets(c.id).find(x=>x.id===p.id).current,false);
 E.applyEquipmentPreset(c.id,p.id);assert.equal(E.getEquipmentPresets(c.id).find(x=>x.id===p.id).current,true);assert.equal(c.cardDecks.equippedSnapshot.cards.at(-1),'assassin_poison_blade');assert.deepEqual(piles(c),original);
});
