'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const repo=process.env.TOWERBOUND_REPO||process.cwd();
const src=fs.readFileSync(path.join(repo,'lira-companion.js'),'utf8');
function harness(stage=1){
 let now=1000000, active={screen:'map',character:{id:'qa-a',classId:'shaman',branch:'nature',currentStage:stage,level:25,hp:100,maxHp:100,kills:0,bossKills:0},battle:null},shown=null,storage=new Map(),socialOpen=false,shopOpen=false,modalOpen=false;
 class D extends Date{static now(){return now}}
 const body={classList:{add(){},remove(){}},appendChild(){}};
 const doc={readyState:'loading',body,querySelector(s){return s.split(',').some(x=>x.trim()==='#socPanel')&&socialOpen?{}:s.split(',').some(x=>x.trim()==='.tb-shop-overlay')&&shopOpen?{}:modalOpen&&s.includes('.tb-polish-backdrop')?{}:null},querySelectorAll(){return[]},addEventListener(){}};
 const ctx={document:doc,console,Date:D,setTimeout(){},setInterval(){},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},addEventListener(){},TowerboundReworkUI:{inspect:()=>active,isTraining:()=>false}};
 ctx.window=ctx;
 vm.createContext(ctx);
 // Use real closure process, persistence and history. Isolate visual rendering
 // only; fake overlay observes the same close/connected contracts.
 const source=src.replace("if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();",
 `window.h={stateFor,process,showManual,markShown,hide,captureMeaningfulChoice,state:()=>data,lines:()=>allStoryLines().concat(relationshipScenes),setShow:f=>{show=f},setOverlay:o=>{overlay=o}};`);
 vm.runInContext(source,ctx);
 const h=ctx.h;assert.ok(h);
 h.setShow(line=>{shown=line;h.setOverlay({isConnected:true,setAttribute(){},classList:{add(){}},style:{setProperty(){}}});});
 h.stateFor(active);
 const allSeen=(except=[])=>{const s=h.state();s.seen=h.lines().map(x=>x.id).filter(id=>!except.includes(id));s.classSeen.shaman=true;s.branchSeen['shaman:nature']=true;};
 return{h,active,storage,allSeen,social(v){socialOpen=v},shop(v){shopOpen=v},modal(v){modalOpen=v},get shown(){return shown},later(){now+=90000},resetShown(){shown=null}};
}
const routeButton=(action,kind='event')=>({getAttribute:()=>action,closest:()=>({dataset:{expeditionNodeType:kind},innerText:'Портал'})});
test('uncommitted captured click must not manufacture a route choice or trigger Lira scene',()=>{
 const f=harness();const before=f.h.state().history.length;
 f.h.captureMeaningfulChoice({target:{closest:()=>routeButton('destroy-portal')}});
 assert.equal(f.h.state().history.length,before);
 assert.ok(!f.h.state().pendingStory.includes('portal_offer'));
});
test('community overlay defers dialogue and preserves pending story for manual opening',()=>{
 const f=harness(1);f.allSeen(['welcome']);f.social(true);
 f.h.process();assert.equal(f.shown,null);assert.ok(f.h.state().pendingStory.includes('welcome'));assert.ok(!f.h.state().seen.includes('welcome'));
 f.h.showManual();assert.equal(f.shown,null);assert.ok(f.h.state().pendingStory.includes('welcome'));
 f.social(false);f.later();f.h.process();assert.equal(f.shown,null);assert.equal(f.h.state().pendingLine?.id,'welcome');f.h.showManual();assert.equal(f.shown?.id,'welcome');
});
test('shop overlay defers dialogue and preserves pending story for manual opening',()=>{
 const f=harness(1);f.allSeen(['welcome']);f.shop(true);
 f.h.process();assert.equal(f.shown,null);assert.ok(f.h.state().pendingStory.includes('welcome'));assert.ok(!f.h.state().seen.includes('welcome'));
 f.h.showManual();assert.equal(f.shown,null);assert.ok(f.h.state().pendingStory.includes('welcome'));
 f.shop(false);f.later();f.h.process();assert.equal(f.shown,null);assert.equal(f.h.state().pendingLine?.id,'welcome');f.h.showManual();assert.equal(f.shown?.id,'welcome');
});
test('first dialogue waits for guide, never interrupts another screen, and opens on request',()=>{
 const f=harness(1);f.allSeen(['welcome']);f.modal(true);f.h.process();assert.equal(f.shown,null);assert.ok(!f.h.state().seen.includes('welcome'));
 f.modal(false);f.active.screen='profile';f.later();f.h.process();assert.equal(f.shown,null);
 f.active.screen='map';f.later();f.h.process();assert.equal(f.shown,null);assert.equal(f.h.state().pendingLine?.id,'welcome');f.h.showManual();assert.equal(f.shown?.id,'welcome');
});
test('manual talk never unlocks a future-floor milestone on floor 1',()=>{
 const f=harness(1);f.allSeen(['deal_offer','memory_offer','trust_confession']);
 f.h.showManual();
 assert.ok(!['mystery','secret','deal_offer','memory_offer','trust_confession'].includes(f.shown?.id));
});
test('dismissed unfinished finale is offered again instead of permanently losing ending',()=>{
 const f=harness(250);f.allSeen(['lira_finale']);f.h.state().trust=12;
 f.h.process();assert.equal(f.h.state().pendingLine?.id,'lira_finale');
 f.h.showManual();assert.equal(f.shown?.id,'lira_finale');
 f.h.hide();f.resetShown();f.later();f.h.process();
 assert.ok(f.h.state().pendingLine?.id==='lira_finale'||f.shown?.id==='lira_finale');
});
test('manual opener scopes pending dialogue to currently active character, including before observer turn',()=>{
 const f=harness(1);f.h.state().pendingLine={id:'private_hero_a',event:'story',text:'private'};
 f.active.character.id='qa-b';f.h.showManual();
 assert.notEqual(f.shown?.id,'private_hero_a');assert.equal(f.h.state().characterId,'qa-b');
});
test('a summary without authoritative prisoner rescue outcome cannot award inferred success',()=>{
 const f=harness(12);f.allSeen(['prisoner_saved','prisoner_lost']);
 f.h.state().rescuePending=true;f.h.state().rescueBossKills=0;f.h.state().lastStage=11;
 f.active.summary={ready:true};f.h.process();
 assert.notEqual(f.h.state().pendingLine?.id,'prisoner_saved');
});
test('authoritative receipt is scoped, ordered, deduplicated and survives hero switch/reload',()=>{
 const f=harness(10);f.allSeen(['route_portal_sealed','route_portal_destroyed','route_treasure_claimed']);
 f.active.character.liraRouteReceipts=[{seq:1,outcome:'portal_sealed',stage:10},{seq:1,outcome:'portal_sealed',stage:10},{seq:2,outcome:'portal_destroy_started',stage:10}];
 const before=f.h.state().trust;f.h.process();
 assert.equal(f.h.state().history.filter(x=>x.type==='route_choice').length,2);
 assert.equal(f.h.state().routeReceiptSeq,2);assert.equal(f.h.state().trust,before);assert.equal(f.h.state().pendingLine?.id,'route_portal_sealed');
 f.h.showManual();assert.match(f.shown.text,/запечатал/);
 f.h.hide();f.h.process();assert.equal(f.h.state().history.filter(x=>x.type==='route_choice').length,2);
 f.active.character.id='qa-b';f.active.character.liraRouteReceipts=[];f.h.stateFor(f.active);
 assert.equal(f.h.state().routeReceiptSeq,0);assert.equal(f.h.state().history.length,0);
 f.active.character.id='qa-a';f.h.stateFor(f.active);f.h.process();
 assert.equal(f.h.state().routeReceiptSeq,2);assert.equal(f.h.state().history.filter(x=>x.type==='route_choice').length,2);
});
test('existing portal destroy start is not a victory dialogue; win generates distinct verified dialogue',()=>{
 const f=harness(10);f.allSeen(['route_portal_destroyed']);
 f.active.character.liraRouteReceipts=[{seq:1,outcome:'portal_destroy_started',stage:10}];f.h.process();
 assert.notEqual(f.h.state().pendingLine?.id,'route_portal_destroyed');
 f.active.character.liraRouteReceipts.push({seq:2,outcome:'portal_destroyed',stage:10});f.later();f.h.process();
 assert.equal(f.h.state().pendingLine.id,'route_portal_destroyed');f.h.showManual();assert.match(f.shown.text,/Страж разлома пал/);
});
function eventFixture(kind,type='event'){
 const node={id:'n',type,eventKind:kind,status:'current',next:['next']},next={id:'next',type:'passage',status:'locked'},map={stage:10,currentNodeId:'n',nodes:[node,next]},c={id:'hero',silver:100,run:{id:'qa-run',expeditionMap:map,playerHp:60}};
 let owner=c,overlay,draws=0,saves=0,awards=0,started=0;
 const newOverlay=()=>({dataset:{expeditionNodeId:'n',expeditionNodeState:'offer'},_eventCharacter:owner,_eventMap:map,_eventRun:owner.run,querySelector(){return null},remove(){if(overlay===this)overlay=null;}});overlay=newOverlay();
 const ctx={console,document:{querySelector:()=>overlay},live:()=>owner,selectedStage:10,screen:"map",battle:null,trainingSession:null,dailyBossSession:null,guildRaid:null,towerFloorSession:null,playSfx(){},rewardVisual(){},captureRewardVisual(){},liraLoot(){},save:()=>{saves++},renderExpeditionMap(){},notify(){},showExpeditionNodeResult(o){o.dataset.expeditionNodeState='result'},engine:{maxHp:()=>100,grantExpeditionReward(){awards++;return{xp:5,silver:0,loot:[]}},setExpeditionEncounter:()=>({stage:10})},gameRandom:()=>{draws++;return .5},beginExpeditionBattle(){started++}};
 ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(repo,'tower-expedition-map.js'),'utf8'),ctx);
 const ui=fs.readFileSync(path.join(repo,'rpg-rework-ui.js'),'utf8'),from=ui.indexOf('function recordLiraRouteReceipt('),to=ui.indexOf('function selectExpeditionNode(',from);
 const completedFrom=ui.indexOf('function completeLivingCurrentNode('),completedTo=ui.indexOf('// Preview selection is presentation-only.',completedFrom);assert.ok(from>=0&&to>from&&completedFrom>=0&&completedTo>completedFrom);vm.runInContext(ui.slice(completedFrom,completedTo)+'\n'+ui.slice(from,to)+';window.eventHooks={recordLiraRouteReceipt,resolveExpeditionNodeAction,completePortalVictoryNode}',ctx);
 const h=ctx.eventHooks,buttonFor=o=>({isConnected:true,closest:()=>o});
 return {c,map,node,next,ctx,h,click:a=>h.resolveExpeditionNodeAction(a,buttonFor(overlay)),clickFrom:(a,o)=>h.resolveExpeditionNodeAction(a,buttonFor(o)),currentOverlay:()=>overlay,replaceOverlay(){overlay=newOverlay()},counts:()=>({draws,saves,awards,started}),ownerChange(){owner={...c,id:'other',run:{...c.run}}}};
}
test('real seal settlement consumes route once, exact prior RNG and silver, accepted receipt only',()=>{
 const f=eventFixture('seal_portal');const stale=f.currentOverlay();f.replaceOverlay();f.clickFrom('seal-portal',stale);
 assert.equal(f.c.silver,100);assert.equal(f.c.liraRouteReceipts,undefined);
 f.click('investigate');assert.equal(f.c.run.playerHp,60);assert.equal(f.node.status,'current');
 f.click('seal-portal');assert.equal(f.c.silver,180);assert.equal(f.node.status,'cleared');assert.equal(f.c.liraRouteReceipts[0].outcome,'portal_sealed');assert.equal(f.counts().draws,1);
 f.click('seal-portal');assert.equal(f.c.silver,180);assert.equal(f.c.liraRouteReceipts.length,1);assert.deepEqual(f.ctx.TowerboundExpeditionMap.availableNodes(f.map).map(n=>n.id),['next']);
});
test('treasure claim vs leave, and stale active hero, use actual map resolver and no artificial loot',()=>{
 const a=eventFixture(null,'treasure');a.click('claim');assert.equal(a.c.liraRouteReceipts[0].outcome,'treasure_claimed');assert.equal(a.counts().awards,1);
 const b=eventFixture(null,'treasure');b.click('leave');assert.equal(b.c.liraRouteReceipts[0].outcome,'treasure_left');assert.equal(b.counts().awards,0);
 const d=eventFixture('destroy_portal');d.ownerChange();d.click('destroy-portal');assert.equal(d.counts().started,0);assert.equal(d.c.liraRouteReceipts,undefined);
});
test('portal guardian initiation and victory are separate receipts; training and repeated completion excluded',()=>{
 const f=eventFixture('destroy_portal');f.click('destroy-portal');assert.equal(f.counts().started,1);assert.equal(f.c.liraRouteReceipts[0].outcome,'portal_destroy_started');assert.equal(f.node.status,'current');
 f.h.completePortalVictoryNode(f.c,f.map);assert.equal(f.node.status,'cleared');assert.equal(f.c.liraRouteReceipts[1].outcome,'portal_destroyed');
 f.h.completePortalVictoryNode(f.c,f.map);assert.equal(f.c.liraRouteReceipts.length,2);
 f.ctx.trainingSession={};assert.equal(f.h.recordLiraRouteReceipt(f.c,f.map,{id:'x'},'portal_left'),false);
});
test('character receipt history bounded and monotonic; exact duplicate ignored',()=>{
 const f=eventFixture('seal_portal');for(let i=0;i<60;i++)assert.equal(f.h.recordLiraRouteReceipt(f.c,f.map,{id:'qa-'+i},'portal_sealed'),true);
 assert.equal(f.c.liraRouteReceipts.length,40);assert.equal(f.c.liraRouteReceipts.at(-1).seq,60);assert.equal(f.h.recordLiraRouteReceipt(f.c,f.map,{id:'qa-59'},'portal_sealed'),false);
});
