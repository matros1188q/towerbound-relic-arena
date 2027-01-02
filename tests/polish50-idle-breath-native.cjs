'use strict';
// Read-only actual native idle/breathing audit, synthetic local state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'qa-artifacts','polish50-idle-breath'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaIdleState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaIdleCanonicalize=()=>{const c=live();c.id='qa-idle-canonical';selectedId=c.id;engine.state.activeCharacterId=c.id;};window.__qaIdleBattle=(test)=>{const c=live(),q=TowerboundBalanceQA;c.run.offeredModifierIds=['glass_cannon','iron_skin','last_stand'];engine.setRunModifier(c.id,'last_stand');q.startStage(test.stage);if(!battle)throw Error('Missing canonical battle');render();const arena=root.querySelector('.new-battle-wrap');if(!arena)throw Error('Missing actual arena');window.TowerboundPveWorldArt.sync(arena,arenaLocationForStage(test.stage),test.pet,test.age);};}`;
const fixture=original.replace(key,key+hook);
const liraSource=fs.readFileSync(path.join(root,'lira-companion.js'),'utf8'),liraKey='window.TowerboundLira={open:showManual,';assert.equal(liraSource.split(liraKey).length,2);
const liraFixture=liraSource.replace(liraKey,"if(window.__TB_BALANCE_TEST_MODE){window.__qaIdleLira=(id)=>{const line=allStoryLines().concat(relationshipScenes).find(x=>x.id===id);if(!line)throw Error('Missing canonical line');hide(true);const snap=inspect();if(snap?.character)stateFor(snap);show(line);return {id:line.id,mood:line.mood};};}"+liraKey);
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';assert.equal(progressionSource.split(playTick).length,2);
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');
const baseCases=[
 {name:'assassin-wolf',classId:'assassin',branch:'poison',pet:'wolf',age:1},
 {name:'bishop-golem',classId:'bishop',branch:'healing',pet:'golem',age:2},
 {name:'dragonkin-raven',classId:'dragonkin',branch:'fire_dragon',pet:'raven',age:3},
 {name:'destroyer-bat',classId:'destroyer',branch:'greatsword',pet:'bat',age:2},
 {name:'elemental-owl',classId:'elemental',branch:'water',pet:'owl',age:3},
 {name:'duelist-wolf',classId:'duelist',branch:'rapier',pet:'wolf',age:4},
 {name:'shaman-golem',classId:'shaman',branch:'spirits',pet:'golem',age:5},
];
const cases=[
 ...baseCases.map(x=>({...x,mode:'battle',gender:'male',w:440,h:956,stage:92})),
 ...baseCases.map(x=>({...x,name:x.name+'-female',mode:'battle',gender:'female',w:375,h:812,stage:92})),
 {...baseCases[0],name:'wolf-reduced-toggle',mode:'battle',gender:'male',w:375,h:812,stage:92,toggle:true},
 {...baseCases[1],name:'golem-reduced',mode:'battle',gender:'male',w:440,h:956,stage:92,reduced:true},
 {name:'lira-smirk-idle',mode:'lira',id:'route_treasure_claimed',mood:'smirk',w:390,h:844},
 {name:'lira-laugh-idle',mode:'lira',id:'combo',mood:'laugh',w:440,h:770},
 {name:'lira-annoyed-idle',mode:'lira',id:'elite',mood:'annoyed',w:375,h:812},
 {name:'lira-flirt-idle',mode:'lira',id:'floor20',mood:'flirt',w:1280,h:720},
 {name:'lira-reduced-idle',mode:'lira',id:'floor5',mood:'laugh',w:440,h:956,reduced:true},
].filter(x=>!process.env.QA_IDLE_CASE||process.env.QA_IDLE_CASE===x.name);assert(cases.length);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
let missing=[];
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(/\.(mp3|wav|ogg|mp4)$/i.test(f)){res.writeHead(204);return res.end();}
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',fixture,'no-store');
 if(f==='lira-companion.js')return body('application/javascript',liraFixture,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))missing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
