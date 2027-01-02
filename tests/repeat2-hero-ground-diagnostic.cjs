'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-perspective-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts','polish50-perspective'),base='http://towerbound.qa.local/',ref=process.env.QA_BASE_REF;assert(ref,'Set QA_BASE_REF to exact main commit immediately before phase 6 candidate');
fs.mkdirSync(out,{recursive:true});
const old=(f)=>execFileSync('git',['show',ref+':'+f],{encoding:'utf8',maxBuffer:10*1024*1024});
const baseline={'pve-perspective.js':old('pve-perspective.js'),'combat-reference-arena.css':old('combat-reference-arena.css')};
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaFootState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaFootScene=(mode,stage,count)=>{const c=live(),q=TowerboundBalanceQA;if(mode==='portal'){engine.beginStage(c.id,stage);c.run.expeditionMap={stage,seed:42,currentNodeId:'rift',nodes:[{id:'rift',status:'current',type:'event',eventKind:'destroy_portal'}]};if(!startTemporaryPortal('rift'))throw Error('Missing portal');}else if(['guildRaid','dailyBoss','towerFloor'].includes(mode)){const plan=engine.beginStage(c.id,stage);setupTemporaryBossBattle(c,plan,{[mode]:mode==='towerFloor'?42:true,name:'QA Страж',hp:2400,damage:38});render();}else if(mode==='training'){if(!startTraining('normal',stage))throw Error('Missing training mode');}else q.startStage(stage);if(count&&mode==='normal'){const source=battle.enemies.slice();battle.enemies=Array.from({length:count},(_,i)=>({...JSON.parse(JSON.stringify(source[i%source.length])),index:i}));battle.targetIndex=0;selectBattleTarget(0,false);planEnemyIntents();}if(!battle)throw Error('No battle');render();};}`;
const fixture=original.replace(key,key+hook);
// The progression module increments real elapsed-playtime once per 10 s.
// Freeze ONLY this independently scheduled accounting tick in synthetic
// QA, not engine/battle/animation timers; boot/auth tracking remains live.
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';
assert.equal(progressionSource.split(playTick).length,2,'expected exact independent playtime accounting interval');
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');

const cases=[{name:'assassin-female-dark-390',w:390,h:844,stage:238,count:5,mode:'normal',classId:'assassin',gender:'female',motion:false}];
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
  if(f==='progression-24.js')return r.fulfill({contentType:'application/javascript',body:progressionFixture});
  if(f==='rpg-rework-ui.js')return r.fulfill({contentType:'application/javascript',body:fixture});
  if(variant==='before'&&Object.hasOwn(baseline,f))return r.fulfill({contentType:mime[path.extname(f)],body:baseline[f]});
  const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
  if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))missing.push(f);return r.abort();}
  return r.fulfill({path:local,contentType:mime[path.extname(local)]||'application/octet-stream'});
 });
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;const realNow=Date.now.bind(Date);Date.now=()=>window.__qaFixedNow??realNow();window.__qaFixedNow=1798600000000;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');});
 await page.goto(base+'?localQA=perspective',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA перспектива',test.classId);const c=e.state.characters[0];c.gender=test.gender;c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=55;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();window.__qaFootScene(test.mode,test.stage,test.count)},test);
 return {page,errors,missing};
}
async function captureOnce(session,test,variant){
 const {page,errors,missing}=session;
 await page.waitForSelector('.new-battle-wrap .new-hero-stage-img',{state:'attached',timeout:30000});
 await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{})))});
 await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth,null,{timeout:15000});
 if(variant!=='before')await page.waitForSelector('.new-hero-stage[data-tb-hero-ground=true]',{state:'attached',timeout:15000});
 // Do not reset the entrance animation: it starts at opacity zero. Wait
 // for the composed battle to be visibly ready, and freeze only the actor
 // idle animations (not the enclosing UI or the live familiar canvas).
 await page.waitForTimeout(1100);
 await page.waitForFunction(()=>{const host=document.querySelector('.new-battle-wrap'),field=host?.querySelector('.new-battle-middle');if(!host||!field)return false;for(let e=field;e;e=e.parentElement){const s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none'||Number(s.opacity)<.95)return false;}const b=field.getBoundingClientRect(),hit=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,b.x+b.width*.5)),Math.max(0,Math.min(innerHeight-1,b.y+b.height*.5)));return !!hit&&host.contains(hit);},null,{timeout:15000});
 await page.evaluate(()=>{window.__qaPausedAnimations=window.__qaPausedAnimations||[];for(const a of document.getAnimations())if(a.playState==='running'){a.pause();window.__qaPausedAnimations.push(a);}});
 await page.waitForTimeout(100);
 const snapshot=()=>page.evaluate(()=>JSON.stringify(window.__qaFootState()));
 const state=await snapshot();
 const metrics=await page.evaluate(()=>{
  const host=document.querySelector('.new-battle-wrap'),field=host.querySelector('.new-battle-middle'),stage=field.querySelector('.new-hero-stage'),hero=stage.querySelector('.new-hero-stage-img');
  const r=e=>{const a=e?.getBoundingClientRect();return a?{x:a.x,y:a.y,left:a.left,top:a.top,right:a.right,bottom:a.bottom,w:a.width,h:a.height}:null};
  function alphaBox(node){
   const natural=node.tagName==='CANVAS'?[node.width,node.height]:[node.naturalWidth,node.naturalHeight],c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(node,0,0,64,64);const pixels=ctx.getImageData(0,0,64,64).data;let x0=64,y0=64,x1=-1,y1=-1;
   for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(pixels[(y*64+x)*4+3]>100){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
   const box=r(node),s=getComputedStyle(node),scale=Math.min(box.w/natural[0],box.h/natural[1]),w=natural[0]*scale,h=natural[1]*scale,xy=s.objectPosition.split(' ').map(v=>parseFloat(v)/100),x=box.left+(box.w-w)*(Number.isFinite(xy[0])?xy[0]:.5),y=box.top+(box.h-h)*(Number.isFinite(xy[1])?xy[1]:.5),flip=s.scale.startsWith('-');
   if(x1<0)return null;return {left:x+w*(flip?1-(x1+1)/64:x0/64),right:x+w*(flip?1-x0/64:(x1+1)/64),top:y+h*y0/64,bottom:y+h*(y1+1)/64,w:w*(x1-x0+1)/64,h:h*(y1-y0+1)/64};
  }
  const enemies=[...field.querySelectorAll('.new-enemy-item')].map(e=>({art:alphaBox(e.querySelector('.new-enemy-img')),box:r(e.querySelector('.new-enemy-img')),hp:e.querySelector('.new-enemy-hp-text')?.textContent,intent:e.querySelector('.new-enemy-intent')?.textContent,status:e.querySelector('.new-enemy-statuses')?.textContent,selected:e.classList.contains('selected'),id:e.dataset.enemyId,filter:getComputedStyle(e.querySelector('.new-enemy-img')).filter,slot:e.dataset.perspectiveSlot}));
  // The hero source can contain transparent padding. Use the same alpha
  // sampling as the renderer, and transform CSS pseudo-element coordinates
  // through the actual (possibly scaled) hero-stage containing block.
  const cv=document.createElement('canvas');cv.width=48;cv.height=64;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(hero,0,0,48,64);const pixels=ctx.getImageData(0,0,48,64).data;let y1=-1,x0=48,x1=-1;
  for(let y=0;y<64;y++)for(let x=0;x<48;x++)if(pixels[(y*48+x)*4+3]>100)y1=Math.max(y1,y);
  for(let y=Math.max(0,y1-8);y<=y1;y++)for(let x=0;x<48;x++)if(pixels[(y*48+x)*4+3]>100){x0=Math.min(x0,x);x1=Math.max(x1,x)}
  const hr=r(hero),sr=r(stage),hs=getComputedStyle(hero),sx=sr.w/stage.offsetWidth,sy=sr.h/stage.offsetHeight,iw=hr.w/sx,ih=hr.h/sy,fit=Math.min(iw/hero.naturalWidth,ih/hero.naturalHeight),w=hero.naturalWidth*fit,h=hero.naturalHeight*fit,xy=hs.objectPosition.split(' ').map(v=>parseFloat(v)/100);
  const foot={x:hr.left+((iw-w)*xy[0]+w*(x0+x1+1)/96)*sx,y:hr.top+((ih-h)*xy[1]+h*(y1+1)/64)*sy};
  const pos=getComputedStyle(stage,'::after'),pw=parseFloat(pos.width),ph=parseFloat(pos.height),origin=pos.transformOrigin.split(' ').map(parseFloat),matrix=new DOMMatrix(pos.transform),left=parseFloat(pos.left),top=pos.top==='auto'?stage.clientHeight-parseFloat(pos.bottom)-ph:parseFloat(pos.top),pt=matrix.transformPoint(new DOMPoint(pw/2-origin[0],ph/2-origin[1])),ring={x:sr.left+(stage.clientLeft+left+origin[0]+pt.x)*sx,y:sr.top+(stage.clientTop+top+origin[1]+pt.y)*sy};
  const aura=stage.querySelector('.new-hero-stage-aura'),ar=r(aura),ap=getComputedStyle(aura,'::after'),asx=ar.w/aura.offsetWidth,asy=ar.h/aura.offsetHeight;
  const borderBox=(p,axis)=>parseFloat(p[axis])+(p.boxSizing==='border-box'?0:axis==='width'?parseFloat(p.borderLeftWidth)+parseFloat(p.borderRightWidth)+parseFloat(p.paddingLeft)+parseFloat(p.paddingRight):parseFloat(p.borderTopWidth)+parseFloat(p.borderBottomWidth)+parseFloat(p.paddingTop)+parseFloat(p.paddingBottom));
  const aw=borderBox(ap,'width'),ah=borderBox(ap,'height'),ao=ap.transformOrigin.split(' ').map(parseFloat),am=ap.transform==='none'?new DOMMatrix():new DOMMatrix(ap.transform),al=parseFloat(ap.left),at=ap.top==='auto'?aura.clientHeight-parseFloat(ap.bottom)-ah:parseFloat(ap.top),aq=am.transformPoint(new DOMPoint(aw/2-ao[0],ah/2-ao[1]));
  const tr=ap.translate==='none'?['0px','0px']:ap.translate.split(' '),tval=(v,size)=>v.endsWith('%')?parseFloat(v)*size/100:parseFloat(v);
  const ax=ar.left+(aura.clientLeft+al+ao[0]+aq.x+tval(tr[0],aw))*asx,ay=ar.top+(aura.clientTop+at+ao[1]+aq.y+tval(tr[1]||'0px',ah))*asy;
  const auraRing={x:ax,y:ay,w:aw,h:ah,opacity:ap.opacity,bg:ap.backgroundImage,border:ap.borderColor,animation:ap.animationName,box:{left:ax-aw*asx/2-5,right:ax+aw*asx/2+5,top:ay-ah*asy/2-5,bottom:ay+ah*asy/2+5}},auraError={x:Math.abs(ax-foot.x),y:Math.abs(ay-foot.y)};
  const receipts={};
  const a=window.__qaFootState(),b=a.battle,c=a.character,layout=e=>{const st=getComputedStyle(e);return {left:e.offsetLeft,top:e.offsetTop,width:e.offsetWidth,height:e.offsetHeight,cssWidth:st.width,cssHeight:st.height,objectFit:st.objectFit,objectPosition:st.objectPosition,src:e.getAttribute('src')}};
  return {hero:alphaBox(hero),heroRect:hr,heroLayout:layout(hero),heroStageLayout:layout(stage),ground:stage.dataset.tbHeroGround||null,ring,foot,error:{x:Math.abs(ring.x-foot.x),y:Math.abs(ring.y-foot.y)},ringBg:pos.backgroundImage,ringW:pw,ringH:ph,ringOpacity:pos.opacity,auraGround:stage.dataset.tbHeroAuraGround||null,auraRing,auraError,receipts,enemies,canonical:{stage:b.stage,targetIndex:b.targetIndex,heroHP:c.run.playerHp,energy:c.currentEnergy,deck:c.deck.map(x=>typeof x==='string'?x:x.id||x.cardId),hand:c.hand.map(x=>typeof x==='string'?x:x.id||x.cardId),trail:c.towerTrail,enemies:b.enemies.map(x=>({mobId:x.mobId,id:x.id,hp:x.hp,maxHp:x.maxHp,alive:x.alive,intent:x.intent,status:x.statuses}))}};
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
  const originals=await nodes.evaluateAll(es=>es.map(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect(),data={prop:el.style.getPropertyValue('visibility'),priority:el.style.getPropertyPriority('visibility'),visible:s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>.12&&r.width>0&&r.height>0,cls:String(el.className)};el.style.setProperty('visibility','hidden','important');return data;}));
  let hidden;
  try{hidden=await page.screenshot({type:'png'});}
  finally{await nodes.evaluateAll((es,old)=>es.forEach((el,j)=>{if(old[j].prop)el.style.setProperty('visibility',old[j].prop,old[j].priority);else el.style.removeProperty('visibility')}),originals);}
  assert(originals.some(x=>x.visible),'VISUAL_NOT_READY no visible source/rig '+label+': '+JSON.stringify(originals));
  const changed=await page.evaluate(async({before,after,box})=>{async function pixels(data){const raw=Uint8Array.from(atob(data),x=>x.charCodeAt(0)),img=await createImageBitmap(new Blob([raw],{type:'image/png'}));const cn=document.createElement('canvas');cn.width=img.width;cn.height=img.height;const ctx=cn.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);img.close();const x=Math.max(0,Math.floor(box.left)),y=Math.max(0,Math.floor(box.top)),w=Math.max(1,Math.min(cn.width-x,Math.ceil(box.right)-x)),h=Math.max(1,Math.min(cn.height-y,Math.ceil(box.bottom)-y));return ctx.getImageData(x,y,w,h).data;}const a=await pixels(before),b=await pixels(after);let n=0;for(let p=0;p<a.length;p+=4)if(Math.max(Math.abs(a[p]-b[p]),Math.abs(a[p+1]-b[p+1]),Math.abs(a[p+2]-b[p+2]))>18)n++;return {n,total:a.length/4};},{before:proof.toString('base64'),after:hidden.toString('base64'),box});
  assert(changed.n>=Math.max(12,changed.total*.035),'VISUAL_NOT_READY actual art absent from screenshot '+JSON.stringify({name:test.name,variant,label,changed,originals}));
  proofTarget.pixelProof=changed;
 }
 // Prove the neutral legacy ellipse itself paints real pixels in the
 // captured frame (not just numerical pseudo-element geometry). It is
 // deliberately compared separately from the hero and the original glow.
 const auraHide=await page.addStyleTag({content:'#tbRpg#tbRpg#tbRpg#tbRpg .new-hero-stage .new-hero-stage-aura::after{visibility:hidden!important}'});
 let auraHidden;try{auraHidden=await page.screenshot({type:'png'});}finally{await auraHide.evaluate(el=>el.remove());}
 const auraPixels=await page.evaluate(async({before,after,box})=>{async function pixels(data){const raw=Uint8Array.from(atob(data),x=>x.charCodeAt(0)),img=await createImageBitmap(new Blob([raw],{type:'image/png'}));const cn=document.createElement('canvas');cn.width=img.width;cn.height=img.height;const ctx=cn.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);img.close();const x=Math.max(0,Math.floor(box.left)),y=Math.max(0,Math.floor(box.top)),w=Math.max(1,Math.min(cn.width-x,Math.ceil(box.right)-x)),h=Math.max(1,Math.min(cn.height-y,Math.ceil(box.bottom)-y));return ctx.getImageData(x,y,w,h).data;}const a=await pixels(before),b=await pixels(after);let n=0;for(let p=0;p<a.length;p+=4)if(Math.max(Math.abs(a[p]-b[p]),Math.abs(a[p+1]-b[p+1]),Math.abs(a[p+2]-b[p+2]))>10)n++;return {n,total:a.length/4};},{before:proof.toString('base64'),after:auraHidden.toString('base64'),box:metrics.auraRing.box});
 assert(auraPixels.n>=Math.max(8,auraPixels.total*.003),'neutral gold ellipse absent in actual screenshot '+JSON.stringify({name:test.name,variant,auraPixels,ring:metrics.auraRing}));
 metrics.auraPixelProof=auraPixels;
 // Encode the very SAME full-screen PNG that passed actual hero/enemy pixel
 // proof. Do not recapture a later animation frame for the delivered JPEG.
 const encoded=await page.evaluate(async data=>{const bytes=Uint8Array.from(atob(data),x=>x.charCodeAt(0)),bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);bitmap.close();return canvas.toDataURL('image/jpeg',.76).split(',')[1];},proof.toString('base64'));
 const screenshot=Buffer.from(encoded,'base64');assert(screenshot.length>15000,'screenshot unexpectedly blank: '+screenshot.length+' bytes');fs.writeFileSync(path.join(out,test.name+'-'+variant+'.jpg'),screenshot);
 exactState(state,await snapshot(),'presentation must not mutate battle/account/hero during capture');
 assert.deepEqual(errors,[],'JS errors');assert.deepEqual([...new Set(missing)],[],'missing local assets');
 assert(metrics.hero&&metrics.enemies.length);assert(Number.isFinite(metrics.error.x)&&Number.isFinite(metrics.error.y),'invalid ring geometry');
 assert(metrics.ringBg!=='none'&&Number(metrics.ringOpacity)>.1,'existing hero ground ring missing');assert(Number.isFinite(metrics.auraError.x)&&Number.isFinite(metrics.auraError.y)&&Number(metrics.auraRing.opacity)>.1,'visible neutral ellipse geometry invalid');
 if(variant!=='before'){assert.equal(metrics.ground,'true');assert.equal(metrics.auraGround,'true');assert(metrics.error.x<=(test.motion?5:3)&&metrics.error.y<=(test.motion?5:3),'ground glow must center on visible shoe contact '+JSON.stringify(metrics));assert(metrics.auraError.x<=(test.motion?5:3)&&metrics.auraError.y<=(test.motion?5:3),'visible neutral ellipse must center on visible shoe contact '+JSON.stringify(metrics));}
 fs.writeFileSync(path.join(out,test.name+'-'+variant+'.json'),JSON.stringify(metrics,null,2));
 console.log(test.name,variant,JSON.stringify({error:metrics.error,auraError:metrics.auraError,auraPixelProof:metrics.auraPixelProof,ring:metrics.ring,foot:metrics.foot,ground:metrics.ground,src:metrics.heroLayout.src,enemies:metrics.enemies.length,heroProof:metrics.pixelProof}));
 // Read-only capture of actual rendered DOM and stylesheet cascade for
 // independent receipt CSS QA. The clone is rendered on a separate page
 // WITHOUT scripts or any engine, so temporary action classes can never
 // trigger the live battle/account observers or time counters.
 const receiptDom=!test.motion?await page.evaluate(()=>{const copy=document.documentElement.cloneNode(true),orig=[...document.querySelectorAll('style')],cloned=[...copy.querySelectorAll('style')];orig.forEach((v,i)=>{try{if(v.sheet&&cloned[i])cloned[i].textContent=[...v.sheet.cssRules].map(r=>r.cssText).join('\n')}catch(_){}});copy.querySelectorAll('script,iframe,object,embed,meta[http-equiv="refresh"]').forEach(x=>x.remove());return '<!doctype html>'+copy.outerHTML;}):null;
 return {metrics,state,receiptDom};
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
 const {page}=session,css=fs.readFileSync(path.join(root,'combat-reference-arena.css'),'utf8'),js=fs.readFileSync(path.join(root,'pve-perspective.js'),'utf8');
 assert(css.startsWith(baseline['combat-reference-arena.css']),'candidate CSS must preserve exact existing source');
 const marker='watchEnemyLayout,localizeForecastText});';assert.equal(js.split(marker).length,2);
 // QA-only export of the exact production function, so the existing running
 // arena remains the same DOM/battle; do not invoke mount() twice.
 await page.addStyleTag({content:css.slice(baseline['combat-reference-arena.css'].length)});
 await page.addScriptTag({content:js.replace(marker,'watchEnemyLayout,localizeForecastText,__qaWatchHeroGround:watchHeroGround});')});
 await page.evaluate(()=>window.TowerboundPerspectivePvE.__qaWatchHeroGround(document.querySelector('.new-hero-stage')));
}
function exactState(a,b,label){if(a===b)return;const x=JSON.parse(a),y=JSON.parse(b),changes=[];function diff(u,v,k){if(changes.length>=12||Object.is(u,v))return;if(u&&v&&typeof u==='object'&&typeof v==='object'){for(const name of new Set([...Object.keys(u),...Object.keys(v)]))diff(u[name],v[name],k+'.'+name);}else changes.push(k);}diff(x,y,'state');throw Error(label+' exact state differs at '+changes.join(', '));}
const withoutPixels=e=>{const {pixelProof,...rest}=e;return rest;};
// Real CSS, exact captured rendered hero DOM, no application JS. Neutral
// candidate CSS was appended in the captured AFTER head. Both clone
// pages therefore serve the same baseline linked CSS and compare only
// the added suffix, with no second simulation or engine mutation.
async function receiptStyles(browser,test,html){
 assert(html&&html.includes('new-hero-stage-aura'));
 const page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
 try{
  await page.route('**/*',async r=>{const u=r.request().url();if(!u.startsWith(base))return r.abort();const f=decodeURIComponent(u.slice(base.length).split('?')[0])||'index.html';if(f==='index.html')return r.fulfill({contentType:'text/html',body:html});if(media(f)||f.endsWith('.js'))return r.abort();if(Object.hasOwn(baseline,f))return r.fulfill({contentType:mime[path.extname(f)],body:baseline[f]});const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));if(!fs.existsSync(local)||!fs.statSync(local).isFile())return r.abort();return r.fulfill({path:local,contentType:mime[path.extname(local)]||'application/octet-stream'});});
  await page.goto(base+'?localQA=receipt-style-clone',{waitUntil:'load',timeout:60000});
  return await page.evaluate(async()=>{
   const stage=document.querySelector('.new-hero-stage'),aura=stage.querySelector('.new-hero-stage-aura'),out={};
   const settle=async()=>{stage.getBoundingClientRect();aura.getBoundingClientRect();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await new Promise(r=>setTimeout(r,110));};
   const keys=['left','right','top','bottom','width','height','translate','transform','animationName','opacity','backgroundImage','borderColor'];
   for(const name of ['block','blessing','evade','heal']){
    const cls='tb-combat-pulse-v210-'+name;stage.classList.add(cls);
    try{
     if(stage.matches('.new-hero-stage:not([class*="tb-combat-pulse-v210-"]):not(.tb-combat-pulse-v210-block):not(.tb-combat-pulse-v210-blessing):not(.tb-combat-pulse-v210-evade):not(.tb-combat-pulse-v210-heal)'))throw Error('receipt incorrectly matches neutral selector '+name);
     await settle();if(!stage.classList.contains(cls))throw Error('receipt class not active '+name);
     const v=getComputedStyle(aura,'::after');out[name]=Object.fromEntries(keys.map(k=>[k,v[k]]));
     if(!out[name].backgroundImage.includes('/combat/'+({block:'shield',blessing:'blessing',evade:'evade',heal:'heal'})[name]+'.svg'))throw Error('actual receipt glyph missing '+name);
    }finally{stage.classList.remove(cls);await settle();}
   }
   return out;
  });
 }finally{await page.close();}
}


(async()=>{const browserName=process.env.QA_BROWSER||'webkit',browser=await (browserName==='chromium'?chromium:webkit).launch({headless:true});try{
 const test=cases[0],session=await open(browser,test,'after'),{page}=session;
 try{
 await page.waitForSelector('.new-hero-stage[data-tb-hero-ground=true]',{state:'attached',timeout:15000});
 await page.waitForTimeout(1500);
 await page.evaluate(()=>document.getAnimations().forEach(a=>{try{a.pause()}catch(_){}}));
 const snap=()=>page.evaluate(()=>JSON.stringify(window.__qaFootState()));
 const before=await snap();
 let diagnostic=await page.evaluate(()=>{
 const stage=document.querySelector('.new-hero-stage'),hero=stage.querySelector('.new-hero-stage-img'),aura=stage.querySelector('.new-hero-stage-aura');
 const keys=['position','left','right','top','bottom','width','height','transform','transformOrigin','translate','scale','filter','opacity','content','backgroundImage','border','borderRadius','animationName','display','visibility','zIndex','boxSizing','paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'];
 let extract=(el,pseudo)=>{const s=getComputedStyle(el,pseudo);return Object.fromEntries(keys.map(k=>[k,s[k]]));};
 const props=Object.fromEntries(['--tb-hero-foot-x','--tb-hero-foot-y','--tb-hero-aura-foot-x','--tb-hero-aura-foot-y'].map(k=>[k,stage.style.getPropertyValue(k)]));
 let r=stage.getBoundingClientRect(),hr=hero.getBoundingClientRect(),ar=aura.getBoundingClientRect();
 const expected={foot:[r.left+parseFloat(props['--tb-hero-foot-x']),r.top+parseFloat(props['--tb-hero-foot-y'])],aura:[ar.left+parseFloat(props['--tb-hero-aura-foot-x']),ar.top+parseFloat(props['--tb-hero-aura-foot-y'])]};
 return {props,expected,stage:r.toJSON(),hero:hr.toJSON(),aura:ar.toJSON(),floor:extract(stage,'::after'),legacy:extract(aura,'::after'),stageStyle:extract(stage),auraStyle:extract(aura)};
 });
 console.log('RING_STYLES',JSON.stringify(diagnostic));
 const prefix='#tbRpg#tbRpg#tbRpg#tbRpg .new-hero-stage';
 const shot=async label=>{const b=await page.screenshot({path:path.join(out,browserName+'-'+label+'.png'),type:'png'});return b.toString('base64')};
 const baseShot=await shot('base');
 const hide=async(sel,label)=>{const st=await page.addStyleTag({content:sel+'{visibility:hidden!important}'});try{return await shot(label)}finally{await st.evaluate(el=>el.remove())}};
 const noFloor=await hide(prefix+'::after','no-floor');
 const noAura=await hide(prefix+' .new-hero-stage-aura::after','no-aura');
 const difference=async(a,b,region)=>page.evaluate(async({a,b,region})=>{
 async function pixels(value){const raw=Uint8Array.from(atob(value),x=>x.charCodeAt(0)),im=await createImageBitmap(new Blob([raw],{type:'image/png'}));const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);im.close();return {w:c.width,h:c.height,p:c.getContext('2d').getImageData(0,0,c.width,c.height).data};}
 let x=await pixels(a),y=await pixels(b),n=0,minX=x.w,minY=x.h,maxX=-1,maxY=-1,sumX=0,sumY=0;for(let j=Math.max(0,Math.floor(region.top));j<Math.min(x.h,Math.ceil(region.bottom));j++)for(let i=Math.max(0,Math.floor(region.left));i<Math.min(x.w,Math.ceil(region.right));i++){let k=(j*x.w+i)*4;if(Math.max(Math.abs(x.p[k]-y.p[k]),Math.abs(x.p[k+1]-y.p[k+1]),Math.abs(x.p[k+2]-y.p[k+2]))>10){n++;sumX+=i;sumY+=j;minX=Math.min(minX,i);minY=Math.min(minY,j);maxX=Math.max(maxX,i);maxY=Math.max(maxY,j);}}
 return {n,bbox:[minX,minY,maxX,maxY],centroid:n?[sumX/n,sumY/n]:null};
 },{a,b,region});
 // all visible region near the hero, including the hypothesized overrun below feet.
 const region={top:diagnostic.stage.top-10,left:0,right:diagnostic.stage.right+30,bottom:test.h};
 const metrics={style:diagnostic,floorPixels:await difference(baseShot,noFloor,region),auraPixels:await difference(baseShot,noAura,region)};
 console.log('RING_PIXEL_DIFFERENCE',JSON.stringify(metrics));
 assert.equal(await snap(),before,'presentation diagnostics mutated state');
 assert.deepEqual(session.errors,[]);assert.deepEqual([...new Set(session.missing)],[]);
 fs.writeFileSync(path.join(out,browserName+'-diagnostics.json'),JSON.stringify(metrics,null,2));
 }finally{await page.close()}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
