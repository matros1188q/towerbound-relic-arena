'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-perspective-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts','polish50-dragonkin-grip'),base='http://127.0.0.1:8123/';
const ref=process.env.QA_BASE_REF;assert(ref,'Set QA_BASE_REF to exact original main ref');const originalMotion=execFileSync('git',['show',ref+':aaa-perspective-motion.js'],{encoding:'utf8'}),candidateMotion=fs.readFileSync(path.join(root,'aaa-perspective-motion.js'),'utf8');
fs.mkdirSync(out,{recursive:true});
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaAttackState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaFootScene=(mode,stage,count)=>{const c=live(),q=TowerboundBalanceQA;q.startStage(stage);const source=battle.enemies.slice();battle.enemies=[{...JSON.parse(JSON.stringify(source[0])),index:0}];battle.targetIndex=0;selectBattleTarget(0,false);planEnemyIntents();const candidates=Object.values(CARD_DATABASE).filter(card=>card&&deckClassScope(c,card)&&(card.classId===c.classId||card.class_id===c.classId)&&Number(card.cost)>=0&&Number(card.cost)<=3&&Number(cardEffects(card).damage)>0&&!card.costX&&!card.isXCost&&cardChoiceOptions(card,c,battle.enemies[0],battle).length===1);candidates.sort((a,b)=>Math.abs(Number(a.cost)-1)-Math.abs(Number(b.cost)-1)||Number(cardEffects(b).damage)-Number(cardEffects(a).damage)||a.id.localeCompare(b.id));const card=candidates[0];if(!card)throw Error('Missing class-specific attack candidate '+c.classId);c.hand=[createCardInstance(card.id),createCardInstance('defend'),createCardInstance('dash')];c.currentEnergy=3;render();};}`;
const fixture=original.replace(key,key+hook);
// The progression module increments real elapsed-playtime once per 10 s.
// Freeze ONLY this independently scheduled accounting tick in synthetic
// QA, not engine/battle/animation timers; boot/auth tracking remains live.
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';
assert.equal(progressionSource.split(playTick).length,2,'expected exact independent playtime accounting interval');
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');

const cfg=(name,classId,w,h)=>({name,classId,w,h,stage:92,count:1,mode:'normal',gender:'male',motion:true});
const cases=[cfg('dragonkin440','dragonkin',440,956),cfg('dragonkin375','dragonkin',375,812),cfg('dragonkin1440','dragonkin',1440,900),cfg('assassin-control','assassin',440,956),cfg('elemental-control','elemental',440,956)];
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
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;const realDate=Date.now.bind(Date);Date.now=()=>window.__qaFixtureDate??realDate();window.__qaFixtureDate=1798600000000;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');});
 if(test.warm){await page.goto(base+'assets/characters/rear/male-'+test.classId+'.webp',{waitUntil:'load'});await page.locator('img').first().evaluate(img=>img.decode());}
 await page.goto(base+'?localQA=attack-audit',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA анимация',test.classId);const c=e.state.characters[0];c.gender=test.gender;c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=55;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();window.__qaFootScene(test.mode,test.stage,test.count)},test);
 return {page,errors,missing,requests};
}
async function record(browser,test){
 const {page,errors,missing,requests}=await open(browser,test,test.variant);
 try{
  await page.waitForSelector('.new-battle-wrap .new-hero-stage-img',{state:'attached',timeout:30000});
  await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{})))});
  await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('.new-enemy-img')?.naturalWidth);
  await page.waitForTimeout(700);
  const card=page.locator('#cardHand [data-card-play="0"]').first();
  assert(await card.isVisible(),'actual play card button absent');
  const before=await page.evaluate(()=>{window.__qaFixtureDate=null;return window.__qaAttackState();});
  const coverage=test.classId==='dragonkin'?await page.evaluate(()=>{
   const img=document.querySelector('.new-hero-stage-img'),p=TowerboundAAASpriteMotion.profileFor(img.currentSrc,{hero:true,classId:'dragonkin'}),grip=p.limbs.find(l=>l.id==='grip');
   const cn=document.createElement('canvas');cn.width=img.naturalWidth;cn.height=img.naturalHeight;const ctx=cn.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const rgba=ctx.getImageData(0,0,cn.width,cn.height).data,poly=new Path2D();grip.points.forEach(([x,y],i)=>poly[i?'lineTo':'moveTo'](x*cn.width/100,y*cn.height/100));poly.closePath();
   let total=0,miss=0,brightMiss=0,cloak=0;for(let y=0;y<cn.height;y++)for(let x=0;x<cn.width;x++){const i=4*(y*cn.width+x);if(rgba[i+3]<=20)continue;const inside=ctx.isPointInPath(poly,x+.5,y+.5);if(x<.305*cn.width&&y>.53*cn.height&&y<.777*cn.height){total++;if(!inside){miss++;if(rgba[i]>150)brightMiss++;}}if(y>.58*cn.height&&x>.365*cn.width&&inside)cloak++;}
   return{total,miss,brightMiss,cloak,dims:[cn.width,cn.height],polygon:grip.points,pivot:grip.pivot};}):null;
  if(coverage){assert.deepEqual(coverage.dims,[680,872]);assert.deepEqual(coverage.pivot,[42,26]);assert(coverage.total>18000);
   if(test.variant==='before'){assert(coverage.miss>1300&&coverage.brightMiss>900,'original source mask defect not reproduced');}
   else{assert.equal(coverage.miss,0,'some authored hammer pixels still left behind');assert.equal(coverage.brightMiss,0);assert.equal(coverage.cloak,0,'new mask grabs unrelated lower torso/cloth');}}
const source=before.character.hand[0],enemy=before.battle.enemies[0];
  assert(source&&(source.classId===test.classId||source.class_id===test.classId),'class-specific attack required');
  assert(enemy.hp>0);
  await page.evaluate(()=>{
   window.__qaMotion={events:[],samples:[],start:performance.now(),epoch:Date.now(),done:false};
   document.addEventListener('tb:combat-animation',e=>{if(e.target?.matches?.('.new-hero-stage-img')){let d=e.detail||{};window.__qaMotion.events.push({time:performance.now()-window.__qaMotion.start,className:d.className,duration:d.duration,eventId:d.eventId,impactId:d.impactId,impactHoldMs:d.impactHoldMs,elapsed:d.elapsed});}},true);
   const raf=()=>{const q=window.__qaMotion;if(q.done)return;const stage=document.querySelector('.new-hero-stage'),img=stage?.querySelector('.new-hero-stage-img'),rig=stage?.querySelector('.tb-aaa-motion-rig');if(img){const r=img.getBoundingClientRect(),s=getComputedStyle(img),visible=rig?getComputedStyle(rig):null;const parts=rig?[...rig.querySelectorAll('.tb-aaa-motion-upper,.tb-aaa-motion-part,.tb-aaa-assassin-atlas-canvas')].map(p=>({cls:p.className,transform:getComputedStyle(p).transform,opacity:getComputedStyle(p).opacity,clipPath:p.classList.contains('tb-aaa-motion-grip')?getComputedStyle(p).clipPath:null})):[];q.samples.push({t:performance.now()-q.start,x:r.x,y:r.y,w:r.width,h:r.height,source:img.currentSrc,sourceOpacity:s.opacity,rig:rig?{...rig.dataset,opacity:visible.opacity,display:visible.display,parts}:null});}requestAnimationFrame(raf);};requestAnimationFrame(raf);
  });
  const session=await page.context().newCDPSession(page);const frames=[];
  session.on('Page.screencastFrame',async e=>{frames.push({data:e.data,t:e.metadata.timestamp});try{await session.send('Page.screencastFrameAck',{sessionId:e.sessionId});}catch{}});
  await session.send('Page.startScreencast',{format:'jpeg',quality:67,maxWidth:test.w,maxHeight:test.h,everyNthFrame:1});
  await page.waitForTimeout(240);
  if(test.w<900)await card.tap({timeout:15000});else await card.click({timeout:15000});
  await page.waitForFunction(n=>window.__qaAttackState().battle.cardsPlayedThisTurn>n,before.battle.cardsPlayedThisTurn,{timeout:15000});
  await page.waitForTimeout(1300);
  await session.send('Page.stopScreencast');
  const observed=await page.evaluate(()=>{window.__qaMotion.done=true;return window.__qaMotion;});
  const after=await page.evaluate(()=>window.__qaAttackState());
  const attack=observed.events.find(e=>e.className==='tb-attack-'+test.classId);
  assert(attack,'real class attack receipt absent '+JSON.stringify(observed.events));
  assert.equal(after.battle.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+1,'exactly one accepted card');
  assert(after.battle.enemies[0].hp<enemy.hp,'real card damage expected');
  assert(after.battle.enemies[0].hp>0,'nonfatal baseline required');
  assert(observed.samples.some(f=>f.rig?.rigPose==='attack'||f.rig?.rigDirector==='atlas-30fps'),'no native attack rig seen: '+JSON.stringify(observed.samples.slice(-2)));
  if(coverage){const rendered=observed.samples.find(f=>f.rig?.rigPose==='attack'&&f.rig.parts?.some(p=>p.clipPath?.startsWith('polygon(')));assert(rendered,'canonical grip mask not applied in real animated DOM');const clip=rendered.rig.parts.find(p=>p.clipPath?.startsWith('polygon(')).clipPath;
   const values=[...clip.matchAll(/([-\d.]+)%/g)].map(m=>Number(m[1]));assert.deepEqual(values,coverage.polygon.flat(),'actual GSAP grip uses different source polygon');}
  assert(frames.length>=10,'insufficient real screencast frames '+frames.length);
  assert(frames.at(-1).t-frames[0].t>.6,'too little native screen recording');
  assert.deepEqual(errors,[],'JS errors');assert.deepEqual([...new Set(missing)],[],'missing local assets');
  const label=test.name+'-'+test.variant;const dir=path.join(out,label);fs.mkdirSync(dir,{recursive:true});
  const lines=[];
  frames.forEach((f,i)=>{const name='frame-'+String(i).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));lines.push("file '"+name+"'");if(i+1<frames.length)lines.push('duration '+Math.max(.016,frames[i+1].t-f.t).toFixed(4));});
  lines.push("file 'frame-"+String(frames.length-1).padStart(4,'0')+".jpg'");
  fs.writeFileSync(path.join(dir,'frames.txt'),lines.join('\n')+'\n');
  const encode=process.env.QA_SKIP_ENCODE!=='1';if(encode)execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=30','-c:v','libx264','-preset','fast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,label+'.mp4')],{cwd:dir});
  const metrics={name:test.name,variant:test.variant,coverage,source:source.id,cardName:source.name,before:{hp:enemy.hp,energy:before.character.currentEnergy,played:before.battle.cardsPlayedThisTurn},after:{hp:after.battle.enemies[0].hp,energy:after.character.currentEnergy,played:after.battle.cardsPlayedThisTurn},attack,frames:frames.length,duration:frames.at(-1).t-frames[0].t,rigSamples:observed.samples.filter(f=>f.rig?.rigPose==='attack'||f.rig?.rigDirector==='atlas-30fps').length,directors:[...new Set(observed.samples.map(f=>f.rig?.rigDirector).filter(Boolean))],asset:observed.samples[0]?.source,jsErrors:errors,missingAssets:missing,videoBytes:encode?fs.statSync(path.join(out,label+'.mp4')).size:0,actualFrameBytes:frames.reduce((n,f)=>n+Buffer.from(f.data,'base64').length,0)};
  fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify({metrics,observed,before,after},null,2));
  console.log('ATTACK_AUDIT '+JSON.stringify(metrics));
  console.log('ATTACK_TIMELINE '+test.name+' '+JSON.stringify({events:observed.events,requests:requests.filter(r=>r.url.endsWith('male-'+test.classId+'.webp')).map(r=>({...r,t:r.t-observed.epoch})),samples:observed.samples.map(f=>({t:Math.round(f.t),sourceOpacity:f.sourceOpacity,rigMode:f.rig?.rigMode||null,rigPose:f.rig?.rigPose||null,director:f.rig?.rigDirector||null,rigOpacity:f.rig?.opacity||null,rigDisplay:f.rig?.display||null,parts:f.rig?.parts?.length||0}))}));
  // Actual native frame timing + full screen video available as the QA output.
  if(encode&&process.env.QA_LOG_VIDEO==='1'&&test.name==='dragonkin440'){const data=fs.readFileSync(path.join(out,label+'.mp4')).toString('base64');for(let i=0;i<data.length;i+=16000)console.log('ATTACK_VIDEO '+label+' '+(i/16000)+' '+data.slice(i,i+16000));}
  // Compare entire battle/character/account JSON. The only permitted variable
  // is the wall-clock presentation timestamps from exactly three proven
  // logger functions: combatLog(Date.now), expeditionLog(Date.now), and
  // character combatLog(now()). Everything else remains byte-for-byte data
  // equal, including the complete log entry fields, message order and content.
  const logState=(entries,key)=>{if(entries===undefined)return entries;assert(Array.isArray(entries),'expected log entries');let last=-Infinity;return entries.map(entry=>{assert(Number.isFinite(entry[key])&&entry[key]>=last,'invalid '+key+' combat-log timestamp');last=entry[key];const {[key]:timestamp,...rest}=entry;return rest;});};
  const state=s=>{const copy=JSON.parse(JSON.stringify(s));copy.battle.combatLog=logState(copy.battle.combatLog,'time');copy.character.combatLog=logState(copy.character.combatLog,'at');copy.character.run.expeditionLog=logState(copy.character.run.expeditionLog,'time');return copy;};
  return {metrics,before:state(before),after:state(after)};
 }finally{await page.close();}
}
// Actual loopback origin with normal HTTP caching, unlike Playwright routing
// which suppresses browser caching. No external traffic or actual account.
let serverMissing=[],serverMotionVariant='before';
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(media(f)){res.writeHead(204);return res.end();}
 if(f==='aaa-perspective-motion.js')return body('application/javascript',serverMotionVariant==='before'?originalMotion:candidateMotion,'no-store');
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',fixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))serverMissing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{const results=[];for(const test of cases){serverMotionVariant='before';const before=await record(browser,{...test,variant:'before'});serverMotionVariant='after';const after=await record(browser,{...test,variant:'after'});assert.deepEqual(after.before,before.before,'exact actor/battle input differs '+test.name);assert.deepEqual(after.after,before.after,'exact actor/battle output differs '+test.name);assert.deepEqual({source:after.metrics.source,before:after.metrics.before,after:after.metrics.after,duration:after.metrics.attack.duration,hold:after.metrics.attack.impactHoldMs,directors:after.metrics.directors},{source:before.metrics.source,before:before.metrics.before,after:before.metrics.after,duration:before.metrics.attack.duration,hold:before.metrics.attack.impactHoldMs,directors:before.metrics.directors});results.push({name:test.name,before:before.metrics,after:after.metrics});console.log('EXACT_ACTOR_STATE_PASS '+test.name);}fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2));console.log('PASS_ALL '+results.length);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
