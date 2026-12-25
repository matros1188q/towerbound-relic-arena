'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const scope='#tbRpg .tb-v2[data-screen="profile"]';
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(err,b)=>{if(err)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(b);});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const engines=process.env.TB_BROWSER==='webkit'?[webkit]:[chromium];
 try{for(const kind of engines){
  const browser=await kind.launch({headless:true,...(kind===chromium?{...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}:{} )});
  try{for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.setDefaultTimeout(10000);
   try{
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
    await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI);
    await page.evaluate(()=>{const q=window.TowerboundBalanceQA;q.createCharacter('Артур','assassin');q.prepareSpecialization('poison',10);const e=q.engine(),c=e.state.characters[0],cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'audit-starter',equipped:'',list:[{id:'audit-starter',name:'Проверочная колода',icon:0,cards}]};e.selectSavedDeck(c.id,'audit-starter');
     c.progress.highestEver=200;e.familiarOffer(c.id);c.towerTrail.trophies=[7,27,67,117,177].map((floor,i)=>({id:'hunt-'+i,floor,name:'Охотник '+i,reward:'5 ядер монстра'}));
     c.towerTrail.nemesis={id:'nemesis-1',name:'Мститель · Ворон-ключник',mobId:'sentry-2',role:'saboteur',wins:2,returnFloor:201,defeated:false};
     c.towerTrail.nemesisHistory=[{id:'nemesis-0',name:'Мститель · Угольный рог',mobId:'sentry-4',role:'bleed',victoryFloor:91,defeated:true}];
     e.state.account.familiarChest.owned.push('wolf','raven','bat','golem','owl');e.chooseFamiliar(c.id,'wolf');e.chooseHuntTrophy(c.id,e.familiarOffer(c.id).huntGear.items[0].itemId);
     window.TowerboundSaveManager.save(e.state);window.TowerboundReworkUI.showMap();
    });
    const closeLira=async()=>{const close=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close');for(const b of await close.all())if(await b.isVisible()){try{await b.tap({timeout:1500});break;}catch(_){}}};
    await closeLira();
    const nav=page.locator('#tbGlobalBottomNav [data-nav-tab="profile"]');await nav.waitFor();const point=await nav.evaluate(b=>{const r=b.getBoundingClientRect();for(const f of [.6,.7,.78,.88,.5]){const x=r.x+r.width/2,y=r.y+r.height*f;if(b.contains(document.elementFromPoint(x,y)))return{x,y}}return null});
    assert.ok(point);await page.touchscreen.tap(point.x,point.y);await page.locator(scope+' .tb-hero-sheet').waitFor();
    await closeLira();await page.locator(scope+' [data-tab="extra"]').filter({visible:true}).first().tap();
    const journal=page.locator('.tb-trail-journal');await journal.waitFor();assert.equal(await journal.locator('.tb-trail-card').count(),12);
    const art=journal.locator('.tb-trail-art img');for(const img of await art.all()){
     await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());const info=await img.evaluate(el=>({src:el.getAttribute('src'),w:el.naturalWidth,h:el.naturalHeight,objectFit:getComputedStyle(el).objectFit}));assert.ok(info.w>0&&info.h>0&&info.objectFit==='contain',JSON.stringify(info));
    }
    const selected=async()=>page.evaluate(()=>{const e=window.TowerboundBalanceQA.engine(),c=e.state.characters[0];return e.familiarOffer(c.id);});
    const tapAction=async selector=>{
     const node=journal.locator(selector);await node.scrollIntoViewIfNeeded();
     await node.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest'}));await page.waitForTimeout(100);
     const rect=await node.evaluate(el=>{const r=el.getBoundingClientRect(),dock=document.querySelector('#tbGlobalBottomNav')?.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{width:r.width,height:r.height,reachable:el===hit||el.contains(hit),x:r.x,y:r.y,bottom:r.bottom,dock:dock?.top};});
     assert.ok(rect.height>=44&&rect.width>40&&rect.reachable&&rect.bottom<=rect.dock+1&&rect.x>=-1&&rect.x+rect.width<=viewport.width+1,JSON.stringify(rect));
     await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
    };
    await tapAction('[data-familiar-id="raven"]');assert.equal((await selected()).selected,'raven');
    await tapAction('[data-trophy-id="legendary-hunt-twilight-lens"]');assert.equal((await selected()).huntGear.selected,'legendary-hunt-twilight-lens');
    assert.equal(await journal.locator('.is-signet').count(),0,'no temporary signs remain');for(const art of ['./assets/familiars/bat.webp','./assets/familiars/owl.webp','./assets/relics/illustrated/legendary-hunt-cursed-crown.webp'])assert.equal(await journal.locator('img[src="'+art+'"]').count(),1);
    const widths=await journal.evaluate(el=>[...el.querySelectorAll('.tb-trail-panel,.tb-trail-card')].map(e=>({w:e.getBoundingClientRect().width,scroll:e.scrollWidth,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right})));assert.ok(widths.every(r=>r.left>=-1&&r.right<=viewport.width+1&&r.scroll<=r.w+2),JSON.stringify(widths));
    if(process.env.TB_TRAIL_SHOTS){fs.mkdirSync(process.env.TB_TRAIL_SHOTS,{recursive:true});for(const [index,name] of ['familiars','nemesis','trophies'].entries()){const panel=journal.locator('.tb-trail-panel').nth(index);await panel.evaluate(el=>el.scrollIntoView({block:'start'}));await page.screenshot({path:path.join(process.env.TB_TRAIL_SHOTS,name+'-'+viewport.width+'x'+viewport.height+'.png')});}}
    assert.deepEqual(errors,[]);console.log(kind.name(),viewport,'PASS twelve native images, 44px touch, two real selections, panel width');
   }finally{await page.close();}
  }}finally{await browser.close();}
 }}finally{await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
