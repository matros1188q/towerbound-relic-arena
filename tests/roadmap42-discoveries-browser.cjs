'use strict';
// Local fixture, no real save/account/network, actual acquisition and discovery UI.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{
  for(const kind of process.env.TB_DISCOVERY_BROWSER==='chromium'?[chromium]:[chromium,webkit]){
   const browser=await kind.launch({headless:true});try{
    for(const viewport of [{width:440,height:956},{width:440,height:770}]){
     const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
     page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
     await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
     await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundProgression?.openDiscoveries&&window.TowerboundRework?.getDiscoveryBook);
     await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('Открытия QA','assassin');qa.prepareSpecialization('bleed',10);const c=E.state.characters[0];
      // Forced first-clear drop at guaranteed floor 1, real engine insertion.
      const obtained=E.rollLoot(c,{type:'normal'},1,true,false);if(obtained.length!==1)throw Error('Guaranteed gear not received');
      c.run.pendingRelicChoices=['steel_heart'];E.claimRelic(c.id,'steel_heart');
      c.progress.currentStage=50;c.progress.highestEver=50;
      const d=qa.cardDatabase().bleed_x_armed;c.pendingCardReward=[structuredClone(d)];window.TowerboundCards.showReward(c.pendingCardReward);
     });
     await page.locator('.card-reward-overlay [data-card-reward-pick="0"]').click();
     await page.waitForFunction(()=>!document.querySelector('.card-reward-overlay'));
     const book=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return E.getDiscoveryBook(c.id)});
     const before=await book();assert.equal(before.equipment.length,1);assert(before.cards.find(x=>x.id==='bleed_x_armed')?.obtained);assert(before.relics.some(x=>x.id==='steel_heart'&&x.owned));assert(before.cards.some(x=>x.available&&!x.obtained),'automatic branch availability distinct from discoveries');
     await page.evaluate(()=>window.TowerboundProgression.openDiscoveries());
     const modal=page.locator('#tbProgressionOverlay .tbp-discovery-modal');await modal.waitFor({state:'visible'});
     assert.equal(await modal.locator('[data-progress-tab="discoveries"]').getAttribute('aria-selected'),'true');
     assert.equal(await modal.locator('.tb-discovery-matrix .tb-discovery-cell').count(),45);
     assert.equal(await modal.locator('.tb-discovery-matrix .is-found').count(),1);
     await modal.locator('[data-discovery-entry="equipment:'+before.equipment[0].id+'"]').click();
     assert.match(await modal.locator('.tb-discovery-receipt').innerText(),/Добыча в Башне/);
     await modal.locator('[data-discovery-back]').first().click();
     const bounds=await modal.boundingBox();assert(bounds.y>=0&&bounds.y+bounds.height<=viewport.height+1,'book fits portrait viewport');
     await modal.locator('[data-discovery-category="cards"]').click();assert.match(await modal.locator('.tbp-discovery-list').innerText(),/Выпад из тени/);
     await modal.locator('[data-discovery-entry="cards:bleed_x_armed"]').click();
     assert.match(await modal.locator('.tb-discovery-receipt').innerText(),/Награда за бой/);
     await modal.locator('[data-discovery-back]').first().click();
     await modal.locator('[data-discovery-search-toggle]').click();
     await modal.locator('[data-discovery-search] input').fill('Выпад из тени');await modal.locator('[data-discovery-search] button').click();
     assert.equal(await modal.locator('.tb-discovery-tiles .tb-discovery-cell').count(),1);assert.match(await modal.locator('.tb-discovery-cell.is-found').innerText(),/Получена/);
     await modal.locator('[data-discovery-category="relics"]').click();assert.match(await modal.locator('.tbp-discovery-list').innerText(),/Стальное сердце/);
     assert.deepEqual(await book(),before,'reading/filtering the book cannot mutate discoveries');
     await modal.locator('[data-progress-tab="lore"]').tap();const lore=page.locator('#tbProgressionOverlay .tb-lore-exact');await lore.waitFor({state:'visible'});await lore.locator('[data-lore-page="legend"]').tap();await lore.locator('.tbp-lore-hero').waitFor({state:'visible'});assert.match(await lore.innerText(),/Легенда Башни/);await lore.locator('[data-lore-page="home"]').tap();assert.deepEqual(await book(),before,'reading current lore must not mutate discoveries');
     await page.evaluate(()=>{const E=window.TowerboundRework;window.TowerboundSaveManager.save(E.state);});await page.reload({waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>window.TowerboundProgression?.openDiscoveries&&window.TowerboundBalanceQA&&window.TowerboundRework.state.characters.length===1);
     await page.evaluate(()=>window.TowerboundProgression.openDiscoveries());await modal.waitFor({state:'visible'});
     assert.deepEqual(await book(),before,'book persists exact metadata across reload');
     assert.equal(errors.length,0,errors.join('; '));await page.close();
    }
   }finally{await browser.close()}
  }
  console.log('Roadmap 42 mobile discovery book: real loot/relic/card receipt, separate unlocked access, three filters/search/lore and reload passed');
 }finally{server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
