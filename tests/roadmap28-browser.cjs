'use strict';
// Local fixture only, synthetic hero. Real map event button, Lira dialog and persistence.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();
 if(path.basename(f)==='rpg-rework-ui.js'){const src=b.toString(),marker=' boot();';assert.ok(src.includes(marker));b=src.replace(marker,'window.__liraMapFixture={open:floor=>{selectedStage=floor;screen="map";showExpeditionMap()}};boot();');}
 if(path.basename(f)==='lira-companion.js'){const src=b.toString(),marker="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();";assert.ok(src.includes(marker));b=src.replace(marker,`window.__liraStoryFixture={prepare:()=>{const d=stateFor(inspect());if(overlay)hide();d.seen=allStoryLines().concat(relationshipScenes).map(x=>x.id).filter(x=>x!=='route_portal_sealed');d.pendingLine=null;d.pendingStory=[];d.classSeen.bishop=true;d.branchSeen['bishop:healing']=true;d.lastAt=0;d.trust=0;save();},process};`+marker);}
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__liraMapFixture&&window.TowerboundLira&&window.__liraStoryFixture);
   const fixture=await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA,E=qa.engine(),M=window.TowerboundExpeditionMap,floor=13;
    qa.createCharacter('Артур','bishop');qa.prepareSpecialization('healing',40);
    const c=E.state.characters[0];c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;E.beginStage(c.id,floor);c.run.playerHp=E.maxHp(c);c.run.completedMapEvents=[floor];c.run.mapEvents={[floor]:null};
    let map,node;for(let attempt=0;attempt<1000;attempt++){const seed=String(c.id)+':'+floor+':'+String(c.run.id||'run')+':attempt:'+attempt;map=M.createMap(floor,seed,{bossEvery:E.balance.map.boss_every,chapters:E.balance.chapters.chapters,attempt});node=map.nodes.find(n=>n.routeId==='standard'&&n.type==='event'&&n.eventKind==='seal_portal');if(node){c.run.expeditionMapAttempts={[floor]:attempt};break;}}
    if(!node)throw Error('No eligible seal portal fixture');c.run.expeditionMap=map;
    while(!M.availableNodes(map).some(n=>n.id===node.id)){const next=M.availableNodes(map).find(n=>n.routeId==='standard');if(!next||next.type==='boss')throw Error('No fixture path');M.selectNode(map,next.id);M.completeCurrentNode(map);}
    window.__liraMapFixture.open(floor);window.__liraStoryFixture.prepare();return{floor,nodeId:node.id,successors:node.next.slice(),silver:c.silver};
   });
   const node=page.locator('[data-expedition-node="'+fixture.nodeId+'"]');await node.waitFor({state:'visible'});await node.tap();
   const action=page.locator('[data-expedition-node-action=seal-portal]');await action.waitFor();await action.tap();
   const result=page.locator('.tb-map-event-overlay[data-expedition-node-state=result]');await result.waitFor();assert.match(await result.innerText(),/Портал запечатан/);
   await page.evaluate(()=>window.__liraStoryFixture.process());
   const state=()=>page.evaluate(()=>{const c=window.TowerboundBalanceQA.engine().state.characters[0],M=window.TowerboundExpeditionMap,m=c.run.expeditionMap;return{receipts:c.liraRouteReceipts||[],silver:c.silver,hp:c.run.playerHp,bag:c.bag.map(x=>[x.id,x.quantity]),status:M.getNode(m,m.currentNodeId)?.status,available:M.availableNodes(m).map(x=>x.id),bond:window.TowerboundLira.getBond()}});
   let s=await state();assert.equal(s.receipts.length,1);assert.equal(s.receipts[0].outcome,'portal_sealed');assert.equal(s.status,'cleared');assert.ok(s.silver>=fixture.silver+60&&s.silver<=fixture.silver+100);assert.equal(s.bond.history.filter(x=>x.type==='route_choice').length,1);assert.equal(s.bond.trust,0);
   await result.locator('[data-expedition-node-action=continue]').tap();const successor=page.locator('[data-expedition-node="'+fixture.successors[0]+'"]');await successor.waitFor();assert.ok(await successor.isEnabled());assert.ok(s.available.includes(fixture.successors[0]),'engine successor is actually available');assert.ok(await node.count()===0||!(await node.isEnabled()),'completed node is removed or cannot be clicked');
   const orb=page.locator('.tb-lira-orb');await orb.waitFor({state:'visible'});await orb.tap();
   const dialog=page.locator('.tb-lira-pop:not([aria-hidden=true])');await dialog.waitFor({state:'visible'});assert.match(await dialog.innerText(),/запечатал разлом/);
   const choice=dialog.getByRole('button',{name:'Не хочу, чтобы кто-то пострадал.'});await choice.tap();await page.waitForFunction(()=>window.TowerboundLira.getBond().trust===2);
   const after=await state();assert.equal(after.silver,s.silver);assert.equal(after.hp,s.hp);assert.deepEqual(after.bag,s.bag);assert.deepEqual(after.receipts,s.receipts);assert.equal(after.bond.history.filter(x=>x.type==='route_choice').length,1);assert.equal(after.bond.choices.route_portal_sealed,'route_portal_protect');
   await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.id&&window.TowerboundLira);
   await page.evaluate(()=>window.__liraStoryFixture.process());const restored=await state();assert.deepEqual(restored.receipts,after.receipts);assert.equal(restored.bond.trust,2);assert.equal(restored.bond.choices.route_portal_sealed,'route_portal_protect');assert.equal(restored.bond.history.filter(x=>x.type==='route_choice').length,1);assert.equal(restored.status,'cleared');assert.deepEqual(restored.available,after.available);assert.deepEqual(errors,[]);
   console.log(viewport,'real seal portal, persistent receipt and actual Lira choice, no duplicate rewards, successor and reload passed');await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
