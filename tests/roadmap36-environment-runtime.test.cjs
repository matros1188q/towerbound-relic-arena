'use strict';
// Prospective RED test. Run from repository root with node --test /tmp/roadmap11-blockade-runtime.test.cjs.
// Real engine, map generation, UI combat entry, enemy queue and save/restore; only DOM/timers stubbed.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TB_ROOT||process.env.TOWERBOUND_REPO||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{},copy=x=>JSON.parse(JSON.stringify(x));
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId='assassin',floor=52,{special=false,final=false,terrain='ash',blockade=false}={}){
 const r=element(),engine=createEngine(copy(balance),{random:()=>.25});let immediate=false;
 const document={...element(),body:element(),documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:cb=>{if(immediate)cb()},addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.blockadeHooks={state:()=>battle,screen:()=>screen,save,restore:c=>{battle=null;const ok=restoreSavedBattle(c);if(ok)screen="battle";return ok},stage:n=>{selectedStage=n;screen="map"},select:selectExpeditionNode,begin:beginExpeditionBattle,finish:finishCurrentEnemy,resume:resumeEnemyTurnQueue,queue:runEnemyTurnQueue,render,plan:planEnemyIntents,showMap:showExpeditionMap,preview:previewCardOutcome,price:tacticalPrice,play:resolveCardPlay,environment:(c,m,n)=>typeof chapterEnvironmentForNode==='function'?chapterEnvironmentForNode(c,m,n):null,opening:chapterOpeningDraw};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Environment QA',classId);qa.prepareSpecialization('bleed',25);
 const c=engine.state.characters[0],h=ctx.blockadeHooks,M=ctx.TowerboundExpeditionMap;
 c.relics=[];c.gear=Array(9).fill(null);c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;
 engine.beginStage(c.id,floor);c.run.mapEvents={};if(special)c.run.pendingTrial={stage:floor,objective:{id:'swift'}};
 // A real generated path; choose its first ordinary intermediate battle or walk to final.
 let map;for(let attempt=0;attempt<500;attempt++){map=M.createMap(floor,'roadmap11-fixture:'+floor+':attempt:'+attempt,{bossEvery:balance.map.boss_every,chapters:balance.chapters.chapters,attempt});if(final||map.nodes.some(n=>n.routeId==='standard'&&n.type==='battle'&&n.terrain===terrain&&!!M.blockadeAvailable(map,n)===blockade))break;}assert.ok(final||map.nodes.some(n=>n.routeId==='standard'&&n.type==='battle'&&n.terrain===terrain&&!!M.blockadeAvailable(map,n)===blockade));c.run.expeditionMap=map;h.stage(floor);
 let node;
 while(!node){const next=M.availableNodes(map).find(n=>n.routeId==='standard')||M.availableNodes(map)[0];assert.ok(next,'route leads to a node');if(next.type==='boss'||(!final&&next.type==='battle'&&next.terrain===terrain&&!!M.blockadeAvailable(map,next)===blockade))node=next;else {M.selectNode(map,next.id);M.completeCurrentNode(map)}}
 assert.equal(node.type,final?'boss':'battle','fixture route has intended encounter type');
 immediate=true;h.select(node.id);immediate=false;
 let b=h.state();assert.ok(b?.actor?.type==='player','real arena opened');assert.equal(map.currentNodeId,node.id);assert.equal(node.status,'current');assert.equal(c.run.stage.expedition,true);assert.equal(c.run.stage.expeditionFinal,final);
 // Harmless enough against every class, but each queue uses the actual enemyTurn and strikes.
 // Set HP and stun selected foes in safety cases, not alternative-round counters.
 for(const e of b.enemies){e.tactic=null;e.mechanic=null;e.role='normal';e.hp=e.maxHp=1000000;e.stunned=true;e.intent=null;}
 h.plan();return{qa,c,h,M,map,node,engine,ctx,root:r};
}

function opened(f){return f.h.state().chapterEnvironment}
function snapshot(f){return copy({deck:f.c.deck,hand:f.c.hand,discard:f.c.discard,exhaust:f.c.exhaustPile,energy:f.c.currentEnergy,stage:f.c.run.stage,env:opened(f)})}
function fullRound(f){const b=f.h.state();for(const e of b.enemies)e.stunned=true;f.qa.endTurn()}
test('ash regular node opening is one extra card, one less energy; no damage or stage rewards',async()=>{
 const f=await create('assassin',52,{terrain:'ash'}),b=f.h.state();assert.equal(b.round,1);assert.equal(opened(f).id,'ash_wind');assert.equal(f.c.hand.length,6);assert.equal(f.c.currentEnergy,2);assert.equal(f.c.energy,3);assert.equal(f.c.progress.currentStage,52);assert.equal(f.node.status,'current');assert.equal(f.c.deck.length+f.c.hand.length+f.c.discard.length+f.c.exhaustPile.length,(f.c.run.deckCardIds||f.c.deck.concat(f.c.hand,f.c.discard,f.c.exhaustPile)).length);
 fullRound(f);assert.equal(f.h.state().round,2);assert.equal(f.c.hand.length,5);assert.equal(f.c.currentEnergy,4,'base energy 3 plus one saved unused energy; ash does not repeat');assert.equal(f.h.state().savedEnergy,0,'saved energy consumed once');
});
test('marsh regular node opening is one less card, one extra energy; preview real X expenditure and reload once',async()=>{
 const f=await create('assassin',103,{terrain:'marsh'});assert.equal(opened(f).id,'flooded_hall');assert.equal(f.c.hand.length,4);assert.equal(f.c.currentEnergy,4);assert.equal(f.c.energy,3);
 const original=f.c.hand[0],card={...copy(f.qa.cardDatabase().x_barrage),instanceId:'qa-x'};f.c.hand[0]=card;const enemy=f.h.state().enemies[0],before=snapshot(f),price=f.h.price(card,f.c,f.h.state()),p=f.h.preview(card,enemy);assert.equal(price.xEnergy,4);assert.equal(p.price.cost,4);assert.deepEqual(snapshot(f),before);
 f.c.hand[0]=original;f.h.save();const saved=snapshot(f);assert.equal(f.h.restore(f.c),true);const recovered=snapshot(f);for(const field of ["deck","hand","discard","exhaust","energy","env"])assert.deepEqual(recovered[field],saved[field],field);assert.equal(f.h.state().chapterEnvironment.id,'flooded_hall');
 f.c.hand[0]=card;const hero=f.c.currentEnergy;f.h.play(0);assert.equal(hero,4);assert.equal(f.c.currentEnergy,0);fullRound(f);assert.equal(f.c.currentEnergy,3);assert.equal(f.h.state().round,2);
});
test('chapter mismatch, ordinary terrain, boss/elite-final and blockade do not receive condition',async()=>{
 for(const opts of [{floor:12,terrain:'marsh'},{floor:52,terrain:'ruins'},{floor:60,final:true},{floor:103,final:true},{floor:52,terrain:'ash',blockade:true},{floor:103,terrain:'marsh',special:true}]){const {floor,...options}=opts,f=await create('assassin',floor,options);assert.ok(!opened(f),JSON.stringify(opts));assert.equal(f.c.hand.length,5);assert.equal(f.c.currentEnergy,3);}
});
test('legacy battle without environment metadata restores without reapplication',async()=>{const f=await create('assassin',52,{terrain:'ruins'});f.h.save();delete f.c.run.stage.chapterEnvironment;delete f.c.run.stage.uiBattleSnapshot.combatState.chapterEnvironment;assert.equal(f.h.restore(f.c),true);assert.ok(!opened(f));assert.equal(f.c.hand.length,5);assert.equal(f.c.currentEnergy,3)});

test('environment selection pure and deterministic across generated chapters, no map mutation',async()=>{const f=await create('assassin',52,{terrain:'ash'});let ash=0,marsh=0;for(let floor=1;floor<=250;floor++)for(let seed=0;seed<4;seed++){const map=f.M.createMap(floor,'environment:'+floor+':'+seed,{bossEvery:10,chapters:balance.chapters.chapters});const before=JSON.stringify(map);for(const node of [...map.nodes,map.boss,map.start]){const a=f.h.environment(f.c,map,node),b=f.h.environment(f.c,copy(map),copy(node));assert.deepEqual(copy(a??null),copy(b??null));if(a){assert.equal(node.type,'battle');assert.ok(node.status!=='cleared');assert.equal(f.M.blockadeAvailable(map,node),false);if(a.id==='ash_wind'){assert.ok(floor>=51&&floor<=100);assert.equal(node.terrain,'ash');ash++}else if(a.id==='flooded_hall'){assert.ok(floor>=101&&floor<=150);assert.equal(node.terrain,'marsh');marsh++}else assert.fail('unknown environment')}}assert.equal(JSON.stringify(map),before)}assert.ok(ash>0&&marsh>0,'both environments occur in generated maps')});

test('paired effect is skipped when energy/deck infeasible and no second application; next encounter clears marker',async()=>{
 const f=await create('assassin',52,{terrain:'ash'}),stage=f.c.run.stage,b=f.h.state();
 assert.equal(stage.chapterEnvironment.applied,true);assert.equal(f.h.opening(f.c),5);assert.equal(f.c.currentEnergy,2);
 stage.chapterEnvironment.applied=false;f.c.currentEnergy=1;assert.equal(f.h.opening(f.c),5);assert.equal(f.c.currentEnergy,1);assert.equal(b.chapterEnvironment.active,false);assert.equal(stage.chapterEnvironment.applied,true);
 stage.chapterEnvironment.applied=false;f.c.currentEnergy=3;f.c.deck=[];assert.equal(f.h.opening(f.c),5);assert.equal(f.c.currentEnergy,3);assert.equal(b.chapterEnvironment.active,false);
 f.engine.setExpeditionEncounter(f.c.id,'normal',false,false);assert.equal(f.c.run.stage.chapterEnvironment,undefined);
});
