'use strict';
// Exact A/B over actual versioned local source roots. No screenshots, no real
// account, no synthetic visual effects. Only the test hand is injected; all
// card play / end turn is through real input and ordinary production resolver.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {webkit}=require(require.resolve('playwright',{paths:[process.cwd(),__dirname]}));
const root=path.resolve(process.env.TB_ROOT||process.cwd()),height=Number(process.env.TB_AB_HEIGHT||956),width=440;
const expect=String(process.env.TB_EXPECT_VISUAL210||'1')==='1',isolate=process.env.TB_LEGACY_ISOLATE||'none',phases=(process.env.TB_AB_PHASE||'two,combined,strike,exhaust,turn').split(',');
assert.ok([956,770].includes(height));assert.ok(phases.every(x=>['two','combined','strike','exhaust','turn'].includes(x)));assert.ok(['none','rig','legacy-fx'].includes(isolate));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(file,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const failures=[];
 try{for(const phase of phases){
  let browser,page,closing=false,crashed=false,last='boot',errors=[];
  const log=(label,data)=>{last=label;console.log('AB',JSON.stringify({expected:expect?'visual210':'astra-v1634',height,isolate,phase,label,data}));};
  try{
   browser=await webkit.launch({headless:true});
   page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',serviceWorkers:'block'});
   page.on('crash',()=>{crashed=true;console.error('AB PAGE PROCESS CRASH',JSON.stringify({height,isolate,phase,last,errors}));});
   browser.on('disconnected',()=>{if(!closing)console.error('AB BROWSER PROCESS DISCONNECTED',JSON.stringify({height,isolate,phase,last,errors}));});
   page.on('pageerror',e=>{errors.push(e.message);console.error('AB JS ERROR',e.message)});
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
   const cardMode=process.env.TB_CARD_ISOLATE||'none';
   if(cardMode==='new-card'||cardMode==='both')await page.route('**/visual210-cards.js*',r=>{const s=fs.readFileSync(path.join(root,'visual210-cards.js'),'utf8'),mark='if(reduced()||!stage()||!from)return;';assert.equal(s.split(mark).length,2);return r.fulfill({contentType:'application/javascript',body:s.replace(mark,'return; /* diagnostic only: retain all other hooks */')});});
   if(cardMode==='old-dom'||cardMode==='both')await page.route('**/combat-animations.js*',r=>{const s=fs.readFileSync(path.join(root,'combat-animations.js'),'utf8'),mark='const fxBlocked=()=>doc.hidden||reduced()||doc.body?.classList?.contains("tbp-low-effects");';assert.equal(s.split(mark).length,2);return r.fulfill({contentType:'application/javascript',body:s.replace(mark,'const fxBlocked=()=>true;')});});
   // Optional test-only isolation of legacy self-mounting rig canvas scripts.
   // Keep all new visual modules, standard arena FX, normal CSS motion and resolver.
   if(isolate==='rig')for(const name of ['assassin-2d-rig.js','class-2d-rigs.js'])await page.route('**/'+name+'*',r=>r.fulfill({contentType:'application/javascript',body:'/* isolated legacy canvas rig for diagnostic only */'}));
   if(isolate==='legacy-fx'){
    // Test-only narrow suppression of old particle/raster emitters, not new
    // Visual210 modules or resolver. Keep API methods available for wrappers.
    for(const [name,original,replace] of [
     ['arena-light.js','const low=()=>d.body?.classList?.contains("tbp-low-effects");','const low=()=>true;'],
     ['combat-animations.js','const fxBlocked=()=>doc.hidden||reduced()||doc.body?.classList?.contains("tbp-low-effects");','const fxBlocked=()=>true;']
    ])await page.route('**/'+name+'*',r=>{const code=fs.readFileSync(path.join(root,name),'utf8');assert.equal(code.split(original).length,2,'exact legacy FX diagnostic anchor '+name);return r.fulfill({contentType:'application/javascript',body:code.replace(original,replace)});});
   }
   await page.route('**/rpg-rework-ui.js*',r=>{const code=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),mark='\n boot();\n';assert.equal(code.split(mark).length,2,'exact boot instrumentation anchor');return r.fulfill({contentType:'application/javascript',body:code.replace(mark,'\n window.__abQA={raw:()=>({c:live(),b:battle}),render};\n boot();\n')})});
   await page.addInitScript(seed=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');if(seed){let n=seed>>>0;Math.random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}},Number(process.env.TB_AB_SEED||0));
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__abQA&&window.__TB_AUDIT_LOCAL_CLOUD&&window.TowerboundCloud?.signedIn&&window.TowerboundCloud?.savesReady);
   await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
   const state=()=>page.evaluate(()=>{const {c,b}=window.__abQA.raw();return {round:b?.round,actor:b?.actor?.type,played:b?.cardsPlayedThisTurn||0,energy:c?.currentEnergy,block:b?.cardBlock||0,target:b?.targetIndex,enemies:(b?.enemies||[]).map(e=>[e.index,e.hp,e.alive]),hand:c?.hand.map(x=>x.instanceId),discard:c?.discard.map(x=>x.instanceId),exhaust:c?.exhaustPile.map(x=>x.instanceId),fx:{old:document.querySelectorAll('#tbAnimLayer>*').length,oldStrike:!!document.querySelector('#tbStrikeLight'),new:document.querySelectorAll('.tb210-card-fx,.v210-arena-fx').length},canvases:[...document.querySelectorAll('canvas')].map(c=>[c.id||c.className,c.width,c.height]),art:[...document.querySelectorAll('.new-hero-stage-img,.new-enemy-img,.card-image')].map(i=>[i.getAttribute('src'),i.naturalWidth,i.naturalHeight]),arena:document.querySelector('.tb-arena-bg-layer.is-visible')?.dataset.src||document.querySelector('.new-battle-wrap')?.style.getPropertyValue('--tb-arena-background'),normal:!matchMedia('(prefers-reduced-motion:reduce)').matches,modules:!!window.TowerboundVisual210Cards&&!!window.TowerboundVisual210Arena};});
   const cls=height===956?'assassin':'bishop',branch=height===956?'bleed':'healing';
   await page.evaluate(({cls,branch,phase})=>{const q=window.TowerboundBalanceQA;q.createCharacter('Тест',cls);q.prepareSpecialization(branch,10);const hero=q.engine().state.characters[0];hero.progress.highestEver=2;hero.progress.currentStage=3;hero.run.active=true;q.startStage(3);const {c,b}=window.__abQA.raw(),s=q.cardDatabase().strike,d=q.cardDatabase().defend;for(const e of b.enemies)e.hp=e.maxHp=100000;c.currentEnergy=3;
    const ordinary={...structuredClone(s),rarity:'legendary',instanceId:'ab-strike'},exhaust={...structuredClone(d),exhaust:true,instanceId:'ab-exhaust'},discard={...structuredClone(s),instanceId:'ab-turn-discard'},ethereal={...structuredClone(d),ethereal:true,instanceId:'ab-turn-exhaust'};
    c.hand=phase==='strike'?[ordinary,discard,ethereal]:phase==='exhaust'?[exhaust,discard,ethereal]:phase==='turn'?[discard,ethereal,{...structuredClone(d),retain:true,instanceId:'ab-retain'}]:[ordinary,exhaust,discard,ethereal];
    window.__abQA.render();
   },{cls,branch,phase});
   await page.locator('#cardHand [data-card-play="0"]').waitFor();
   const inputPoint=async(selector,fy=.5)=>{
    const until=Date.now()+8000;let lastProbe;
    while(Date.now()<until){
     lastProbe=await page.evaluate(({selector,fy})=>{const e=document.querySelector(selector);if(!e)return null;const r=e.getBoundingClientRect(),s=getComputedStyle(e);const x=r.x+r.width/2,y=r.y+r.height*fy,t=document.elementFromPoint(x,y);return{rect:[r.x,r.y,r.width,r.height],opacity:s.opacity,disabled:!!e.disabled,hit:!!t&&e.contains(t),point:{x,y}}},{selector,fy});
     if(lastProbe?.hit&&!lastProbe.disabled&&Number(lastProbe.opacity)>.12){await page.waitForTimeout(32);const second=await page.evaluate(({selector,fy})=>{const e=document.querySelector(selector);if(!e)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height*fy;return e.contains(document.elementFromPoint(x,y))&&!e.disabled?{x,y}:null;},{selector,fy});if(second&&Math.hypot(second.x-lastProbe.point.x,second.y-lastProbe.point.y)<=2)return second;}
     await page.waitForTimeout(50);
    }
    throw Error('real target inaccessible '+selector+' '+JSON.stringify(lastProbe));
   };
   const tap=async(sel)=>{const p=await inputPoint(sel);await page.touchscreen.tap(p.x,p.y);};
   const lira='.tb-lira-pop:not(.is-hidden):not([aria-hidden="true"]) .tb-lira-close';if(await page.locator(lira).isVisible())await tap(lira);
   let initial=await state();assert.equal(initial.normal,true);assert.equal(initial.modules,expect,'exact baseline/current module identity');assert.equal(initial.energy,3);assert.equal(initial.played,0);log('scene-ready',initial);
   // The same native drag/cancel as the failing cards fixture on multi-action cases.
   if(phase==='two'||phase==='combined'){
    const p=await inputPoint('#cardHand [data-card-play="0"]',.35);await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x,p.y-28);
    await page.locator('.tb-card-dragging').waitFor();await page.mouse.move(1,height-1);await page.mouse.up();await page.locator('.tb-card-dragging').waitFor({state:'detached'});assert.equal((await state()).played,0);log('drag-cancel',await state());await page.waitForTimeout(400);
   }
   let played=0;
   if(['two','combined','strike'].includes(phase)){
    await tap('#cardHand [data-card-play="0"]');played++;
    await page.waitForFunction(n=>window.__abQA.raw().b.cardsPlayedThisTurn===n,played,{timeout:8000,polling:50});
    const s=await state();assert.ok(s.discard.includes('ab-strike'),'actual ordinary pile');assert.ok(s.energy<initial.energy);assert.ok(s.enemies.some((e,i)=>e[1]<initial.enemies[i][1]),'real damage');log('strike-committed',s);
   }
   if(['two','combined','exhaust'].includes(phase)){
    const before=await state();await tap('#cardHand [data-card-play="0"]');played++;
    await page.waitForFunction(n=>window.__abQA.raw().b.cardsPlayedThisTurn===n,played,{timeout:8000,polling:50});
    const s=await state();assert.ok(s.exhaust.includes('ab-exhaust'),'actual exhaust pile');assert.ok(s.block>before.block);assert.ok(s.energy<before.energy);log('exhaust-committed',s);
   }
   if(phase==='combined'||phase==='turn'){
    await tap('#endturn');await page.waitForFunction(()=>{const b=window.__abQA.raw().b;return b?.actor?.type==='enemy'||b?.round>1;},null,{timeout:8000,polling:50});const s=await state();
    assert.ok(s.discard.includes('ab-turn-discard'),'actual end-turn discard');assert.ok(s.exhaust.includes('ab-turn-exhaust'),'actual end-turn ethereal exhaust');if(phase==='turn')assert.ok(s.hand.includes('ab-retain'),'actual retained card');log('turn-committed',s);
    await page.waitForFunction(()=>{const b=window.__abQA.raw().b;return b?.round>1&&b.actor?.type==='player'},null,{timeout:20000,polling:100});log('next-player-turn',await state());
   }
   // Same cleanup contract in A/B: all actual transient card/strike layers must
   // detach. New selectors are absent in baseline and therefore naturally true.
   await page.waitForFunction(()=>!document.querySelector('#tbStrikeLight,.tb210-card-fx-layer,.tb210-card-fx,.v210-arena-fx'),null,{timeout:5000,polling:50});
   log('cleanup-detached',await state());await page.waitForTimeout(350);const after=await state();assert.equal(after.fx.new,0);assert.equal(after.fx.oldStrike,false);assert.deepEqual(errors,[]);log('PASS',after);
  }catch(e){console.error('AB FAILURE',JSON.stringify({height,isolate,phase,last,crashed,errors,message:String(e)}));failures.push({phase,last,crashed,message:String(e)});}
  finally{closing=true;await page?.close().catch(()=>{});await browser?.close().catch(()=>{});}
 }}finally{server.close();}
 console.log('AB SUMMARY',JSON.stringify({expect,height,isolate,failures}));assert.deepEqual(failures,[],'actual action/cleanup A/B failures');
})().catch(e=>{console.error(e);process.exitCode=1;});
