'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__trialsQA={floor(){const c=live(),A=window.TowerboundExpeditionMap,C=window.TowerboundLivingCombatRules,floor=173;c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;c.run.completedMapEvents=[];c.run.mapEvents={[floor]:null};c.run.expeditionMapAttempts={};let found=null;for(let i=0;i<2000;i++){const rid="trials-qa-"+i,seed=String(c.id)+":"+floor+":"+rid+":attempt:0",m=A.createMap(floor,seed,{chapters:balance.chapters?.chapters,bossEvery:10});A.enableLiving(m);window.TowerboundLivingAdventures.ensure(m,{questEnabled:true});if(m.living.adventures.quest)continue;const node=A.availableNodes(m).find(n=>["battle","elite"].includes(n.type)&&!A.blockadeAvailable(m,n)&&C.previewGoal(m,n,{branchEligible:!!A.livingVictoryTarget(m,n),canBlock:true,canRescue:n.type==="elite"})?.id==="potionless");if(node){found={rid,id:node.id};break;}}if(!found)throw Error("No goal fixture");c.run.id=found.rid;selectedStage=floor;screen="map";render();return found;},kill(){battle.round=4;for(const e of battle.enemies)e.hp=0;finishCurrentEnemy();},battle:()=>battle};\n boot();\n`);
};
runNative({domain:'living-trials',intercept,fixture:async({page,hero,dismiss,tap,screenshot,phase})=>{
 const quiet=async()=>{for(let i=0;i<8;i++){await dismiss();await page.waitForTimeout(160);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return;}};
 const safeTap=async(sel)=>{for(let i=0;i<3;i++){try{await tap(sel);return}catch(e){if(i===2||!String(e).includes("tb-lira"))throw e;await quiet()}}};
 const read=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap;return {node:m?.currentNodeId,combat:m?.living.combat,fork:m?.living.victoryFork,xp:c.xp,silver:c.silver};});
 await hero({classId:'assassin',branch:'bleed',level:52});const fixture=await page.evaluate(()=>__trialsQA.floor());await quiet();
 phase('actual new oath options and deterministic different combat goal');
 await safeTap('#tbRpg .tb-v2[data-screen="map"] .tb-home-start-button');await page.locator('.tb-living-tower').waitFor();await quiet();
 await safeTap('button[data-living-oath="potionless"]');assert.equal((await read()).combat.oath.id,'potionless');assert.equal((await read()).combat.oath.fights,0);
 await safeTap('.tb-lt-card[data-living-choice="'+fixture.id+'"]');assert.match(await page.locator('.tb-lt-goal').textContent(),/не используя зелье/);await screenshot('trials-oath-and-goal');
 phase('actual battle preview and non-fast victory at round four');
 for(let attempt=0;attempt<2;attempt++){
  await quiet();await safeTap('.tb-lt-enter');try{await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor({timeout:12000});break;}catch(e){
   const trace=await page.evaluate(()=>({node:TowerboundRework.state.characters[0].run.expeditionMap?.currentNodeId,lira:!!document.querySelector('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden)'),overlay:!!document.querySelector('.tb-living-tower'),battle:!!__trialsQA.battle()}));console.log('TRIAL_ENTER_TRACE',JSON.stringify(trace));
   if(attempt||trace.node!=='start'||!trace.lira||!trace.overlay)throw e;
  }
 }
 assert.equal((await read()).combat.flight.goal.id,'potionless');
 await page.evaluate(()=>__trialsQA.kill());
 await page.locator('.tb-victory-overlay').waitFor({timeout:12000});const after=await read();
 assert.equal(after.combat.receipts.at(-1).goalId,'potionless');assert.equal(after.combat.receipts.at(-1).goalWon,true);assert.equal(after.combat.oath.fights,1);assert.equal(after.fork.goalId,'potionless');assert.equal(after.fork.rounds,4);
 await safeTap('[data-victory-continue]');await page.locator('.tb-living-tower').waitFor();await page.waitForTimeout(700);await screenshot('trials-goal-unlocks-path');
 console.log('LIVING_TRIALS_NATIVE',JSON.stringify(after));
}});
