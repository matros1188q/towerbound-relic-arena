'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.env.TB_TEST_ROOT||path.resolve(__dirname,'..')),assetRoot=path.resolve(process.env.TB_ASSET_ROOT||root),origin='http://towerbound-deep-build.test';
const shim='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({kind:"online"})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const hooks=` window.ritualNativeSetup=()=>{const A=window.TowerboundDeepBuilds,r=A.BUILDS.bleed;window.TowerboundBalanceQA.createCharacter("Ritual QA","assassin");window.TowerboundBalanceQA.prepareSpecialization("bleed",10);const c=live();c.progress.highestEver=20;engine.state.account.familiarChest.owned.push(r.familiar);engine.chooseFamiliar(c.id,r.familiar);c.relics.push(r.relic);c.gear[4]={id:"hands-fixture",type:"equipment",classId:"assassin",slot:"hands",rarity:"Обычная",stats:{}};c.gear[0]={id:"weapon-fixture",type:"equipment",classId:"assassin",slot:"weapon",rarity:"Обычная",stats:{}};c.run.active=true;c.run.id="native-ritual-fixture";for(const id of [r.first,r.second])if(![...c.deck,...c.hand,...c.discard].some(card=>card.id===id))c.deck.push(createCardInstance(id));openProfileTab("skills");return r;};window.ritualNativeStart=()=>{const r=window.TowerboundDeepBuilds.BUILDS.bleed,c=live();window.TowerboundBalanceQA.startStage(1);for(const id of [r.first,r.second]){const card=[...c.deck,...c.hand,...c.discard].find(card=>card.id===id);if(!c.hand.includes(card)){for(const p of ["deck","discard"])if(c[p].includes(card))c[p].splice(c[p].indexOf(card),1);c.hand.push(card);}}for(const e of battle.enemies){e.hp=e.maxHp=100000;e.stunned=true;}c.currentEnergy=3;render();};window.ritualNativeRead=()=>{const c=live(),b=battle,target=b.enemies.find(e=>e.index===b.targetIndex);return {hand:c.hand.map(x=>x.id),energy:c.currentEnergy,state:b.deepBuildV1,bleed:target.bleed,block:b.cardBlock,hp:target.hp,receipt:b.cardHistory||[]};};window.ritualNativeRestore=()=>{const c=live();save();battle=null;const ok=restoreSavedBattle(c);if(ok){screen="battle";render();}return ok;};boot();`;
(async()=>{const browser=await chromium.launch({...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:440,height:956},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;window.__TB_BALANCE_SYNC_TURNS=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.route('**/*',async request=>{const u=new URL(request.request().url());if(u.origin!==origin)return request.abort();
   if(u.pathname==='/towerbound-cloud.js')return request.fulfill({contentType:'application/javascript',body:shim});
   const pathname=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname),base=pathname.startsWith('/assets/')&&fs.existsSync(path.resolve(assetRoot,'.'+pathname))?assetRoot:root,f=path.resolve(base,'.'+pathname);
   try{
    if(f.startsWith(base+path.sep)&&fs.statSync(f).isFile()){
     if(pathname==='/index.html'){let html=fs.readFileSync(f,'utf8');if(!html.includes('/deep-build-combos.js'))html=html.replace(/(<script src="\.\/rpg-rework-ui\.js[^"]*")/,'<script src="./deep-build-combos.js"></script>$1');return request.fulfill({contentType:'text/html',body:html});}
     if(pathname==='/rpg-rework-ui.js')return request.fulfill({contentType:'application/javascript',body:fs.readFileSync(f,'utf8').replace(' boot();',hooks)});
     return request.fulfill({path:f});
    }
   }catch{}
   return request.fulfill({status:404,body:''});
  });
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundCloud);await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
  const recipe=await page.evaluate(()=>window.ritualNativeSetup());
  const analysis=page.locator('details.tb-dk-analysis');await analysis.waitFor({state:'visible'});if(!await analysis.evaluate(e=>e.open))await analysis.locator(':scope > summary').tap();
  await page.locator('[data-deep-build=bleed] summary').tap();
  const panel=page.locator('[data-deep-build=bleed]');assert.match(await panel.innerText(),/готов/);assert.match(await panel.innerText(),/Пепельный волк/);
  assert.match(await panel.innerText(),/оба надеты/);
  await panel.locator('img').first().waitFor({state:'visible'});
  await panel.locator('img').first().evaluate(img=>img.decode());
  assert.ok(await panel.locator('img').first().evaluate(img=>img.naturalWidth>0),'existing card artwork decodes');
  await page.evaluate(()=>window.ritualNativeStart());
  const get=()=>page.evaluate(()=>window.ritualNativeRead());
  const play=async id=>{const state=await get(),index=state.hand.indexOf(id);assert.ok(index>=0);await page.locator('[data-card-play="'+index+'"]').tap();await page.waitForFunction(id=>window.ritualNativeRead().receipt.some(x=>x.side==="hero"&&x.cardId===id),id);};
  await page.locator('[data-action=open-tactics]').tap();assert.match(await page.locator('[data-deep-build-battle]').innerText(),/начни с/);await page.locator('#tbTactics [data-close]').tap();
  await play(recipe.first);let current=await get();assert.equal(current.state.used,false);
  await page.locator('[data-action=open-tactics]').tap();assert.match(await page.locator('[data-deep-build-battle]').innerText(),/подготовлен/);await page.locator('#tbTactics [data-close]').tap();
  assert.equal(await page.evaluate(()=>window.ritualNativeRestore()),true);
  current=await get();assert.equal(current.state.used,false);
  await play(recipe.second);current=await get();assert.equal(current.state.used,true);assert.ok(current.block>0);assert.ok(current.bleed>=2);
  await page.locator('[data-action=open-tactics]').tap();assert.match(await page.locator('[data-deep-build-battle]').innerText(),/использован/);await page.locator('#tbTactics [data-close]').tap();
  assert.deepEqual(errors,[]);await page.close();
  console.log('Native 440x956: profile recipe with real art/conditions, genuine taps, armed status, restored screen, actual finishing card, used state, 0 JS errors PASS');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
