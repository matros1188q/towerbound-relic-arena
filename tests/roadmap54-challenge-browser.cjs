'use strict';
// Local fixture, no real account or external network. Actual modifier menu and touch choice.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(path.basename(f)==='rpg-rework-ui.js')b=b.toString().replace(' boot();', 'window.__challengeArenaQA={weaken:()=>{const c=live(),enemy=battle.enemies.find(x=>x.alive);enemy.hp=1;enemy.shield=0;loadBattleEnemy(enemy.index);c.hand=[createCardInstance("strike")];c.currentEnergy=3;render()}};boot();');if(path.basename(f)==='endgame-systems.js')b=b.toString().replace('window.TowerboundEndgame={','window.__challengeModeQA={read:()=>JSON.parse(JSON.stringify(challengeState())),milestone:()=>{const t=challengeState();if(t.active&&!t.pending)t.floor=10;}};window.TowerboundEndgame={');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const kind of process.env.TB_MODIFIER_BROWSER==='chromium'?[chromium]:[chromium,webkit]){
 const browser=await kind.launch({headless:true});try{for(const viewport of [{width:440,height:956},{width:440,height:770}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundEndgame&&window.__challengeModeQA&&window.__challengeArenaQA);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',55);const e=qa.engine(),c=e.state.characters[0];c.level=55;c.run.active=true;c.run.stage=null;window.TowerboundEndgame.open('tower');});
 const panel=page.locator('[data-endless-challenge]');await panel.waitFor();assert.match(await panel.innerText(),/Без опыта, серебра, алмазов/);
 const main=()=>page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];return{run:c.run,bag:c.bag,deck:c.deck,hand:c.hand,discard:c.discard,exhaust:c.exhaustPile,hp:c.run.playerHp,xp:c.xp,silver:c.silver,diamonds:e.state.account.diamonds,relics:c.relics,power:e.combatPower(c),normalRecord:window.TowerboundEndgame.getTowerRecord(),titles:c.endlessChallengeTitles||[]};});
 // A rendered Lira popup can be behind the tower modal. Only dismiss a close
 // button if the browser actually hit-tests it; never force through overlays.
 const hit=el=>{const r=el.getBoundingClientRect(),x=Math.max(0,Math.min(innerWidth,r.right))-Math.max(0,r.left),y=Math.max(0,Math.min(innerHeight,r.bottom))-Math.max(0,r.top);
 const cx=Math.max(0,r.left)+x/2,cy=Math.max(0,r.top)+y/2,top=x>0&&y>0?document.elementFromPoint(cx,cy):null;
 return{reachable:!!top&&(top===el||el.contains(top)),target:el.tagName+' '+String(el.className),top:top?top.tagName+' '+String(top.className):null,rect:{x:r.x,y:r.y,width:r.width,height:r.height}};};
 const tap=async loc=>{
   await loc.scrollIntoViewIfNeeded();
   const close=page.locator('.tb-lira-pop:not([aria-hidden="true"]) .tb-lira-close');
   for(const button of await close.all())if(await button.isVisible()&&(await button.evaluate(hit)).reachable){await button.tap({timeout:5000});break;}
   await loc.scrollIntoViewIfNeeded();
   try{await loc.tap({timeout:5000});}catch(err){console.error('Challenge tap intercepted',await loc.evaluate(hit).catch(()=>null));throw err;}
 };
 const initial=await main(),start=panel.locator('[data-eg="challenge-start"][data-mode="iron"]');await start.scrollIntoViewIfNeeded();const box=await start.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=441);
 await tap(start);const badge=page.locator('[data-endless-challenge-hud]');await badge.waitFor();assert.match(await badge.innerText(),/ЖЕЛЕЗНАЯ СТЕНА/);assert.match(await badge.innerText(),/без зелий/i);assert.equal(await page.locator('[data-battle-potion]:not(:disabled)').count(),0,'no usable potion control in challenge');
 const during=await main();assert.deepEqual(during,initial);
 await page.evaluate(()=>window.__challengeArenaQA.weaken());await tap(page.locator('[data-card-play="0"]'));await panel.waitFor({timeout:20000});assert.equal(await page.evaluate(()=>window.__challengeModeQA.read().records.iron),1);assert.deepEqual(await main(),initial);
 // Seed only synthetic next-floor index to reach the actual milestone on a real combat win.
 await page.evaluate(()=>window.__challengeModeQA.milestone());await tap(panel.locator('[data-eg="challenge-start"][data-mode="iron"]'));await badge.waitFor();assert.match(await badge.innerText(),/Этаж 10/);
 await page.evaluate(()=>window.__challengeArenaQA.weaken());await tap(page.locator('[data-card-play="0"]'));await panel.waitFor({timeout:20000});assert.match(await panel.innerText(),/ТИТУЛ ПОЛУЧЕН/);const won=await main();assert.deepEqual(won.titles,['tower-iron-10']);assert.deepEqual({...won,titles:[]},initial);
 await page.evaluate(()=>window.TowerboundSaveManager.save(window.TowerboundRework.state));await tap(panel.locator('[data-eg="challenge-start"][data-mode="iron"]'));await badge.waitFor();await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__challengeModeQA);await page.evaluate(()=>window.TowerboundEndgame.open('tower'));await panel.waitFor();assert.equal(await page.evaluate(()=>window.__challengeModeQA.read().active),false);assert.equal(await page.evaluate(()=>window.__challengeModeQA.read().records.iron),10);assert.equal(await page.evaluate(()=>window.__challengeModeQA.read().floor),1);
 assert.deepEqual(errors,[]);console.log(kind.name(),viewport,'real challenge combat, separate record/title and reload forfeit');await page.close();
 }}finally{await browser.close()}
}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
