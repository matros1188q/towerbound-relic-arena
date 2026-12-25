'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(process.env.TB_TRAINING_UI&&name==='rpg-rework-ui.js'?process.env.TB_TRAINING_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const calls={save:0,queue:0,publish:0,storage:0,flush:0},listeners={},local=new Map(),timers=[];let loaded=null;
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>{calls.storage++;local.set(k,v)}},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(name,fn)=>{(listeners[name]??=[]).push(fn)},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:()=>calls.save++,load:()=>loaded},TowerboundCloud:{signedIn:true,queueSave:()=>calls.queue++,flushSave:()=>calls.flush++},TowerboundOnline:{queuePublish:()=>calls.publish++}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,engine:()=>engine,start:startTraining,finish:finishTraining,kill:finishCurrentEnemy,death:endFromDamage,save,play:playCard,flush:flushPendingCardAction,profile:openProfileTab,damage:damagePlayerHp,tactical:startTactical,plan:fixedChallengePlan,week:tacticalWeek,records:tacticalRecords,end:endPlayerTurn,render:render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;ctx.depthHooks.profile('skills');
 return {qa,c,engine,h:ctx.depthHooks,ctx,calls,listeners,local,timers,setLoad:value=>{loaded=value}};
}
(async()=>{
 const {qa,c,engine,h,ctx,listeners,local}=await create();
 const original=JSON.stringify(engine.state);
 assert.equal(h.week(Date.parse('2026-12-27T23:59:00Z')),'2026-12-21');
 assert.equal(h.week(Date.parse('2026-12-28T00:00:00Z')),'2026-12-28');
 assert.equal(h.plan('weekly','2026-12-21').seed,h.plan('weekly','2026-12-21').seed);
 assert.notEqual(h.plan('weekly','2026-12-21').seed,h.plan('weekly','2026-12-28').seed);
 const hero=()=>h.engine().state.characters[0], snapshot=()=>JSON.stringify({name:hero().name,level:hero().level,gear:hero().gear,hand:hero().hand.map(x=>x.id),deck:hero().deck.map(x=>x.id),hp:hero().run.playerHp,enemy:h.state().enemies.map(x=>[x.name,x.hp,x.role]),stats:h.state().enemyStats});
 assert.equal(h.tactical('weekly'),true);
 assert.equal(hero().classId,'assassin');assert.equal(hero().level,1);assert.equal(hero().bag.length,0);assert.equal(hero().gear.filter(Boolean).length,0);
 const fixed=snapshot();assert.equal(h.tactical('weekly'),false);
 h.finish('abort');assert.equal(JSON.stringify(engine.state),original);
 assert.equal(h.tactical('weekly'),true);assert.equal(snapshot(),fixed,'same seeded hand, stats, enemy');
 h.finish('abort');assert.equal(JSON.stringify(engine.state),original);
 assert.equal(h.tactical('puzzle-1'),true);
 console.log('puzzle1',hero().hand.map(x=>[x.id,x.cost]),h.state().enemy.hp);
 const play=id=>{const i=hero().hand.findIndex(x=>x.id===id);assert.ok(i>=0,id);qa.playCard(i);};
 for(const id of ['assassin_poison_blade','assassin_bleed','precise_shot']){if(h.state()){play(id);console.log(id,h.state()?.enemy?.hp);}}
 if(h.state()) {h.end(); console.log('end',h.state()?.enemy?.hp);}
 assert.equal(h.state(),null,'real card resolver wins puzzle one');
 assert.equal(JSON.stringify(engine.state),original);assert.ok(h.records()['puzzle-1']?.score);
 assert.equal(h.tactical('puzzle-1'),true);h.end();assert.equal(h.state(),null,'timeout ends failed puzzle');
 assert.equal(JSON.stringify(engine.state),original);
 assert.equal(h.tactical('puzzle-2'),true);console.log('puzzle2',hero().hand.map(x=>x.id),h.state().enemy.hp);
 for(const id of ['dash','assassin_shadow','strike'])if(h.state())play(id);
 if(h.state())h.end();
 console.log('second hand',hero().hand.map(x=>x.id),h.state()?.enemy?.hp);
 if(h.state()) for(const id of ['precise_shot','strike','strike'])if(h.state()&&hero().hand.some(x=>x.id===id))play(id);
 if(h.state())h.end();
 assert.equal(h.state(),null);assert.ok(h.records()['puzzle-2']?.score);
 assert.equal(JSON.stringify(engine.state),original);
 assert.equal(h.tactical('weekly'),true);
 function weeklyWin(){for(let turn=0;turn<6&&h.state();turn++){
  for(let n=0;n<12&&h.state();n++){const c=hero(),index=c.hand.findIndex(x=>x.cost===0);if(index<0)break;qa.playCard(index);}
  for(let n=0;n<8&&h.state();n++){const c=hero(),index=c.hand.findIndex(x=>x.type==='attack'&&x.cost<=c.currentEnergy);if(index<0)break;qa.playCard(index);}
  if(h.state())h.end();
 }}
 weeklyWin();assert.equal(h.state(),null);const recordKey='weekly:'+h.week(),score=h.records()[recordKey]?.score;assert.ok(score>0,'weekly actual win recorded');
 assert.equal(h.tactical('weekly'),true);weeklyWin();assert.equal(h.records()[recordKey].score,score,'same inputs produce equal score');
 assert.equal(JSON.stringify(engine.state),original);
 assert.equal(h.tactical('weekly'),true);for(const fn of listeners.pagehide||[])fn({persisted:true});assert.equal(h.state(),null);assert.equal(JSON.stringify(engine.state),original);
 console.log('Weekly/puzzles seeded isolation, real cards, timeouts, records, restore passed');
})().catch(error=>{console.error(error);process.exitCode=1});
