'use strict';
// Isolated mobile Chromium. No live accounts/cloud. The only test injection creates/opens a real route fixture;
// actual node taps, player end-turn clicks, asynchronous enemy queues, victory and map rendering are production.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{chromium,webkit}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(path.basename(f)==='rpg-rework-ui.js'){
  const src=b.toString(),marker=' boot();';assert.ok(src.includes(marker));b=src.replace(marker,`window.__blockadeFixture={open:floor=>{selectedStage=floor;screen="map";showExpeditionMap()},preview:renderExpeditionMap};boot();`);
 }res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const kind=process.env.TB_BROWSER||'chromium';browser=await (kind==='webkit'?webkit:chromium).launch({headless:true,...(kind==='webkit'?{}:{args:['--no-sandbox']})});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:Number(process.env.TB_NATIVE_WIDTH)||440,height:Number(process.env.TB_NATIVE_HEIGHT)||956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__blockadeFixture&&window.TowerboundExpeditionMap);
  const fixture=await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA,E=qa.engine(),M=window.TowerboundExpeditionMap,floor=13;
   qa.createCharacter('Артур','bishop');qa.prepareSpecialization('healing',40);
   const c=E.state.characters[0];c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;
   E.beginStage(c.id,floor);c.run.playerHp=E.maxHp(c);c.run.completedMapEvents=[floor];c.run.mapEvents={[floor]:null};
   let map,node;for(let attempt=0;attempt<500;attempt++){
    const seed=String(c.id)+':'+floor+':'+String(c.run.id||'run')+':attempt:'+attempt;
    map=M.createMap(floor,seed,{bossEvery:E.balance.map.boss_every,chapters:E.balance.chapters.chapters,attempt});
    node=map.nodes.find(n=>n.routeId==='standard'&&M.blockadeAvailable(map,n));if(node){c.run.expeditionMapAttempts={[floor]:attempt};break;}
   }
   if(!node)throw Error('No eligible blockade node in deterministic fixture search');
   c.run.expeditionMap=map;
   while(!M.availableNodes(map).some(n=>n.id===node.id)){
    const next=M.availableNodes(map).find(n=>n.routeId==='standard');if(!next||next.type==='boss')throw Error('No fixture path');M.selectNode(map,next.id);M.completeCurrentNode(map);
   }
   // Only the route's *previous* nodes were set up by QA. Tap the real offered battle below.
   window.__blockadeFixture.open(floor);return{floor,nodeId:node.id,successors:node.next.slice(),seed:map.seed};
  });
  // Lira can legitimately intercept map interactions at stage 13. Close via actual
  // user-facing button, leaving the companion story and its state intact. hide()
  // retains a reusable aria-hidden DOM element, so wait for the ACTIVE modal to detach.
  const activeLira=page.locator('.tb-lira-pop:not([aria-hidden="true"])');
  async function dismissLira(){
   for(let i=0;i<4;i++){
    try{await activeLira.waitFor({state:'visible',timeout:i===0?2500:500})}catch(err){if(err.name==='TimeoutError')return;throw err;}
    await activeLira.locator('.tb-lira-close').tap();await activeLira.waitFor({state:'detached',timeout:5000});
   }
   assert.equal(await activeLira.count(),0,'Lira dialog was closed normally');
  }
  async function tapAfterLira(target){
   for(let i=0;i<3;i++){
    await dismissLira();
    await target.waitFor({state:'visible',timeout:5000});
    const probe=e=>{const r=e.getBoundingClientRect();for(const f of [.5,.35,.7]){const x=r.x+r.width/2,y=r.y+r.height*f;if(x>0&&x<innerWidth&&y>0&&y<innerHeight&&e.contains(document.elementFromPoint(x,y)))return{x,y};}return null;};
    let point=await target.evaluate(probe);if(!point){await target.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));point=await target.evaluate(probe);}
    if(point){await page.touchscreen.tap(point.x,point.y);return;}
    if(!(await activeLira.isVisible()))throw Error('real blockade control not hit-testable');
   }
   throw Error('Could not complete tap after closing actual Lira dialogues');
  }
  const state=()=>page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0],M=window.TowerboundExpeditionMap,m=c.run.expeditionMap;return{qa:window.TowerboundBalanceQA.inspect(),map:{seed:m.seed,node:m.currentNodeId,status:M.getNode(m,m.currentNodeId)?.status,available:M.availableNodes(m).map(n=>n.id)},resolution:c.run.stage?.encounterResolution??null,rewards:{xp:c.xp,silver:c.silver,kills:c.stats.kills,bossKills:c.stats.boss_kills||0,itemsFound:c.stats.items_found||0,bag:c.bag.map(x=>[x.id,x.quantity]),relics:c.relics,found:c.run.foundItemIds,weekly:c.weekly?.progress||{},daily:c.daily?.progress||{},bonus:c.run.bonusReward??null,highest:c.progress.highestEver,floor:c.progress.currentStage}}});
  const node=page.locator('.tb-lt-card[data-living-choice="'+fixture.nodeId+'"]');await node.waitFor({state:'visible'});assert.equal(await node.isEnabled(),true);const pre=await state();await tapAfterLira(node);assert.equal(await node.getAttribute('aria-pressed'),'true');assert.equal((await state()).map.node,pre.map.node,'preview cannot enter a room');
  const copy=page.locator('.tb-lt-goal');await copy.waitFor({state:'visible'});assert.match(await copy.innerText(),/Выживи 3 полных раунда/);const enter=page.locator('.tb-lt-enter[data-expedition-node="'+fixture.nodeId+'"]');await tapAfterLira(enter);const badge=page.locator('.tb-blockade-objective');await badge.waitFor({state:'visible',timeout:15000});assert.match(await badge.innerText(),/0\/3 полных раунда/);
  const before=await state();assert.equal(before.map.node,fixture.nodeId);assert.equal(before.map.status,'current');assert.ok(before.qa.battle.enemies.some(e=>e.alive&&e.hp>0));assert.equal(before.qa.character.stageSnapshot.combatState.alternativeWin.id,'blockade');
  const end=page.locator('#endturn');
  for(let n=1;n<=2;n++){
   await tapAfterLira(end);await page.waitForFunction(n=>{const b=window.TowerboundBalanceQA.inspect().battle;return b?.actorType==='player'&&b.round===n+1;},n,{timeout:20000,polling:100});
   assert.match(await badge.innerText(),new RegExp(`${n}/3 полных раунда`));const s=await state();assert.equal(s.map.status,'current');assert.deepEqual(s.map.available,[]);assert.ok(s.qa.character.hp>0);assert.deepEqual(s.rewards,before.rewards);
  }
  // Round-trip before the threshold as well as after it. QA skips auto-saving externally;
  // write the exact current game state to its isolated browser localStorage.
  await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.battle?.round===3);
  await page.evaluate(floor=>window.__blockadeFixture.open(floor),fixture.floor);await badge.waitFor({state:'visible'});assert.match(await badge.innerText(),/2\/3 полных раунда/);assert.deepEqual((await state()).rewards,before.rewards);
  await tapAfterLira(end);const victory=page.locator('.tb-victory-overlay');await victory.waitFor({state:'visible',timeout:20000});assert.match(await victory.innerText(),/БЛОКАДА ПРОРВАНА/);assert.match(await victory.innerText(),/Добычи нет/);
  const after=await state();assert.equal(after.qa.battle,null);assert.ok(after.qa.character.hp>0);assert.equal(after.map.status,'cleared');assert.equal(after.resolution.kind,'blockade');assert.equal(after.resolution.rounds,3);assert.equal(after.qa.character.stageSnapshot,null);assert.deepEqual(after.rewards,before.rewards);assert.deepEqual(after.map.available.sort(),fixture.successors.sort());
  await tapAfterLira(victory.locator('[data-victory-continue]'));const successor=page.locator(`.tb-lt-card[data-living-choice="${fixture.successors[0]}"]`);await successor.waitFor({state:'visible'});await dismissLira();assert.equal(await successor.isEnabled(),true);assert.equal(await node.count(),0);
  await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.stageSnapshot===null);
  await page.evaluate(floor=>window.__blockadeFixture.open(floor),fixture.floor);await successor.waitFor({state:'visible'});await dismissLira();assert.equal(await successor.isEnabled(),true);
  const restored=await state();assert.equal(restored.qa.battle,null);assert.deepEqual(restored.resolution,after.resolution);assert.deepEqual(restored.rewards,before.rewards);assert.deepEqual(restored.map.available.sort(),fixture.successors.sort());assert.equal(await node.count(),0);assert.equal(errors.length,0,errors.join('; '));
  console.log(kind,Number(process.env.TB_NATIVE_HEIGHT)||956,'Real mobile blockade: visible route and HUD 0/3 → 2/3 → saved reload → victory; successor available, no fake rewards or reopened battle after second reload.');
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
