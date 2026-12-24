'use strict';
// Fresh native process for the battle receipt or persisted-cache scenario.
// Same production entry points and engine; the test never touches production accounts.
const assert=require('node:assert/strict'),fs=require('node:fs'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const scene=process.env.TB_LIVING_SCENE||'battle',rounds=Number(process.env.TB_LIVING_ROUNDS)||3;
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__ltSplit={seed(persist){
 const c=live(),A=window.TowerboundExpeditionMap;selectedStage=173;c.progress.currentStage=173;c.progress.highestEver=172;c.run.stage=null;c.run.active=true;c.run.expeditionMap=null;
 engine.beginStage(c.id,173);const map=A.createMap(173,String(c.id)+":173:"+String(c.run.id||"run")+":attempt:0",{chapters:balance.chapters?.chapters,bossEvery:10});c.run.expeditionMap=map;A.enableLiving(map);ensureLivingTrials(c,map);A.setLivingWorld(map,"reflection");
 const n=A.availableNodes(map).find(n=>A.livingVictoryTarget(map,n)&&!A.blockadeAvailable(map,n));if(!n)throw Error("No eligible fixture");
 A.selectNode(map,n.id);map.selectedRouteId=n.routeId;c.run.stage.expeditionRoute=n.routeId;const plan=engine.setExpeditionEncounter(c.id,n.type==="elite"?"elite":"normal",false,false);assignChapterEnvironment(c,map,n);
 if(persist){engine.finishEnemy(c.id,{targetIndex:0});if(!A.recordLivingVictory(map,n.id,3))throw Error("No reward branch");A.completeCurrentNode(map);c.run.stage.uiBattleSnapshot=null;window.TowerboundSaveManager.save(engine.state);return {id:n.id,fork:map.living.victoryFork.id};}
 beginExpeditionBattle(plan);return {id:n.id};}, battle:()=>battle, kill(n){battle.round=n;for(const e of battle.enemies)e.hp=0;finishCurrentEnemy();}};\n boot();\n`);
};
runNative({domain:'living-'+scene,intercept,fixture:async({page,hero,dismiss,tap,phase})=>{
 const read=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap;return {id:m?.currentNodeId,path:m?.living?.path,world:m?.living?.world,fork:m?.living?.victoryFork,combat:m?.living?.combat,xp:c.xp,silver:c.silver,choices:m?TowerboundExpeditionMap.availableNodes(m).map(n=>n.id):[]};});
 const quiet=async()=>{for(let i=0;i<8;i++){await dismiss();await page.waitForTimeout(160);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return;}};
 const safeTap=async(s)=>{for(let i=0;i<3;i++){try{await tap(s);return}catch(e){if(i===2||!String(e).includes("tb-lira"))throw e;await quiet()}}};
 await hero({classId:'assassin',branch:'bleed',level:52});await quiet();
 if(scene==='battle'){
  phase('open real reflected fight in fresh page');const seeded=await page.evaluate(()=>__ltSplit.seed(false));await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor({timeout:12000});await page.waitForFunction(()=>__ltSplit.battle()?.enemies?.length>0);assert.equal((await read()).id,seeded.id);
  phase('authoritative combat completion');await page.evaluate(n=>__ltSplit.kill(n),rounds);await page.locator('.tb-victory-overlay').waitFor({timeout:12000});const after=await read();assert.equal(after.id,seeded.id);const receipt=after.combat.receipts.at(-1);assert.equal(receipt.won,true);assert.equal(receipt.round,rounds);if(receipt.goalWon){assert(after.fork);assert(after.choices.includes(after.fork.id));assert.equal(after.fork.goalId,receipt.goalId);assert.equal(after.fork.rounds,rounds);}else assert.equal(after.fork,null);if(receipt.goalId==='swift')assert.equal(receipt.goalWon,rounds<=3);
  console.log('SPLIT_BATTLE_PASS',JSON.stringify(after));return;
 }
 phase('create real earned route receipt, durable save, and reload');const seeded=await page.evaluate(()=>__ltSplit.seed(true)),before=await read();await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__ltSplit&&TowerboundRework?.state?.characters?.[0]?.run?.expeditionMap?.living?.victoryFork);const persisted=await read();assert.deepEqual(persisted.path,before.path);assert.deepEqual(persisted.fork,before.fork);assert.equal(persisted.xp,before.xp);
 await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));await quiet();await safeTap('#tbRpg [data-action="play"]');await quiet();await safeTap('#tbRpg .tb-v2[data-screen="map"] .tb-home-start-button');await page.locator('.tb-living-tower').waitFor({timeout:10000});
 phase('real cache claim from restored world');await safeTap('.tb-lt-card[data-living-choice="'+seeded.fork+'"]');await safeTap('.tb-lt-enter');await page.locator('.tb-map-event-overlay [data-expedition-node-action="claim"]').waitFor();await safeTap('.tb-map-event-overlay [data-expedition-node-action="claim"]');await page.locator('.tb-map-event-overlay [data-expedition-node-action="continue"]').waitFor();
 const earned=await read();assert.equal(earned.id,seeded.fork);assert(earned.xp>before.xp);assert(earned.silver>before.silver);assert(!earned.choices.includes(seeded.fork));console.log('SPLIT_RESTORE_PASS',JSON.stringify(earned));
}});
