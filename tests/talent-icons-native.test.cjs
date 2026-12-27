'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test'),{chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),classes=Object.keys(require('../configs/balance/classes.json').classes);
test('native talent school renders actual icon bytes, never empty visible icons',async()=>{
 const isWebKit=process.env.TB_TALENT_BROWSER==='webkit',browser=await (isWebKit?webkit:chromium).launch({headless:true,...(isWebKit?{}:{args:['--no-sandbox']})});
 try{
  for(const classId of process.env.TB_TALENT_ALL==='1'?classes:['assassin']){
   const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),origin='http://towerbound-talent-icons.test';
   await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));try{if(file.startsWith(root+path.sep)&&fs.statSync(file).isFile())return r.fulfill({path:file});}catch{}return r.fulfill({status:404,body:''});});
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
   await page.evaluate(classId=>{window.TowerboundBalanceQA.createCharacter('Talent QA',classId);window.TowerboundReworkUI.openProfileTab('talents')},classId);
   await page.locator('.tb-tn-screen').waitFor();
   await page.waitForFunction(()=>{const icons=[...document.querySelectorAll('.tb-tn-ring img')];return icons.length>=60&&icons.every(img=>img.complete&&img.naturalWidth>0);},null,{timeout:10000});
   const data=await page.evaluate(()=>[...document.querySelectorAll('.tb-tn-ring img')].map(img=>({src:img.getAttribute('src'),width:img.naturalWidth})));
   assert.ok(data.length>=60&&data.every(x=>x.width>0),classId);
   if(process.env.TB_TALENT_CAPTURE&&classId==='assassin')await page.screenshot({path:process.env.TB_TALENT_CAPTURE});
   console.log(classId,data.length,'renderable icons');await page.close();
  }
 }finally{await browser.close();}
});
