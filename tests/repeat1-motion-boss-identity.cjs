'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-boss-signature-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts','polish50-boss-signature'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaBossState=()=>JSON.parse(JSON.stringify({battle,character:live()}));window.__qaBossScene=(stage,gate)=>{const c=live(),q=TowerboundBalanceQA;q.startStage(stage);if(gate){const plan=engine.setExpeditionEncounter(c.id,'elite',true,false);beginExpeditionBattle(plan,true);}};window.__qaBossIsolate=()=>{const c=live();if(!battle)throw Error('Missing actual battle');const boss=battle.enemies.find(e=>e.type==='boss');if(!boss)throw Error('Missing canonical boss');battle.enemies=[boss];battle.count=1;battle.targetIndex=boss.index;selectBattleTarget(boss.index,false);c.run.playerHp=engine.maxHp(c);planEnemyIntents();render();return {boss:boss.mobId,archetype:boss.bossArchetype,intent:boss.intent};};}`;
const fixture=original.replace(key,key+hook);
// The progression module increments real elapsed-playtime once per 10 s.
// Freeze ONLY this independently scheduled accounting tick in synthetic
// QA, not engine/battle/animation timers; boot/auth tracking remains live.
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';
assert.equal(progressionSource.split(playTick).length,2,'expected exact independent playtime accounting interval');
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');

// Four canonical campaign bosses + five actual expedition gate families,
// and three natural action coverage cases. No forced boss action or fake rig.
const cases=[['queen',10,false,'abyss-queen','blade'],['patriarch',20,false,'ash-patriarch','staff'],['colossus',30,false,'bone-colossus','colossus'],['root',60,false,'root-titan','root'],['beast',15,true,'warden-21','beast'],['oracle',25,true,'warden-22','oracle'],['winged',65,true,'warden-25','winged'],['serpent',85,true,'warden-27','serpent'],['tentacle',115,true,'warden-29','tentacle'],['double',105,true,'warden-28','blade'],['mirror',125,true,'warden-30','serpent'],['summon',100,false,'heart-of-tower','colossus']].map(([name,stage,gate,identity,family])=>({name,stage,gate,identity,family,w:440,h:956,classId:'assassin',gender:'male',motion:true}));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
const media=(f)=>/\.(mp3|wav|ogg|mp4)$/i.test(f);
async function open(browser,test,variant){
 const page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:test.motion?'no-preference':'reduce'});
 const errors=[],missing=[];
 page.on('pageerror',err=>errors.push(String(err)));
 const requests=[];
 page.on('request',r=>{if(/assets\/characters\/rear\//.test(r.url()))requests.push({type:'request',url:r.url(),t:Date.now()});});
 page.on('response',r=>{if(/assets\/characters\/rear\//.test(r.url()))requests.push({type:'response',url:r.url(),status:r.status(),t:Date.now()});});
 serverMissing=missing;
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');});
 
 await page.goto(base+'?localQA=attack-audit',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA анимация',test.classId);const c=e.state.characters[0];c.gender=test.gender;c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=100;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();window.__qaBossScene(test.stage,test.gate)},test);
 return {page,errors,missing,requests};
}
async function record(browser,test){
 const {page,errors,missing}=await open(browser,test,'baseline');
 try{
  await page.waitForFunction(t=>{const b=window.__qaBossState?.().battle;return b?.enemies?.some(e=>e.type==='boss'&&(!t.gate||e.mobId===t.identity))&&document.querySelector('.tb-boss-enemy .new-enemy-img')},test,{timeout:30000});
  const init=await page.evaluate(()=>window.__qaBossIsolate());
  await page.waitForSelector('.tb-boss-enemy .new-enemy-img',{state:'attached',timeout:30000});
  await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{})))});
  await page.waitForFunction(()=>document.querySelector('.tb-boss-enemy .new-enemy-img')?.naturalWidth&&document.querySelector('.new-hero-stage-img')?.naturalWidth);
  // Wait until initial intro presentation expires; actual enemy turn is independent.
  await page.waitForTimeout(1000);
  const before=await page.evaluate(()=>window.__qaBossState()),boss=before.battle.enemies[0],source=await page.locator('.tb-boss-enemy .new-enemy-img').first().evaluate(img=>({url:img.currentSrc,profile:TowerboundBossMotion.profileFor(img.currentSrc),intent:img.parentElement.dataset.tbBossAction||null}));
  assert.equal(boss.type,'boss');assert.equal(boss.bossArchetype,test.identity,'canonical boss archetype');assert.equal(source.profile?.id,test.identity,'canonical actual art profile');assert.equal(source.profile?.family,test.family,'actual motion family');assert(boss.intent?.type,'announced boss intent missing');
  await page.evaluate(()=>{window.__qaBossMotion={events:[],samples:[],start:performance.now(),done:false};document.addEventListener('tb:combat-animation',e=>{if(e.target?.matches?.('.tb-boss-enemy .new-enemy-img')){let d=e.detail||{};window.__qaBossMotion.events.push({time:performance.now()-window.__qaBossMotion.start,className:d.className,duration:d.duration,eventId:d.eventId,impactId:d.impactId,bossAction:d.bossAction,elapsed:d.elapsed});}},true);const raf=()=>{const q=window.__qaBossMotion;if(q.done)return;const actor=document.querySelector('.tb-boss-enemy'),img=actor?.querySelector('.new-enemy-img'),rig=actor?.querySelector('.tb-boss-rig');if(img){const s=getComputedStyle(img),parts=rig?[...rig.querySelectorAll('.tb-boss-rig-upper,.tb-boss-rig-ground,.tb-boss-rig-head,.tb-boss-rig-limb,.tb-boss-rig-arm')].map(p=>({cls:p.className,transform:getComputedStyle(p).transform,opacity:getComputedStyle(p).opacity})):[];q.samples.push({t:performance.now()-q.start,sourceOpacity:s.opacity,rig:rig?{...rig.dataset,parts,opacity:getComputedStyle(rig).opacity}:null});}requestAnimationFrame(raf)};requestAnimationFrame(raf);});
  const session=await page.context().newCDPSession(page),frames=[];session.on('Page.screencastFrame',async e=>{frames.push({data:e.data,t:e.metadata.timestamp});try{await session.send('Page.screencastFrameAck',{sessionId:e.sessionId})}catch(_){}});await session.send('Page.startScreencast',{format:'jpeg',quality:67,maxWidth:test.w,maxHeight:test.h,everyNthFrame:1});
  await page.waitForTimeout(180);const end=page.locator('#endturn').first();assert(await end.isVisible()&&await end.isEnabled(),'actual End Turn button unavailable');await end.tap({timeout:15000});
  await page.waitForFunction(()=>window.__qaBossState().battle?.enemies?.some(e=>e.type==='boss'&&Number(e.turnsTaken)>=1),{timeout:15000});await page.waitForTimeout(1500);await session.send('Page.stopScreencast');const observed=await page.evaluate(()=>{window.__qaBossMotion.done=true;return window.__qaBossMotion}),after=await page.evaluate(()=>window.__qaBossState()),finalBoss=after.battle?.enemies?.find(e=>e.type==='boss');
  assert(finalBoss&&Number(finalBoss.turnsTaken)===Number(boss.turnsTaken||0)+1,'one accepted real enemy turn');assert.deepEqual(errors,[],'JS errors');assert.deepEqual([...new Set(missing)],[],'missing assets');const events=observed.events.filter(e=>e.className?.startsWith('tb-enemy-attack-'));const samples=observed.samples.filter(f=>f.rig?.bossRigPose==='attack');const actions=[...new Set(samples.map(f=>f.rig.bossRigAction))],identities=[...new Set(samples.map(f=>f.rig.bossRigIdentity))];const durations=[...new Set(events.map(e=>e.duration))];const upper=samples.flatMap(f=>f.rig.parts.filter(p=>p.cls==='tb-boss-rig-upper').map(p=>p.transform));const grounded=samples.flatMap(f=>f.rig.parts.filter(p=>p.cls.includes('tb-boss-rig-ground')).map(p=>p.transform));
  // Capture diagnostics even if the native rig is absent or mismatched; do not
  // invent a success by directly calling the presentation controller.
  const metrics={name:test.name,stage:test.stage,gate:test.gate,identity:test.identity,family:test.family,asset:source.url,announced:{type:boss.intent.type,hits:boss.intent.hits,label:boss.intent.label,detail:boss.intent.bossDetails},before:{heroHP:before.character.run.playerHp,bossHP:boss.hp,bossShield:boss.shield,count:before.battle.enemies.length,turns:boss.turnsTaken},after:{heroHP:after.character.run.playerHp,bossHP:finalBoss.hp,bossShield:finalBoss.shield,count:after.battle.enemies.length,turns:finalBoss.turnsTaken},events,actions,identities,durations,rigSamples:samples.length,distinctUpperTransforms:new Set(upper).size,groundedTransforms:[...new Set(grounded)],frames:frames.length,errors,missing};console.log('BOSS_SIGNATURE '+JSON.stringify(metrics));
  assert(frames.length>=10,'insufficient actual frames');const dir=path.join(out,test.name);fs.mkdirSync(dir,{recursive:true});const lines=[];frames.forEach((f,i)=>{const name='frame-'+String(i).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));lines.push("file '"+name+"'");if(i+1<frames.length)lines.push('duration '+Math.max(.016,frames[i+1].t-f.t).toFixed(4));});lines.push("file 'frame-"+String(frames.length-1).padStart(4,'0')+".jpg'");fs.writeFileSync(path.join(dir,'frames.txt'),lines.join('\n')+'\n');execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:black','-c:v','libx264','-preset','fast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,test.name+'.mp4')],{cwd:dir});fs.writeFileSync(path.join(out,test.name+'.json'),JSON.stringify({metrics,observed,before,after},null,2));
  if(process.env.QA_LOG_VIDEO==='1'){const data=fs.readFileSync(path.join(out,test.name+'.mp4')).toString('base64');for(let i=0;i<data.length;i+=16000)console.log('BOSS_VIDEO '+test.name+' '+(i/16000)+' '+data.slice(i,i+16000));}
  return metrics;
 }finally{await page.close();}
}
// Actual loopback origin with normal HTTP caching, unlike Playwright routing
// which suppresses browser caching. No external traffic or actual account.
let serverMissing=[];
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(media(f)){res.writeHead(204);return res.end();}
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',fixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))serverMissing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{const results=[];for(const test of cases)results.push(await record(browser,test));fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2));const gaps=results.filter(x=>!x.events.length||x.rigSamples<3||x.distinctUpperTransforms<2||!x.identities.includes(x.identity)||!x.actions.includes(x.announced.type));console.log('BOSS_SIGNATURE_SUMMARY '+JSON.stringify({checked:results.length,gaps:gaps.map(x=>({name:x.name,action:x.announced.type,events:x.events.length,samples:x.rigSamples,actions:x.actions,identity:x.identities,transforms:x.distinctUpperTransforms}))}));assert.equal(gaps.length,0,'native pose/announced action mismatch');console.log('PASS_ALL '+results.length);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
