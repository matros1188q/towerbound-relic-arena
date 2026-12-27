'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(process.env.TB_BALANCE_ENGINE||'../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','elite-tactics','enemy-cards','run-deck-systems','deep-build-combos','combat-card-history','tower-factions'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch&&stage>=7)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.playerHp=engine.maxHp(c);c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors};
}
(async()=>{
 let victories=0,terminal=0,maxRounds=0; const rows=[];
 for(const [id,cls] of Object.entries(balance.classes.classes))for(const branch of cls.branches)for(const stage of [1,3,7,11,21,120,250]){
  const {qa,c,engine,h,errors}=await create(id,branch.id,stage);let rounds=0; const hpStart=c.run.playerHp;const initialEnemies=h.state().enemies.map(e=>({type:e.type,role:e.role,hp:e.hp,intent:e.intent?.damage}));let hpLost=0;
  while(h.state()&&rounds<25){
   const b=h.state();assert.equal(b.actor?.type,"player",id+" "+branch.id+" stage "+stage+" input stuck");const initial=b.round;
   if(c.run.playerHp<engine.maxHp(c)*.45)qa.usePotion();
   let attempts=0;
   while(h.state()?.actor?.type==="player"&&attempts++<12){
    const cards=c.hand.map((card,index)=>({card,index,cost:(card.isXCost||card.costX)?c.currentEnergy:Number(card.cost)||0,e:card.effects||{}})).filter(o=>!["curse","status"].includes(o.card.type)&&!o.e.unplayable&&o.cost<=c.currentEnergy);
    if(!cards.length)break;
    const incoming=h.state().enemies.filter(e=>e.alive&&e.hp>0).reduce((sum,e)=>sum+(Number(e.intent?.damage)||0),0),needBlock=Math.max(0,incoming-(Number(h.state().cardBlock)||0));
    cards.sort((a,b)=>{const score=x=>((Number(x.e.damage)||0)+(Number(x.e.damageAll)||0)*2+(Number(x.e.poison)||0)*2+(Number(x.e.bleed)||0)*2+Math.min(needBlock,Number(x.e.block)||0)*.8+(Number(x.e.draw)||0)*2+(Number(x.e.energy)||0)*3)/(x.cost+.5);return score(b)-score(a);});
    const old=c.hand.length,energy=c.currentEnergy,token=h.state().cardsPlayedThisTurn;qa.playCard(cards[0].index);
    if(!h.state()||h.state().cardsPlayedThisTurn===token&&c.hand.length===old&&c.currentEnergy===energy)break;
   }
   if(!h.state())break;
   const before=c.run.playerHp;qa.endTurn();hpLost+=Math.max(0,before-c.run.playerHp);rounds++;
   assert.ok(!h.state()||h.state().round>initial,id+" "+branch.id+" stage "+stage+" round did not advance "+JSON.stringify({round:h.state()?.round,actor:h.state()?.actor,busy:h.state()?.busy,queue:h.state()?.enemyQueueState,enemy:h.state()?.enemies.map(e=>({hp:e.hp,alive:e.alive,type:e.type})),screen:qa.snapshot().screen}));
  }
  assert.ok(!h.state(),id+" "+branch.id+" stage "+stage+" did not finish in 25 rounds");assert.deepEqual(errors,[],id+" "+branch.id+" recovered from runtime error");
  if(Number(c.progress.highestEver)>=stage)victories++; rows.push({id,branch:branch.id,stage,hpStart,hpLost,rounds:rounds+1,win:Number(c.progress.highestEver)>=stage,enemies:initialEnemies});
  terminal++;maxRounds=Math.max(maxRounds,rounds);
 }
 assert.equal(terminal,147);assert.equal(victories,147,"All 21 build profiles can still complete representative encounters; losses: "+JSON.stringify(rows.filter(row=>!row.win)));
 if(process.argv.includes("--json"))console.log(JSON.stringify({terminal,victories,maxRounds,rows}));
 else console.log("PASS: 147 actual runtime fights, all wins, 7 starter classes + 21 specializations with current enemy cards, no error or stalled combat.");
})().catch(error=>{console.error(error);process.exitCode=1});
