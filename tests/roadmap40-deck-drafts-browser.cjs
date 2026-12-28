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
   await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);const e=qa.engine(),c=e.state.characters[0],a=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')],b=[...a.slice(0,-1),'assassin_poison_blade'];c.cardDecks={active:'a',equipped:'a',list:[{id:'a',name:'Фарм',icon:0,cards:a},{id:'b',name:'Босс',icon:1,cards:b}]};c.run.active=true;c.run.stage=null;c.run.deckId='a';c.run.deckName='Фарм';c.run.deckCardIds=a.slice();c.deck=a.map((id,i)=>({...JSON.parse(JSON.stringify(qa.cardDatabase()[id])),instanceId:'qa-run-'+i}));c.hand=c.deck.splice(0,4);c.discard=c.deck.splice(0,2);c.exhaustPile=c.deck.splice(0,1);c.currentEnergy=1;window.TowerboundReworkUI.openProfileTab('skills');});
   async function dismiss(){const active=page.locator('.tb-lira-pop:not([aria-hidden="true"])');if(!await active.isVisible())return;await active.locator('.tb-lira-close').tap();await active.waitFor({state:'detached',timeout:5000});}
   async function tap(locator){for(let i=0;i<5;i++){await dismiss();try{await locator.scrollIntoViewIfNeeded();await locator.tap({timeout:4000});return}catch(err){if(err.name!=='TimeoutError'||!(await page.locator('.tb-lira-pop:not([aria-hidden="true"])').isVisible()))throw err;}}throw Error('Persistent Lira dialog');}
   const state=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{saved:c.cardDecks.list,drafts:c.cardDecks.drafts,applied:c.cardDecks.equippedSnapshot,piles:{deck:c.deck,hand:c.hand,discard:c.discard,exhaust:c.exhaustPile,energy:c.currentEnergy,ids:c.run.deckCardIds}}});
   const initial=await state();
   await tap(page.locator('[data-deck-view="deck"]'));await tap(page.locator('[data-deck-card="dash"]'));await tap(page.locator('[data-deck-remove="dash"]'));await tap(page.locator('.tb-dkx-close'));
   let s=await state();assert.equal(s.drafts[0].cards.length,14);assert.deepEqual(s.saved,initial.saved);assert.deepEqual(s.applied,initial.applied);assert.equal(await page.locator('[data-deck-save="a"]').isEnabled(),false);
   await tap(page.locator('.tb-dkx-chooser > summary'));await tap(page.locator('[data-deck-pick="b"]'));await tap(page.locator('.tb-dkx-chooser > summary'));await tap(page.locator('[data-deck-pick="a"]'));assert.equal(await page.locator('[data-deck-save="a"]').isEnabled(),false);
   // QA uses no automatic disk writes, explicitly save this synthetic fixture then exercise real reload.
   await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.classId==='assassin');await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('skills'));
   s=await state();assert.equal(s.drafts.find(x=>x.id==='a').cards.length,14);assert.deepEqual(s.saved,initial.saved);assert.deepEqual(s.applied,initial.applied);assert.deepEqual(s.piles,initial.piles);
   await tap(page.locator('[data-deck-view="all"]'));await tap(page.locator('[data-deck-card="assassin_poison_blade"]'));await tap(page.locator('[data-deck-add="assassin_poison_blade"]'));await tap(page.locator('.tb-dkx-close'));await tap(page.locator('[data-deck-save="a"]'));
   s=await state();assert.equal(s.saved[0].cards.at(-1),'assassin_poison_blade');assert.deepEqual(s.applied,initial.applied);assert.deepEqual(s.drafts,[]);assert.ok(await page.locator('[data-deck-equip="a"]').isEnabled());
   await tap(page.locator('[data-deck-equip="a"]'));s=await state();assert.deepEqual(s.applied.cards,s.saved[0].cards);assert.deepEqual(s.piles,initial.piles);
   await tap(page.locator('[data-deck-card="assassin_poison_blade"]'));await tap(page.locator('[data-deck-remove="assassin_poison_blade"]'));await tap(page.locator('.tb-dkx-close'));await tap(page.locator('[data-deck-cancel="a"]'));const cancelled=await state();assert.deepEqual(cancelled.saved,s.saved);assert.deepEqual(cancelled.applied,s.applied);assert.deepEqual(cancelled.piles,initial.piles);assert.deepEqual(cancelled.drafts,[]);
   assert.deepEqual(errors,[],'browser errors');console.log(viewport,'real deck drafts, reload, explicit save/apply/cancel, immutable live battle deck');await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
