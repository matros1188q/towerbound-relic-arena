'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
  const server=http.createServer((req,res)=>{
    const p=new URL(req.url,'http://localhost').pathname;
    const f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
    fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
  try {
    for(const [browserName,browserType] of (process.env.TB_GLOW_CHROMIUM_ONLY?[['chromium',chromium]]:[['chromium',chromium],['webkit',webkit]])){browser=await browserType.launch(browserName==='chromium'?{headless:true,args:['--no-sandbox']}:{headless:true});
    const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
    await page.evaluate(()=>{
      window.TowerboundBalanceQA.createCharacter('Артур','assassin');
      const c=window.TowerboundRework.state.characters[0];c.level=25;
      c.gear=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'].map((slot,i)=>i===8?null:{id:'qa-'+slot,type:'equipment',rarity:'Легендарная',classId:'assassin',slot,stats:{attack:2},itemLevel:25,name:i===0?'Кинжал +10':'Предмет '+i,refine:[10,3,6,10,13,16,5,0][i]});
      c.bag.push({id:'qa-bag-dagger',type:'equipment',rarity:'Редкая',classId:'assassin',slot:'weapon',name:'Кинжал в рюкзаке +10',stats:{attack:2},itemLevel:25,refine:10});
      window.TowerboundReworkUI.showMap();
      document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click();
    });
    await page.evaluate(()=>document.querySelector('[data-action="bottom-profile"]').click());
    await page.waitForSelector('[data-tab="gear"]');
    const verify=async (locator,label)=>{
      await locator.waitFor({state:'visible'});
      const v=await locator.evaluate(s=>({tier:s.getAttribute('data-refine-glow'),shadow:getComputedStyle(s).boxShadow,edge:getComputedStyle(s).getPropertyValue('--tb-refine-edge').trim()}));
      assert.equal(v.tier,'purple',label+' tier');assert.equal(v.edge,'#bd83ff',label+' edge');assert.match(v.shadow,/189, 131, 255/,label+' purple inset/halo');
      console.log(browserName,label,JSON.stringify(v));
    };
    await page.evaluate(()=>[...document.querySelectorAll('[data-tab="stats"]')].find(x=>x.getBoundingClientRect().width>0)?.click());
    await verify(page.locator('.tb-hs-slot[data-hs-slot="weapon"]'), 'character dagger +10');
    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+browserName+'-stats.png'});
    await page.evaluate(()=>[...document.querySelectorAll('[data-tab="gear"]')].find(x=>x.getBoundingClientRect().width>0)?.click());
    await page.waitForSelector('.tb-equipment-screen .tb-paper-doll-grid .tb-paper-slot.is-filled');
    await page.waitForTimeout(500);
    const results=await page.locator('.tb-paper-doll-grid > .tb-paper-slot').evaluateAll(slots=>slots.map(s=>({tier:s.getAttribute('data-refine-glow'),shadow:getComputedStyle(s).boxShadow,edge:getComputedStyle(s).getPropertyValue('--tb-refine-edge').trim(),empty:s.classList.contains('is-empty')})));
    console.log(JSON.stringify(results));
    assert.deepEqual(results.map(r=>r.tier),['purple','light-blue','dark-blue','purple','light-red','bright-red','light-blue','normal',null]);
    for(const r of results){if(r.tier&&r.tier!=='normal'){assert.ok(r.edge);assert.match(r.shadow,/0px 0px 5px 1px/);}else assert.equal(r.edge,'');}
    await verify(page.locator('.tb-paper-slot[data-slot-index="0"]'),'equipment dagger +10');
    await verify(page.locator('.tb-equipment-choice').filter({hasText:'Кинжал в рюкзаке +10'}).locator('.tb-equipment-choice-art'),'unequipped dagger in the equipment list +10');
    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+browserName+'-gear.png'});
    await page.evaluate(()=>[...document.querySelectorAll('[data-tab="bag"]')].find(x=>x.getBoundingClientRect().width>0)?.click());
    await verify(page.locator('.tb-inv-slot[data-item-select="qa-weapon"]'),'equipped inventory dagger +10');
    if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+browserName+'-bag.png'});
    await browser.close();browser=null;}
  }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
