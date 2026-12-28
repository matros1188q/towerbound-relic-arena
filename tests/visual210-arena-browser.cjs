'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const {startClip}=require('./visual210-native-capture.cjs');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.jpeg':'image/jpeg'};
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const fixture=original.replace(' boot();',' window.v210ArenaQA={state:()=>battle,phase:updateBossPhase,plan:planEnemyIntents,render,preview:previewCardOutcome,hit:applyTargetDamage,save,play:playCard,flush:flushPendingCardAction,leave:()=>{screen="map";render();}};boot();');assert.notEqual(fixture,original);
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
   const start=await page.evaluate(stage=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('bleed',10);const c=qa.engine().state.characters[0];c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;qa.startStage(stage);const boss=document.querySelector('.tb-boss-enemy .new-enemy-img');return {name:boss?.alt,stats:window.TowerboundPveCinema.status()}},height===812?130:30);
   assert.ok(start.name,JSON.stringify(start));assert.equal(start.stats.intro,1);const intro=page.locator('.tb-cine-boss-card,.tb-cine-intro').first();await intro.waitFor({state:'visible'});assert.ok((await intro.innerText()).includes(start.name),await intro.innerText());await finishIntro();
   await page.waitForFunction(()=>document.querySelector('.tb-cine-atmosphere')&&document.querySelector('.new-enemy-img')?.naturalWidth&&document.querySelector('.new-hero-stage-img')?.naturalWidth);
   const depth=await page.locator('.tb-cine-atmosphere').evaluate(el=>({box:el.getBoundingClientRect().toJSON(),hud:document.querySelector('.new-hero-side').getBoundingClientRect().toJSON(),pointer:getComputedStyle(el).pointerEvents,animation:getComputedStyle(el).animationName,legacy:document.querySelectorAll('.v210-arena-depth,.v210-fx-layer,canvas.tb-foe-mesh').length}));
   assert.equal(depth.pointer,'none');assert.equal(depth.legacy,0);assert.ok(depth.box.bottom<=depth.hud.top+2,JSON.stringify(depth));if(motion==='reduce')assert.equal(depth.animation,'none');
   await page.waitForFunction(()=>document.querySelector('.tb-arena-bg-layer.is-visible')?.style.backgroundImage);
   const palette=await page.evaluate(()=>({weather:document.querySelector('.tb-perspective-pve').dataset.cineWeather,background:document.querySelector('.tb-arena-bg-layer.is-visible').style.backgroundImage}));assert.ok(palette.weather&&palette.background.includes('url('));await capture('arena-depth');
   if(height===956)primaryPalette=palette;
   if(height===812)assert.notEqual(palette.background,primaryPalette.background,'two actual distinct arena images');
   // Exact committed resolver hit (not an isolated animation trigger); explicit
   // ordinary flag comes from absent critical, then actual card's guaranteed crit.
   const finishNormal=await clip('arena-normal-hit');
   const regular=await page.evaluate(()=>{const h=window.v210ArenaQA,b=h.state(),e=b.enemies.find(x=>x.type==='boss');Object.assign(e,{hp:100000,maxHp:100000,shield:0,weakness:null,resistance:null,vulnerable:0});b.animCrit=false;const before=e.hp;const hit=h.hit(e,30,'physical',{});return {dealt:hit.dealt,before,after:e.hp,number:[...document.querySelectorAll('.tb-cine-number')].at(-1)?.textContent,live:window.TowerboundPveCinema.status()}});
   assert.ok(regular.dealt>0&&regular.after<regular.before,JSON.stringify(regular));assert.match(regular.number,/−/);assert.doesNotMatch(regular.number,/КРИТ/);assert.equal(regular.live.hit,1);await finishNormal();
   // Production playCard normally waits 100–220ms for its cast before resolution.
   // Do not force a synchronous flush immediately after replacing the target DOM:
   // the newly loaded Astra artwork can be a zero-size element at that instant.
   const prep=await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,h=window.v210ArenaQA,b=h.state(),c=qa.engine().state.characters[0],e=b.enemies.find(x=>x.type==='boss');b.nextHitGuaranteedCrit=true;c.currentEnergy=3;c.hand=[{...qa.cardDatabase().strike,instanceId:'qa-v210-strike',effects:{damage:60,damageType:'physical'}}];qa.setTarget(e.index);const plan=h.preview(c.hand[0],e);return {index:e.index,hp:e.hp,shield:e.shield,guaranteed:plan.guaranteedCrit,planned:plan.byTarget[e.index],cards:b.cardsPlayedThisTurn,lock:plan.lock}});
   assert.ok(prep.guaranteed&&prep.planned.damage>0&&!prep.lock,JSON.stringify(prep));
   const readyTarget=async index=>{await page.waitForFunction(index=>{const a=document.querySelector('.new-enemy-item[data-target="'+index+'"] .new-enemy-img'),r=a?.getBoundingClientRect();return a?.complete&&a.naturalWidth>0&&r?.width>1&&r?.height>1;},index,{timeout:6000});};
   await readyTarget(prep.index);
   const finishCritical=await clip('arena-critical-hit');
   await page.locator('#cardHand [data-card-play="0"]').tap();
   await page.waitForFunction(p=>{const b=window.v210ArenaQA.state();return b?.cardsPlayedThisTurn>p.cards&&!b.isCardAnimating;},prep,{timeout:5000});
   const action=await page.evaluate(p=>{const h=window.v210ArenaQA,b=h.state(),e=b.enemies.find(x=>x.index===p.index);return {accepted:true,hits:window.TowerboundPveCinema.status(),consumed:!b.nextHitGuaranteedCrit,critical:[...document.querySelectorAll('.tb-cine-number')].some(x=>x.textContent.includes('КРИТ')),hp:e?.hp,shield:e?.shield,log:b.combatLog?.slice(-8),before:p};},prep);
   assert.ok(action.consumed&&action.hp<prep.hp&&action.critical,JSON.stringify(action));assert.equal(action.hits.critical,motion==='reduce'?0:1);assert.equal(action.hits.canvas,0);assert.ok(action.hits.peak<=action.hits.maxNodes);
   await finishCritical();
   if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+width+'-'+height+'.png'});
   await page.waitForFunction(()=>{return window.TowerboundPveCinema.status().active===0;},{},{timeout:4000});
   // Real announced heavy intent on mounted enemy, not fabricated damage amount.
   const finishThreat=await clip('arena-threat');
   const threat=await page.evaluate(()=>{const h=window.v210ArenaQA,b=h.state(),e=b.enemies.find(x=>x.type==='boss');e.hp=Math.ceil(e.maxHp*.4);h.phase(e);h.plan();h.render();return {intent:e.intent,phase:e.phase,adds:b.enemies.filter(z=>z.type!=='boss'&&z.alive).map(z=>z.index),shown:document.querySelector('.tb-perspective-pve')?.dataset.cinePhase,stats:window.TowerboundPveCinema.status()}});
   assert.ok(threat.intent?.enemyCardId&&threat.intent?.label&&threat.intent?.bossDetails&&threat.phase>=2,JSON.stringify(threat));const phaseBanner=page.locator('.tb-cine-phase');await phaseBanner.waitFor();assert.match(await phaseBanner.innerText(),/ФАЗА/);const bossCard=await page.evaluate(id=>window.TowerboundEnemyCards.get(id)?.name,threat.intent.enemyCardId);assert.ok(bossCard,'real boss deck card');const bossInfo=page.locator('.tb-boss-enemy .tb-cine-target-info');await bossInfo.tap();const detail=page.locator('.tb-cine-target-dialog');await detail.waitFor();assert.ok((await detail.innerText()).includes(bossCard)||(await detail.innerText()).includes(threat.intent.label.replace(/^\p{Extended_Pictographic}\s*/u,'')),await detail.innerText());await detail.getByRole('button',{name:'ЗАКРЫТЬ',exact:true}).tap();await detail.waitFor({state:'detached'});assert.equal(Number(threat.shown),threat.phase);assert.ok(threat.stats.phase>=1);await finishThreat();await capture('arena-threat');
   if(motion!=='reduce'){
    // Genuine non-final boss add: phase 2 summoned it via real engine; kill it
    // through accepted production card. This preserves the live encounter and
    // exposes alpha fragments after the dead original sprite is removed.
    assert.ok(threat.adds.length>=1,JSON.stringify(threat));
    const fatalPrep=await page.evaluate(index=>{const qa=window.TowerboundBalanceQA,h=window.v210ArenaQA,b=h.state(),c=qa.engine().state.characters[0],e=b.enemies.find(z=>z.index===index);Object.assign(e,{hp:1,shield:0,weakness:null,resistance:null});c.currentEnergy=3;c.hand=[{...qa.cardDatabase().strike,instanceId:'qa-v210-fatal',effects:{damage:100,damageType:'physical'}}];qa.setTarget(e.index);const plan=h.preview(c.hand[0],e);return {index:e.index,cards:b.cardsPlayedThisTurn,planned:plan.byTarget[e.index]};},threat.adds[0]);
    assert.ok(fatalPrep.planned.damage>=1,JSON.stringify(fatalPrep));await readyTarget(fatalPrep.index);
    const finishFatal=await clip('arena-fatal');
    await page.locator('#cardHand [data-card-play="0"]').tap();
    await page.waitForFunction(p=>{const b=window.v210ArenaQA.state();return b?.cardsPlayedThisTurn>p.cards&&!b.isCardAnimating;},fatalPrep,{timeout:5000});
    const fatal=await page.evaluate(index=>{const b=window.v210ArenaQA.state(),e=b.enemies.find(z=>z.index===index);return {hp:e?.hp,alive:e?.alive,stats:window.TowerboundPveCinema.status(),log:b.combatLog?.slice(-8)};},fatalPrep.index);
    assert.equal(fatal.hp,0,JSON.stringify(fatal));assert.ok(fatal.stats.ghost>=1,JSON.stringify(fatal));assert.ok(fatal.stats.peak<=fatal.stats.maxNodes);await finishFatal();
   }
   await page.evaluate(()=>window.v210ArenaQA.leave());await page.waitForFunction(()=>!window.TowerboundPveCinema.isActive()&&window.TowerboundPveCinema.status().active===0);const finished=await page.evaluate(()=>window.TowerboundPveCinema.status());assert.equal(finished.canvas,0);assert.equal(finished.active,0);assert.ok(finished.peak<=finished.maxNodes);
   assert.equal(errors.length,0,errors.join('; '));console.log(JSON.stringify({width,height,motion,start,depth,palette,regular,action,threat,finished}));await page.close();
  }
  console.log('Visual210 arena: native real resolver/critical, bounded perspective atmosphere, actual boss intro, intent, distinct environments and cleanup across 3 mobile viewports');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
