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
   await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);const e=window.TowerboundRework,c=e.state.characters[0],gem={level:2,stoneType:{class_id:'assassin',branch_id:'poison',crit_per_level:.015},stoneId:'qa-gem'},item={id:'qa-ring',name:'Кольцо QA',type:'equipment',slot:'ring',equipmentVersion:3,rarity:'Легендарная',classId:'assassin',branchId:'poison',setId:'assassin.set.legendary',equipmentSet:true,stats:{critDamage:.07,damageBonus:.06},itemLevel:25,refine:10,socketsAvailable:2,installedGems:[gem],sockets:[gem],locked:true,bossLoot:true};c.gear[7]=item;c.bag=c.bag.filter(x=>x.type!=='craft_material');c.bag.push({id:'qa-core',type:'craft_material',quantity:100});c.run.stage=null;c.run.active=false;c.run.playerHp=e.maxHp(c);window.TowerboundReworkUI.openProfileTab('gear');});
   const tap=async loc=>{await loc.scrollIntoViewIfNeeded();await loc.tap({timeout:5000});};
   await tap(page.locator('.tb-paper-slot[data-action="forge-slot-open"][data-slot-index="7"]'));const picker=page.locator('.tb-forge-picker[open]');await picker.waitFor();await tap(picker.locator('[data-forge-item="qa-ring"]'));await tap(picker.locator('[data-item-select="qa-ring"]'));const panel=page.locator('[data-reforge-panel]');await panel.waitFor();assert.match(await panel.innerText(),/50 ядер/);assert.equal(await panel.locator('[data-reforge-action="preview"]').count(),2);
   await page.evaluate(()=>{window.__TB_BALANCE_TEST_MODE=false;window.__reforgeWrites=0;const setter=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='tb-rpg-v2')window.__reforgeWrites++;return setter.call(this,k,v)}});
   const state=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{item:c.gear[7],bag:c.bag.filter(x=>x.type==='craft_material'),hp:c.run.playerHp,piles:{deck:c.deck,hand:c.hand,discard:c.discard,exhaust:c.exhaustPile,energy:c.currentEnergy},writes:window.__reforgeWrites}});
   const before=await state(),choose=panel.locator('[data-reforge-from="critDamage"]'),apply=panel.locator('[data-reforge-action="apply"]');
   await tap(choose);assert.match(await panel.locator('[data-reforge-preview]').innerText(),/Макс. ОЗ/);assert.deepEqual(await state(),before);
   await tap(panel.locator('[data-reforge-action="cancel"]'));assert.equal(await apply.count(),0);assert.deepEqual(await state(),before);
   await tap(choose);await tap(apply);const after=await state();
   assert.deepEqual(after.item.stats,{damageBonus:.06,healthPercent:.07});for(const key of Object.keys(before.item))if(key!=='stats')assert.deepEqual(after.item[key],before.item[key],key);
   assert.equal(after.bag.reduce((n,x)=>n+x.quantity,0),before.bag.reduce((n,x)=>n+x.quantity,0)-50);assert.equal(after.hp,before.hp);assert.deepEqual(after.piles,before.piles);assert.ok(after.writes>0);assert.equal(await panel.locator('[data-reforge-action="preview"]').count(),0);assert.match(await panel.innerText(),/уже перекован/);
   await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA?.inspect()?.character?.classId==='assassin');await page.evaluate(()=>window.TowerboundReworkUI.openProfileTab('gear'));await tap(page.locator('.tb-paper-slot[data-action="forge-slot-open"][data-slot-index="7"]'));await picker.waitFor();await tap(picker.locator('[data-forge-item="qa-ring"]'));await tap(picker.locator('[data-item-select="qa-ring"]'));assert.match(await panel.innerText(),/уже перекован/);
   assert.deepEqual((await state()).item,after.item);assert.deepEqual((await state()).bag,after.bag);
   assert.deepEqual(errors,[],'browser errors');
   console.log(viewport,'real reforge preview/cancel/apply, no preview writes, exact cost, protection and reload');
   await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
