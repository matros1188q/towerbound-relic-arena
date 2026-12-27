'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test'),{chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'tower-dialog.js'),'utf8');
test('native game dialogs cancel, accept, preserve input, fail closed on a hero change and recover when detached',async()=>{
 const isWebKit=process.env.TB_DIALOG_BROWSER==='webkit',browser=await (isWebKit?webkit:chromium).launch({headless:true,...(isWebKit?{}:{args:['--no-sandbox']})});
 try{
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),origin='https://dialog-audit.test';
  await page.route('**/*',r=>r.request().url().startsWith(origin)?r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body></body>'}):r.abort());await page.goto(origin);await page.addScriptTag({content:source});
  await page.evaluate(()=>{window.TowerboundLocale={getLanguage:()=> 'ru'};window.TowerboundRework={state:{activeCharacterId:'qa-hero',account:{}}};window.TowerboundCloud={session:{user:{id:'qa-owner'}}};});
  const modal=page.locator('dialog.tb-scroll-dialog[open]'),ask=async(initial)=>{await page.evaluate(initial=>{window.__answer=window.TowerboundDialog.ask('Подтверждение','Продолжить','Проверка',initial)},initial);await modal.waitFor({timeout:8000});};
  const tap=async selector=>{const el=modal.locator(selector);await el.waitFor({state:'visible',timeout:8000});const point=await el.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,hit:e.contains(document.elementFromPoint(x,y))};});assert.ok(point.hit);await page.touchscreen.tap(point.x,point.y);};
  await ask(undefined);await tap('.td-cancel');assert.equal(await page.evaluate(()=>window.__answer),false);
  await ask(undefined);await tap('.td-accept');assert.equal(await page.evaluate(()=>window.__answer),true);
  await ask('Старое');await modal.locator('input').fill('Новое');await tap('.td-accept');assert.equal(await page.evaluate(()=>window.__answer),'Новое');
  await ask(undefined);await page.evaluate(()=>window.TowerboundRework.state.activeCharacterId='another-hero');await tap('.td-accept');assert.equal(await page.evaluate(()=>window.__answer),false);
  await ask(undefined);
  await page.evaluate(()=>{window.__old=window.__answer;document.querySelector('.tb-scroll-dialog').remove();window.__answer=window.TowerboundDialog.ask('Новое окно','Продолжить','Проверка');});
  assert.equal(await page.evaluate(()=>Promise.race([window.__old,new Promise(resolve=>setTimeout(()=>resolve('unresolved'),300))])),false,'detached dialog must settle negatively rather than block the next action');
  await modal.waitFor({timeout:8000});await tap('.td-accept');assert.equal(await page.evaluate(()=>window.__answer),true);
 }finally{await browser.close();}
});
