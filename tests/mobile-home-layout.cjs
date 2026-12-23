'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html', '.css':'text/css', '.js':'application/javascript', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml' };
(async () => {
  const server = http.createServer((req,res)=>{
    const file=path.resolve(root, '.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname==='/'
      ? '/index.html' : new URL(req.url,'http://localhost').pathname));
    if(!file.startsWith(root+path.sep)) return res.writeHead(403).end();
    fs.readFile(file,(error,data)=>error ? res.writeHead(404).end() :
      res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
    const url='http://127.0.0.1:'+server.address().port;
    for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
      const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
      await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
      await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem("tb-new-player-guide-v1","1");});
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI,{timeout:15000});
      await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Mobile QA','assassin');window.TowerboundReworkUI.showMap();});
      await page.locator('.tb-home-scene').waitFor();
      await page.waitForTimeout(1000);
      await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
      await page.locator('.tb-lira-pop:not(.is-hidden)').waitFor({state:'hidden',timeout:3000});
      assert.equal(await page.locator('.tb-polish-backdrop').count(),0,'Onboarding must not mask layout capture');
      const metrics=await page.evaluate(()=>{
        const rect=s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,shown:getComputedStyle(el).display!=='none',position:getComputedStyle(el).position,zIndex:Number(getComputedStyle(el).zIndex)||0}};
        return {scroll:rect('#tbRpg .tb-v2[data-screen=map]'),nav:rect('#tbGlobalBottomNav'),quick:rect('.tb-home-quick-actions'),prestart:rect('.tb-home-prestart'),brand:rect('.tb-home-brand'),duplicate:rect('.tb-home-hero-medallion'),floor:rect('.tb-home-floor-card'),scene:rect('.tb-home-scene'),reset:rect('.tb-home-reset-button'),start:rect('.tb-home-start-button'),chat:rect('.tb-chat-orb'),lira:rect('.tb-lira-orb')};
      });
      console.log(viewport,JSON.stringify(metrics));
      if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+viewport.width+'.png'});
      assert.ok(Math.abs(metrics.nav.height-Math.max(110,Math.min(viewport.width/3,253)))<=1,'Navigation must retain original 3:1 art proportions');
      const overlap=Math.max(35,Math.min(viewport.width*.11,52));
      assert.ok(Math.abs(metrics.scroll.bottom-metrics.nav.y-overlap)<=2,'Map must extend into transparent dock art without a reserved gap');
      assert.ok(metrics.brand.height>=48 && metrics.brand.height<=76,'Brand should fit in 76 pixels');
      assert.equal(metrics.duplicate.shown,false,'Duplicate character portrait should not be displayed');
      assert.ok(metrics.floor.width<=metrics.scene.width*.30,'Floor plaque should not obscure the art');
      assert.ok(metrics.floor.bottom <= metrics.start.y-2,'Floor plaque stays above the fight button');
      assert.ok(metrics.reset.height<=54,'Reset should be a compact secondary action');
      for(const orb of [metrics.chat,metrics.lira]){
        assert.ok(!orb.shown||(orb.position==='fixed' && orb.zIndex>=metrics.nav.zIndex),'Utility buttons remain floating above the dock and content');
      }
      const quick=page.locator('.tb-home-quick-actions');
      await quick.scrollIntoViewIfNeeded();
      const bounds=await quick.boundingBox();
      assert.ok(bounds.y+bounds.height<=metrics.scroll.bottom+1,'Quick links stay reachable above the visible dock art');
      const transparentHit=await page.evaluate(()=>{const n=document.querySelector('#tbGlobalBottomNav').getBoundingClientRect();return !!document.elementFromPoint(n.x+n.width/2,n.y+5)?.closest('#tbGlobalBottomNav')});
      assert.equal(transparentHit,false,'Transparent portion of the dock must not steal taps from the map');
      assert.ok(metrics.start.height>=44,'Primary action retains a large touch target');
      await page.close();
    }
  } finally {await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
