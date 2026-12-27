'use strict';
// Regression for the published browser smoke failure: a new level-one
// character must not have a floating tour intercepting the equipment set.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {serverFor,setupPage,realTouch,realDock,localHero,dismissOrdinary}=require('./visual210-p2-native.cjs');
(async()=>{const {server,url}=await serverFor(process.cwd()),browser=await chromium.launch({executablePath:process.env.TB_CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await setupPage(page,{url,seed:2712});await localHero(page,{classId:'assassin',branch:null,level:1,name:'Новичок QA',deck:true});await dismissOrdinary(page);await page.waitForTimeout(500);
 assert.ok(await page.locator('#tbWay[hidden]').count()||!(await page.locator('#tbWay').isVisible()),'new hero tour is not forced open');
 await realDock(page,'profile');await dismissOrdinary(page);await realTouch(page,'.tb-sheet-tabs [data-tab=gear]');await page.waitForTimeout(250);
 const set=page.locator('.tb-forge-set-panel>summary');await set.waitFor({state:'visible'});await realTouch(page,'.tb-forge-set-panel>summary');assert.ok(await page.locator('.tb-forge-set-panel[open]').count(),'trusted touch opens set bonus');
 assert.ok(await page.locator('#tbWay[hidden]').count()||!(await page.locator('#tbWay').isVisible()));assert.deepEqual(errors,[]);
 console.log('PASS new level-one hero / 390x844: no floating guide interception, real native set panel tap, no JavaScript errors');
 await page.close();
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
