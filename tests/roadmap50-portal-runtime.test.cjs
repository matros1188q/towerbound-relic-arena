'use strict';
// Desired bounded #50: isolated temporary portal echo (existing expedition portal node).
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{},copy=x=>JSON.parse(JSON.stringify(x));
function element(){return{style:{setProperty:noop,removeProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false},remove:noop};}
async function fixture(kind='seal_portal'){
 const r=element(),body=element(),engine=createEngine(copy(balance),{random:()=>.25}),mounted=[];body.appendChild=el=>{el.isConnected=true;mounted.push(el);};
 const find=selector=>selector.startsWith('.')?mounted.find(el=>el.isConnected&&String(el.className||'').split(' ').includes(selector.slice(1)))||null:null;
 const document={...element(),body,documentElement:element(),querySelector:find,getElementById:key=>key==='tbRpg'?r:null,createElement:()=>{const el=element();el.remove=()=>{el.isConnected=false;};return el;}};
 const calls={save:0,queue:0,publish:0,flush:0,storage:0},listeners={},local=new Map(),timers=[];
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>{local.set(k,v);calls.storage++}},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(name,fn)=>{(listeners[name]??=[]).push(fn)},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:()=>calls.save++,load:()=>null},TowerboundCloud:{signedIn:true,queueSave:()=>calls.queue++,flushSave:()=>calls.flush++},TowerboundOnline:{queuePublish:()=>calls.publish++}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',`window.portalHooks={state:()=>battle,engine:()=>engine,session:()=>trainingSession,save,kill:finishCurrentEnemy,death:endFromDamage,finish:finishTraining,battleScreen,play:playCard,flush:flushPendingCardAction,runQueue:()=>runEnemyTurnQueue([],0,battle.enemyQueueToken),preview:(c,m,n)=>typeof portalChallengePlan==='function'?portalChallengePlan(c,m,n):null,start:id=>typeof startTemporaryPortal==='function'?startTemporaryPortal(id):false,training:startTraining,profile:openProfileTab,forceScreen:x=>screen=x,offer:showExpeditionNodeOverlay,action:resolveExpeditionNodeAction};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA,M=ctx.TowerboundExpeditionMap;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',20);
 const c=engine.state.characters[0],floor=13;c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;engine.beginStage(c.id,floor);c.run.playerHp=Math.floor(engine.maxHp(c)*.45);c.run.completedMapEvents=[floor];c.run.mapEvents[floor]=null;
 let map,node;
 for(let n=0;n<2000;n++){map=M.createMap(floor,'roadmap50:'+n,{bossEvery:10,chapters:balance.chapters.chapters});node=map.nodes.find(x=>x.type==='event'&&x.routeId==='standard'&&x.eventKind===kind);if(node)break;}
 assert.ok(node,'actual generated portal fixture');
 while(!M.availableNodes(map).some(x=>x.id===node.id)){const n=M.availableNodes(map).find(x=>x.routeId==='standard');assert.ok(n&&n.type!=='boss');M.selectNode(map,n.id);M.completeCurrentNode(map);}
 M.selectNode(map,node.id);c.run.expeditionMap=map;c.silver=901;engine.state.account.diamonds=42;c.liraRouteReceipts=[];c.run.lastPotionStage=floor-1;
 return{c,map,node,engine,h:ctx.portalHooks,qa,ctx,calls,listeners,timers};
}
const snapshot=f=>[JSON.stringify(f.engine.state),JSON.stringify(f.calls)];
function realUnchanged(f,baseline){const current=snapshot(f);function diff(a,b,p=''){if(JSON.stringify(a)===JSON.stringify(b))return null;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[k],b[k],p+'.'+k);if(d)return d;}}return {p,actual:a,expected:b};}const first=diff(JSON.parse(current[0]),JSON.parse(baseline[0]));assert.equal(first,null,'real run mutation '+JSON.stringify(first));assert.equal(current[1],baseline[1],'persistent call');assert.equal(f.ctx.TowerboundRework,f.engine);}
test('temporary portal challenge appears only at a legitimate unresolved actual portal node',async()=>{
 const f=await fixture();const before=snapshot(f),p=f.h.preview(f.c,f.map,f.node);assert.ok(p,'real current portal must offer optional challenge');assert.equal(p.roundLimit,3);assert.equal(p.nodeId,f.node.id);
 assert.equal(f.h.preview(f.c,f.map,{...f.node,status:'cleared'}),null);
 assert.equal(f.h.preview(f.c,f.map,{...f.node,eventKind:'trap'}),null);
 assert.equal(f.h.start('stale-node-id'),false);realUnchanged(f,before);
});
test('real temporary portal starts detached engine and combat, real potion/action/abort have no effects',async()=>{
 const f=await fixture(),before=snapshot(f);assert.equal(f.h.start(f.node.id),true);assert.notEqual(f.h.engine(),f.engine);assert.equal(f.h.session().portal.nodeId,f.node.id);
 assert.match(f.h.battleScreen(),/ЭХО РАЗЛОМА|Эхо Разлома/);assert.match(f.h.battleScreen(),/3/);
 const copyHero=f.h.engine().state.characters[0];copyHero.run.playerHp=Math.max(1,Math.floor(f.h.engine().maxHp(copyHero)*.5));const item=copyHero.bag.find(i=>i.type==='healing_potion');if(item)assert.equal(f.qa.usePotion(),true);
 assert.equal(f.h.start(f.node.id),false);realUnchanged(f,before);
 assert.equal(f.h.finish('abort'),true);assert.equal(f.h.state(),null);assert.equal(f.h.engine(),f.engine);assert.equal(f.node.status,'current');realUnchanged(f,before);
});
test('win, loss and round timeout all restore original unresolved portal with no fake progression',async()=>{
 for(const mode of ['win','loss','timeout']){
  const f=await fixture('destroy_portal'),before=snapshot(f);assert.equal(f.h.start(f.node.id),true);
  if(mode==='win'){f.h.state().enemies[0].hp=0;f.h.kill();}
  if(mode==='loss')f.h.death();
  if(mode==='timeout'){const b=f.h.state();b.round=3;b.playerTurnCount=2;b.busy=true;b.isPlayerTurn=false;b.actor={type:'enemy'};f.h.runQueue();}
  assert.equal(f.h.state(),null,mode+' closes the temporary portal');assert.equal(f.h.engine(),f.engine);assert.equal(f.node.status,'current');assert.deepEqual(f.c.liraRouteReceipts,[]);realUnchanged(f,before);
 }
});
test('pagehide and stale accepted temporary action cannot change real save or next temporary portal',async()=>{
 const f=await fixture(),before=snapshot(f);assert.equal(f.h.start(f.node.id),true);
 f.h.play(0);const stale=f.timers[f.timers.length-1];for(const fn of f.listeners.pagehide||[])fn({persisted:true});assert.equal(f.h.state(),null);realUnchanged(f,before);
 for(const fn of f.listeners.pageshow||[])fn({persisted:true});realUnchanged(f,before);
 assert.equal(f.h.start(f.node.id),true);const detached=JSON.stringify(f.h.engine().state);stale();assert.equal(JSON.stringify(f.h.engine().state),detached);f.h.finish('abort');realUnchanged(f,before);
});
test('existing detached training remains functional and does not become a portal',async()=>{
 const f=await fixture();f.h.profile('skills');const before=snapshot(f);assert.equal(f.h.training('elite',13),true);assert.ok(!f.h.session().portal);f.h.finish('abort');realUnchanged(f,before);
});

