'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
   const stage=3;
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCombatDepth);
   await page.evaluate(stage=>{const qa=window.TowerboundBalanceQA;const actual=window.TowerboundTactics;window.TowerboundTactics={...actual,assign(mobs,floor){actual.assign(mobs,floor);if(mobs[0])mobs[0].tactic='guardian';return mobs;}};qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const c=window.TowerboundRework.state.characters[0];c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;qa.startStage(stage)},stage);
   await page.locator('#cardHand .v2-card').first().waitFor();
   await page.waitForFunction(()=>[...document.querySelectorAll('#cardHand .card-image,.new-hero-stage-img,.new-enemy-img')].every(i=>i.complete&&i.naturalWidth>0),null,{timeout:20000});
   await page.waitForTimeout(500);
   const live=await page.evaluate(()=>window.TowerboundBalanceQA.snapshot().battle);
   assert.ok(live.enemies.filter(e=>e.alive).every(e=>e.intent?.label&&Number.isFinite(e.intent.damage)));
   assert.ok(await page.locator('.new-enemy-intent').first().isVisible(),'Enemy intent is shown directly in the arena');
   if(stage===3){
    const guardian=live.enemies.find(enemy=>enemy.tactic==='guardian');
    assert.ok(guardian,'stage 3 introduces allied guardian');
    const badge=page.locator('.new-enemy-item[data-target="'+guardian.index+'"] .new-enemy-tactic');
    assert.ok(await badge.isVisible(),'compact group reaction is visible on the actual portrait');
    const box=await badge.boundingBox();assert.ok(box.height>0&&box.height<=30,'badge fits without expanding the fight');
    assert.match(await badge.getAttribute('aria-label'),/Защитник/);
   }
   const badge=page.locator('.new-enemy-item>.new-enemy-tactic').first();
   assert.ok(await badge.isVisible(),'existing tactic badge is shown on mobile');
   assert.match(await badge.innerText(),/Оберег|Нет союзников/);
   assert.match(await badge.getAttribute('aria-label'),/Защитник/);
   const b=await badge.boundingBox(),parent=await badge.locator('..').boundingBox(),hud=await page.locator('.new-hero-side').boundingBox();
   assert.ok(b.height>0&&b.height<=27&&b.y>=parent.y-1&&b.y+b.height<=hud.y+1,'compact badge stays in the enemy area, above command panel');
   assert.equal(await badge.evaluate(e=>getComputedStyle(e).position),'absolute','badge must not change battlefield layout');
   if(live.objective)assert.ok(await page.locator('.tb-fight-objective').isVisible());
   if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-stage-'+stage+'.png'});
   await page.locator('[data-action="open-tactics"]').click();
   await page.locator('#tbTactics').waitFor();
   await page.locator('#tbTactics [data-view="1"]').click();
   assert.match(await page.locator('#tbTactics section').innerText(),/Защитник/);
   if(stage===3)assert.match(await page.locator('#tbTactics section').innerText(),/Защитник/);
   await page.locator('#tbTactics [data-close]').click();
   assert.equal(errors.length,0,errors.join('; '));
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
