'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {webkit}=require('playwright');
const {execFileSync}=require('node:child_process');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2'};
const ref=process.env.QA_BASE_REF;assert(ref);let variant='before';const runtime=['rpg-rework-ui.js','pve-cinema.js','aaa-perspective-motion.js'];const baseline=Object.fromEntries(runtime.map(f=>[f,execFileSync('git',['show',ref+':'+f],{encoding:'utf8',maxBuffer:10*1024*1024})]));const key='window.TowerboundPlayerInsights?.bind(playerInsightContext);',hook='if(window.__TB_BALANCE_TEST_MODE){window.__qaStableState=()=>{save();return JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));};window.__qaCanonicalize=()=>{const c=live();c.id="qa-ward-canonical";selectedId=c.id;engine.state.activeCharacterId=c.id;};}';const progression='setInterval(playTick,10000);';function fixture(relative,data){let raw=runtime.includes(relative)&&variant==='before'?baseline[relative]:data;if(relative==='rpg-rework-ui.js'){raw=String(raw);assert.equal(raw.split(key).length,2);return raw.replace(key,key+hook);}if(relative==='progression-24.js'){raw=String(raw);assert.equal(raw.split(progression).length,2);return raw.replace(progression,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');}return raw;}
fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
function startServer(){
 const server=http.createServer((req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   const relative=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
   const file=path.resolve(root,relative);
   if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return;}
   fs.readFile(file,(error,data)=>{
    if(error){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(fixture(relative,data));
   });
  }catch{res.writeHead(400).end('Bad request');}
 });
 return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server)));
}
async function nativeMobMotionJourney(browser,name,url,seed){
 const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);'}));
  await page.addInitScript(seed=>{window.__TB_BALANCE_TEST_MODE=true;const originalDate=Date.now.bind(Date);window.__qaFixtureDate=1798600000000;Date.now=()=>window.__qaFixtureDate??originalDate();let state=seed;window.__qaReset=()=>{state=seed};Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');},seed);
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&window.TowerboundMobMotion&&window.TowerboundCloud?.savesReady&&document.querySelector('#tbRpg .tb-v2'),null,{timeout:15000});
  await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
  await page.locator('#tbxSplash').waitFor({state:'detached',timeout:10000});
  await page.evaluate(()=>{const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','destroyer');window.__qaCanonicalize();window.TowerboundRework.state.characters[0].run.active=true;window.__qaReset();qa.startStage(1);});
  await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.tb-perspective-pve .new-enemy-item:not(.tb-boss-enemy) .new-enemy-img')];return imgs.length>0&&imgs.every(img=>img.complete&&img.naturalWidth>0)&&document.querySelector('[data-action="end-turn"]:not([disabled])');},null,{timeout:10000});
  const before=await page.evaluate(()=>{
   const qa=window.TowerboundBalanceQA,s=qa.snapshot(),diag=window.councilMobMotion={events:[],samples:0,maxRigs:0,frame:null};
   const targets=s.battle.enemies.filter(e=>e.alive&&e.type!=='boss'&&Number(e.intent?.damage)>0).map(e=>e.index);
   // Arm before the tap. Event and frame can both occur before the next RPC.
   document.addEventListener('tb:combat-animation',e=>{if(e.detail?.className?.startsWith('tb-enemy-attack-')&&e.target.matches('.new-enemy-img'))diag.events.push({target:Number(e.target.parentElement?.dataset.target),className:e.detail.className,eventId:e.detail.eventId});},true);
   const deadline=performance.now()+14000;
   function capture(){
    const rigs=[...document.querySelectorAll('.tb-mob-motion-rig')];diag.samples++;diag.maxRigs=Math.max(diag.maxRigs,rigs.length);
    for(const rig of rigs){
     if(diag.frame||rig.dataset.mobPose!=='attack')continue;
     const owner=rig.parentElement,index=Number(owner?.dataset.target),img=owner?.querySelector('img.tb-mob-segment-original'),rect=rig.getBoundingClientRect(),rs=getComputedStyle(rig),source=img?.currentSrc||img?.src;
     if(!targets.includes(index)||!diag.events.some(e=>e.target===index)||!img||!source||rect.width<20||rect.height<20||rect.bottom<=0||rect.right<=0||rect.top>=innerHeight||rect.left>=innerWidth||rs.visibility!=='visible'||rs.display==='none')continue;
     const parts=[...rig.querySelectorAll('.tb-mob-motion-part,.tb-mob-motion-upper')].map(part=>{
      const cs=getComputedStyle(part),box=part.getBoundingClientRect(),art=cs.backgroundImage;let moved=false;try{moved=!new DOMMatrixReadOnly(cs.transform).isIdentity;}catch(_){}
      return {part:part.className,matrix:cs.transform,moved,visible:cs.visibility==='visible'&&cs.display!=='none'&&Number(cs.opacity)>.12&&box.width>5&&box.height>5,art,sourceArt:art.includes(source)};
     });
     // A moving upper-body container counts only when it carries source-art children.
     const moving=parts.some(p=>p.visible&&p.moved&&(p.sourceArt||p.part.includes('tb-mob-motion-upper')&&parts.some(q=>q.visible&&q.sourceArt)));
     if(moving&&parts.some(p=>p.visible&&p.sourceArt)&&Number(getComputedStyle(img).opacity)<.05&&!diag.frame)diag.frame={index,identity:rig.dataset.mobIdentity,rect:[rect.width,rect.height],parts,source};
    }
    if(performance.now()<deadline)requestAnimationFrame(capture);
   }
   requestAnimationFrame(capture);
   const button=document.querySelector('[data-action="end-turn"]'),r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   return {round:s.battle.round,targets,x,y,hit:button.contains(document.elementFromPoint(x,y)),enabled:!button.disabled};
  });
  assert.ok(before.targets.length&&before.hit&&before.enabled,name+' real mob intent and End Turn hit test '+JSON.stringify(before));
  const initial=await page.evaluate(()=>{const state=window.__qaStableState();window.__qaFixtureDate=null;return state;});console.log('WARD_ROSTER '+name+' '+JSON.stringify(initial.battle.enemies.map(x=>[x.index,x.name,x.role,x.hp])));await page.touchscreen.tap(before.x,before.y);
  try{await page.waitForFunction(()=>!!window.councilMobMotion.frame,null,{timeout:12000});}
  catch(e){console.error('MOB_MOTION_DIAG',name,JSON.stringify(await page.evaluate(()=>({diag:window.councilMobMotion,status:window.TowerboundMobMotion.status(),battle:window.TowerboundBalanceQA.snapshot().battle}))));throw e;}
  const observed=await page.evaluate(()=>window.councilMobMotion);
  assert.ok(observed.frame&&observed.events.some(e=>e.target===observed.frame.index)&&observed.maxRigs===1,name+' real accepted mob receipt paints one articulated actor');
  console.log(name+' native mob motion',JSON.stringify(observed));
  // Avoid screenshot capture while the WebKit compositor is servicing the enemy queue.
  // The actual moving frame is already captured above; keep the two cleanup gates strict.
  try{
   await page.waitForFunction(round=>{const b=window.TowerboundBalanceQA.snapshot().battle;return b?.round>round&&b.actor?.type==='player'&&b.isPlayerTurn===true&&!b.busy&&!b.paused&&!b.enemyQueueState;},before.round,{timeout:30000,polling:150});
   await page.waitForFunction(()=>!document.querySelector('.tb-mob-motion-rig[data-mob-pose="attack"]'),null,{timeout:6000,polling:100});
  }catch(e){console.error('MOB_CLEANUP_DIAG',name,JSON.stringify(await page.evaluate(()=>({battle:window.TowerboundBalanceQA.snapshot().battle,actor:window.TowerboundMobMotion.status(),hidden:document.hidden,focused:document.hasFocus(),button:document.querySelector('#endturn')?.textContent,rigs:document.querySelectorAll('.tb-mob-motion-rig').length}))));throw e;}
  const shot=path.join(root,'artifacts','council-'+name+'-mob-motion-after-receipt.png');
  try{await page.screenshot({path:shot,timeout:6000});}catch(e){if(name!=='WebKit')throw e;console.warn('WebKit mob screenshot-only limitation',String(e).slice(0,200));}
  // A real paid Defend card must animate the live post-commit hero and its
  // ward cue. Its first frame used to be attached to a replaced pre-render img.
  const ward=await page.evaluate(()=>{
   const old=window.TowerboundArena;window.councilWardCalls=[];window.TowerboundArena={...old,cast(...args){const result=old.cast(...args);window.councilWardCalls.push({kind:args[5],support:args[4],result,body:document.body.className,rect:document.querySelector('.new-hero-stage-img')?.getBoundingClientRect().toJSON()});return result;}};
   const qa=window.TowerboundBalanceQA,me=window.TowerboundRework.state.characters[0],b=qa.snapshot().battle;
   me.currentEnergy=3;me.hand[0]={...qa.cardDatabase().defend,instanceId:'council-ward-qa'};qa.setTarget(b.targetIndex);
   return {before:b.cardsPlayedThisTurn,round:b.round};
  });
  await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('#cardHand [data-card-play="0"]:not([disabled])'),null,{timeout:10000});
  const point=await page.evaluate(ward=>{
   const observed=window.councilWardMotion={pose:null,cue:null,frames:0};const deadline=performance.now()+14000;
   const sample=()=>{observed.frames++;const b=window.TowerboundBalanceQA.snapshot().battle;
    if(b?.round===ward.round&&b.cardsPlayedThisTurn>ward.before){
     const rig=document.querySelector('.tb-aaa-motion-rig[data-rig-technique="support-ward"]'),img=document.querySelector('.new-hero-stage-img.tb-aaa-segment-original'),fx=document.querySelector('.tb-rear-support-ward');
     if(rig&&img&&!observed.pose){const upper=rig.querySelector('.tb-aaa-motion-upper'),matrix=upper&&getComputedStyle(upper).transform,art=rig.querySelector('.tb-aaa-motion-torso');if(matrix&&matrix!=='none'&&!new DOMMatrixReadOnly(matrix).isIdentity&&Number(getComputedStyle(img).opacity)<.05&&art?.getBoundingClientRect().width>10)observed.pose={matrix,technique:rig.dataset.rigTechnique};}
     if(fx&&!observed.cue){const cs=getComputedStyle(fx);if(Number(cs.opacity)>.12&&cs.clipPath!=='none'&&fx.getBoundingClientRect().width>20)observed.cue={color:cs.getPropertyValue('--rear-cast-color').trim(),clip:cs.clipPath};}
    }
    if((!observed.pose||!observed.cue)&&performance.now()<deadline)requestAnimationFrame(sample);
   };requestAnimationFrame(sample);
   const button=document.querySelector('#cardHand [data-card-play="0"]'),r=button.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.45;return{x,y,hit:button.contains(document.elementFromPoint(x,y)),enabled:!button.disabled};
  },ward);
  const wardBefore=await page.evaluate(()=>window.__qaStableState());assert.ok(point.hit&&point.enabled,name+' ward card real touch');await page.touchscreen.tap(point.x,point.y);
  try{await page.waitForFunction(()=>window.councilWardMotion.pose&&window.councilWardMotion.cue,null,{timeout:15000});}catch(e){console.error('WARD_MOTION_DIAG',name,JSON.stringify(await page.evaluate(()=>({observed:window.councilWardMotion,battle:window.TowerboundBalanceQA.inspect().battle,status:window.TowerboundAAASpriteMotion.status(),calls:window.councilWardCalls,body:document.body.className,hidden:document.hidden,hero:document.querySelector('.new-hero-stage-img')?.getBoundingClientRect().toJSON(),raw:window.TowerboundBalanceQA.snapshot().battle?.characterId}))));console.error('WARD_SETUP',JSON.stringify({ward,errors}));throw e;}
  const wardFrame=await page.evaluate(()=>window.councilWardMotion);assert.equal(wardFrame.cue.color,'#93d7ff');console.log(name+' native paid ward pose and shield cue PASS',JSON.stringify(wardFrame));
  await page.waitForFunction(()=>!document.querySelector('.tb-rear-cast-effect,.tb-aaa-motion-rig[data-rig-technique="support-ward"]'),null,{timeout:8000});
  const wardAfter=await page.evaluate(()=>window.__qaStableState());assert.equal(wardAfter.battle.cardsPlayedThisTurn,wardBefore.battle.cardsPlayedThisTurn+1);assert.equal(wardAfter.character.currentEnergy,wardBefore.character.currentEnergy-1);assert.ok(wardAfter.battle.cardBlock>wardBefore.battle.cardBlock);await page.locator('.new-battle-actions [data-action="bottom-map"]').tap({timeout:5000});
  await page.waitForFunction(()=>!document.querySelector('.new-battle-wrap,.tb-mob-motion-rig,.tb-mob-segment-original')&&window.TowerboundMobMotion.status().active===0,null,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.councilMobMotion.maxRigs),1,name+' no extra mob rig over the observed enemy turn');
  assert.deepEqual(errors,[]);console.log(name+' native mob attack receipt, visible articulation, cleanup PASS');return {initial,wardBefore,wardAfter,wardFrame};
 }finally{await page.close();}
}

