'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,profile:bossProfile,portrait:enemyPortrait,markup:bossPhaseMarkup,forecast:forecastBossIntent,hit:applyTargetDamage,render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 if(engine.gateAt(stage)){engine.beginStage(c.id,stage);engine.setExpeditionEncounter(c.id,"elite",true,false);}qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}

(async()=>{
 let fixture;
 const stages=[...Array.from({length:10},(_,i)=>(i+1)*10),...Array.from({length:5},(_,i)=>[5,15,25,35].map(x=>x+50*i)).flat()];
 for(const stage of stages){const t=await create('assassin','poison',stage),b=t.h.state(),e=b.enemies.find(x=>x.type==='boss');if(t.h.profile(e).id==='mirror-executioner'){fixture=t;break;}}
 assert.ok(fixture,'actual mirror boss available');
 const {c,h,qa}=fixture;let b=h.state(),e=b.enemies.find(x=>x.type==='boss');
 // This real encounter originally planned on the default deck; replace only test
 // fixtures with a fresh mirror snapshot to verify exact source card identity.
 delete e.enemyCardDeck;delete e.bossReactionPlan;
 const card=qa.cardDatabase().defend;c.deck=[JSON.parse(JSON.stringify(card))];c.hand=[];c.discard=[];c.exhaustPile=[];
 Object.assign(e,{maxHp:100000,hp:100000,turnsTaken:0,phase:1,poison:0,bleed:0,stunned:false});
 b.lastPlayerTactics=null;h.plan();assert.equal(e.intent.type,'boss_mirror');assert.equal(e.intent.enemyCardId,'defend');
 const before=c.run.playerHp;h.enemyTurn(e);
 assert.equal(e.reflectTurns,1);assert.equal(e.enemyCardLastPlayed.id,'defend');const receipt=b.cardHistory.at(-1);
 assert.equal(receipt.cardId,'defend');assert.equal(receipt.damage,before-c.run.playerHp);
 assert.ok(receipt.effects.some(x=>x.includes('Отражение')));
 console.log('Actual boss mirror-executioner preserves mirror barrier and strikes, copies hero card and records true damage PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
