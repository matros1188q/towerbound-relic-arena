'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test'),{webcrypto}=require('node:crypto'),{chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(process.env.TB_TEST_TOME||path.join(root,'tome-shop.js'),'utf8');
function model(language='ru'){
 const window={document:{documentElement:{lang:language}},TowerboundLocale:{getLanguage:()=>language},crypto:webcrypto};vm.runInNewContext(source,{window,Uint32Array});return window.TowerTomes;
}
test('all 100 tome rolls preserve published probabilities, sizes, legendary guarantee and exact account receipt',()=>{
 const api=model(),cards=[{id:'common-a',rarity:'common'},{id:'rare-a',rarity:'rare'},{id:'legendary-a',rarity:'legendary'},{id:'strike',rarity:'common'},{id:'bad',rarity:'rare',type:'curse'}],counts=[0,0,0,0,0];
 for(let i=0;i<100;i++){let first=true;const pack=api.draw(cards,n=>{if(first){first=false;return i;}return 0;});counts[pack.tier]++;assert.equal(pack.ids.length,[2,5,7,10,5][pack.tier]);assert.ok(pack.ids.every(id=>id!=='strike'&&id!=='bad'));if(pack.tier===4)assert.ok(pack.ids.includes('legendary-a'));}
 assert.deepEqual(counts,[40,25,20,10,5]);const account={diamonds:20,unlockedCards:['common-a'],tomeCopies:{'common-a':2}},before=JSON.stringify(account),next=api.award(account,{tier:0,ids:['common-a','rare-a']});assert.equal(JSON.stringify(account),before);assert.equal(next.diamonds,10);assert.deepEqual(JSON.parse(JSON.stringify(next.lastCardTome.items)),[{id:'common-a',repeat:true,count:3},{id:'rare-a',repeat:false,count:1}]);assert.throws(()=>api.award({...account,diamonds:9},{tier:0,ids:['rare-a']}));
});
test('tome storefront uses its current language, including the cost and legendary guarantee',()=>{
 const ru=model('ru').markup({diamonds:20}),en=model('en').markup({diamonds:20});
 assert.match(ru,/Тайная библиотека/);assert.match(ru,/Крутить за 10 алмазов/);
 assert.match(en,/Secret Library/);assert.match(en,/Spin for 10 diamonds/);assert.match(en,/at least one legendary/);
 assert.doesNotMatch(en,/[А-Яа-яЁё]/u,'English storefront must not leak hard-coded Russian copy');
});
test('native tome overlay respects background voice preference, real clicks, and detached-dialog recovery',async()=>{
 const isWebKit=process.env.TB_TOME_BROWSER==='webkit',browser=await (isWebKit?webkit:chromium).launch({headless:true,...(isWebKit?{}:{args:['--no-sandbox']})});
 try{
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),origin='https://tome-audit.test';
  await page.route('**/*',r=>r.request().url().startsWith(origin)?r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body></body>'}):r.abort());
  await page.goto(origin);await page.addScriptTag({content:source});
  await page.evaluate(()=>{
   window.TowerboundLocale={getLanguage:()=> 'en'};window.__hidden=false;window.__played=[];window.__paused=0;
   Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hidden});
   window.Audio=class{constructor(url){this.url=url}play(){window.__played.push(this.url);return Promise.resolve()}pause(){window.__paused++}};
   const receipt={tier:0,items:[{id:'common-a',repeat:false,count:1},{id:'rare-a',repeat:true,count:2}]};
   const account={diamonds:20,lastCardTome:receipt},describe=id=>({name:id==='common-a'?'Common Card':'Rare Card',hero:'Assassin',rank:id==='common-a'?0:1,img:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',desc:'Card description'});
   window.__open=(last=false)=>window.TowerTomes.show({account,last,buy:()=>receipt,describe,volume:()=>.7,refresh(){}});
   window.__open();
  });
  const tap=async locator=>{await locator.waitFor({state:'visible',timeout:8000});if(!isWebKit)return locator.tap();const pos=await locator.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,hit:e.contains(document.elementFromPoint(x,y))};});assert.ok(pos.hit,'actual touch target');await page.touchscreen.tap(pos.x,pos.y);};
  const modal=page.locator('dialog.tm-dialog[open]');await modal.waitFor();await tap(modal.locator('[data-tm=open]'));await modal.locator('[data-tm=next]').waitFor();
  await page.evaluate(()=>window.__hidden=true);await tap(modal.locator('[data-tm=next]'));
  assert.equal(await page.evaluate(()=>window.__played.length),0,'no voice starts while the app is hidden');
  await page.evaluate(()=>window.__hidden=false);await tap(modal.locator('[data-tm=next]'));assert.equal(await page.evaluate(()=>window.__played.length),1,'visible reveal speaks once');assert.doesNotMatch(await modal.innerText(),/[А-Яа-яЁё]/u,'English revealed card and subtitle are fully translated');
  await tap(modal.locator('header [data-tm=close]'));await modal.waitFor({state:'detached'});
  await page.evaluate(()=>{window.__open();document.querySelector('.tm-dialog').remove();window.__open(true);});
  await modal.waitFor({timeout:4000});assert.match(await modal.innerText(),/Collection/);assert.equal(await modal.locator('.tm-row').count(),2);
  assert.equal(await page.evaluate(()=>window.__played.length),1,'history and re-open do not replay speech');
  await tap(modal.locator('header [data-tm=close]'));await page.locator('dialog.tm-dialog').waitFor({state:'detached'});
  await page.evaluate(()=>{localStorage.setItem('tb_lira_voice_enabled','1');window.__sharedLira=false;window.TowerboundSpeech={isLiraVoiceEnabled:()=>window.__sharedLira};window.__open();});
  await modal.waitFor();await tap(modal.locator('[data-tm=open]'));await modal.locator('[data-tm=next]').waitFor();await tap(modal.locator('[data-tm=next]'));assert.equal(await page.evaluate(()=>window.__played.length),1,'actual tome reveal respects shared muted preference even when saved storage is enabled');
  await page.evaluate(()=>window.__sharedLira=true);await tap(modal.locator('[data-tm=next]'));assert.equal(await page.evaluate(()=>window.__played.length),2,'actual tome reveal resumes when shared voice re-enabled');

 }finally{await browser.close();}
});
