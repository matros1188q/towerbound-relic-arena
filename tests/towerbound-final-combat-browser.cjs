'use strict';
// Local disposable QA hero; no live account or external network. Award via actual engine stage resolver,
// then inspect and tap the ordinary mobile Progress screen. Never inject journal flags or fake receipts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const engineFilter=process.env.TB_FINAL_BROWSER||"",heightFilter=process.env.TB_FINAL_HEIGHT||"";
assert(!engineFilter||["chromium","webkit"].includes(engineFilter),"TB_FINAL_BROWSER must be chromium or webkit");
assert(!heightFilter||["956","770","812"].includes(heightFilter),"TB_FINAL_HEIGHT must be 956, 770 or 812");
const kinds=engineFilter?[engineFilter==="chromium"?chromium:webkit]:[chromium,webkit];
const viewports=[{width:440,height:956},{width:440,height:770},{width:375,height:812}].filter(v=>!heightFilter||String(v.height)===heightFilter);
try{for(const kind of kinds){
 const browser=await kind.launch({headless:true});browser.on("disconnected",()=>console.log("BROWSER DISCONNECTED",kind.name()));try{for(const viewport of viewports){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>console.error("PAGE CRASH",kind.name(),viewport,errors));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);

 // The fixture uses the actual battle pipeline, not fake DOM. Only seed a local
 // hero and intended encounter using the game's already supported QA entry.
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);const c=qa.engine().state.characters[0],engine=qa.engine();c.progress.highestEver=2;c.progress.currentStage=3;c.run.active=true;engine.beginStage(c.id,3);for(const [i,mob] of c.run.stage.mobs.entries()){mob.role='normal';mob.type='normal';mob.mechanic=null;mob.mobId='ash-wolf';mob.name='Пепельный волк '+i;}qa.startStage(3);});
 await page.locator('.tb-v2[data-screen="battle"] .new-battle-wrap').waitFor();
 const state=()=>page.evaluate(()=>window.TowerboundBalanceQA.inspect());
 const hit=selector=>page.evaluate(sel=>{const el=document.querySelector(sel);if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el),x=r.x+r.width/2,y=r.y+r.height/2,at=document.elementFromPoint(x,y);return {x,y,width:r.width,height:r.height,reachable:!!at&&el.contains(at),disabled:!!el.disabled,display:s.display,hit:at?.className?.baseVal||String(at?.className||'')};},selector);
 async function touch(selector){const p=await hit(selector);assert(p?.reachable&&!p.disabled,selector+' '+JSON.stringify(p));await page.touchscreen.tap(p.x,p.y);}
 const lira=await hit('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close');if(lira?.reachable)await touch('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close');
 const bounds=()=>page.evaluate(()=>{const rect=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,display:getComputedStyle(e).display}};return {screen:rect('.tb-v2[data-screen="battle"]'),nav:rect('#tbGlobalBottomNav'),hero:rect('.new-hero-stage'),enemies:rect('.new-enemies-side'),hud:rect('.new-hero-side'),portrait:rect('.tb-battle-hero-portrait'),copy:rect('.tb-battle-hero-copy'),turn:rect('#endturn'),energy:rect('.tb-energy-orb'),potion:rect('.new-hero-potions'),hand:rect('#cardHand'),footer:rect('.new-log-row'),cards:[...document.querySelectorAll('#cardHand>.v2-card')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}})}});
 const g=await bounds();console.log(kind.name(),viewport,JSON.stringify(g));assert(g.screen&&g.hud&&g.turn&&g.hand&&g.footer);assert(!g.nav||g.nav.display==='none'||g.nav.w===0||g.nav.h===0,'bottom dock hidden');assert(Math.abs(g.turn.x+g.turn.w/2-viewport.width/2)<20,'central End Turn');assert(g.turn.h>=48&&g.turn.w>=90,'real touch size');assert(g.hud.bottom<=g.hand.y+2,'HUD above hand');assert(g.hand.bottom<=g.turn.y+2,'hand above turn strip');assert(g.footer.x>=0&&g.footer.y>=0&&g.footer.right<=viewport.width+1&&g.footer.bottom<g.hand.y,'top journal inside screen and above hand');assert(g.turn.bottom<=viewport.height+1,'turn strip fits screen');assert(g.cards.length>0&&g.cards.every(c=>c.h>100&&c.bottom<=g.hand.bottom+2),'cards fit height');
 assert(g.copy.right<=g.energy.x+2&&g.potion.right<=g.turn.x+2,'HUD/energy and potion/turn controls never overlap');
 // The journal used to hide its list even while native details was open.
 const summary='.new-log-row .v2-combat-log>summary';
 await touch(summary);await page.waitForFunction(()=>document.querySelector('.new-log-row .v2-combat-log')?.open===true);
 const log=await hit('.new-log-row .tb-combat-log-list');assert(log&&log.display!=='none'&&log.height>10&&log.width>100,'expanded journal renders its real list '+JSON.stringify(log));assert(log.x-log.width/2>=-1&&log.x+log.width/2<=viewport.width+1,'journal centered on screen');
 await touch(summary);await page.waitForFunction(()=>document.querySelector('.new-log-row .v2-combat-log')?.open===false);
 const before=await state(),index=before.battle.targetIndex;
 await page.evaluate(index=>{const qa=window.TowerboundBalanceQA,c=qa.engine().state.characters[0],card=qa.cardDatabase().assassin_poison_blade;c.hand=[{...JSON.parse(JSON.stringify(card)),instanceId:'final-layout-fixture'}];c.currentEnergy=3;qa.setTarget(index);},index);
 await touch('[data-card-play="0"]');await page.waitForFunction(n=>window.TowerboundBalanceQA.inspect().battle?.cardsPlayedThisTurn===n+1,before.battle.cardsPlayedThisTurn);
 const played=await state();assert(played.battle.enemies.find(e=>e.index===index).hp<before.battle.enemies.find(e=>e.index===index).hp,'actual damage after real card touch');
 await touch('#endturn');await page.waitForFunction(()=>{const b=window.TowerboundBalanceQA.inspect().battle;return b?.round>1&&b.actorType==='player'},null,{timeout:20000});
 assert.deepEqual(errors,[]);if(process.env.TB_FINAL_SCREENSHOT_DIR){fs.mkdirSync(process.env.TB_FINAL_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.TB_FINAL_SCREENSHOT_DIR,kind.name()+'-'+viewport.width+'x'+viewport.height+'.png')});}
 console.log(kind.name(),viewport,'real card, End Turn and expanded log touch passed');await page.close();
 }}finally{await browser.close()}
}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
