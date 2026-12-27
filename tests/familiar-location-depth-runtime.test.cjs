'use strict';
// Prospective RED test. Run from repository root with node --test /tmp/roadmap11-blockade-runtime.test.cjs.
// Real engine, map generation, UI combat entry, enemy queue and save/restore; only DOM/timers stubbed.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{},copy=x=>JSON.parse(JSON.stringify(x));
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId='assassin',floor=52,{special=false,final=false,terrain='ruins',blockade=false,pet=null}={}){
 const r=element(),engine=createEngine(copy(balance),{random:()=>.25});let immediate=false;
 const document={...element(),body:element(),documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:cb=>{if(immediate)cb()},addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['living-tower-chapters','living-tower-combat-rules','tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.blockadeHooks={callPet,pressure,forgeChoices,state:()=>battle,screen:()=>screen,save,restore:c=>{battle=null;const ok=restoreSavedBattle(c);if(ok)screen="battle";return ok},stage:n=>{selectedStage=n;screen="map"},select:selectExpeditionNode,begin:beginExpeditionBattle,finish:finishCurrentEnemy,resume:resumeEnemyTurnQueue,queue:runEnemyTurnQueue,render,plan:planEnemyIntents,showMap:showExpeditionMap,preview:previewCardOutcome,price:tacticalPrice,play:resolveCardPlay,environment:(c,m,n)=>typeof chapterEnvironmentForNode==='function'?chapterEnvironmentForNode(c,m,n):null,opening:chapterOpeningDraw};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Environment QA',classId);qa.prepareSpecialization(balance.classes.classes[classId].branches[0].id,25);
 const c=engine.state.characters[0],h=ctx.blockadeHooks,M=ctx.TowerboundExpeditionMap;
 c.relics=[];c.gear=Array(9).fill(null);if(pet){engine.state.account.familiarChest={version:1,owned:[pet],last:null};engine.chooseFamiliar(c.id,pet);}c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;c.run.id='familiar-location-runtime-'+classId;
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

function play(f,id,overrides={}){
 const b=f.h.state(),card={...copy(f.qa.cardDatabase()[id]),...overrides,instanceId:'reaction-fixture-'+id+'-'+b.cardsPlayedThisTurn};
 f.c.hand.unshift(card);f.h.play(0);
}
function used(f){return !!f.c.run.stage.familiarV1?.commandUsed;}
test('each of the seven classes can trigger the wolf once by paid defense at critical health; manual and reload share the same receipt',async()=>{
 for(const classId of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
  const f=await create(classId,13,{pet:'wolf'});const max=f.engine.maxHp(f.c);f.c.run.playerHp=Math.floor(max*.25);
  assert(!used(f));play(f,'defend',{cost:0});assert(!used(f),'free card may not trigger a synergy');
  play(f,'defend');assert(used(f),classId+' paid defense');assert(f.c.run.playerHp>=Math.floor(max*.25)+Math.max(1,Math.floor(max*.05)));assert(!f.h.callPet(f.c));
  f.h.save();assert(f.h.restore(f.c));assert(used(f));assert(!f.h.callPet(f.c));
 }
});
test('bat reacts to a paid skill with low hand; raven reacts to paid attack after skill and does not spend random passive simultaneously',async()=>{
 const b=await create('assassin',13,{pet:'bat'});b.c.hand=[];play(b,'focus');assert(used(b));assert.equal(b.c.hand.length,5);assert(!b.h.callPet(b.c));
 const r=await create('assassin',13,{pet:'raven'});r.c.currentEnergy=5;
 // Guarantee both inputs are actually paid (random passive is independent).
 while(r.h.price({cost:1},r.c,r.h.state()).cost===0){r.c.run.stage.familiarV1.attempts++;}
 play(r,'focus');assert(!used(r));
 while(r.h.price({cost:1},r.c,r.h.state()).cost===0){r.c.run.stage.familiarV1.attempts++;}
 play(r,'strike');assert(used(r));assert.equal(r.h.state().ravenReady,true);
 const previousAttempts=r.c.run.stage.familiarV1.attempts,beforeEnergy=r.c.currentEnergy;
 assert.equal(r.h.price({cost:2},r.c,r.h.state()).cost,0);play(r,'strike',{cost:2});
 assert.equal(r.c.currentEnergy,beforeEnergy);assert(!r.h.state().ravenReady);assert.equal(r.c.run.stage.familiarV1.attempts,previousAttempts);
});
test('forge and ice are optional real area reactions; order, paid actions, persisted single use',async()=>{
 const forge=await create('assassin',158,{terrain:'ridge'});const b=forge.h.state();assert.equal(b.chapterEnvironment.locationTactic,'forge_heat');
 forge.c.currentEnergy=8;play(forge,'defend');assert(!b.chapterEnvironment.locationUsed);
 play(forge,'strike');play(forge,'defend',{cost:0});assert(!b.chapterEnvironment.locationUsed);play(forge,'defend');assert(b.chapterEnvironment.locationUsed);
 const before=b.cardBlock;forge.h.save();assert(forge.h.restore(forge.c));assert.equal(forge.h.state().cardBlock,before);assert(forge.h.state().chapterEnvironment.locationUsed);
 const ice=await create('assassin',172,{terrain:'ridge'});const e=ice.h.state().enemies[0];assert.equal(ice.h.state().chapterEnvironment.locationTactic,'rime_crack');ice.c.currentEnergy=6;
 play(ice,'strike');assert(!ice.h.state().chapterEnvironment.locationUsed);play(ice,'defend');const weak=e.weak||0;play(ice,'strike');assert(ice.h.state().chapterEnvironment.locationUsed);assert.equal(e.weak,weak+1);
});
test('golem saves its command when attack is covered, then reacts to real forecast damage; owl weakens the living group once',async()=>{
 const g=await create('assassin',158,{terrain:'ridge',pet:'golem'}),b=g.h.state(),max=g.engine.maxHp(g.c);
 g.c.currentEnergy=5;
 for(const e of b.enemies){e.stunned=false;e.role='normal';}
 g.h.plan();
 b.cardBlock=1000000;play(g,'defend');assert(!used(g));
 b.cardBlock=0;play(g,'defend');assert(used(g));assert(b.cardBlock>=Math.max(1,Math.floor(max*.1)));
 assert(!g.h.callPet(g.c));
 const o=await create('assassin',13,{pet:'owl'}),ob=o.h.state();
 if(ob.enemies.length<2){ob.enemies.push({...copy(ob.enemies[0]),id:'enemy-1',index:1});}
 const living=ob.enemies.filter(e=>e.alive&&e.hp>0);
 const old=living.map(e=>e.weak||0);
 play(o,'strike');assert(used(o));for(const [i,e] of living.entries())assert.equal(e.weak,old[i]+1);
 assert(!o.h.callPet(o.c));
});
test('daily, replay and temporary contexts cannot activate old familiar or location records',async()=>{
 for(const mode of ['autoReplay','daily','temporary']){
  const f=await create('assassin',158,{terrain:'ridge',pet:'wolf'});f.c.run.playerHp=1;f.c.currentEnergy=5;
  if(mode==='autoReplay')f.c.run.stage.autoReplay=true;if(mode==='daily')f.c.run.dailyChallengeActive=true;if(mode==='temporary')f.c.run.stage.temporaryEncounterType='training';
  play(f,'strike');play(f,'defend');assert(!used(f),mode);assert(!f.h.callPet(f.c));assert(!f.h.state().chapterEnvironment.locationUsed);
 }
});
test('compact tags report real chapter bonuses, not an incorrect energy exchange',()=>{
 const api=require('../living-tower-chapters.js');
 assert.deepEqual(api.CHAPTERS.map(c=>api.environmentBadge(c.environment)),['Щ 4%','+1 К / −1 Э','−1 К / +1 Э','−1 К / Щ 7% / +1 С','−2 К / +2 Э']);
});
