'use strict';
// Exact original class-motion fixture, only normal local HTTP asset cache
// instead of Playwright route (which disables HTTP cache); external blocked.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {webkit}=require('playwright');
const root=process.cwd(),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const cloudShim='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
async function openNativeNavigation(type,label,url,options,setup,waitUntil='domcontentloaded'){
 for(let attempt=1;attempt<=2;attempt++){
  const browser=await type.launch({headless:true,proxy:{server:'http://127.0.0.1:9',bypass:'localhost,127.0.0.1'}});let page;
  try{
   page=await browser.newPage({...options,recordVideo:{dir:path.join(root,'artifacts','class-cache-video'),size:{width:440,height:956}}});await setup(page);
   try{await page.goto(url,{waitUntil});}
   catch(error){if(attempt===1&&/^page\.goto: Page crashed\b/i.test(String(error?.message||error))){console.warn('RETRY '+label+' after transient Page crashed on navigation');await page.close().catch(()=>{});await browser.close().catch(()=>{});continue;}throw error;}
   return {browser,page};
  }catch(error){if(page)await page.close().catch(()=>{});await browser.close().catch(()=>{});throw error;}
 }
 throw Error('native navigation retry exhausted');
}

const councilClassIds=['assassin','bishop','dragonkin','destroyer','duelist','elemental','shaman'];
function assertNoCouncilErrors(errors){assert.deepEqual(errors,[]);}
async function classMotionJourney(type,name,url,ids=councilClassIds,errors=[]){
 let browser=null;
 try{
  for(const id of ids){
    // Give each GPU-heavy animation an isolated browser process on CI.
    if(browser)await browser.close();
    console.log(name+' starting '+id);
    const isolated=await openNativeNavigation(type,name+' '+id,url,{viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'},async page=>{
     page.on('pageerror',e=>{errors.push(e.message);console.error(id,e.message)});
     page.on('console',m=>{if(/Skipped (cast animation|damage light|arena backdrop)/.test(m.text()))errors.push(m.text())});
     await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
    },'load');browser=isolated.browser;const page=isolated.page;
    await page.locator('#tbxSplash').waitFor({state:'detached',timeout:10000});
    await page.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&document.querySelector('#tbRpg .tb-v2'));
    await page.evaluate(id=>{
     const qa=window.TowerboundBalanceQA;
     qa.createCharacter('Артур',id);
     window.TowerboundRework.state.characters[0].run.active=true;
     qa.startStage(1);
    },id);
    await page.waitForFunction(()=>{
     const img=document.querySelector('.new-hero-stage-img');
     const rear=img?.closest('.new-hero-stage')?.dataset.heroRear==='true';
     const rearReady=rear&&img.complete&&img.naturalWidth&&img.getBoundingClientRect().height>20&&!img.__tbRig&&!img.__tbAssassinRig;
     return (rearReady||((img?.__tbRig||img?.__tbAssassinRig)?.loaded&&img.naturalWidth))&&
       [...document.querySelectorAll('.new-enemy-img,.card-image')].every(i=>i.naturalWidth);
    },null,{timeout:12000});
    await page.waitForFunction(()=>{
     const actor=document.querySelector('.new-enemy-item.selected'),sprite=actor?.querySelector('.tb-foe-mesh'),native=actor?.querySelector('.new-enemy-img');
     const ua=navigator.userAgent,webkit=/AppleWebKit/i.test(ua)&&(/iPhone|iPad|iPod/i.test(ua)||!/(Chrome|Chromium|Edg|OPR|Android)/i.test(ua));
     if(actor?.closest('.tb-perspective-pve')){
      if(!native||!native.complete||!native.naturalWidth||sprite||native.classList.contains('tb-rigged-foe'))return false;
      const r=native.getBoundingClientRect(),cs=getComputedStyle(native);return r.width>20&&r.height>20&&cs.visibility==='visible'&&Number(cs.opacity)>.3&&actor.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.42));
     }
     if(!sprite||getComputedStyle(sprite).pointerEvents!=='none')return false;
     const pixels=sprite.getContext('2d').getImageData(0,0,sprite.width,sprite.height).data;
     for(let i=3;i<pixels.length;i+=4)if(pixels[i]>10)return true;
     return false;
    },null,{timeout:12000});
    console.log(name,id,'rig ready');
    await page.waitForTimeout(300);
    await page.locator('[data-card-play]').first().waitFor({state:'visible'});
    // Install a nonlethal fixture before rendering its real, enabled card
    // button. Then use an actual native touch, not a stale script-click.
    await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,me=window.TowerboundRework.state.characters[0],target=Number(document.querySelector('.new-enemy-item.selected')?.dataset.target);me.currentEnergy=3;me.hand[0]={...qa.cardDatabase().strike,instanceId:'council-motion-qa',effects:{damage:1,damageType:'physical'}};qa.setTarget(target);});
    const result=await page.evaluate(()=>{
     const img=document.querySelector('.new-hero-stage-img');
     window.oldRig=img.__tbRig||img.__tbAssassinRig;
     const el=document.querySelector('.new-enemy-item.selected');
     const c=document.querySelector('.new-hero-stage canvas'),rear=img.closest('.new-hero-stage')?.dataset.heroRear==='true';
     const visible=rear?img.getBoundingClientRect().height>20&&getComputedStyle(img).visibility==='visible'&&!window.oldRig:!!c&&c.getBoundingClientRect().height>20&&getComputedStyle(c).display!=='none';
     const qa=window.TowerboundBalanceQA,me=window.TowerboundRework.state.characters[0];
     // Non-lethal, accepted card receipt: a rejected or finishing hit must not
     // create an unrelated cast toward a replacement enemy.
     const before=qa.snapshot().battle.cardsPlayedThisTurn;
     // Arm before the touch, so an expensive WebKit redraw cannot hide
     // the entire effect between browser automation round trips.
     window.councilStrikeFrame=null;window.councilRearFrame=null;window.councilRearEffect=null;window.councilAtlasSamples=new Map();
     const deadline=performance.now()+12000;window.councilMotionDiag={samples:0,accepted:before,pose:null,casts:0};
     document.addEventListener('tb:combat-animation',e=>{if(e.detail?.className?.startsWith('tb-attack-'))window.councilMotionDiag.motionEvent=e.detail.className;},true);
     function captureStrike(){
      const activeImg=document.querySelector('.new-hero-stage-img'),pose=activeImg&&getComputedStyle(activeImg);window.councilMotionDiag.samples++;window.councilMotionDiag.pose=pose?.animationName;if(document.querySelector('.tb-rear-cast-effect'))window.councilMotionDiag.casts++;
      if(rear&&activeImg?.className.includes('tb-attack-')&&pose?.animationName.includes('tbRearPerspectiveAttack')&&pose.translate!=='none'&&Math.abs(parseFloat(pose.translate.split(' ')[1]||'0'))>.5){
       window.councilRearFrame={translate:pose.translate,scale:pose.scale,animation:pose.animationName};
      }
      // Articulated rear attacks temporarily hide the original PNG and move
      // its actual clipped, visible WAAPI pieces. Sample those painted parts
      // rather than requiring translate on the deliberately frozen source.
      if(rear&&activeImg?.classList.contains('tb-aaa-segment-original')&&window.councilMotionDiag.motionEvent?.startsWith('tb-attack-')){
       const rig=activeImg.parentElement?.querySelector('.tb-aaa-motion-rig'),rect=rig?.getBoundingClientRect();
       if(rig&&rig.dataset.rigPose==='attack'&&rect.width>20&&rect.height>20&&getComputedStyle(rig).display!=='none'){
        // An approved base male Assassin may instead use the actual native 3D
        // frame atlas. Demand two distinct nontransparent rendered frames of
        // the same accepted receipt rather than legacy WAAPI limb matrices.
        if(rig.dataset.rigDirector==='atlas-30fps'){
         const frame=Number(rig.dataset.atlasFrame),canvas=rig.querySelector('canvas.tb-aaa-assassin-atlas-canvas');
         if(activeImg.closest('.new-hero-stage')?.dataset.heroClass==='assassin'&&canvas?.width===296&&canvas.height===320&&Number.isInteger(frame)&&frame>=20&&frame<=66&&Number(rig.dataset.rigImpactReceipt)>0){
          const bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          let pixels=0,hash=2166136261;for(let i=0;i<bytes.length;i+=4){if(bytes[i+3]>16)pixels++;hash=Math.imul(hash^bytes[i+3],16777619);}
          if(pixels>1000){window.councilAtlasSamples.set(frame,hash>>>0);const samples=[...window.councilAtlasSamples.entries()];if(samples.length>=2&&new Set(samples.map(x=>x[1])).size>=2)window.councilRearFrame={mode:'approved-atlas',attackEvent:window.councilMotionDiag.motionEvent,frames:samples.map(x=>x[0]),uniquePixels:new Set(samples.map(x=>x[1])).size,receipt:Number(rig.dataset.rigImpactReceipt),pixels};}
         }
        }else{
        const parts=[...rig.querySelectorAll('.tb-aaa-motion-upper,.tb-aaa-motion-part')].map(part=>{const style=getComputedStyle(part),matrix=style.transform;let moved=false;try{const m=new DOMMatrixReadOnly(matrix);moved=!m.isIdentity;}catch(_){}return{part:part.className,matrix,moved,visible:style.display!=='none'&&Number(style.opacity)>.12,art:style.backgroundImage};});
        if(parts.some(part=>part.moved&&part.visible)&&parts.some(part=>part.visible&&part.art!=='none'))window.councilRearFrame={mode:'articulated',attackEvent:window.councilMotionDiag.motionEvent,serial:rig.dataset.rigSerial,parts:parts.filter(part=>part.moved&&part.visible)};
        }
       }
      }
      if(rear){const effect=document.querySelector('.tb-rear-cast-effect'),cs=effect&&getComputedStyle(effect),box=effect?.getBoundingClientRect();if(effect&&box.width>5&&box.height>2&&Number(cs.opacity)>.12&&cs.backgroundImage!=='none'){window.councilRearEffect={width:box.width,height:box.height,opacity:cs.opacity,gradient:cs.backgroundImage};if(window.councilRearFrame)return;}}
      const canvas=document.querySelector('#tbStrikeLight');
      if(canvas?.width&&canvas.height){
       const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
       for(let i=3;i<pixels.length;i+=4)if(pixels[i]>10){
        window.councilStrikeFrame=canvas.toDataURL();if(!rear||window.councilRearFrame)return;
       }
      }
      if(performance.now()<deadline)requestAnimationFrame(captureStrike);
     }
     requestAnimationFrame(captureStrike);
     return {visible,rear,cast:!!document.querySelector('#tbStrikeLight,.tb-rear-cast-effect'),target:!!el,before};
    });
    assert.ok(result.visible&&result.target&&!result.cast,name+' only queues '+id+' cast until receipt '+JSON.stringify(result));
    const tapPoint=await page.locator('[data-card-play="0"]').evaluate(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.45;return{x,y,hit:el.contains(document.elementFromPoint(x,y)),enabled:!el.disabled};});
    assert.ok(tapPoint.hit&&tapPoint.enabled,name+' card must be genuinely tappable '+JSON.stringify(tapPoint));await page.touchscreen.tap(tapPoint.x,tapPoint.y);
    const motionChoice=page.locator('[data-card-choice="default"]');if(await motionChoice.count())await motionChoice.tap();
    await page.waitForFunction(before=>window.TowerboundBalanceQA.snapshot().battle?.cardsPlayedThisTurn>before,result.before,{timeout:8000});
    const shot=path.join(root,'artifacts','council-'+name+'-'+id+'.png');
    // Capture a nontransparent frame in the same polling callback as the
    // accepted receipt. A separate round trip can miss the short-lived canvas
    // on software-rendered WebKit while the rig is being redrawn.
    if(result.rear){
     try{await page.waitForFunction(()=>!!window.councilRearFrame&&!!window.councilRearEffect,null,{timeout:10000});}catch(e){console.error('REAR_MOTION_DIAG',name,id,JSON.stringify(await page.evaluate(()=>({diag:window.councilMotionDiag,pose:window.councilRearFrame,effect:window.councilRearEffect,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,body:document.body.className}))));throw e;}
     const {pose,effect}=await page.evaluate(()=>({pose:window.councilRearFrame,effect:window.councilRearEffect}));
     if(pose.mode==='approved-atlas'){assert.equal(id,'assassin');assert.match(pose.attackEvent,/^tb-attack-assassin$/);assert.ok(pose.receipt>0&&pose.frames.length>=2&&pose.uniquePixels>=2&&pose.pixels>1000,name+' genuine painted 3D atlas attack '+id);}else if(pose.mode==='articulated'){assert.match(pose.attackEvent,/^tb-attack-/,name+' accepted articulated attack '+id);assert.ok(pose.parts.some(part=>part.moved&&part.visible),name+' visible articulated pose '+id);}else assert.match(pose.animation,/tbRearPerspectiveAttack/,name+' genuine rear attack pose '+id);
     assert.ok(effect.width>5&&Number(effect.opacity)>.12&&effect.gradient!=='none',name+' actual painted native cast '+id);
     console.log(name,id,'accepted native pose/cast',JSON.stringify({pose,effect}));
     await page.locator('.tb-rear-cast-effect').waitFor({state:'detached',timeout:5000});
     // WebKit's screenshot endpoint previously hung after real positive
     // animation assertions; capture when transient compositing is settled.
     if(name==='WebKit'){
      try{await page.screenshot({path:shot,animations:'disabled',timeout:8000});}
      catch(e){console.warn('WebKit screenshot-only limitation',id,String(e).slice(0,200));const live=await page.evaluate(()=>{const end=document.querySelector('#endturn'),r=end?.getBoundingClientRect();return !!r&&r.width>0&&end.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert.ok(live,'WebKit must remain responsive after capture limitation');}
     }else await page.screenshot({path:shot});
    }else{
     await page.waitForFunction(()=>!!window.councilStrikeFrame,null,{timeout:6000});
     const png=await page.evaluate(()=>window.councilStrikeFrame);
     assert.ok(png?.startsWith('data:image/png;base64,'),name+' painted '+id);
     fs.writeFileSync(shot,Buffer.from(png.split(',')[1],'base64'));
     await page.locator('#tbStrikeLight').waitFor({state:'detached',timeout:5000});
     await page.waitForFunction(()=>window.oldRig.dead||window.oldRig.mode==='idle',null,{timeout:5000});
    }
    const after=await page.evaluate(()=>{
     const img=document.querySelector('.new-hero-stage-img');
     return !img||(img.closest('.new-hero-stage')?.dataset.heroRear==='true'? !img.__tbRig&&!img.__tbAssassinRig:window.oldRig===(img.__tbRig||img.__tbAssassinRig));
    });
    assert.ok(after,name+' reuses rig for '+id);
    console.log(name+' '+id+' motion passed');
    await page.close();
   }
  assertNoCouncilErrors(errors);
 }finally{if(browser)await browser.close();}
}

(async()=>{
 fs.mkdirSync(path.join(root,'artifacts','class-cache-video'),{recursive:true});
 const server=http.createServer((req,res)=>{const part=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+decodeURIComponent(part==='/'?'/index.html':part));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(part==='/towerbound-cloud.js')return res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'}).end(cloudShim);fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'public, max-age=600'}).end(b));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const selected=process.env.TB_COUNCIL_CASE;if(!councilClassIds.includes(selected))throw Error('Unknown exact class '+selected);await classMotionJourney(webkit,'WebKit','http://127.0.0.1:'+server.address().port+'/',[selected]);}
 finally{server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
