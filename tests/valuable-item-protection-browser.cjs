'use strict';
// Local fixture only, all outbound requests blocked. Exercises real mobile UI
// and actual local persistence, never an authenticated or production account.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.join(__dirname,'..');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
   await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Защита QA','assassin');qa.prepareSpecialization('poison',25);
    const e=window.TowerboundRework,c=e.state.characters[0],item=(id,slot,props={})=>({id,name:id,slot,rarity:'Обычная',type:'equipment',classId:'assassin',stats:{attack:5,health:10,defense:10},itemLevel:25,refine:0,socketsAvailable:0,installedGems:[],...props});
    c.gear=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'].map(slot=>item('qa-'+slot,slot));
    c.bag=[item('qa-lock-bag','head',{stats:{defense:999}}),item('qa-trash','ring',{stats:{attack:1}}),item('qa-upgrade','weapon',{rarity:'Редкая',stats:{attack:999},twoHanded:true}),item('qa-refined','legs',{refine:3}),{id:'qa-gems',type:'enhancement_stone',level:2,quantity:4,stoneType:{class_id:'assassin',branch_id:'poison',slot:'weapon',name:'QA Ruby',attack_per_level:20}}];
    // QA created only this synthetic character. Enable actual production save()
    // for the UI clicks below; no network route can reach a remote service.
    window.__TB_BALANCE_TEST_MODE=false;
    window.TowerboundReworkUI.showMap();
   });
   const click=async locator=>{await locator.scrollIntoViewIfNeeded();await locator.tap({timeout:8000})};
   async function openGear(){
    await page.waitForTimeout(300);
    await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
    await click(page.locator('#tbGlobalBottomNav [data-nav-tab=profile]'));
    await click(page.locator('.tb-sheet-tabs button[data-tab=gear]'));
    await page.locator('.tb-equipment-screen').waitFor();
   }
   const snap=()=>page.evaluate(()=>{
    const c=window.TowerboundRework.state.characters[0],disk=JSON.parse(localStorage.getItem('tb-rpg-v2')||'{}');
    return{gear:c.gear,bag:c.bag,disk:disk.characters?.[0]};
   });
   const assertLock=async(id,locked)=>{
    await page.waitForFunction(({id,locked})=>{
     const c=window.TowerboundRework.state.characters[0],d=JSON.parse(localStorage.getItem('tb-rpg-v2')||'{}').characters?.[0];
     const find=x=>[...(x?.bag||[]),...(x?.gear||[]).filter(Boolean)].find(i=>i.id===id);
     return find(c)?.locked===locked&&find(d)?.locked===locked;
    },{id,locked});
   };
   await openGear();
   const sheet=page.locator('.tb-item-detail-sheet'),picker=page.locator('dialog.tb-forge-picker');
   const closePicker=async()=>{if(await picker.isVisible())await click(picker.locator('[data-action=forge-slot-close]'));};
   const choose=async(slot,id)=>{
    await closePicker();await click(page.locator('.tb-paper-slot[data-slot-index="'+slot+'"]'));await picker.waitFor();
    const tile=picker.locator('[data-action=forge-candidate][data-forge-item="'+id+'"]');if(await tile.isVisible())await click(tile);
    return picker.locator('[data-item-select="'+id+'"]');
   };
   await click(await choose(2,'qa-lock-bag'));await sheet.waitFor();
   await click(sheet.locator('[data-item-lock="qa-lock-bag"]'));await assertLock('qa-lock-bag',true);
   assert.equal(await sheet.locator('[data-item-lock="qa-lock-bag"]').getAttribute('aria-pressed'),'true');
   await click(sheet.locator('.tb-item-detail-close'));await choose(2,'qa-lock-bag');
   assert.equal(await picker.locator('[data-salvage="qa-lock-bag"]').isDisabled(),true);
   assert.equal(await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];return e.canSalvageItem(c.id,'qa-lock-bag').allowed;}),false);
   assert.ok((await snap()).bag.some(x=>x.id==='qa-lock-bag'&&x.locked));await closePicker();
   for(const [slot,id] of [[0,'qa-weapon'],[6,'qa-offhand']]){
    await click(await choose(slot,id));await sheet.waitFor();await click(sheet.locator('[data-item-lock="'+id+'"]'));await assertLock(id,true);
    await click(sheet.locator('.tb-item-detail-close'));await closePicker();
   }
   await click(page.locator('.tb-forge-equipment-actions [data-action=equip-best]'));
   let after=await snap();assert.equal(after.gear[0].id,'qa-weapon');assert.equal(after.gear[6].id,'qa-offhand');assert.equal(after.gear[2].id,'qa-head');
   assert.ok(after.bag.some(x=>x.id==='qa-lock-bag'&&x.locked));assert.ok(after.bag.some(x=>x.id==='qa-upgrade'));
   const bulk=page.locator('.tb-forge-equipment-actions [data-action=salvage-gray]');
   assert.equal(await bulk.count(),1,'safe bulk salvage must be reachable from the equipped item screen');
   await click(bulk);const confirm=page.locator('dialog.tb-scroll-dialog[open]');await confirm.waitFor();
   const untouched=await snap();await click(confirm.locator('.td-cancel'));assert.deepEqual((await snap()).bag,untouched.bag,'cancelling bulk salvage changes nothing');
   await click(bulk);await click(confirm.locator('.td-accept'));
   after=await snap();
   assert.ok(!after.bag.some(x=>x.id==='qa-trash'));assert.ok(after.bag.some(x=>x.id==='qa-lock-bag'&&x.locked));assert.ok(after.bag.some(x=>x.id==='qa-refined'&&x.refine===3));
   assert.ok(after.disk.bag.some(x=>x.id==='qa-lock-bag'&&x.locked));assert.equal(after.disk.gear[0].locked,true);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundRework?.state?.characters?.length===1);
   await page.evaluate(()=>{window.__TB_BALANCE_TEST_MODE=false;window.TowerboundReworkUI.showMap()});
   await assertLock('qa-lock-bag',true);await assertLock('qa-weapon',true);await assertLock('qa-offhand',true);
   await openGear();await choose(2,'qa-lock-bag');assert.equal(await picker.locator('[data-salvage="qa-lock-bag"]').isDisabled(),true);
   await click(picker.locator('[data-item-select="qa-lock-bag"]'));await click(sheet.locator('[data-item-lock="qa-lock-bag"]'));await assertLock('qa-lock-bag',false);
   await click(sheet.locator('.tb-item-detail-close'));await choose(2,'qa-lock-bag');await click(picker.locator('[data-salvage="qa-lock-bag"]'));
   await page.waitForFunction(()=>!window.TowerboundRework.state.characters[0].bag.some(x=>x.id==='qa-lock-bag'));
   after=await snap();assert.ok(!after.disk.bag.some(x=>x.id==='qa-lock-bag'));assert.equal(after.gear[0].id,'qa-weapon');
   if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+viewport.height+'.png'});
   assert.deepEqual(errors,[],'no uncaught browser errors');
   console.log(viewport,'bag+gear locks, rejected direct salvage, protected auto equip and bulk salvage, real local save/reload/unlock passed');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
