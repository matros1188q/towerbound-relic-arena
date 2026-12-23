'use strict';
// Actual engine/UI closure. Only deterministic map setup and synthetic hero.
// Desired hooks: assignArenaObject(c,plan), previewArenaObject(), activateArenaObject(id).
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TOWERBOUND_REPO||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{},copy=x=>JSON.parse(JSON.stringify(x));
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
function hash(v){let h=2166136261;for(const c of String(v)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
async function fixture({eligible=true,excluded=null,classId='assassin',branch='poison'}={}){
 const r=element(),body=element(),engine=createEngine(copy(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const local=new Map(),timers=[],calls={save:0,random:0};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:()=>calls.save++,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.objectHooks={state:()=>battle,engine:()=>engine,save,reopen:()=>{battle=null;return restoreSavedBattle(live())},assign:(c,p)=>typeof assignArenaObject==='function'?assignArenaObject(c,p):null,preview:()=>typeof previewArenaObject==='function'?previewArenaObject():null,use:id=>typeof activateArenaObject==='function'?activateArenaObject(id):false,flush:typeof flushPendingCardAction==='function'?flushPendingCardAction:()=>false,render:battleScreen,profile:openProfileTab,failNext:()=>{const restore=pulseCombatActor;pulseCombatActor=()=>{pulseCombatActor=restore;throw Error('QA rollback')}}};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA,M=ctx.TowerboundExpeditionMap;
 qa.createCharacter('Артур',classId);qa.prepareSpecialization(branch,20);
 const c=engine.state.characters[0],floor=7;c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;
 engine.beginStage(c.id,floor);c.run.playerHp=engine.maxHp(c);c.run.completedMapEvents=[floor];c.run.mapEvents={[floor]:null};
 let map,node;
 for(let n=0;n<2000;n++){map=M.createMap(floor,'roadmap35:'+n,{bossEvery:10,chapters:balance.chapters.chapters});node=map.nodes.find(x=>x.type==='battle'&&x.routeId==='standard'&&!M.blockadeAvailable(map,x)&&(hash(map.seed+':arena-object:'+x.id)%8===0)===eligible);if(node)break;}
 assert.ok(node,'deterministic map fixture exists');
 while(!M.availableNodes(map).some(x=>x.id===node.id)){const n=M.availableNodes(map).find(x=>x.routeId==='standard');assert.ok(n&&n.type!=='boss');M.selectNode(map,n.id);M.completeCurrentNode(map);}
 M.selectNode(map,node.id);c.run.expeditionMap=map;
 const plan=engine.setExpeditionEncounter(c.id,'normal',false,false);
 if(excluded==='auto')c.run.stage.autoReplay=true;
 if(excluded==='final')c.run.stage.expeditionFinal=true;
 if(excluded==='guild'){} // exercise mode guard after actual battle creation below
 if(excluded==='special')c.run.pendingChampion={stage:floor,portalRift:true};
 if(excluded==='daily')c.run.dailyChallengeActive=true;
 qa.startStage(floor);const h=ctx.objectHooks,b=h.state();assert.ok(b);
 if(excluded==='guild'){delete c.run.stage.arenaObject;delete b.arenaObject;b.guildRaid=true;h.assign(c,plan)}
 return{qa,ctx,h,c,b,engine,map,node,plan,calls};
}
const object=f=>f.c.run.stage?.arenaObject;
const piles=c=>[...c.hand,...c.deck,...c.discard,...c.exhaustPile].map(x=>x.instanceId||x.id).sort();
test('actual eligible encounter creates 1 deterministic arena object, not loot or a deck card',async()=>{
 const f=await fixture();const o=object(f);assert.ok(o,'expected object assigned during real battle initialization');assert.equal(o.mapSeed,f.map.seed);assert.equal(o.nodeId,f.node.id);assert.equal(o.used,false);assert.equal(o.cost,1);assert.equal(o.kind,'guard_crystal');
 assert.match(f.h.render(),/data-arena-object=/);assert.match(f.h.render(),/1\s*энерг/);
 const cards=piles(f.c),before=JSON.stringify(o);f.h.assign(f.c,f.plan);assert.equal(JSON.stringify(object(f)),before);assert.deepEqual(piles(f.c),cards);
});
test('actual use goes through card action ticket, costs 1 despite discounts, exact preview and never leaks virtual card',async()=>{
 const f=await fixture(),o=object(f);assert.ok(o);
 f.c.currentEnergy=3;f.b.nextCardCostReduction=2;f.b.nextCardCostReductionCards=2;
 const before={block:f.b.cardBlock||0,cards:piles(f.c),hp:f.c.run.playerHp,silver:f.c.silver,xp:f.c.xp,played:f.b.cardsPlayedThisTurn||0};
 const preview=f.h.preview();assert.equal(preview.cost,1);assert.ok(preview.block>=6);
 f.h.use(o.id);f.h.use(o.id);f.h.flush();const b=f.h.state();
 assert.equal(f.c.currentEnergy,2);assert.equal(object(f).used,true);assert.equal(b.cardBlock,before.block+preview.block);assert.equal(b.cardsPlayedThisTurn,before.played+1);
 assert.deepEqual(piles(f.c),before.cards);assert.equal(f.c.run.playerHp,before.hp);assert.equal(f.c.silver,before.silver);assert.equal(f.c.xp,before.xp);
 assert.equal(b.nextCardCostReductionCards,2,'arena object does not consume normal card-only discount');
 f.h.use(o.id);f.h.flush();assert.equal(f.c.currentEnergy,2);assert.equal(b.cardBlock,before.block+preview.block);
 f.h.save();assert.equal(f.h.reopen(),true);assert.equal(object(f).used,true);assert.equal(f.c.currentEnergy,2);assert.equal(f.h.state().cardBlock,before.block+preview.block);
});
test('insufficient energy, stale object ID, enemy turn and animation lock do not consume object or modify effects',async()=>{
 const f=await fixture(),o=object(f);assert.ok(o);const block=f.b.cardBlock||0,p=piles(f.c);
 f.c.currentEnergy=0;f.h.use(o.id);f.h.flush();assert.equal(object(f).used,false);assert.equal(f.c.currentEnergy,0);
 f.c.currentEnergy=3;f.h.use('stale-node');f.h.flush();assert.equal(object(f).used,false);
 f.b.actor={type:'enemy',index:0};f.h.use(o.id);f.h.flush();assert.equal(object(f).used,false);
 f.b.actor={type:'player'};f.b.isCardAnimating=true;f.h.use(o.id);f.h.flush();assert.equal(object(f).used,false);
 assert.equal(f.c.currentEnergy,3);assert.equal(f.b.cardBlock||0,block);assert.deepEqual(piles(f.c),p);
});
test('ordinary noneligible and forbidden modes never get arena object',async()=>{
 for(const args of [{eligible:false},{excluded:'auto'},{excluded:'final'},{excluded:'special'},{excluded:'daily'},{excluded:'guild'}]){
  const f=await fixture(args);assert.equal(object(f),undefined,JSON.stringify(args));assert.doesNotMatch(f.h.render(),/data-arena-object=/);
 }
});

test('new encounter clears used marker and rejects stale previous token; action cap cannot spend crystal',async()=>{
 const f=await fixture(),o=object(f);assert.ok(o);f.c.currentEnergy=3;f.b.cardsPlayedThisTurn=20;assert.equal(f.h.use(o.id),false);assert.equal(object(f).used,false);
 f.b.cardsPlayedThisTurn=0;f.h.use(o.id);f.h.flush();assert.equal(object(f).used,true);
 f.engine.setExpeditionEncounter(f.c.id,'normal',false,false);assert.equal(object(f),undefined);assert.equal(f.h.use(o.id),false);
});
test('crystal commits via shared action ticket without consuming free-class resources',async()=>{
 for(const [classId,branch] of [['shaman','nature'],['duelist','rapier']]){
 const f=await fixture({classId,branch}),o=object(f);assert.ok(o);f.c.currentEnergy=3;f.c.totem=3;f.b.shamanFreeMode=true;f.b.duelistFreeSkill=true;
 assert.equal(f.h.use(o.id),true);assert.equal(f.h.flush(),true);assert.equal(f.c.currentEnergy,2);assert.equal(f.c.totem,3);assert.equal(f.b.shamanFreeMode,true);assert.equal(f.b.duelistFreeSkill,true);
 }
});
test('action failure restores energy, crystal and battle state; pending action can be retried once',async()=>{
 const f=await fixture(),o=object(f);assert.ok(o);f.c.currentEnergy=3;const block=f.b.cardBlock||0;
 f.h.failNext();assert.equal(f.h.use(o.id),true);f.h.flush();const restored=f.engine.state.characters[0],b=f.h.state();
 assert.equal(restored.run.stage.arenaObject.used,false);assert.equal(restored.currentEnergy,3);assert.equal(b.cardBlock,block);
 assert.equal(f.h.use(o.id),true);f.h.flush();assert.equal(restored.run.stage.arenaObject.used,true);assert.equal(restored.currentEnergy,2);
});
