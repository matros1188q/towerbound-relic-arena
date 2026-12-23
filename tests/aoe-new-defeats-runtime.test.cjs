'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage,start=true){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,finish:finishCurrentEnemy,hit:applyTargetDamage,newCard:createCardInstance,startTower:startTowerFloor,startDaily:startDailyBoss};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 if(start)qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}
(async()=>{
 const {qa,c,h,errors}=await create('assassin','execution',30);let b=h.state(),boss=b.enemies.find(e=>e.type==='boss');assert.ok(boss);
 boss.hp=Math.round(boss.maxHp*.65);h.phase(boss);assert.equal(b.enemies.length,3);const adds=b.enemies.filter(e=>e.type!=='boss'),first=adds[0],second=adds[1];
 const killedBefore=c.stats.kills,silverBefore=c.silver;h.hit(first,first.hp*100,'physical');h.finish();assert.deepEqual(Array.from(c.run.stage.killedIndices),[first.index]);assert.equal(c.stats.kills,killedBefore+1);assert.ok(c.silver>silverBefore);assert.ok(!first.alive&&first.hp===0);
 const reward={silver:c.silver,xp:c.xp,kills:c.stats.kills};boss.shield=1000000;second.shield=1000000;const bossBefore=boss.hp,secondBefore=second.hp;
 // A previous dead add must not make nonlethal AoE run the victory path.
 c.hand=[h.newCard('execution_x_aoe')];c.currentEnergy=3;qa.setTarget(boss.index);qa.playCard(0);
 assert.equal(h.state(),b);assert.equal(boss.hp,bossBefore);assert.equal(second.hp,secondBefore);assert.ok(boss.alive&&second.alive);assert.deepEqual(Array.from(c.run.stage.killedIndices),[first.index]);assert.deepEqual({silver:c.silver,xp:c.xp,kills:c.stats.kills},reward);
 // Even a direct stale callback is harmless; no token, actor, or wallet changes.
 const token=b.enemyQueueToken,actor=b.actor;h.finish();assert.equal(b.enemyQueueToken,token);assert.equal(b.actor,actor);assert.deepEqual({silver:c.silver,xp:c.xp,kills:c.stats.kills},reward);assert.equal(boss.hp,bossBefore);
 // Real second add and boss kills still pay exactly once.
 second.shield=0;h.hit(second,second.hp*100,'physical');h.finish();assert.ok(c.run.stage.killedIndices.includes(second.index));assert.equal(c.stats.kills,killedBefore+2);
 const secondPaid={silver:c.silver,xp:c.xp,kills:c.stats.kills};h.finish();assert.deepEqual({silver:c.silver,xp:c.xp,kills:c.stats.kills},secondPaid);
 for(let n=0;n<10&&boss.hp>0;n++){boss.shield=0;h.hit(boss,boss.maxHp*100,'physical');}assert.equal(boss.hp,0);h.finish();assert.equal(h.state(),null);assert.equal(c.stats.kills,killedBefore+3);assert.ok(c.progress.highestEver>=30);const final={silver:c.silver,xp:c.xp,kills:c.stats.kills};h.finish();assert.deepEqual({silver:c.silver,xp:c.xp,kills:c.stats.kills},final);assert.deepEqual(errors,[]);
 // A summoned add in a temporary Tower floor cannot produce a floor receipt or main-boss victory.
 const temp=await create('assassin','execution',30,false);let completions=0;temp.ctx.TowerboundEndgame={towerFloorResult(won){assert.equal(won,true);completions++;}};const originalSilver=temp.c.silver,originalXp=temp.c.xp;
 assert.equal(temp.h.startTower({floor:1,name:'Temporary',kind:'boss',hp:1000,damage:5,playerHp:temp.engine.maxHp(temp.c),attempt:{id:'qa'}}),true);
 b=temp.h.state();boss=b.enemies.find(e=>e.index===0);boss.hp=boss.maxHp*.65;temp.h.phase(boss);const add=b.enemies.find(e=>e.index===1);temp.h.hit(add,add.hp*100,'physical');temp.h.finish();assert.equal(completions,0);assert.ok(boss.hp>0&&boss.alive);assert.equal(add.alive,false);assert.equal(temp.c.silver,originalSilver);assert.equal(temp.c.xp,originalXp);temp.h.finish();assert.equal(completions,0);
 for(let i=0;i<10&&boss.hp>0;i++){boss.shield=0;temp.h.hit(boss,boss.maxHp*100,'physical');}assert.equal(boss.hp,0);temp.h.finish();assert.equal(completions,1);temp.h.finish();assert.equal(completions,1);assert.equal(temp.h.state(),null);assert.deepEqual(temp.errors,[]);
 console.log('Actual UI AoE regression: previously defeated add never awards or kills living boss; stale callback inert; legitimate new knockouts once; temporary add not victory. PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
