'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-elemental-cloth-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts',process.env.TB_CLOTH_BASELINE==='1'?'polish50-elemental-cloth-before':'polish50-elemental-cloth-after'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});
// One isolated checkout, no source edits during either run. The baseline
// server serves the exact v1955 production rig directly from git history;
// every other checkout asset and game rule is identical to the candidate.
const baselineMode=process.env.TB_CLOTH_BASELINE==='1',rigSource=baselineMode?execFileSync('git',['show','9e2963f621586927a4e9ae39e31ecbcfeec20ec7:aaa-perspective-motion.js'],{cwd:root}):fs.readFileSync(path.join(root,'aaa-perspective-motion.js'));
const rigSha=execFileSync('git',['hash-object','--stdin'],{cwd:root,input:rigSource,encoding:'utf8'}).trim();assert.equal(rigSha,baselineMode?'d6c0474c5437a281f10d5b1df84f96d00c81523f':'94046ac0b7df52a306767cdcbaa5f63501716d76','exact before/after rig blob required');console.log('CLOTH_RIG '+rigSha);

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

const cases=[{name:'elemental440',w:440,h:956,stage:92,count:1,mode:'normal',classId:'elemental',gender:'male',motion:true},{name:'elemental375',w:375,h:812,stage:92,count:1,mode:'normal',classId:'elemental',gender:'male',motion:true},{name:'elementalFemale',w:440,h:956,stage:92,count:1,mode:'normal',classId:'elemental',gender:'female',motion:true},{name:'duelistControl',w:440,h:956,stage:92,count:1,mode:'normal',classId:'duelist',gender:'male',motion:true}];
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
 if(test.warm){await page.goto(base+'assets/characters/rear/male-'+test.classId+'.webp',{waitUntil:'load'});await page.locator('img').first().evaluate(img=>img.decode());}
 await page.goto(base+'?localQA=attack-audit',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA анимация',test.classId);const c=e.state.characters[0];c.gender=test.gender;c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=55;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();window.__qaFootScene(test.mode,test.stage,test.count)},test);
 return {page,errors,missing,requests};
}
async function record(browser,test){
 const {page,errors,missing,requests}=await open(browser,test,'baseline');
 try{
  await page.waitForSelector('.new-battle-wrap .new-hero-stage-img',{state:'attached',timeout:30000});
  await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{})))});
  await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('.new-enemy-img')?.naturalWidth);
  await page.waitForTimeout(700);
  const card=page.locator('#cardHand [data-card-play="0"]').first();
  assert(await card.isVisible(),'actual play card button absent');
  const before=await page.evaluate(()=>window.__qaAttackState());const source=before.character.hand[0],enemy=before.battle.enemies[0];
  assert(source&&(source.classId===test.classId||source.class_id===test.classId),'class-specific attack required');
  assert(enemy.hp>0);
  await page.evaluate(()=>{
   window.__qaMotion={events:[],samples:[],start:performance.now(),epoch:Date.now(),done:false};
   document.addEventListener('tb:combat-animation',e=>{if(e.target?.matches?.('.new-hero-stage-img')){let d=e.detail||{};window.__qaMotion.events.push({time:performance.now()-window.__qaMotion.start,className:d.className,duration:d.duration,eventId:d.eventId,impactId:d.impactId,impactHoldMs:d.impactHoldMs,elapsed:d.elapsed});}},true);
   const raf=()=>{const q=window.__qaMotion;if(q.done)return;const stage=document.querySelector('.new-hero-stage'),img=stage?.querySelector('.new-hero-stage-img'),rig=stage?.querySelector('.tb-aaa-motion-rig');if(img){const r=img.getBoundingClientRect(),s=getComputedStyle(img),visible=rig?getComputedStyle(rig):null;const parts=rig?[...rig.querySelectorAll('.tb-aaa-motion-upper,.tb-aaa-motion-part,.tb-aaa-assassin-atlas-canvas')].map(p=>({cls:p.className,transform:getComputedStyle(p).transform,opacity:getComputedStyle(p).opacity})):[];
   const clothNode=rig?.querySelector('.tb-aaa-motion-cloth-tail'),clothMatrix=clothNode?new DOMMatrix(getComputedStyle(clothNode).transform==='none'?undefined:getComputedStyle(clothNode).transform):null,cloth=clothMatrix?{rotation:Math.atan2(clothMatrix.b,clothMatrix.a)*180/Math.PI,display:getComputedStyle(clothNode).display}:null;const footMetrics=[],jointMetrics=[];if(rig&&rig.dataset.rigDirector!=='atlas-30fps'){
    const profile=TowerboundAAASpriteMotion.profileFor(img.currentSrc,{hero:true,classId:stage.dataset.heroClass});
    const W=rig.offsetWidth,H=rig.offsetHeight;
    function transformedPivot(node,pivot,id){if(!node)return;const cs=getComputedStyle(node),m=new DOMMatrix(cs.transform==='none'?undefined:cs.transform),[ox,oy]=cs.transformOrigin.split(' ').map(parseFloat),x=pivot[0]*W/100,y=pivot[1]*H/100,t=m.transformPoint(new DOMPoint(x-ox,y-oy));jointMetrics.push({id,dx:(t.x+ox-x)*200/H,dy:(t.y+oy-y)*200/H});}
    if(profile){transformedPivot(rig.querySelector('.tb-aaa-motion-upper'),[profile.cx,profile.hip],'hip');transformedPivot(rig.querySelector('.tb-aaa-motion-head'),[profile.cx,profile.neck],'neck');if(profile.arm)transformedPivot(rig.querySelector('.tb-aaa-motion-arm'),profile.arm.pivot,'arm');for(const l of (profile.limbs||[]).filter(l=>l.parent==='upper'))transformedPivot(rig.querySelector('.tb-aaa-motion-'+l.id),l.pivot,l.id);}
    for(const limb of (profile?.limbs||[]).filter(l=>l.id.endsWith('-boot'))){const node=rig.querySelector('.tb-aaa-motion-'+limb.id);if(!node)continue;
     const cs=getComputedStyle(node), matrix=new DOMMatrix(cs.transform==='none'?undefined:cs.transform), [ox,oy]=cs.transformOrigin.split(' ').map(parseFloat), point=(xy)=>{const x=xy[0]*W/100,y=xy[1]*H/100,t=matrix.transformPoint(new DOMPoint(x-ox,y-oy));return {dx:(t.x+ox-x)*200/H,dy:(t.y+oy-y)*200/H}};
     const sole=limb.points.filter(p=>p[1]>=95).map(point),pivot=point(limb.pivot);
     footMetrics.push({id:limb.id,sole,pivot,W,H});
    }
   }
   q.samples.push({t:performance.now()-q.start,x:r.x,y:r.y,w:r.width,h:r.height,source:img.currentSrc,sourceOpacity:s.opacity,rig:rig?{...rig.dataset,opacity:visible.opacity,display:visible.display,parts,footMetrics,jointMetrics,cloth,root:{x:rig.offsetLeft,y:rig.offsetTop,w:rig.offsetWidth,h:rig.offsetHeight,transform:visible.transform}}:null});}requestAnimationFrame(raf);};requestAnimationFrame(raf);
  });
  const session=await page.context().newCDPSession(page);const frames=[];
  session.on('Page.screencastFrame',async e=>{frames.push({data:e.data,t:e.metadata.timestamp});try{await session.send('Page.screencastFrameAck',{sessionId:e.sessionId});}catch{}});
  await session.send('Page.startScreencast',{format:'jpeg',quality:67,maxWidth:test.w,maxHeight:test.h,everyNthFrame:1});
  await page.waitForTimeout(240);
  await (test.w<900?card.tap({timeout:15000}):card.click({timeout:15000}));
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
  assert(frames.length>=10,'insufficient real screencast frames '+frames.length);
  assert(frames.at(-1).t-frames[0].t>.6,'too little native screen recording');
  assert.deepEqual(errors,[],'JS errors');assert.deepEqual([...new Set(missing)],[],'missing local assets');
  const dir=path.join(out,test.name);fs.mkdirSync(dir,{recursive:true});
  const lines=[];
  frames.forEach((f,i)=>{const name='frame-'+String(i).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(dir,name),Buffer.from(f.data,'base64'));lines.push("file '"+name+"'");if(i+1<frames.length)lines.push('duration '+Math.max(.016,frames[i+1].t-f.t).toFixed(4));});
  lines.push("file 'frame-"+String(frames.length-1).padStart(4,'0')+".jpg'");
  fs.writeFileSync(path.join(dir,'frames.txt'),lines.join('\n')+'\n');
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:black','-c:v','libx264','-preset','fast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,test.name+'.mp4')],{cwd:dir});
  const strikeSamples=observed.samples.filter(f=>f.rig?.rigPose==='attack'&&f.rig?.rigDirector!=='atlas-30fps');
  const feet=strikeSamples.flatMap(f=>f.rig.footMetrics||[]),footIds=[...new Set(feet.map(f=>f.id))];
  const maxOf=(xs)=>Math.max(0,...xs);const footResult={n:feet.length,ids:footIds,soles:footIds.map(id=>({id,maxSlide200:maxOf(feet.filter(f=>f.id===id).flatMap(f=>f.sole.map(p=>Math.hypot(p.dx,p.dy)))),maxVertical200:maxOf(feet.filter(f=>f.id===id).flatMap(f=>f.sole.map(p=>Math.abs(p.dy)))),maxPivot200:maxOf(feet.filter(f=>f.id===id).map(f=>Math.hypot(f.pivot.dx,f.pivot.dy)))}))};
  const joints=strikeSamples.flatMap(f=>f.rig.jointMetrics||[]),jointIds=[...new Set(joints.map(j=>j.id))];footResult.joints=jointIds.map(id=>({id,max200:maxOf(joints.filter(j=>j.id===id).map(j=>Math.hypot(j.dx,j.dy)))}));
  if(test.classId!=='assassin'){assert(strikeSamples.length>=3&&jointIds.includes('hip')&&jointIds.includes('neck'),'real attack joint samples required');for(const j of footResult.joints)assert(j.max200<=(j.id==='hip'?3.5:1.6),'excessive normalized local joint drift '+JSON.stringify(j));}
  if(test.classId==='assassin'){assert(observed.samples.some(f=>f.rig?.rigDirector==='atlas-30fps')||strikeSamples.length,'approved atlas or existing fallback required');}
  else if(test.classId==='bishop'||test.gender==='female'&&test.classId==='elemental'){assert.equal(feet.length,0,'unsegmented boots should not be invented');}
  else{assert(strikeSamples.length>=3&&feet.length>=3,'real articulated foot samples required');assert.equal(footIds.length,test.classId==='dragonkin'?1:2,'known visible boot tracks');for(const f of footResult.soles){assert(f.maxSlide200<=3.1,'excessive normalized sole slide '+JSON.stringify(f));assert(f.maxVertical200<=1.6,'excessive normalized sole lift '+JSON.stringify(f));assert(f.maxPivot200<=1.0,'excessive joint anchor displacement '+JSON.stringify(f));}}
  const clothSamples=strikeSamples.filter(s=>s.rig.cloth&&s.rig.cloth.display!=='none');const peak=clothSamples.reduce((a,b)=>a==null||Math.abs(b.rig.cloth.rotation)>Math.abs(a.rig.cloth.rotation)?b:a,null),clothResult={samples:clothSamples.length,peakDegrees:peak?.rig.cloth.rotation||0,peakAfterReceipt:peak?peak.t-attack.time:null,contactMs:peak?Number(peak.rig.rigContactMs):null};
  const expected=test.gender==='male'&&(test.classId==='duelist'||!baselineMode);if(expected){assert(clothSamples.length>=3,'visible real fabric track missing');assert(test.classId==='duelist'?clothResult.peakDegrees>1.1&&clothResult.peakDegrees<=1.85:clothResult.peakDegrees<-.85&&clothResult.peakDegrees>=-1.4,'fabric should visibly follow through without large swing');assert(clothResult.peakAfterReceipt>clothResult.contactMs-attack.duration*.08+20,'fabric peaks after contact');assert(observed.samples.some(f=>!f.rig?.cloth&&f.t>peak.t+200),'fabric restored with rig');}else assert.equal(clothSamples.length,0,'cloth only for exact released male base attack');
  const metrics={clothResult,footResult,name:test.name,source:source.id,cardName:source.name,before:{hp:enemy.hp,energy:before.character.currentEnergy,played:before.battle.cardsPlayedThisTurn},after:{hp:after.battle.enemies[0].hp,energy:after.character.currentEnergy,played:after.battle.cardsPlayedThisTurn},attack,frames:frames.length,duration:frames.at(-1).t-frames[0].t,rigSamples:observed.samples.filter(f=>f.rig?.rigPose==='attack'||f.rig?.rigDirector==='atlas-30fps').length,directors:[...new Set(observed.samples.map(f=>f.rig?.rigDirector).filter(Boolean))],asset:observed.samples[0]?.source,jsErrors:errors,missingAssets:missing,videoBytes:fs.statSync(path.join(out,test.name+'.mp4')).size};
  fs.writeFileSync(path.join(out,test.name+'.json'),JSON.stringify({metrics,observed,before,after},null,2));
  if(!baselineMode){const previous=JSON.parse(fs.readFileSync(path.join(root,'artifacts','polish50-elemental-cloth-before',test.name+'.json'),'utf8'));const stable=m=>({source:m.source,cardName:m.cardName,before:m.before,after:m.after,attack:{className:m.attack.className,duration:m.attack.duration,eventId:m.attack.eventId,impactId:m.attack.impactId,impactHoldMs:m.attack.impactHoldMs}});assert.deepEqual(stable(metrics),stable(previous.metrics),'accepted card/HP/energy/receipt exact before and after');const game=x=>({hand:x.character.hand.map(c=>c.id),energy:x.character.currentEnergy,hp:x.character.currentHp??x.character.hp,enemies:x.battle.enemies.map(e=>({hp:e.hp,maxHp:e.maxHp,statuses:e.statuses})),round:x.battle.round,target:x.battle.targetIndex,played:x.battle.cardsPlayedThisTurn});assert.deepEqual(game(before),game(previous.before),'initial battle state identical');assert.deepEqual(game(after),game(previous.after),'result battle state identical');}
  console.log('ATTACK_AUDIT '+JSON.stringify(metrics));
  console.log('CLOTH_METRIC '+test.name+' '+JSON.stringify(clothResult));
  // Actual native frame timing + full screen video available as the QA output.
  if(process.env.QA_LOG_VIDEO==='1'){const data=fs.readFileSync(path.join(out,test.name+'.mp4')).toString('base64');for(let i=0;i<data.length;i+=16000)console.log('ATTACK_VIDEO '+test.name+' '+(i/16000)+' '+data.slice(i,i+16000));}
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
 if(f==='aaa-perspective-motion.js')return body('application/javascript',rigSource,'no-store');
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',fixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))serverMissing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{const results=[];for(const test of cases)results.push(await record(browser,test));fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2));console.log('PASS_ALL '+results.length);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
