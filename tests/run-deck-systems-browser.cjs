'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.env.TB_TEST_ROOT||path.resolve(__dirname,'..')),origin='http://towerbound-deck-audit.test';
const shim='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({kind:"online"})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
async function open(browser,qa=true){
 const page=await browser.newPage({viewport:{width:440,height:956},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 if(qa)await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;window.__TB_BALANCE_SYNC_TURNS=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/towerbound-cloud.js')return r.fulfill({contentType:'application/javascript',body:shim});let f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));try{if(f.startsWith(root+path.sep)&&fs.statSync(f).isFile()){if(u.pathname==='/rpg-rework-ui.js')return r.fulfill({contentType:'application/javascript',body:fs.readFileSync(f,'utf8').replace(' boot();',' window.__maneuverState=()=>{const c=live(),b=battle;return {energy:c.currentEnergy,position:b.combatPosition,held:b.reservedReaction?.card,charge:b.chargedSpell?.card,round:b.round,hp:b.enemies[0].hp,piles:[...c.deck,...c.hand,...c.discard,...c.exhaustPile].map(x=>({id:x.id,instance:x.instanceId})),history:b.cardHistory||[]};};window.__maneuverFixture=(classId,id)=>{window.TowerboundBalanceQA.createCharacter("Maneuver QA",classId);const c=live();c.run.active=true;window.TowerboundBalanceQA.startStage(1);const card=[...c.deck,...c.hand].find(x=>x.id===id);if(!card)throw Error("missing "+id);if(!c.hand.includes(card)){c.deck.splice(c.deck.indexOf(card),1);c.hand.push(card);}c.currentEnergy=3;for(const e of battle.enemies){e.hp=e.maxHp=1000;e.stunned=true;}render();return card.instanceId;};window.__maneuverRestore=()=>{const c=live();save();battle=null;const ok=restoreSavedBattle(c);if(ok){screen="battle";render();}return ok;};window.__deckAuditDeck=()=>{const c=live();c.unlockedCards.push("dagger");openProfileTab("skills");return c.id;};window.__deckAuditRest=()=>{const c=live(),map=c.run.expeditionMap,A=window.TowerboundExpeditionMap,node=map.nodes.find(n=>n.type==="rest"&&n.status!=="cleared")||map.nodes.find(n=>n.type==="rest");if(!node)throw Error("No rest fixture");map.currentNodeId=node.id;node.status="current";showRestNodeOverlay("home");return node.id;};boot();')});return r.fulfill({path:f});}}catch{}return r.fulfill({status:404,body:''});});
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundCloud);await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));return{page,errors};
}
async function dismiss(page){for(let i=0;i<8;i++){const pop=page.locator('.tb-lira-pop:not([aria-hidden="true"])');if(!await pop.isVisible())return;const choice=pop.locator('.tb-lira-choice').first(),close=pop.locator('.tb-lira-close');if(await close.isVisible())await close.tap().catch(()=>{});else if(await choice.isVisible())await choice.tap().catch(()=>{});await page.waitForTimeout(140);}}
(async()=>{const browser=await chromium.launch({...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  {
   const {page,errors}=await open(browser);
   await page.locator('[data-action=new]').first().tap();await page.locator('[data-class=duelist]').first().tap();await page.locator('#name').fill('DeckAudit');await page.locator('[data-action=confirm-create]').tap();
   const welcome=page.getByText('НАЧАТЬ ПУТЬ',{exact:true});if(await welcome.isVisible())await welcome.tap();await page.locator('.tb-enter-tower').tap();await page.waitForTimeout(1300);await dismiss(page);
   await page.evaluate(()=>window.__deckAuditDeck());
   await page.locator('.tb-dk-analysis>summary').tap();await page.getByText('Резерв забега · 0/3',{exact:true}).tap();
   await page.locator('[data-deck-reserve-select]').selectOption('dagger');
   await page.waitForFunction(()=>document.querySelector('[data-reserve-card-preview] img')?.naturalWidth>0);
   await page.locator('[data-deck-reserve-add]').tap();
   assert.deepEqual(await page.evaluate(()=>window.TowerboundRework.state.characters[0].deckReserve),['dagger']);
   await page.locator('[data-action=bottom-map]').first().tap();
   await page.locator('.tb-gates-start[data-action="start"]').tap();await page.locator('[data-quick-deck-play]').waitFor({timeout:8000});
   assert.match(await page.locator('.tb-quick-deck-modal').innerText(),/15\/15/);
   await page.locator('[data-quick-deck-play]').tap();await page.waitForSelector('.tb-lt-enter',{timeout:10000});
   const state=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0],d=e.equippedSavedDeck(c.id);return{saved:d.cards,run:c.run.deckCardIds,length:c.deck.length+c.hand.length+c.discard.length};});
   assert.equal(state.saved.length,15);assert.deepEqual(state.run,state.saved);assert.equal(state.length,15);assert.deepEqual(errors,[]);console.log('Native first run: actual creation → ready 15/15 → explicit quick play → Living Tower');

   assert.deepEqual(await page.evaluate(()=>window.TowerboundRework.state.characters[0].run.deckReserve),['dagger']);
   await page.evaluate(()=>window.__deckAuditRest());
   await page.getByRole('button',{name:/Резерв колоды/}).tap();
   const removed=await page.locator('[data-run-swap-out]').inputValue();
   await page.locator('[data-run-swap-in]').selectOption('dagger');
   await page.locator('[data-run-swap]').tap();
   const swapped=await page.evaluate(removed=>{const e=window.TowerboundRework,c=e.state.characters[0];return {base:c.run.deckCardIds,permanent:e.equippedSavedDeck(c.id).cards,deck:c.deck.map(x=>({id:x.id,instanceId:x.instanceId})),removed:c.deck.some(x=>x.instanceId===removed),status:window.TowerboundExpeditionMap.getNode(c.run.expeditionMap,c.run.expeditionMap.currentNodeId)?.status};},removed);
   assert.ok(swapped.base.includes('dagger'));assert.equal(swapped.deck.length,15);assert.equal(swapped.removed,false);assert.equal(swapped.permanent.includes('dagger'),false);assert.notEqual(swapped.status,'current');
   console.log('Native reserve: preselection → rest swap → actual active 15 preserved, saved preset untouched');
   await page.evaluate(()=>window.__deckAuditRest());
   await page.locator('[data-node-rest-forge]').tap();
   await page.locator('[data-node-upgrade]').filter({hasText:'Удар'}).first().tap();
   await page.waitForFunction(()=>document.querySelector('.tb-run-mutation-hero img')?.naturalWidth>0);
   await page.locator('[data-run-mutation="guard"]').tap();
   const mutated=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0],card=c.deck.find(x=>x.mutation);return {id:card?.id,mutation:card?.mutation,effects:card?.effects,length:c.deck.length,node:window.TowerboundExpeditionMap.getNode(c.run.expeditionMap,c.run.expeditionMap.currentNodeId)?.status};});
   assert.equal(mutated.mutation.choice,'guard');assert.equal(mutated.effects.block,5);assert.equal(mutated.length,15);assert.notEqual(mutated.node,'current');
   console.log('Native mutation: chosen guard effect persisted to actual run card and rest consumed');
   assert.deepEqual(errors,[]);
   await page.close();
  }
  {
   const {page,errors}=await open(browser);
   const id=await page.evaluate(()=>window.__maneuverFixture("assassin","defend"));
   const before=await page.evaluate(()=>window.__maneuverState());
   await page.locator('[data-action=open-tactics]').tap();await page.locator('#tbTactics [data-view="3"]').tap();await page.locator('#tbTactics [data-position=cover]').tap();
   let state=await page.evaluate(()=>window.__maneuverState());assert.equal(state.position,'cover');assert.equal(state.energy,2);
   await page.locator('[data-action=open-tactics]').tap();await page.locator('#tbTactics [data-view="3"]').tap();await page.locator('#tbTactics [data-maneuver=reaction]').filter({hasText:'Защита'}).first().tap();
   state=await page.evaluate(()=>window.__maneuverState());const held=state.held.instanceId;assert.equal(state.energy,1);assert.equal(state.piles.filter(c=>c.id==='defend').length+1,before.piles.filter(c=>c.id==='defend').length);
   assert.equal(await page.evaluate(()=>window.__maneuverRestore()),true);
   state=await page.evaluate(()=>window.__maneuverState());assert.equal(state.position,'cover');assert.equal(state.held.instanceId,held);assert.equal(state.piles.filter(c=>c.id==='defend').length+1,before.piles.filter(c=>c.id==='defend').length);
   await page.locator('[data-action=end-turn]').tap();
   await page.waitForFunction(()=>window.__maneuverState().round>=2);
   state=await page.evaluate(()=>window.__maneuverState());assert.equal(state.held,undefined);assert.equal(state.piles.filter(c=>c.instance===held).length,1);assert.equal(state.piles.filter(c=>c.id==='defend').length,before.piles.filter(c=>c.id==='defend').length);
   assert.deepEqual(errors,[]);await page.close();console.log("Native maneuvers: cover purchased, real defense reserved, restored and returned exactly once after actual turn");
  }
  {
   const {page,errors}=await open(browser);
   const id=await page.evaluate(()=>window.__maneuverFixture("elemental","elemental_chain"));
   const before=await page.evaluate(()=>window.__maneuverState());
   await page.locator('[data-action=open-tactics]').tap();await page.locator('#tbTactics [data-view="3"]').tap();await page.locator('#tbTactics [data-maneuver=charge]').filter({hasText:'Цепь стихий'}).first().tap();
   let state=await page.evaluate(()=>window.__maneuverState());const charged=state.charge.instanceId;assert.equal(state.energy,2);assert.equal(state.piles.filter(c=>c.id==='elemental_chain').length+1,before.piles.filter(c=>c.id==='elemental_chain').length);
   await page.locator('[data-action=end-turn]').tap();
   await page.waitForFunction(()=>window.__maneuverState().round>=2);
   state=await page.evaluate(()=>window.__maneuverState());assert.equal(state.charge,undefined);assert.ok(state.hp<before.hp);assert.equal(state.piles.filter(c=>c.instance===charged).length,1);
   assert.deepEqual(errors,[]);await page.close();console.log("Native charge: actual magic card paid and removed, next round resolves direct damage and returns exact card");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
