'use strict';
// Regression from manual mobile test: opening an unlocked floor from the
// tower overview during an unfinished expedition must resume the live floor,
// not rebuild its map and erase the visited rooms.
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){
 const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);
 chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});
}
runNative({domain:'expedition-stage-coherence',fixture:async({page,hero,dismiss,tap,phase})=>{
 await hero({classId:'dragonkin',branch:null});
 await page.evaluate(()=>{
  const c=TowerboundRework.state.characters[0];
  c.progress.currentStage=2;c.progress.highestEver=4;
  TowerboundReworkUI.showMap();
 });
 await dismiss();
 const selectFloor=async floor=>{
  await tap('[data-action="tower-map-focus"]');
  await tap('.tb-tower-map-overlay .tb-tower-floor-node[data-stage="'+floor+'"]');
  await page.locator('.tb-living-tower').waitFor();
 };
 const read=()=>page.evaluate(()=>{
  const s=TowerboundBalanceQA.snapshot(),c=s.character,m=c.run.expeditionMap;
  return {selected:s.selectedStage,current:c.progress.currentStage,stage:c.run.stage?.stage,map:m?.stage,seed:m?.seed,path:m?.living?.path,room:m?.currentNodeId,silver:c.silver,attempts:c.run.expeditionMapAttempts};
 });
 phase('existing stage and its first completed room');
 await selectFloor(2);
 let first=await read();assert.equal(first.stage,2);assert.equal(first.map,2);assert.equal(first.selected,2);
 // A visited room is established in the disposable fixture, to prove that
 // the UI floor selector cannot replace a real existing route.
 await page.evaluate(()=>{
  const c=TowerboundRework.state.characters[0],m=c.run.expeditionMap,A=TowerboundExpeditionMap;
  const n=A.availableNodes(m)[0];
  if(!n)throw Error('No available room in regression fixture');
  A.selectNode(m,n.id);A.completeCurrentNode(m);
  TowerboundSaveManager.save(TowerboundRework.state);
 });
 const before=await read();assert.ok(before.path.length>=2);
 await tap('.tb-living-tower [data-action="expedition-back"]');
 phase('try selecting a different unlocked floor while live stage 2 persists');
 await selectFloor(5);
 const after=await read();
 assert.deepEqual(after,before,'Selecting unlocked floor 5 during live floor 2 must preserve the stage, selected floor, existing map and path, without granting currency');
 assert.match(await page.locator('.tb-living-tower').innerText(),/ЭТАЖ\s*2/);
 phase('reopen home and preserve original route');
 await tap('.tb-living-tower [data-action="expedition-back"]');
 await tap('.tb-gates-start[data-action="start"]');
 await page.locator('.tb-living-tower').waitFor();
 assert.deepEqual(await read(),before);
 phase('recover a persisted mismatched map without changing the engine stage');
 await tap('.tb-living-tower [data-action="expedition-back"]');
 // Reproduce a legacy save already damaged by the old UI. The original
 // room path no longer exists in that save; do not pretend to restore it.
 await page.evaluate(()=>{
  const c=TowerboundRework.state.characters[0],A=TowerboundExpeditionMap;
  c.run.expeditionMap=A.createMap(5,String(c.id)+':5:'+String(c.run.id)+':attempt:0',{});
  TowerboundSaveManager.save(TowerboundRework.state);
 });
 await tap('.tb-gates-start[data-action="start"]');
 await page.locator('.tb-living-tower').waitFor();
 const recovered=await read();
 assert.equal(recovered.stage,2);assert.equal(recovered.map,2);assert.equal(recovered.selected,2);
 assert.equal(recovered.silver,before.silver);
 phase('no active stage: legitimate unlocked floor selection remains available');
 await tap('.tb-living-tower [data-action="expedition-back"]');
 await page.evaluate(()=>{
  const c=TowerboundRework.state.characters[0];
  c.run.stage=null;c.run.expeditionMap=null;c.run.active=false;
  TowerboundReworkUI.showMap();
 });
 await selectFloor(5);
 const fresh=await read();
 assert.equal(fresh.stage,5);assert.equal(fresh.map,5);assert.equal(fresh.selected,5);
 assert.match(await page.locator('.tb-living-tower').innerText(),/ЭТАЖ\s*5/);
 phase('late-floor progress plaque stays wide enough for its actual label');
 await tap('.tb-living-tower [data-action="expedition-back"]');
 await page.evaluate(()=>{const c=TowerboundRework.state.characters[0];c.run.stage=null;c.run.expeditionMap=null;c.run.active=false;c.progress.currentStage=250;c.progress.highestEver=249;TowerboundReworkUI.showMap();});
 const label=page.locator('.tb-gates-progress-label');await label.waitFor();assert.match(await label.innerText(),/250\s*\/\s*250/);
 const plaque=await label.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,text:el.innerText}));assert(plaque.scroll<=plaque.width+1,JSON.stringify(plaque));
}});
