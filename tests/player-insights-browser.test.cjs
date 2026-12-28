'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=process.cwd(),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(p==='/'||p==='/index.html'){let html=b.toString();if(!html.includes('player-insights.js'))html=html.replace(/(<script[^>]+src="[^"]*rpg-rework-ui\.js[^"]*"[^>]*>)/,'<script src="./player-insights.js?v=1" data-release="1869"></script>$1').replace('</head>','<link rel="stylesheet" href="./player-insights.css?v=1"></head>');b=html;}if(p==='/rpg-rework-ui.js')b=b.toString().replace('\n boot();\n','\n window.__insightQA={live,battle:()=>battle,render,screen:()=>screen,account:()=>{screen="profile";profileTab="account";render();},prepare:()=>{const c=live(),b=battle;for(const e of b.enemies)if(e.alive)e.hp=1;const t=b.enemies.find(e=>e.alive);b.targetIndex=t.index;c.hand=[{...CARD_DATABASE.strike,instanceId:"insight-fixture-"+b.cardHistorySerial}];c.currentEnergy=3;render();}};\n boot();\n');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b);});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundPlayerInsights&&window.__insightQA);
  await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);const c=window.TowerboundRework.state.characters[0],engine=qa.engine();c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;engine.beginStage(c.id,3);for(const mob of c.run.stage.mobs){mob.role='attack';mob.type='normal';mob.mechanic=null;}qa.startStage(3);});
  let played=0;
  while(await page.evaluate(()=>!!window.__insightQA.battle())&&played<8){
   await page.evaluate(()=>window.__insightQA.prepare());const before=await page.evaluate(()=>window.__insightQA.battle().cardHistorySerial||0);
   // Trusted native touch of actual combat card, no direct resolver call.
   const card=page.locator('#cardHand [data-card-play="0"]:visible').first();await card.tap({timeout:8000});played++;
   await page.waitForFunction(previous=>!window.__insightQA.battle()||window.__insightQA.battle().cardHistorySerial>previous,before,{timeout:10000});
   await page.waitForTimeout(500);
  }
  const stat=await page.evaluate(()=>TowerboundPlayerInsights.stats(TowerboundRework.state.account));console.log('Native battle stat',stat);
  assert.equal(stat.wins,1);assert.equal(stat.rows.find(x=>x.id==='strike').played,played);assert.ok(stat.rows.find(x=>x.id==='strike').damage>0);
  await page.locator('[data-victory-continue]:visible').tap();await page.waitForTimeout(300);await page.evaluate(()=>{window.TowerboundSaveManager.save(window.TowerboundRework.state);/* Isolate account UI from unrelated post-battle reward overlays. */document.querySelectorAll('.tb-map-event-overlay,.tb-expedition-overlay,.card-reward-overlay,.tb-relic-reward-overlay').forEach(e=>e.remove());window.__insightQA.account();});
  const entry=key=>page.locator('[data-player-insights="'+key+'"]:visible').first(),modal=page.locator('.tb-player-insights-dialog');
  console.log('Opening stats');await entry('stats').tap();await modal.waitFor();assert.match(await modal.innerText(),/Прямой урон/);assert.match(await modal.innerText(),/Удар/);await modal.locator('.tb-insights-close').tap();
  console.log('Opening notes');await entry('notes').tap();await modal.waitFor();assert.match(await modal.innerText(),/Вход и облачное сохранение/);assert.doesNotMatch(await modal.innerText(),/Окна Общения на ПК/);
  const mark=modal.getByRole('button',{name:/прочитан/i});await mark.tap();assert.ok(await page.evaluate(()=>TowerboundRework.state.account.playerPatchNotesSeenV1?.includes('1866-cloud')));if(await modal.count())await modal.locator('.tb-insights-close').tap();
  await page.evaluate(()=>{window.__insightsSent=[];window.TowerboundCloud={session:{user:{id:'local-fixture'}},signedIn:true,savesReady:true,submitBugReport:async p=>{window.__insightsSent.push(p);return {reportId:p.requestId,createdAt:new Date().toISOString()};}}});
  console.log('Opening report');await entry('report').tap();await modal.waitFor();const desc=modal.locator('[data-insights-description]'),consent=modal.locator('[data-insights-consent]'),send=modal.locator('[data-insights-send]');await desc.fill('Кнопка не работает password=hidden-secret');await consent.check();await modal.locator('[data-insights-file]').setInputFiles({name:'screenshot.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nWQAAAAASUVORK5CYII=','base64')});await modal.locator('[data-insights-preview]').waitFor();assert.equal(await consent.isChecked(),false);assert.equal(await page.evaluate(()=>window.__insightsSent.length),0);
  await consent.check();await send.tap();assert.equal(await consent.isChecked(),false);assert.doesNotMatch(await desc.inputValue(),/hidden-secret/);assert.equal(await page.evaluate(()=>window.__insightsSent.length),0);
  await consent.check();await send.tap();await modal.getByText('Отчёт принят').waitFor();const payload=await page.evaluate(()=>window.__insightsSent[0]);assert.match(payload.screenshot,/^data:image\/jpeg;base64,/);assert.doesNotMatch(JSON.stringify(payload.diagnostic),/local-fixture|hidden-secret/);assert.equal(await page.evaluate(()=>window.__insightsSent.length),1);
  assert.equal(errors.length,0,errors.join('; '));console.log('Native combat receipt, account insights, filtered notes and consented screenshot submission passed.');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
