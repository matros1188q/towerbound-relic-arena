'use strict';
// Read-only actual native idle/breathing audit, synthetic local state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'qa-artifacts','polish50-pet-preference'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});const ref=process.env.QA_BASE_REF;assert(ref,'exact baseline ref');const baselinePet=execFileSync('git',['show',ref+':familiar-life.js'],{encoding:'utf8'});let variant='before';
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaIdleState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaIdleCanonicalize=()=>{const c=live();c.id='qa-idle-canonical';selectedId=c.id;engine.state.activeCharacterId=c.id;};window.__qaIdleBattle=(test)=>{const c=live(),q=TowerboundBalanceQA;c.run.offeredModifierIds=['glass_cannon','iron_skin','last_stand'];engine.setRunModifier(c.id,'last_stand');q.startStage(test.stage);if(!battle)throw Error('Missing canonical battle');render();const arena=root.querySelector('.new-battle-wrap');if(!arena)throw Error('Missing actual arena');window.TowerboundPveWorldArt.sync(arena,arenaLocationForStage(test.stage),test.pet,test.age);};window.__qaIdleReopen=(test)=>{TowerboundBalanceQA.startStage(test.stage);render();const arena=root.querySelector('.new-battle-wrap');window.TowerboundPveWorldArt.sync(arena,arenaLocationForStage(test.stage),test.pet,test.age);};}`;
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
 ...baseCases.slice(0,5).map(x=>({...x,mode:'battle',gender:'male',w:440,h:956,stage:92,toggle:true})),
 {...baseCases[0],name:'wolf-rapid',mode:'battle',gender:'female',w:375,h:812,stage:92,toggle:true,rapid:true},
 {...baseCases[1],name:'golem-initial-reduced',mode:'battle',gender:'female',w:375,h:812,stage:92,toggle:true,reduced:true},
 {...baseCases[2],name:'raven-reduced-control',mode:'battle',gender:'male',w:440,h:956,stage:92,reduced:true},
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
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');if(f==='familiar-life.js'&&variant==='before')return body('application/javascript',baselinePet,'no-store');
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
  await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('.tb-world-companion img')?.naturalWidth,null,{timeout:20000});
  if(!test.reduced)await page.waitForFunction(()=>{const c=document.querySelector('.tb-world-companion canvas.pet-motion'),i=document.querySelector('.tb-world-companion img');return !!c&&getComputedStyle(i).visibility==='hidden';},null,{timeout:15000});
  await page.waitForTimeout(1000);
  const state=await page.evaluate(()=>JSON.stringify(window.__qaIdleState()));
  const sample=async(n=8)=>{return await page.evaluate(async n=>{const rows=[],hash=a=>{let h=2166136261;for(let i=0;i<a.length;i+=7)h=Math.imul(h^a[i],16777619);return h>>>0;};for(let k=0;k<n;k++){const fig=document.querySelector('.tb-world-companion'),img=fig?.querySelector('img'),canvas=fig?.querySelector('canvas.pet-motion'),c=canvas?.getContext('2d'),css=img&&getComputedStyle(img),r=fig?.getBoundingClientRect();let pix=null;if(c){const data=c.getImageData(0,0,canvas.width,canvas.height).data;let opaque=0;for(let i=3;i<data.length;i+=4)if(data[i]>100)opaque++;pix={hash:hash(data),opaque};}rows.push({source:css?.visibility,animation:css?.animationName,src:img?.currentSrc,ground:fig?.dataset.tbGroundCompanion||null,scale:img?.style.scale,rotate:img?.style.rotate,fig:r&&[r.x,r.y,r.width,r.height],layout:fig&&[fig.offsetLeft,fig.offsetTop,fig.offsetWidth,fig.offsetHeight,fig.style.left,fig.style.top,fig.style.width,fig.style.height],count:fig?.querySelectorAll('canvas.pet-motion').length||0,canvasVisible:!!canvas&&getComputedStyle(canvas).visibility==='visible',pixels:pix});if(k+1<n)await new Promise(r=>setTimeout(r,110));}return rows;},n)};
  const before=await sample();const inspect=rows=>({countMax:Math.max(...rows.map(x=>x.count)),canvasVisible:rows.filter(x=>x.canvasVisible).length,sourceVisible:rows.filter(x=>x.source==='visible').length,sourceHidden:rows.filter(x=>x.source==='hidden').length,distinct:new Set(rows.filter(x=>x.pixels?.opaque>0).map(x=>x.pixels.hash)).size,src:rows[0].src,ground:rows[0].ground,scale:rows[0].scale,rotate:rows[0].rotate,fig:rows[0].fig,layout:rows[0].layout});
  const initial=inspect(before);let reduced=null,restored=null,rapid=null;
  await page.screenshot({path:path.join(out,test.name+'-'+variant+'-initial.jpg'),type:'jpeg',quality:80});
  if(test.toggle){
   if(!test.reduced)await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(250);reduced=inspect(await sample(4));
   assert(reduced.countMax===0&&reduced.sourceVisible===4&&reduced.distinct===0,'reduced mode static source no canvas');
   await page.screenshot({path:path.join(out,test.name+'-'+variant+'-reduced.jpg'),type:'jpeg',quality:80});
   await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(350);const restoredRows=await sample();restored=inspect(restoredRows);
   await page.screenshot({path:path.join(out,test.name+'-'+variant+'-restored-a.jpg'),type:'jpeg',quality:80});await page.waitForTimeout(550);await page.screenshot({path:path.join(out,test.name+'-'+variant+'-restored-b.jpg'),type:'jpeg',quality:80});
   assert.equal(restored.src,initial.src);assert.equal(restored.ground,initial.ground);assert.equal(restored.scale,initial.scale);assert.equal(restored.rotate,initial.rotate);assert.deepEqual(restored.layout,initial.layout,'exact authored CSS/layout geometry');const figDelta=Math.max(...restored.fig.map((x,i)=>Math.abs(x-initial.fig[i])));assert(figDelta<=.5,'same visual geometry within half CSS pixel: '+figDelta);
   if(variant==='after'){assert.equal(restored.countMax,1,'exactly one live rig after normal re-enabled');assert.equal(restored.sourceHidden,8);assert.equal(restored.canvasVisible,8);assert(restored.distinct>=5,'actual restored canvas pixels visibly advance');}
   if(test.rapid){const toggles=[];for(let i=0;i<3;i++){await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(90);toggles.push(inspect(await sample(1)));await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(90);toggles.push(inspect(await sample(1)));}rapid=inspect(await sample());assert(toggles.every(t=>t.countMax<=1),'no duplicate canvas during rapid toggle');if(variant==='after')assert(rapid.countMax===1&&rapid.distinct>=5&&rapid.sourceHidden===8,'rapid toggles restore without stale canvas');}
  }else assert(initial.countMax===0&&initial.sourceVisible===8,'initial reduced preference respected');
  const statesEqual=state===await page.evaluate(()=>JSON.stringify(window.__qaIdleState()));assert(statesEqual,'visual preference changes must not alter battle or saved state');
  // The actual existing screen transition disposes the pet canvas; a normal
  // revisit of this synthetic saved floor uses the original battle loader.
  await page.evaluate(()=>TowerboundReworkUI.showMap());await page.waitForTimeout(200);const exitCount=await page.locator('.tb-world-companion canvas.pet-motion').count();assert.equal(exitCount,0,'no connected rig after leaving scene');
  if(test.toggle){await page.evaluate(t=>window.__qaIdleReopen(t),test);await page.waitForFunction(()=>document.querySelector('.tb-world-companion img')?.naturalWidth,null,{timeout:15000});await page.waitForTimeout(500);const reopened=inspect(await sample(4));assert(reopened.countMax===1&&reopened.sourceHidden===4&&reopened.distinct>=3,'normal revisit has exactly one animated familiar');}
  const metrics={variant,name:test.name,initial,reduced,restored,rapid,statesEqual,exitCount,errors,missing};console.log('PET_PREFERENCE_AUDIT',JSON.stringify(metrics));assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);fs.writeFileSync(path.join(out,test.name+'-'+variant+'.json'),JSON.stringify(metrics,null,2));return metrics;
 }finally{await page.close();}
}
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{for(const t of cases){variant='before';const a=await record(browser,t);variant='after';const b=await record(browser,t);assert.equal(a.initial.src,b.initial.src);assert.equal(a.initial.ground,b.initial.ground);assert.deepEqual(a.initial.layout,b.initial.layout,'exact paired authored layout');const initialFigDelta=Math.max(...a.initial.fig.map((x,i)=>Math.abs(x-b.initial.fig[i])));assert(initialFigDelta<=.5,'paired visual geometry within half CSS pixel: '+initialFigDelta);console.log('PET_PREFERENCE_PAIR',JSON.stringify({name:t.name,before:a.restored,after:b.restored}));}}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
