'use strict';
// Local fixture establishes two normal cards on a durable enemy. All actions
// use browser input and the actual accepted card resolver; never live saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright'),{LOCAL_CLOUD}=require('./visual210-p2-native.cjs'),{startClip}=require('./visual210-native-capture.cjs');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),instrumented=source.replace(' boot();',` window.__assassinAtlasQA={live,battle:()=>battle,prepareStrike(){const c=live(),b=battle;const strike=CARD_DATABASE.strike;if(!strike||!b)throw Error('Missing actual strike fixture');c.currentEnergy=3;c.hand=[0,1].map(i=>({...JSON.parse(JSON.stringify(strike)),instanceId:'atlas-native-strike-'+i}));for(const e of b.enemies){e.hp=e.maxHp=Math.max(5000,Number(e.maxHp)||0);e.shield=0;e.weakness=null;e.resistance=null;}b.enemyHp=b.enemy.hp;b.enemyMax=b.enemy.maxHp;render();}};boot();`);
assert.notEqual(source,instrumented);
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname),f=path.resolve(root,'.'+name);if(!f.startsWith(root+path.sep))return res.writeHead(403).end();try{const bytes=name==='/rpg-rework-ui.js'?instrumented:name==='/towerbound-cloud.js'?LOCAL_CLOUD:fs.readFileSync(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(bytes);}catch(_){res.writeHead(404).end();}});
const scenarios=[
 {id:'base-full',w:440,h:956,expected:'atlas'},
 {id:'base-narrow',w:375,h:812,expected:'atlas'},
 {id:'base-short',w:440,h:770,expected:'atlas'},
 {id:'base-mid',w:390,h:844,expected:'atlas'},
 {id:'base-desktop',w:1440,h:900,desktop:true,expected:'atlas'},
 {id:'female',w:440,h:956,gender:'female',expected:'legacy'},
 {id:'specialized',w:440,h:956,branch:'bleed',expected:'legacy'},
 {id:'reduced',w:375,h:812,reduce:true,expected:'none'},
 {id:'failed-atlas',w:440,h:956,fail:true,expected:'legacy'},
 {id:'rapid',w:440,h:956,expected:'atlas',rapid:true},
 {id:'hide',w:440,h:956,expected:'atlas',hide:true}
];
const selected=process.env.TB_ATLAS_CASE?scenarios.filter(x=>x.id===process.env.TB_ATLAS_CASE):scenarios;
async function run(browser,url,caseInfo){
 const {id,w,h,desktop,gender='male',branch='',reduce,fail,expected,rapid,hide}=caseInfo;
 const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:1,reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:'block'}),page=await ctx.newPage(),errors=[],atlasRequests=[];
 try{
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>{const u=r.request().url();if(!u.startsWith(url)||/\.(mp3|wav|ogg|m4a|aac)(\?|$)/i.test(u))return r.abort();if(u.includes('/motion/male-assassin-v1/')){atlasRequests.push(u);if(fail)return r.fulfill({status:404,body:'missing'});}return r.continue();});
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;window.__TB_BALANCE_SYNC_TURNS=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&window.__assassinAtlasQA&&window.TowerboundCloud?.savesReady,{},{timeout:90000});await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
  await page.evaluate(({gender,branch})=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Аудит', 'assassin',gender);if(branch)qa.prepareSpecialization(branch,20);const c=window.__assassinAtlasQA.live();c.run.active=true;c.run.mapEvents[1]=null;qa.startStage(1);window.__assassinAtlasQA.prepareStrike();},{gender,branch});
  await page.waitForFunction(()=>{const img=document.querySelector('.new-hero-stage-img');return img?.complete&&img.naturalWidth&&document.querySelector('.card-image')?.complete;},{},{timeout:60000});
  if(expected==='atlas')await page.waitForFunction(()=>TowerboundAAASpriteMotion.assassinAtlasStatus().ready,{},{timeout:30000});
  else if(fail)await page.waitForFunction(()=>TowerboundAAASpriteMotion.assassinAtlasStatus().failed,{},{timeout:30000});
  const before=await page.evaluate(()=>({hp:__assassinAtlasQA.battle().enemies.map(e=>e.hp),cards:__assassinAtlasQA.battle().cardsPlayedThisTurn,energy:__assassinAtlasQA.live().currentEnergy,art:document.querySelector('.new-hero-stage-img').getAttribute('src')}));
  await page.evaluate(()=>{window.__atlasEvidence={frames:[],events:[],legacy:[],maxSlots:0,maxDecoded:0};const ev=window.__atlasEvidence;document.addEventListener('tb:combat-animation',e=>{if(e.detail.className==='tb-attack-assassin')ev.events.push({...e.detail,cards:__assassinAtlasQA.battle()?.cardsPlayedThisTurn});},true);
   let until=performance.now()+8000,last='';const scan=()=>{const r=document.querySelector('.new-hero-stage .tb-aaa-assassin-prerender'),legacy=document.querySelector('.new-hero-stage .tb-aaa-motion-rig:not(.tb-aaa-assassin-prerender)[data-rig-pose="attack"]');const status=TowerboundAAASpriteMotion.assassinAtlasStatus();ev.maxDecoded=Math.max(ev.maxDecoded,status.decoded);ev.maxSlots=Math.max(ev.maxSlots,TowerboundAAASpriteMotion.slotStatus().active);if(r){const frame=r.dataset.atlasFrame,key=r.dataset.rigEvent+':'+frame;if(key!==last){last=key;const canvas=r.querySelector('canvas'),rect=r.getBoundingClientRect(),source=r.parentElement.querySelector('.new-hero-stage-img');ev.frames.push({at:performance.now(),frame:Number(frame),receipt:r.dataset.rigEvent,impact:r.dataset.rigImpactReceipt,opacity:getComputedStyle(source).opacity,width:rect.width,height:rect.height,canvas:canvas.width+'x'+canvas.height,overlap:!!legacy,count:document.querySelectorAll('.tb-aaa-assassin-prerender').length});}}if(legacy)ev.legacy.push(legacy.dataset.rigEvent||'waapi');if(performance.now()<until)requestAnimationFrame(scan);};requestAnimationFrame(scan);});
  const touch=async()=>{const card=page.locator('#cardHand [data-card-play="0"]').first();await card.waitFor();const r=await card.evaluate(e=>{const q=e.getBoundingClientRect(),x=q.x+q.width*.5,y=q.y+q.height*.46;return {x,y,hit:e.contains(document.elementFromPoint(x,y))};});assert.ok(r.hit,'real card hit target');if(desktop)await page.mouse.click(r.x,r.y);else await page.touchscreen.tap(r.x,r.y);};
  if(process.env.TB_ATLAS_CAPTURE&&id==='base-full'){fs.mkdirSync(process.env.TB_ATLAS_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_ATLAS_CAPTURE,'base-idle.png')});}
  const stopClip=await startClip(page,process.env.TB_ATLAS_CAPTURE,id,{enabled:!!process.env.TB_ATLAS_CAPTURE&&id==='base-full'&&process.env.TB_BROWSER!=='webkit',tail:0});
  await touch();await page.waitForFunction(n=>__assassinAtlasQA.battle()?.cardsPlayedThisTurn>n,before.cards,{timeout:10000});
  if(expected==='atlas'){
   await page.waitForFunction(()=>__atlasEvidence.frames.length>=2,{},{timeout:5000});
   if(hide){await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!document.querySelector('.tb-aaa-assassin-prerender')&&getComputedStyle(document.querySelector('.new-hero-stage-img')).opacity==='1');}
   else if(rapid){await page.waitForFunction(()=>!__assassinAtlasQA.battle()?.isCardAnimating&&document.querySelector('#cardHand [data-card-play="0"]'));await touch();await page.waitForFunction(n=>__assassinAtlasQA.battle()?.cardsPlayedThisTurn>=n+2,before.cards,{timeout:10000});}
   else{await page.waitForFunction(()=>__atlasEvidence.frames.some(f=>f.frame>=65),{},{timeout:6000});}
  }else if(expected==='legacy')await page.waitForFunction(()=>__atlasEvidence.legacy.length>0,{},{timeout:6000});
  await stopClip();await page.waitForTimeout(1700);
  const result=await page.evaluate(()=>({hp:__assassinAtlasQA.battle()?.enemies.map(e=>e.hp),cards:__assassinAtlasQA.battle()?.cardsPlayedThisTurn,energy:__assassinAtlasQA.live().currentEnergy,ev:__atlasEvidence,atlas:TowerboundAAASpriteMotion.assassinAtlasStatus(),source:document.querySelector('.new-hero-stage-img')?.getAttribute('src'),remaining:document.querySelectorAll('.tb-aaa-assassin-prerender').length,sourceVisible:getComputedStyle(document.querySelector('.new-hero-stage-img')).opacity}));
  assert.ok(result.hp.some((hp,i)=>hp<before.hp[i]),'actual damage');assert.equal(result.cards,before.cards+(rapid?2:1));assert.equal(result.energy,before.energy-(rapid?2:1));assert.equal(result.source,before.art);assert.equal(result.remaining,0);assert.equal(result.sourceVisible,'1');assert.ok(result.ev.maxSlots<=2);assert.ok(result.ev.maxDecoded<=2);
  if(expected==='atlas'){assert.ok(result.ev.events.some(e=>e.eventId&&e.impactId),'actual accepted impact');assert.ok(result.ev.frames.every(f=>f.opacity==='0'&&!f.overlap&&f.count===1&&f.canvas==='296x320'&&f.width>20&&f.height>20&&result.ev.events.some(e=>String(e.eventId)===f.receipt&&String(e.impactId)===f.impact)));if(!rapid)assert.equal(new Set(result.ev.frames.map(f=>f.receipt)).size,1,'one accepted atlas receipt');
   else {const sequences=new Map();for(const f of result.ev.frames){const previous=sequences.get(f.receipt);assert.ok(previous===undefined||f.frame>previous,'no restarted receipt');sequences.set(f.receipt,f.frame);}assert.ok(sequences.size<=2);assert.ok(result.ev.events.filter(e=>e.impactId).length>=2,'two actual accepted receipts');}
   if(!hide&&!rapid){assert.ok(result.ev.frames.length>=18,JSON.stringify(result.ev.frames));assert.ok(result.ev.frames.at(-1).frame>=65);assert.ok(result.ev.frames.at(-1).at-result.ev.frames[0].at>=1250,'original source active motion cadence');}}
  else {assert.equal(result.ev.frames.length,0);if(!fail)assert.equal(atlasRequests.length,0,'ineligible art never requests atlas');if(reduce)assert.equal(result.ev.legacy.length,0);}
  assert.deepEqual(errors,[]);await page.evaluate(()=>TowerboundReworkUI.showMap());await page.locator('.new-hero-stage-img').waitFor({state:'detached'});assert.equal(await page.locator('.tb-aaa-assassin-prerender').count(),0);
  if(process.env.TB_ATLAS_CAPTURE)fs.writeFileSync(path.join(process.env.TB_ATLAS_CAPTURE,id+'.json'),JSON.stringify({before,result,atlasRequests},null,2));
  console.log('ASSASSIN_NATIVE',id,JSON.stringify({cards:result.cards,energy:result.energy,frames:result.ev.frames.length,first:result.ev.frames[0]?.frame,last:result.ev.frames.at(-1)?.frame,maxDecoded:result.ev.maxDecoded,legacy:result.ev.legacy.length,requests:atlasRequests.length,maxSlots:result.ev.maxSlots}));
 }finally{await ctx.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;let browser;try{browser=await (process.env.TB_BROWSER==='webkit'?webkit:chromium).launch({headless:true,...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),...(process.env.TB_BROWSER==='webkit'?{}:{args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']})});for(const c of selected)await run(browser,url,c);}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
