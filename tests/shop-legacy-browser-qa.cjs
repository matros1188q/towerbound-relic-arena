'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit}=require('playwright');
const origin='http://towerbound-shop-local.test',root=process.cwd();
const initial=process.env.TB_BASELINE_UI;
const optionalBaseline=initial&&fs.existsSync(initial)?fs.readFileSync(initial,'utf8'):null;
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({kind:"online"})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
(async()=>{
 const matrix=process.env.TB_NATIVE_ONLY==='1'?[{label:'legacy-native',drop:false}]:process.env.TB_BLOCKED==='1'?[{label:'blocked-routing',drop:false}]:process.env.TB_DROP_ONLY==='1'?[{label:'patched-no-compat-click',drop:true}]:[{label:'patched-native',drop:false},{label:'patched-no-compat-click',drop:true}];
 if(optionalBaseline)matrix.unshift({label:'baseline-native',drop:false,old:true});
 for(const entry of matrix){
  const dimsList=entry.old?[{width:440,height:748}]:[{width:440,height:748},{width:440,height:770},{width:375,height:812}];
  for(const dims of dimsList.filter(d=>!process.env.TB_VIEWPORT||d.width+'x'+d.height===process.env.TB_VIEWPORT)){
  const browser=await webkit.launch({headless:true});
  try{const page=await browser.newPage({viewport:dims,hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'no-preference'});const errors=[],events=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().startsWith('SHOP-EVENT'))events.push(m.text());});
  await page.addInitScript(({drop,blocked})=>{if(blocked)for(const type of ["pointerup","click"])document.addEventListener(type,e=>{if(e.isTrusted&&e.target.closest?.(".tb-shop-overlay")){console.log("SHOP-EVENT BLOCKED "+type);e.stopImmediatePropagation();}},true);window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');if(drop)window.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest?.('.tb-shop-overlay')){console.log('SHOP-EVENT LOST NATIVE CLICK');e.stopImmediatePropagation();e.preventDefault();}},true);for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])document.addEventListener(type,e=>{if(e.target.closest?.('.tb-shop-overlay,#tbGlobalBottomNav,.tb-lira-pop'))console.log('SHOP-EVENT '+type+' '+String(e.target.className)+' '+String(e.target.dataset.shopTab||e.target.dataset.shopCurrency||e.target.dataset.shopBuy||e.target.dataset.action||''));},true);},{drop:entry.drop,blocked:process.env.TB_BLOCKED==="1"});
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/towerbound-cloud.js')return r.fulfill({contentType:'application/javascript',body:cloud});if(entry.old&&u.pathname==='/rpg-rework-ui.js')return r.fulfill({contentType:'application/javascript',body:optionalBaseline});const f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));try{if(fs.statSync(f).isFile())return r.fulfill({path:f});}catch{}if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"/>'});return r.fulfill({status:404,body:''});});
  await page.goto(origin+'/?shopdiag=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundReworkUI&&window.TowerboundBalanceQA,null,{timeout:15000});
  await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
  await page.evaluate(()=>{const q=window.TowerboundBalanceQA;q.createCharacter('Shop QA','assassin');q.prepareSpecialization('poison',10);const e=q.engine();e.state.characters[0].silver=136370;e.state.account.diamonds=1000;window.TowerboundReworkUI.showMap();});
  const probes=[];
  const tap=async(sel)=>{let l=page.locator(sel).filter({visible:true}).first();await l.waitFor({timeout:4000});await l.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));await page.waitForTimeout(140);let v=await l.evaluate(e=>{let r=e.getBoundingClientRect();for(const f of [.5,.6,.7,.78,.88]){const x=r.x+r.width/2,y=r.y+r.height*f,p=document.elementFromPoint(x,y);if(e.contains(p))return{x,y,hit:true}}const x=r.x+r.width/2,y=r.y+r.height/2,p=document.elementFromPoint(x,y);return{x,y,hit:false,stack:document.elementsFromPoint(x,y).slice(0,6).map(n=>({tag:n.tagName,cls:String(n.className),id:n.id,pe:getComputedStyle(n).pointerEvents}))};});probes.push({sel,...v});assert(v.hit,JSON.stringify(v));await page.touchscreen.tap(v.x,v.y);await page.waitForTimeout(300);if(sel.includes("diamond"))console.log("VIP DIAG",await page.locator("pre").allTextContents());};
  const lira='.tb-lira-pop:not(.is-hidden):not([aria-hidden="true"]) .tb-lira-close';
  try{
    await page.waitForTimeout(500);
    if(await page.locator(lira).isVisible())await tap(lira);
    if(await page.locator('.tb-lira-orb').isVisible()){await tap('.tb-lira-orb');if(await page.locator(lira).isVisible())await tap(lira);}
    await tap('#tbGlobalBottomNav [data-nav-tab=shop]');
    assert.equal(await page.locator('.tb-shop-overlay .tb-shop-cat:disabled').count(),2,'unimplemented events/exchange remain disabled');
    for(const tab of ['xp','drop','forge','trip','all']){await tap('.tb-shop-overlay [data-shop-tab='+tab+']');assert.equal(await page.locator('.tb-shop-overlay [data-shop-tab='+tab+']').getAttribute('aria-selected'),'true',tab+' filter selected')}
    await page.evaluate(()=>{const e=window.TowerboundBalanceQA.engine();delete e.state.account.familiarChest;e.state.characters[0].towerTrail={version:1,familiar:'wolf',nemesis:null,trophies:[],nemesisHistory:[],nemesisKills:0};});
    assert.equal(await page.evaluate(()=>Object.hasOwn(window.TowerboundBalanceQA.engine().state.account,"familiarChest")),false,"legacy collection absent immediately before actual native VIP tap");
    const walletBefore=await page.evaluate(()=>{const e=window.TowerboundBalanceQA.engine();return [e.state.account.diamonds,e.state.characters[0].silver]});
    await tap('.tb-shop-overlay [data-shop-currency=diamond]');assert(await page.locator('.tb-shop-overlay [data-shop-currency=diamond]').evaluate(el=>el.classList.contains('is-active')));
    assert.deepEqual(await page.evaluate(()=>{const e=window.TowerboundBalanceQA.engine();return [e.state.account.diamonds,e.state.characters[0].silver]}),walletBefore,'viewing VIP never changes wallet');
    assert.deepEqual(await page.evaluate(()=>window.TowerboundBalanceQA.engine().state.account.familiarChest.owned),['wolf'],'legacy selected familiar preserved');
    if(await page.locator('.tb-approved-familiar-disclosure > summary').isVisible()){
      await tap('.tb-approved-familiar-disclosure > summary');
      assert(await page.locator('.tb-approved-familiar-disclosure').evaluate(el=>el.open));
      await tap('.tb-approved-familiar-disclosure > summary');
      assert(!await page.locator('.tb-approved-familiar-disclosure').evaluate(el=>el.open));
    }
    await tap('.tb-shop-overlay [data-shop-currency=silver]');
    await tap('.tb-shop-overlay [data-shop-tab=heal]');
    const before=await page.evaluate(()=>window.TowerboundBalanceQA.engine().state.characters[0].silver);
    await tap('.tb-shop-overlay [data-shop-buy=heal_10]');assert.equal(await page.evaluate(()=>window.TowerboundBalanceQA.engine().state.characters[0].silver),before-20,'one valid local silver transaction');
    await tap('.tb-shop-overlay [data-shop-close]');assert.equal(await page.locator('.tb-shop-overlay').count(),0);
    console.log('DIAG',await page.locator('pre').allTextContents());console.log('SHOP PASS',JSON.stringify({entry:entry.label,dims,events,errors,probes:probes.length}));
  }catch(e){console.error('SHOP FAIL',JSON.stringify({entry:entry.label,dims,events,errors,probes,error:String(e)}));if(!entry.old)throw e;}
  await page.close();
  }finally{await browser.close();}
 }}
})().catch(e=>{console.error(e);process.exit(1);});