async function open(browser,test){
 missing=[];const errors=[],page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:test.reduced?'reduce':'no-preference'});page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');localStorage.setItem('tb_lira_voice_enabled','0');});
 await page.goto(base+'?localQA=idle-breath',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundLiraLive&&window.TowerboundPveWorldArt&&window.TowerboundAAASpriteMotion,null,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA покой',test.classId||'assassin',test.gender||'male');window.__qaIdleCanonicalize();q.prepareSpecialization(test.branch||'poison',55);const c=e.state.characters[0];c.progress.highestEver=250;c.progress.currentStage=test.stage||92;if(test.pet)c.towerTrail={...c.towerTrail,familiar:test.pet};c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira.close(true);TowerboundSpeech.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();if(test.mode==='lira')window.__qaIdleLira(test.id);else window.__qaIdleBattle(test)},test);
 await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.race([Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,6000))]);});
 return {page,errors};
}
async function record(browser,test){
 const {page,errors}=await open(browser,test);try{
 if(test.mode==='battle'){await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('.tb-world-companion img')?.naturalWidth,null,{timeout:20000});}
 else{await page.waitForFunction(()=>document.querySelector('.tb-lira-portrait img')?.naturalWidth,null,{timeout:20000});if(!test.reduced)await page.waitForFunction(()=>TowerboundLiraLive.status().running,null,{timeout:20000});}
 // The mount/entrance is intentionally excluded only until actual content
 // is decoded. All natural idle loops and their live handoff remain active.
 const state=await page.evaluate(()=>JSON.stringify(window.__qaIdleState()));
 await page.evaluate(test=>{
  const q=window.__idleTrace={samples:[],start:performance.now(),done:false};
  const rect=e=>{const r=e?.getBoundingClientRect();return r?[r.x,r.y,r.width,r.height,r.bottom]:null;};
  const css=e=>{const x=e&&getComputedStyle(e);return x?{opacity:x.opacity,visibility:x.visibility,display:x.display,animation:x.animationName,scale:x.scale,translate:x.translate,rotate:x.rotate,transform:x.transform}:null;};
  const hash=(ctx,x,y,w,h)=>{x=Math.max(0,Math.floor(x));y=Math.max(0,Math.floor(y));w=Math.max(1,Math.min(ctx.canvas.width-x,Math.floor(w)));h=Math.max(1,Math.min(ctx.canvas.height-y,Math.floor(h)));const a=ctx.getImageData(x,y,w,h).data;let v=2166136261;for(let i=0;i<a.length;i+=7)v=Math.imul(v^a[i],16777619);return v>>>0;};
  const alpha=(canvas)=>{const ctx=canvas.getContext('2d'),a=ctx.getImageData(0,0,canvas.width,canvas.height).data,w=canvas.width,h=canvas.height;let x0=w,x1=-1,y0=h,y1=-1,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>100){n++;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}const box=canvas.getBoundingClientRect();return {x0,y0,x1,y1,n,screenBottom:box.top+box.height*(y1+1)/h,screenLeft:box.left+box.width*x0/w};};
  const sample=()=>{if(q.done)return;try{
   if(test.mode==='battle'){
    const hero=document.querySelector('.new-hero-stage-img'),parent=hero?.parentElement,rig=parent?.querySelector('.tb-aaa-motion-rig'),fig=document.querySelector('.tb-world-companion'),pet=fig?.querySelector('img'),canvas=fig?.querySelector('canvas.pet-motion'),parts=rig?[...rig.querySelectorAll('i,span')].map(e=>({class:e.className,transform:getComputedStyle(e).transform,box:rect(e)})):[],petCanvas=canvas?.getContext('2d');
    q.samples.push({t:performance.now()-q.start,hero:{src:hero?.currentSrc,complete:hero?.complete,natural:hero?.naturalWidth,rect:rect(hero),css:css(hero),parent:rect(parent),rig:rig?{pose:rig.dataset.rigPose,rect:rect(rig),css:css(rig),parts}:null},pet:{src:pet?.currentSrc,complete:pet?.complete,natural:pet?.naturalWidth,rect:rect(pet),css:css(pet),fig:rect(fig),ground:fig?.dataset.tbGroundCompanion,canvas:canvas?{rect:rect(canvas),css:css(canvas),alpha:alpha(canvas),hash:hash(petCanvas,0,0,canvas.width,canvas.height)}:null}});
   }else{
    const panel=document.querySelector('.tb-lira-pop'),canvas=panel?.querySelector('canvas.tb-lira-live-portrait'),r=TowerboundLiraLive.status(),profile=TowerboundLiraLive.PROFILES[test.mood],ctx=canvas?.getContext('2d');let pixels=null;
    if(ctx&&profile){const sx=canvas.width/576,sy=canvas.height/768,region=(v)=>hash(ctx,(v[0]-v[2]/2)*sx,(v[1]-v[3]/2)*sy,v[2]*sx,v[3]*sy);pixels={body:region(profile.torso),eyes:profile.eyes.map(region),mouth:region(profile.mouth)};}
    q.samples.push({t:performance.now()-q.start,r,pixels,canvas:!!canvas,css:css(canvas),img:css(panel?.querySelector('.tb-lira-portrait img')),speech:TowerboundSpeech.isPlaying()});
   }
  }catch(e){(q.errors??=[]).push(String(e))}setTimeout(sample,85);};sample();
 },test);
 const cdp=await page.context().newCDPSession(page),frames=[];cdp.on('Page.screencastFrame',async e=>{frames.push({t:e.metadata.timestamp,wall:Date.now(),data:e.data});try{await cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId})}catch(_){}});await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth:test.w,maxHeight:test.h,everyNthFrame:2});
 await page.waitForTimeout(test.reduced?3000:6800);
 let toggle=null;if(test.toggle){
  const before=await page.evaluate(()=>({canvas:!!document.querySelector('.tb-world-companion canvas.pet-motion'),source:getComputedStyle(document.querySelector('.tb-world-companion img')).visibility,hero:getComputedStyle(document.querySelector('.new-hero-stage-img')).animationName}));
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(500);
  const reduced=await page.evaluate(()=>({canvas:!!document.querySelector('.tb-world-companion canvas.pet-motion'),source:getComputedStyle(document.querySelector('.tb-world-companion img')).visibility,hero:getComputedStyle(document.querySelector('.new-hero-stage-img')).animationName}));
  await page.screenshot({path:path.join(out,test.name+'-reduced.jpg'),type:'jpeg',quality:80});
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(2200);
  const restored=await page.evaluate(()=>({canvas:!!document.querySelector('.tb-world-companion canvas.pet-motion'),source:getComputedStyle(document.querySelector('.tb-world-companion img')).visibility,hero:getComputedStyle(document.querySelector('.new-hero-stage-img')).animationName}));
  await page.screenshot({path:path.join(out,test.name+'-restored.jpg'),type:'jpeg',quality:80});toggle={before,reduced,restored};
 }
 await cdp.send('Page.stopScreencast');const trace=await page.evaluate(()=>{window.__idleTrace.done=true;return window.__idleTrace;});
 const statesEqual=state===await page.evaluate(()=>JSON.stringify(window.__qaIdleState()));const steady=trace.samples.filter(s=>s.t>400);
 let metrics={name:test.name,test,frames:frames.length,samples:trace.samples.length,statesEqual,toggle,errors,missing,traceErrors:trace.errors||[]};
 const range=a=>a.length?{min:Math.min(...a),max:Math.max(...a),span:Math.max(...a)-Math.min(...a)}:null;
 if(test.mode==='battle'){
  const ready=steady.filter(s=>s.hero?.natural&&s.pet?.natural),visible=e=>e&&e.visibility==='visible'&&e.display!=='none'&&Number(e.opacity)>.12;
  const heroVisible=ready.filter(s=>visible(s.hero.css)||s.hero.rig&&visible(s.hero.rig.css)),petVisible=ready.filter(s=>visible(s.pet.css)||s.pet.canvas&&visible(s.pet.canvas.css)),rigSamples=ready.filter(s=>s.hero.rig?.pose==='idle'),petCanvases=ready.filter(s=>s.pet.canvas&&visible(s.pet.canvas.css)),petHashes=[...new Set(petCanvases.map(s=>s.pet.canvas.hash))];
  Object.assign(metrics,{ready:ready.length,heroVisible:heroVisible.length,petVisible:petVisible.length,heroSource:ready[0]?.hero.src,petSource:ready[0]?.pet.src,heroIdleNames:[...new Set(ready.map(s=>s.hero.css?.animation))],heroScale:[...new Set(ready.map(s=>s.hero.css?.scale))],rigSamples:rigSamples.length,rigPartMoves:[...new Set(rigSamples.flatMap(s=>s.hero.rig.parts.map(p=>p.transform)))].length,heroSole:range(ready.map(s=>s.hero.rect?.[4]).filter(Number.isFinite)),heroParent:range(ready.map(s=>s.hero.parent?.[4]).filter(Number.isFinite)),petCanvases:petCanvases.length,petDistinctPixels:petHashes.length,petAlphaPixels:range(petCanvases.map(s=>s.pet.canvas.alpha.n)),petPawBottom:range(petCanvases.map(s=>s.pet.canvas.alpha.screenBottom)),petGround:ready[0]?.pet.ground});
  assert(ready.length>10&&heroVisible.length>0&&petVisible.length>0,'actual native actor presentation');if(test.reduced){assert.equal(petCanvases.length,0);assert.equal(rigSamples.length,0);}
 }else{
  const actual=steady.filter(s=>s.pixels&&s.css?.visibility==='visible');Object.assign(metrics,{mood:test.mood,canvasFrames:actual.length,breath:range(actual.map(s=>s.r.breath)),shoulder:range(actual.map(s=>s.r.shoulder)),blinks:Math.max(0,...actual.map(s=>s.r.blinks)),bodyHashes:new Set(actual.map(s=>s.pixels.body)).size,eyeHashes:new Set(actual.flatMap(s=>s.pixels.eyes)).size,mouthHashes:new Set(actual.map(s=>s.pixels.mouth)).size,mouthPose:[...new Set(actual.map(s=>s.r.mouthShape))],speaking:steady.some(s=>s.speech||s.r.speaking||s.r.mouth>0)});
  assert(!metrics.speaking,'idle audit uses no voice or mouth animation');if(test.reduced)assert.equal(actual.length,0);else assert(actual.length>10,'actual portrait canvas');
 }
 console.log('IDLE_AUDIT',JSON.stringify(metrics));console.log('IDLE_TIMELINE',JSON.stringify(trace.samples.map(s=>test.mode==='battle'?{t:Math.round(s.t),hero:s.hero,pet:s.pet}:{t:Math.round(s.t),r:s.r,pixels:s.pixels,canvas:s.canvas,css:s.css,img:s.img})));
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(trace.errors||[],[]);assert(statesEqual,'idle motion must not change actual game state');if(test.reduced&&test.mode==='lira'){const p=await page.evaluate(()=>{const img=document.querySelector('.tb-lira-portrait img'),s=getComputedStyle(img),r=img.getBoundingClientRect();return {decoded:img.complete&&img.naturalWidth>0,visible:s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>.12,box:[r.width,r.height],canvas:!!document.querySelector('canvas.tb-lira-live-portrait')};});assert(p.decoded&&p.visible&&p.box.every(x=>x>0)&&!p.canvas,'actual reduced static portrait visible');const proof=await page.screenshot({path:path.join(out,test.name+'-native.jpg'),type:'jpeg',quality:80});assert(proof.length>15000,'direct static compositor screenshot');console.log('IDLE_STATIC_PROOF',JSON.stringify(p));}else assert(frames.length>4,'actual compositor frames');
 fs.writeFileSync(path.join(out,test.name+'.json'),JSON.stringify({metrics,trace,frames:frames.map(({data,...f})=>f)},null,2));
 for(const [name,index] of [['start',0],['middle',Math.floor(frames.length/2)],['end',frames.length-1]])if(frames[index])fs.writeFileSync(path.join(out,test.name+'-'+name+'.jpg'),Buffer.from(frames[index].data,'base64'));
 await page.screenshot({path:path.join(out,test.name+'-native.jpg'),type:'jpeg',quality:80});
 }finally{await page.close();}
}
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{for(const t of cases)await record(browser,t);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