function normalized(s){const c=JSON.parse(JSON.stringify(s)),log=(rows,key)=>{if(!Array.isArray(rows))return rows;let prior=0;return rows.map(r=>{const q={...r};if(Object.hasOwn(q,key)){assert(Number.isFinite(q[key])&&q[key]>=prior);prior=q[key];delete q[key];}return q;});};c.battle.combatLog=log(c.battle.combatLog,'time');c.character.combatLog=log(c.character.combatLog,'at');c.character.run.expeditionLog=log(c.character.run.expeditionLog,'time');return c;}
(async()=>{const server=await startServer(),url='http://127.0.0.1:'+server.address().port+'/';let browser=await webkit.launch({headless:true}),failed=false;try{for(const seed of [5192,8]){const results={};for(const side of ['before','after']){variant=side;try{results[side]=await nativeMobMotionJourney(browser,side+'-WebKit-'+seed,url,seed);}catch(e){console.error('WARD_REAL_FAIL '+side+' '+seed+' '+String(e.stack||e));failed=true;}}if(results.before&&results.after){for(const key of ['initial','wardBefore','wardAfter'])assert.deepEqual(normalized(results.after[key]),normalized(results.before[key]),'exact same engine '+key+' seed '+seed);console.log('WARD_EXACT_STATE_PASS '+seed);}}}finally{await browser.close();server.close();}if(failed)throw Error('At least one unchanged original ward assertion failed');})().catch(e=>{console.error(e);process.exitCode=1;});
