'use strict';
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2'};
function startServer(){
 const server=http.createServer((req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   const relative=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
   const file=path.resolve(root,relative);
   if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return;}
   fs.readFile(file,(error,data)=>{
    if(error){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);
   });
  }catch{res.writeHead(400).end('Bad request');}
 });
 return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server)));
}
async function installQaAuth(page){
 await page.route('https://cdn.jsdelivr.net/**',route=>
  route.request().url().includes('/npm/@supabase/supabase-js@2')
   ?route.fulfill({status:200,contentType:'application/javascript',body:'/* isolated screenshot auth adapter */'})
   :route.abort());
 await page.route('https://fonts.googleapis.com/**',route=>route.abort());
 await page.route('https://fonts.gstatic.com/**',route=>route.abort());
 await page.addInitScript(()=>{
  const qaAdapter={createClient:()=>{
   let listener=null;
   const readSession=()=>{try{return JSON.parse(localStorage.getItem('__tb_qa_auth_session')||'null');}catch(e){return null;}};
   const query={select(){return this;},eq(){return this;},neq(){return this;},gte(){return this;},lte(){return this;},gt(){return this;},order(){return this;},limit:async()=>({data:[],error:null}),maybeSingle:async()=>({data:null,error:null}),upsert:async()=>({data:null,error:null})};
   return{
    __tbQaStub:true,
    auth:{
     onAuthStateChange:cb=>{listener=cb;},
     getSession:async()=>({data:{session:readSession()},error:null}),
     signInWithPassword:async({email,password})=>{window.__tbLastAuth={email,password};const session={user:{id:'qa-user',email}};localStorage.setItem('__tb_qa_auth_session',JSON.stringify(session));if(listener)listener('SIGNED_IN',session);return{data:{session},error:null};},
     signUp:async({email,password})=>{window.__tbLastAuth={email,password};const session={user:{id:'qa-user',email}};localStorage.setItem('__tb_qa_auth_session',JSON.stringify(session));if(listener)listener('SIGNED_IN',session);return{data:{session},error:null};},
     signOut:async()=>{localStorage.removeItem('__tb_qa_auth_session');if(listener)listener('SIGNED_OUT',null);return{error:null};}
    },
    from:()=>query,
    rpc:async()=>({data:{revision:1},error:null})
   };
  }};
  Object.freeze(qaAdapter);
  Object.defineProperty(window,'supabase',{configurable:false,enumerable:true,writable:false,value:qaAdapter});
  window.__tbQaSupabaseStub=true;
 });
}
async function prepareCharacter(page){
 await page.goto(global.__previewUrl,{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>!!window.TowerboundReworkReady&&!!window.TowerboundRework,{timeout:20000});
 await page.waitForSelector('#tbRpg .tb-v2',{timeout:15000});
 await page.evaluate(()=>{
  localStorage.clear();
  document.querySelector('#titleScreen')?.classList.add('is-hidden');
  document.querySelector('#accountDialog')?.classList.remove('open');
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.TowerboundReworkReady&&!!window.TowerboundRework,{timeout:20000});
 await page.waitForSelector('#tbRpg .tb-login-gate',{timeout:15000});
 await page.waitForFunction(()=>window.TowerboundCloud?.configured&&window.TowerboundCloud.status?.().text==='АККАУНТ · НУЖЕН ВХОД',{timeout:10000});
 assert.equal(await page.evaluate(()=>window.TowerboundCloud?.client?.__tbQaStub===true),true,'Uses isolated local QA auth, not live Supabase');
 await page.locator('#login').fill('BrowserQA');
 await page.locator('#pass').fill('qa-password');
 await page.locator('#rememberMe').check();
 await page.locator('[data-action="empty-login"]').click();
 await page.waitForFunction(()=>window.TowerboundCloud?.signedIn||!!document.querySelector('.tb-login-message.is-error'),{timeout:12000});
 assert.equal(await page.evaluate(()=>!!window.TowerboundCloud?.signedIn),true,'QA login succeeds');
 await page.waitForFunction(()=>window.TowerboundCloud?.savesReady===true,{timeout:15000});
 await page.waitForSelector('[data-action="new"]',{timeout:10000});
 await page.locator('[data-action="new"]').first().click();
 await page.locator('[data-class="assassin"]').click();
 await page.locator('[data-action="create-details"]').click();
 await page.waitForSelector('.tb-create-paths-overview',{timeout:10000});
 await page.locator('[data-action="create-name"]').click();
 await page.locator('#name').fill('Matroscheg');
 await page.locator('[data-action="confirm-create"]').click();
 await page.waitForFunction(()=>window.TowerboundRework?.state?.characters?.length===1,{timeout:15000});
 await page.evaluate(()=>{
  const engine=window.TowerboundRework,character=engine.state.characters[0],targetLevel=21;
  let totalXp=0;
  for(let level=1;level<targetLevel;level++)totalXp+=engine.requiredXp(level);
  totalXp+=Math.round(engine.requiredXp(targetLevel)*.48);
  character.xp=totalXp;
  engine.recalcLevel(character);
  character.name='Matroscheg';
  character.progress.highestEver=158;
  character.progress.currentStage=159;
  character.progress.checkpoints=Array.isArray(character.progress.checkpoints)?character.progress.checkpoints:[];
  character.run.active=false;
  character.run.stage=null;
  character.run.lives=3;
  character.run.mapEvents={};
  character.run.completedMapEvents=[];
  character.silver=48450;
  engine.state.account.diamonds=2350;
  window.TowerboundReworkUI.showMap();
  localStorage.setItem('tb-rpg-v2',JSON.stringify(engine.state));
 });
 await page.waitForSelector('#tbRpg .tb-v2[data-screen="map"] .tb-home-topbar',{timeout:15000});
 await page.waitForSelector('#tbRpg .tb-v2[data-screen="map"] .tb-home-hero-stats',{timeout:10000});
 await page.waitForSelector('#tbRpg .tb-v2[data-screen="map"] .tb-home-scene-art',{timeout:10000});
 await page.waitForFunction(()=>{const img=document.querySelector('#tbRpg .tb-v2[data-screen="map"] .tb-home-scene-art');return !!img&&img.complete&&img.naturalWidth>300;},{timeout:12000});
 await page.waitForTimeout(450);
}
async function capture(browser,name,viewport){
 const context=await browser.newContext({viewport,deviceScaleFactor:viewport.width<500?2:1,isMobile:viewport.width<500,hasTouch:viewport.width<500,colorScheme:'dark',reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],localHttpErrors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{
  if(response.url().startsWith(global.__previewUrl)&&response.status()>=400){
   localHttpErrors.push({status:response.status(),url:response.url()});
  }
 });
 try{
  await installQaAuth(page);
  await prepareCharacter(page);
  await page.waitForTimeout(500);
  const assetAudit=await page.evaluate(()=>{
   const elements=[...document.querySelectorAll('#tbRpg .tb-v2[data-screen="map"] img,body>#tbGlobalBottomNav img')];
   return elements.filter(img=>{
    const r=img.getBoundingClientRect(),visible=r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
    return visible&&(!img.complete||img.naturalWidth<=0);
   }).map(img=>({src:img.currentSrc||img.src,alt:img.alt}));
  });
  assert.deepEqual(assetAudit,[],'Every visible home-screen and navigation image loads');
  
  const rootBox=await page.locator('#tbRpg .tb-v2[data-screen="map"] .tb-home-topbar').boundingBox();
  assert.ok(rootBox&&rootBox.width>0&&rootBox.height>0,'Hero masthead is visible');
  const headerMetrics=await page.evaluate(()=>{
   const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]');
   const header=root?.querySelector('.tb-home-topbar'),profile=header?.querySelector('.tb-home-profile'),wallet=header?.querySelector('.tb-home-wallet');
   const rect=el=>{const r=el?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}:null;};
   return{header:rect(header),profile:rect(profile),wallet:rect(wallet),
    profileRow:getComputedStyle(profile||document.body).gridRowStart,
    walletGridArea:getComputedStyle(wallet||document.body).gridArea,
    walletColumn:getComputedStyle(wallet||document.body).gridColumnStart,
    profileName:profile?.querySelector('b')?.getBoundingClientRect().width??0,
    walletCurrencies:[...(wallet?.querySelectorAll('.tb-home-currency')||[])].map(item=>{
      const icon=item.querySelector('i')?.getBoundingClientRect(),amount=item.querySelector('b')?.getBoundingClientRect(),plus=item.querySelector('.tb-home-currency-plus')?.getBoundingClientRect(),box=rect(item);
      return{box,icon:icon?{top:icon.top,bottom:icon.bottom,left:icon.left,width:icon.width,height:icon.height}:null,
        amount:amount?{top:amount.top,bottom:amount.bottom,left:amount.left,width:amount.width,height:amount.height}:null,
        plus:plus?{top:plus.top,bottom:plus.bottom,left:plus.left,width:plus.width,height:plus.height}:null,
        display:getComputedStyle(item).display,flexDirection:getComputedStyle(item).flexDirection};
    })};
  });
  assert.ok(headerMetrics.profile&&headerMetrics.wallet,'Header profile and wallet must both render');
  assert.ok(Math.abs(headerMetrics.profile.top-headerMetrics.wallet.top)<=8,'Profile and currency wallet share the same horizontal row: '+JSON.stringify(headerMetrics));
  assert.ok(Math.abs(((headerMetrics.wallet.top+headerMetrics.wallet.bottom)/2)-((headerMetrics.profile.top+headerMetrics.profile.bottom)/2))<=2,'Wallet is vertically centered with the profile in the same header row: '+JSON.stringify(headerMetrics));
  assert.ok(headerMetrics.wallet.width>=158,'Currency wallet has enough horizontal room: '+JSON.stringify(headerMetrics));
  assert.equal(headerMetrics.walletCurrencies.length,2,'Two currency counters are visible');
  for(const [index,currency] of headerMetrics.walletCurrencies.entries()){
    assert.ok(currency.box.width>=58&&currency.box.height>=26,'Currency counter is a horizontal framed tile: '+JSON.stringify({index,currency}));
    assert.ok(currency.icon&&currency.amount&&Math.abs(currency.icon.top-currency.amount.top)<=5,'Currency icon and balance sit on one line: '+JSON.stringify({index,currency}));
    assert.ok(currency.amount.left>currency.icon.left,'Currency balance follows its icon: '+JSON.stringify({index,currency}));
    assert.ok(currency.plus&&currency.plus.left>currency.amount.left,'Reference plus mark follows the currency value: '+JSON.stringify({index,currency}));
    assert.ok(Math.abs((currency.plus.top+currency.plus.bottom)/2-(currency.box.top+currency.box.bottom)/2)<=3,'Reference plus mark is vertically centered in the currency tile: '+JSON.stringify({index,currency}));
  }

  const hierarchy=await page.evaluate(()=>{
   const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]');
   const rect=selector=>{const el=root?.querySelector(selector),r=el?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}:null;};
   return{brand:rect('.tb-home-brand'),stats:rect('.tb-home-hero-stats'),scene:rect('.tb-home-scene'),
    prestart:rect('.tb-home-prestart'),quick:rect('.tb-home-quick-actions'),
    nav:(()=>{const r=document.querySelector('body>#tbGlobalBottomNav')?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom,width:r.width,height:r.height}:null;})(),
    brandTitle:rect('.tb-home-brand>b'),brandOrnament:rect('.tb-home-brand-ornament'),
    identity:rect('.tb-home-hero-identity'),medallion:rect('.tb-home-hero-medallion'),
    identityName:rect('.tb-home-hero-identity>div>b'),identityClass:rect('.tb-home-hero-identity>div>small'),
    statRow:rect('.tb-home-stat-row'),statsChevron:rect('.tb-home-stats-chevron'),
    statCount:root?.querySelectorAll('.tb-home-stat-row>div').length||0,
    brandTitleFont:parseFloat(getComputedStyle(root?.querySelector('.tb-home-brand>b')||document.body).fontSize),
    quickCount:root?.querySelectorAll('.tb-home-quick-actions>button').length||0,
    navButtons:[...(document.querySelectorAll('body>#tbGlobalBottomNav button[data-nav-tab]')||[])].map(el=>{
      const r=el.getBoundingClientRect(),icon=el.querySelector('span')?.getBoundingClientRect(),
        label=el.querySelector('small')?.getBoundingClientRect(),style=el.querySelector('small')?getComputedStyle(el.querySelector('small')):null;
      return{rect:{left:r.left,right:r.right,width:r.width,height:r.height},
        icon:icon?{width:icon.width,height:icon.height}:null,
        label:label?{width:label.width,height:label.height,fontSize:parseFloat(style.fontSize),text:el.querySelector('small').textContent.trim(),
          scrollWidth:el.querySelector('small').scrollWidth,clientWidth:el.querySelector('small').clientWidth}:null,
        active:el.classList.contains('active')};
    }),
    horizontalOverflow:document.documentElement.scrollWidth>window.innerWidth+1};
  });
  assert.ok(hierarchy.brand&&hierarchy.brand.height>0,'Reference brand title is visible');
  assert.ok(hierarchy.brandTitle&&hierarchy.brandTitle.height>=28&&hierarchy.brandTitleFont>=28,'Brand title has reference scale: '+JSON.stringify(hierarchy));
  assert.ok(hierarchy.brandOrnament&&hierarchy.brandOrnament.height>=6,'Gold logo ornament is visible: '+JSON.stringify(hierarchy));
  assert.ok(hierarchy.identity&&hierarchy.identity.width>0&&hierarchy.medallion&&hierarchy.medallion.width>=29,'Hero crest is visible in the stat strip: '+JSON.stringify(hierarchy));
  assert.ok(hierarchy.identityName&&hierarchy.identityClass&&hierarchy.identityName.width>0&&hierarchy.identityClass.width>0,'Hero name and class are visible in the stat strip: '+JSON.stringify(hierarchy));
  assert.ok(hierarchy.statRow&&hierarchy.statsChevron&&hierarchy.statsChevron.width>=14&&hierarchy.statCount===3,'Three combat stats and the right chevron are visible: '+JSON.stringify(hierarchy));
  assert.ok(hierarchy.identity.right<=hierarchy.statRow.left+2&&hierarchy.statRow.right<=hierarchy.statsChevron.left+2,'Hero identity, combat values and chevron share one row without overlap: '+JSON.stringify(hierarchy));
  assert.ok(hierarchy.stats&&hierarchy.stats.top>=hierarchy.brand.bottom-2,'Hero stats follow the brand without overlap');
  assert.ok(hierarchy.scene&&hierarchy.scene.top>=hierarchy.stats.bottom-2,'Tower scene follows hero stats without overlap');
  assert.ok(hierarchy.prestart&&hierarchy.prestart.top>=hierarchy.scene.bottom-2,'Pre-start panel follows the scene without overlap');
  assert.ok(hierarchy.quick&&hierarchy.quick.top>=hierarchy.prestart.bottom-2,'Quick actions follow pre-start panel without overlap');
  assert.equal(hierarchy.quickCount,3,'Three quick-access tiles are present');
  assert.ok(hierarchy.nav&&hierarchy.nav.width>0,'Bottom navigation is visible');
  assert.equal(hierarchy.navButtons.length,6,'Six bottom-navigation tabs are visible');
  assert.equal(hierarchy.navButtons.filter(item=>item.active).length,1,'Exactly one bottom-navigation tab is active');
  for(const [idx,item] of hierarchy.navButtons.entries()){
    assert.ok(item.rect.height>=(viewport.width<370?60:63),'Navigation tab '+idx+' has reference-height: '+JSON.stringify(item));
    assert.ok(item.icon&&item.icon.width>=(viewport.width<370?27:30),'Navigation tab '+idx+' keeps its image icon visible: '+JSON.stringify(item));
    assert.ok(item.label&&item.label.fontSize>=(viewport.width<370?6.05:6.5),'Navigation tab '+idx+' label is legible: '+JSON.stringify(item));
    assert.ok(item.label.scrollWidth<=item.label.clientWidth+1,'Navigation tab '+idx+' label is not clipped: '+JSON.stringify(item));
  }
  assert.equal(hierarchy.horizontalOverflow,false,'No horizontal viewport overflow: '+JSON.stringify(hierarchy));

  const layout=await page.evaluate(()=>{
   const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]');
   const rect=el=>{const r=el?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom,width:r.width,height:r.height}:null;};
   return{rootClientHeight:root?.clientHeight,rootScrollHeight:root?.scrollHeight,rootScrollTop:root?.scrollTop,
    topbar:rect(root?.querySelector('.tb-home-topbar')),brand:rect(root?.querySelector('.tb-home-brand')),
    stats:rect(root?.querySelector('.tb-home-hero-stats')),scene:rect(root?.querySelector('.tb-home-scene')),
    prestart:rect(root?.querySelector('.tb-home-prestart')),quick:rect(root?.querySelector('.tb-home-quick-actions')),
    quickCards:[...(root?.querySelectorAll('.tb-home-quick-actions>button')||[])].map(el=>{
      const r=el.getBoundingClientRect(),icon=el.querySelector('i')?.getBoundingClientRect(),
        title=el.querySelector('b')?.getBoundingClientRect(),status=el.querySelector('small')?.getBoundingClientRect(),
        titleStyle=el.querySelector('b')?getComputedStyle(el.querySelector('b')):null,
        statusStyle=el.querySelector('small')?getComputedStyle(el.querySelector('small')):null;
      return{rect:{left:r.left,right:r.right,width:r.width,height:r.height},
        icon:icon?{width:icon.width,height:icon.height}:null,
        title:title?{width:title.width,height:title.height,fontSize:parseFloat(titleStyle.fontSize),scrollWidth:el.querySelector('b').scrollWidth,clientWidth:el.querySelector('b').clientWidth}:null,
        status:status?{width:status.width,height:status.height,fontSize:parseFloat(statusStyle.fontSize),scrollWidth:el.querySelector('small').scrollWidth,clientWidth:el.querySelector('small').clientWidth}:null};
    }),
    sceneLoaded:(()=>{const img=root?.querySelector('.tb-home-scene-art');return !!img&&img.complete&&img.naturalWidth>300;})(),
    sceneSource:root?.querySelector('.tb-home-scene-art')?.getAttribute('src')||'',
    avatarSources:[root?.querySelector('.tb-home-avatar img')?.getAttribute('src')||'',root?.querySelector('.tb-home-hero-medallion img')?.getAttribute('src')||''],
    avatarLoaded:[...(root?.querySelectorAll('.tb-home-avatar img,.tb-home-hero-medallion img')||[])].every(img=>img.complete&&img.naturalWidth>=500),
    floorCard:rect(root?.querySelector('.tb-home-floor-card')),
    startButton:rect(root?.querySelector('.tb-home-start-button')),
    floorCardBackground:getComputedStyle(root?.querySelector('.tb-home-floor-card')||document.body).backgroundImage,
    startButtonBackground:getComputedStyle(root?.querySelector('.tb-home-start-button')||document.body).backgroundImage,
    startButtonLabel:root?.querySelector('.tb-home-start-button b')?.textContent?.trim()||'',
    startButtonLabelStyle:getComputedStyle(root?.querySelector('.tb-home-start-button b')||document.body).color,
    prestartBackground:getComputedStyle(root?.querySelector('.tb-home-prestart')||document.body).backgroundImage,
    resetBackground:getComputedStyle(root?.querySelector('.tb-home-reset-button')||document.body).backgroundImage,
    difficulty:rect(root?.querySelector('.tb-home-difficulty')),
    modeSelect:rect(root?.querySelector('.tb-home-difficulty .tb-run-difficulty-head select')),
    riskNote:rect(root?.querySelector('.tb-home-difficulty .tb-run-difficulty>p')),
    resetCard:rect(root?.querySelector('.tb-home-reset-button')),
    prestartActions:rect(root?.querySelector('.tb-home-prestart-actions')),
    prestartActionButtons:[...(root?.querySelectorAll('.tb-home-prestart-actions>button')||[])].map(el=>{const r=el.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width,height:r.height}})};
  });
  assert.ok(layout.sceneLoaded,'Firefly scene loaded');
  assert.ok(layout.avatarLoaded,'Both Assassin profile portraits load at full resolution');
  assert.equal(layout.avatarSources.length,2,'Profile and stat medallion use two portrait instances');
  assert.ok(layout.avatarSources.every(src=>src.includes('hero-assassin-avatar.jpg')),'Both Assassin portrait positions use the dedicated Adobe Firefly headshot: '+JSON.stringify(layout.avatarSources));
  assert.ok(layout.sceneSource.includes('tower-assassin-home-firefly-wide.jpg'),'The expanded Adobe Firefly hero background is used: '+layout.sceneSource);
  const sceneRatio=layout.scene.width/layout.scene.height;
  assert.ok(sceneRatio>=1.72&&sceneRatio<=1.84,'The hero scene uses a wide reference-like aspect ratio: '+JSON.stringify({scene:layout.scene,sceneRatio}));
  assert.ok(layout.floorCard&&layout.startButton,'Floor plaque and start button are visible over the scene');
  assert.ok(layout.floorCard.width>=98&&layout.floorCard.height>=96,'Floor plaque has reference-scale dimensions: '+JSON.stringify(layout.floorCard));
  assert.ok(layout.startButton.width>=layout.scene.width*.72&&layout.startButton.width<=layout.scene.width*.8+1&&layout.startButton.height>=(viewport.width<370?54:58),'Start control matches the reference-scale gold plate: '+JSON.stringify({button:layout.startButton,scene:layout.scene}));
  assert.ok(layout.floorCardBackground.includes('main-panel-frame.png'),'Floor plaque uses the existing ornamental metal frame: '+layout.floorCardBackground);
  assert.ok(layout.startButtonBackground.includes('start-button-frame.png'),'Start control uses the existing ornate gold frame: '+layout.startButtonBackground);
  assert.ok(layout.startButtonBackground.includes('radial-gradient'),'Start control has the luminous gold center from the reference: '+layout.startButtonBackground);
  assert.ok(layout.startButtonLabel.length>0&&layout.startButtonLabelStyle!=='rgb(255, 255, 255)','Start control keeps a clearly styled label');
  assert.ok(layout.floorCard.bottom<=layout.startButton.top-7,'Floor plaque has a clear 7px visual gap above the start button: '+JSON.stringify({floorCard:layout.floorCard,startButton:layout.startButton}));
  assert.ok(layout.startButton.bottom<=layout.scene.bottom+1,'Start button remains inside the scene frame: '+JSON.stringify({scene:layout.scene,startButton:layout.startButton}));
  assert.equal(layout.quickCards.length,3,'Three quick-access cards are measured');
  for(const [idx,card] of layout.quickCards.entries()){
    assert.ok(card.rect.height>=(viewport.width<370?61:65),'Quick card height is large enough: '+JSON.stringify({idx,card}));
    assert.ok(card.icon&&card.icon.width>=(viewport.width<370?21:23),'Quick card icon medallion is visible: '+JSON.stringify({idx,card}));
    assert.ok(card.title&&card.title.fontSize>=7.1,'Quick card heading is readable: '+JSON.stringify({idx,card}));
    assert.ok(card.status&&card.status.fontSize>=5.6,'Quick card status is readable: '+JSON.stringify({idx,card}));
    assert.ok(card.title.scrollWidth<=card.title.clientWidth+1,'Quick card heading is not clipped: '+JSON.stringify({idx,card}));
  }
  assert.ok(layout.prestart&&layout.prestart.height>0,'Pre-start setup panel exists');
  assert.ok(layout.prestartBackground.includes('main-panel-frame.png'),'Pre-start panel uses the ornamental main frame');
  assert.ok(layout.resetBackground.includes('small-button-frame.png'),'Reset action uses the existing compact gold frame');
  assert.ok(layout.modeSelect&&layout.modeSelect.height>=29,'Difficulty selector remains clearly visible');
  assert.ok(layout.riskNote&&layout.riskNote.height>=30,'Death-risk explanation is fully displayed: '+JSON.stringify(layout.riskNote));
  assert.ok(layout.resetCard&&layout.resetCard.height>=84,'Reset card remains prominent');
  assert.ok(layout.prestartActions&&layout.prestartActionButtons.length>=2,'Pre-start quick actions remain visible');
  for(const [idx,button] of layout.prestartActionButtons.entries()){
    assert.ok(button.width>=layout.prestartActions.width/layout.prestartActionButtons.length-9,'Pre-start action '+idx+' shares the available row width after gaps: '+JSON.stringify({button,actions:layout.prestartActions}));
  }
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
  const topFile=path.join(root,'artifacts','tower-home-screen-'+name+'-top-'+viewport.width+'x'+viewport.height+'.png');
  await page.screenshot({path:topFile,fullPage:false,animations:'disabled',timeout:30000});
  await page.evaluate(()=>{
   const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]');
   if(root)root.scrollTop=root.scrollHeight;
  });
  await page.waitForTimeout(250);
  const bottomLayout=await page.evaluate(()=>{
   const root=document.querySelector('#tbRpg .tb-v2[data-screen="map"]');
   const prestart=root?.querySelector('.tb-home-prestart'),quick=root?.querySelector('.tb-home-quick-actions'),details=root?.querySelector('.tb-home-more');
   const rect=el=>{const r=el?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom,width:r.width,height:r.height}:null;};
   return{rootScrollTop:root?.scrollTop,rootScrollHeight:root?.scrollHeight,rootClientHeight:root?.clientHeight,
    prestart:rect(prestart),quick:rect(quick),details:rect(details)};
  });
  const bottomFile=path.join(root,'artifacts','tower-home-screen-'+name+'-bottom-'+viewport.width+'x'+viewport.height+'.png');
  await page.screenshot({path:bottomFile,fullPage:false,animations:'disabled',timeout:30000});
  assert.deepEqual(errors,[],'No uncaught page errors');
  assert.deepEqual(localHttpErrors,[],'No local stylesheet, script or image requests return HTTP errors: '+JSON.stringify(localHttpErrors));

  process.stdout.write('LAYOUT '+JSON.stringify({top:layout,bottom:bottomLayout})+'\n');
  process.stdout.write('CAPTURED '+topFile+' and '+bottomFile+'\n');
  await context.close();
  return {topFile,bottomFile,layout,bottomLayout};
 }catch(error){await context.close().catch(()=>{});throw error;}
}
(async()=>{
 const server=await startServer();
 global.__previewUrl='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true});
 try{
  await capture(browser,'mobile',{width:390,height:844});
  await capture(browser,'narrow',{width:360,height:800});
  process.stdout.write('TOWER HOME SCREENSHOTS READY\n');
 }catch(error){process.stderr.write((error&&error.stack)||String(error));process.exitCode=1;}
 finally{await browser.close();server.close();}
})();

// Screenshot runner uses the prebuilt Playwright container image; no browser install step.
