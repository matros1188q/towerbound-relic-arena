'use strict';
// Synthetic local hero and actual touch/filter UI, no network account or production save.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{chromium,webkit}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await (process.env.TB_BROWSER==='webkit'?webkit:chromium).launch({headless:true,...(process.env.TB_BROWSER==='webkit'?{}:{args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})})});const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of (process.env.TB_NATIVE_HEIGHT?[{width:Number(process.env.TB_NATIVE_WIDTH)||440,height:Number(process.env.TB_NATIVE_HEIGHT)}]:[{width:440,height:956},{width:440,height:770},{width:375,height:812}])){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
   const fixture=await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);const E=qa.engine(),c=E.state.characters[0],cards=Object.values(qa.cardDatabase());
    const poison=cards.find(x=>x.classId==='assassin'&&x.branchId==='poison'&&Number(x.effects?.poison)>0),x=cards.find(x=>x.classId==='assassin'&&(!x.branchId||x.branchId==='poison')&&(x.costX||x.isXCost));if(!poison||!x)throw Error('Missing deterministic poison/X cards from real catalog');
    E.state.account.unlockedCards=[...new Set([...(E.state.account.unlockedCards||[]),poison.id,x.id])];
    c.unlockedCards=[...new Set([...(c.unlockedCards||[]),poison.id,x.id])];
    const hidden=cards.find(z=>z.classId==='assassin'&&/_x_/.test(z.id)&&!E.state.account.unlockedCards.includes(z.id)&&!c.unlockedCards.includes(z.id)&&z.id!==poison.id&&z.name!==poison.name);
    window.TowerboundReworkUI.showMap();return{poison:{id:poison.id,name:poison.name},x:x.id,hidden: hidden?{id:hidden.id,name:hidden.name}:null};
   });
   const activeLira=page.locator('.tb-lira-pop:not([aria-hidden="true"])');
   async function dismiss(){for(let i=0;i<4;i++){if(!await activeLira.isVisible())return;await activeLira.locator('.tb-lira-close').tap();await activeLira.waitFor({state:'detached',timeout:5000});}}
   async function tap(locator){for(let i=0;i<5;i++){await dismiss();try{await locator.scrollIntoViewIfNeeded();await locator.tap({timeout:4000});return}catch(err){if(err.name!=='TimeoutError'||!(await activeLira.isVisible()))throw err;}}throw Error('Persistent Lira dialog');}
   await page.waitForTimeout(300);await tap(page.locator('#tbGlobalBottomNav [data-nav-tab=profile]'));await tap(page.locator('.tb-sheet-tabs button[data-tab=skills]'));await tap(page.locator('[data-deck-view=all]'));
   async function openFilters(){const box=page.locator('.tb-dkx-filter');if(!await box.evaluate(el=>el.open))await tap(box.locator(':scope > summary'));}
   await openFilters();
   const search=page.locator('#tbDeckSearch'),grid=page.locator('.tb-dk-grid'),detail=page.locator('.tb-dk-detail'),controls=page.locator('.tb-dk-search-controls');
   await search.waitFor();const beforeCount=await grid.locator('[data-deck-card]').count();assert.ok(beforeCount>20);
   const snapshot=()=>page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0];return{state:JSON.stringify(E.state),cardDecks:c.cardDecks,owned:E.state.account.unlockedCards,local:localStorage.getItem('tb-rpg-v2')}});
   const before=await snapshot();
   assert.ok(await search.evaluate(n=>{window.__qaSearchNode=n;return true}));await search.scrollIntoViewIfNeeded();await search.fill(fixture.poison.name.toUpperCase().replace(/Ё/g,'Е'));
   assert.ok(await grid.locator('[data-deck-card="'+fixture.poison.id+'"]').count());
   assert.equal(await page.evaluate(()=>document.activeElement===window.__qaSearchNode&&document.getElementById('tbDeckSearch')===window.__qaSearchNode),true,'live input/caret survives result update');
   assert.ok((await grid.locator('[data-deck-card]').count())<=beforeCount);
   await tap(page.locator('.tb-dkx-filter > summary'));
   await tap(grid.locator('[data-deck-card="'+fixture.poison.id+'"]'));assert.equal(await detail.locator('[data-deck-add]').getAttribute('data-deck-add'),fixture.poison.id);await tap(page.locator('.tb-dkx-close'));await openFilters();
   if(fixture.hidden){await search.fill(fixture.hidden.name);assert.equal(await grid.locator('[data-deck-card="'+fixture.hidden.id+'"]').count(),0,'unopened name does not leak');}
   await tap(controls.locator('[data-deck-search-clear]'));assert.equal(await search.inputValue(),'');assert.equal(await grid.locator('[data-deck-card]').count(),beforeCount);
   const disclosure=controls.locator('.tb-dk-extra-filters summary');await tap(disclosure);
   const effects=controls.locator('[data-deck-effect]'),cost=controls.locator('[data-deck-cost]'),branch=controls.locator('[data-deck-branch]'),availability=controls.locator('[data-deck-availability]');
   await effects.selectOption('poison');assert.ok(await grid.locator('[data-deck-card="'+fixture.poison.id+'"]').count());await availability.selectOption('locked');assert.equal(await grid.locator('[data-deck-card]').count(),0);assert.match(await grid.innerText(),/Нет карт/);assert.equal(await detail.locator('[data-deck-add]').count(),0);
   await effects.selectOption('all');await availability.selectOption('open');await branch.selectOption('current');await cost.selectOption('x');assert.ok(await grid.locator('[data-deck-card="'+fixture.x+'"]').count());assert.ok((await grid.locator('[data-deck-card]').count())<beforeCount);
   const sizes=await controls.evaluate(n=>Array.from(n.querySelectorAll('button,input,select,summary')).filter(e=>e.getClientRects().length>0).map(e=>({label:e.getAttribute('aria-label')||e.textContent||e.id,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})));
   for(const size of sizes)assert.ok(size.w>=44&&size.h>=44,JSON.stringify(size));
   await tap(controls.locator('[data-deck-search-reset]'));assert.equal(await grid.locator('[data-deck-card]').count(),beforeCount);
   assert.equal(await effects.inputValue(),'all');assert.equal(await cost.inputValue(),'all');assert.equal(await branch.inputValue(),'all');assert.equal(await availability.inputValue(),'open','reset returns to the current default opened collection');
   const after=await snapshot();const gameplay=raw=>{const state=JSON.parse(raw);for(const char of state.characters||[]){if(char.progression)delete char.progression.playSeconds;}return state;};assert.deepEqual(gameplay(after.state),gameplay(before.state),'filter/search does not mutate unlocks, gear, selected or current-run deck; normal foreground play clock may tick while typing');assert.equal(after.local,before.local,'filter/search does not save');
   assert.deepEqual(errors,[]);console.log(process.env.TB_BROWSER||'chromium',viewport,'real collection search, keyboard focus, actual status/X/branch filters, hidden cards, reset, unchanged gameplay state');await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
