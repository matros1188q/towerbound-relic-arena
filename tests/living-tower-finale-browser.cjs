'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const scenario=process.env.TB_FINALE_CASE||'ritual';const quietQuest=process.env.TB_QUEST_QUIET==="1";
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__finaleQA={floor(kind,processQuiet){const c=live(),A=window.TowerboundExpeditionMap,D=window.TowerboundLivingAdventures,E=window.TowerboundLivingEvolution,C=window.TowerboundLivingCombatRules,floor=173;
 c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;c.run.completedMapEvents=[];c.run.mapEvents={[floor]:null};c.run.expeditionMapAttempts={};let found=null;
 const reset=(rid,m)=>{c.run.id=rid;c.run.stage=null;c.run.expeditionMap=m;engine.beginStage(c.id,floor);E.ensure(m,livingEvolutionProfile(c,m,true).data);C.ensure(m);};
 const clear=(m,n)=>{A.selectNode(m,n.id);const fight=["battle","elite"].includes(n.type);if(fight){engine.setExpeditionEncounter(c.id,n.type==="elite"?"elite":"normal",false,false);engine.finishEnemy(c.id,{targetIndex:0});}
 completeLivingCurrentNode(c,m,fight?"battle_won":n.type==="event"?(n.eventKind==="seal_portal"?"portal_sealed":n.eventKind==="destroy_portal"?"portal_destroyed":"event_investigated"):"completed");};
 for(let i=0;i<1000;i++){const rid="finale-qa-"+kind+"-"+i,seed=String(c.id)+":"+floor+":"+rid+":attempt:0",m=A.createMap(floor,seed,{chapters:balance.chapters?.chapters,bossEvery:10});A.enableLiving(m);D.ensure(m,{questEnabled:true});
  if(kind==="quest"){if(m.living.adventures.quest?.phase!=="active")continue;for(const x of A.availableNodes(m).filter(n=>(kind==="quest"&&processQuiet?["passage","rest"]:["passage","rest","battle","elite"]).includes(n.type)&&!A.blockadeAvailable(m,n))){const probe=JSON.parse(JSON.stringify(m));A.selectNode(probe,x.id);A.completeCurrentNode(probe);D.complete(probe,A.getNode(probe,x.id),{outcome:"completed"});const y=A.availableNodes(probe).find(n=>["passage","rest"].includes(n.type));if(y){found={rid,id:x.id,next:y.id,firstType:x.type,nextType:y.type};break;}}if(found)break;continue;}
  if(m.living.adventures.quest)continue;
  if(kind==="guardian"){const n=A.availableNodes(m).find(n=>n.type==="event"&&n.eventKind==="seal_portal"&&n.routeId!=="swift");if(n){found={rid,id:n.id};break;}continue;}
  if(kind==="ritual"){
    // Inspect graph first. Fixture executes real room settlements on the chosen route only.
    const nodes=m.nodes.filter(n=>n.routeId==="danger"&&!n.livingOrigin);
    if(nodes.length<3)continue;
    const probe=JSON.parse(JSON.stringify(m));const profile=E.createProfile();E.ensure(probe,profile);
    let safety=0;while(!A.availableNodes(probe).some(x=>x.type==="boss")&&safety++<10){const choice=A.availableNodes(probe).find(x=>x.routeId==="danger"&&!x.livingEvolution&&!x.livingAdventure);if(!choice)break;
      A.selectNode(probe,choice.id);A.completeCurrentNode(probe);E.complete(probe,choice.id,profile,{outcome:["battle","elite"].includes(choice.type)?"battle_won":choice.type==="event"?(choice.eventKind==="seal_portal"?"portal_sealed":choice.eventKind==="destroy_portal"?"portal_destroyed":"event_investigated"):"completed"});if(probe.living.evolution.runes.real&&!probe.living.evolution.runes.reflection&&probe.living.world==="real")A.setLivingWorld(probe,"reflection");}
    if(!probe.living.evolution.runes.real||!probe.living.evolution.runes.reflection||!A.availableNodes(probe).some(x=>x.type==="boss"))continue;
    reset(rid,m);for(const id of probe.living.path.slice(1)){const n=A.getNode(m,id);if(!n||!A.availableNodes(m).some(x=>x.id===id))throw Error("route fixture drift");clear(m,n);if(m.living.evolution.runes.real&&!m.living.evolution.runes.reflection&&m.living.world==="real")A.setLivingWorld(m,"reflection");}
    if(!engine.livingRitualOffer(c.id))throw Error("ritual receipt failed");found={rid,id:"boss",prepared:true};break;
  }
  if(kind==="echo"){A.setLivingWorld(m,"reflection");const n=A.availableNodes(m).find(n=>["battle","elite"].includes(n.type)&&!A.blockadeAvailable(m,n));if(!n)continue;
    reset(rid,m);A.selectNode(m,n.id);const plan=engine.setExpeditionEncounter(c.id,n.type==="elite"?"elite":"normal",false,false);
    assignChapterEnvironment(c,m,n);applyEventEncounter(c,plan);applyTeamTactics(c,plan);const context=livingCombatContext(c,m,n);
    if(c.run.stage.mobs.some(mob=>C.planEcho(m,n,mob,context))){found={rid,id:n.id,echoPlan:plan};break;}
  }
 }if(!found)throw Error("No finale fixture "+kind);
 if(kind==="echo"){beginExpeditionBattle(found.echoPlan);return found;}
 if(!found.prepared)c.run.id=found.rid;selectedStage=floor;screen="map";save();render();return found;
 },battle:()=>battle,kill(){battle.round=3;for(const e of battle.enemies)e.hp=0;finishCurrentEnemy();},advanceToGate(){const c=live(),m=c.run.expeditionMap,A=window.TowerboundExpeditionMap;while(!A.availableNodes(m).some(n=>n.type==="boss")){const n=A.availableNodes(m).find(x=>!x.livingOrigin)||A.availableNodes(m)[0];if(!n)throw Error("no path");A.selectNode(m,n.id);if(["battle","elite"].includes(n.type)){engine.setExpeditionEncounter(c.id,n.type==="elite"?"elite":"normal",false,false);engine.finishEnemy(c.id,{targetIndex:0});}completeLivingCurrentNode(c,m,["battle","elite"].includes(n.type)?"battle_won":"completed");}save();renderExpeditionMap();}};\n boot();\n`);
};
runNative({domain:'living-finale-'+scenario,intercept,fixture:async({page,hero,dismiss,tap,screenshot,phase})=>{
 const quiet=async()=>{for(let i=0;i<8;i++){await dismiss();await page.waitForTimeout(160);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return;}};
 const safeTap=async(sel)=>{for(let i=0;i<3;i++){try{await tap(sel);return}catch(e){if(i===2||!String(e).includes("tb-lira"))throw e;await quiet()}}};
 const read=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap;return {stage:c.progress.currentStage,hp:c.run.playerHp,xp:c.xp,silver:c.silver,kills:c.stats.kills,ritual:m?.living.ritual,quest:m?.living.adventures?.quest,combat:m?.living.combat,mobs:c.run.stage?.mobs,mapDone:m?.completed};});
 await hero({classId:'assassin',branch:'bleed',level:52});const f=await page.evaluate(([s,q])=>__finaleQA.floor(s,q),[scenario,quietQuest]);await quiet();
 if(scenario==='echo'){
  await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor();const r=await read();assert(r.mobs.some(x=>x.livingEcho&&['mirror','summoner','bomber'].includes(x.tactic)));assert.match(await page.locator('.new-enemy-tactic').first().textContent(),/Эхо/);await screenshot('finale-echo');return;
 }
 await safeTap('#tbRpg .tb-v2[data-screen="map"] .tb-gates-start[data-action="start"]');await page.locator('.tb-living-tower').waitFor();await quiet();
 const enter=async(id)=>{await safeTap('.tb-lt-card[data-living-choice="'+id+'"]');await safeTap('.tb-lt-enter');};
 phase('actual '+scenario+' final mechanic');
 if(scenario==='ritual'){
  await safeTap('.tb-lt-card[data-living-choice="boss"]');await safeTap('[data-living-panel="runes"]');await page.locator('[data-living-ritual]').waitFor();await screenshot('finale-ritual');const before=await read();await safeTap('[data-living-ritual]');await page.locator('.tb-victory-overlay').waitFor();const after=await read();assert.equal(after.stage,before.stage+1);assert.equal(after.kills,before.kills);assert(after.ritual);assert(after.mapDone);assert(after.hp<before.hp);assert(after.xp>before.xp);assert(after.silver>before.silver);return;
 }
 if(scenario==='guardian'){
  await enter(f.id);await page.locator('[data-expedition-node-action="seal-portal"]').waitFor();await safeTap('[data-expedition-node-action="seal-portal"]');await page.locator('[data-expedition-node-action="continue"]').waitFor();assert.equal((await read()).combat.pending.sealCount,1);await safeTap('[data-expedition-node-action="continue"]');await page.locator('.tb-living-tower').waitFor();await page.evaluate(()=>__finaleQA.advanceToGate());await enter('boss');await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor();const after=await read();assert(after.mobs.every(x=>x.trialHpMultiplier===.95));assert.equal(after.combat.pending.sealCount,0);await screenshot('finale-guardian');return;
 }
 assert((await read()).quest?.phase==='active');assert.equal(await page.locator('[data-living-world="real"]').isDisabled(),true);await screenshot('finale-quest');
 const completeRoom=async(id,type)=>{await enter(id);if(type==='rest'){await safeTap('[data-node-rest-heal]');}else if(['battle','elite'].includes(type)){await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor();await page.evaluate(()=>__finaleQA.kill());await page.locator('.tb-victory-overlay').waitFor();await safeTap('[data-victory-continue]');if(await page.locator('[data-trial-reward]').count()){const reward=await page.locator('[data-trial-reward]').first().getAttribute('data-trial-reward');await safeTap('[data-trial-reward="'+reward+'"]');}}await page.locator('.tb-living-tower').waitFor();};
 await completeRoom(f.id,f.firstType);assert.equal((await read()).quest.remaining,1);assert.equal(await page.locator('[data-living-world="real"]').isDisabled(),true);
 await completeRoom(f.next,f.nextType);assert.equal((await read()).quest.phase,'completed');assert.equal(await page.locator('[data-living-world="real"]').isDisabled(),false);await safeTap('[data-living-world="real"]');assert.equal(await page.locator('.tb-lt-screen').getAttribute('data-living-world'),'real');await screenshot('finale-quest-complete');
}});
