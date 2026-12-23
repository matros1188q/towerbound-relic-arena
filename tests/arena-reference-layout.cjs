'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
  const server=http.createServer((req,res)=>{
    const p=new URL(req.url,'http://localhost').pathname;
    const f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));
    if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
    fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  try {
    browser=await chromium.launch({headless:true,args:['--no-sandbox']});
    const url='http://127.0.0.1:'+server.address().port;
    for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
      const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
      await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
      await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
      await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Артур','assassin');window.TowerboundRework.state.characters[0].run.active=true;window.TowerboundBalanceQA.startStage(1)});
      await page.locator('#cardHand .v2-card').first().waitFor();
      await page.waitForFunction(()=>[...document.querySelectorAll('#cardHand .card-image,.new-hero-stage-img,.new-enemy-img')].every(i=>i.complete&&i.naturalWidth>0),{timeout:20000});
      await page.waitForTimeout(1400);
      const m=await page.evaluate(()=>{
        const rect=s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,shown:getComputedStyle(el).display!=='none'}};
        return {screen:rect('.tb-v2[data-screen=battle]'),wrap:rect('.new-battle-wrap'),upper:rect('.new-battle-top'),stage:rect('.new-hero-stage'),portrait:rect('.new-hero-stage-img'),hp:rect('.tb-arena-hero-bars'),enemy:rect('.new-enemy-item'),enemyImg:rect('.new-enemy-img'),enemyHp:rect('.new-enemy-hp-bar'),hud:rect('.new-hero-side'),hand:rect('#cardHand'),first:rect('#cardHand .v2-card:first-child'),fifth:rect('#cardHand .v2-card:nth-child(5)'),cardImage:rect('#cardHand .card-img-wrapper'),end:rect('#endturn'),footer:rect('.tb-deck-viewer-trigger'),energy:rect('#energyDisplay'),frame:getComputedStyle(document.querySelector('#cardHand .v2-card'),'::before').backgroundImage};
      });
      console.log(viewport,JSON.stringify(m));
      if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+viewport.width+'x'+viewport.height+'.png'});
      assert.ok(m.upper.bottom<=m.stage.y+2);
      assert.ok(m.stage.bottom<=m.hud.y+2);
      assert.ok(m.hud.bottom<=m.hand.y+2);
      assert.ok(m.hand.bottom<=m.footer.y+2);
      assert.ok(m.wrap.bottom-m.footer.bottom<=20,'No unused area below the battle footer');
      assert.ok(m.screen.bottom-m.footer.bottom<=24,'Battle fills the usable screen');
      assert.ok(m.first.x>=-1&&m.fifth.right<=viewport.width+1,'Five cards fit without horizontal clipping');
      assert.ok(m.first.height>=150&&m.cardImage.height>=65,'Card artwork remains large');
      assert.ok(m.hp.shown&&m.enemyHp.height>=6&&m.hp.bottom<=m.hud.y+1,'Live HP stays underneath the actors');
      assert.ok(m.enemy.x>=m.stage.x+m.stage.width*.65,'Enemies stay on the right');
      assert.ok(m.end.height>=44&&m.end.right<=viewport.width,'End turn remains usable');
      assert.match(m.frame,/card_frame_/,'Reference frame is actually applied');
      assert.ok(await page.locator('[data-action=toggle-fast-battle]').isVisible());
      assert.ok(await page.locator('[data-action=battle-settings] svg').isVisible());
      await page.locator('[data-action=toggle-fast-battle]').click();
      await page.waitForFunction(()=>document.querySelector('[data-action=toggle-fast-battle]')?.getAttribute('aria-pressed')==='true');
      await page.close();
    }
  }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
