'use strict';
// Native production journeys, isolated fixture hero; no production saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runNative}=require('./visual210-p2-native.cjs');
const root=process.env.TB_ROOT||process.cwd();
const intercept=({file})=>{
 if(path.basename(file)!=='rpg-rework-ui.js')return;
 let s=fs.readFileSync(file,'utf8');const roll='eliteEncounter&&!c.run.pendingTrial&&!c.run.pendingChampion&&!battle.guildRaid&&gameRandom()<0.2';assert.equal(s.split(roll).length,2);s=s.replace(roll,'eliteEncounter&&!c.run.pendingTrial&&!c.run.pendingChampion&&!battle.guildRaid&&(window.__v210P4RescueDraw??gameRandom())<0.2');const needle='\n boot();\n';assert.equal(s.split(needle).length,2);
 return s.replace(needle,`\n window.__v210P4QA={open:floor=>{selectedStage=floor;screen="map";renderExpeditionMap()},battle:()=>battle,render,profile:(tab)=>{screen="profile";profileTab=tab;render()},start:(stage)=>window.TowerboundBalanceQA.startStage(stage)};\n boot();\n`);
};
async function open(api,floor,find,special){
 const {page,dismiss}=api;
 const result=await page.evaluate(({floor,find,special})=>{
 const E=window.TowerboundRework,M=window.TowerboundExpeditionMap,c=E.state.characters[0];
 c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;E.beginStage(c.id,floor);
 const run=c.run;run.mapEvents={};run.completedMapEvents=[];if(special)run.mapEvents[floor]=special;c.silver=10000;run.playerHp=E.maxHp(c);
 for(let attempt=0;attempt<1000;attempt++){
 const map=M.createMap(floor,String(c.id)+':'+floor+':'+attempt,{attempt,bossEvery:10,chapters:E.balance.chapters.chapters});let target=null;
 if(find){for(let i=0;i<8;i++){const opts=M.availableNodes(map);target=opts.find(n=>find.startsWith('event:')?n.type==='event'&&n.eventKind===find.split(':')[1]:n.type===find);if(target)break;const next=opts.find(n=>n.routeId==='standard');if(!next||next.type==='boss')break;M.selectNode(map,next.id);M.completeCurrentNode(map);}if(!target)continue;}
 run.expeditionMap=map;run.expeditionMapAttempts={[floor]:attempt};window.__v210P4QA.open(floor);return target?.id||'map';
 }throw Error('No generated route '+find);},{floor,find,special});
 await page.locator('.tb-expedition-graph').waitFor();await dismiss();return result;
}
const fixtures={
 gallery:async api=>{
 const {page,hero,tap,dismiss,screenshot}=api;await hero();await dismiss();await page.evaluate(()=>window.__v210P4QA.profile('deck'));
 await page.locator('.tb-dk-card:not(.is-locked)').first().waitFor();await tap('.tb-dk-card:not(.is-locked)');
 await tap('.tb210-card-gallery summary');await page.locator('.tb210-card-gallery[open] img').waitFor();
 await screenshot('151-gallery',{selector:'.tb210-card-gallery[open]'});
 await screenshot('154-selected-rune',{selector:'.tb-dk-card.is-selected'});
 await screenshot('153-cost-crystal',{selector:'.tb-dk-card.is-selected .tb-dk-cost'});
 await page.evaluate(()=>window.__v210P4QA.profile('account'));
 const backs=page.locator('.tb210-card-gallery-back');assert.equal(await backs.count(),3);
 await screenshot('152-card-backs',{selector:'.tb-card-appearance-grid'});
 },
 camp:async api=>{
 const {page,hero,tap,dismiss,screenshot,motion,clip}=api;await hero();const id=await open(api,7,'rest');
 await tap('[data-expedition-node="'+id+'"]');await page.locator('.tb-rest-node-overlay').waitFor();
 await screenshot('163-campfire-a',{selector:'.tb-rest-node-overlay .tb210-event-illustration'});if(motion!=='reduce'){await page.waitForTimeout(300);await screenshot('163-campfire-b',{selector:'.tb-rest-node-overlay .tb210-event-illustration'})}
 await tap('[data-node-rest-forge]');await page.locator('.tb210-upgrade-comparison').first().waitFor();
 await screenshot('156-card-upgrade-comparison',{selector:'.tb210-upgrade-comparison'});
 const before=await page.evaluate(()=>window.TowerboundRework.state.characters[0].deck.filter(c=>c.isUpgraded).length);
 const done=await clip('155-upgrade-gold',{tail:950});await tap('[data-node-upgrade]');
 await page.waitForFunction(before=>window.TowerboundRework.state.characters[0].deck.filter(c=>c.isUpgraded).length>before,before);
 if(motion!=='reduce'){await screenshot('155-upgrade-gold',{selector:'.tb210-upgrade-embers'});}await done();
 },
 battle:async api=>{
 const {page,hero,dismiss,screenshot,motion}=api;await hero();await dismiss();
 await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;c.run.stage=null;E.beginStage(c.id,3);window.__v210P4QA.start(3);});await page.locator('#cardHand').waitFor();
 await screenshot('157-battle-type-label',{selector:'.tb210-card-type'});
 await screenshot('158-draw-discard',{selector:'.new-deck-counts'});
 const intent=page.locator('.new-enemy-intent').first();assert.ok((await intent.innerText()).trim());await screenshot('159-intent',{selector:'.new-enemy-intent'});
 await screenshot('160-class-resource-a',{selector:'.tb210-resource-symbol'});if(motion!=='reduce'){await page.waitForTimeout(320);await screenshot('160-class-resource-b',{selector:'.tb210-resource-symbol'})}
 },
 rescue:async api=>{
 const {page,hero,tap,dismiss,screenshot}=api;await hero();const id=await open(api,7,'elite');await page.evaluate(()=>{window.__v210P4RescueDraw=.1});
 await tap('[data-expedition-node="'+id+'"]');await page.locator('#cardHand').waitFor();
 const actual=await page.evaluate(()=>{const b=window.__v210P4QA.battle();return {objective:b.objective?.id,rescue:b.prisonerRescue,elite:b.enemies.some(e=>e.type==='elite')}});assert.deepEqual(actual,{objective:'rescue',rescue:true,elite:true});
 await dismiss();await screenshot('168-rescue',{selector:'.tb210-rescue-art'});
 },
 merchant:async api=>{const{page,hero,tap,screenshot}=api;await hero();const id=await open(api,7,'merchant');await screenshot('169-floor-signs',{selector:'.tb-expedition-heading'});await tap('[data-expedition-node="'+id+'"]');await screenshot('162-merchant',{selector:'[data-v210-scene=merchant]'})},
 altar:async api=>{const{page,hero,tap,screenshot,motion}=api;await hero();await open(api,7,null,'altar');await tap('[data-action=map-floor-event]');await screenshot('161-story-event',{selector:'[data-v210-scene=altar]'});await screenshot('164-altar-a',{selector:'[data-v210-scene=altar]'});if(motion!=='reduce'){await page.waitForTimeout(400);await screenshot('164-altar-b',{selector:'[data-v210-scene=altar]'})}},
 portal:async api=>{const{page,hero,tap,screenshot,motion}=api;await hero();const id=await open(api,7,'event:seal_portal');await tap('[data-expedition-node="'+id+'"]');await screenshot('165-portal-a',{selector:'[data-v210-scene=portal]'});if(motion!=='reduce'){await page.waitForTimeout(400);await screenshot('165-portal-b',{selector:'[data-v210-scene=portal]'})}await tap('[data-expedition-node-action=seal-portal]');await page.locator('.tb-map-event-overlay[data-expedition-node-state=result]').waitFor();await screenshot('167-result-seal',{selector:'.tb210-event-result-seal'})},
 treasure:async api=>{const{hero,tap,screenshot,page,motion}=api;await hero();const id=await open(api,7,'treasure');await tap('[data-expedition-node="'+id+'"]');await screenshot('166-treasure-a',{selector:'[data-v210-scene=treasure]'});if(motion!=='reduce'){await page.waitForTimeout(400);await screenshot('166-treasure-b',{selector:'[data-v210-scene=treasure]'})}},
 archive:async api=>{const{page,hero,dock,tap,dismiss,screenshot}=api;await hero({deck:false});await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;c.run.stage=null;E.beginStage(c.id,10);E.setExpeditionEncounter(c.id,'boss',true,true);const r=E.finishEnemy(c.id,{targetIndex:0});if(!r.stageComplete)throw Error('actual boss not defeated');window.TowerboundReworkUI.showMap()});await dismiss();await dock('progress');await tap('[data-boss-victory-archive]>summary');const earned=page.locator('[data-archive-floor="10"] .tb210-location-archive');await earned.waitFor();assert.equal(await page.locator('.tbp-archive-row:not(:has(.tbp-archive-mode.is-earned)) .tb210-location-archive').count(),0);await screenshot('170-visited-archive',{selector:'[data-archive-floor="10"] .tb210-location-archive'})}
};
(async()=>{const out=process.env.TB_CAPTURE;for(const key of (process.env.TB_P4_JOURNEY||Object.keys(fixtures).join(',')).split(',')){assert.ok(fixtures[key],key);if(out)process.env.TB_CAPTURE=path.join(out,key);await runNative({domain:'p4-'+key,root,intercept,fixture:fixtures[key]})}if(out)process.env.TB_CAPTURE=out})().catch(e=>{console.error(e);process.exitCode=1});
