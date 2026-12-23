'use strict';
// Visual210 map-only fixture, actual home/expedition actions; no live account.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||process.cwd(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b))});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;let browser;
try{browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})});
for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.__TB_AUDIT_LOCAL_CLOUD&&window.TowerboundCloud?.signedIn&&window.TowerboundCloud?.savesReady);
 // The fake cloud must deliver the same auth transition as production. Otherwise
 // on a slow load the initial login gate may render before the fixture script.
 await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
 const dismiss=async()=>{for(let i=0;i<8;i++){const point=await page.evaluate(()=>{for(const b of document.querySelectorAll('.tb-polish-backdrop.tb-levelup-burst button,[data-level-up-continue],.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close')){const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(r.width&&r.height&&b.contains(document.elementFromPoint(x,y)))return{x,y}}return null});if(!point)return;await page.touchscreen.tap(point.x,point.y);await page.waitForTimeout(100)}};
 const tap=async(sel)=>{await dismiss();const l=page.locator(sel).filter({visible:true}).first();await l.waitFor({state:'visible',timeout:6000});await l.scrollIntoViewIfNeeded();try{await l.tap({timeout:4000})}catch(err){await dismiss();await l.tap({timeout:4000})}};
 const box=async(sel)=>{const b=await page.locator(sel).first().boundingBox();assert.ok(b,sel+' missing');return b};
 const hit=async(sel)=>page.locator(sel).first().evaluate(e=>{e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
 const screenshot=async(name)=>{if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_CAPTURE,viewport.width+'x'+viewport.height+'-'+name+'.png'),animations:'disabled'})}};
 const cta='.tb-character-select-shell button[data-action="new"]';
 const diagnostic=()=>page.evaluate(()=>{const shell=document.querySelector('.tb-character-select-shell'),host=document.querySelector('#tbRpg .tb-v2');return {screen:host?.dataset.screen,cloudStub:!!window.__TB_AUDIT_LOCAL_CLOUD,signedIn:!!window.TowerboundCloud?.signedIn,savesReady:!!window.TowerboundCloud?.savesReady,localHeroCount:window.TowerboundRework?.state?.characters?.length,rootText:document.querySelector('#tbRpg')?.textContent?.trim().slice(0,320),shellHtml:shell?.outerHTML?.slice(0,1400),buttons:[...document.querySelectorAll('.tb-character-select-shell button')].map(b=>({text:b.textContent?.trim().slice(0,100),action:b.dataset.action,cls:b.className,visible:b.getBoundingClientRect().width>0}))}});
 try{await page.locator(cta).filter({visible:true}).first().waitFor({state:'visible',timeout:12000})}catch(err){console.error('ROSTER START FAILED',viewport,JSON.stringify(await diagnostic()),errors);throw err}
 const actualCta=page.locator(cta).filter({visible:true}).first(),actualPanel=actualCta.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," tb-empty ")][1]');
 const a=await actualPanel.boundingBox(),b=await box('.tb-character-select-shell'),c=await actualCta.boundingBox();
 assert.ok(a&&c,'empty roster panel and actual visible CTA must both be present: '+JSON.stringify(await diagnostic()));
 assert.ok(a.width>=b.width*.7,'empty roster panel must occupy screen rather than one old grid column');assert.ok(Math.abs((a.x+a.width/2)-(b.x+b.width/2))<=3,'empty roster panel centered');assert.ok(c.height>=44&&c.width>=a.width*.7,'large readable create CTA');assert.ok(await actualCta.evaluate(e=>{e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));await screenshot('roster.empty');await tap(cta);
 const dialog='.tb-forge-dialog',name=dialog+' #name',gender=dialog+' [data-creation-gender="female"]';
 for(const s of [name,gender,dialog+' [data-action="confirm-create"]'])assert.ok((await box(s)).height>=44,s+' readable hit target');
 await screenshot('creation.male');await tap(gender);assert.equal(await page.locator(gender).getAttribute('aria-pressed'),'true');assert.match(await page.locator('.tb-forge-hero').getAttribute('src'),/female/);await screenshot('creation.female');await tap(dialog+' [data-action="close"]');
 // Create a genuine disposable engine hero, then select a legal saved deck
 // through the actual API so the standard Start route is available.
 await page.evaluate(()=>{const q=window.TowerboundBalanceQA;q.createCharacter('Артур','assassin');q.prepareSpecialization('poison',10);const e=q.engine(),c=e.state.characters[0],cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'audit-starter',equipped:'',list:[{id:'audit-starter',name:'Проверочная колода',icon:0,cards}]};e.selectSavedDeck(c.id,'audit-starter');window.TowerboundSaveManager.save(e.state);window.TowerboundReworkUI.showMap()});
 await page.waitForTimeout(400);await dismiss();const nav=page.locator('#tbGlobalBottomNav');assert.equal(await nav.locator('button[data-nav-tab]').count(),6);
 assert.ok(Math.abs((await nav.boundingBox()).height-Math.max(110,Math.min(viewport.width/3,253)))<=1,'unchanged dock height');
 await page.locator('.tb210-home-layer').waitFor({state:'attached'});
 const home=await page.locator('.tb210-home-layer').evaluate(e=>({children:e.childElementCount,pointers:getComputedStyle(e).pointerEvents,cloud:getComputedStyle(e.querySelector('.is-far')).animationName,light:getComputedStyle(e.querySelector('.tb210-window-light')).animationName,art:getComputedStyle(e.parentElement.querySelector('.tb-home-scene-art')).animationName}));
 assert.deepEqual(home,{children:3,pointers:'none',cloud:'tb210-cloud-far',light:'tb210-lanterns',art:'tb210-slow-tower'});
 await screenshot('home-visual210');
 // Existing Lira aura pulses at scale .96–1.08; keep the exact 44px layout
 // and offset, assert hit-reachable center and only that intentional 42–48px rect.
 const utilitySize=await page.evaluate(()=>[...document.querySelectorAll('.tb-chat-orb,.tb-lira-orb')].filter(e=>getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect(),css=getComputedStyle(e),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{cls:e.className,w:r.width,h:r.height,bottom:innerHeight-r.bottom,layoutW:parseFloat(css.width),layoutH:parseFloat(css.height),layoutBottom:parseFloat(css.bottom),hit:!!at&&e.contains(at)}}));assert.ok(utilitySize.length>0&&utilitySize.every(e=>Math.abs(e.layoutW-44)<=.5&&Math.abs(e.layoutH-44)<=.5&&Math.abs(e.layoutBottom-(viewport.width/3*.7+1))<=1&&e.w>=42&&e.h>=42&&e.w<=48&&e.h<=48&&Math.abs(e.bottom-(viewport.width/3*.7+1))<=3&&e.hit),'home utility launchers use visual size and transparent dock boundary: '+JSON.stringify(utilitySize));await screenshot('home');
 const all='.tb-home-prestart [data-action="tower-map-focus"]';assert.equal(await page.locator(all).count(),1,'floor map reachable outside optional details');assert.ok(await hit(all));await tap(all);await page.locator('.tb-tower-map-overlay').waitFor();
 const sealed=await page.locator('.tb-tower-floor-node:disabled:not(.is-cleared)').first().evaluate(e=>({disabled:e.disabled,seal:getComputedStyle(e,'::after').backgroundImage}));
 assert.ok(sealed.disabled&&sealed.seal.includes('seal-locked.svg'));await screenshot('all-floors');await tap('.tb-tower-map-overlay [data-action="tower-map-close"]');
 await tap('.tb-home-start-button');await page.locator('.tb-expedition-book').waitFor();await dismiss();assert.ok(!(await nav.isVisible()),'dock hidden on fullscreen map');
 assert.ok(Math.abs((await box('.tb-expedition-book')).height-viewport.height)<=2,'no obsolete 76px bottom reserve');
 const footer=await page.locator('.tb-expedition-footer').evaluate(e=>{const a=e.querySelector('.tb-expedition-progress-copy'),b=e.querySelector('.tb-expedition-boss-copy'),f=e.getBoundingClientRect(),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();return{progress:a.textContent,boss:b.textContent,maskBefore:getComputedStyle(e,'::before').content,maskAfter:getComputedStyle(e,'::after').content,liveCopyLayers:[getComputedStyle(a).zIndex,getComputedStyle(b).zIndex],footerBottom:f.bottom,labelLeft:ar.left,labelRight:br.right,orbs:[...document.querySelectorAll('.tb-chat-orb,.tb-lira-orb')].filter(e=>getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect(),css=getComputedStyle(e),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{width:r.width,height:r.height,bottom:innerHeight-r.bottom,top:r.top,cls:e.className,layoutW:parseFloat(css.width),layoutH:parseFloat(css.height),layoutBottom:parseFloat(css.bottom),hit:!!at&&e.contains(at)}})}});
 assert.match(footer.progress,/^Открыто: \d+ \/ \d+ событий$/);assert.ok(footer.boss.trim().length>0);assert.equal(footer.maskBefore,'""');assert.equal(footer.maskAfter,'""');assert.ok(footer.liveCopyLayers.every(v=>Number(v)>=2));assert.ok(footer.orbs.every(e=>Math.abs(e.layoutW-44)<=.5&&Math.abs(e.layoutH-44)<=.5&&Math.abs(e.layoutBottom-5)<=1&&e.width>=42&&e.height>=42&&e.width<=48&&e.height<=48&&Math.abs(e.bottom-5)<=3&&e.hit),'expedition utilities float at footer edges: '+JSON.stringify(footer)); 
 const available=page.locator('.tb-expedition-node.is-available:not([disabled])');assert.ok(await available.count()>0,'real available nodes');
 const hits=await available.evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {id:e.dataset.expeditionNode,reachable:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}}));assert.ok(hits.every(x=>x.reachable),'all available map nodes reachable: '+JSON.stringify(hits));
 await screenshot('expedition');assert.ok(await hit('.tb-expedition-back'));await tap('.tb-expedition-back');
 // Deterministically select a real seed with a swift passage. Fixture alone
 // changes the disposable run attempt; application resolves real route and fog.
 await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0],run=c.run,API=window.TowerboundExpeditionMap,stage=Number(run.expeditionMap.stage);for(let attempt=100;attempt<200;attempt++){const seed=String(c.id)+":"+stage+":"+String(run.id||"run")+":attempt:"+attempt,map=API.createMap(stage,seed,{attempt,bossEvery:10});if(API.availableNodes(map).some(n=>n.type==='passage'&&n.routeId==='swift')){run.expeditionMapAttempts[String(stage)]=attempt;run.expeditionMap=map;return;}}throw Error('No passage seed');});
 await tap('.tb-home-start-button');await page.locator('.tb210-map-layer').waitFor({state:'attached'});
 const before=await page.locator('.tb-expedition-fog').evaluate(e=>parseFloat(e.style.top));
 await tap('.tb-expedition-node.is-available.is-passage[data-route="swift"]');
 await page.waitForFunction(()=>document.querySelector('.tb-expedition-graph[data-tb210-reveal]'));
 const reveal=await page.locator('.tb-expedition-graph').evaluate(g=>({top:parseFloat(g.querySelector('.tb-expedition-fog').style.top),scale:parseFloat(g.style.getPropertyValue('--tb210-fog-scale')),marked:g.querySelectorAll('[data-tb210-revealed]').length}));
 assert.ok(reveal.top>before&&reveal.scale>1&&reveal.marked>0,'actual passage reveals new route, not invented nodes '+JSON.stringify(reveal));
 await screenshot('expedition-reveal');
 // Open a later genuine stage in a test hero after clearing fixture stage
 // state. Main game uses actual Start and floor/biome data.
 await tap('.tb-expedition-back');
 await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0];c.progress.highestEver=50;c.progress.currentStage=51;c.run.stage=null;c.run.expeditionMap=null;window.TowerboundReworkUI.showMap();});
 await tap('.tb-home-prestart [data-action="tower-map-focus"]');
 await tap('.tb-tower-map-overlay [data-stage="51"]');await page.waitForFunction(()=>document.querySelector('.tb-expedition-graph[data-tb210-floor-enter][data-biome="2"]'));
 const next=await page.locator('.tb-expedition-graph').evaluate(g=>({color:getComputedStyle(g).getPropertyValue('--tb210-tint').trim(),camera:getComputedStyle(g.querySelector(':scope>svg>image')).animationName}));
 assert.equal(next.camera,'tb210-floor-camera');assert.notEqual(next.color,v.tint);
 await screenshot('expedition-floor51');await tap('.tb-expedition-back');
 assert.deepEqual(errors,[]);await page.close();console.log(viewport,'roster centered, real touch creation, map accessible, unchanged dock, fullscreen expedition');
}
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
