'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
  const server=http.createServer((req,res)=>{
    const p=new URL(req.url,'http://localhost').pathname;
    const f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
    fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
  try {
    browser=await chromium.launch({headless:true,args:['--no-sandbox']});
    const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
    await page.evaluate(()=>{
      window.TowerboundBalanceQA.createCharacter('Артур','assassin');
      const c=window.TowerboundRework.state.characters[0];c.level=25;
      c.gear=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'].map((slot,i)=>i===8?null:{id:'qa-'+slot,type:'equipment',rarity:'Легендарная',classId:'assassin',slot,stats:{attack:2},itemLevel:25,refine:[0,3,6,10,13,16,5,15][i]});
      window.TowerboundReworkUI.showMap();
      document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click();
    });
    await page.evaluate(()=>document.querySelector('[data-action="bottom-profile"]').click());
    await page.waitForSelector('[data-tab="gear"]');
    await page.evaluate(()=>[...document.querySelectorAll('[data-tab="gear"]')].find(x=>x.getBoundingClientRect().width>0)?.click());
    await page.waitForSelector('.tb-equipment-screen .tb-paper-doll-grid .tb-paper-slot.is-filled');
    await page.waitForTimeout(500);
    const results=await page.locator('.tb-paper-doll-grid > .tb-paper-slot').evaluateAll(slots=>slots.map(s=>({tier:s.getAttribute('data-refine-glow'),shadow:getComputedStyle(s).boxShadow,edge:getComputedStyle(s).getPropertyValue('--tb-refine-edge').trim(),empty:s.classList.contains('is-empty')})));
    console.log(JSON.stringify(results));
    assert.deepEqual(results.map(r=>r.tier),['normal','light-blue','dark-blue','purple','light-red','bright-red','light-blue','light-red',null]);
    for(const r of results){if(r.tier&&r.tier!=='normal'){assert.ok(r.edge);assert.match(r.shadow,/0px 0px 5px 1px/);}else assert.equal(r.edge,'');}
    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'.png'});
  }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