test('current portal reached after previous battle even if empty screen still says battle; return does not reroll map',async()=>{
 const f=await fixture();f.h.forceScreen('battle');const before=snapshot(f);assert.ok(f.h.preview(f.c,f.map,f.node));assert.equal(f.h.start(f.node.id),true);f.h.finish('abort');realUnchanged(f,before);
});
test('ordinary practice return to map no longer rerolls null real floor events',async()=>{
 const f=await fixture(),before=snapshot(f);assert.equal(f.h.training('elite',13),true);f.h.finish('abort');realUnchanged(f,before);
});

test('real optional portal modal exit leaves normal seal action and exact receipt available once',async()=>{
 const f=await fixture('seal_portal'),before=snapshot(f);f.h.offer(f.node);const initial=f.ctx.document.querySelector('.tb-map-event-overlay');assert.match(initial.innerHTML,/temporary-portal/);
 f.h.action('temporary-portal');assert.equal(f.h.session().portal.nodeId,f.node.id);f.h.finish('abort');realUnchanged(f,before);
 const reopened=f.ctx.document.querySelector('.tb-map-event-overlay');assert.ok(reopened&&reopened!==initial);assert.equal(reopened._eventCharacter,f.c);assert.equal(reopened._eventMap,f.map);
 const money=f.c.silver;f.h.action('seal-portal');assert.equal(f.node.status,'cleared');assert.equal(f.c.liraRouteReceipts.at(-1).outcome,'portal_sealed');assert.ok(f.c.silver>=money+60&&f.c.silver<=money+100);const after=f.c.silver;f.h.action('seal-portal');assert.equal(f.c.silver,after);assert.equal(f.c.liraRouteReceipts.filter(x=>x.outcome==='portal_sealed').length,1);
});
test('real destructive portal route remains real fight after echo, never records earlier victory',async()=>{
 const f=await fixture('destroy_portal');f.h.offer(f.node);f.h.action('temporary-portal');f.h.state().enemies[0].hp=0;f.h.kill();assert.equal(f.node.status,'current');assert.deepEqual(f.c.liraRouteReceipts,[]);
 f.h.action('destroy-portal');assert.equal(f.c.run.pendingChampion.portalRift,true);assert.equal(f.c.liraRouteReceipts.at(-1).outcome,'portal_destroy_started');assert.equal(f.node.status,'current');
 const launch=f.timers[f.timers.length-1];launch();assert.ok(f.h.state());assert.equal(f.h.engine(),f.engine);assert.equal(f.h.session(),null);
 f.h.state().enemies[0].hp=0;f.h.kill();assert.equal(f.node.status,'cleared');assert.equal(f.c.liraRouteReceipts.filter(x=>x.outcome==='portal_destroyed').length,1);
});
