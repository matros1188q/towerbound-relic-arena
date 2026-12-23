'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const {startClip}=require('./visual210-native-capture.cjs');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.jpeg':'image/jpeg'};
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const fixture=original.replace(' boot();',' window.v210ArenaQA={state:()=>battle,phase:updateBossPhase,plan:planEnemyIntents,render,hit:applyTargetDamage,save,play:playCard,flush:flushPendingCardAction,leave:()=>{screen="map";render();}};boot();');assert.notEqual(fixture,original);
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(p==='/rpg-rework-ui.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end(fixture);fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})});const url='http://127.0.0.1:'+server.address().port;
  let primaryPalette=null;
  for(const [width,height,motion] of [[440,956,'no-preference'],[440,770,'reduce'],[375,812,'no-preference']]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:motion,serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;window.__TB_BALANCE_SYNC_TURNS=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.v210ArenaQA&&window.TowerboundVisual210Arena&&window.__TB_AUDIT_LOCAL_CLOUD&&window.TowerboundCloud?.savesReady);await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
   const evidence=process.env.TB_EVIDENCE==='1'&&!!process.env.TB_CAPTURE&&height===956&&motion==='no-preference';
   const clip=label=>startClip(page,process.env.TB_CAPTURE,label,{enabled:evidence,tail:650});
   const capture=async label=>{if(evidence){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_CAPTURE,label+'.png')});}};
   const finishIntro=await clip('arena-boss-intro');
   const start=await page.evaluate(stage=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const c=qa.engine().state.characters[0];c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;qa.startStage(stage);const boss=document.querySelector('.tb-boss-enemy .new-enemy-img');return {name:boss?.alt,intro:document.querySelector('.v210-boss-intro>b')?.textContent,stats:window.TowerboundVisual210Arena.stats()}},height===812?130:30);
   assert.ok(start.name&&start.intro===start.name,JSON.stringify(start));assert.equal(start.stats.intros,1);await finishIntro();
   await page.waitForFunction(()=>document.querySelector('.v210-arena-depth')&&document.querySelector('.new-enemy-img')?.complete&&document.querySelectorAll('.v210-shadow').length>=2,null,{timeout:6000}).catch(async err=>{console.error('ACTOR GEOMETRY',await page.evaluate(()=>({actor:[...document.querySelectorAll('.new-hero-stage-img,.new-enemy-img')].map(i=>({src:i.currentSrc,complete:i.complete,width:i.naturalWidth,box:i.getBoundingClientRect().toJSON(),visibility:getComputedStyle(i).visibility})),field:document.querySelector('.new-battle-middle')?.getBoundingClientRect().toJSON(),stats:window.TowerboundVisual210Arena.stats()})));throw err;});
   await page.waitForFunction(()=>{const el=document.querySelector('.v210-arena-depth'),hud=document.querySelector('.new-hero-side');return el&&hud&&el.getBoundingClientRect().bottom<=hud.getBoundingClientRect().top+2&&!document.querySelector('.v210-boss-intro');},null,{timeout:6000}).catch(async err=>{console.error('DEPTH OVERFLOW',await page.evaluate(()=>{const f=document.querySelector('.new-battle-middle'),d=document.querySelector('.v210-arena-depth'),h=document.querySelector('.new-hero-side');const geom=x=>({box:x.getBoundingClientRect().toJSON(),position:getComputedStyle(x).position,gridArea:getComputedStyle(x).gridArea,rows:getComputedStyle(x).gridTemplateRows,transform:getComputedStyle(x).transform,height:getComputedStyle(x).height});return {field:geom(f),depth:geom(d),hud:geom(h)}}));throw err;});
   const depth=await page.locator('.v210-arena-depth').evaluate(el=>({box:el.getBoundingClientRect().toJSON(),hud:document.querySelector('.new-hero-side').getBoundingClientRect().toJSON(),layers:el.children.length,shadows:el.querySelectorAll('.v210-shadow').length,pointer:getComputedStyle(el).pointerEvents,animation:getComputedStyle(el.querySelector('.v210-horizon-fog')).animationName}));
   assert.equal(depth.layers,7);assert.ok(depth.shadows>=2,JSON.stringify(depth));assert.equal(depth.pointer,'none');assert.ok(depth.box.bottom<=depth.hud.top+2,JSON.stringify(depth));if(motion==='reduce')assert.equal(depth.animation,'none');
   await page.waitForFunction(()=>{const p=window.TowerboundVisual210Arena.palette(),bg=document.querySelector('.tb-arena-bg-layer');return bg?.classList.contains('is-visible')&&p.some((x,i)=>x!==['#d6c2a0','#8a8795'][i]);},null,{timeout:10000});
   const palette=await page.evaluate(()=>({colors:window.TowerboundVisual210Arena.palette(),background:document.querySelector('.tb-arena-bg-layer').style.backgroundImage}));assert.equal(palette.colors.length,2);assert.ok(palette.colors.every(x=>/^#[\da-f]{6}$/.test(x)));await capture('arena-depth');
   if(height===956)primaryPalette=palette;
   if(height===812){assert.notEqual(palette.background,primaryPalette.background,'two actual distinct arena images');assert.notDeepEqual(palette.colors,primaryPalette.colors,'real image palette responds to environment');if(process.env.TB_EVIDENCE==='1'&&process.env.TB_CAPTURE)await page.screenshot({path:path.join(process.env.TB_CAPTURE,'arena-secondary-palette.png')});}
   // Exact committed resolver hit (not an isolated animation trigger); explicit
   // ordinary flag comes from absent critical, then actual card's guaranteed crit.
   const finishNormal=await clip('arena-normal-hit');
   const regular=await page.evaluate(()=>{const h=window.v210ArenaQA,b=h.state(),e=b.enemies.find(x=>x.type==='boss');Object.assign(e,{hp:100000,maxHp:100000,shield:0,weakness:null,resistance:null,vulnerable:0});b.animCrit=false;const before=e.hp;const hit=h.hit(e,30,'physical',{});return {dealt:hit.dealt,before,after:e.hp,critical:document.querySelector('.v210-damage-value')?.dataset.v210Critical,live:window.TowerboundVisual210Arena.stats()}});
   assert.ok(regular.dealt>0&&regular.after<regular.before,JSON.stringify(regular));assert.equal(regular.critical,'false');assert.equal(regular.live.hits,1);await finishNormal();
   const finishCritical=await clip('arena-critical-hit');
   const action=await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,h=window.v210ArenaQA,b=h.state(),c=qa.engine().state.characters[0],e=b.enemies.find(x=>x.type==='boss');b.nextHitGuaranteedCrit=true;c.currentEnergy=3;c.hand=[{...qa.cardDatabase().strike,instanceId:'qa-v210-strike',effects:{damage:60,damageType:'physical'}}];qa.setTarget(e.index);h.render();const accepted=h.play(0);if(accepted)h.flush();return {accepted,hits:window.TowerboundVisual210Arena.stats(),consumed:!b.nextHitGuaranteedCrit,critical:!!document.querySelector('.v210-damage-value[data-v210-critical="true"]')}});
   assert.equal(action.accepted,true,JSON.stringify(action));assert.ok(action.consumed&&action.critical,JSON.stringify(action));assert.equal(action.hits.criticals,1);if(motion==='reduce'){assert.equal(action.hits.activeJobs,0);assert.equal(action.hits.activeRaf,false);}
   else {assert.ok(action.hits.peakJobs>=1&&action.hits.peakJobs<=9);await page.waitForFunction(()=>window.TowerboundVisual210Arena.stats().frames>0);}
   await finishCritical();
   if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+width+'-'+height+'.png'});
   await page.waitForFunction(()=>{const s=window.TowerboundVisual210Arena.stats();return !s.activeJobs&&!s.timers&&!s.activeRaf&&!s.activeExpiry&&!s.layer;},{},{timeout:4000});
   // Real announced heavy intent on mounted enemy, not fabricated damage amount.
   const finishThreat=await clip('arena-threat');
   const threat=await page.evaluate(()=>{const h=window.v210ArenaQA,b=h.state(),e=b.enemies.find(x=>x.type==='boss');e.intent={...e.intent,type:'boss_heavy',phaseSurge:true};h.render();return {danger:document.querySelector('.v210-arena-depth')?.dataset.v210Danger,stats:window.TowerboundVisual210Arena.stats()}});
   assert.equal(threat.danger,'true');assert.ok(threat.stats.threats>=1);await finishThreat();await capture('arena-threat');
   if(motion!=='reduce'){
    await page.waitForFunction(()=>{const i=document.querySelector('.tb-boss-enemy .new-enemy-img');return i?.complete&&i.naturalWidth>0;});
    const finishFatal=await clip('arena-fatal');
    const fatal=await page.evaluate(()=>{const h=window.v210ArenaQA,b=h.state(),e=b.enemies.find(x=>x.type==='boss');e.hp=1;e.shield=0;b.actionDamageLedger={};b.animCrit=false;const hit=h.hit(e,100,'physical',{});return {hit,hp:e.hp,stats:window.TowerboundVisual210Arena.stats()}});
    assert.equal(fatal.hp,0,JSON.stringify(fatal));assert.equal(fatal.hit.killed,true);assert.equal(fatal.stats.disintegrations,1,JSON.stringify(fatal));assert.ok(fatal.stats.tiles>0&&fatal.stats.tiles<=54,JSON.stringify(fatal));await finishFatal();
   }
   await page.evaluate(()=>window.v210ArenaQA.leave());const finished=await page.evaluate(()=>window.TowerboundVisual210Arena.stats());assert.equal(finished.depth,false);assert.equal(finished.activeJobs,0);assert.equal(finished.timers,0);assert.equal(finished.activeRaf,false);
   assert.equal(errors.length,0,errors.join('; '));console.log(JSON.stringify({width,height,motion,start,depth,palette,regular,action,threat,finished}));await page.close();
  }
  console.log('Visual210 arena: native real resolver/critical, 7 layers, actual boss name, intent, palette and cleanup across 3 mobile viewports');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
