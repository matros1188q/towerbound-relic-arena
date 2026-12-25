'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(process.env.TB_BALANCE_ENGINE||'../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage,seedIndex=0){
 let immediate=false;const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:(()=>{let state=seedIndex===0?0:((seedIndex+1)*19437+stage*981)>>>0;return ()=>{if(seedIndex===0)return .25;state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296}})()});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:cb=>{if(immediate)cb()},addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage+seedIndex].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['tower-expedition-map','living-tower-combat-rules','living-tower-adventures','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','elite-tactics','enemy-cards','run-deck-systems','deep-build-combos','combat-card-history','tower-factions'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,stage:n=>{selectedStage=n;screen="map"},select:selectExpeditionNode};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 const c=engine.state.characters[0],h=ctx.depthHooks,M=ctx.TowerboundExpeditionMap;
 const level=Math.min(9,stage+1);c.xp=Array.from({length:level-1},(_,i)=>engine.requiredXp(i+1)).reduce((sum,value)=>sum+value,0);engine.recalcLevel(c);
 c.relics=[];c.gear=Array(9).fill(null);c.run.playerHp=engine.maxHp(c);c.run.active=true;
 c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 engine.beginStage(c.id,stage);c.run.mapEvents={};
 let map;
 for(let attempt=0;attempt<500;attempt++){
  map=M.createMap(stage,'campaign-fixture:'+stage+':'+attempt,{bossEvery:balance.map.boss_every,chapters:balance.chapters.chapters,attempt});
  if(map.nodes.some(n=>n.routeId==='standard'&&n.type==='battle'&&!M.blockadeAvailable(map,n)))break;
 }
 c.run.expeditionMap=map;h.stage(stage);let node;
 while(!node){const next=M.availableNodes(map).find(n=>n.routeId==='standard')||M.availableNodes(map)[0];assert.ok(next);if(next.type==='battle'&&!M.blockadeAvailable(map,next))node=next;else{M.selectNode(map,next.id);M.completeCurrentNode(map)}}
 immediate=true;h.select(node.id);immediate=false;
 assert.equal(h.state().enemies.length,1);assert.equal(c.level,level);assert.ok(!c.branch);assert.ok(c.gear.every(x=>!x));
 return {qa,c,engine,h,errors,node,map,level};
}
(async()=>{
 let victories=0,terminal=0,maxRounds=0; const rows=[];
 for(const id of Object.keys(balance.classes.classes))for(const stage of [3,5,7,8])for(let seedIndex=0;seedIndex<3;seedIndex++){const branch={id:'starter'};
  const {qa,c,engine,h,errors,map,node,level}=await create(id,branch.id,stage,seedIndex);let rounds=0; const hpStart=c.run.playerHp;const initialEnemies=h.state().enemies.map(e=>({type:e.type,role:e.role,hp:e.hp,intent:e.intent?.damage}));let hpLost=0;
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
  if(node.status==="cleared")victories++; rows.push({id,level,seedIndex,branch:branch.id,stage,hpStart,hpLost,rounds:rounds+1,win:node.status==="cleared",enemies:initialEnemies});
  terminal++;maxRounds=Math.max(maxRounds,rounds);
 }
 assert.equal(terminal,84);assert.equal(victories,84,"All 21 build profiles can still complete representative encounters");
 if(process.argv.includes("--json"))console.log(JSON.stringify({terminal,victories,maxRounds,rows}));
 else console.log("PASS: 84 real early expedition encounters for 7 classes before specialization/equipment unlock.");
})().catch(error=>{console.error(error);process.exitCode=1});
