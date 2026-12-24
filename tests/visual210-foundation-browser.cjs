'use strict';
// Native painted styles and real navigation. Disposable local hero only.
// No bought/equipped items, grants, account writes or invented DOM decorations.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {startClip}=require('./visual210-native-capture.cjs');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const scope='#tbRpg .tb-v2[data-screen="profile"]';
(async()=>{const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}])for(const reducedMotion of ['no-preference','reduce']){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion,serviceWorkers:'block'}),errors=[],missing=new Set(),tag=viewport.width+'x'+viewport.height+'-'+reducedMotion;
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(url)&&r.url().includes('/visual210/')&&r.status()>=400)missing.add(r.url());});
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
   const capture=async(name,animated=false)=>{if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_CAPTURE,tag+'-'+name+'.png'),animations:animated?'allow':'disabled'});}};
   const evidence=process.env.TB_EVIDENCE==='1'&&!!process.env.TB_CAPTURE&&viewport.height===956&&reducedMotion==='no-preference';
   const dismiss=async()=>{
    for(let i=0;i<8;i++){
     const p=await page.evaluate(()=>{for(const b of document.querySelectorAll('.tb-polish-backdrop.tb-levelup-burst button,[data-level-up-continue],.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close')){const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(r.width&&r.height&&b.contains(document.elementFromPoint(x,y)))return{x,y}}return null;});
     if(!p)return;await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(120);
    }
   };
   const hit=el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y);return{rect:[r.x,r.y,r.width,r.height],reachable:!!top&&el.contains(top),hit:top?.id||String(top?.className?.baseVal||top?.className||top?.tagName||'')};};
   const tap=async(selector)=>{await dismiss();const loc=page.locator(selector).filter({visible:true}).first();await loc.waitFor({state:'visible',timeout:8000});await loc.scrollIntoViewIfNeeded();try{await loc.tap({timeout:5000})}catch(e){console.error(tag,'TAP',selector,JSON.stringify(await loc.evaluate(hit).catch(()=>null)));throw e;}};
   const dock=async tab=>{await dismiss();const b=page.locator('#tbGlobalBottomNav [data-nav-tab="'+tab+'"]');await b.waitFor();const r=await b.evaluate(e=>{const q=e.getBoundingClientRect();for(const f of [.6,.78,.88,.5]){const x=q.x+q.width/2,y=q.y+q.height*f;if(e.contains(document.elementFromPoint(x,y)))return{x,y}}return null});assert.ok(r,'actual dock target '+tab);await page.touchscreen.tap(r.x,r.y);};
   // Legacy stats-ref.css intentionally paints the active tab as 96:82
   // instead of 92:76 (with -3px active margin). Never compare a selected
   // button to that same button in its inactive state. Measure the *same
   // actual DOM/state* against the existing skin with only the foundation
   // root class temporarily off, restore synchronously before any paint;
   // verify both its geometry and existing art. Compare repeat visits only
   // when the actual tab state + original shell are identical.
   const protectedStates=new Map();
   const dockAndTabs=async(label,hasTabs=false)=>{
    await dismiss();
    if(hasTabs)await page.locator(scope+' .tb-sheet-tabs').first().scrollIntoViewIfNeeded();
    const d=await page.evaluate(hasTabs=>{
     const n=document.querySelector('#tbGlobalBottomNav'),r=n.getBoundingClientRect(),buttons=[...n.querySelectorAll('button[data-nav-tab]')],
      tabEl=document.querySelector('.tb-sheet-tabs'),tabs=tabEl?[...tabEl.querySelectorAll('button')]:[];
     const measured=()=>{
      return tabs.map(b=>{const rect=b.getBoundingClientRect(),s=getComputedStyle(b);return{
       tab:b.dataset.tab,active:b.classList.contains('is-active'),aria:b.getAttribute('aria-current'),
       width:rect.width,height:rect.height,aspect:s.aspectRatio,marginBottom:s.marginBottom,
       background:s.backgroundImage,transform:s.transform,border:s.borderTopWidth,color:s.color,font:s.fontSize
      }});
     };
     const checkHit=b=>{const q=b.getBoundingClientRect();return [.35,.5,.65,.8].some(f=>b.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height*f)));};
     const painted=hasTabs?measured():[],hits=hasTabs?tabs.map(b=>({tab:b.dataset.tab,reachable:checkHit(b)})):[];
     let baseline=[],baselineDock=null;
     if(hasTabs){
      const h=document.documentElement,enabled=h.classList.contains('v210-foundation');
      if(!enabled)throw Error('Cannot measure protected tabs: foundation not enabled');
      try{h.classList.remove('v210-foundation');baseline=measured();const n0=n.getBoundingClientRect();baselineDock={width:n0.width,height:n0.height};}
      finally{h.classList.add('v210-foundation');}
     }
     const activeDelta=rows=>{const a=rows.find(x=>x.active),off=rows.filter(x=>!x.active);return a&&off.length?a.height-off.reduce((sum,x)=>sum+x.height,0)/off.length:null;};
     return {height:r.height,width:r.width,baselineDock,buttons:buttons.map(b=>{const q=b.getBoundingClientRect();return{tab:b.dataset.navTab,reachable:[.6,.78,.88,.5].some(f=>b.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height*f)))}}),
      decorated:[...n.querySelectorAll('[data-v210-material],[data-v210-title],[data-v210-engraved],[data-v210-icon]')].length+(hasTabs?tabs.filter(b=>b.hasAttribute('data-v210-engraved')||b.hasAttribute('data-v210-material')||b.hasAttribute('data-v210-title')||b.hasAttribute('data-v210-icon')).length:0),
      shell:tabEl?.closest('.tb-hero-sheet')?'stats-sheet':tabEl?.closest('.tb-tn-screen')?'talent-sheet':'profile-sheet',
      tabs:painted,baseline,hits,activeDelta:activeDelta(painted),baselineDelta:activeDelta(baseline)};
    },hasTabs);
    assert.equal(d.buttons.length,6,label);assert.ok(d.buttons.every(b=>b.reachable),label+' dock hit '+JSON.stringify(d));assert.ok(Math.abs(d.height-Math.max(110,Math.min(viewport.width/3,253)))<=1,label+' dock height');assert.equal(d.decorated,0,'foundation never re-styles user-protected nav/tabs');
    if(hasTabs){
     assert.equal(d.tabs.length,6,'all original six hero tabs present');
     assert.ok(d.tabs.every(t=>t.width>0&&t.height>0),'original hero tabs visible');
     assert.equal(d.tabs.filter(t=>t.active).length,1,'exactly one real active hero tab');
     assert.ok(d.tabs.every(t=>t.active?t.aria==='page':t.aria!=='page'),'original active-state semantics');
     assert.ok(d.hits.length===6&&d.hits.every(x=>x.reachable),label+' original hero tabs all accept touch '+JSON.stringify(d.hits));
     // This comparison is exact, not a tolerance against a mismatched
     // selected tab. Same rendered elements, same actual active state.
     assert.deepEqual(d.tabs,d.baseline,label+' hero tabs unchanged against previous skin in the SAME selected state');
     assert.deepEqual({width:d.width,height:d.height},d.baselineDock,label+' unchanged dock geometry with foundation');
     assert.equal(d.activeDelta,d.baselineDelta,label+' original active vs inactive height delta unchanged');
     for(const t of d.tabs){
      assert.equal(t.aspect.replace(/\s/g,''),t.active?'96/82':'92/76','existing stats-ref active/inactive art ratio');
      const key=d.shell+'|'+t.tab+'|'+(t.active?'active':'inactive'),size=[t.width,t.height];
      if(protectedStates.has(key))assert.deepEqual(size,protectedStates.get(key),'same tab, same state, same shell has unchanged geometry: '+key);
      else protectedStates.set(key,size);
     }
     console.log('PROTECTED_NAV',tag,label,JSON.stringify({shell:d.shell,active:d.tabs.find(t=>t.active)?.tab,activeDelta:d.activeDelta,baselineDelta:d.baselineDelta,states:d.tabs.map(t=>({tab:t.tab,active:t.active,w:t.width,h:t.height,aspect:t.aspect})),hits:d.hits}));
    }
   };
   const decorated=async(selector,material)=>{const l=page.locator(selector+'[data-v210-material="'+material+'"]').first();await l.waitFor({state:'visible',timeout:5000});const x=await l.evaluate(e=>{const s=getComputedStyle(e),before=getComputedStyle(e,'::before'),after=getComputedStyle(e,'::after'),r=e.getBoundingClientRect();return{bg:s.backgroundImage,before:before.backgroundImage,after:after.backgroundImage,shadow:s.boxShadow,frame:s.borderImageSource,border:s.borderTopColor,w:r.width,h:r.height,material:e.dataset.v210Material};});console.log('MATERIAL',tag,selector,JSON.stringify(x));assert.ok(x.w>0&&x.h>0&&[x.bg,x.before,x.after].some(v=>v.includes('/visual210/foundation/')),selector+' real new material not only marker');assert.notEqual(x.shadow,'none',selector+' panel depth');assert.match(x.frame,/frame-gothic\.svg/,selector+' real embossed frame');};
   const title=async(selector,icon)=>{const l=page.locator(selector+'[data-v210-title][data-v210-icon="'+icon+'"]').first();await l.waitFor({state:'visible'});const t=await l.evaluate(e=>{const p=getComputedStyle(e,'::before'),a=getComputedStyle(e,'::after'),s=getComputedStyle(e);return {before:p.backgroundImage,after:a.backgroundImage,font:s.fontFamily,weight:s.fontWeight,icon:getComputedStyle(e).getPropertyValue('--v210-icon')};});assert.match(t.before,/asset-polish\/foundation\.webp/,selector+' painted generated icon');assert.match(t.icon,new RegExp('icon-'+icon+'\\.svg'),selector+' semantic fallback remains');assert.match(t.after,/divider-.*\.svg/,selector+' painted divider');assert.match(t.font,/Georgia/,selector+' title typography');};
   const layers=async(before,routePrefix,shouldLight=true)=>{
    await page.waitForFunction(p=>window.TowerboundVisual210Foundation.inspect().route?.startsWith(p),routePrefix);
    const a=await page.evaluate(()=>window.TowerboundVisual210Foundation.inspect());
    if(reducedMotion==='reduce'){assert.equal(a.transitions,before,'reduce no transitions');assert.equal(a.light,false,'reduce no light loop');assert.equal(a.veil,false,'reduce no veil');}
    else{
     assert.ok(a.transitions>before,tag+' real route transition '+JSON.stringify(a));
     if(shouldLight){assert.equal(a.light,true);assert.deepEqual(await page.locator('[data-v210-light]').evaluate(e=>({pointer:getComputedStyle(e).pointerEvents,animation:getComputedStyle(e).animationName})),{pointer:'none',animation:'v210-ambient'});}
     const v=await page.evaluate(()=>window.__v210VeilProbe.slice());assert.ok(v.length>0&&v.every(x=>x.pointer==='none'&&x.animation==='v210-mist'),'observed real pointer-inert mist animation '+JSON.stringify(v));
     await page.waitForFunction(()=>!window.TowerboundVisual210Foundation.inspect().veil,null,{timeout:1500});
    }
   };
   const count=()=>page.evaluate(()=>window.TowerboundVisual210Foundation.inspect().transitions);
   try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundVisual210Foundation&&window.__TB_AUDIT_LOCAL_CLOUD&&window.TowerboundCloud?.savesReady);
    await page.evaluate(()=>{window.dispatchEvent(new Event('towerbound-auth-change'));window.__v210VeilProbe=[];new MutationObserver(rs=>{for(const r of rs)for(const n of r.addedNodes)if(n.nodeType===1&&n.matches('[data-v210-veiling]'))window.__v210VeilProbe.push({pointer:getComputedStyle(n).pointerEvents,animation:getComputedStyle(n).animationName})}).observe(document.body,{childList:true});});
    await page.evaluate(()=>{const q=window.TowerboundBalanceQA;q.createCharacter('Артур','assassin');q.prepareSpecialization('poison',10);const e=q.engine(),c=e.state.characters[0],cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'audit-starter',equipped:'',list:[{id:'audit-starter',name:'Проверочная колода',icon:0,cards}]};e.selectSavedDeck(c.id,'audit-starter');window.TowerboundSaveManager.save(e.state);window.TowerboundReworkUI.showMap()});
    await page.waitForFunction(()=>window.TowerboundVisual210Foundation.inspect().route==='home');let prev=await count();
    await dock('profile');await page.locator(scope+' .tb-hero-sheet').waitFor();await layers(prev,'profile:');await dockAndTabs('stats',true);
    prev=await count();const finishMist=await startClip(page,process.env.TB_CAPTURE,'foundation-mist',{enabled:evidence,tail:500});await tap(scope+' .tb-sheet-tabs button[data-tab="gear"]');await finishMist();await decorated('.tb-equipment-heading','bronze');await title('.tb-equipment-heading h2','sword');
    await layers(prev,'profile:');
    const empty=page.locator('.tb-equipment-empty[data-v210-empty]');await empty.waitFor({state:'visible'});assert.equal(await empty.locator('button,input,a,select').count(),0);assert.match(await empty.evaluate(e=>getComputedStyle(e).backgroundImage),/empty-seal\.svg/);
    const engrave=page.locator('[data-action="equip-best"][data-v210-engraved="primary"]');await engrave.waitFor({state:'visible'});const deco=await engrave.evaluate(e=>({bg:getComputedStyle(e).backgroundImage,before:getComputedStyle(e,'::before').backgroundImage,after:getComputedStyle(e,'::after').backgroundImage,shadow:getComputedStyle(e).boxShadow}));
    assert.ok([deco.bg,deco.before,deco.after].some(v=>v.includes('/visual210/foundation/')),'button etching actually painted '+JSON.stringify(deco));
    await dockAndTabs('gear',true);await capture('gear');
    if(evidence){await capture('ambient-a',true);await page.waitForTimeout(3000);await capture('ambient-b',true);await empty.scrollIntoViewIfNeeded();await capture('empty-seal',true);}
    prev=await count();await tap(scope+' .tb-sheet-subnav [data-tab="bag"]');await decorated('.tb-inv-items','leather');await layers(prev,'profile:');await dockAndTabs('bag',true);await capture('bag');
    prev=await count();await tap(scope+' .tb-sheet-tabs button[data-tab="craft"]');await decorated('.tb-craft-main-card','bronze');await decorated('.tb-system-card','stone');await title('.tb-craft-main-card h3','anvil');await layers(prev,'profile:');await capture('craft');
    prev=await count();await dock('shop');await decorated('.tb-shop-item','obsidian');await decorated('.tb-shop-group-heading','bronze');await title('.tb-shop-group-heading h3','flask');await layers(prev,'shop');await dockAndTabs('shop');await capture('shop');
    await tap('.tb-shop-close');await page.waitForFunction(()=>!document.querySelector('.tb-shop-overlay'));
    prev=await count();await dock('account');await decorated('.tb-account-auth','leather');await decorated('.tb-account-settings','bronze');await decorated('.tb-account-setting','obsidian');await title('.tb-account-settings>header h3','gear');await layers(prev,'profile:');await dockAndTabs('account');await capture('account');
    prev=await count();await dock('progress');await page.locator('#tbProgressionOverlay:not([hidden])').waitFor();await layers(prev,'progress:');await tap('#tbProgressionOverlay [data-progress-tab="discoveries"]');await decorated('.tbp-discovery-heading','bronze');await decorated('.tbp-discovery-summary','stone');await title('.tbp-discovery-heading h3','chest');await capture('discoveries');
    await tap('#tbProgressionOverlay:not([hidden]) button[data-tbp="close"]');await page.waitForFunction(()=>document.querySelector('#tbProgressionOverlay')?.hidden||!document.querySelector('#tbProgressionOverlay'));
    await dock('community');await page.locator('#socPanel .soc-home').waitFor();prev=await count();await tap('#socPanel .soc-home [data-soc="open-friends"]');await page.locator('#socPanel:not([data-tab="home"]) .tbf-card').first().waitFor();await layers(prev,'community:');await dockAndTabs('friends');await capture('friends');
    // At least one actual friend panel is art-preserving bronze, not just a transient marker.
    const friend=page.locator('#socPanel .tbf-card[data-v210-material="bronze"]');await friend.first().waitFor({state:'visible'});assert.match(await friend.first().evaluate(e=>getComputedStyle(e).borderImageSource),/frame-gothic\.svg/);
    assert.deepEqual([...missing],[],'new artwork requests succeeded');if(reducedMotion==='reduce')assert.equal(await page.evaluate(()=>window.__v210VeilProbe.length),0,'no transient veil even between samples');assert.deepEqual(errors,[],'no uncaught errors');console.log('FOUNDATION PASS',tag);
   }catch(e){console.error('FOUNDATION FAILURE',tag,e,await page.evaluate(()=>({route:window.TowerboundVisual210Foundation?.inspect(),screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,text:document.querySelector('#tbRpg')?.innerText.slice(0,200)})).catch(()=>null));await capture('failure').catch(()=>{});throw e;}
   finally{await page.close();}
  }
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
