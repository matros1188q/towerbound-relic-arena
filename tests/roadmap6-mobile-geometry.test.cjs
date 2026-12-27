'use strict';
// Run from repository tests/ with Playwright available. Read-only browser QA;
// each isolated context blocks all external requests, uses a disposable local hero.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const failures=[];
async function inspect(page,viewport,label,selector,expectDock){
 await page.waitForTimeout(100);
 if(process.env.TB_AUDIT_SCREEN_DIR&&viewport.width===440&&viewport.height===956){fs.mkdirSync(process.env.TB_AUDIT_SCREEN_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.TB_AUDIT_SCREEN_DIR,label.replace(/[^a-z0-9._-]/gi,'_')+'.png')});}
 const data=await page.evaluate(async({selector})=>{
  const shown=el=>{if(!el||el.getBoundingClientRect().height<=0||el.getBoundingClientRect().width<=0||getComputedStyle(el).visibility==='hidden'||getComputedStyle(el).display==='none')return false;
   // WebKit exposes nonzero geometry for some descendants of closed details;
   // they are not rendered/touchable until their summary is opened.
   for(let p=el.parentElement;p;p=p.parentElement)if(p.matches('details:not([open])')&&!p.querySelector(':scope>summary')?.contains(el))return false;
   return true;
  };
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
  const savedScrolls=new Map();
  for(const el of candidates)for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(p.scrollHeight>p.clientHeight+1||p.scrollWidth>p.clientWidth+1)savedScrolls.set(p,{top:p.scrollTop,left:p.scrollLeft});}
  const probes=[];
  for(const el of candidates){
   el.scrollIntoView({block:'end',inline:'nearest',behavior:'instant'});
   // WebKit can align scrollIntoView against the viewport rather than the
   // nested page scrollport. A real user can continue scrolling that region.
   // Try the same scroll movement before classifying a control as blocked.
   let r=el.getBoundingClientRect();
   for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){
    if(p.scrollHeight<=p.clientHeight+1||!['auto','scroll'].includes(getComputedStyle(p).overflowY))continue;
    const pr=p.getBoundingClientRect(),bottom=Math.min(pr.bottom,originalNav?.top??innerHeight);
    if(r.bottom>bottom-6)p.scrollTop+=r.bottom-bottom+6;
    else if(r.top<pr.top+6)p.scrollTop-=pr.top+6-r.top;
    r=el.getBoundingClientRect();
   }
   let x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y),expected=el===hit||!!hit&&el.contains(hit);
   if(!expected){
    // Native WebKit commits scroll offsets asynchronously. Re-check the
    // real painted geometry after its next rendering opportunity.
    await new Promise(resolve=>setTimeout(resolve,80));
    r=el.getBoundingClientRect();x=r.x+r.width/2;y=r.y+r.height/2;hit=document.elementFromPoint(x,y);expected=el===hit||!!hit&&el.contains(hit);
   }
   probes.push({label:(el.getAttribute('aria-label')||el.textContent||el.value||'').trim().slice(0,60),control:elName(el),top:Math.round(r.top*10)/10,bottom:Math.round(r.bottom*10)/10,x:Math.round(x),y:Math.round(y),reachable:expected,inViewport:y>=0&&y<innerHeight&&x>=0&&x<innerWidth,blockedByNav:!!hit?.closest('#tbGlobalBottomNav'),hit:elName(hit)});
  }
  for(const [p,offset] of savedScrolls){p.scrollTop=offset.top;p.scrollLeft=offset.left;}
  await new Promise(resolve=>setTimeout(resolve,80));
  const scrollers=[scope,...scope.querySelectorAll('*')].filter(el=>shown(el)&&el.scrollHeight>el.clientHeight+1&&['auto','scroll','hidden','clip'].includes(getComputedStyle(el).overflowY)).filter(el=>el.clientHeight>50).slice(0,18).map(el=>({name:elName(el),...box(el)}));
  const vp={width:innerWidth,height:innerHeight,visual:window.visualViewport?{width:visualViewport.width,height:visualViewport.height,offsetTop:visualViewport.offsetTop}:null,scrollHeight:document.documentElement.scrollHeight};
  const watermarks=[...scope.querySelectorAll(".tb-hs-block[data-v210-watermark]")].map(e=>Number(getComputedStyle(e,"::before").opacity));
  return{watermarks,viewport:vp,screen:screen?.dataset.screen,screenBox:box(screen),scope:originalScope,nav:originalNav,navButtons:nav?.querySelectorAll('button').length||0,dockHit,controlCount:controls.length,scrollers,probes};
 },{selector});
 console.log('GEOMETRY '+JSON.stringify({viewport,label,selector,expectDock,...data}));
 if(label==="profile.stats"&&(data.watermarks||[]).some(opacity=>opacity>.2))failures.push({viewport,label,problem:"opaque watermark obstructs stats",watermarks:data.watermarks});
 if(data.missing)failures.push({viewport,label,problem:'Expected rendered screen not found',missing:data.missing});
 if(expectDock===true){
  if(!data.nav||data.navButtons!==6)failures.push({viewport,label,problem:'six-control dock missing'});
  else if(Math.abs(data.nav.height-Math.max(110,Math.min(viewport.width/3,253)))>1)failures.push({viewport,label,problem:'dock art dimensions changed',height:data.nav.height});
 }else if(expectDock===false&&data.nav)failures.push({viewport,label,problem:'dock visible in full-screen mode'});
 for(const t of data.dockHit||[])if(expectDock&&t.points.every(p=>!p.reachable))failures.push({viewport,label,problem:'all visible dock tap points intercepted',dock:t});
 for(const p of data.probes||[]){
  if(p.blockedByNav)failures.push({viewport,label,problem:'scrollable control still intercepted by dock',probe:p});
  const target=(label==='profile.talents'&&p.control.includes('tb-tn-buy'))||
    (label==='account'&&(p.control.includes('tb-account-notifications')||p.control.includes('tb-account-character-select')||p.control==='INPUT'))||
    (label==='progress'&&p.label.includes('Награды, престиж и сервисы'))||
    (label==='shop'&&p.label==='КУПИТЬ');
  if(target&&!p.reachable)failures.push({viewport,label,problem:'verified target still unreachable after scrolling',probe:p});
 }
 if(data.nav&&data.scope&&['profile.talents','account','shop'].includes(label)){
  // The approved profile sheet extends only its padded background underneath
  // the transparent dock edge. Keep every scrollable control above the dock,
  // and ensure even the final interactive content has an actual end reserve.
  const interactiveBottom=data.scope.bottom-(label==='profile.talents'?parseFloat(data.scope.paddingBottom||'0'):0);
  if(interactiveBottom>data.nav.top+1)
   failures.push({viewport,label,problem:'scrollport content exceeds dock boundary',interactiveBottom,dockTop:data.nav.top});
 }
 if(data.nav&&data.scope&&label==='progress'){
   const contentBottom=data.scope.bottom-parseFloat(data.scope.paddingBottom||'0');
   if(contentBottom>data.nav.top+1)failures.push({viewport,label,problem:'progress scrollport reserve less than real dock',contentBottom,dockTop:data.nav.top});
 }
 if(data.nav&&data.scope&&label==='home'){
   const overlap=Math.max(35,Math.min(viewport.width*.11,52));
   if(Math.abs(data.scope.bottom-data.nav.top-overlap)>2)failures.push({viewport,label,problem:'map transparent overlap changed'});
 }
}
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,d)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'}).end(d))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try {
  const name=process.env.TB_BROWSER||'chromium';
  browser=await pw[name].launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(name==='chromium'?{args:['--no-sandbox']}:{} )});
  for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundSocial);
   await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Mobile QA','assassin');window.TowerboundBalanceQA.prepareSpecialization('poison',10);window.TowerboundReworkUI.showMap()});
   await page.waitForTimeout(800);
   await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
   const trustedTap=async(locator,fraction=.5)=>{
    await locator.waitFor({state:'visible',timeout:10000});
    await locator.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));await page.waitForTimeout(100);
    const p=await locator.evaluate((el,f)=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height*f;return{x,y,hit:el.contains(document.elementFromPoint(x,y))};},fraction);
    assert.ok(p.hit,'touch point must hit the intended button');
    await page.touchscreen.tap(p.x,p.y);
   };
   const nav=async(tab)=>trustedTap(page.locator('#tbGlobalBottomNav [data-nav-tab="'+tab+'"]'),.78);
   const attempt=async(label,action)=>{try{await action()}catch(e){const failure={viewport,label,problem:'navigation/fixture failure',error:String(e).slice(0,500)};failures.push(failure);console.log('NAV '+JSON.stringify(failure));}};
   await attempt('home',async()=>inspect(page,viewport,'home','#tbRpg .tb-v2[data-screen=map]',true));
   await attempt('profile',async()=>{await nav('profile');await page.locator('.tb-hero-sheet').waitFor({timeout:10000});await inspect(page,viewport,'profile.stats','#tbRpg .tb-v2[data-screen=profile]',true);const summary=page.locator('.tb-sheet-more>summary');if(await summary.isVisible()){await trustedTap(summary);await page.locator('.tb-sheet-more[open]').waitFor({timeout:10000});await inspect(page,viewport,'profile.stats.specialization','#tbRpg .tb-v2[data-screen=profile]',true);}});
   for(const tab of ['talents','gear','craft','skills','extra'])await attempt('profile.'+tab,async()=>{await trustedTap(page.locator('.tb-sheet-tabs button[data-tab="'+tab+'"]'));await inspect(page,viewport,'profile.'+tab,'#tbRpg .tb-v2[data-screen=profile]',true)});
   await attempt('progress',async()=>{await nav('progress');await inspect(page,viewport,'progress','#tbProgressionOverlay:not([hidden]) .tbp-modal',true)});
   await attempt('community',async()=>{await nav('community');for(const tab of ['home','duels','guild','pass','leaderboard','endgame','tower']){await page.evaluate(t=>window.TowerboundSocial.openTab(t),tab);await page.waitForFunction(t=>document.querySelector('#socPanel')?.dataset.tab===t,tab);await inspect(page,viewport,'community.'+tab,'#socPanel .soc-window main',true);}});
   await attempt('shop',async()=>{await nav('shop');await inspect(page,viewport,'shop','#tbRpg .tb-shop-overlay',true)});
   await attempt('account',async()=>{await nav('account');await inspect(page,viewport,'account','#tbRpg .tb-v2[data-screen=profile]',true);const diagnostic=page.locator('.tb-aaa-beta-panel>summary');if(await diagnostic.isVisible()){await trustedTap(diagnostic);await page.locator('.tb-aaa-beta-panel[open]').waitFor({timeout:10000});await page.waitForTimeout(500);await inspect(page,viewport,'account.diagnostics','#tbRpg .tb-v2[data-screen=profile]',true);}});
   await attempt('battle',async()=>{await nav('map');await page.evaluate(()=>{window.TowerboundRework.state.characters[0].run.active=true;window.TowerboundBalanceQA.startStage(1)});await page.locator('.new-battle-wrap').waitFor({timeout:10000});await inspect(page,viewport,'battle','.new-battle-wrap',false);await inspect(page,viewport,'battle.hand','#cardHand',false);});
   if(process.env.TB_LAYOUT_CAPTURE)await page.screenshot({path:process.env.TB_LAYOUT_CAPTURE+'-'+viewport.width+'x'+viewport.height+'.png'});
   await page.close();
  }
 }finally{await browser?.close();server.close()}
 console.log('DISCOVERY SUMMARY '+JSON.stringify(failures));
 if(process.env.TB_LAYOUT_DISCOVERY!=='1')assert.deepEqual(failures,[],'No verified blocked controls, dock geometry regressions or missing required screens');
})().catch(err=>{console.error(err);process.exitCode=1;});
