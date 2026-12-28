'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__evoQA={floor(){const c=live(),A=window.TowerboundExpeditionMap;const floor=173;
 c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;c.run.completedMapEvents=[];c.run.mapEvents={[floor]:null};c.run.expeditionMapAttempts={};delete c.run.livingEvolutionProfile;
 let found=null;for(let i=0;i<2000;i++){const rid="evolution-qa-"+i,seed=String(c.id)+":"+floor+":"+rid+":attempt:0",m=A.createMap(floor,seed,{chapters:balance.chapters?.chapters,bossEvery:10});A.enableLiving(m);window.TowerboundLivingAdventures.ensure(m,{questEnabled:true});if(m.living.adventures.quest)continue;const node=A.availableNodes(m).find(n=>n.type==="event"&&n.eventKind==="seal_portal"&&n.routeId!=="swift");if(node){found={rid,id:node.id};break;}}
 if(!found)throw Error("No portal fixture");c.run.id=found.rid;selectedStage=floor;screen="map";render();return found;},render:()=>renderExpeditionMap()};\n boot();\n`);
};
runNative({domain:'living-evolution',intercept,fixture:async({page,hero,dismiss,tap,screenshot,phase})=>{
 const read=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap,E=TowerboundLivingEvolution,A=TowerboundExpeditionMap;const profile=c.run.livingEvolutionProfile?.data;return {mapId:m?.currentNodeId,world:m?.living.world,evolution:m?.living.evolution,profile,view:m?E.describe(m,A.availableNodes(m),profile):null,choices:m?A.availableNodes(m).map(n=>n.id):[],silver:c.silver,xp:c.xp,bag:c.bag.map(x=>x.id)}});
 const quiet=async()=>{for(let i=0;i<8;i++){await dismiss();await page.waitForTimeout(160);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return;}};
 const safeTap=async(sel)=>{for(let i=0;i<3;i++){try{await tap(sel);return}catch(e){if(i===2||!String(e).includes("tb-lira"))throw e;await quiet()}}};
 await hero({classId:'assassin',branch:'bleed',level:52});const fixture=await page.evaluate(()=>__evoQA.floor());await quiet();
 phase('open actual new map, view live reconnaissance and sealed portal');
 await safeTap('#tbRpg .tb-v2[data-screen="map"] .tb-gates-start[data-action="start"]');await page.locator('.tb-living-tower').waitFor();await quiet();
 const before=await read();assert(before.evolution);assert(before.choices.includes(fixture.id));assert.equal(before.mapId,'start');
 assert.match(await page.locator('.tb-lt-rune-summary').textContent(),/РУНЫ.*0\/2.*ДАВЛЕНИЕ.*0\/3/);
 await safeTap('.tb-lt-card[data-living-choice="'+fixture.id+'"]');assert.equal((await read()).mapId,'start');
 await safeTap('[data-living-panel="runes"]');assert.match(await page.locator('.tb-lt-intelligence[aria-label="Разведка и руны"]').textContent(),/Разведка/);await screenshot('evolution-recon');await safeTap('.tb-lt-page-back[data-living-panel="route"]');
 phase('settle actual portal action, receive real rune and conditional door');
 await safeTap('.tb-lt-enter');await page.locator('[data-expedition-node-action="seal-portal"]').waitFor();await safeTap('[data-expedition-node-action="seal-portal"]');
 await page.locator('[data-expedition-node-action="continue"]').waitFor();const real=await read();
 assert(real.silver>before.silver,'ordinary actual portal reward');assert.equal(real.evolution.runes.real,fixture.id);assert.equal(real.profile.rooms,1);assert.equal(real.view.branch.reason,'cross-world');assert.equal(real.view.branch.requiredWorld,'reflection');assert.equal(real.view.branch.available,false);assert(!real.choices.includes(real.view.branch.id));
 await safeTap('[data-expedition-node-action="continue"]');await safeTap('[data-living-panel="runes"]');await page.locator('.tb-living-tower .tb-lt-intel-unlock').waitFor();assert.match(await page.locator('.tb-lt-intel-unlock').textContent(),/Перейди в отражение/);await screenshot('evolution-linked-door');await safeTap('.tb-lt-page-back[data-living-panel="route"]');
 phase('change reality and enter the genuine replacement room');
 await safeTap('button[data-living-world="reflection"]');const mirror=await read();assert.equal(mirror.world,'reflection');assert(mirror.choices.includes(real.view.branch.id));assert.equal(mirror.mapId,real.mapId);
 await safeTap('.tb-lt-card[data-living-choice="'+real.view.branch.id+'"]');await screenshot('evolution-reflection-branch');await safeTap('.tb-lt-enter');await page.locator('[data-expedition-node-action="claim"]').waitFor();await safeTap('[data-expedition-node-action="claim"]');await page.locator('[data-expedition-node-action="continue"]').waitFor();
 const claimed=await read();assert.equal(claimed.mapId,real.view.branch.id);assert(claimed.xp>mirror.xp);assert(claimed.silver>mirror.silver);assert.equal(claimed.profile.rooms,2);assert.equal(claimed.evolution.reflectionVisits,1);
 await safeTap('[data-expedition-node-action="continue"]');await page.locator('.tb-living-tower').waitFor();assert(!((await read()).choices.includes(real.view.branch.id)));
 await page.evaluate(()=>__evoQA.render());assert.deepEqual(await read(),claimed);
  if(process.env.TB_EVO_RELOAD==="1"){
  phase('save and reopen real world consequences without duplicate receipts');
  await page.evaluate(()=>TowerboundSaveManager.save(TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__evoQA&&TowerboundRework?.state?.characters?.[0]?.run?.expeditionMap?.living?.evolution);
  const restored=await read();assert.deepEqual(restored.evolution,claimed.evolution);assert.deepEqual(restored.profile,claimed.profile);assert.equal(restored.xp,claimed.xp);assert.equal(restored.silver,claimed.silver);
  await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));await quiet();await safeTap('#tbRpg [data-action="play"]');await quiet();await safeTap('#tbRpg .tb-v2[data-screen="map"] .tb-gates-start[data-action="start"]');await page.locator('.tb-living-tower').waitFor();assert.deepEqual((await read()).evolution,claimed.evolution);assert(!((await read()).choices.includes(real.view.branch.id)));
 }
 console.log('EVOLUTION_BROWSER_PASS' ,JSON.stringify({before:before.view,after:claimed.view}));
}});
