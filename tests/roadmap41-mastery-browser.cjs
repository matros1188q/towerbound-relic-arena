'use strict';
// Local disposable QA hero; no live account or external network. Award via actual engine stage resolver,
// then inspect and tap the ordinary mobile Progress screen. Never inject journal flags or fake receipts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const engineFilter=process.env.TB_MASTERY_BROWSER||"",heightFilter=process.env.TB_MASTERY_HEIGHT||"";
assert(!engineFilter||["chromium","webkit"].includes(engineFilter),"TB_MASTERY_BROWSER must be chromium or webkit");
assert(!heightFilter||["956","770"].includes(heightFilter),"TB_MASTERY_HEIGHT must be 956 or 770");
const kinds=engineFilter?[engineFilter==="chromium"?chromium:webkit]:[chromium,webkit];
const viewports=[{width:440,height:956},{width:440,height:770}].filter(v=>!heightFilter||String(v.height)===heightFilter);
try{for(const kind of kinds){
 const browser=await kind.launch({headless:true});browser.on("disconnected",()=>console.log("BROWSER DISCONNECTED",kind.name()));try{for(const viewport of viewports){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>console.error("PAGE CRASH",kind.name(),viewport,errors));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const boundedEvaluate=async(label,fn,timeout=20000)=>{let timer;console.log("EVALUATE START",kind.name(),viewport,label);try{const result=await Promise.race([page.evaluate(fn),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Timed out during "+label+" after "+timeout+"ms")),timeout);})]);console.log("EVALUATE OK",kind.name(),viewport,label);return result;}catch(error){console.error("EVALUATE FAILED",kind.name(),viewport,label,{closed:page.isClosed(),connected:browser.isConnected(),errors});throw error;}finally{clearTimeout(timer);}};
 // This is a local mastery fixture, not an auth test. WebKit's delayed signed-out
 // callback can otherwise return the deliberately local QA hero to the roster
 // while the first navigation is being tapped. No real account session is used.
 await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundProgression&&window.TowerboundRework?.getClassMastery);
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,E=qa.engine();qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);const c=E.state.characters[0];c.stats.boss_kills=100;c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;window.TowerboundReworkUI.showMap();});
 const geometry=tab=>page.evaluate(tab=>{
  const n=document.querySelector('#tbGlobalBottomNav'),b=n?.querySelector('[data-nav-tab="'+tab+'"]'),screen=document.querySelector('#tbRpg .tb-v2');
  const box=el=>{if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return{x:r.x,y:r.y,w:r.width,h:r.height,display:s.display,visibility:s.visibility,opacity:s.opacity,pointerEvents:s.pointerEvents}};
  const r=b?.getBoundingClientRect(),points=r?[.5,.6,.7,.78,.88].map(f=>{const x=r.x+r.width/2,y=r.y+r.height*f,hit=document.elementFromPoint(x,y);return{x,y,hit:hit?.id||hit?.className?.baseVal||String(hit?.className||hit?.tagName||''),reachable:!!hit&&b.contains(hit)&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight};}):[];
  return {screen:screen?.dataset.screen,inspect:window.TowerboundReworkUI?.inspect?.()?.screen,inner:[innerWidth,innerHeight],visual:visualViewport?{width:visualViewport.width,height:visualViewport.height,scale:visualViewport.scale,offsetTop:visualViewport.offsetTop}:null,nav:box(n),button:box(b),points,body:document.body.className,cloud:{ready:window.TowerboundCloud?.savesReady,signed:window.TowerboundCloud?.signedIn},lira:box(document.querySelector('.tb-lira-pop:not(.is-hidden)')),overlay:box(document.querySelector('#tbProgressionOverlay:not([hidden])'))};
 },tab);
 const hitControl=selector=>page.evaluate(selector=>{
  for(const el of document.querySelectorAll(selector)){const r=el.getBoundingClientRect(),s=getComputedStyle(el);if(el.disabled||!r.width||!r.height||s.display==="none"||s.visibility==="hidden")continue;
   for(const [fx,fy] of [[.5,.5],[.5,.7],[.3,.5],[.7,.5]]){const x=r.x+r.width*fx,y=r.y+r.height*fy,hit=document.elementFromPoint(x,y);if(x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&hit&&el.contains(hit))return{x,y};}}
  return null;
 },selector);
 const touchReachable=async selector=>{
  const first=await hitControl(selector);if(!first)return false;await page.waitForTimeout(100);const second=await hitControl(selector);
  if(!second||Math.abs(second.x-first.x)>1||Math.abs(second.y-first.y)>1)return false;
  await page.touchscreen.tap(second.x,second.y);return true;
 };
 const dismissLira=async()=>{
  // CSS-visible can still mean completely behind the progression overlay.
  // Never wait on/tap an obscured popup outside the feature under test.
  if(await page.locator('#tbProgressionOverlay:not([hidden])').count())return false;
  return touchReachable('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close');
 };
 const nav=async tab=>{
  try{
   if(tab==="map"&&await page.locator('#tbProgressionOverlay:not([hidden])').count()){
    // The real top-level close/back control returns to the underlying map.
    // The dock is also a fallback if the close control is not reachable.
    if(await touchReachable('#tbProgressionOverlay:not([hidden]) button[data-tbp="close"]')){
     await page.locator('#tbProgressionOverlay:not([hidden])').waitFor({state:'hidden',timeout:6000});
     console.log("PROGRESS BACK",kind.name(),viewport,JSON.stringify(await geometry(tab)));
     await dismissLira();return;
    }
   }else await dismissLira();
   await page.waitForFunction(tab=>{const b=document.querySelector('#tbGlobalBottomNav [data-nav-tab="'+tab+'"]'),host=document.querySelector('#tbRpg .tb-v2');if(!b||host?.dataset.screen!=="map"||b.disabled)return false;const r=b.getBoundingClientRect(),s=getComputedStyle(b);if(!r.width||!r.height||s.display==="none"||s.visibility==="hidden")return false;return [.5,.6,.7,.78,.88].some(f=>{const x=r.x+r.width/2,y=r.y+r.height*f,hit=document.elementFromPoint(x,y);return !!hit&&b.contains(hit)&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight;});},tab,{timeout:12000});
   const first=await geometry(tab);await page.waitForTimeout(100);const second=await geometry(tab);console.log("DOCK READY",kind.name(),viewport,tab,JSON.stringify(second));
   const point=second.points.find(p=>p.reachable&&first.points.some(q=>q.reachable&&Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)<1));assert(point,"dock has no stable reachable touch point");
   await page.touchscreen.tap(point.x,point.y); // real device touch, never JS navigation
   if(tab==="map"){await page.locator('#tbProgressionOverlay:not([hidden])').waitFor({state:'hidden',timeout:6000});await dismissLira();}
  }catch(error){console.error("DOCK FAILED",kind.name(),viewport,tab,JSON.stringify(await geometry(tab)),errors);throw error;}
 };
 const panel=page.locator('#tbProgressionOverlay:not([hidden]) [data-class-mastery]');
 const mastery=()=>page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters.find(x=>x.id===E.state.activeCharacterId)||E.state.characters[0];return E.getClassMastery(c.id);});
 await nav('progress');await page.locator('#tbProgressionOverlay:not([hidden]) [data-progress-view="mastery"]').tap();await panel.waitFor();assert.equal((await mastery()).receipts.length,0);assert.match(await panel.innerText(),/Учёт подтверждённых уникальных побед/);assert.equal(await panel.locator('[data-mastery-rank]').innerText(),'Ученик');
 await nav('map');
 await boundedEvaluate("begin real boss gate",()=>{const E=window.TowerboundRework,c=E.state.characters[0];E.beginStage(c.id,10);E.setExpeditionEncounter(c.id,'boss',true,true);});
 await boundedEvaluate("finish actual boss and receipt",()=>{const E=window.TowerboundRework,c=E.state.characters[0],result=E.finishEnemy(c.id,{targetIndex:0});if(!result.stageComplete)throw Error('real boss gate was not completed');});
 await boundedEvaluate("render map after victory",()=>{window.TowerboundReworkUI.showMap();});
 await boundedEvaluate("persist real save",()=>{window.TowerboundSaveManager.save(window.TowerboundRework.state);});
 const earned=await mastery();assert.deepEqual(earned.receipts,[{id:'normal:10',mode:'normal',stage:10,branch:'poison'}]);assert.equal(earned.rank,'Посвящённый');
 await nav('progress');await page.locator('#tbProgressionOverlay:not([hidden]) [data-progress-view="mastery"]').tap();await panel.waitFor();assert.equal(await panel.locator('[data-mastery-rank]').innerText(),'Посвящённый');assert.equal(await panel.getByRole('progressbar',{name:'Обычная Башня'}).getAttribute('aria-valuenow'),'1');assert.equal(await panel.getByRole('progressbar',{name:'Героическая Башня'}).getAttribute('aria-valuenow'),'0');
 const details=panel.locator('summary');await details.scrollIntoViewIfNeeded();const box=await details.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,'history touch target reachable on phone');await details.tap();assert.equal(await panel.locator('details').getAttribute('open'),'');await panel.getByText('Обычн. · этаж 10').scrollIntoViewIfNeeded();assert.match(await panel.innerText(),/Обычн. · этаж 10/);assert.deepEqual(await panel.locator('button').evaluateAll(nodes=>nodes.map(b=>b.dataset.progressView)),['dashboard'],'only navigation, no claim or economic action');
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundProgression&&window.TowerboundRework?.getClassMastery);assert.deepEqual(await mastery(),earned);await page.evaluate(()=>window.TowerboundReworkUI.showMap());await nav('progress');await page.locator('#tbProgressionOverlay:not([hidden]) [data-progress-view="mastery"]').tap();await panel.waitFor();assert.equal(await panel.locator('[data-mastery-rank]').innerText(),'Посвящённый');assert.deepEqual(errors,[]);
 console.log(kind.name(),viewport,'genuine receipt, touch history, reload OK');await page.close();
 }}finally{await browser.close()}
}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
