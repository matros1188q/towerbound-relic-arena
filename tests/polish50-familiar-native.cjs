'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-familiar-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts','polish50-familiar'),base='http://towerbound.qa.local/',ref=process.env.QA_BASE_REF||'c331c9a1ce93bf90fa7b623937a1caf8499394ce';
fs.mkdirSync(out,{recursive:true});
const old=(f)=>execFileSync('git',['show',ref+':'+f],{encoding:'utf8',maxBuffer:10*1024*1024});
const baseline={'pve-world-art.js':old('pve-world-art.js'),'combat-reference-arena.css':old('combat-reference-arena.css')};
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaPetState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaPetRefresh=(species,age)=>{const arena=root.querySelector('.new-battle-wrap');window.TowerboundPveWorldArt.sync(arena,arenaLocationForStage(battle.stage),species,age);};window.__qaPetScene=(mode,stage,count,species,age)=>{const c=live(),q=TowerboundBalanceQA;if(mode==='guildRaid'||mode==='dailyBoss'){const plan=engine.beginStage(c.id,stage);setupTemporaryBossBattle(c,plan,{[mode]:true,name:'QA Страж',hp:2400,damage:38});render();}else q.startStage(stage);if(count&&mode==='normal'){const source=battle.enemies.slice();battle.enemies=Array.from({length:count},(_,i)=>({...JSON.parse(JSON.stringify(source[i%source.length])),index:i}));battle.targetIndex=0;selectBattleTarget(0,false);planEnemyIntents();}if(!battle)throw Error('No battle');render();const arena=root.querySelector('.new-battle-wrap');if(!arena)throw Error('No arena');window.TowerboundPveWorldArt.sync(arena,arenaLocationForStage(stage),species,age);};}`;
const fixture=original.replace(key,key+hook);
const cases=[
 {name:'user-wolf1-375-motion',w:375,h:812,stage:3,count:1,mode:'normal',classId:'bishop',pet:'wolf',age:1,motion:true},
 {name:'wolf1-440-reduced',w:440,h:956,stage:3,count:1,mode:'normal',classId:'bishop',pet:'wolf',age:1,motion:false},
 {name:'wolf3-eight-440',w:440,h:956,stage:222,count:8,mode:'normal',classId:'assassin',pet:'wolf',age:3,motion:true},
 {name:'golem2-desktop',w:1440,h:900,stage:92,count:5,mode:'normal',classId:'destroyer',pet:'golem',age:2,motion:false},
 {name:'wolf5-guild-375',w:375,h:812,stage:92,count:0,mode:'guildRaid',classId:'shaman',pet:'wolf',age:5,motion:false},
 {name:'raven2-unchanged',w:440,h:956,stage:32,count:3,mode:'normal',classId:'shaman',pet:'raven',age:2,motion:false}
];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
const media=(f)=>/\.(mp3|wav|ogg|mp4)$/i.test(f);
async function open(browser,test,variant){
 const page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:test.motion?'no-preference':'reduce'});
 const errors=[],missing=[];
 page.on('pageerror',err=>errors.push(String(err)));
 await page.route('**/*',async r=>{
  const u=r.request().url();
  if(!u.startsWith(base)){if(u.includes('phaser.min.js')){try{return await r.fulfill({path:require.resolve('phaser/dist/phaser.min.js'),contentType:'application/javascript'})}catch{}}return r.abort();}
  const f=decodeURIComponent(u.slice(base.length).split('?')[0])||'index.html';
  if(media(f))return r.abort();
  if(f==='towerbound-cloud.js')return r.fulfill({contentType:'application/javascript',body:cloud});
  if(f==='rpg-rework-ui.js')return r.fulfill({contentType:'application/javascript',body:fixture});
  if(variant==='before'&&Object.hasOwn(baseline,f))return r.fulfill({contentType:mime[path.extname(f)],body:baseline[f]});
  const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
  if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))missing.push(f);return r.abort();}
  return r.fulfill({path:local,contentType:mime[path.extname(local)]||'application/octet-stream'});
 });
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;const realNow=Date.now.bind(Date);Date.now=()=>window.__qaFixedNow??realNow();window.__qaFixedNow=1798600000000;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');});
 await page.goto(base+'?localQA=familiar',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA фамильяр',test.classId);const c=e.state.characters[0];c.gender='male';c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=55;c.towerTrail={...c.towerTrail,familiar:test.pet};c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();window.__qaPetScene(test.mode,test.stage,test.count,test.pet,test.age)},test);
 return {page,errors,missing};
}
async function captureOnce(session,test,variant){
 const {page,errors,missing}=session;
 await page.waitForSelector('.new-battle-wrap .tb-world-companion img',{state:'attached',timeout:30000});
 await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{})))});
 await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('.tb-world-companion img')?.naturalWidth,null,{timeout:15000});
 if(test.motion)await page.waitForFunction(()=>{const canvas=document.querySelector('.tb-world-companion canvas.pet-motion'),img=document.querySelector('.tb-world-companion img');return !!canvas&&canvas.getBoundingClientRect().width>0&&canvas.getBoundingClientRect().height>0&&getComputedStyle(canvas).visibility==='visible'&&getComputedStyle(img).visibility==='hidden';},null,{timeout:15000});else await page.waitForFunction(()=>getComputedStyle(document.querySelector('.tb-world-companion img')).visibility==='visible',null,{timeout:15000});
 const grounded=test.pet==='wolf'||test.pet==='golem';
 if(variant==='after'&&grounded)await page.waitForSelector('.tb-world-companion[data-tb-ground-companion=true]',{state:'attached',timeout:15000});
 // Do not reset the entrance animation: it starts at opacity zero. Wait
 // for the composed battle to be visibly ready, and freeze only the actor
 // idle animations (not the enclosing UI or the live familiar canvas).
 await page.waitForTimeout(1100);
 await page.waitForFunction(()=>{const host=document.querySelector('.new-battle-wrap'),field=host?.querySelector('.new-battle-middle');if(!host||!field)return false;for(let e=field;e;e=e.parentElement){const s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none'||Number(s.opacity)<.95)return false;}const b=field.getBoundingClientRect(),hit=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,b.x+b.width*.5)),Math.max(0,Math.min(innerHeight-1,b.y+b.height*.5)));return !!hit&&host.contains(hit);},null,{timeout:15000});
 await page.evaluate(()=>{window.__qaPausedAnimations=window.__qaPausedAnimations||[];for(const a of document.getAnimations())if(a.playState==='running'){a.pause();window.__qaPausedAnimations.push(a);}});
 await page.waitForTimeout(100);
 const snapshot=()=>page.evaluate(()=>JSON.stringify(window.__qaPetState()));
 const state=await snapshot();
 const metrics=await page.evaluate(()=>{
  const host=document.querySelector('.new-battle-wrap'),field=host.querySelector('.new-battle-middle'),hero=field.querySelector('.new-hero-stage-img'),fig=field.querySelector('.tb-world-companion'),img=fig.querySelector('img'),canvas=fig.querySelector('canvas.pet-motion'),art=canvas&&getComputedStyle(img).visibility==='hidden'?canvas:img;
  const r=e=>{const a=e?.getBoundingClientRect();return a?{x:a.x,y:a.y,left:a.left,top:a.top,right:a.right,bottom:a.bottom,w:a.width,h:a.height}:null};
  function alphaBox(node){
   const natural=node.tagName==='CANVAS'?[node.width,node.height]:[node.naturalWidth,node.naturalHeight],c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(node,0,0,64,64);const pixels=ctx.getImageData(0,0,64,64).data;let x0=64,y0=64,x1=-1,y1=-1;
   for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(pixels[(y*64+x)*4+3]>100){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
   const box=r(node),s=getComputedStyle(node),scale=Math.min(box.w/natural[0],box.h/natural[1]),w=natural[0]*scale,h=natural[1]*scale,xy=s.objectPosition.split(' ').map(v=>parseFloat(v)/100),x=box.left+(box.w-w)*(Number.isFinite(xy[0])?xy[0]:.5),y=box.top+(box.h-h)*(Number.isFinite(xy[1])?xy[1]:.5),flip=s.scale.startsWith('-');
   if(x1<0)return null;return {left:x+w*(flip?1-(x1+1)/64:x0/64),right:x+w*(flip?1-x0/64:(x1+1)/64),top:y+h*y0/64,bottom:y+h*(y1+1)/64,w:w*(x1-x0+1)/64,h:h*(y1-y0+1)/64};
  }
  const enemies=[...field.querySelectorAll('.new-enemy-item')].map(e=>({art:alphaBox(e.querySelector('.new-enemy-img')),box:r(e.querySelector('.new-enemy-img')),hp:e.querySelector('.new-enemy-hp-text')?.textContent,intent:e.querySelector('.new-enemy-intent')?.textContent,status:e.querySelector('.new-enemy-statuses')?.textContent,selected:e.classList.contains('selected'),id:e.dataset.enemyId,filter:getComputedStyle(e.querySelector('.new-enemy-img')).filter,slot:e.dataset.perspectiveSlot}));
  const hud=field.querySelector('.new-hero-side'),p=alphaBox(art),h=alphaBox(hero),bbox=r(field),hudRect=r(hud),floor=Math.min(h.bottom,hudRect?.h?Math.max(bbox.top,hudRect.top-4):bbox.bottom-4,bbox.bottom-4);
  const a=window.__qaPetState(),b=a.battle,c=a.character;
  const layout=e=>{const s=getComputedStyle(e);return {left:e.offsetLeft,top:e.offsetTop,width:e.offsetWidth,height:e.offsetHeight,cssWidth:s.width,cssHeight:s.height,objectFit:s.objectFit,objectPosition:s.objectPosition,src:e.getAttribute('src')}};return {field:bbox,hero:h,heroRect:r(hero),heroLayout:layout(hero),heroStageLayout:layout(hero.closest('.new-hero-stage')),pet:p,petRect:r(fig),artKind:art.tagName,src:img.getAttribute('src'),age:fig.dataset.age,species:fig.dataset.creature,ground:fig.dataset.tbGroundCompanion||null,ring:getComputedStyle(fig,'::before').backgroundImage,rotate:getComputedStyle(art).rotate,scale:getComputedStyle(art).scale,hit:getComputedStyle(fig).pointerEvents,hud:hudRect,floor,footError:Math.abs(p.bottom-floor),enemies,canonical:{stage:b.stage,targetIndex:b.targetIndex,heroHP:c.run.playerHp,energy:c.currentEnergy,deck:c.deck.map(x=>typeof x==='string'?x:x.id||x.cardId),hand:c.hand.map(x=>typeof x==='string'?x:x.id||x.cardId),trail:c.towerTrail,familiar:fig.dataset.creature,enemies:b.enemies.map(x=>({mobId:x.mobId,id:x.id,hp:x.hp,maxHp:x.maxHp,alive:x.alive,intent:x.intent,status:x.statuses}))}};
 });
 // Prove the actual visible foe pixels are rendered, not merely a decoded,
 // hidden source or an empty rig container. Hide only that actor's art for a
 // temporary diagnostic capture; leave HUD, target rings and all state intact.
 const enemyNodes='.new-enemy-img,.tb-mob-motion-rig,.tb-boss-rig,.tb-aaa-motion-rig';
 const heroNodes='.new-hero-stage-img,.tb-aaa-motion-rig';
 const proof=await page.screenshot({type:'png'});
 const targets=[{label:'hero',box:metrics.hero,nodes:page.locator('.new-hero-stage').locator(heroNodes),proofTarget:metrics},
  ...metrics.enemies.map((e,i)=>({label:'enemy '+i,box:e.art||e.box,nodes:page.locator('.new-enemy-item').nth(i).locator(enemyNodes),proofTarget:e}))];
 for(const target of targets){
  const {label,box,nodes,proofTarget}=target;if(!box)throw Error('Missing art alpha box '+label);
  assert(await nodes.count()>0,'missing render node '+label);
  const pinned=await nodes.elementHandles(); const originals=await page.evaluate(es=>es.map(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect(),data={prop:el.style.getPropertyValue('visibility'),priority:el.style.getPropertyPriority('visibility'),visible:s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>.12&&r.width>0&&r.height>0,cls:String(el.className)};el.style.setProperty('visibility','hidden','important');return data;}),pinned);
  let hidden,stable;
  try{hidden=await page.screenshot({type:'png'});const current=await nodes.elementHandles();stable=await page.evaluate(({pinned,current})=>pinned.length===current.length&&pinned.every((el,j)=>el.isConnected&&el===current[j]),{pinned,current});await Promise.all(current.map(h=>h.dispose()));}
  finally{await page.evaluate(({es,old})=>es.forEach((el,j)=>{if(old[j].prop)el.style.setProperty('visibility',old[j].prop,old[j].priority);else el.style.removeProperty('visibility')}),{es:pinned,old:originals});await Promise.all(pinned.map(h=>h.dispose()));}
  assert(stable,'VISUAL_NOT_READY actor nodes changed during screenshot '+label);
  assert(originals.some(x=>x.visible),'VISUAL_NOT_READY no visible source/rig '+label+': '+JSON.stringify(originals));
  const changed=await page.evaluate(async({before,after,box})=>{async function pixels(data){const raw=Uint8Array.from(atob(data),x=>x.charCodeAt(0)),img=await createImageBitmap(new Blob([raw],{type:'image/png'}));const cn=document.createElement('canvas');cn.width=img.width;cn.height=img.height;const ctx=cn.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);img.close();const x=Math.max(0,Math.floor(box.left)),y=Math.max(0,Math.floor(box.top)),w=Math.max(1,Math.min(cn.width-x,Math.ceil(box.right)-x)),h=Math.max(1,Math.min(cn.height-y,Math.ceil(box.bottom)-y));return ctx.getImageData(x,y,w,h).data;}const a=await pixels(before),b=await pixels(after);let n=0;for(let p=0;p<a.length;p+=4)if(Math.max(Math.abs(a[p]-b[p]),Math.abs(a[p+1]-b[p+1]),Math.abs(a[p+2]-b[p+2]))>18)n++;return {n,total:a.length/4};},{before:proof.toString('base64'),after:hidden.toString('base64'),box});
  assert(changed.n>=Math.max(12,changed.total*.035),'VISUAL_NOT_READY actual art absent from screenshot '+JSON.stringify({name:test.name,variant,label,changed,originals}));
  proofTarget.pixelProof=changed;
 }
 // Encode the very SAME full-screen PNG that passed actual hero/enemy pixel
 // proof. Do not recapture a later animation frame for the delivered JPEG.
 const encoded=await page.evaluate(async data=>{const bytes=Uint8Array.from(atob(data),x=>x.charCodeAt(0)),bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);bitmap.close();return canvas.toDataURL('image/jpeg',.76).split(',')[1];},proof.toString('base64'));
 const screenshot=Buffer.from(encoded,'base64');assert(screenshot.length>15000,'screenshot unexpectedly blank: '+screenshot.length+' bytes');fs.writeFileSync(path.join(out,test.name+'-'+variant+'.jpg'),screenshot);
 const afterState=await snapshot();if(state!==afterState){const diffs=[];function walk(a,b,p=''){if(a===b)return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))walk(a[k],b[k],p+'.'+k);}else diffs.push({path:p,a,b});}walk(JSON.parse(state),JSON.parse(afterState));console.log('EXACT_STATE_DIFF',test.name,variant,JSON.stringify(diffs.slice(0,40)));}assert.equal(state,afterState,'presentation must not mutate battle/account/hero during capture');
 assert.deepEqual(errors,[],'JS errors');assert.deepEqual([...new Set(missing)],[],'missing local assets');
 assert(metrics.pet&&metrics.hero&&metrics.enemies.length);assert.equal(metrics.hit,'none');assert.equal(metrics.age,String(test.age));assert.equal(metrics.species,test.pet);assert(metrics.src.endsWith('/'+test.pet+'-'+test.age+'.webp'));
 if(variant==='after'&&grounded){assert.equal(metrics.ground,'true');assert.equal(metrics.rotate,'0deg');assert(metrics.ring.includes('radial-gradient'));assert(metrics.footError<=(test.motion?10:4),'foot alignment '+JSON.stringify(metrics));assert(metrics.pet.bottom<=(metrics.hud?.h?metrics.hud.top+1:metrics.field.bottom+1),'familiar overlaps hero HUD');assert(metrics.pet.left>=metrics.field.left-1&&metrics.pet.right<=metrics.field.right+1,'familiar clipped');for(const e of metrics.enemies){if(!e.art)continue;const overlapX=Math.min(e.art.right,metrics.pet.right)-Math.max(e.art.left,metrics.pet.left),overlapY=Math.min(e.art.bottom,metrics.pet.bottom)-Math.max(e.art.top,metrics.pet.top);assert(overlapX<=5||overlapY<=5,'familiar overlaps enemy '+JSON.stringify({pet:metrics.pet,enemy:e.art}));}}
 if(variant==='after'&&!grounded)assert.equal(metrics.ground,null,'flying familiar must retain its visual path');
 fs.writeFileSync(path.join(out,test.name+'-'+variant+'.json'),JSON.stringify(metrics,null,2));
 console.log(test.name,variant,JSON.stringify({pet:metrics.pet,hero:metrics.hero,ground:metrics.ground,footError:metrics.footError,age:metrics.age,src:metrics.src,artKind:metrics.artKind,enemies:metrics.enemies.length}));
 return {metrics,state};
}
// An authored entrance/idle mesh may be between source and overlay for a
// brief time. Only accept a frame with real painted hero AND foes. Retry
// visual readiness without manufacturing pixels or suppressing game effects.
async function capture(session,test,variant){
 let last;
 for(let attempt=0;attempt<4;attempt++){
  try{return await captureOnce(session,test,variant);}
  catch(error){if(!String(error).includes('VISUAL_NOT_READY'))throw error;last=error;console.log('WAIT visual paint',test.name,variant,attempt+1,String(error).slice(0,350));await session.page.evaluate(()=>{for(const a of window.__qaPausedAnimations||[]){try{a.play()}catch(_){}}window.__qaPausedAnimations=[];});await session.page.waitForTimeout(500);}
 }
 throw last;
}
async function installCandidate(session,test){
 const {page}=session,css=fs.readFileSync(path.join(root,'combat-reference-arena.css'),'utf8'),js=fs.readFileSync(path.join(root,'pve-world-art.js'),'utf8');
 assert(css.startsWith(baseline['combat-reference-arena.css']),'candidate CSS must preserve exact existing source');
 await page.addStyleTag({content:css.slice(baseline['combat-reference-arena.css'].length)});
 await page.addScriptTag({content:js});
 await page.evaluate(({pet,age})=>window.__qaPetRefresh(pet,age),test);
}
const withoutPixels=e=>{const {pixelProof,...rest}=e;return rest;};
(async()=>{const browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--no-sandbox']});try{
 for(const test of cases){
  const session=await open(browser,test,'before');
  try{
   const first=await capture(session,test,'before'),before=first.metrics;
   await installCandidate(session,test);
   const second=await capture(session,test,'after'),after=second.metrics;
   assert.equal(second.state,first.state,'full battle/hero/account changed in SAME running encounter');
   assert.deepEqual(after.canonical,before.canonical,'combat state changed');
   assert.deepEqual(after.enemies.map(withoutPixels),before.enemies.map(withoutPixels),'enemy geometry/state changed');
   assert.deepEqual(after.heroLayout,before.heroLayout,'hero local art layout changed');assert.deepEqual(after.heroStageLayout,before.heroStageLayout,'hero stage layout changed');if(!test.motion)assert.deepEqual(after.heroRect,before.heroRect,'static hero visual geometry changed');else for(const k of Object.keys(before.heroRect))assert(Math.abs(after.heroRect[k]-before.heroRect[k])<=4,'animated hero visual rect exceeds normal idle variation '+k);
   if(test.name.startsWith('user-wolf1')||test.name.startsWith('wolf1-440')){assert(after.pet.h>before.pet.h*1.35,'the actual visible juvenile wolf should be noticeably larger');assert(after.footError<before.footError,'actual visible paws should be closer to floor');}
   if(test.pet==='raven'){assert.deepEqual(after.petRect,before.petRect);assert.equal(after.rotate,before.rotate);assert.equal(after.scale,before.scale);}
  }finally{await session.page.close();}
 }
 // Separately boot the candidate directly from actual checked-out files,
 // without hot-swapping CSS/JS and without any second combat render/replay.
 const fresh={...cases[0],name:'fresh-candidate-boot'};
 const live=await open(browser,fresh,'after');
 try{await capture(live,fresh,'after');}finally{await live.page.close();}
 console.log('PASS native familiar geometry, motion, age, direction, EXACT same game state, visible foe pixels, no overlap, flying control and fresh candidate boot');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
