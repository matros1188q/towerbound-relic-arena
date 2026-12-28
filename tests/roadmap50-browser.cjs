'use strict';
// Synthetic hero only. Actual selected portal modal, temporary touch battle and original route action.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(path.basename(f)==='rpg-rework-ui.js'){const src=b.toString(),marker=' boot();';assert.ok(src.includes(marker));b=src.replace(marker,'window.__portalFixture={open:floor=>{selectedStage=floor;screen="map";showExpeditionMap()},kill:()=>{battle.enemies.forEach(e=>e.hp=0);finishCurrentEnemy()}};boot();');}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}])for(const kind of ['seal_portal','destroy_portal']){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__portalFixture&&window.TowerboundExpeditionMap);
   const fixture=await page.evaluate(kind=>{
    const qa=window.TowerboundBalanceQA,E=qa.engine(),M=window.TowerboundExpeditionMap,floor=13;
    qa.createCharacter('Артур','bishop');qa.prepareSpecialization('healing',40);
    const c=E.state.characters[0];c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;E.beginStage(c.id,floor);c.run.playerHp=Math.floor(E.maxHp(c)*.67);c.run.completedMapEvents=[floor];c.run.mapEvents[floor]=null;
    let map,node;for(let attempt=0;attempt<1000;attempt++){const seed=String(c.id)+':'+floor+':'+String(c.run.id||'run')+':attempt:'+attempt;map=M.createMap(floor,seed,{bossEvery:E.balance.map.boss_every,chapters:E.balance.chapters.chapters,attempt});node=map.nodes.find(n=>n.routeId==='standard'&&n.type==='event'&&n.eventKind===kind);if(node){c.run.expeditionMapAttempts={[floor]:attempt};break;}}
    if(!node)throw Error('No eligible portal fixture');c.run.expeditionMap=map;
    while(!M.availableNodes(map).some(n=>n.id===node.id)){const next=M.availableNodes(map).find(n=>n.routeId==='standard');if(!next||next.type==='boss')throw Error('No fixture path');M.selectNode(map,next.id);M.completeCurrentNode(map);}
    window.__portalFixture.open(floor);return{floor,nodeId:node.id,successors:node.next.slice()};
   },kind);
   // Natural dismiss, never disable or remove the real Lira UI. It can arrive
   // just after the first visibility check, so retry one ordinary tap only
   // when the actual popup is observed intercepting it.
   const activeLira=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)');
   const dismissLira=async()=>{if(!await activeLira.isVisible())return false;await activeLira.locator('.tb-lira-close').tap({timeout:5000});await activeLira.waitFor({state:'hidden',timeout:5000});return true;};
   const tap=async locator=>{await dismissLira();await locator.scrollIntoViewIfNeeded();try{await locator.tap({timeout:5000});}catch(error){if(error.name!=='TimeoutError'||!await activeLira.isVisible())throw error;await dismissLira();await locator.tap({timeout:5000});}};
   const node=page.locator('[data-expedition-node="'+fixture.nodeId+'"]');await node.waitFor({state:'visible'});await tap(node);
   const offer=page.locator('.tb-map-event-overlay[data-expedition-node-state=offer]'),temp=offer.locator('[data-expedition-node-action=temporary-portal]');await temp.waitFor();
   // Center in the nearest actual scroll container, then let layout settle.
   const centerTarget=async locator=>{await locator.scrollIntoViewIfNeeded();await locator.evaluate(async el=>{el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});};
   const hit=async locator=>locator.evaluate(el=>{
    const rect=node=>{if(!node)return null;const r=node.getBoundingClientRect();return {x:r.x,y:r.y,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const describe=node=>{if(!node)return null;const style=getComputedStyle(node);return{tag:node.tagName,id:node.id,className:String(node.className||''),action:node.getAttribute('data-expedition-node-action'),rect:rect(node),style:{display:style.display,visibility:style.visibility,opacity:style.opacity,pointerEvents:style.pointerEvents,zIndex:style.zIndex,position:style.position,minHeight:style.minHeight,height:style.height,boxSizing:style.boxSizing,padding:style.padding,overflowX:style.overflowX,overflowY:style.overflowY,transform:style.transform},scroll:{top:node.scrollTop,left:node.scrollLeft,height:node.scrollHeight,client:node.clientHeight}};};
    const r=rect(el),x=r.left+r.width/2,y=r.top+r.height/2,at=document.elementFromPoint(x,y),vv=window.visualViewport;
    return{...r,center:{x,y},hit:!!at&&el.contains(at),stack:document.elementsFromPoint(x,y).slice(0,8).map(describe),target:describe(el),modal:describe(el.closest('.tb-map-event-modal')),overlay:describe(el.closest('.tb-map-event-overlay')),nav:describe(document.getElementById('tbGlobalBottomNav')),lira:describe(document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)')),viewport:{width:innerWidth,height:innerHeight,documentWidth:document.documentElement.clientWidth,documentHeight:document.documentElement.clientHeight,visual:vv?{width:vv.width,height:vv.height,offsetTop:vv.offsetTop,offsetLeft:vv.offsetLeft,scale:vv.scale}:null}};
   });
   await dismissLira();await centerTarget(temp);let box=await hit(temp);
   if(!box.hit){if(await dismissLira())await centerTarget(temp);else await centerTarget(temp);box=await hit(temp);}
   console.log('portal target diagnostics',JSON.stringify({viewport,kind,box}));
   assert.ok(box.height>=44&&box.width>=44&&box.hit,'portal challenge real tap target: '+JSON.stringify(box));
   assert.match(await offer.innerText(),/без наград/);
   const snapshot=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return {state:JSON.stringify(E.state),disk:localStorage.getItem('tb-rpg-v2'),hp:c.run.playerHp,silver:c.silver,receipts:c.liraRouteReceipts||[],status:window.TowerboundExpeditionMap.getNode(c.run.expeditionMap,c.run.expeditionMap.currentNodeId).status};});
   await dismissLira();const before=await snapshot();await tap(temp);await page.waitForFunction(()=>window.TowerboundReworkUI.isTraining());
   assert.match(await page.locator('.new-round-label').innerText(),/ЭХО(?: РАЗЛОМА)?\s*·?\s*1\/3/);
   assert.equal(await offer.count(),0);assert.deepEqual(await snapshot(),before,'actual state unchanged while inside');
   const exit=page.locator('[data-action=training-exit]');await tap(exit);await page.waitForFunction(()=>!window.TowerboundReworkUI.isTraining());
   await offer.waitFor();assert.deepEqual(await snapshot(),before,'return restores exact actual hero/map/save');assert.equal(await temp.isEnabled(),true);
   if(kind==='seal_portal'){
    await tap(offer.locator('[data-expedition-node-action=seal-portal]'));
    const result=page.locator('.tb-map-event-overlay[data-expedition-node-state=result]');await result.waitFor();assert.match(await result.innerText(),/Портал запечатан/);
    const after=await snapshot();assert.equal(after.status,'cleared');assert.equal(after.receipts.length,before.receipts.length+1);assert.equal(after.receipts.at(-1).outcome,'portal_sealed');assert.ok(after.silver>=before.silver+60&&after.silver<=before.silver+100);
    await tap(result.locator('[data-expedition-node-action=continue]'));assert.ok(await page.locator('[data-living-choice="'+fixture.successors[0]+'"]').isEnabled());
   }else{
    await tap(offer.locator('[data-expedition-node-action=destroy-portal]'));await page.waitForFunction(()=>!!window.TowerboundBalanceQA.snapshot().battle);
    assert.equal(await page.evaluate(()=>window.TowerboundReworkUI.isTraining()),false);
    const after=await snapshot();assert.equal(after.status,'current');assert.equal(after.receipts.at(-1).outcome,'portal_destroy_started');
    await page.evaluate(()=>window.__portalFixture.kill());await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].liraRouteReceipts.some(x=>x.outcome==='portal_destroyed'));
    const won=await snapshot();assert.equal(won.status,'cleared');assert.equal(won.receipts.filter(r=>r.outcome==='portal_destroyed').length,1);
   }
   assert.deepEqual(errors,[],'no browser errors');console.log(viewport,kind,'actual portal open, detached practice, exact return and original route receipt PASS');await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
