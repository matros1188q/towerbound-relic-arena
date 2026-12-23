'use strict';
// Synthetic account hero; real #41 gate completion, real mobile gallery activation and final cosmetic receipt.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(path.basename(f)==='rpg-rework-ui.js'){const src=b.toString(),marker=' boot();';assert.ok(src.includes(marker));b=src.replace(marker,'window.__rematchFixture={kill:()=>{battle.enemies.forEach(e=>e.hp=0);finishCurrentEnemy()}};boot();');}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:440,height:956},{width:440,height:770}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('console',message=>{if(message.text().startsWith('canonical synthetic checkpoint'))console.log(message.text());});await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__rematchFixture&&window.TowerboundReworkUI);
   await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA,E=qa.engine(),floor=10;
    qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);
    const c=E.state.characters[0];c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;E.beginStage(c.id,floor);
    const n=c.run.stage.mobs.length;for(let i=0;i<n;i++)E.finishEnemy(c.id,{targetIndex:i});
    if(c.run.pendingRelicChoices?.length)E.claimRelic(c.id,c.run.pendingRelicChoices[0]);c.run.playerHp=Math.floor(E.maxHp(c)*.67);c.silver=901;E.state.account.diamonds=42;
    window.TowerboundReworkUI.openProfileTab('skills');
   });
   const activeLira=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)');
   const dismissLira=async()=>{if(!await activeLira.isVisible())return false;await activeLira.locator('.tb-lira-close').tap({timeout:5000});await activeLira.waitFor({state:'hidden',timeout:5000});return true;};
   const tap=async loc=>{await dismissLira();await loc.scrollIntoViewIfNeeded();try{await loc.tap({timeout:5000})}catch(err){if(err.name!=='TimeoutError'||!await activeLira.isVisible())throw err;await dismissLira();await loc.tap({timeout:5000});}};
   const entry=page.locator('[data-action=training-open]');await dismissLira();await entry.scrollIntoViewIfNeeded();await entry.waitFor();
   // The synthetic seed writes silver after an authentic boss kill. Apply the same
   // legitimate checkpoint bookkeeping that any real UI save applies, before
   // snapshotting it; do not begin with a fixture-only stale checkpoint.
   const base=await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];if(c.progression)delete c.progression.lastSeen;const checkpointBefore=c.run.snapshot?.silver??null;E.syncCheckpointSnapshot(c.id);const checkpointAfter=c.run.snapshot?.silver??null;window.__originalRematchEngine=E;window.__rematchRealSyncCalls=[];const sync=E.syncCheckpointSnapshot;E.syncCheckpointSnapshot=function(...args){window.__rematchRealSyncCalls.push({training:window.TowerboundReworkUI.isTraining(),screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,stack:String(new Error().stack).split('\n').slice(1,5)});return sync.apply(this,args);};console.log('canonical synthetic checkpoint',JSON.stringify({checkpointBefore,checkpointAfter,silver:c.silver}));localStorage.setItem('tb-rpg-v2',JSON.stringify(E.state));return JSON.parse(JSON.stringify(E.state));});
   const real=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return{state:JSON.parse(JSON.stringify(E.state)),disk:JSON.parse(localStorage.getItem('tb-rpg-v2')),identity:E===window.__originalRematchEngine,checkpoint:{silver:c.silver,savedSilver:c.run.snapshot?.silver??null},syncCalls:window.__rematchRealSyncCalls.slice()};});
   const exact=async(expected,label)=>{const actual=await real();console.log('rematch state checkpoint',viewport,label,JSON.stringify({checkpoint:actual.checkpoint,syncCalls:actual.syncCalls}));assert.equal(actual.identity,true,label+' global engine identity');assert.deepEqual(actual.state,expected,label+' full serializable real state');assert.deepEqual(actual.disk,expected,label+' whole persisted save');assert.equal(actual.syncCalls.some(call=>call.training),false,label+' no real checkpoint sync during isolated rematch');return actual;};
   const open=async expected=>{
    await tap(entry);const sheet=page.locator('#tbTrainingSetup'),summary=sheet.locator('.tb-rematch-gallery summary');await summary.waitFor();await summary.tap();
    await sheet.locator('.tb-rematch-gallery[open]').waitFor();
    await exact(expected,'gallery opened before cloning');
    assert.equal(await sheet.locator('button[type=submit]').count(),1,'old training remains separate');
    const select=sheet.locator('select[name=rematch]');await select.waitFor({state:'visible'});await select.scrollIntoViewIfNeeded();
    assert.match(await select.locator('option[value="10"]').innerText(),/Королева Бездны.*Доступен|Королева Бездны.*Реванш пройден/);
    // Playwright's isDisabled() follows the enclosing label and can retarget an
    // OPTION to its enabled SELECT. Verify the actual native option and model.
    const options=await select.evaluate(el=>Array.from(el.options).filter(o=>['10','20'].includes(o.value)).map(o=>({value:o.value,label:o.textContent,disabled:o.disabled,attribute:o.hasAttribute('disabled'),native:o.matches(':disabled')})));
    const catalog=await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];return E.getBossRematchCatalog(c.id).filter(r=>r.floor===10||r.floor===20);});
    console.log('rematch rendered options',viewport,{options,catalog});
    assert.equal(catalog.find(r=>r.floor===10)?.eligible,true,'actual supported prior victory');
    assert.equal(catalog.find(r=>r.floor===20)?.eligible,false,'actual unsupported prior victory');
    const locked=options.find(o=>o.value==='20'),unlocked=options.find(o=>o.value==='10');
    assert.ok(locked&&locked.disabled&&locked.attribute&&locked.native,'floor 20 native option must really be disabled');
    assert.ok(unlocked&&!unlocked.disabled&&!unlocked.attribute&&!unlocked.native,'floor 10 native option is selectable');
    assert.deepEqual(await select.selectOption('10'),['10']);assert.equal(await select.inputValue(),'10');
    await exact(expected,'native choice before cloning');
    const button=sheet.locator('[data-boss-rematch-start]');await button.scrollIntoViewIfNeeded();const box=await button.boundingBox();
    const geometry=await button.evaluate(el=>{const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{nativeDisabled:el.disabled,hit:!!at&&el.contains(at),blocker:at?.className||at?.tagName};});
    console.log('rematch start target',viewport,{box,geometry});
    assert.ok(box&&box.width>=44&&box.height>=44&&box.y>=0&&box.y+box.height<=viewport.height+1&&geometry.hit&&!geometry.nativeDisabled,'accessible actual rematch touch');
    await button.tap({timeout:5000});await page.waitForFunction(()=>window.TowerboundReworkUI.isTraining());assert.match(await page.locator('.new-round-label').innerText(),/РЕВАНШ/);
    assert.match(await page.locator('.new-enemy-name').first().innerText(),/Королева Бездны/);
   };
   await open(base);await exact(base,'inside initial detached rematch');
   await tap(page.locator('[data-action=training-exit]'));await page.waitForFunction(()=>!window.TowerboundReworkUI.isTraining());await exact(base,'after aborted rematch');
   await entry.waitFor();await open(base);await exact(base,'inside second detached rematch before victory');await page.evaluate(()=>{window.__TB_BALANCE_TEST_MODE=false;window.__rematchFixture.kill();window.__TB_BALANCE_TEST_MODE=true;});
   await page.waitForFunction(()=>!window.TowerboundReworkUI.isTraining());
   const expected=JSON.parse(JSON.stringify(base));expected.characters[0].bossRematchVictories={version:1,classId:'assassin',receipts:[{floor:10,bossId:'abyss-queen'}]};
   await exact(expected,'after first genuine trophy');
   await entry.waitFor();await open(expected);await exact(expected,'inside repeat detached rematch');await page.evaluate(()=>{window.__TB_BALANCE_TEST_MODE=false;window.__rematchFixture.kill();window.__TB_BALANCE_TEST_MODE=true;});
   await page.waitForFunction(()=>!window.TowerboundReworkUI.isTraining());await exact(expected,'after repeat genuine victory');
   assert.deepEqual(errors,[],'no browser errors');console.log(viewport,'real mobile rematch, true archetype, abort, single persisted cosmetic trophy PASS');await page.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
