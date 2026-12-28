'use strict';
// Isolated mobile Chromium. No live accounts/cloud. The only test injection creates/opens a real route fixture;
// actual node taps, player end-turn clicks, asynchronous enemy queues, victory and map rendering are production.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(path.basename(f)==='rpg-rework-ui.js'){
  const src=b.toString(),marker=' boot();';assert.ok(src.includes(marker));b=src.replace(marker,`window.__secretFixture={open:floor=>{selectedStage=floor;screen="map";showExpeditionMap()},preview:renderExpeditionMap,weaken:()=>{const c=live(),enemy=battle.enemies.find(e=>e.alive);enemy.hp=1;enemy.shield=0;enemy.block=0;battle.targetIndex=enemy.index;loadBattleEnemy(enemy.index);c.hand=[createCardInstance("strike")];c.currentEnergy=3;render()}};boot();`);
 }res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;for(const height of [956,770]){const page=await browser.newPage({viewport:{width:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__secretFixture&&window.TowerboundExpeditionMap);
  const fixture=await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine(),M=window.TowerboundExpeditionMap,floor=17;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',40);const c=E.state.characters[0];c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;E.beginStage(c.id,floor);c.run.playerHp=E.maxHp(c);c.run.completedMapEvents=[floor];c.run.mapEvents={[floor]:null};const seed=String(c.id)+':'+floor+':'+String(c.run.id||'run')+':attempt:0',map=M.createMap(floor,seed,{bossEvery:E.balance.map.boss_every,chapters:E.balance.chapters.chapters,attempt:0,secretFloorAvailable:E.canUseSecretFloor(c.id,floor)}),node=map.nodes.find(x=>x.secretFloor);if(!node)throw Error('Missing secret');c.run.expeditionMap=map;window.__secretFixture.open(floor);return{floor,nodeId:node.id,rejoin:node.secretRejoin,source:node.secretFrom};});
  const node=page.locator('[data-living-choice="'+fixture.nodeId+'"]');assert.equal(await node.count(),0,'hidden before discovery');
  await page.evaluate(f=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0],M=window.TowerboundExpeditionMap,map=c.run.expeditionMap;while(map.currentNodeId!==f.source){const next=M.availableNodes(map).find(x=>x.routeId==='standard');M.selectNode(map,next.id);M.completeCurrentNode(map);}window.__secretFixture.preview();},fixture);
  await node.waitFor();assert.equal(await node.isEnabled(),true);assert.match(await node.getAttribute('aria-label'),/Тайный зал/);assert.match(await node.innerText(),/ТАЙНЫЙ|Тайный зал/i);
  const box=await node.boundingBox();assert.ok(box&&box.width>15&&box.x>=0&&box.x+box.width<=440);
  const tap=async loc=>{const l=page.locator('.tb-lira-pop:not([aria-hidden="true"])');if(await l.isVisible())await l.locator('.tb-lira-close').tap();await loc.tap({timeout:5000});};
  await tap(node);await tap(page.locator('.tb-lt-enter[data-expedition-node="'+fixture.nodeId+'"]'));await page.locator('.new-hero-stage-img').waitFor({state:'attached'});
  const before=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{stage:c.progress.currentStage,highest:c.progress.highestEver,boss:c.stats.boss_kills||0,kills:c.stats.kills||0,marker:c.run.stage.secretFloorNodeId,final:c.run.stage.expeditionFinal}});
  assert.equal(before.marker,fixture.nodeId);assert.equal(before.final,false);
  await page.evaluate(()=>window.__secretFixture.weaken());await tap(page.locator('[data-card-play="0"]'));const victory=page.locator('.tb-victory-overlay');await victory.waitFor({state:'visible',timeout:15000});
  const after=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0],m=c.run.expeditionMap;return{stage:c.progress.currentStage,highest:c.progress.highestEver,boss:c.stats.boss_kills||0,kills:c.stats.kills||0,receipts:c.secretFloorReceipts,available:window.TowerboundExpeditionMap.availableNodes(m).map(x=>x.id)}});assert.equal(after.stage,before.stage);assert.equal(after.highest,before.highest);assert.equal(after.boss,before.boss);assert.equal(after.kills,before.kills+1);assert.deepEqual(after.receipts,[fixture.floor]);assert.deepEqual(after.available,[fixture.rejoin]);
  await tap(victory.locator('[data-victory-continue]'));
  for(let i=0;i<8;i++){
   if(await page.locator('.tb-living-tower').isVisible())break;
   const selectors=['.card-reward-overlay [data-card-reward-skip]','[data-trial-reward]','#tbRpg .tb-v2[data-screen="map"] .tb-home-start-button'];
   let handled=false;for(const selector of selectors){const button=page.locator(selector).first();if(await button.isVisible()){await tap(button);handled=true;break}}
   if(!handled)await page.waitForTimeout(300);
  }
  const successor=page.locator('[data-living-choice="'+fixture.rejoin+'"]');await successor.waitFor();assert.ok(await successor.isEnabled());assert.equal(await node.count(),0);
  await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.classId==='assassin');await page.evaluate(floor=>window.__secretFixture.open(floor),fixture.floor);await successor.waitFor();assert.ok(await successor.isEnabled());assert.equal(await node.count(),0);assert.equal(await page.evaluate(()=>window.TowerboundRework.canUseSecretFloor(window.TowerboundRework.state.characters[0].id,17)),false);
  assert.deepEqual(errors,[]);console.log(height,'secret branch actual fight + receipt + rejoin + reload');await page.close();}
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
