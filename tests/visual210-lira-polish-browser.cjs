'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const active='.tb-lira-pop:not(.is-hidden):not([aria-hidden="true"])[data-v210-lira]';
const root=process.env.TB_ROOT||process.cwd();
// Test-only closure bridges: real existing story process, actual choice handlers,
// no fake dialogue or rendered state, no live account, no game source edits.
const intercept=({url,file})=>{
 if(url.pathname==='/lira-companion.js'){
  const src=fs.readFileSync(file,'utf8'),needle="updateLauncher();\n}\nif(document.readyState==='loading')";
  const replacement=`window.__v210LiraQA={prepare(id){if(overlay)hide(true);const s=inspect();stateFor(s);data.pendingLine=null;data.pendingStory=[];data.pendingStoryAt=0;data.lastAt=0;data.trust=12;data.chat=[];data.seen=allStoryLines().concat(relationshipScenes).map(x=>x.id).filter(x=>x!==id);data.classSeen[s.character.classId]=true;data.branchSeen[s.character.classId+':'+s.character.branch]=true;data.choices={};data.choiceReceipts={};save();process();return {pending:data.pendingLine?.id,ending:data.ending,stage:s.character.currentStage};},state(){return {pending:data?.pendingLine?.id,pendingText:data?.pendingLine?.text||'',ending:data?.ending,choices:{...(data?.choices||{})},trust:data?.trust};}};updateLauncher();\n}\nif(document.readyState==='loading')`;
  assert.ok(src.includes(needle));return src.replace(needle,replacement);
 }
 if(url.pathname==='/rpg-rework-ui.js'){
  const src=fs.readFileSync(file,'utf8'),needle=' boot();';
  const replacement=` window.__v210LiraHeroQA={stage(stage){const c=live();c.progress.currentStage=stage;c.progress.highestEver=Math.max(0,stage-1);save();},newHero(name){const c=engine.createCharacter(name,'assassin');selectedId=c.id;engine.state.activeCharacterId=c.id;screen='map';selectedStage=1;ensureCardDeck(live());save();render();return c.id;},render};boot();`;
  assert.ok(src.includes(needle));return src.replace(needle,replacement);
 }
};
const ready=page=>page.waitForFunction(()=>window.__v210LiraQA&&window.__v210LiraHeroQA&&window.TowerboundVisual210Lira);
runNative({domain:'lira-polish',root,intercept,ready,fixture:async({page,viewport,motion,browserName,tap,point,dock,hero,screenshot,clip,phase,evidence,dismiss})=>{
 phase('empty-roster');await page.locator('.tb-character-select-shell .tb-empty').waitFor();
 const empty=await page.locator('.tb-character-select-shell .tb-empty').evaluate(e=>({text:e.innerText,bg:getComputedStyle(e).backgroundImage,border:getComputedStyle(e).borderColor}));
 assert.match(empty.text,/Башня ждёт/);assert.match(empty.bg,/linear-gradient/);await screenshot('98-empty',{selector:'.tb-empty'});
 // Actual roster waiting state uses original cloud-ready state; only isolated
 // synthetic cloud status changes here, never a live account or saved hero.
 phase('loading-roster');
 await page.evaluate(()=>{window.TowerboundCloud.savesReady=false;window.TowerboundCloud.status=()=>({kind:'pending',remoteHasCharacters:true,text:'Ожидаем синхронизацию'});window.__v210LiraHeroQA.render();});
 await page.waitForFunction(()=>document.querySelector('.tb-empty h2')?.textContent.includes('Синхронизация сохранения'));
 await screenshot('98-loading',{selector:'.tb-empty'});
 await page.evaluate(()=>{window.TowerboundCloud.savesReady=true;window.TowerboundCloud.status=()=>({kind:'online',text:'Готово'});window.__v210LiraHeroQA.render();});
 phase('hero');await hero({classId:'assassin',branch:'bleed',level:10,name:'Лира QA'});await dismiss();
 // Capture the actual fixed dialogue as a viewport shot. Its child portrait
 // breathes continuously; Playwright's scrollIntoViewIfNeeded stability gate
 // must not try to stop or wait on that intentional motion. The real bounds
 // and artwork are checked separately before every modal capture.
 const modalShot=async(label,{alternate=false}={})=>{const box=await page.locator(active+' .tb-lira-card').boundingBox();assert.ok(box&&box.width>0&&box.height>0,label+' actual modal geometry');await screenshot(label,{alternate});};
 const choiceTouch=async(index=0)=>{const loc=page.locator(active+' .tb-lira-choice').nth(index);await loc.waitFor({state:'visible'});await loc.evaluate(e=>e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'}));await tap(active+' .tb-lira-choice',{index,scroll:false});};
 const close=async()=>{const n=page.locator(active+' .tb-lira-close');if(await n.isVisible())await tap(active+' .tb-lira-close',{scroll:false});await page.waitForFunction(()=>!document.querySelector('.tb-lira-pop:not(.is-hidden):not([aria-hidden="true"])'),null,{timeout:5000});};
 const prepare=async(id,stage)=>{await close();const q=await page.evaluate(({id,stage})=>{window.__v210LiraHeroQA.stage(stage);return window.__v210LiraQA.prepare(id);},{id,stage});assert.equal(q.pending,id,JSON.stringify(q));};
 const open=async()=>{await tap('.tb-lira-orb',{scroll:false});await page.locator(active).waitFor();};
 const verifyMood=async(mood)=>{const result=await page.locator(active).evaluate(e=>{const img=e.querySelector('.tb-lira-portrait img'),card=e.querySelector('.tb-lira-card'),composer=e.querySelector('.tb-lira-composer'),r=card.getBoundingClientRect(),hair=getComputedStyle(e.querySelector('.tb-lira-portrait'),'::after');return {mood:e.dataset.mood,src:img.getAttribute('src'),card:r.toJSON(),anim:getComputedStyle(img).animationName,hair:hair.backgroundImage,hairAnim:hair.animationName,accent:getComputedStyle(e).getPropertyValue('--v210-lira-accent').trim(),composer:getComputedStyle(composer).display};});assert.equal(result.mood,mood);assert.match(result.src,new RegExp('/'+mood+'\\.jpg'));assert.match(result.hair,new RegExp('hair-'+mood+'\\.svg'));assert.equal(result.composer,'none');assert.ok(result.card.left>=0&&result.card.right<=viewport.width+1&&result.card.top>=0&&result.card.bottom<=viewport.height+1,JSON.stringify(result));if(motion==='reduce'){assert.equal(result.anim,'none');assert.equal(result.hairAnim,'none');}else{assert.match(result.anim,/v210-lira-breath/);assert.match(result.hairAnim,/v210-lira-hair/);}return result;};
 const verifyArt=async(id)=>{const p=page.locator(active+' .v210-lira-illustration[data-v210-lira-art="'+id+'"] img');await p.waitFor();await page.waitForFunction(id=>{const i=document.querySelector('.v210-lira-illustration[data-v210-lira-art="'+id+'"] img');return i?.complete&&i.naturalWidth>0},id,{timeout:6000});const box=await p.boundingBox();assert.ok(box&&box.width>0&&box.height>=45,JSON.stringify(box));};
 phase('actual-portrait-emotions');
 await prepare('lira_chapter_005',5);const finishDark=await clip('94-dark-dialogue');await open();await finishDark();const smirk=await verifyMood('smirk');await modalShot('91-mood-smirk');await modalShot('94-dark-dialogue');
 if(evidence){await modalShot('92-breath-a');await page.waitForTimeout(2600);await modalShot('92-breath-b');}
 // Real first chapter choice produces actual laugh reply; no fake mood values.
 const choice=active+' .tb-lira-choice';const first=await page.locator(choice).first().innerText();assert.ok(first);
 if(evidence&&browserName==='chromium'){
  await modalShot('97-press-a');await page.locator(choice).first().evaluate(e=>e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'}));const {point:p}=await point(choice,{scroll:false});
  const cdp=await page.context().newCDPSession(page);let touchPainted=false;
  const painted=()=>page.locator(choice).first().evaluate(e=>({active:e.matches(':active'),outline:getComputedStyle(e).outlineWidth}));
  try{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});
   // Mobile engines may defer native :active until gesture recognition.
   touchPainted=await page.waitForFunction(sel=>{const e=document.querySelector(sel);return e?.matches(':active')&&parseInt(getComputedStyle(e).outlineWidth)>=2;},choice,{timeout:450}).then(()=>true).catch(()=>false);
   if(touchPainted){await screenshot('97-press-b');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{console.log('LIRA_TOUCH_HOLD_NO_ACTIVE',JSON.stringify(await painted()));await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});}
  }finally{await cdp.detach();}
  if(!touchPainted){
   // A real held mouse pointer on the same hit-tested control, never forcing
   // a pseudo-class. Capture the actual press feedback, then release outside
   // the control and commit the original choice with the real touchscreen.
   const {point:q}=await point(choice,{scroll:false});await page.mouse.move(q.x,q.y);await page.mouse.down();try{
    await page.waitForFunction(sel=>{const e=document.querySelector(sel);return e?.matches(':active')&&parseInt(getComputedStyle(e).outlineWidth)>=2;},choice,{timeout:1500});
    console.log('LIRA_NATIVE_PRESS',JSON.stringify(await painted()));await screenshot('97-press-b');
   }finally{await page.mouse.move(1,1);await page.mouse.up();}
   const visible=await page.locator(choice).first().isVisible();const pending=await page.evaluate(()=>window.__v210LiraQA.state().pending);
   if(visible&&pending==='lira_chapter_005')await choiceTouch();
  }
 }else await choiceTouch();
 await page.waitForFunction(()=>document.querySelector('.tb-lira-pop:not(.is-hidden)')?.dataset.mood==='laugh');const laugh=await verifyMood('laugh');assert.notEqual(laugh.accent,smirk.accent);await modalShot('91-mood-laugh');
 phase('actual-story-scenes');await prepare('lira_chapter_030',30);await open();const annoyed=await verifyMood('annoyed');await verifyArt('red-thread');await modalShot('91-mood-annoyed');await modalShot('93-emotion-annoyed');await modalShot('95-scene-red-thread');
 // Existing chapter answer asks to search for her sister -> actual flirt.
 await choiceTouch();await page.waitForFunction(()=>document.querySelector('.tb-lira-pop:not(.is-hidden)')?.dataset.mood==='flirt');const flirt=await verifyMood('flirt');assert.notEqual(flirt.accent,annoyed.accent);await modalShot('91-mood-flirt');await modalShot('93-emotion-flirt');
 for(const [id,stage,art] of [['lira_chapter_040',40,'winter-garden'],['lira_chapter_050',50,'broken-seal'],['lira_chapter_150',150,'closed-door'],['lira_chapter_175',175,'heart-seal']]){await prepare(id,stage);await open();await verifyArt(art);await modalShot('95-scene-'+art);}
 await close();
 // Each route is chosen in an independent real hero with genuine prerequisite
 // fixture state; click the original final option and verify persistent receipt.
 phase('four-original-endings');const endingStyles=[];
 const endingDiagnostic=()=>page.evaluate(()=>{const e=document.querySelector('.tb-lira-pop:not(.is-hidden):not([aria-hidden="true"])');return {hero:window.TowerboundReworkUI.inspect()?.character?.id,receipt:window.__v210LiraQA.state(),native:window.TowerboundLira.debug(),visual:e?.dataset.v210LiraEnding||null,scene:e?.dataset.v210LiraScene||null,mood:e?.dataset.mood||null,choices:[...(e?.querySelectorAll('.tb-lira-choice')||[])].map(x=>({label:x.textContent,box:x.getBoundingClientRect().toJSON()})),orb:document.querySelector('.tb-lira-orb')?.getBoundingClientRect().toJSON()};});
 for(const [i,route] of ['rewrite','together','free','guardian'].entries()){
  phase('four-original-endings:'+route);
  try{
   if(i>0){
    // Seed the *new isolated hero's* legitimate finale prerequisites in the
    // same native page task as creating it. Otherwise WebKit can schedule the
    // automatic first-arrival class greeting between dismiss() and prepare(),
    // while the hero is still floor 1. This is fixture setup only: production
    // process(), actual finale options, user touch and receipt remain unmodified.
    const q=await page.evaluate(i=>{window.__v210LiraHeroQA.newHero('Лира QA '+i);window.__v210LiraHeroQA.stage(250);return window.__v210LiraQA.prepare('lira_finale');},i);
    assert.equal(q.pending,'lira_finale',JSON.stringify(q));assert.equal(q.stage,250);assert.equal(q.ending,'');
   }else await prepare('lira_finale',250);
   await open();await verifyArt('threshold');assert.equal(await page.locator(choice).count(),4);
   console.log('LIRA_ENDING_BEFORE',route,JSON.stringify(await endingDiagnostic()));await choiceTouch(i);
   let committed=await page.waitForFunction(route=>window.__v210LiraQA.state().ending===route,route,{timeout:1800}).then(()=>true).catch(()=>false);
   if(!committed){
    const observed=await endingDiagnostic();console.log('LIRA_ENDING_NO_RECEIPT',route,JSON.stringify(observed));
    // Retry only if the real original choice was never accepted and the same
    // finale remains visible; never override a committed different receipt.
    if(!observed.receipt.ending&&observed.receipt.pending==='lira_finale'&&observed.scene==='threshold'&&observed.choices.length===4){await choiceTouch(i);committed=await page.waitForFunction(route=>window.__v210LiraQA.state().ending===route,route,{timeout:2500}).then(()=>true).catch(()=>false);}
   }
   assert.equal(committed,true,JSON.stringify(await endingDiagnostic()));
   let shown=await page.waitForFunction(route=>document.querySelector('.tb-lira-pop:not(.is-hidden):not([aria-hidden="true"])')?.dataset.v210LiraEnding==='ending-'+route,route,{timeout:2000}).then(()=>true).catch(()=>false);
   if(!shown){
    const observed=await endingDiagnostic();console.log('LIRA_ENDING_PENDING_REPLY',route,JSON.stringify(observed));
    // Native choice commits pendingLine before asynchronous reply. If the
    // actual reply is still pending but hidden, use ordinary orb to resume it.
    if(observed.receipt.ending===route&&observed.receipt.pending==='lira_ending_'+route&&!observed.visual&&!observed.mood){await open();shown=await page.waitForFunction(route=>document.querySelector('.tb-lira-pop:not(.is-hidden)')?.dataset.v210LiraEnding==='ending-'+route,route,{timeout:3500}).then(()=>true).catch(()=>false);}
   }
   assert.equal(shown,true,JSON.stringify(await endingDiagnostic()));await verifyArt('ending-'+route);
   const receipt=await page.evaluate(()=>({visual:document.querySelector('.tb-lira-pop:not(.is-hidden)').dataset.v210LiraEnding,ending:window.TowerboundLira.getBond().ending,record:window.__v210LiraQA.state(),accent:getComputedStyle(document.querySelector('.tb-lira-pop:not(.is-hidden)')).getPropertyValue('--v210-lira-accent').trim()}));
   assert.equal(receipt.ending,route,JSON.stringify(receipt));assert.equal(receipt.record.choices.lira_finale,'lira_ending_'+route);assert.equal(receipt.visual,'ending-'+route);endingStyles.push(receipt.accent);
   console.log('LIRA_ENDING_ACCEPTED',route,JSON.stringify(receipt));
   if(evidence||(route==='guardian'&&browserName==='chromium'&&process.env.TB_CAPTURE)){
    // Native animations-v1 types the real last bubble (<=420 characters)
    // and removes its real tap ripple. Wait for the exact actual pending
    // ending line text, full opacity and natural ripple cleanup.
    const expected=receipt.record.pendingText;assert.ok(expected.length>100);
    await page.waitForFunction(({active,expected})=>{const e=document.querySelector(active),last=[...(e?.querySelectorAll('.tb-lira-message.is-lira .tb-lira-bubble')||[])].at(-1);return last?.textContent===expected&&Number(getComputedStyle(last).opacity)>.98&&!document.querySelector('.tbx-ripple');},{active,expected},{timeout:8500});
    // The actual long ending remains scrollable on iPhone. Show the start
    // and, when necessary, a separate naturally scrolled final text frame.
    const scroll=await page.locator(active+' .tb-lira-conversation').evaluate(box=>{const last=[...box.querySelectorAll('.tb-lira-message.is-lira .tb-lira-bubble')].at(-1);box.scrollTop=Math.max(0,box.scrollTop+last.getBoundingClientRect().top-box.getBoundingClientRect().top);return {overflow:last.getBoundingClientRect().height>box.clientHeight+2};});
    await modalShot('96-ending-'+route);
    if(route==='guardian')await modalShot('99-iphone',{alternate:true});
    if(evidence&&scroll.overflow){await page.locator(active+' .tb-lira-conversation').evaluate(box=>{box.scrollTop=box.scrollHeight});await modalShot('96-ending-'+route+'-text-end');}
   }
   await close();
  }catch(err){console.error('LIRA_ENDING_FAILURE',route,JSON.stringify(await endingDiagnostic().catch(()=>null)),String(err));throw err;}
 }
 assert.equal(new Set(endingStyles).size,4,'four separately painted ending themes');
 phase('actual-account-states');await dock('account');await page.locator('.tb-account-auth').waitFor();
 await page.evaluate(()=>{window.TowerboundCloud.status=()=>({kind:'pending',text:'Проверка синхронизации'});window.__v210LiraHeroQA.render()});await page.locator('.tb-account-status.is-pending').waitFor();await screenshot('98-account-pending',{selector:'.tb-account-status.is-pending'});
 await page.evaluate(()=>{window.TowerboundCloud.status=()=>({kind:'error',text:'Проверка ошибки'});window.__v210LiraHeroQA.render()});await page.locator('.tb-account-status.is-error').waitFor();await screenshot('98-warning',{selector:'.tb-account-status.is-error'});
 await page.evaluate(()=>{window.TowerboundCloud.status=()=>({kind:'online',text:'Готово'});window.__v210LiraHeroQA.render()});await page.locator('.tb-account-status.is-online').waitFor();await screenshot('100-account',{selector:'.tb-account-auth'});
 await dock('map');await page.locator('.tb-gates-start[data-action="start"]').waitFor();assert.ok((await page.locator('.tb-gates-start[data-action="start"]').boundingBox())?.height>0);await screenshot('100-home');console.log('LIRA_VISUAL_REAL',viewport,motion,JSON.stringify({smirk,laugh,annoyed,flirt,endingStyles}));
}}).catch(err=>{console.error(err);process.exitCode=1;});
