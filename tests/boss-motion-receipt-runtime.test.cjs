'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,focus:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null},TowerboundAnim:{reduced:()=>false,clearFx:noop,clearDefeatGhosts:noop,hitFx:noop}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,motions:()=>pendingAnims.slice(),plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,profile:bossProfile,portrait:enemyPortrait,markup:bossPhaseMarkup,forecast:forecastBossIntent,hit:applyTargetDamage,planHit:planTargetDamage,preview:previewCardOutcome,options:cardChoiceOptions,resolve:resolveCardPlay,openChoice:openCardChoice,cancelChoice:cancelCardChoice,validChoice:validPendingCardChoice,acceptChoice:acceptCardChoice,part:bossAnatomyState,strike:enemyStrike,guard:bossGuardAmount,render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}
const test=require('node:test');


async function fixture(stage=20){
 const f=await create('assassin','bleed',stage),b=f.h.state(),e=b.enemies.find(x=>x.type==='boss');
 Object.assign(e,{maxHp:1000,hp:1000,shield:0,weakness:null,resistance:null,vulnerable:0,poison:0,bleed:0,burn:0,reflectTurns:0,phase:1});
 f.h.plan();return {...f,b,e};
}
const bossReceipt=f=>f.h.motions().find(m=>m.kind==='enemy-attack'&&m.actor===f.e);
test('accepted heavy and guard actions deliver their actual unique visual receipt; guard does not damage player',async()=>{
 const f=await fixture();assert.equal(f.e.intent.type,'boss_heavy');
 const predicted=f.e.intent.damage,start=f.c.run.playerHp;f.h.enemyTurn(f.e);
 assert.equal(start-f.c.run.playerHp,predicted);assert.equal(bossReceipt(f)?.bossAction,'boss_heavy');
 const guard=await fixture();guard.e.intent={type:'boss_guard',turn:1,label:'Щит'};const hp=guard.c.run.playerHp;guard.h.enemyTurn(guard.e);
 assert.equal(guard.c.run.playerHp,hp);assert.ok(guard.e.shield>0);assert.equal(bossReceipt(guard)?.bossAction,'boss_guard');
});
test('stunned or fatal boss never produces an accepted attack receipt',async()=>{
 const stunned=await fixture();stunned.e.stunned=true;stunned.h.enemyTurn(stunned.e);assert.equal(bossReceipt(stunned),undefined);
 const fatal=await fixture();fatal.b.bossTurns=15;fatal.h.enemyTurn(fatal.e);assert.equal(fatal.c.run.playerHp,0);assert.equal(bossReceipt(fatal),undefined);
});
test('broken paired blade has one actual hit and one single-strike animation receipt, no fake double',async()=>{
 const f=await fixture(80);assert.equal(f.e.intent.type,'boss_double');f.h.hit(f.e,1000,'physical',{anatomyPart:true});f.h.plan();
 assert.equal(f.e.intent.hits.length,1);const hp=f.c.run.playerHp;f.h.enemyTurn(f.e);assert.equal(hp-f.c.run.playerHp,f.e.intent.damage);
 assert.equal(bossReceipt(f)?.bossAction,'boss_single');
});
test('premium wyrm resolves to the same full transparent source rather than the broken chain-only file',async()=>{
 const f=await fixture();const e={...f.e,mobId:'abyssal-wyrm',name:'Вирм Бездны'};
 assert.equal(f.h.portrait(e),'./art/assets/enemy-abyssal-wyrm.png');
});
test('hero collapse is a presentation receipt only on actual campaign defeat',async()=>{
 const f=await fixture();let count=0;
 f.ctx.TowerboundPveCinema={isActive:()=>false,heroDefeat:hero=>{assert.equal(hero.run.playerHp,0);count++},sync:noop,clear:noop,log:noop,reaction:noop,banner:noop};
 f.h.enemyTurn(f.e);assert.equal(count,0);
 f.b.bossTurns=15;f.h.enemyTurn(f.e);assert.equal(f.c.run.playerHp,0);assert.equal(count,1);
});
