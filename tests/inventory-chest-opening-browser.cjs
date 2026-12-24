'use strict';
// Genuine touch and persisted local fixture, no production save/account requests.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {serverFor,setupPage,realTouch,realDock,localHero}=require('./visual210-p2-native.cjs');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.env.TB_ROOT||process.cwd());
(async()=>{
 const {server,url}=await serverFor(root);let browser;
 try{
  const kind=process.env.TB_BROWSER||'chromium';browser=await ({chromium,webkit})[kind].launch({headless:true,...(kind==='chromium'?{args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{})});
  const heights=process.env.TB_NATIVE_HEIGHT?[Number(process.env.TB_NATIVE_HEIGHT)]:[956,770,812];
  for(const height of heights){
   const page=await browser.newPage({viewport:{width:height===812?375:440,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await setupPage(page,{url,seed:73523});
   await localHero(page,{name:'Испытатель',classId:'assassin',branch:'bleed',level:10});
   await page.evaluate(()=>{
    const c=window.TowerboundRework.state.characters[0];c.bag.push({id:'qa-secret',type:'treasure_cache',name:'Сундук тайной комнаты',rarity:'Эпическая',quantity:2},{id:'qa-other',type:'treasure_chest',name:'Сундук с сокровищами',quantity:1},{id:'qa-locked',type:'secret_chest',name:'Защищённый сундук',locked:true},{id:'qa-invalid',type:'secret_chest',name:'Пустой сундук',quantity:0});
    window.__TB_BALANCE_TEST_MODE=false;window.TowerboundSaveManager.save(window.TowerboundRework.state);
   });
   const read=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0],disk=JSON.parse(localStorage.getItem('tb-rpg-v2')||'{}').characters?.[0];return{bag:c.bag,disk:disk?.bag,silver:c.silver,diamonds:window.TowerboundRework.state.account.diamonds};});
   const before=await read(),tap=(selector)=>realTouch(page,selector);
   await realDock(page,'profile');await tap('[data-tab=gear]');await tap('[data-tab=bag]');
   await tap('.tb-inv-tile[data-item-select="qa-secret"]');
   const sheet='.tb-item-detail-sheet',action=sheet+' [data-open-inventory-chest="qa-secret"]';
   await page.locator(sheet).waitFor();assert.match(await page.locator(sheet).innerText(),/12 ядер монстра, 2 камня заточки и 1 долото/);
   if(process.env.TB_CAPTURE&&height===956){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.locator(sheet+' img').first().waitFor();await page.waitForTimeout(300);await page.screenshot({path:path.join(process.env.TB_CAPTURE,'secret-chest-before.png')});await page.locator(sheet).screenshot({path:path.join(process.env.TB_CAPTURE,'secret-chest-modal.png')});}
   await tap(action);
   await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].bag.find(x=>x.id==='qa-secret')?.quantity===1);
   const one=await read();assert.equal(one.silver,before.silver);assert.equal(one.diamonds,before.diamonds);assert.equal(one.disk.find(x=>x.id==='qa-secret').quantity,1);
   assert.match(await page.locator(sheet+' .tb-inventory-chest-receipt').innerText(),/Ядро монстра ×12 · Камень заточки ×2 · Долото ×1/);
   if(process.env.TB_CAPTURE&&height===956)await page.screenshot({path:path.join(process.env.TB_CAPTURE,'secret-chest-receipt.png')});
   await page.waitForTimeout(500);await tap(action);await page.waitForFunction(()=>!window.TowerboundRework.state.characters[0].bag.some(x=>x.id==='qa-secret'));
   assert.equal((await read()).disk.some(x=>x.id==='qa-secret'),false);
   await tap('.tb-inv-tile[data-item-select="qa-locked"]');assert.equal(await page.locator(sheet+' [data-open-inventory-chest]').isDisabled(),true);
   await tap(sheet+' .tb-item-detail-close');
   await tap('.tb-inv-tile[data-item-select="qa-invalid"]');const invalid=await read();await tap(sheet+' [data-open-inventory-chest]');assert.deepEqual(await read(),invalid);
   await tap(sheet+' .tb-item-detail-close');
   await tap('.tb-inv-tile[data-item-select="qa-other"]');await tap(sheet+' [data-open-inventory-chest]');await page.waitForFunction(()=>!window.TowerboundRework.state.characters[0].bag.some(x=>x.id==='qa-other'));
   const after=await read(),count=(bag,t)=>bag.filter(x=>x.type===t).reduce((n,x)=>n+Number(x.quantity??1),0);
   assert.equal(after.silver,before.silver+100);assert.equal(after.diamonds,before.diamonds);assert.equal(count(after.bag,'craft_material')-count(before.bag,'craft_material'),30);assert.equal(count(after.bag,'refine_stone')-count(before.bag,'refine_stone'),5);assert.equal(count(after.bag,'chisel')-count(before.bag,'chisel'),2);assert.deepEqual(after.disk,after.bag);assert.deepEqual(errors,[]);
   console.log('INVENTORY CHEST MOBILE PASS',kind,height);await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
