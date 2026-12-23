'use strict';
// Real browser input/receipt paths. Synthetic isolated hero/hand only; no real saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const evidenceMode=process.env.TB_EVIDENCE==='1';
const startClip=evidenceMode?require('./visual210-native-capture.cjs').startClip:async()=>async()=>{};
const root=process.env.TB_TEST_ROOT||process.env.TB_ROOT||path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{for(const kind of process.env.TB_BROWSER==='chromium'?[chromium]:process.env.TB_BROWSER==='webkit'?[webkit]:[chromium,webkit]){
  const fixtures=[[{width:440,height:956},false,'assassin','bleed'],[{width:440,height:770},false,'bishop','healing'],[{width:375,height:812},true,'duelist','sword_shield']];
  const phases=kind===webkit?['cards','turn']:['combined'];
  if(process.env.TB_CARD_PHASE)assert.ok(phases.includes(process.env.TB_CARD_PHASE),'invalid phase for '+kind.name());
  if(process.env.TB_CARD_HEIGHT)assert.ok(fixtures.some(([v])=>String(v.height)===process.env.TB_CARD_HEIGHT),'invalid height');
  // WebKit's compositor can crash after accumulating independent animations.
  // Use a fresh browser process/context per actual test phase and viewport.
  for(const [viewport,reduced,cls,branch] of fixtures.filter(([v])=>!process.env.TB_CARD_HEIGHT||String(v.height)===process.env.TB_CARD_HEIGHT))for(const phase of phases.filter(p=>!process.env.TB_CARD_PHASE||process.env.TB_CARD_PHASE===p)){
    let browser=null,page=null,closing=false;const errors=[];
    const evidence=evidenceMode&&kind===chromium&&viewport.width===440&&viewport.height===956&&phase==='combined';
    console.log(kind.name(),viewport,'START',cls,reduced,phase,'evidence',evidence);
    try{
     browser=await kind.launch({headless:true,...(kind===chromium?{args:['--no-sandbox']}:{} )});
     browser.on('disconnected',()=>{if(!closing)console.error('BROWSER DISCONNECTED',kind.name(),viewport,phase,JSON.stringify(errors));});
     page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'});
     page.on('crash',()=>console.error('PAGE CRASH',kind.name(),viewport,phase,JSON.stringify(errors)));
     page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
     await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
     await page.route('**/rpg-rework-ui.js*',r=>{const s=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),m='\n boot();\n';assert.equal(s.split(m).length,2);return r.fulfill({contentType:'application/javascript',body:s.replace(m,'\n window.__visualCardsQA={raw:()=>({c:live(),b:battle}),render};\n boot();\n')})});
     await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
     await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.__visualCardsQA&&window.TowerboundVisual210Cards&&window.__TB_AUDIT_LOCAL_CLOUD&&window.TowerboundCloud?.signedIn&&window.TowerboundCloud?.savesReady);
     await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
     const capture=async name=>{if(kind!==chromium||!process.env.TB_CAPTURE||evidenceMode&&!evidence)return;fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_CAPTURE,'cards-'+kind.name()+'-'+viewport.width+'x'+viewport.height+'-'+name+'.png'),timeout:10000});};
     const directCapture=async name=>{if(!evidence)return;fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_CAPTURE,name+'.png'),timeout:10000});};
     const clip=(label,tail=600)=>startClip(page,process.env.TB_CAPTURE,label,{enabled:evidence,tail});
     await page.evaluate(({cls,branch,evidence,phase})=>{const q=window.TowerboundBalanceQA;q.createCharacter('Тест',cls);q.prepareSpecialization(branch,10);const hero=q.engine().state.characters[0];hero.progress.highestEver=2;hero.progress.currentStage=3;hero.run.active=true;q.startStage(3);
      const {c,b}=window.__visualCardsQA.raw(),strike=q.cardDatabase().strike,defend=q.cardDatabase().defend;
      for(const e of b.enemies)e.hp=e.maxHp=100000;
      c.currentEnergy=3;c.hand=[{...structuredClone(strike),rarity:'legendary',instanceId:'visual-ordinary'},{...structuredClone(defend),exhaust:true,instanceId:'visual-exhaust'},{...structuredClone(strike),instanceId:'visual-turn-discard'},{...structuredClone(defend),ethereal:true,instanceId:'visual-turn-exhaust'}];
      if(phase==='turn')c.hand=[{...structuredClone(strike),instanceId:'visual-turn-discard'},{...structuredClone(defend),ethereal:true,instanceId:'visual-turn-exhaust'},{...structuredClone(defend),retain:true,instanceId:'visual-turn-retain'}];
      if(evidence)c.hand.splice(2,0,{...structuredClone(q.cardDatabase().bleed_x_apply),instanceId:'visual-status'});
      window.__visualCardsQA.render();
      window.__cardFxSeen=[];window.__cardFxBirth=new WeakMap();new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes){if(node.nodeType!==1)continue;for(const e of [node,...node.querySelectorAll('.tb210-card-fx')])if(e.classList.contains('tb210-card-fx')){if(!window.__cardFxBirth.has(e))window.__cardFxBirth.set(e,performance.now());const b=e.getBoundingClientRect(),s=getComputedStyle(e);if(b.width>0&&b.height>0&&s.pointerEvents==='none')window.__cardFxSeen.push(e.className);}}}).observe(document.body,{childList:true,subtree:true});
     },{cls,branch,evidence,phase});
     // Actual native touchscreen positions, rather than Playwright's generic
     // "stable" actionability heuristic which can hang on WAAPI deal/glint in WebKit.
     // Require genuine visible, enabled, hit-tested geometry in two consecutive
     // observations; the state assertions below still prove the exact accepted card.
     const probe=async(selector,vertical=.5)=>page.evaluate(({selector,vertical})=>{
       const e=document.querySelector(selector);if(!e)return {missing:true};
       const r=e.getBoundingClientRect(),s=getComputedStyle(e),visible=r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.12;
       const result={rect:[r.left,r.top,r.right,r.bottom],opacity:s.opacity,display:s.display,visibility:s.visibility,disabled:!!e.disabled,transform:s.transform,translate:s.translate,hit:null,point:null};
       if(!visible||e.disabled||s.pointerEvents==='none')return result;
       for(const fy of [vertical,.5,.35,.65])for(const fx of [.5,.35,.65]){
        const x=r.left+r.width*fx,y=r.top+r.height*fy;
        if(x<1||x>=innerWidth-1||y<1||y>=innerHeight-1)continue;
        const h=document.elementFromPoint(x,y);result.hit=String(h?.id||h?.className?.baseVal||h?.className||h?.tagName||'');
        if(h&&(h===e||e.contains(h))){result.point={x,y};return result;}
       }return result;
     },{selector,vertical});
     const readyPoint=async(selector,vertical=.5)=>{
       const until=Date.now()+8000;let a=null,b=null;
       while(Date.now()<until){a=await probe(selector,vertical);if(a.point){await page.waitForTimeout(32);b=await probe(selector,vertical);
        if(b.point&&Math.hypot(a.point.x-b.point.x,a.point.y-b.point.y)<=2)return b.point;
       }await page.waitForTimeout(50);}
       throw Error('Native touch target unavailable '+selector+' '+JSON.stringify({first:a,last:b||a}));
     };
     const touch=async selector=>{const point=await readyPoint(selector);await page.touchscreen.tap(point.x,point.y);};
     const card=page.locator('#cardHand [data-card-play="0"]');await card.waitFor();const lira=page.locator('.tb-lira-pop:not([aria-hidden="true"]) .tb-lira-close');for(const b of await lira.all())if(await b.isVisible()&&await b.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})){await b.tap();break;}
     if(evidence){
      // Preview only real existing catalogue specimens through production renderHand.
      // These cross-class specimens are never played; restore isolated fixture hand before gameplay.
      await page.evaluate(()=>{const {c}=window.__visualCardsQA.raw();window.__evidenceHand=c.hand;});
      for(const classId of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
       const selected=await page.evaluate(classId=>{const q=window.TowerboundBalanceQA,{c}=window.__visualCardsQA.raw(),cards=Object.values(q.cardDatabase()).filter(x=>x.classId===classId&&Number(x.cost)<=3).slice(0,5);c.hand=cards.map((x,i)=>({...structuredClone(x),instanceId:'catalogue-'+classId+'-'+i}));window.__visualCardsQA.render();return cards.map(x=>x.id);},classId);
       assert.ok(selected.length>=3,classId+' actual catalogue cards');
       assert.equal(await page.locator('#cardHand [data-v210-card-class="'+classId+'"]').count(),selected.length);
       assert.match(await page.locator('#cardHand [data-v210-card-class="'+classId+'"]').first().evaluate(e=>getComputedStyle(e,'::before').backgroundImage),new RegExp('frame-'+classId+'\\.svg'));
       await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('#cardHand img')].map(i=>i.decode().catch(()=>{})));});
       await directCapture('class-'+classId);
      }
      const rarities=await page.evaluate(()=>{const q=window.TowerboundBalanceQA,{c}=window.__visualCardsQA.raw(),db=Object.values(q.cardDatabase()),rs=['common','rare','epic','legendary','godlike'];const actual=rs.map(r=>db.find(x=>x.rarity===r&&Number(x.cost)<=3)).filter(Boolean);c.hand=actual.map((x,i)=>({...structuredClone(x),instanceId:'catalogue-rarity-'+i}));window.__visualCardsQA.render();return actual.map(x=>x.rarity);});
      assert.ok(['common','rare','epic','legendary'].every(x=>rarities.includes(x)));
      for(const rarity of rarities)assert.match(await page.locator('#cardHand .rarity-'+rarity).first().evaluate(e=>getComputedStyle(e,'::before').backgroundImage),new RegExp('corner-'+rarity+'\\.svg'));
      await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('#cardHand img')].map(i=>i.decode().catch(()=>{})));});
      await directCapture('rarities');
      const stopGold=await clip('card-gold',5100);await stopGold();
      await page.evaluate(()=>{const {c}=window.__visualCardsQA.raw();c.hand=window.__evidenceHand;delete window.__evidenceHand;window.__visualCardsQA.render();});
     }
     const state=()=>page.evaluate(()=>{const {c,b}=window.__visualCardsQA.raw();return {energy:c.currentEnergy,played:b.cardsPlayedThisTurn||0,block:b.cardBlock||0,hand:c.hand.map(x=>x.instanceId),discard:c.discard.map(x=>x.instanceId),exhaust:c.exhaustPile.map(x=>x.instanceId),seen:window.__cardFxSeen.slice(),actor:b.actor?.type};});
     const gems=()=>page.locator('.tb210-energy-crystals>i.on').count();assert.equal(await gems(),3);
     if(phase!=="turn"){
     let frame=await card.evaluate(e=>({classId:e.dataset.v210CardClass,bg:getComputedStyle(e,'::before').backgroundImage,glint:getComputedStyle(e,'::after').animationName}));assert.equal(frame.classId,cls);assert.match(frame.bg,new RegExp('frame-'+cls+'\\.svg'));assert.match(frame.bg,/corner-legendary\.svg/);assert.equal(frame.glint,reduced?'none':'tb210-gold-sheen');
     await capture(reduced?'reduced':'frames');
     // Actual pointer drag: Chromium native touch, WebKit native mouse pointer at the same hit-tested card.
     const {x,y}=await readyPoint('#cardHand [data-card-play="0"]',.35);let cdp=null;
     if(kind===chromium){cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-28}]});}
     else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-28);}
     await page.locator('.tb-card-dragging').waitFor();
     // The actual drag remains held while the CSS transition settles. Require
     // the exact target lift (subpixel tolerance only) on two successive frames.
     await page.waitForFunction(({target})=>{const e=document.querySelector('#cardHand .tb-card-dragging');if(!e)return false;const raw=getComputedStyle(e).translate,parts=raw.trim().split(/\s+/),y=parseFloat(parts[1]||'0');return Number.isFinite(y)&&Math.abs(y-target)<.25;},{target:reduced?0:-9},{timeout:2000});
     const lifts=await card.evaluate(async e=>{const read=()=>{const raw=getComputedStyle(e).translate,parts=raw.trim().split(/\s+/);return{y:parseFloat(parts[1]||'0'),raw,transform:getComputedStyle(e).transform,opacity:getComputedStyle(e).opacity,inline:e.style.transform,dealMarked:e.dataset.tbxDeal==='1',held:e.classList.contains('tb-card-dragging')};};const a=read();await new Promise(requestAnimationFrame);return[a,read()];});
     assert.ok(lifts.every(({y,opacity,dealMarked,held})=>Number.isFinite(y)&&Math.abs(y-(reduced?0:-9))<.25&&Number(opacity)>.5&&dealMarked&&held),'settled genuine drag lift '+JSON.stringify(lifts));
     await capture('drag-held');
     if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});else{await page.mouse.move(1,viewport.height-1);await page.mouse.up();}
     await page.locator('.tb-card-dragging').waitFor({state:'detached'});assert.equal((await state()).played,0);
     await page.waitForTimeout(400);
     const stopAccepted=await clip('card-accepted',700);await touch('#cardHand [data-card-play="0"]');await page.waitForFunction(()=>window.__visualCardsQA.raw().b.cardsPlayedThisTurn===1);
     let first=await state();assert.ok(first.discard.includes('visual-ordinary'));assert.equal(await gems(),first.energy);
     if(!reduced){await page.waitForFunction(()=>window.__cardFxSeen.some(x=>x.includes('tb210-card-discard'))&&window.__cardFxSeen.some(x=>x.includes('tb210-card-trail')));}
     else assert.equal(first.seen.length,0);
     await capture('accepted');await stopAccepted();
     const stopExhaust=await clip('card-exhaust',700);await touch('#cardHand [data-card-play="0"]');await page.waitForFunction(()=>window.__visualCardsQA.raw().b.cardsPlayedThisTurn===2);
     let second=await state();assert.ok(second.exhaust.includes('visual-exhaust'));assert.ok(second.block>0);assert.match(await page.locator('.tb210-card-block').getAttribute('aria-label'),new RegExp(String(Math.ceil(second.block))+'$'));
     if(!reduced)await page.waitForFunction(()=>window.__cardFxSeen.some(x=>x.includes('tb210-card-exhaust')));
     await capture('block');await stopExhaust();
     if(evidence){
       // Actual accepted class card produces actual bleed status, not a fabricated icon.
       const stopStatus=await clip('card-status',3150);await touch('#cardHand [data-card-play="0"]');await page.waitForFunction(()=>window.__visualCardsQA.raw().b.cardsPlayedThisTurn===3);
       await page.locator('.new-enemy-item [data-combat-status="bleed"]').first().waitFor();
       assert.ok(await page.evaluate(()=>window.__visualCardsQA.raw().b.enemies.some(e=>Number(e.bleed)>0)));
       await stopStatus();
     }
     }
     if(phase!=='cards'){
     if(phase==='turn'){const initial=await state();assert.equal(initial.played,0);assert.deepEqual(initial.hand,['visual-turn-discard','visual-turn-exhaust','visual-turn-retain']);}
     const stopEnd=await clip('card-end-turn',900);await touch('#endturn');await page.waitForFunction(()=>window.__visualCardsQA.raw().b.actor.type==='enemy'||window.__visualCardsQA.raw().b.round>1);
     const end=await state();assert.ok(end.discard.includes('visual-turn-discard'));assert.ok(end.exhaust.includes('visual-turn-exhaust'));
     if(phase==='turn')assert.ok(end.hand.includes('visual-turn-retain'),'retained card remains in hand');
     if(!reduced)await page.waitForFunction(()=>['tb210-turn-seal','tb210-card-discard','tb210-card-exhaust'].every(kind=>window.__cardFxSeen.some(x=>x.includes(kind))));
     else assert.equal(end.seen.length,0);
     await capture('turn');await stopEnd();
     }
     // Timers may be coalesced in WebKit while the enemy turn rerenders.
     // Require actual detached cleanup, not an arbitrary exact wall-clock sleep.
     try{await page.waitForFunction(()=>!document.querySelector('.tb210-card-fx-layer,.tb210-card-fx'),null,{timeout:3500,polling:50});}
     catch(err){const diagnostic=await page.evaluate(()=>({hidden:document.hidden,actor:window.__visualCardsQA.raw().b?.actor?.type,seen:window.__cardFxSeen.length,layer:!!document.querySelector('.tb210-card-fx-layer'),active:[...document.querySelectorAll('.tb210-card-fx')].map(e=>({kind:e.className,age:Math.round(performance.now()-(window.__cardFxBirth.get(e)??performance.now())),opacity:getComputedStyle(e).opacity,animations:e.getAnimations().map(a=>({state:a.playState,time:a.currentTime}))}))})).catch(()=>({pageClosed:page.isClosed()}));console.error('FX cleanup timed out',JSON.stringify(diagnostic));throw err;}
     const seenAfterCleanup=await page.evaluate(()=>window.__cardFxSeen.length);
     await page.waitForTimeout(350);
     assert.equal(await page.locator('.tb210-card-fx-layer,.tb210-card-fx').count(),0,'receipt layer did not respawn');
     assert.equal(await page.evaluate(()=>window.__cardFxSeen.length),seenAfterCleanup,'no stale receipt recreated after cleanup');
     assert.deepEqual(errors,[]);
     console.log(kind.name(),viewport,'PASS',phase,phase==='turn'?'real End Turn, actual discard/exhaust/retain, seal + cleanup':'real frame, drag cancel, energy, actual discard/exhaust, block + cleanup',reduced?'reduced motion':'normal motion');
    }finally{closing=true;await page?.close().catch(()=>{});await browser?.close().catch(()=>{});}
  }
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
