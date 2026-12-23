'use strict';
// Phase2 reusable native journey harness. Real rendered production page,
// isolated local test hero only. No external network or production user data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {startClip}=require('./visual210-native-capture.cjs');
const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const LOCAL_CLOUD='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const VIEWPORTS=[{width:440,height:956},{width:440,height:770},{width:375,height:812}];
async function serverFor(root,intercept){
 const server=http.createServer(async(req,res)=>{try{
  const u=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  const custom=intercept&&await intercept({url:u,file,root,req});if(custom!=null)return res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(custom);
  fs.readFile(file,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(b));
 }catch(e){res.writeHead(500).end(String(e.message));}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,url:'http://127.0.0.1:'+server.address().port};
}
function stableProbe(el,vertical=.5){
 const r=el.getBoundingClientRect(),s=getComputedStyle(el),visible=r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.12;
 const rv={rect:[r.x,r.y,r.width,r.height],display:s.display,visibility:s.visibility,opacity:s.opacity,pointers:s.pointerEvents,disabled:!!el.disabled,hit:null,point:null,viewport:[innerWidth,innerHeight]};
 // The original floating dock deliberately has pointer-events:none on
 // the decorative parent and pointer-events:auto on its real descendants.
 // CSS parent style alone is not actionability: require the actual hit target
 // to be contained by this enabled control, then stable native coordinates.
 if(!visible||el.disabled||el.getAttribute('aria-disabled')==='true')return rv;
 for(const fy of [vertical,.5,.35,.65,.78,.88])for(const fx of [.5,.35,.65]){
  const x=r.x+r.width*fx,y=r.y+r.height*fy;if(x<=1||x>=innerWidth-1||y<=1||y>=innerHeight-1)continue;
  const h=document.elementFromPoint(x,y);rv.hit=String(h?.id||h?.className?.baseVal||h?.className||h?.tagName||'');if(h&&(h===el||el.contains(h))){rv.point={x,y};return rv;}
 }return rv;
}
async function pointFor(page,selector,{index=0,scroll=true,vertical=.5,timeout=7000}={}){
 const loc=page.locator(selector).filter({visible:true}).nth(index);
 await loc.waitFor({state:'visible',timeout});
 if(scroll){
  // Native scrollIntoView does not require an endlessly animated target
  // (Lira orb, glow, moving card) to become Playwright's static action target.
  // If already genuinely reachable, avoid unnecessary scroll; otherwise center
  // it in the actual scrollport, then the same stable two-hit probe applies.
  const initial=await loc.evaluate(stableProbe,vertical);
  if(!initial.point)await loc.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
 }
 const until=Date.now()+timeout;let a=null,b=null;
 while(Date.now()<until){
  a=await loc.evaluate(stableProbe,vertical).catch(()=>null);
  if(a?.point){await page.waitForTimeout(40);b=await loc.evaluate(stableProbe,vertical).catch(()=>null);if(b?.point&&Math.hypot(a.point.x-b.point.x,a.point.y-b.point.y)<=2)return {point:b.point,probe:b,loc};}
  await page.waitForTimeout(50);
 }
 throw Error('Real touch unreachable '+selector+' '+JSON.stringify({first:a,last:b}));
}
async function realTouch(page,selector,opts){const {point}=await pointFor(page,selector,opts);await page.touchscreen.tap(point.x,point.y);}
async function dismissOrdinary(page){
 // Explicit call by fixture. Never auto-close Lira when Lira is the subject.
 for(let i=0;i<8;i++){
  const p=await page.evaluate(()=>{for(const b of document.querySelectorAll('.tb-polish-backdrop.tb-levelup-burst button,[data-level-up-continue],.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close')){const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(r.width&&r.height&&b.contains(document.elementFromPoint(x,y)))return{x,y}}return null});
  if(!p)return;await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(120);
 }
 throw Error('ordinary overlay could not be dismissed by actual control');
}
async function realDock(page,tab){await dismissOrdinary(page);await realTouch(page,'#tbGlobalBottomNav [data-nav-tab="'+tab+'"]',{scroll:false,vertical:.78});}
async function localHero(page,{classId='assassin',branch='bleed',level=10,name='Визуал QA',deck=true}={}){
 return page.evaluate(({classId,branch,level,name,deck})=>{const q=window.TowerboundBalanceQA,hero=q.createCharacter(name,classId);if(branch)q.prepareSpecialization(branch,level);const e=q.engine(),c=e.state.characters[0];
 if(deck){const cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'visual210-p2-fixture',equipped:'',list:[{id:'visual210-p2-fixture',name:'Проверочная колода',icon:0,cards}]};e.selectSavedDeck(c.id,'visual210-p2-fixture');}
 window.TowerboundSaveManager.save(e.state);window.TowerboundReworkUI.showMap();return {hero,classId:c.classId,branch:c.branch};},{classId,branch,level,name,deck});
}
async function setupPage(page,{url,seed,cloudBody=LOCAL_CLOUD,routes,init,ready}={}){
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:cloudBody}));
 if(routes)await routes(page,url);
 // Deterministic QA entropy only; never install in production page script.
 await page.addInitScript(seed=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');if(seed){let n=seed>>>0;Math.random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};}},seed);
 if(init)await init(page);
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCloud?.signedIn&&window.TowerboundCloud?.savesReady);
 await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
 if(ready)await ready(page);
}
function captureApi(page,{engine,viewport,motion,domain,out,evidence}){
 const captures=[],identity=viewport.width+'x'+viewport.height+'-'+motion;
 const screenshot=async(label,{selector,alternate=false,animations='allow'}={})=>{
  if(!out||engine!=='chromium'||(!evidence&&!alternate))return;
  const file=(alternate?identity+'-':'')+label+'.png';fs.mkdirSync(out,{recursive:true});
  let target=null;
  if(selector){const l=page.locator(selector).filter({visible:true}).first();await l.waitFor({state:'visible'});await l.evaluate(async e=>{const r=e.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth){e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);}});target=await l.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {rect:[r.x,r.y,r.width,r.height],opacity:s.opacity,animation:s.animationName,transform:s.transform};});assert.ok(target.rect[2]>0&&target.rect[3]>0,'actual capture target '+selector);}
  await page.screenshot({path:path.join(out,file),animations,timeout:10000});captures.push({file,domain,engine,viewport,motion,selector:selector||null,target});
  fs.writeFileSync(path.join(out,'captures-'+identity+'.json'),JSON.stringify(captures,null,2));console.log('P2_NATIVE_SHOT',domain,file,selector||'screen');
 };
 const clip=async(label,opts={})=>startClip(page,out,label,{enabled:evidence&&motion==='no-preference'&&engine==='chromium',tail:opts.tail??700});
 return {screenshot,clip,captures,evidence};
}
function casesFromEnv({includeReduced=true}={}){
 const h=process.env.TB_NATIVE_HEIGHT||'',motion=process.env.TB_MOTION||'all';
 assert.ok(!h||VIEWPORTS.some(v=>String(v.height)===h),'invalid TB_NATIVE_HEIGHT');
 assert.ok(['all','normal','reduce'].includes(motion),'invalid TB_MOTION');
 const v=VIEWPORTS.filter(v=>!h||String(v.height)===h),out=[];
 for(const viewport of v){if(motion!=='reduce')out.push({viewport,motion:'no-preference'});if(includeReduced&&motion!=='normal')out.push({viewport,motion:'reduce'});}
 return out;
}
// Convenience runner with independent process for each viewport and mode. Use
// one domain fixture per scene; never reuse GPU-heavy WebKit contexts.
async function runNative({domain,fixture,root=path.resolve(process.env.TB_ROOT||process.cwd()),seed=2102026,cloudBody,intercept,routes,init,ready,cases=casesFromEnv()}){
 assert.ok(domain&&typeof fixture==='function');const pw=require(require.resolve('playwright',{paths:[root,process.cwd(),__dirname]}));
 const browserName=process.env.TB_BROWSER||'chromium';assert.ok(['chromium','webkit'].includes(browserName));const kind=pw[browserName],{server,url}=await serverFor(root,intercept),failures=[];
 try{for(const {viewport,motion} of cases){
  let browser,page,closing=false,crash=false,phase='boot';const errors=[];
  try{
   browser=await kind.launch({headless:true,...(browserName==='chromium'?{args:['--no-sandbox']}: {})});
   browser.on('disconnected',()=>{if(!closing)console.error('P2_BROWSER_DISCONNECTED',domain,browserName,viewport,motion,phase);});
   page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:motion,serviceWorkers:'block'});
   page.on('crash',()=>{crash=true;console.error('P2_PAGE_CRASH',domain,browserName,viewport,motion,phase,JSON.stringify(errors))});page.on('pageerror',e=>errors.push(e.message));
   await setupPage(page,{url,seed,cloudBody,routes,init,ready});
   const evidence=process.env.TB_EVIDENCE==='1'&&browserName==='chromium'&&viewport.width===440&&viewport.height===956&&motion==='no-preference';
   const evidenceApi=captureApi(page,{engine:browserName,viewport,motion,domain,out:process.env.TB_CAPTURE,evidence});
   const api={page,viewport,motion,browserName,domain,seed,...evidenceApi,phase(name){phase=name;console.log('P2_PHASE',domain,browserName,viewport,motion,name)},tap:(s,o)=>realTouch(page,s,o),point:(s,o)=>pointFor(page,s,o),dismiss:()=>dismissOrdinary(page),dock:t=>realDock(page,t),hero:o=>localHero(page,o),assertNoErrors:()=>assert.deepEqual(errors,[])};
   await fixture(api);assert.deepEqual(errors,[]);console.log('P2_NATIVE_PASS',domain,browserName,viewport,motion);
  }catch(e){failures.push({viewport,motion,phase,crash,error:String(e),errors});console.error('P2_NATIVE_FAILURE',domain,browserName,JSON.stringify(failures.at(-1)));if(page&&!crash&&browserName==='chromium'&&process.env.TB_CAPTURE){const dir=process.env.TB_CAPTURE;fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,'failure-'+viewport.width+'x'+viewport.height+'-'+motion+'.png'),timeout:6000}).catch(()=>{});}}
  finally{closing=true;await page?.close().catch(()=>{});await browser?.close().catch(()=>{});}
 }}finally{server.close();}
 assert.deepEqual(failures,[],'strict native '+domain+' cases must pass');
}
module.exports={LOCAL_CLOUD,VIEWPORTS,serverFor,stableProbe,pointFor,realTouch,dismissOrdinary,realDock,localHero,setupPage,captureApi,casesFromEnv,runNative};
