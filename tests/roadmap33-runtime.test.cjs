'use strict';
// Prospective fixture for #33 "Связь рун". Only QA hero/in-memory engine,
// never actual account storage. Use TB_ROOT=/path/to/checkout node --test ...
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop,removeProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function fixture({link=true,firstHp=100,secondHp=1000,third=true}={}){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element(),querySelector:()=>null,querySelectorAll:()=>[]};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.Math=Object.create(Math);ctx.Math.random=()=>.99;ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 const ui=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(ui.includes(marker));
 vm.runInContext(ui.replace(marker,' window.linkHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},damage:applyTargetDamage,enemyTurn,hitPlan:planTargetDamage,enemyStrike,finish:finishCurrentEnemy,preview:previewCardOutcome,assign:applyTeamTactics,event:applyEventEncounter,screen:battleScreen};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');const c=engine.state.characters[0];c.progress.highestEver=40;c.progress.currentStage=41;c.run.active=true;
 qa.startStage(41);const b=ctx.linkHooks.state(),base=b.enemies[0];
 function mob(index){return{index,type:'normal',role:'normal',weakness:'holy',resistance:'ice',mechanic:null,mobId:'cursed-knight',...(link&&index<2?{linkPartnerIndex:1-index}:{})};}
 c.run.stage.mobs=Array.from({length:third?3:2},(_,i)=>mob(i));c.run.stage.count=c.run.stage.mobs.length;
 b.enemies=c.run.stage.mobs.map((m,i)=>({...base,...m,id:'enemy-'+i,name:'Страж '+(i+1),alive:true,dead:false,hp:[firstHp,secondHp,1000][i],maxHp:[100,1000,1000][i],turnsTaken:0,shield:0,poison:0,bleed:0,burn:0,weak:0,stunned:false,intent:null,tactic:undefined,vulnerable:0}));
 b.targetIndex=0;b.enemy=b.enemies[0];b.enemyHp=b.enemy.hp;b.enemyMax=b.enemy.maxHp;b.count=b.enemies.length;b.cardBlock=0;b.nextDamageShield=0;
 b.actor={type:'player',id:'player'};b.isPlayerTurn=true;ctx.linkHooks.plan();
 return {qa,c,engine,ctx,h:ctx.linkHooks,T:ctx.TowerboundTactics,get b(){return this.h.state()},get a(){return this.b.enemies[0]},get other(){return this.b.enemies[1]},get unrelated(){return this.b.enemies[2]}};
}
const multiplier=(f,e)=>f.h.hitPlan(e,100,'physical',f.b,{}).multiplier;
const strike=(f,e)=>f.h.enemyStrike(f.c,e,'attack',1);
const kill=(f,e)=>{f.h.damage(e,100000000,'physical');assert.equal(e.hp,0);f.h.finish()};
test('control: normal unlinked real death and repeated finish pays once',async()=>{
 const f=await fixture({link:false}),before=f.c.stats.kills;assert.equal(multiplier(f,f.other),1);
 kill(f,f.a);assert.equal(f.c.stats.kills,before+1);assert.deepEqual(Array.from(f.c.run.stage.killedIndices),[0]);f.h.finish();
 assert.equal(f.c.stats.kills,before+1);assert.equal(multiplier(f,f.other),1);
});
test('reciprocal pair warns before kill; actual finish changes only survivor, no repeated gain',async()=>{
 const f=await fixture(),initialKills=f.c.stats.kills,baseStrike=strike(f,f.other);
 assert.equal(multiplier(f,f.other),1,'living pair has ordinary damage');assert.ok(baseStrike>=10,'strike fixture must distinguish 15% after rounding');
 const markup=f.h.screen();
 assert.ok(/Связь рун/i.test(markup),"both linked enemies must warn before kill");assert.ok(/[+]15%/.test(markup),"warning names actual 15% coefficient");assert.match(markup,/Страж 1/);assert.match(markup,/Страж 2/);
 // HP=0 is not a committed death: same action still uses the original coefficients.
 f.h.damage(f.a,1000000,'physical');assert.equal(f.a.hp,0);assert.equal(multiplier(f,f.other),1);assert.equal(strike(f,f.other),baseStrike);
 f.h.finish();assert.deepEqual(Array.from(f.c.run.stage.killedIndices),[0]);assert.equal(f.c.stats.kills,initialKills+1);
 assert.equal(multiplier(f,f.other),1.15);assert.equal(multiplier(f,f.unrelated),1);assert.equal(f.T.damageDealtMultiplier(f.other,f.b.enemies,f.b),1.15);assert.ok(Math.abs(strike(f,f.other)-baseStrike*1.15)<=1,'actual strike multiplier, rounded once at final hit');
 assert.match(f.h.screen(),/Разрыв связи/i);const after=JSON.stringify(f.b.enemies);f.h.finish();assert.equal(f.c.stats.kills,initialKills+1);assert.equal(JSON.stringify(f.b.enemies),after,'duplicate finish cannot stack passive or award anything');
});
test('AoE resolver and detached exact preview agree; no mid-card order advantage from first uncommitted kill',async()=>{
 const f=await fixture({firstHp:1}),control=await fixture({link:false,firstHp:1});
 async function play(x){
  const card={id:'qa-area',instanceId:'qa-area-1',name:'QA area',type:'attack',classId:'common',cost:1,effects:{damageAll:30,damageType:'physical'},description:'QA deterministic area'};
  x.c.hand=[card];x.c.currentEnergy=3;const hp=x.other.hp,kills=x.c.stats.kills;
  const before=JSON.stringify([x.c,x.b]);const preview=x.h.preview(card,x.a);assert.equal(JSON.stringify([x.c,x.b]),before,'preview is detached and never confirms death');
  x.qa.playCard(0);
  assert.equal(x.c.stats.kills,kills+1);assert.deepEqual(Array.from(x.c.run.stage.killedIndices),[0]);assert.equal(x.c.currentEnergy,2);
  assert.ok(x.other.hp<hp);const loss=hp-x.other.hp;assert.ok([preview.byTarget[1].damage,preview.byTarget[1].critical].includes(loss),'real area target HP must match exact preview');
  return loss;
 }
 const a=await play(f),b=await play(control);
 assert.equal(a,b,'the uncommitted death of first area target cannot boost second target within card');
 assert.equal(multiplier(f,f.other),1.15,'after the action settles, survivor is affected');
 assert.equal(multiplier(control,control.other),1);
});
test('canonical saved death and reciprocal pair survive reload, stale UI marker is repaired without rewards',async()=>{
 const f=await fixture();const oldKills=f.c.stats.kills;kill(f,f.a);f.h.save();
 const stage=f.c.run.stage,snap=stage.uiBattleSnapshot;assert.ok(snap);
 // Real crash window: progression hook saves engine killedIndices before UI death reaction.
 // Remove derived marker and deliberately stale the dead UI HP; authority remains killedIndices.
 const dead=snap.enemies.find(e=>e.index===0);delete dead.linkDeathConfirmed;dead.hp=100;dead.alive=true;dead.dead=false;
 const survivor=snap.enemies.find(e=>e.index===1);delete survivor.linkDeathConfirmed;delete survivor.linkPartnerIndex;
 assert.equal(f.h.restore(f.c),true);
 assert.equal(f.a.hp,0);assert.equal(f.a.alive,false);assert.equal(f.c.stats.kills,oldKills+1);
 assert.equal(multiplier(f,f.other),1.15,'restore reconstructs from stage.mobs and confirmed killedIndexes, not stale UI transient fields');
 f.h.save();assert.equal(f.h.restore(f.c),true);assert.equal(multiplier(f,f.other),1.15);assert.equal(f.c.stats.kills,oldKills+1);
 f.h.finish();assert.equal(f.c.stats.kills,oldKills+1);
});
test('forged/unrelated or merely dead summoned unit never breaks a reciprocal pair',async()=>{
 const f=await fixture();f.unrelated.hp=0;f.unrelated.alive=false;f.unrelated.dead=true;f.unrelated.linkPartnerIndex=1;f.unrelated.linkDeathConfirmed=true;
 assert.equal(multiplier(f,f.other),1,'a dead add without reciprocal canonical pair is unrelated');
 f.b.enemies[0].linkPartnerIndex=2;assert.equal(multiplier(f,f.other),1,'non-reciprocal pair is invalid');
});
test('eligible real multi-enemy floors have sparse deterministic links; single/boss/auto encounters remain unchanged',async()=>{
 const f=await fixture({link:false}),run=f.c.run.stage;
 const make=()=>[0,1,2].map(index=>({index,type:'normal',role:'normal',mobId:'cursed-knight'}));
 const signature=mobs=>JSON.stringify(mobs.map(m=>m.linkPartnerIndex??null));
 let count=0;for(let floor=30;floor<=250;floor++){
  delete run.uiBattleSnapshot;run.stage=floor;run.boss=floor%10===0;run.killedIndices=[];run.autoReplay=null;run.expeditionFinal=false;run.mobs=make();if(run.boss)run.mobs[0].type='boss';
  f.h.assign(f.c,{stage:floor,count:run.mobs.length,mobs:run.mobs});
  const first=signature(run.mobs);if(run.mobs.some(m=>Number.isInteger(m.linkPartnerIndex))){
   count++;assert.equal(run.boss,false);const pair=run.mobs.filter(m=>Number.isInteger(m.linkPartnerIndex));assert.equal(pair.length,2,'only one pair');assert.equal(pair[0].linkPartnerIndex,pair[1].index);assert.equal(pair[1].linkPartnerIndex,pair[0].index);
  }
  run.mobs=make();if(run.boss)run.mobs[0].type='boss';
  f.h.assign(f.c,{stage:floor,count:run.mobs.length,mobs:run.mobs});assert.equal(signature(run.mobs),first,'deterministic per floor');
  run.mobs=make().slice(0,1);f.h.assign(f.c,{stage:floor,count:1,mobs:run.mobs});assert.equal(signature(run.mobs),'[null]');
  run.autoReplay={originalMobs:make()};run.mobs=make();f.h.assign(f.c,{stage:floor,count:3,mobs:run.mobs});assert.equal(signature(run.mobs),'[null,null,null]');
 }
 assert.ok(count>=5&&count<=60,'visible but uncommon linked groups, not a global balance change: '+count);
});

