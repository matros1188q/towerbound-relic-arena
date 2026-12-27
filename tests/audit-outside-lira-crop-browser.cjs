'use strict';
// Actual production styles and actual four portrait files. A disposable DOM-only
// visual fixture avoids account data and live network; game actions are separately tested.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');const {serverFor,realTouch}=require('./visual210-p2-native.cjs');
const root=path.resolve(__dirname,'..');
(async()=>{
const {server,url}=await serverFor(root);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const links=(fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<link\b[^>]*rel="stylesheet"[^>]*>/g)||[]).filter(s=>!s.includes('https://'));
 for(const viewport of [{width:375,height:812},{width:440,height:956},{width:440,height:770}]){
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  await page.route(url+'/fixture.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));await page.goto(url+'/fixture.html');
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+links.join('')+'<body><section class="tb-lira-pop" role="dialog" data-v210-lira="1" data-mood="smirk"><div class="tb-lira-scrim"></div><div class="tb-lira-card"><div class="tb-lira-portrait"><img><div class="tb-lira-portrait-caption">ЛИРА<br><small>ГОЛОС БАШНИ</small></div></div><div class="tb-lira-panel"><header><span>ЛИРА · ВАША ИСТОРИЯ</span><button type="button" class="tb-lira-close" aria-label="Закрыть">×</button></header><div class="tb-lira-conversation"><div class="tb-lira-message"><small>Лира</small><span class="tb-lira-bubble">Слышишь, как камень под ногами шевелится? Башня жива. Я — Лира, и она держит здесь моё настоящее имя.</span></div></div><div class="tb-lira-options"><button class="tb-lira-choice">Поговорить с Лирой</button><button class="tb-lira-choice">Идти дальше</button></div><footer><small>ОНА ПОМНИТ ВАШИ РАЗГОВОРЫ</small><button class="tb-lira-next">Закрыть</button></footer></div></div></section>');
  // CSS links resolve against actual entry origin; redirect fixture base to root.
  await page.evaluate(async url=>{for(const l of document.querySelectorAll('link')){const a=l.getAttribute('href');l.href=url+'/'+a.replace(/^\.\//,'')};await Promise.all([...document.querySelectorAll('link')].map(l=>l.sheet?Promise.resolve():new Promise(r=>{l.addEventListener('load',r,{once:true});l.addEventListener('error',r,{once:true});setTimeout(r,1500)})))},url);
  for(const mood of ['smirk','laugh','annoyed','flirt']){
   const v=await page.evaluate(async({url,mood})=>{const p=document.querySelector('.tb-lira-pop'),i=p.querySelector('.tb-lira-portrait img');p.dataset.mood=mood;i.src=url+'/assets/lira/'+mood+'.jpg';await i.decode();const r=i.getBoundingClientRect(),card=p.querySelector('.tb-lira-card').getBoundingClientRect(),portrait=i.parentNode.getBoundingClientRect(),style=getComputedStyle(i);return {fit:style.objectFit,iw:i.naturalWidth,ih:i.naturalHeight,box:r.toJSON(),portrait:portrait.toJSON(),card:card.toJSON(),width:innerWidth,height:innerHeight}}, {url,mood});
   assert.equal(v.fit,'contain',`${viewport.width} ${mood}: full-width portrait not horizontally cropped`);
   assert.ok(v.card.left>=0&&v.card.right<=v.width+1&&v.card.top>=0&&v.card.bottom<=v.height+1);
   assert.ok(Math.min(v.box.width/v.iw,v.box.height/v.ih)*v.iw>=90,'whole portrait visible at reasonable width');
   if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_CAPTURE,viewport.width+'x'+viewport.height+'-'+mood+'.png'),animations:'disabled'})}
  }
  await realTouch(page,'.tb-lira-close',{scroll:false});await page.close();console.log('PASS',viewport,'all four native art fits; close touch reachable');
 }
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
