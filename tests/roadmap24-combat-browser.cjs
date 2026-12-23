'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),override=process.env.TB_ANIM_OVERRIDE||'',{chromium}=require('playwright');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,name=decodeURIComponent(u==='/'?'/index.html':u),f=path.resolve(root,'.'+name);if(!f.startsWith(root+path.sep))return res.writeHead(403).end();const actual=override&&['/combat-animations.js','/rpg-rework-ui.js'].includes(name)?path.join(override,name):f;fs.readFile(actual,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.TB_CHROMIUM?{executablePath:process.env.TB_CHROMIUM}:{})});const url='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');window.__animEvents=[];document.addEventListener('tb:combat-animation',e=>{window.__animEvents.push({detail:{...e.detail},hero:e.target.classList.contains('new-hero-stage-img'),connected:e.target.isConnected,target:e.target.closest('.new-enemy-item')?.dataset.target});},true);});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundAnim);
  await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);const c=qa.engine().state.characters[0],engine=qa.engine();c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;engine.beginStage(c.id,3);for(const [i,mob] of c.run.stage.mobs.entries()){mob.role='normal';mob.type='normal';mob.mechanic=null;mob.mobId='ash-wolf';mob.name='Пепельный волк '+i;}qa.startStage(3);});
  async function dismiss(){const a=page.locator('.tb-lira-pop:not([aria-hidden="true"])');if(await a.isVisible()){await a.locator('.tb-lira-close').tap();await a.waitFor({state:'detached',timeout:5000});}}
  const state=()=>page.evaluate(()=>window.TowerboundBalanceQA.inspect());
  const before=await state(),index=before.battle.targetIndex;
  await page.evaluate(index=>{const qa=window.TowerboundBalanceQA,c=qa.engine().state.characters[0],card=qa.cardDatabase().assassin_poison_blade;c.hand=[{...JSON.parse(JSON.stringify(card)),instanceId:'animation-fixture'}];c.currentEnergy=3;qa.setTarget(index);},index);
  await dismiss();await page.locator('[data-card-play="0"]').tap();
  await page.waitForFunction(before=>{const s=window.TowerboundBalanceQA.inspect();return s.battle?.cardsPlayedThisTurn===before+1;},before.battle.cardsPlayedThisTurn);
  await page.waitForFunction(()=>window.__animEvents.some(e=>e.hero&&e.connected&&e.detail.className==='tb-attack-assassin'&&e.detail.branch==='poison'&&Number.isInteger(e.detail.eventId)));
  const played=await state();assert.ok(played.battle.enemies.find(e=>e.index===index).hp<before.battle.enemies.find(e=>e.index===index).hp);
  await dismiss();await page.locator('#endturn').tap();
  await page.waitForFunction(()=>{const s=window.TowerboundBalanceQA.inspect();return s.battle?.round>1&&s.battle.actorType==='player'},null,{timeout:20000});
  const after=await state();assert.ok(after.character.hp>0&&after.character.hp<played.character.hp,'real enemy turn must cause nonlethal HP loss');
  const events=await page.evaluate(()=>window.__animEvents);
  assert.ok(events.some(e=>e.connected&&e.detail.className==='tb-enemy-attack-beast'&&e.detail.identity==='ash-wolf'&&Number.isInteger(e.detail.eventId)));
  assert.ok(events.some(e=>e.hero&&e.connected&&e.detail.className==='tb-hero-hit-react'&&Number.isInteger(e.detail.eventId)),'nonlethal hit must reach an attached, newly rendered hero sprite');
  await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>window.__animEvents.length=0);
  await page.evaluate(()=>window.TowerboundBalanceQA.endTurn());await page.waitForFunction(()=>{const s=window.TowerboundBalanceQA.inspect();return s.battle?.round>2&&s.battle.actorType==='player'||s.screen==='death'},null,{timeout:20000});
  assert.equal(await page.evaluate(()=>window.__animEvents.filter(e=>e.detail.eventId!=null).length),0,'reduced motion must not dispatch pose events');
  assert.deepEqual(errors,[]);console.log('Real mobile card tap + complete enemy queue, branch/morphology bridge, nonlethal hero hit and reduced-motion verified.');
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
