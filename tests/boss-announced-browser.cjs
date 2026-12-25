'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const {chromium}=require('playwright');
if(process.env.TB_CHROMIUM_PATH){const launch=chromium.launch.bind(chromium);chromium.launch=o=>launch({...o,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(o.args||[]),'--disable-dev-shm-usage']});}
const root=path.resolve(__dirname,'..');
const intercept=({url,file})=>url.pathname==='/rpg-rework-ui.js'?fs.readFileSync(file,'utf8').replace(' boot();',' window.bossArtQA={state:()=>battle};boot();'):null;
runNative({domain:'boss-announced-card',root,intercept,init:async page=>page.addInitScript(()=>{window.__TB_BALANCE_SYNC_TURNS=true;}),fixture:async({page,hero,tap,dismiss,phase,viewport})=>{
 phase('actual boss combat and announced artwork');
 await hero({classId:'assassin',branch:'bleed',level:10,name:'QA Boss Art'});
 await page.evaluate(()=>{const q=TowerboundBalanceQA,c=q.engine().state.characters[0];c.run.active=true;c.progress.currentStage=10;c.progress.highestEver=9;q.startStage(10);});await page.waitForFunction(()=>bossArtQA.state()?.enemies?.length>0);await dismiss();
 const intent=await page.evaluate(()=>{const b=bossArtQA.state(),e=b.enemies.find(x=>x.type==='boss');return {id:e.index,cardId:e.intent.enemyCardId,phase:e.intent.bossMiniPhase,hand:e.enemyCardDeck?.bossMini?.hand?.length};});
 assert.ok(intent.phase===1&&intent.hand===3&&intent.cardId,'actual phase one boss mini deck');
 await tap('[data-action="open-tactics"]');await tap('#tbTactics [data-view="1"]');
 const row=page.locator('#tbTactics [data-enemy="'+intent.id+'"]');
 const art=row.locator('.tb-announced-card img');await art.waitFor({state:'visible'});await art.evaluate(el=>el.decode());
 assert.equal(await art.getAttribute('src'),'./assets/cards/enemy/'+intent.cardId+'.webp');assert.match(await row.innerText(),/Колода фазы 1/);
 if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await row.screenshot({path:process.env.TB_CAPTURE+'/boss-intent-'+viewport.width+'x'+viewport.height+'.png'});}
 await tap('#tbTactics [data-close]');await tap('[data-action="end-turn"]',{scroll:false});
 await page.waitForFunction(()=>bossArtQA.state()?.cardHistory?.some(r=>r.side==='enemy'));
 const receipt=await page.evaluate(i=>{const b=bossArtQA.state(),e=b.enemies.find(x=>x.index===i);return {last:e.enemyCardLastPlayed,history:b.cardHistory.some(r=>r.side==='enemy'&&r.cardId===e.enemyCardLastPlayed?.id)};},intent.id);
 assert.equal(receipt.last.id,intent.cardId);assert.ok(receipt.history);
 console.log('NATIVE_BOSS_CARD_PASS',viewport,intent.cardId);
 }}).catch(e=>{console.error(e);process.exitCode=1;});
