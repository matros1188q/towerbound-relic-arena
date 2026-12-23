'use strict';
// Run from repository tests/ with Playwright available. Read-only browser QA;
// each isolated context blocks all external requests, uses a disposable local hero.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require(require.resolve('playwright',{paths:[process.env.TB_ROOT||process.cwd(),__dirname]}));
const root=process.env.TB_ROOT||process.cwd();
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml'};
const failures=[],reports=[];
async function inspect(page,viewport,label,selector,expectDock){
 await page.waitForTimeout(100);
 const data=await page.evaluate(({selector})=>{
  const shown=el=>!!(el&&el.getBoundingClientRect().height>0&&el.getBoundingClientRect().width>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none');
  const box=el=>{if(!shown(el))return null;const p=el.getBoundingClientRect(),s=getComputedStyle(el);return{top:Math.round(p.top*10)/10,bottom:Math.round(p.bottom*10)/10,left:Math.round(p.left*10)/10,right:Math.round(p.right*10)/10,height:Math.round(p.height*10)/10,width:Math.round(p.width*10)/10,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,paddingBottom:s.paddingBottom,overflowY:s.overflowY,position:s.position,zIndex:s.zIndex}};
  const nav=document.querySelector('#tbGlobalBottomNav'),screen=document.querySelector('#tbRpg .tb-v2'),scope=document.querySelector(selector);
  if(!shown(scope))return{missing:selector,screen:screen?.dataset.screen,nav:box(nav)};
  const originalScope=box(scope), originalNav=box(nav);
  const dockHit=shown(nav)?[...nav.querySelectorAll('button[data-nav-tab]')].map(button=>{const r=button.getBoundingClientRect();return {tab:button.dataset.navTab,points:[.60,.78,.88].map(f=>{const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height*f);return {fraction:f,reachable:!!hit&&button.contains(hit),hit:hit?.id||String(hit?.className?.baseVal||hit?.className||hit?.tagName||'')}})}}):[];
  const elName=e=>e?.id||String(e?.className?.baseVal||e?.className||e?.tagName||'');
  const controls=[...scope.querySelectorAll('button,a[href],input,select,summary,[role=button]')].filter(el=>shown(el)&&!el.disabled&&!el.closest('[hidden],[aria-hidden=true]'));
  // Inspect the bottom-most controls from every actual scrolling region, plus first/last.
  // Read only: scroll, don't purchase, dismiss, claim, or navigate using these controls.
  const groups=new Map();
  for(const el of controls){let parent=el.parentElement;while(parent&&parent!==scope&&!(parent.scrollHeight>parent.clientHeight+1&&['auto','scroll'].includes(getComputedStyle(parent).overflowY)))parent=parent.parentElement;
   parent=parent||scope;const list=groups.get(parent)||[];list.push(el);groups.set(parent,list);}
  const candidates=[...new Set([...groups.values()].flatMap(list=>[list[0],...list.slice(-3)]))].filter(Boolean).slice(0,40);
  const probes=candidates.map(el=>{
   el.scrollIntoView({block:'end',inline:'nearest',behavior:'instant'});
   const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   const hit=document.elementFromPoint(x,y),expected=el===hit||!!hit&&el.contains(hit);
   return{label:(el.getAttribute('aria-label')||el.textContent||el.value||'').trim().slice(0,60),control:elName(el),top:Math.round(r.top*10)/10,bottom:Math.round(r.bottom*10)/10,x:Math.round(x),y:Math.round(y),reachable:expected,inViewport:y>=0&&y<innerHeight&&x>=0&&x<innerWidth,blockedByNav:!!hit?.closest('#tbGlobalBottomNav'),hit:elName(hit)};
  });
  const scrollers=[scope,...scope.querySelectorAll('*')].filter(el=>shown(el)&&el.scrollHeight>el.clientHeight+1&&['auto','scroll','hidden','clip'].includes(getComputedStyle(el).overflowY)).filter(el=>el.clientHeight>50).slice(0,18).map(el=>({name:elName(el),...box(el)}));
  const vp={width:innerWidth,height:innerHeight,visual:window.visualViewport?{width:visualViewport.width,height:visualViewport.height,offsetTop:visualViewport.offsetTop}:null,scrollHeight:document.documentElement.scrollHeight};
  return{viewport:vp,screen:screen?.dataset.screen,screenBox:box(screen),scope:originalScope,nav:originalNav,navButtons:nav?.querySelectorAll('button').length||0,dockHit,controlCount:controls.length,scrollers,probes};
 },{selector});
 const report={viewport,label,selector,expectDock,...data};reports.push(report);console.log('GEOMETRY '+JSON.stringify(report));
 if(data.missing)failures.push({viewport,label,problem:'Expected rendered screen not found',missing:data.missing});
 if(expectDock===true){
  if(!data.nav||data.navButtons!==6)failures.push({viewport,label,problem:'six-control dock missing'});
  else if(Math.abs(data.nav.height-Math.max(110,Math.min(viewport.width/3,253)))>1)failures.push({viewport,label,problem:'dock art dimensions changed',height:data.nav.height});
 }else if(expectDock===false&&data.nav)failures.push({viewport,label,problem:'dock visible in full-screen mode'});
 for(const t of data.dockHit||[])if(expectDock&&t.points.every(p=>!p.reachable))failures.push({viewport,label,problem:'all visible dock tap points intercepted',dock:t});
 for(const p of data.probes||[])if(p.blockedByNav)failures.push({viewport,label,problem:'scrollable control still intercepted by dock',probe:p});
}
(async()=>{
 const out=path.resolve(process.env.TB_LAYOUT_CAPTURE||'/tmp/tb-post60-audit');
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,d)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(d))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let browser;const manifest=[];
 try {
  const name=process.env.TB_BROWSER||'chromium';
  browser=await pw[name].launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(name==='chromium'?{args:['--no-sandbox']}:{} )});
  const all=[{width:440,height:956},{width:440,height:770},{width:375,height:812}];
  for(const viewport of all.filter(v=>!process.env.TB_AUDIT_VIEWPORT||process.env.TB_AUDIT_VIEWPORT===v.width+'x'+v.height)){
   const key=viewport.width+'x'+viewport.height,dir=path.join(out,key);fs.mkdirSync(dir,{recursive:true});
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[],missing=new Set();
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))missing.add(r.url().slice(url.length));});
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   // Isolate local fixture from cloud authentication; production UI and engine are unmodified.
   // Uses the same minimal synthetic session as the #60 mobile browser fixture.
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   const closeLira=async()=>{
    const active=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close').first();
    if(await active.isVisible()){const point=await active.evaluate(b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return b.contains(document.elementFromPoint(x,y))?{x,y}:null});if(point){await page.touchscreen.tap(point.x,point.y);await active.waitFor({state:'hidden',timeout:4000});}}
   };
   const tap=async(sel)=>{
    await closeLira();
    const l=page.locator(sel).filter({visible:true}).first();
    await l.waitFor({state:'visible',timeout:5000});
    await l.tap({timeout:5000});
   };
   const nav=async(tab)=>{
    await closeLira();
    const sel='#tbGlobalBottomNav [data-nav-tab="'+tab+'"]';
    await page.waitForFunction(sel=>{const b=document.querySelector(sel);if(!b||b.disabled)return false;const r=b.getBoundingClientRect();return [.5,.6,.7,.78,.88].some(f=>{let x=r.x+r.width/2,y=r.y+r.height*f;return b.contains(document.elementFromPoint(x,y))})},sel,{timeout:5000});
    // Real visible reachable touch point, not Playwright force or JS click.
    const point=await page.locator(sel).evaluate(b=>{const r=b.getBoundingClientRect();for(const f of [.6,.7,.78,.88,.5]){const x=r.x+r.width/2,y=r.y+r.height*f;if(b.contains(document.elementFromPoint(x,y)))return{x,y}}return null});
    assert.ok(point,'dock touch target unreachable '+tab);await page.touchscreen.tap(point.x,point.y);
   };
   const closePanels=async()=>{
    for(const sel of ['#tbProgressionOverlay:not([hidden]) button[data-tbp="close"]','#socPanel button[data-soc="close"]','.tb-shop-overlay button[data-shop-close]']){
     const l=page.locator(sel).filter({visible:true}).first();if(await l.isVisible())await l.tap({timeout:4500});
    }
    await closeLira();
   };
   let num=0;
   const capture=async(label,selector,expectDock,opts={})=>{
    const loc=page.locator(selector).first();
    await loc.waitFor({state:'visible',timeout:7000});
    if(!opts.lira)await closeLira();
    // Capture the actual active screen before scroll geometry probes move content.
    await page.evaluate(async selector=>{const e=document.querySelector(selector);if(!e)return;for(const x of [e,...e.querySelectorAll('*')])if(x.scrollHeight>x.clientHeight+1&&['scroll','auto'].includes(getComputedStyle(x).overflowY))x.scrollTop=0;await document.fonts?.ready},selector);
    if(opts.lira||label==='progress.trophies')await loc.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const stem=String(++num).padStart(2,'0')+'-'+label.replace(/[^a-z0-9._-]/gi,'-');
    const file=path.join(dir,stem+'.png');
    await page.screenshot({path:file,animations:'disabled',timeout:15000});
    const details=await page.evaluate(selector=>{
     const root=document.querySelector(selector),host=document.querySelector('#tbRpg .tb-v2');
     const shown=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'};
     return{screen:host?.dataset.screen,profileTabs:[...document.querySelectorAll('.tb-sheet-tabs button')].map(e=>{const r=e.getBoundingClientRect();return{tab:e.dataset.tab,text:e.textContent,rect:[r.x,r.y,r.width,r.height]}}),bodyWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,images:[...root.querySelectorAll('img')].filter(shown).filter(e=>e.getBoundingClientRect().bottom>=0&&e.getBoundingClientRect().top<=innerHeight).map(e=>({src:e.getAttribute('src'),width:e.naturalWidth,height:e.naturalHeight,complete:e.complete})).filter(e=>!e.width||!e.complete),activeLira:!!document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)')};
    },selector);
    manifest.push({viewport:key,label,file:path.relative(out,file),...details,kind:'screen'});
    if(details.bodyWidth>details.viewportWidth+1)failures.push({viewport,label,problem:'body horizontal overflow',...details});
    if(details.images.some(e=>e.complete&&!e.width))failures.push({viewport,label,problem:'visible image failed',images:details.images.filter(e=>e.complete&&!e.width)});
    await inspect(page,viewport,label,selector,expectDock);
   };
   const attempt=async(label,fn)=>{try{await fn();}catch(e){const problem={viewport,label,problem:'navigation/capture failure',error:String(e).slice(0,600),screen:await page.evaluate(()=>window.TowerboundReworkUI?.inspect?.()?.screen).catch(()=>null)};failures.push(problem);console.log('AUDIT_FAILURE '+JSON.stringify(problem));const file=path.join(dir,String(++num).padStart(2,'0')+'-FAILED-'+label+'.png');await page.screenshot({path:file,timeout:5000}).catch(()=>{});manifest.push({viewport:key,label,file:path.relative(out,file),kind:'failure',problem});}};
   try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundSocial&&window.TowerboundProgression);
    const profile='#tbRpg .tb-v2[data-screen="profile"]',home='#tbRpg .tb-v2[data-screen="map"]',progress='#tbProgressionOverlay:not([hidden]) .tbp-modal',social='#socPanel .soc-window main';
    await attempt('roster.empty',()=>capture('roster.empty','.tb-character-select-shell',false));
    await attempt('creation',async()=>{await tap('.tb-character-select-shell [data-action="new"]');await capture('creation','.tb-forge-dialog',false);if(key==='440x956'){for(const gender of ['male','female']){await tap('.tb-forge-dialog [data-creation-gender="'+gender+'"]');for(const classId of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){await tap('.tb-forge-dialog [data-class="'+classId+'"]');await capture('creation.'+gender+'.'+classId,'.tb-forge-dialog',false)}}}else{await tap('.tb-forge-dialog [data-creation-gender="female"]');await capture('creation.female','.tb-forge-dialog',false)}await tap('.tb-forge-actions [data-action="close"]')});
    if(await page.locator('.tb-forge-actions [data-action="close"]').isVisible())await tap('.tb-forge-actions [data-action="close"]');
    // Seed a real disposable hero using the established QA entry, no direct fake save/progress increases.
    await page.evaluate(()=>{const q=window.TowerboundBalanceQA;q.createCharacter('Артур','assassin');q.prepareSpecialization('poison',10);const e=q.engine(),c=e.state.characters[0],cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'audit-starter',equipped:'',list:[{id:'audit-starter',name:'Проверочная колода',icon:0,cards}]};e.selectSavedDeck(c.id,'audit-starter');window.TowerboundSaveManager.save(e.state)});
    await attempt('roster.hero',async()=>{await page.reload({waitUntil:'domcontentloaded'});await page.locator('.tb-selected-hero').waitFor({timeout:8000});if(await page.locator('.tb-selected-hero').isVisible()){await capture('roster.hero','.tb-character-select-shell',false);await tap('.tb-enter-tower')}});
    await page.evaluate(()=>window.TowerboundReworkUI.showMap());
    await attempt('lira',async()=>{await page.waitForTimeout(800);if(await page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)').isVisible()){await capture('lira','.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)',undefined,{lira:true});await closeLira()}});
    await attempt('home',()=>capture('home',home,true));
    await attempt('tower.all-floors',async()=>{if(!await page.locator('[data-action="tower-map-focus"]').isVisible()){const d=page.locator('.tb-home-more');if(!await d.evaluate(e=>e.open))await tap('.tb-home-more > summary')}await tap('[data-action="tower-map-focus"]');await capture('tower.all-floors','.tb-tower-map-overlay',false);await tap('.tb-tower-map-overlay [data-action="tower-map-close"]')});
    await attempt('profile.stats',async()=>{await nav('profile');await page.locator('.tb-hero-sheet').waitFor({timeout:5000});await capture('profile.stats',profile,true)});
    for(const tab of ['talents','gear','craft','skills','extra'])await attempt('profile.'+tab,async()=>{await tap('.tb-sheet-tabs button[data-tab="'+tab+'"]');await capture('profile.'+tab,profile,true)});
    for(const tab of ['bag','collection','presets','relics','stash','merchant'])await attempt('profile.'+tab,async()=>{await tap('.tb-sheet-tabs button[data-tab="gear"]');const sub='.tb-profile-hub-subnav [data-tab="'+tab+'"],.tb-sheet-subnav [data-tab="'+tab+'"]';if(await page.locator(sub).filter({visible:true}).count())await tap(sub);else{manifest.push({viewport:key,label:'profile.'+tab,kind:'api-navigation',reason:'No visible subtab; actual openProfileTab entry used for visual coverage'});await page.evaluate(t=>window.TowerboundReworkUI.openProfileTab(t),tab)}await capture('profile.'+tab,profile,true)});
    await attempt('progress',async()=>{await nav('progress');await capture('progress',progress,true)});
    for(const tab of ['lore','discoveries'])await attempt('progress.'+tab,async()=>{await tap('#tbProgressionOverlay [data-progress-tab="'+tab+'"]');await capture('progress.'+tab,progress,true)});
    await attempt('progress.trophies',async()=>{await tap('#tbProgressionOverlay [data-progress-tab="progress"]');await tap('[data-trophy-hall] summary');await page.locator('[data-trophy-hall]').scrollIntoViewIfNeeded();await capture('progress.trophies','[data-trophy-hall]',undefined);await closePanels()});
    const socialTabs={duels:'friends',guild:'guild',pass:'pass',leaderboard:'rating',endgame:'endgame',tower:'tower'};
    await attempt('community.home',async()=>{await closePanels();await nav('community');await capture('community.home',social,true)});
    for(const [tab,button] of Object.entries(socialTabs))await attempt('community.'+tab,async()=>{if(!await page.locator('#socPanel').isVisible())await nav('community');if(!await page.locator('#socPanel .soc-home').isVisible()){await tap('#socPanel [data-soc="home"]');await page.locator('#socPanel .soc-home').waitFor({timeout:5000})}await tap('#socPanel [data-soc="open-'+button+'"]');await page.waitForFunction(t=>document.querySelector('#socPanel .soc-window')?.dataset.socTab===t,tab);await capture('community.'+tab,social,true)});await closePanels();
    await attempt('shop',async()=>{await closePanels();await nav('shop');await capture('shop','.tb-shop-overlay',true);await closePanels()});
    await attempt('account',async()=>{await nav('account');await capture('account',profile,true)});
    await attempt('expedition',async()=>{await closePanels();await nav('map');await tap('.tb-home-start-button');await capture('expedition','.tb-expedition-book',false);const battleNode='.tb-expedition-book .tb-expedition-node.is-available.is-battle:not([disabled])';if(await page.locator(battleNode).count()){await tap(battleNode);await page.locator('.new-battle-wrap').waitFor({timeout:8000})}else await tap('.tb-expedition-book [data-action="expedition-back"]')});
    // Separate real battle from map failure: QA entry calls existing engine startStage.
    await attempt('battle',async()=>{await closePanels();if(!await page.locator('.new-battle-wrap').isVisible()){manifest.push({viewport:key,label:'battle',kind:'api-navigation',reason:'No directly available ordinary map battle node; real QA stage resolver used'});await page.evaluate(()=>{window.TowerboundReworkUI.showMap();window.TowerboundBalanceQA.startStage(1)})}await capture('battle','.new-battle-wrap',false);await capture('battle.hand','#cardHand',false)});
   }catch(e){failures.push({viewport,problem:'fatal fixture error',error:String(e)});}
   manifest.push({viewport:key,kind:'diagnostics',pageErrors:errors,missingAssets:[...missing]});
   await page.close();
  }
 }finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));fs.writeFileSync(path.join(out,'geometry.json'),JSON.stringify(reports,null,2));fs.writeFileSync(path.join(out,'failures.json'),JSON.stringify(failures,null,2));}
 console.log('AUDIT SUMMARY '+JSON.stringify({screens:manifest.filter(x=>x.kind==='screen').length,failures:failures.length,out}));
 if(process.env.TB_LAYOUT_ASSERT==='1')assert.deepEqual(failures,[],'No confirmed failures');
})().catch(err=>{console.error(err);process.exitCode=1;});
