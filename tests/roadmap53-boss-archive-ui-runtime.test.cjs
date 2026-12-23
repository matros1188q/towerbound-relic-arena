'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,profile:bossProfile,portrait:enemyPortrait,markup:bossPhaseMarkup,forecast:forecastBossIntent,hit:applyTargetDamage,planHit:planTargetDamage,preview:previewCardOutcome,render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}
const test=require('node:test');

test('real UI accepted card kill commits actual round and selected canonical deck, then authentic archive retains measurement',async()=>{
 const f=await create('assassin','bleed',30),{h,qa,c,engine}=f,b=h.state(),enemy=b.enemies.find(x=>x.type==='boss');
 // Actual live run selection, not current editable preset or a raw user title.
 const ids=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.run.deckCardIds=ids.slice();
 c.run.playerHp=engine.maxHp(c);Object.assign(enemy,{maxHp:100,hp:1,shield:0,weakness:null,resistance:null,vulnerable:0,phase:1,reflectTurns:0});
 // Actual resolver advances one turn. Stunned enemy preserves fixture safety.
 enemy.stunned=true;qa.endTurn();assert.equal(h.state().round,2);assert.equal(h.state().playerTurnCount,1);
 c.currentEnergy=3;const card={...qa.cardDatabase().strike,instanceId:'qa-archive-strike',effects:{damage:10000,damageType:'physical'}};c.hand=[card];qa.setTarget(enemy.index);h.save();
 qa.playCard(0);const a=engine.getBossVictoryArchive(c.id);assert.equal(a.entries.length,1);const rec=a.entries[0].normal;assert.equal(rec.best.rounds,2);assert.equal(rec.best.branch,'bleed');assert.equal(rec.best.classId,'assassin');assert.ok(rec.best.level>=10);assert.deepEqual(rec.best.deckIds,ids);
 assert.equal(a.normal,1);assert.equal(a.entries[0].bossId,'bone-colossus');assert.equal(h.state(),null);
});
