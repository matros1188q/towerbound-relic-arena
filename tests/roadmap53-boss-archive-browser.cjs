'use strict';
// Local disposable QA hero; no live account or external network. Award via actual engine stage resolver,
// then inspect and tap the ordinary mobile Progress screen. Never inject journal flags or fake receipts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=process.env.TB_ROOT||process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(path.basename(f)==='rpg-rework-ui.js')b=b.toString().replace(' boot();',' window.archiveQA={state:()=>battle,save,render,play:playCard,flush:flushPendingCardAction};boot();');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const kind of [chromium]){
 const browser=await kind.launch({headless:true});try{for(const viewport of [{width:440,height:956},{width:440,height:770}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundProgression&&window.TowerboundRework?.getBossVictoryArchive&&window.archiveQA);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);const c=E.state.characters[0];c.stats.boss_kills=100;c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;window.TowerboundReworkUI.showMap();});
 const nav=async tab=>{await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());await page.locator('#tbGlobalBottomNav [data-nav-tab="'+tab+'"]').tap({timeout:5000});};
 const panel=page.locator('#tbProgressionOverlay:not([hidden]) [data-boss-victory-archive]');
 const archive=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters.find(x=>x.id===E.state.activeCharacterId)||E.state.characters[0];return E.getBossVictoryArchive(c.id);});
 await nav('progress');await page.locator('#tbProgressionOverlay:not([hidden]) [data-progress-view="bosses"]').tap();await panel.waitFor();assert.equal((await archive()).entries.length,0);assert.match(await panel.locator('[data-archive-count]').innerText(),/0\/25 обычн.*0\/25 героич/);
 await nav('map');
 // First earn an old-style authentic engine-only receipt with no live metric evidence.
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine(),c=E.state.characters[0];E.beginStage(c.id,10);E.setExpeditionEncounter(c.id,'boss',true,true);const result=E.finishEnemy(c.id,{targetIndex:0});if(!result.stageComplete)throw Error('real boss gate was not completed');qa.claimBestRelic();c.progress.highestEver=29;c.progress.currentStage=30;c.run.active=true;c.run.playerHp=E.maxHp(c);c.run.deckCardIds=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];qa.startStage(30);});
 // Actual real accepted card transaction on the second boss. Committed opening
 // snapshot contains the genuine first round; no synthetic archive receipt.
 const result=await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine(),c=E.state.characters[0],h=window.archiveQA,b=h.state(),enemy=b.enemies.find(x=>x.type==='boss');Object.assign(enemy,{maxHp:100,hp:1,shield:0,weakness:null,resistance:null,vulnerable:0,phase:1,reflectTurns:0});c.currentEnergy=3;c.hand=[{...qa.cardDatabase().strike,instanceId:'qa-archive-strike',effects:{damage:10000,damageType:'physical'}}];qa.setTarget(enemy.index);h.save();h.render();const accepted=h.play(0);if(accepted)h.flush();return{accepted,archive:E.getBossVictoryArchive(c.id),liveBattle:h.state()?.stage}});
 assert.equal(result.accepted,true,JSON.stringify(result));assert.equal(result.liveBattle,undefined,JSON.stringify(result));const earned=result.archive;
 assert.equal(earned.entries.length,2);assert.equal(earned.entries[0].normal.best,null);assert.equal(earned.entries[1].normal.best.rounds,1);assert.equal(earned.entries[1].normal.best.deckIds.length,15);
 // This fixture inspects the archive, not reward dialogs. Resolve ordinary pending
 // relic/card QA state and close unrelated victory/echo presentation before navigation.
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine(),c=E.state.characters[0];qa.claimBestRelic();qa.clearPostBattle();document.querySelector('.tb-victory-overlay')?.remove();c.run.pendingEchoStage=null;c.run.pendingEchoBossName=null;window.TowerboundReworkUI.showMap();window.TowerboundSaveManager.save(E.state);});
 await nav('progress');await page.locator('#tbProgressionOverlay:not([hidden]) [data-progress-view="bosses"]').tap();await panel.waitFor();assert.match(await panel.locator('[data-archive-count]').innerText(),/2\/25 обычн.*0\/25 героич/);
 const summary=panel.locator(':scope > summary');await summary.scrollIntoViewIfNeeded();const box=await summary.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1);assert.equal(await panel.evaluate(el=>el.open),true,'dedicated archive opens automatically');await summary.tap();assert.equal(await panel.evaluate(el=>el.open),false);await summary.tap();assert.equal(await panel.evaluate(el=>el.open),true);
 const old=panel.locator('[data-archive-floor="10"]'),newer=panel.locator('[data-archive-floor="30"]');await old.waitFor();
 assert.match(await old.innerText(),/Королева Бездны/);assert.match(await old.innerText(),/Раунды и сборка ещё не записаны/);
 await newer.scrollIntoViewIfNeeded();assert.match(await newer.innerText(),/Костяной колосс/);assert.match(await newer.locator('[data-archive-best]').innerText(),/1 раунд/);const deck=newer.locator('.tbp-archive-deck');await deck.locator('summary').tap();assert.match(await deck.innerText(),/Удар ×5/);assert.match(await deck.innerText(),/Защита ×5/);
 assert.equal(await panel.locator('button').count(),0,'archive has no claim or spend action');
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundProgression&&window.TowerboundRework?.getBossVictoryArchive&&window.archiveQA);assert.deepEqual(await archive(),earned);await page.evaluate(()=>window.TowerboundReworkUI.showMap());await nav('progress');await page.locator('#tbProgressionOverlay:not([hidden]) [data-progress-view="bosses"]').tap();await panel.waitFor();assert.match(await panel.locator('[data-archive-count]').innerText(),/2\/25 обычн.*0\/25 героич/);assert.deepEqual(errors,[]);
 console.log(kind.name(),viewport,'genuine old receipt, committed live card measured victory, mobile archive build and reload OK');await page.close();
 }}finally{await browser.close()}
}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
