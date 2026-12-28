'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.env.TB_TEST_ROOT||path.resolve(__dirname,'..')),origin='http://towerbound-deck-audit.test';
const shim='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({kind:"online"})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
async function open(browser,qa=true){
 const page=await browser.newPage({viewport:{width:440,height:956},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 if(qa)await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/towerbound-cloud.js')return r.fulfill({contentType:'application/javascript',body:shim});let f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));try{if(f.startsWith(root+path.sep)&&fs.statSync(f).isFile()){if(u.pathname==='/rpg-rework-ui.js')return r.fulfill({contentType:'application/javascript',body:fs.readFileSync(f,'utf8').replace(' boot();',' window.__deckAuditRest=()=>{const c=live(),map=c.run.expeditionMap,A=window.TowerboundExpeditionMap,node=map.nodes.find(n=>n.type==="rest");if(!node)throw Error("No rest fixture");map.currentNodeId=node.id;node.status="current";c.deck.push({...createCardInstance("curse_wound"),rewardInstance:true});showRestNodeOverlay("home");return node.id;};boot();')});return r.fulfill({path:f});}}catch{}return r.fulfill({status:404,body:''});});
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundCloud);await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));return{page,errors};
}
async function dismiss(page){for(let i=0;i<8;i++){const pop=page.locator('.tb-lira-pop:not([aria-hidden="true"])');if(!await pop.isVisible())return;const choice=pop.locator('.tb-lira-choice').first(),close=pop.locator('.tb-lira-close');if(await close.isVisible())await close.tap().catch(()=>{});else if(await choice.isVisible())await choice.tap().catch(()=>{});await page.waitForTimeout(140);}}
(async()=>{const browser=await chromium.launch({...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  {
   const {page,errors}=await open(browser);
   await page.locator('[data-action=new]').first().tap();await page.locator('[data-class=duelist]').first().tap();await page.locator('#name').fill('DeckAudit');await page.locator('[data-action=confirm-create]').tap();
   const welcome=page.getByText('НАЧАТЬ ПУТЬ',{exact:true});if(await welcome.isVisible())await welcome.tap();await page.locator('.tb-enter-tower').tap();await page.waitForTimeout(1300);await dismiss(page);
   await page.locator('.tb-gates-start[data-action=start]').tap();await page.locator('[data-quick-deck-play]').waitFor({timeout:8000});
   assert.match(await page.locator('.tb-quick-deck-modal').innerText(),/15\/15/);
   await page.locator('[data-quick-deck-play]').tap();await page.waitForSelector('.tb-lt-enter',{timeout:10000});
   const state=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0],d=e.equippedSavedDeck(c.id);return{saved:d.cards,run:c.run.deckCardIds,length:c.deck.length+c.hand.length+c.discard.length};});
   assert.equal(state.saved.length,15);assert.deepEqual(state.run,state.saved);assert.equal(state.length,15);assert.deepEqual(errors,[]);console.log('Native first run: actual creation → ready 15/15 → explicit quick play → Living Tower');
   const rest=await page.evaluate(()=>window.__deckAuditRest());await page.locator('[data-node-rest-remove]').tap();await page.locator('[data-node-remove]').filter({hasText:'Проклятие'}).first().tap();const clean=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0],m=c.run.expeditionMap;return{deck:c.deck.length,curses:c.deck.filter(x=>x.type==='curse').length,node:window.TowerboundExpeditionMap.getNode(m,m.currentNodeId).status};});assert.equal(clean.deck,15);assert.equal(clean.curses,0);assert.notEqual(clean.node,'current');console.log('Native camp: actual remove tap removes only curse, retains 15');

   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
   await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;const c=qa.engine().state.characters[0];document.querySelector('.tb-expedition-overlay')?.remove();c.run.stage=null;c.run.active=true;qa.engine().beginStage(c.id,1);qa.startStage(1);const db=qa.cardDatabase();c.hand=[{...JSON.parse(JSON.stringify(db.x_barrage)),instanceId:'audit-x'}];c.currentEnergy=3;qa.setTarget(0);});
   const card=page.locator('[data-card-play="0"]'),before=await page.evaluate(()=>window.TowerboundBalanceQA.snapshot());
   assert.match(await card.locator('.card-desc').innerText(),/Цена: 3 энергии, X=3/);
   const rect=await card.boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
   assert.ok(await card.evaluate((e,{x,y})=>e.contains(document.elementFromPoint(x,y)),{x,y}),'card center must be a genuine touch target');
   const touch=await page.context().newCDPSession(page);await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await page.locator('.tb-card-inspect-modal').waitFor({timeout:8000});
   assert.match(await page.locator('.tb-card-inspect-modal').innerText(),/ЭПИЧЕСКАЯ/);
   assert.deepEqual(await page.evaluate(()=>window.TowerboundBalanceQA.snapshot()),before,'inspection must not spend or play');
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();const close=page.locator('[data-card-inspect-close]');if(await close.isVisible())await close.tap();await page.locator('.tb-card-inspect-modal').waitFor({state:'detached',timeout:8000});await card.tap();
   await page.waitForFunction(n=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn===n+1,before.battle.cardsPlayedThisTurn||0,{timeout:10000});
   assert.equal(await page.evaluate(()=>window.TowerboundBalanceQA.snapshot().character.currentEnergy),0);assert.deepEqual(errors,[]);await page.close();console.log('Native X card: large current outcome, held touch inspection, no spent energy until actual play');
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
