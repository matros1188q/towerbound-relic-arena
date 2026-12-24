'use strict';
// Actual game mobile flow. Isolated local synthetic authentication only; no
// production account, external network, user saves, or simulated hero data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(process.env.TB_ROOT||process.cwd());
const {chromium,webkit}=require(require.resolve('playwright',{paths:[root,__dirname]}));
const override=process.env.TB210_OVERRIDE||'',classes=['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'];
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),pathname=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname);let f=path.resolve(root,'.'+pathname);if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
  if(override&&(pathname.startsWith('/assets/ui/visual210/creation/')||pathname==='/visual210-creation.js'||pathname==='/visual210-creation.css'))f=path.join(override,pathname);
  fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();if(override&&pathname==='/index.html'){let html=b.toString();if(!html.includes('visual210-creation.css'))html=html.replace('</head>','<link rel="stylesheet" href="./visual210-creation.css"></head>');if(!html.includes('visual210-creation.js'))html=html.replace(/<script src="\.\/rpg-rework-ui\.js[^"]*"><\/script>/,'<script src="./visual210-creation.js"></script>$&');b=Buffer.from(html)}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b)});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const engines=process.env.TB_BROWSER==='webkit'?[webkit]:[chromium];
 try{for(const kind of engines){const browser=await kind.launch({headless:true,...(kind===chromium?{args:['--no-sandbox']}:{}),...(kind===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  try{for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
   const reduced=viewport.width===375?'reduce':'no-preference';
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:reduced,serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
   // Hold the real configuration network response only in this test, to inspect
   // the genuine loading UI. Release immediately after its checks, not on timer in app.
   let release;let wait=new Promise(r=>{release=r});let released=false;
   await page.route('**/configs/balance/bundle.json*',async r=>{await wait;return r.continue()});
   await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
   const evidence=process.env.TB_EVIDENCE==='1'&&!!process.env.TB_CAPTURE&&viewport.width===440&&viewport.height===956&&reduced!=='reduce';
   const evidenceTimes=[];
   const shot=async(label,sel=null)=>{if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});const name=viewport.width+'x'+viewport.height+'-'+label+'.png';if(evidence&&sel){const observed=await page.locator(sel).first().evaluate(e=>({animation:getComputedStyle(e).animationName,opacity:getComputedStyle(e).opacity,transform:getComputedStyle(e).transform,animations:e.getAnimations().map(a=>({name:a.animationName,time:a.currentTime,playState:a.playState}))})).catch(()=>null);evidenceTimes.push({file:name,selector:sel,observed})}await page.screenshot({path:path.join(process.env.TB_CAPTURE,name)})}};
   // Optional actual compositor clips complement the labelled screenshots. No
   // animation clock manipulation, no DOM/CSS mods, no synthetic frames.
   const beginClip=async(label,tail=450)=>{if(!evidence||kind!==chromium)return async()=>{};const helper=require(process.env.TB_CAPTURE_HELPER||path.join(__dirname,'visual210-native-capture.cjs'));return helper.startClip(page,process.env.TB_CAPTURE,'creation-'+label,{tail})};
   const tap=async sel=>{const loc=page.locator(sel).filter({visible:true}).first();await loc.waitFor({timeout:8000});await loc.scrollIntoViewIfNeeded();await loc.tap({timeout:8000})};
   try{
    const endBoot=await beginClip('boot-logo-seal',200);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('.tbv210-boot .tbv210-seal').waitFor({timeout:8000});
    const boot=await page.locator('.tbv210-boot').evaluate(async e=>{
     const logo=e.querySelector('.tbv210-boot-logo'),seal=e.querySelector('.tbv210-seal'),old=document.querySelector('#tbxSplash'),bg=new Image();bg.src='./assets/ui/hero-select/choose_hero_bg.jpg';await bg.decode();await logo.decode();
     const hit=(el)=>{const r=el.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>0&&r.height>0&&el.contains(top)};
     const oldStyle=old&&getComputedStyle(old),r=e.getBoundingClientRect();
     return{background:getComputedStyle(e).backgroundImage,backgroundSize:bg.naturalWidth,logo:getComputedStyle(logo).animationName,seal:getComputedStyle(seal,'::before').animationName,copy:e.textContent,visible:[hit(logo),hit(seal)],bootBounds:[r.width,r.height],legacyPainted:!!oldStyle&&oldStyle.display!=='none'&&oldStyle.visibility!=='hidden'&&Number(oldStyle.opacity)>0,enabled:document.documentElement.classList.contains('tbv210-creation-ready')};
    });
    assert.match(boot.background,/choose_hero_bg/);assert.ok(boot.backgroundSize>0);assert.match(boot.copy,/ЗАГРУЗКА БАШНИ/);assert.equal(boot.logo,reduced==='reduce'?'none':'tbv210-logo');assert.equal(boot.seal,reduced==='reduce'?'none':'tbv210-seal');
    assert.ok(boot.enabled&&!boot.legacyPainted&&boot.visible.every(Boolean)&&boot.bootBounds[0]>=viewport.width-2&&boot.bootBounds[1]>=viewport.height-2,'actual cinematic painted, old overlay retired: '+JSON.stringify(boot));
    if(evidence){await shot('boot-a','.tbv210-boot-logo');await page.waitForTimeout(490);await shot('boot-b','.tbv210-boot-logo')}
    await shot('boot');await endBoot();release();released=true;
    const empty='.tb-character-select-shell button[data-action="new"]';await page.locator(empty).filter({visible:true}).first().waitFor({timeout:12000});await tap(empty);
    const seen=new Set();
    for(const gender of ['male','female']){
     const endGender=gender==='female'?await beginClip('gender-reveal'):async()=>{};
     await tap('.tb-forge-dialog [data-creation-gender="'+gender+'"]');
     if(gender==='female'){
      await page.locator('.tb-forge-stage[data-tbv210-reveal="gender"]').waitFor();assert.equal(await page.locator('.tb-forge-hero').evaluate(e=>getComputedStyle(e).animationName),reduced==='reduce'?'none':'tbv210-gender-reveal');
      if(evidence){await shot('gender-reveal-a','.tb-forge-hero');await page.waitForTimeout(450);await shot('gender-reveal-b','.tb-forge-hero')}
      await endGender();
     }
     for(const id of classes){
      const recordClass=evidence&&gender==='male'&&id==='bishop',endClass=recordClass?await beginClip('class-reveal'):async()=>{};
      await tap('.tb-forge-dialog [data-class="'+id+'"]');const stage=page.locator('.tb-forge-stage[data-tbv210-class="'+id+'"]');await stage.waitFor();
      if(recordClass){await shot('class-reveal-a','.tb-forge-hero');await page.waitForTimeout(470);await shot('class-reveal-b','.tb-forge-hero');await endClass()}
      if(evidence&&gender==='male'&&id==='elemental'){const endMotes=await beginClip('particles',750);await shot('particles-a','.tbv210-mote');await page.waitForTimeout(760);await shot('particles-b','.tbv210-mote');await endMotes()}
      const info=await stage.evaluate(async(e,id)=>{const fx=e.querySelector('.tbv210-stage-fx'),hero=e.querySelector('.tb-forge-hero'),img=new Image();img.src='./assets/ui/visual210/creation/stage-'+id+'.webp';await img.decode();await hero.decode();return{background:getComputedStyle(fx).backgroundImage,motes:fx.querySelectorAll('.tbv210-mote').length,animation:getComputedStyle(fx.querySelector('.tbv210-mote')).animationName,hero:hero.getAttribute('src'),imgWidth:img.naturalWidth,heroWidth:hero.naturalWidth,pointer:getComputedStyle(fx).pointerEvents}},id);
      assert.match(info.background,new RegExp('stage-'+id+'\\.webp'));assert.equal(info.motes,8);assert.ok(info.imgWidth&&info.heroWidth);assert.equal(info.pointer,'none');assert.equal(info.animation,reduced==='reduce'?'none':'tbv210-mote');assert.equal(info.hero.includes('/female/'),gender==='female');seen.add(info.background);
      const crest=page.locator('.tb-forge-class[data-class="'+id+'"] img[data-tbv210-crest="'+id+'"]');await crest.waitFor();assert.ok(await crest.evaluate(async e=>{await e.decode();return e.naturalWidth>0&&getComputedStyle(e).display!=='none'}));
      if(viewport.height===956){await page.waitForTimeout(450);await shot('create-'+gender+'-'+id)}
     }
    }
    assert.equal(seen.size,7,'seven genuinely distinct backgrounds');
    await page.locator('.tb-forge-dialog #name').fill('Визуал QA');
    await tap('.tb-forge-dialog [data-action="confirm-create"]');
    await page.locator('.tb-selected-hero-art img').waitFor();await page.locator('.tb-hero-slot-empty[data-tbv210-empty="1"]').first().waitFor();
    assert.match(await page.locator('.tb-hero-slot-empty[data-tbv210-empty="1"]').first().evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/asset-polish\/social\.webp/);
    const made=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{classId:c.classId,gender:c.gender,name:c.name,count:window.TowerboundRework.state.characters.length}});assert.deepEqual(made,{classId:'shaman',gender:'female',name:'Визуал QA',count:1});
    await shot('roster');
    // Real roster button enters tower. Observe insertion/deletion passively; no
    // delayed routing, no overlays intercept hit tests.
    await page.evaluate(()=>{window.__gateProbe=[];new MutationObserver(()=>{const gate=document.querySelector('.tbv210-gate');if(gate)window.__gateProbe.push({pointer:getComputedStyle(gate).pointerEvents,zIndex:Number(getComputedStyle(gate).zIndex),liraZ:Number(getComputedStyle(document.querySelector('.tb-lira-pop')||document.body).zIndex)||0,doors:gate.querySelectorAll('.tbv210-gate-left,.tbv210-gate-right').length,screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen})}).observe(document.body,{childList:true})});
    const endGate=await beginClip('gate');
    await tap('.tb-enter-tower');await page.locator('#tbRpg .tb-v2[data-screen="map"]').waitFor();
    if(reduced!=='reduce'){await page.waitForFunction(()=>window.__gateProbe.length>0);assert.ok((await page.evaluate(()=>window.__gateProbe)).every(g=>g.pointer==='none'&&g.zIndex>=2147483647&&g.zIndex>=g.liraZ&&g.doors===2&&g.screen==='map'));if(evidence)await shot('gate-a','.tbv210-gate-left');await shot('gate')}
    await page.locator('.tbv210-gate').waitFor({state:'detached',timeout:2500});if(evidence)await shot('gate-b','#tbRpg .tb-v2[data-screen="map"]');await endGate();if(reduced==='reduce')assert.equal(await page.evaluate(()=>window.__gateProbe.length),0);
    // Real reload preserves the hero and installs exactly one cinematic boot.
    wait=new Promise(r=>{release=r});released=false;await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('.tbv210-boot .tbv210-seal').waitFor({timeout:8000});
    assert.equal(await page.locator('.tbv210-boot-logo').count(),1);assert.equal(await page.locator('.tbv210-seal').count(),1);
    release();released=true;await page.locator('.tb-selected-hero-art img').waitFor({timeout:12000});
    assert.equal(await page.locator('.tbv210-boot').count(),0);assert.equal(await page.locator('.tbv210-gate').count(),0);assert.ok(!await page.locator('#tbxSplash').isVisible(),'old splash may not reappear over ready roster');
    await page.locator('.tb-selected-hero-art .tbv210-stage-fx').waitFor();assert.equal(await page.locator('.tb-selected-hero-art .tbv210-stage-fx').count(),1);
    assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters.length),1);
    if(evidence)fs.writeFileSync(path.join(process.env.TB_CAPTURE,'440x956-creation-animation-observations.json'),JSON.stringify(evidenceTimes,null,2));
    assert.deepEqual(errors,[]);console.log(kind.name(),viewport,'PASS actual boot/reload, 14 class-sex previews, unique crest/backgrounds, real create and entry');
   }finally{if(!released)release();await page.close()}
  }}finally{await browser.close()}
 }}finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
