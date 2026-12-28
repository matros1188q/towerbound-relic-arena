'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace('function notify(message){','function notify(message){window.__ltNotices=(window.__ltNotices||[]).concat(String(message));').replace(marker,'\n window.__ltQA={floor(n){const c=live();c.progress.currentStage=n;c.progress.highestEver=n-1;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;c.run.completedMapEvents=[];selectedStage=n;screen="map";render();},battle:()=>battle,kill(){for(const e of battle.enemies)e.hp=0;finishCurrentEnemy();},open:()=>showExpeditionMap(),render:()=>renderExpeditionMap()};\n boot();\n');
};
runNative({domain:'living-tower',intercept,fixture:async({page,hero,dismiss,tap,screenshot,phase})=>{
 const mapState=()=>page.evaluate(()=>{const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap,A=TowerboundExpeditionMap;return {id:m?.currentNodeId,world:m?.living?.world,choices:m?A.availableNodes(m).map(n=>({id:n.id,type:n.type,goal:!!A.livingVictoryTarget(m,n)&&!A.blockadeAvailable(m,n)})):[],fork:m?.living?.victoryFork,combat:m?.living?.combat,path:m?.living?.path,hp:c.run.playerHp,xp:c.xp,silver:c.silver,stage:c.run.stage?.stage};});
 const quiet=async()=>{
  for(let i=0;i<10;i++){await dismiss();await page.waitForTimeout(180);
   if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count()){await page.waitForTimeout(180);if(!await page.locator('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden),.tb-level-up-modal,.tb-levelup-burst').filter({visible:true}).count())return;}
  }
 };
 const safeTap=async(selector)=>{for(let i=0;i<4;i++){if(i>0||selector===home||selector.includes('data-action="play"'))await quiet();try{
  // Static cards use a single actual hit check immediately followed by a native
  // touchscreen event. No flaky second locator round-trip while WebKit paints.
  if(selector.startsWith(".tb-lt-card")){
   const loc=page.locator(selector);await loc.waitFor({state:"visible"});
   const hit=await loc.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.35;return {x,y,ok:x>0&&y>0&&x<innerWidth&&y<innerHeight&&el.contains(document.elementFromPoint(x,y))};});
   if(hit.ok){await page.touchscreen.tap(hit.x,hit.y);return;}
  }
  await tap(selector);return;
 }catch(e){if(i===3||!String(e).includes("tb-lira"))throw e;}}};
 await hero({classId:"assassin",branch:"bleed",level:52});await page.evaluate(()=>__ltQA.floor(173));await quiet();
 phase('touch ordinary route and view actual choices');
 const home='#tbRpg .tb-v2[data-screen="map"] .tb-gates-start[data-action="start"]';
 for(let i=0;i<3;i++){await safeTap(home);try{await page.locator('.tb-living-tower').waitFor({timeout:5000});break}catch(e){if(i===2)throw e;}}
 await page.locator('.tb-living-tower').waitFor();await dismiss();
 let a=await mapState();assert.equal(a.id,'start');assert.equal(a.world,'real');assert.equal(a.choices.length,3);
 await page.locator('.tb-living-tower .tb-lt-bg').evaluate(img=>img.decode());await page.locator('.tb-living-tower .tb-lt-avatar').evaluate(img=>img.decode());
 for(const img of await page.locator('.tb-lt-card-image img').all())await img.evaluate(i=>i.decode());
 const geometry=await page.evaluate(()=>{const a=document.querySelector('.tb-lt-enter').getBoundingClientRect(),b=document.querySelector('.tb-lt-screen').getBoundingClientRect();return {a:{y:a.y,bottom:a.bottom,w:a.width},b:{height:b.height},viewport:innerHeight}});assert.ok(geometry.a.bottom<=geometry.viewport&&geometry.a.y>=0&&geometry.a.w>260&&geometry.b.height>=geometry.viewport-2,JSON.stringify(geometry));
 await screenshot('living-real');
 phase('choose reflection via actual touch, no reward or progression change');
 await safeTap('.tb-living-tower button[data-living-world="reflection"]');let b=await mapState();assert.equal(b.world,'reflection');assert.equal(a.id,b.id);assert.equal(a.xp,b.xp);assert.equal(a.silver,b.silver);assert.deepEqual(b.choices.map(x=>x.id),a.choices.map(x=>'mirror-'+x.id));
 await page.locator('.tb-living-tower .tb-lt-bg').evaluate(img=>img.decode());
 await screenshot('living-reflection');
 // At least one first reflection or ordinary choice supports a fast-victory branch.
 let pick=b.choices.find(x=>x.goal);
 if(!pick){await safeTap('.tb-living-tower button[data-living-world="real"]');b=await mapState();pick=b.choices.find(x=>x.goal);}
 assert(pick,'deterministic fixture must offer a combat with a next room');
 await safeTap('.tb-lt-card[data-living-choice="'+pick.id+'"]');assert.equal((await mapState()).id,'start','preview is not movement');assert.equal(await page.locator('.tb-lt-enter').getAttribute('data-expedition-node'),pick.id);
 phase('enter selected encounter using the actual confirm control');
 await page.evaluate(()=>{window.__ltTouch=[];for(const name of ['touchstart','touchend','click'])document.addEventListener(name,e=>{const b=e.target?.closest?.('button');window.__ltTouch.push({name,action:b?.dataset?.action,node:b?.dataset?.expeditionNode,cls:b?.className});},true);});
 for(let i=0;i<2;i++){
  await safeTap('.tb-lt-enter');
  try{await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor({timeout:12000});break;}
  catch(e){const trace=await page.evaluate(()=>({notices:window.__ltNotices?.slice(-8),touch:window.__ltTouch?.slice(-8),node:TowerboundRework.state.characters[0].run.expeditionMap.currentNodeId,stage:TowerboundRework.state.characters[0].run.stage?.expedition,screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,battle:!!__ltQA.battle(),overlay:!!document.querySelector('.tb-living-tower'),lira:!!document.querySelector('.tb-lira-pop:not([aria-hidden=true]):not(.is-hidden)')}));console.log('LIVING_ENTER_TRACE',JSON.stringify(trace));
   if(i!==0||trace.node!=='start'||!trace.lira||!trace.overlay)throw e;await quiet();
  }
 }
 assert.equal((await mapState()).id,pick.id);
 await page.waitForFunction(()=>!!__ltQA.battle()?.enemies?.length);
 if(process.env.TB_LIVING_MAP_ONLY==='1'){console.log('LIVING_MAP_ONLY',JSON.stringify({before:a,after:await mapState(),geometry}));return;}
 // This test-only zero-HP fixture exercises the production reward + victory resolver.
 phase('real combat completion opens one additional branch');
 const rounds=Number(process.env.TB_LIVING_ROUNDS)||3;await page.evaluate(n=>{__ltQA.battle().round=n;__ltQA.kill();},rounds);
 await page.locator('.tb-victory-overlay').waitFor({timeout:10000});let after=await mapState();const receipt=after.combat.receipts.at(-1);assert.equal(receipt.won,true);assert.equal(receipt.round,rounds);if(receipt.goalWon){assert(after.fork,'real completed goal must open a branch');assert(after.choices.some(n=>n.id===after.fork.id&&n.type==='cache'));assert.equal(after.fork.rounds,rounds);assert.equal(after.fork.goalId,receipt.goalId);}else assert.equal(after.fork,null,'an unmet goal cannot open a hidden path');if(receipt.goalId==='swift')assert.equal(receipt.goalWon,rounds<=3);assert.equal(after.path.at(-1),pick.id);
 await safeTap('[data-victory-continue]');for(let i=0;i<8;i++){await quiet();if(await page.locator('.tb-living-tower').isVisible())break;if(await page.locator('[data-card-reward-skip]').first().isVisible()){await safeTap('[data-card-reward-skip]');continue;}if(await page.locator('[data-trial-reward]').first().isVisible()){await safeTap('[data-trial-reward]');continue;}if(await page.locator(home).isVisible()){await safeTap(home);continue;}await page.waitForTimeout(300);}await page.locator('.tb-living-tower').waitFor({timeout:5000});
 await page.waitForTimeout(950);await screenshot('living-after-victory');
 const snapshot=await mapState();
 // Re-render the same saved map. The alternate branch and route receipt are stable.
 await page.evaluate(()=>__ltQA.render());assert.deepEqual(await mapState(),snapshot);
  if(snapshot.fork&&process.env.TB_LIVING_RELOAD==="1"){
  phase('persist the real map through game save manager and reload');
  await page.evaluate(()=>TowerboundSaveManager.save(TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__ltQA&&window.TowerboundRework?.state?.characters?.[0]?.run?.expeditionMap?.living?.victoryFork);
  const bootRestored=await mapState();assert.deepEqual(bootRestored.path,snapshot.path);assert.deepEqual(bootRestored.fork,snapshot.fork);await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));await dismiss();await safeTap('#tbRpg [data-action="play"]');await page.locator(home).waitFor();await safeTap(home);await page.locator('.tb-living-tower').waitFor({timeout:10000});await dismiss();
  const restored=await mapState();assert.deepEqual(restored.path,snapshot.path);assert.deepEqual(restored.fork,snapshot.fork);assert.equal(restored.world,snapshot.world);assert.equal(restored.xp,snapshot.xp);assert.equal(restored.silver,snapshot.silver);
  phase('enter and claim the new cache exactly once');
  await safeTap('.tb-lt-card[data-living-choice="'+restored.fork.id+'"]');await safeTap('.tb-lt-enter');
  await page.locator('.tb-map-event-overlay [data-expedition-node-action="claim"]').waitFor();
  await tap('.tb-map-event-overlay [data-expedition-node-action="claim"]');
  await page.locator('.tb-map-event-overlay [data-expedition-node-action="continue"]').waitFor();
  const claimed=await mapState();assert.equal(claimed.id,restored.fork.id);assert(claimed.xp>restored.xp);assert(claimed.silver>restored.silver);
  await tap('[data-expedition-node-action="continue"]');await page.locator('.tb-living-tower').waitFor();
  assert.equal((await mapState()).choices.some(n=>n.id===restored.fork.id),false);
 }
 console.log('LIVING_NATIVE' ,JSON.stringify({before:a,reflection:b,after,geometry}));
}});
