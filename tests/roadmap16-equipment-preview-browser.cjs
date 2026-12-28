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
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);
    const e=window.TowerboundRework,c=e.state.characters[0],item=(id,slot,rarity,extra={})=>({id,slot,rarity,type:'equipment',classId:'assassin',stats:{attack:20,health:40,defense:10},itemLevel:25,refine:0,socketsAvailable:1,installedGems:[],...extra});
    c.gear=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'].map((slot,i)=>item('qa-'+slot,slot,i===0?'Редкая':'Легендарная'));
    c.bag.push(item('qa-candidate','weapon','Легендарная'),{id:'qa-refine',type:'refine_stone',quantity:2},{id:'qa-gem',type:'enhancement_stone',level:2,stoneType:{class_id:'assassin',branch_id:'poison',slot:'weapon',name:'QA Ruby',attack_per_level:20,health_per_level:15}});
    window.TowerboundReworkUI.showMap();
   });
   await page.waitForTimeout(500);
   await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
   await page.locator('#tbGlobalBottomNav [data-nav-tab=profile]').click();
   await page.locator('.tb-sheet-tabs button[data-tab=gear]').click();
   const snapshot=()=>page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];return {state:JSON.stringify(e.state),disk:localStorage.getItem('tb-rpg-v2'),gear:c.gear,bag:c.bag}});
   const stable=await snapshot(),unchanged=async(label,prior)=>{const after=await snapshot();assert.equal(after.state,prior.state,label+' live');assert.equal(after.disk,prior.disk,label+' disk')};
   const click=async locator=>{await locator.scrollIntoViewIfNeeded();await locator.tap();};
   await click(page.locator('.tb-paper-slot[data-action="forge-slot-open"][data-slot-index="0"]'));
   const picker=page.locator('.tb-forge-picker[open]');await picker.waitFor();await click(picker.locator('[data-forge-item="qa-candidate"]'));await click(picker.locator('.tb-forge-full-compare > summary'));
   const compare=picker.locator('.tb-forge-full-compare');assert.match(await compare.innerText(),/Редкая.*Легендарная/s);assert.match(await compare.innerText(),/Макс. ОЗ/);
   await unchanged('equip preview',stable);
   await click(picker.locator('[data-equip="qa-candidate"]'));
   let after=await snapshot();assert.equal(after.gear[0].id,'qa-candidate');assert.ok(after.bag.some(x=>x.id==='qa-weapon'));
   if(!await picker.isVisible())await click(page.locator('.tb-paper-slot[data-action="forge-slot-open"][data-slot-index="0"]'));
   await picker.waitFor();await click(picker.locator('[data-forge-item="qa-candidate"]'));await click(picker.locator('[data-item-select="qa-candidate"]'));
   const sheet=page.locator('.tb-item-detail-sheet');await sheet.waitFor();
   assert.match(await sheet.locator('[data-equipment-preview=refine]').innerText(),/100%/);
   await unchanged('refine preview',after);
   await click(sheet.locator('[data-refine-item="qa-candidate"]'));
   await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[0].refine===1);
   after=await snapshot();assert.equal(after.bag.find(x=>x.id==='qa-refine').quantity,1);
   await click(sheet.locator('[data-stone-picker="qa-candidate"]'));
   await click(sheet.locator('[data-stone-preview="qa-gem"]'));
   assert.match(await sheet.locator('[data-equipment-preview=gem]').innerText(),/Атака/);
   await unchanged('gem selection preview',after);
   assert.equal(await sheet.locator('[data-stone-choice=qa-gem]').count(),1);
   await click(sheet.locator('[data-stone-choice=qa-gem]'));
   await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].gear[0].installedGems.length===1);
   after=await snapshot();assert.equal(after.bag.some(x=>x.id==='qa-gem'),false);
   assert.equal(after.gear[0].installedGems[0].stoneId,'qa-gem');
   assert.equal(after.bag.find(x=>x.id==='qa-refine').quantity,1);
   await click(sheet.locator('.tb-item-detail-close'));
   assert.equal(await sheet.count(),0);
   assert.deepEqual(errors,[],'browser errors');
   console.log(viewport,'real equip, refine, gem confirmation; no preview state/disk writes');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