test('actual optional expedition trial gets the rare linked pair without extra templates or rewards',async()=>{
 const f=await fixture({link:false}),run=f.c.run.stage,original=[0,1,2].map(index=>({index,type:'normal',role:'normal',mobId:index===0?'cursed-knight':'ash-wolf'}));
 let count=0;
 for(let floor=31;floor<=249;floor++){if(floor%10===0)continue;
  delete run.uiBattleSnapshot;run.stage=floor;run.boss=false;run.killedIndices=[];run.autoReplay=null;run.expeditionFinal=false;run.expedition=true;run.expeditionEncounterIndex=1;run.expeditionMobTemplates=structuredClone(original);run.mobs=[structuredClone(original[0])];run.count=1;
  f.c.run.pendingChampion=null;f.c.run.pendingTrial={stage:floor,objective:{id:'swift'}};
  const plan={stage:floor,count:1,mobs:run.mobs};f.h.event(f.c,plan);assert.equal(run.mobs.length,2,'existing trial creates exactly two enemies');
  f.h.assign(f.c,plan);assert.equal(run.mobs.length,2);assert.equal(plan.count,2);assert.equal(JSON.stringify(run.expeditionMobTemplates),JSON.stringify(original),'template roster is not mutated');
  if(run.mobs.some(m=>Number.isInteger(m.linkPartnerIndex))){count++;assert.equal(run.mobs[0].linkPartnerIndex,1);assert.equal(run.mobs[1].linkPartnerIndex,0);}
 }
 assert.ok(count>=5&&count<=60,'visible but uncommon linked optional trials: '+count);
});

