'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const{chromium}=require('playwright'),root=process.env.TOWERBOUND_REPO||process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch({headless:true,...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),args:['--no-sandbox']});const url='http://127.0.0.1:'+server.address().port;
for(const viewport of [{width:440,height:956},{width:440,height:770}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',20);const c=window.TowerboundRework.state.characters[0];c.talentTree={ranks:{}};window.TowerboundReworkUI.openProfileTab('talents');});
 await page.locator('[data-tree-select="assassin.heart"]').waitFor();const before=await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state.characters[0].talentTree.ranks));
 const input=page.locator('#talentTreeSearch');await input.tap();await input.fill('Жажда');await input.press('End');await input.press('Space');await input.pressSequentially('расплаты');
 assert.equal(await input.inputValue(),'Жажда расплаты');assert.equal(await input.evaluate(el=>document.activeElement===el),true,'search typing retains focus');
 await page.locator('[data-tree-search-result="assassin.crit.23"]').tap();assert.equal(await page.locator('.tb-tn-school-lane[data-school="execution"] [data-tree-select="assassin.crit.23"]').count(),1,'current three-school layout keeps the selected talent in execution lane');await page.waitForFunction(()=>{const e=document.querySelector('[data-tree-select="assassin.crit.23"]'),p=e?.closest('.tb-tn-tiers');if(!p)return false;const a=e.getBoundingClientRect(),b=p.getBoundingClientRect();return a.top>=b.top-2&&a.bottom<=b.bottom+2;},null,{timeout:5000,polling:100});
 const target=page.locator('[data-tree-select="assassin.crit.23"]');assert.equal(await target.evaluate(el=>el.classList.contains('is-path-target')),true);
 const panel=page.locator('.tb-tn-path-summary');assert.match(await panel.innerText(),/не хватает 80/);const grid=page.locator('.tb-tn-tiers'),gridBox=await grid.boundingBox();assert.ok(gridBox.height>36,'tier grid remains scrollable');
 assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state.characters[0].talentTree.ranks)),before,'search and path spent no points');
 await page.screenshot({path:path.join(process.env.TB_SCREENSHOT_DIR||'/tmp','roadmap21-guide-'+viewport.height+'.png')});
 await panel.locator('[data-tree-path-step="assassin.heart"]').first().tap();assert.equal(await page.locator('[data-tree-select="assassin.heart"]').evaluate(el=>el.classList.contains('is-selected')),true);
 assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state.characters[0].talentTree.ranks)),before);
 await page.locator('[data-tree-node="assassin.heart"]').tap();assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].talentTree.ranks['assassin.heart']),1,'only explicit buy spends exactly one point');
 await page.locator('[data-tree-select="assassin.crit.01"]').tap();await page.locator('[data-tree-node="assassin.crit.01"]').tap();assert.match(await page.locator('[data-tree-node="assassin.crit.01"]').innerText(),/УЛУЧШИТЬ/);await page.locator('[data-tree-node="assassin.crit.01"]').tap();
 assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].talentTree.ranks['assassin.crit.01']),2);
 assert.deepEqual(errors,[]);console.log(viewport,'real search, cross-branch route, unchanged ranks until explicit rank purchases, no page errors');await page.close();
 }
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
