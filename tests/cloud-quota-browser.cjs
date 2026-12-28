'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const source=fs.readFileSync(path.resolve(__dirname,'../towerbound-cloud.js'),'utf8');
const instrumented=source.replace(/\nif\(!cfg\.url\|\|!cfg\.publishableKey\)init\(\);\nelse ensureAuthClient\(\)\.catch\(error=>\{[\s\S]*?\n\}\);\nwindow\.TowerboundCloudReady=/,`
window.__quotaQA={
 async login(remote){
  const copy=x=>JSON.parse(JSON.stringify(x));
  window.__mockRow=copy(remote);window.__mockWrites=[];window.__mockReads=[];window.__mockFailOnce=false;
  client={from(){return{select(fields){this.fields=fields;return this},eq(){return this},maybeSingle(){window.__mockReads.push(this.fields);if(window.__mockFailOnce){window.__mockFailOnce=false;return Promise.resolve({error:{code:'PGRST003',message:'Temporary read timeout'}})}const row=window.__mockRow;return Promise.resolve({data:this.fields==='revision,updated_at'?{revision:row.revision,updated_at:row.updated_at}:copy(row),error:null})},order(){return this},limit(){return Promise.resolve({data:[],error:null})}}},rpc(_name,body){window.__mockWrites.push(copy(body));if(body.p_expected_revision!==window.__mockRow.revision)return Promise.resolve({error:{code:'40001',message:'SAVE_CONFLICT'}});window.__mockRow={revision:window.__mockRow.revision+1,updated_at:'2026-12-28T01:01:00Z',save_data:copy(body.p_save_data)};return Promise.resolve({data:[{revision:window.__mockRow.revision}],error:null})}};
  await onSession({user:{id:'qa-storage-user',email:'qa@invalid.example'}},true);
 },
 state:()=>({conflict,savesReady,revision,journal:pendingConflict?.journal||null}),
};
window.TowerboundCloudReady=`);
assert.notEqual(source,instrumented);
const makeSave=(refine,reverse=false)=>{
 const characters=Array.from({length:6},(_,i)=>({id:'hero-'+i,name:'Hero '+i,level:51-i,xp:50000-i,silver:10000,progress:{highestEver:191-i,currentStage:192-i},gear:[{id:'dagger-'+i,refine}],bag:Array.from({length:180},(_,j)=>({id:'item-'+i+'-'+j,quantity:1,details:'x'.repeat(1050)}))}));
 const game=reverse?{account:{diamonds:434},characters}:{characters,account:{diamonds:434}};
 return {game:'towerbound-relic-arena',schemaVersion:1,savedAt:'fixture',keys:{'tb-rpg-v2':JSON.stringify(game)}};
};
(async()=>{
 const server=http.createServer((req,res)=>{if(req.url==='/cloud.js'){res.writeHead(200,{'Content-Type':'application/javascript'}).end(instrumented)}else res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body><script src="/cloud.js"></script>')});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
 for(const name of (process.env.TB_QUOTA_BROWSERS||'chromium,webkit').split(',')){
 const browser=await ({chromium,webkit})[name].launch({headless:true});
 try{
 for(const sourceChoice of ['remote','local','equal']){
  const ctx=await browser.newContext({viewport:{width:440,height:770},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const local=makeSave(12),cloud=makeSave(sourceChoice==='equal'?12:10,true),base=makeSave(8);
  await page.goto('http://127.0.0.1:'+server.address().port);
  const started=await page.evaluate(({local,cloud,base})=>{
   const userId='qa-storage-user';localStorage.setItem('tb-cloud-user-id',userId);localStorage.setItem('tb-cloud-revision','19988');
   localStorage.setItem('tb-rpg-v2',local.keys['tb-rpg-v2']);
   let baselineStored=false,backupStored=false;
   try{localStorage.setItem('tb-cloud-synced-base-v1',JSON.stringify({userId,revision:19988,snapshot:base}));baselineStored=true}catch(e){if(e.name!=='QuotaExceededError')throw e}
   try{localStorage.setItem('tb-cloud-local-backup-v1',JSON.stringify({userId,snapshot:local}));backupStored=true}catch(e){if(e.name!=='QuotaExceededError')throw e}
   // Native quota varies. Deliberately ensure one combined archive won't fit
   // while the actual account and legacy backup are retained.
   let quota=false;try{localStorage.setItem('tb-test-attempt',JSON.stringify({local,remote:{revision:19989,save_data:cloud}}))}catch(e){quota=e.name==='QuotaExceededError'}finally{localStorage.removeItem('tb-test-attempt')}
   if(!quota){
    // Use a quota shim only for localStorage archive writes on browsers with larger quota.
    const raw=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(String(k).startsWith('tb-cloud-conflict-v1:'))throw new DOMException('storage quota','QuotaExceededError');return raw.apply(this,arguments)};
   }
   return {nativeQuota:quota,baselineStored,backupStored};
  },{local,cloud,base});
  console.log(name,sourceChoice,started);
  await page.evaluate(cloud=>window.__quotaQA.login({revision:19989,updated_at:'2026-12-28T01:00:00Z',save_data:cloud}),cloud);
  const state=()=>page.evaluate(()=>window.__quotaQA.state());
  const readArchive=key=>page.evaluate(key=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('towerbound-cloud-archive-v1',1);open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{const db=open.result,tx=db.transaction('records','readonly'),req=tx.objectStore('records').get(key);let value;req.onsuccess=()=>{value=req.result};tx.oncomplete=()=>{db.close();resolve(value?JSON.parse(value):null)};tx.onerror=()=>{db.close();reject(tx.error)}};
  }),key);
  if(sourceChoice==='equal'){
   assert.equal((await state()).conflict,false,'JSON property order is not a progress conflict');
   assert.equal((await state()).savesReady,true);
  }else{
   assert.equal((await state()).conflict,true);
   const journal=(await state()).journal;assert.equal(journal?.kind,'idb','large conflict archive must be in durable IndexedDB');
   const original=await readArchive(journal.key);
   assert.equal(original.local.keys['tb-rpg-v2'],local.keys['tb-rpg-v2']);
   assert.equal(original.remote.save_data.keys['tb-rpg-v2'],cloud.keys['tb-rpg-v2']);
   const id=sourceChoice==='local'?'#tbCloudUseLocal':'#tbCloudUseRemote';
   if(sourceChoice==='remote'){
    const readsBefore=await page.evaluate(()=>window.__mockReads.length);
    await page.evaluate(()=>window.__mockFailOnce=true);
    await page.locator(id).tap();
    await page.waitForFunction(()=>document.querySelector('#tbCloudMessage').dataset.kind==='error'&&!document.querySelector('#tbCloudUseRemote').disabled);
    const failed=await page.evaluate(()=>({game:localStorage.getItem('tb-rpg-v2'),writes:window.__mockWrites.length,ready:window.__quotaQA.state().savesReady}));
    assert.equal(failed.game,local.keys['tb-rpg-v2']);assert.equal(failed.writes,0);assert.equal(failed.ready,false);
    await page.locator(id).tap();
    await page.waitForFunction(()=>window.__quotaQA.state().savesReady,{},{timeout:20000});
    assert.deepEqual(await page.evaluate(n=>window.__mockReads.slice(n),readsBefore),['revision,updated_at','revision,updated_at'],'retry uses only version metadata');
   }else await page.locator(id).tap();
   await page.waitForFunction(()=>window.__quotaQA.state().savesReady,{},{timeout:20000});
   const result=await page.evaluate(()=>({game:JSON.parse(localStorage.getItem('tb-rpg-v2')),writes:window.__mockWrites.length,server:window.__mockRow,storageKeys:Object.keys(localStorage)}));
   assert.equal(result.game.characters.length,6);
   assert.equal(result.game.characters[0].gear[0].refine,sourceChoice==='local'?12:10);
   assert.equal(result.writes,sourceChoice==='local'?1:0);
   assert.equal(JSON.parse(result.server.save_data.keys['tb-rpg-v2']).characters[0].gear[0].refine,sourceChoice==='local'?12:10);
   const persistedRemote=result.server;
   await page.reload();await page.evaluate(row=>window.__quotaQA.login(row),persistedRemote);
   assert.equal((await state()).savesReady,true,'reopen accepts selected save');
   assert.equal((await state()).conflict,false,'no repeated conflict on reopen');
   const retained=await readArchive(journal.key);
   assert.equal(retained.local.keys['tb-rpg-v2'],local.keys['tb-rpg-v2'],'local original preserved after reload');
   assert.equal(retained.remote.save_data.keys['tb-rpg-v2'],cloud.keys['tb-rpg-v2'],'remote original preserved after reload');
  }
  assert.equal(errors.length,0,errors.join('; '));await ctx.close();
 }
 }finally{await browser.close()}
 }
 }finally{server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