test('simultaneous linked pair death from one real AoE pays both only, not the unrelated survivor',async()=>{
 const f=await fixture({firstHp:1,secondHp:1}),kills=f.c.stats.kills;
 const card={id:'qa-double-kill',instanceId:'qa-double-kill-1',name:'QA area',type:'attack',classId:'common',cost:1,effects:{damageAll:30,damageType:'physical'},description:'QA deterministic area'};
 f.c.hand=[card];f.c.currentEnergy=3;f.qa.playCard(0);
 assert.deepEqual(Array.from(f.c.run.stage.killedIndices).sort(),[0,1]);assert.equal(f.c.stats.kills,kills+2);assert.equal(f.unrelated.alive,true);assert.equal(multiplier(f,f.unrelated),1);
 f.h.finish();assert.equal(f.c.stats.kills,kills+2);assert.equal(multiplier(f,f.unrelated),1);
});
test('actual enemy-turn poison death commits the same link rupture once; poison ticks unaffected',async()=>{
 const f=await fixture({firstHp:1}),kills=f.c.stats.kills;
 f.a.poison=4;f.h.enemyTurn(f.a);
 assert.deepEqual(Array.from(f.c.run.stage.killedIndices),[0]);assert.equal(f.c.stats.kills,kills+1);assert.equal(multiplier(f,f.other),1.15);
 const hp=f.other.hp;f.other.poison=4;f.other.bleed=0;f.other.stunned=true;f.h.enemyTurn(f.other);
 assert.equal(hp-f.other.hp,4,'ordinary poison HP tick bypasses direct linked damage multiplier');
 f.h.finish();assert.equal(f.c.stats.kills,kills+1);
});
