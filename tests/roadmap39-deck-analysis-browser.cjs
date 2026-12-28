'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
   await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);const e=qa.engine(),c=e.state.characters[0];
    const a=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')],b=[...Array(5).fill('strike'),...Array(5).fill('dash')];c.cardDecks={active:'a',equipped:'a',list:[{id:'a',name:'Фарм',icon:0,cards:a},{id:'b',name:'Набросок',icon:1,cards:b}]};c.unlockedCards=[...new Set([...(c.unlockedCards||[]),'x_barrage'])];
    c.run.active=true;c.run.stage=null;c.run.deckId='a';c.run.deckName='Фарм';c.run.deckCardIds=a.slice();c.deck=a.map((id,i)=>({...JSON.parse(JSON.stringify(qa.cardDatabase()[id])),instanceId:'qa-run-'+i}));c.hand=c.deck.splice(0,4);c.discard=c.deck.splice(0,2);c.exhaustPile=c.deck.splice(0,1);c.currentEnergy=1;window.TowerboundReworkUI.showMap();
   });
   async function dismiss(){const a=page.locator('.tb-lira-pop:not([aria-hidden="true"])');if(!await a.isVisible())return;await a.locator('.tb-lira-close').tap();await a.waitFor({state:'detached',timeout:5000});}
   async function tap(locator){for(let i=0;i<5;i++){await dismiss();try{await locator.scrollIntoViewIfNeeded();await locator.tap({timeout:4000});return}catch(err){if(err.name!=='TimeoutError'||!(await page.locator('.tb-lira-pop:not([aria-hidden="true"])').isVisible()))throw err;}}throw Error('Persistent Lira dialog');}
   const state=()=>page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0];return{piles:{deck:c.deck,hand:c.hand,discard:c.discard,exhaust:c.exhaustPile,energy:c.currentEnergy,ids:c.run.deckCardIds,name:c.run.deckName},deck:c.cardDecks.list,drafts:c.cardDecks.drafts,selected:c.cardDecks.equipped,serialized:JSON.stringify(E.state),disk:localStorage.getItem('tb-rpg-v2')}});
   const initial=await state();await tap(page.locator('#tbGlobalBottomNav [data-nav-tab=profile]'));await tap(page.locator('.tb-sheet-tabs button[data-tab=skills]'));
   const analysis=page.locator('.tb-dk-analysis');await analysis.waitFor();assert.equal(await analysis.getAttribute('data-deck-analysis'),'a');assert.ok(Math.abs(Number(await analysis.locator('[data-analysis-average]').getAttribute('data-analysis-average'))-2/3)<1e-8);
   await dismiss();const before=await state();await tap(analysis.locator(':scope > summary'));await analysis.locator('[data-analysis-damage]').waitFor();assert.equal(await analysis.locator('[data-analysis-damage]').innerText(),'5');assert.equal(await analysis.locator('[data-analysis-block]').innerText(),'10');assert.equal(await analysis.locator('[data-analysis-draw]').innerText(),'5');assert.match(await analysis.innerText(),/X зависит от энергии/);assert.match(await analysis.innerText(),/не обещают срабатывание/);
   const disclosed=await state();assert.equal(disclosed.serialized,before.serialized);assert.equal(disclosed.disk,before.disk);
   await tap(page.locator('.tb-dkx-chooser > summary'));await tap(page.locator('[data-deck-pick="b"]'));assert.equal(await analysis.getAttribute('data-deck-analysis'),'b');assert.equal(await analysis.locator('[data-analysis-average]').getAttribute('data-analysis-average'),'0.5');
   if(!(await analysis.evaluate(el=>el.open)))await tap(analysis.locator(':scope > summary'));
   assert.equal(await analysis.locator('[data-analysis-block]').innerText(),'5');
   await tap(page.locator('[data-deck-view="all"]'));const search=page.locator('#tbDeckSearch');await tap(page.locator('.tb-dkx-filter > summary'));await search.fill('Шквал');await tap(page.locator('.tb-dkx-filter > summary'));
   await tap(page.locator('.tb-dk-card[data-deck-card="x_barrage"]'));await tap(page.locator('[data-deck-add="x_barrage"]'));await tap(page.locator('.tb-dkx-close'));assert.equal(await analysis.locator('[data-analysis-average]').getAttribute('data-analysis-average'),'0.5');if(!(await analysis.evaluate(el=>el.open)))await tap(analysis.locator(':scope > summary'));
   assert.equal(await analysis.locator('[data-analysis-damage]').innerText(),'6');assert.equal(await analysis.locator('[data-cost-bin="X"] b').innerText(),'1');assert.equal(await analysis.locator('[data-cost-bin="0"] b').innerText(),'5');
   const changed=await state();assert.deepEqual(changed.piles,initial.piles);assert.equal(changed.selected,'a');assert.deepEqual(changed.deck,initial.deck,'X edits must remain in draft until explicit save');assert.equal(changed.drafts.find(d=>d.id==='b').cards.length,11);
   await tap(page.locator('.tb-dk-card[data-deck-card="x_barrage"]'));await tap(page.locator('[data-deck-remove="x_barrage"]'));await tap(page.locator('.tb-dkx-close'));if(!(await analysis.evaluate(el=>el.open)))await tap(analysis.locator(':scope > summary'));assert.equal(await analysis.locator('[data-cost-bin="X"] b').innerText(),'0');assert.equal(await analysis.locator('[data-analysis-damage]').innerText(),'5');const after=await state();assert.deepEqual(after.piles,initial.piles);assert.deepEqual(after.deck,initial.deck);assert.deepEqual(after.drafts.find(d=>d.id==='b').cards,initial.deck.find(d=>d.id==='b').cards);
   const width=await analysis.evaluate(el=>({width:el.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth}));assert.ok(width.width<=viewport.width&&width.scroll<=width.client+2,JSON.stringify(width));assert.deepEqual(errors,[],'browser errors');console.log(viewport,'real draft deck analysis and X add/remove; no mutation when disclosed, active run unchanged');await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
