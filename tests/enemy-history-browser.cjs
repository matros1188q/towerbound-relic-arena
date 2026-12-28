'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runNative}=require('./visual210-p2-native.cjs');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
if(process.env.TB_CHROMIUM_PATH){const launch=chromium.launch.bind(chromium);chromium.launch=options=>launch({...options,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(options.args||[]),'--disable-dev-shm-usage']});}
const intercept=({url,file})=>{
 if(url.pathname==='/rpg-rework-ui.js')return fs.readFileSync(file,'utf8').replace(' boot();',` window.enemyHistoryQA={
 state:()=>battle,
 setup(mirror=true){const c=live(),b=battle;const e=b.enemies.find(x=>x.alive);
 Object.assign(e,{name:mirror?"Зеркальный Страж":"Страж испытания",champion:mirror,tactic:mirror?"mirror":null,role:"normal",mechanic:null,type:"normal",maxHp:100000,hp:100000,turnsTaken:0,shield:0,poison:0,bleed:0,weak:0,stunned:false});
 b.cardHistory=[];b.cardHistorySerial=0;
 delete e.enemyCardDeck;delete e.enemyCardLastPlayed;delete b.adaptiveMobPlan;
 b.enemies=[e];b.count=1;c.run.stage.mobs=c.run.stage.mobs.slice(0,1);c.run.stage.count=1;c.run.stage.targetIndex=e.index;c.run.stage.enemyIndex=e.index;
 b.targetIndex=e.index;b.enemy=e;b.enemyHp=e.hp;c.run.playerHp=engine.maxHp(c);planEnemyIntents();render();
 },
 receipt:()=>battle.cardHistory?.at(-1),
 checkpoint(){save();return JSON.stringify(live().run.stage.uiBattleSnapshot.enemies.map(x=>x.enemyCardDeck));},
 restore(){const c=live();if(!restoreSavedBattle(c))return false;screen="battle";render();return true;},heal(){const c=live();c.run.playerHp=engine.maxHp(c);}
 };boot();`);
 if(process.env.TB_FETCH_TRACKED_ART==='1'&&!fs.existsSync(file)&&url.pathname.startsWith('/assets/')){
  const gitPath=decodeURIComponent(url.pathname.slice(1));
  try{const data=execFileSync('git',['show','HEAD:'+gitPath],{maxBuffer:24*1024*1024,timeout:10000,stdio:['ignore','pipe','ignore']});fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);return data;}catch{}
 }
 return null;
};
runNative({domain:'enemy-card-history',intercept,init:async page=>page.addInitScript(()=>{window.__TB_BALANCE_SYNC_TURNS=true;}),fixture:async({page,hero,tap,dismiss,phase,viewport})=>{
 const openHistory=async()=>{const details=page.locator('.tb-reference-history');await details.waitFor();if(!await details.evaluate(e=>e.open))await tap('.tb-reference-history>summary',{scroll:false});await page.locator('.tb-reference-history[open] .tb-card-history-rail').waitFor({state:'visible'});};
 phase('new test hero and actual first-stage battle');
 await hero({classId:'assassin',branch:'bleed',level:10,name:'QA History'});
 await page.evaluate(()=>TowerboundBalanceQA.startStage(1));await dismiss();
 await page.evaluate(()=>enemyHistoryQA.setup(false));
 phase('approved normal enemy illustration');
 const normalIntent=await page.evaluate(()=>enemyHistoryQA.state().enemies[0].intent);
 assert.match(normalIntent.enemyCardId,/^enemy_ch[1-5]_[0-9]{2}$/);
 await tap('[data-action="end-turn"]',{scroll:false});
 await page.waitForFunction(()=>enemyHistoryQA.receipt()?.side==='enemy',null,{polling:100});
 const normalRow=await page.evaluate(()=>enemyHistoryQA.receipt());
 assert.equal(normalRow.cardId,normalIntent.enemyCardId);
 const newPath='./assets/cards/enemy/'+normalRow.cardId+'.webp';
 await openHistory();const normalMini=page.locator('.tb-card-history-mini.is-enemy img').first();
 await page.waitForFunction(src=>{const e=document.querySelector('.tb-card-history-mini.is-enemy img');return e?.getAttribute('src')===src&&e.complete&&e.naturalWidth>0;},newPath,{polling:100});assert.equal(await normalMini.getAttribute('src'),newPath);
 await tap('.tb-card-history-mini.is-enemy',{scroll:false});
 const normalDialog=page.locator('.tb-card-history-dialog');await normalDialog.waitFor({state:'visible'});
 const normalArt=normalDialog.locator('.tb-card-history-art');await page.waitForFunction(src=>{const e=document.querySelector('.tb-card-history-dialog .tb-card-history-art');return e?.getAttribute('src')===src&&e.complete&&e.naturalWidth>0;},newPath,{polling:100});assert.equal(await normalArt.getAttribute('src'),newPath);
 assert.match(await normalDialog.innerText(),new RegExp('Урон\\s*'+normalRow.damage));
 if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:process.env.TB_CAPTURE+'/approved-enemy-art-'+viewport.width+'x'+viewport.height+'.png'});}
 await tap('.tb-card-history-close');await normalDialog.waitFor({state:'detached'});
 await page.evaluate(()=>enemyHistoryQA.setup());
 const before=await page.evaluate(()=>enemyHistoryQA.state().enemies[0].intent);
 assert.ok(before.enemyCardId);
 // The real battle button resolves the announced card and writes the actual receipt.
 phase('native enemy receipt');
 await tap('[data-action="end-turn"]',{scroll:false});
 await page.waitForFunction(()=>enemyHistoryQA.receipt()?.side==='enemy',null,{polling:100});
 const row=await page.evaluate(()=>enemyHistoryQA.receipt());
 assert.equal(row.cardId,before.enemyCardId);
 await openHistory();const rail=page.locator('.tb-card-history-rail'),enemy=rail.locator('.tb-card-history-mini.is-enemy').first();
 await enemy.waitFor({state:'visible'});
 await page.waitForFunction(()=>{const e=document.querySelector('.tb-card-history-mini.is-enemy img');return e?.complete&&e.naturalWidth>0;},null,{polling:100});
 const layout=await rail.evaluate(el=>{const r=el.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom,innerWidth,innerHeight]});
 assert.ok(layout[0]>=0&&layout[1]>=layout[4]*.85&&layout[1]<=layout[4]+2&&layout[1]-layout[0]<=layout[4]*.70+2&&layout[2]>=0&&layout[3]<=layout[5]+2,JSON.stringify(layout));
 await tap('.tb-card-history-mini.is-enemy',{scroll:false});
 const dialog=page.locator('.tb-card-history-dialog');await dialog.waitFor({state:'visible'});
 assert.match(await dialog.innerText(),/Зеркальный Страж/);
 assert.match(await dialog.innerText(),new RegExp('Урон\\s*'+row.damage));
 await page.waitForFunction(()=>{const e=document.querySelector('.tb-card-history-art');return e?.complete&&e.naturalWidth>0;},null,{polling:100});
 if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:process.env.TB_CAPTURE+'/enemy-receipt-'+viewport.width+'x'+viewport.height+'.png'});}
 await tap('.tb-card-history-close');await dialog.waitFor({state:'detached'});
 phase('long battle: consecutive real enemy turns and restore');
 for(let n=0;n<8;n++){
  await page.evaluate(()=>enemyHistoryQA.heal());
  const round=await page.evaluate(()=>enemyHistoryQA.state().round);
  await tap('[data-action="end-turn"]',{scroll:false});
  await page.waitForFunction(round=>enemyHistoryQA.state().round>round,round,{polling:100});
 }
 const evidence=await page.evaluate(()=>{const b=enemyHistoryQA.state(),e=b.enemies[0];return {round:b.round,played:b.cardHistory.filter(r=>r.side==='enemy'),enemyCardDeck:e.enemyCardDeck,announced:e.intent.enemyCardId}});
 assert.ok(evidence.played.length>=9);assert.ok(new Set(evidence.played.map(r=>r.cardId)).size>=2,'mirror draw really changes cards');
 const damaging=[...evidence.played].reverse().find(r=>r.damage>0);assert.ok(damaging,'long battle must contain damaging receipt');
 await openHistory();await tap('.tb-card-history-mini.is-enemy[data-history-id="'+damaging.id+'"]',{scroll:true});
 await dialog.waitFor({state:'visible'});assert.match(await dialog.innerText(),new RegExp('Урон\\s*'+damaging.damage));
 await page.waitForFunction(()=>{const e=document.querySelector('.tb-card-history-art');return e?.complete&&e.naturalWidth>0;},null,{polling:100});
 if(process.env.TB_CAPTURE)await page.screenshot({path:process.env.TB_CAPTURE+'/enemy-damage-'+viewport.width+'x'+viewport.height+'.png'});
 await tap('.tb-card-history-close');await dialog.waitFor({state:'detached'});
 const snapshot=await page.evaluate(()=>enemyHistoryQA.checkpoint());assert.equal(await page.evaluate(()=>enemyHistoryQA.restore()),true);
 assert.equal(await page.evaluate(()=>enemyHistoryQA.checkpoint()),snapshot,'enemy deck snapshot remains identical');
 assert.equal(await page.evaluate(()=>enemyHistoryQA.state().enemies[0].intent.enemyCardId),evidence.announced);
 console.log('ENEMY_HISTORY_NATIVE',JSON.stringify({viewport,round:evidence.round,cards:evidence.played.map(r=>({cardId:r.cardId,damage:r.damage})),rail:layout}));
 }}).catch(e=>{console.error(e);process.exitCode=1;});
