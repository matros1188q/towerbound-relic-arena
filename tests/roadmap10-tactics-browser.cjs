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
   const guardian=live.enemies.find(enemy=>enemy.tactic==='guardian');assert.ok(guardian,'stage 3 guardian fixture');
   const actor=page.locator('.new-enemy-item[data-target="'+guardian.index+'"]');await actor.tap();assert.equal(await actor.getAttribute('aria-pressed'),'true');
   const source=await actor.locator('.new-enemy-tactic').getAttribute('aria-label');assert.match(source,/Защитник/);const summary=page.locator('.tb-reference-target-detail > summary');await summary.tap();const badge=page.locator('.tb-reference-target-content .tb-reference-tactic');
   assert.ok(await badge.isVisible());assert.equal(await badge.innerText(),source);assert.match(source,/Оберег|Нет союзников/);const b=await badge.boundingBox(),panel=await page.locator('.tb-reference-target-content').boundingBox(),hud=await page.locator('.new-hero-side').boundingBox();assert.ok(b.height>0&&b.x>=panel.x&&b.x+b.width<=panel.x+panel.width+1&&panel.y+panel.height<=hud.y+1);await summary.tap();
   if(live.objective)assert.ok(await page.locator('.tb-fight-objective').isVisible());
   if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-stage-'+stage+'.png'});
   await page.locator('[data-action="open-tactics"]').tap();
   await page.locator('#tbTactics').waitFor();
   await page.locator('#tbTactics [data-view="1"]').tap();
   assert.match(await page.locator('#tbTactics section').innerText(),/Защитник/);
   if(stage===3)assert.match(await page.locator('#tbTactics section').innerText(),/Защитник/);
   await page.locator('#tbTactics [data-close]').tap();
   assert.equal(errors.length,0,errors.join('; '));console.log('NATIVE_GUARDIAN_DISCLOSURE_PASS',viewport);
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
