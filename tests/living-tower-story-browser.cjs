'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const scenario=process.env.TB_STORY_CASE||'lore';
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__storyQA={floor(kind){const c=live(),A=window.TowerboundExpeditionMap,D=window.TowerboundLivingAdventures,C=window.TowerboundLivingCombatRules,floor=173;c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;c.run.completedMapEvents=[];c.run.mapEvents={[floor]:null};c.run.expeditionMapAttempts={};c.silver=Math.max(c.silver,500);let found=null;for(let i=0;i<4000;i++){const rid="story-qa-"+kind+"-"+i,seed=String(c.id)+":"+floor+":"+rid+":attempt:0",m=A.createMap(floor,seed,{chapters:balance.chapters?.chapters,bossEvery:10});A.enableLiving(m);D.ensure(m,{questEnabled:true});if(m.living.adventures.quest)continue;for(const n of A.availableNodes(m)){if(n.routeId==="swift")continue;const copy=JSON.parse(JSON.stringify(m)),x=A.getNode(copy,n.id);A.selectNode(copy,x.id);const o=D.offer(copy,x,{...adventureContext(c),features:["burden","burden-delivery","debt","hunt","cursed","guide","blacksmith","riddle","lore","class","lira","rival"]});const next=x.next.map(id=>A.getNode(copy,id)).filter(Boolean);
 if(kind==="shrine"&&n.type==="rest"){const y=next.find(v=>["battle","elite"].includes(v.type)&&!A.blockadeAvailable(m,v));if(y)found={rid,id:n.id,next:y.id};}
 if(["lore","class","lira","rival"].includes(kind)&&o?.kind===kind)found={rid,id:n.id,choice:o.choices[0].id};
 if(kind==="blacksmith"&&n.type==="passage"){const nextMerchant=next.find(v=>v.type==="merchant"&&v.routeId!=="swift");if(nextMerchant)found={rid,id:n.id,next:nextMerchant.id,choice:"adv:smith-guard"};}
 if(kind==="riddle"&&o?.kind==="riddle"&&next.some(v=>v.type!=="boss"&&!v.livingOrigin))found={rid,id:n.id,choice:D.riddleAnswer(copy,x)};
 if(kind==="rescue"&&n.type==="elite"&&!A.blockadeAvailable(m,n)&&C.previewGoal(m,n,{branchEligible:!!A.livingVictoryTarget(m,n),canBlock:true,canRescue:true})?.id==="rescue"){const y=next.find(v=>v.type==="event");if(y)found={rid,id:n.id,next:y.id};}
 if(found)break;}if(found)break;}if(!found)throw Error("No story fixture "+kind);c.run.id=found.rid;selectedStage=floor;screen="map";render();return found;},battle:()=>battle,kill(){battle.round=2;for(const e of battle.enemies)e.hp=0;finishCurrentEnemy();}};\n boot();\n`);
};
runNative({domain:'living-story-'+scenario,intercept,fixture:async({page,hero,dismiss,tap,screenshot,phase})=>{
 const quiet=async()=>{for(let i=0;i<8;i++){await dismiss();await page.waitForTimeout(160);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return;}};
 const safeTap=async(sel)=>{for(let i=0;i<3;i++){try{await tap(sel);return}catch(e){if(i===2||!String(e).includes("tb-lira"))throw e;await quiet()}}};
 const read=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap;return {adventures:m?.living.adventures,combat:m?.living.combat,lore:c.progression?.livingLoreIds||[],branch:TowerboundExpeditionMap.availableNodes(m).find(n=>n.livingAdventure),hp:c.run.playerHp,silver:c.silver};});
 await hero({classId:'assassin',branch:'bleed',level:52});const f=await page.evaluate(s=>__storyQA.floor(s),scenario);await quiet();
 await safeTap('#tbRpg .tb-v2[data-screen="map"] .tb-gates-start[data-action="start"]');await page.locator('.tb-living-tower').waitFor();await quiet();
 const enter=async(id)=>{await safeTap('.tb-lt-card[data-living-choice="'+id+'"]');await safeTap('.tb-lt-enter');};
 phase('actual '+scenario+' decision');const before=await read();await enter(f.id);if(scenario==='blacksmith'){await page.locator('.tb-living-tower').waitFor();await enter(f.next);}
 if(scenario==='shrine'){
  await page.locator('[data-living-adventure-action="specialization-shrine"]').waitFor({timeout:2500});await screenshot('story-shrine');await safeTap('[data-living-adventure-action="specialization-shrine"]');
  assert.equal((await read()).combat.pending.shrine.effect,'strength');await page.locator('.tb-living-tower').waitFor();await enter(f.next);await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor();
  assert.equal((await read()).combat.pending.shrine,null);assert.equal(await page.evaluate(()=>__storyQA.battle().strength),1);return;
 }
 if(scenario==='rescue'){
  await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor();assert.equal(await page.evaluate(()=>__storyQA.battle().objective.id),'rescue');
  await page.evaluate(()=>__storyQA.kill());await page.locator('.tb-victory-overlay').waitFor();assert.equal((await read()).adventures.guide.kind,'rescued');await safeTap('[data-victory-continue]');await page.locator('[data-trial-reward]').first().waitFor();const reward=await page.locator('[data-trial-reward]').first().getAttribute('data-trial-reward');await safeTap('[data-trial-reward="'+reward+'"]');await page.locator('.tb-living-tower').waitFor();await enter(f.next);await page.locator('[data-living-adventure-action="adv:guide-help"]').waitFor();await screenshot('story-guide');await safeTap('[data-living-adventure-action="adv:guide-help"]');assert.equal((await read()).adventures.guide.remaining,0);return;
 }
 await page.locator('[data-living-adventure-action="'+f.choice+'"]').waitFor({timeout:2500});await screenshot('story-'+scenario);await safeTap('[data-living-adventure-action="'+f.choice+'"]');await page.locator('[data-expedition-node-action="continue"]').waitFor();
 const r=await read();if(scenario==='lore'){assert.equal(r.lore.length,1);assert.equal(r.adventures.fragments[0],r.lore[0]);await page.evaluate(()=>TowerboundSaveManager.save(TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>TowerboundRework?.state?.characters?.[0]?.progression?.livingLoreIds?.length===1);assert.deepEqual((await read()).lore,r.lore);await page.waitForFunction(()=>!!window.TowerboundProgression?.openMetaProgress);await page.evaluate(()=>TowerboundProgression.openMetaProgress());await safeTap('#tbProgressionOverlay [data-progress-tab="lore"]');await safeTap('#tbProgressionOverlay [data-lore-page="shards"]');await page.locator('.tb-living-lore .tbp-living-lore-entry').waitFor();await safeTap('.tb-living-lore .tbp-living-lore-entry summary');assert.equal(await page.locator('.tb-living-lore .tbp-living-lore-entry').getAttribute('open'),'');await screenshot('story-lore-archive');}
 else if(scenario==='riddle'||scenario==='class'){assert(r.branch,'accepted decision opens the actual alternate room');assert.equal(r.branch.type,scenario==='riddle'?'cache':'passage');}
 else if(scenario==='lira'){assert(r.silver>before.silver);assert.equal(r.adventures.pact.kind,'lira-deal');}
 else if(scenario==='blacksmith'){assert(r.silver<before.silver);assert.equal(r.adventures.pact.kind,'smith-guard');}
 else if(scenario==='rival'){assert(r.silver<before.silver);assert.equal(r.adventures.decisions.at(-1).action,'adv:rival-share');}
 console.log('STORY_NATIVE_PASS',scenario,JSON.stringify(r));
}});
