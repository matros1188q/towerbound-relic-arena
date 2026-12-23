'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(name==='rpg-rework-ui.js'&&process.env.TB_TEST_UI?process.env.TB_TEST_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,focus:noop,hasAttribute:()=>false,removeAttribute:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,snapshot=null){
 let low=false,n=0;const overlays=[],listeners={},timeouts=[],r=element(),body={...element(),appendChild:el=>overlays.push(el)},engine=createEngine(structuredClone(balance),{random:()=>low?.0001+(++n%500)/100000:.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:(fn)=>{timeouts.push(fn);return timeouts.length;},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(type,fn)=>{listeners[type]=fn},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>snapshot?structuredClone(snapshot):null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,play:playCard,flush:flushPendingCardAction,load:loadBattleEnemy,render,accept:acceptCardChoice,cancel:cancelCardChoice,resumeSaved:()=>{screen="battle";render();},pause:pauseForFocusLoss,resume:resumeAfterFocusLoss};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 if(snapshot)return {qa,c:engine.state.characters[0],engine,h:ctx.depthHooks,listeners,timeouts};
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 return {qa,c,engine,h:ctx.depthHooks,listeners,timeouts,overlays,low:v=>{low=v;n=0;}};
}



(async()=>{
 for(const [rarity,stage,expected] of [['rare',22,'Редкая'],['legendary',151,'Легендарная']]){
  const {qa,c,engine,h,overlays,low}=await create('assassin','bleed');
  c.progress.highestEver=rarity==='legendary'?stage:stage-1;c.progress.currentStage=stage;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;
  engine.beginStage(c.id,stage);engine.setExpeditionEncounter(c.id,rarity==='legendary'?'elite':'normal',true,false);
  qa.startStage(stage);const b=h.state();assert.ok(b,'actual arena present');
  for(const e of b.enemies){e.hp=1;e.shield=0;}
  h.load(b.enemies[0].index);c.hand=[{...structuredClone(qa.cardDatabase().strike),instanceId:'reward-hit'}];c.currentEnergy=3;h.render();
  if(rarity==='legendary')low(true);
  const xp=c.xp,before=new Set([...c.bag,...c.gear.filter(Boolean)].map(x=>x.id));
  assert.ok(h.play(0));h.flush();
  const loot=[...c.bag,...c.gear.filter(Boolean)].find(x=>x.rarity===expected&&x.type==='equipment'&&!before.has(x.id));
  assert.ok(loot,'actual engine '+rarity+' award');
  const overlay=overlays.findLast(x=>x.className==='tb-victory-overlay');assert.ok(overlay,'actual victory screen');
  assert.match(overlay.innerHTML,new RegExp('data-v210-loot-rarity="'+rarity+'"'));
  assert.match(overlay.innerHTML,/data-v210-xp="true"/);assert.ok(c.xp>xp);if(rarity==='legendary')assert.ok((overlay.innerHTML.match(/data-v210-loot-rarity=/g)||[]).length>=2,'actual multi-row loot receipt');
  assert.match(overlay.innerHTML,new RegExp('ОПЫТ</small><b>\\+'+(c.xp-xp)+'</b>'));
  console.log('actual',rarity,'loot and XP verified',c.xp-xp);
 }
})().catch(err=>{console.error(err);process.exitCode=1});
