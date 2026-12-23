'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.join(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
   await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
    const c=window.TowerboundRework.state.characters[0];
    c.silver=901;c.run.active=true;c.run.playerHp=Math.max(1,Math.floor(window.TowerboundRework.maxHp(c)*.45));
    window.TowerboundRework.state.account.diamonds=42;window.TowerboundReworkUI.showMap();
   });
   await page.waitForTimeout(500);
   await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
   await page.locator('#tbGlobalBottomNav [data-nav-tab=profile]').click();
   await page.locator('.tb-sheet-tabs button[data-tab=skills]').click();
   const entry=page.locator('[data-action=training-open]');
   await entry.scrollIntoViewIfNeeded();assert.ok(await entry.isVisible(),'actual deck training entry');
   // Fixture seed is saved exactly once, before entering practice; never write practice state.
   const before=await page.evaluate(()=>{window.__trainingOriginalEngine=window.TowerboundRework;const state=JSON.stringify(window.TowerboundRework.state);localStorage.setItem('tb-rpg-v2',state);return state});
   const assertOriginal=async(label)=>{const got=await page.evaluate(()=>({state:JSON.stringify(window.TowerboundRework.state),saved:localStorage.getItem('tb-rpg-v2'),identity:window.TowerboundRework===window.__trainingOriginalEngine}));assert.deepEqual(JSON.parse(got.state),JSON.parse(before),label);assert.equal(got.saved,before,label+' disk save');assert.equal(got.identity,true,label+' global engine');};
   const open=async()=>{
    await entry.click();
    const modal=page.locator('#tbTrainingSetup');await modal.waitFor({state:'visible'});
    await modal.locator('select[name=kind]').selectOption('boss');
    await modal.locator('input[name=floor]').fill('30');
    const box=await modal.boundingBox(),submit=await modal.locator('button[type=submit]').boundingBox();
    assert.ok(box.y>=0&&box.y+box.height<=viewport.height+1,'setup fits mobile viewport');
    assert.ok(submit.y>=0&&submit.y+submit.height<=viewport.height+1,'setup start is accessible');
    await modal.locator('button[type=submit]').click();
    await page.locator('.new-battle-wrap').waitFor();
    assert.equal(await page.evaluate(()=>window.TowerboundReworkUI.isTraining()),true);
    assert.ok(await page.locator('[data-action=training-exit]').isVisible(),'actual exit is accessible');
    assert.equal(await page.locator('#tbGlobalBottomNav').count(),0,'battle dock remains hidden');
    await assertOriginal('practice started');
   };
   await open();
   const snap=()=>page.evaluate(()=>window.TowerboundBalanceQA.snapshot());
   let b=await snap(),beforeQty=b.character.bag.filter(item=>item.type==='healing_potion').reduce((n,i)=>n+Number(i.quantity),0);
   const potion=page.locator('[data-battle-potion]:not(:disabled)').first();
   if(await potion.count()){
    await potion.click();b=await snap();
    assert.equal(b.character.bag.filter(item=>item.type==='healing_potion').reduce((n,i)=>n+Number(i.quantity),0),beforeQty-1,'actual practice potion consumed only in clone');
   }
   const nonAttack=page.locator('#cardHand [data-card-play]:not(:disabled):not([data-card-type=attack])').first(),any=page.locator('#cardHand [data-card-play]:not(:disabled)').first();
   if(await nonAttack.count())await nonAttack.click();else await any.click();
   await page.waitForFunction(()=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn>=1);
   await assertOriginal('actual practice card/potion');
   await page.locator('[data-action=training-exit]').click();
   await page.waitForFunction(()=>!window.TowerboundReworkUI.isTraining());
   await entry.waitFor();
   await assertOriginal('practice exited');
   assert.equal(await page.locator('.card-reward-overlay,.tb-relic-reward-overlay,.tb-victory-overlay,.tb-loot-overlay').count(),0,'no reward dialogs');
   // Reload while still training: browser pagehide must not serialize the detached arena or ghost.
   await open();
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&!window.TowerboundReworkUI.isTraining());
   const after=await page.evaluate(()=>({saved:localStorage.getItem('tb-rpg-v2'),state:window.TowerboundRework.state,battle:window.TowerboundBalanceQA.snapshot().battle}));
   assert.equal(after.saved,before,'actual reload retained original save bytes');
   assert.equal(after.battle,null,'practice cannot resume after reload');
   const savedHero=JSON.parse(before).characters[0],current=after.state.characters.find(hero=>hero.id===savedHero.id);
   assert.ok(current);for(const field of ['silver','xp','gear','bag','deck','hand','discard','exhaustPile','progress'])assert.deepEqual(current[field],savedHero[field],'reloaded original '+field);
   assert.deepEqual(current.run,savedHero.run,'reloaded original run');
   assert.equal(after.state.account.diamonds,42);assert.equal(errors.length,0,errors.join('; '));
   console.log('Mobile training UI passed',viewport);
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
