'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const scenario=process.env.TB_ADVENTURE_CASE||'cursed';
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__advQA={floor(kind){const c=live(),A=window.TowerboundExpeditionMap,D=window.TowerboundLivingAdventures,floor=173;c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;c.run.completedMapEvents=[];c.run.mapEvents={[floor]:null};c.run.expeditionMapAttempts={};let found=null;for(let i=0;i<3000;i++){const rid="adv-qa-"+kind+"-"+i,seed=String(c.id)+":"+floor+":"+rid+":attempt:0",m=A.createMap(floor,seed,{chapters:balance.chapters?.chapters,bossEvery:10});A.enableLiving(m);D.ensure(m,{questEnabled:true});if(m.living.adventures.quest)continue;for(const n of A.availableNodes(m)){if(n.routeId==="swift")continue;const copy=JSON.parse(JSON.stringify(m)),x=A.getNode(copy,n.id);A.selectNode(copy,x.id);const o=D.offer(copy,x,adventureContext(c));const next=x.next.map(id=>A.getNode(copy,id)).filter(Boolean);if(kind==="cursed"&&o?.kind==="cursed"){D.resolve(copy,x,"adv:cursed-open",adventureContext(c),()=>true);A.completeCurrentNode(copy);D.complete(copy,x,{outcome:x.type+"_claimed"});const y=next.find(v=>["passage","event","rest","cache","treasure","merchant"].includes(v.type));if(copy.living.adventures.hunt&&y)found={rid,id:n.id,next:y.id};}
 if(kind==="artifact"&&o?.kind==="burden"){const y=next.find(v=>v.type==="rest"||v.type==="event"&&["healing","seal_portal"].includes(v.eventKind));if(y)found={rid,id:n.id,next:y.id};}
 if(kind==="ambush"&&n.type==="rest"){const y=next.find(v=>["battle","elite"].includes(v.type)&&!A.blockadeAvailable(m,v));if(y)found={rid,id:n.id,next:y.id};}
 if(found)break;}if(found)break;}if(!found)throw Error("No adventure fixture "+kind);c.run.id=found.rid;selectedStage=floor;screen="map";render();return found;},battle:()=>battle};\n boot();\n`);
};
runNative({domain:'living-adventure-'+scenario,intercept,fixture:async({page,hero,dismiss,tap,screenshot,phase})=>{
 const quiet=async()=>{for(let i=0;i<8;i++){await dismiss();await page.waitForTimeout(160);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return;}};
 const safeTap=async(sel)=>{for(let i=0;i<3;i++){try{await tap(sel);return}catch(e){if(i===2||!String(e).includes("tb-lira"))throw e;await quiet()}}};
 const read=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap;return {id:m?.currentNodeId,adventures:m?.living.adventures,combat:m?.living.combat,xp:c.xp,silver:c.silver,hp:c.run.playerHp,bag:c.bag.map(i=>i.id),stage:c.run.stage?.expedition};});
 await hero({classId:'assassin',branch:'bleed',level:52});let fixture=await page.evaluate(s=>__advQA.floor(s),scenario);await quiet();
 await safeTap('#tbRpg .tb-v2[data-screen="map"] .tb-home-start-button');await page.locator('.tb-living-tower').waitFor();await quiet();
 const enter=async(id)=>{await safeTap('.tb-lt-card[data-living-choice="'+id+'"]');await safeTap('.tb-lt-enter');};
 const before=await read();
 phase('first real adventure room: '+scenario);await enter(fixture.id);
 if(scenario==='ambush'){
  await page.locator('[data-living-adventure-action="prepare-ambush"]').waitFor();await screenshot('ambush-choice');await safeTap('[data-living-adventure-action="prepare-ambush"]');
  assert.equal((await read()).combat.pending.ambush,true);if(process.env.TB_ADVENTURE_OPENING_ONLY==='1'){console.log('AMBUSH_PREP_NATIVE_PASS');return;}await page.locator('.tb-living-tower').waitFor();await enter(fixture.next);await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor();
  const result=await page.evaluate(()=>({block:__advQA.battle().cardBlock,flight:TowerboundRework.state.characters[0].run.expeditionMap.living.combat.flight}));assert(result.block>=6);assert.equal(result.flight.openingApplied,true);assert.equal((await read()).combat.pending.ambush,false);console.log('AMBUSH_REAL_PASS',JSON.stringify(result));return;
 }
 const action=scenario==='artifact'?'adv:artifact-carry':'adv:cursed-open';await page.locator('[data-living-adventure-action="'+action+'"]').waitFor();await screenshot(scenario+'-choice');await safeTap('[data-living-adventure-action="'+action+'"]');await page.locator('[data-expedition-node-action="continue"]').waitFor();let after=await read();
 if(scenario==='cursed'){
  assert(after.silver>before.silver);assert(after.xp>before.xp);assert.equal(after.adventures.debt.remaining,2);assert.equal(after.adventures.hunt.remaining,2);assert.equal(after.adventures.decisions.length,1);
 }else assert.equal(after.adventures.burden.sourceId,fixture.id);
 if(process.env.TB_ADVENTURE_OPENING_ONLY==='1'){console.log('ADVENTURE_OPENING_NATIVE_PASS',JSON.stringify(after));return;}
 await safeTap('[data-expedition-node-action="continue"]');await page.locator('.tb-living-tower').waitFor();await screenshot(scenario+'-status');await enter(fixture.next);
 phase('real follow-up adventure room');
 if(scenario==='artifact'){
  await page.locator('[data-living-adventure-action="adv:artifact-deliver"]').waitFor();await safeTap('[data-living-adventure-action="adv:artifact-deliver"]');await page.locator('[data-expedition-node-action="continue"]').waitFor();const end=await read();assert.equal(end.adventures.burden,null);assert(end.xp>after.xp);assert(end.silver>after.silver);assert.equal(end.adventures.decisions.length,2);console.log('ARTIFACT_REAL_PASS',JSON.stringify(end));return;
 }
 // Any normal noncombat resolution advances the debt and pursuer by exactly one.
 const actionUI=await page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap,n=TowerboundExpeditionMap.getNode(m,m.currentNodeId);return n.type;});
 if(actionUI==='rest'){await safeTap('[data-node-rest-heal]');}
 else if(actionUI!=='passage'){await safeTap('[data-expedition-node-action="leave"]');await safeTap('[data-expedition-node-action="continue"]');}
 const end=await read();assert.equal(end.adventures.debt.remaining,1);assert.equal(end.adventures.hunt.remaining,1);assert.equal(end.adventures.decisions.length,1);console.log('CURSED_REAL_PASS',JSON.stringify(end));
}});
