'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runNative}=require('./visual210-p2-native.cjs');
// Each journey uses a fresh native process so WebKit does not carry the
// talent/deck atlas, boss receipt and archive book in one compositor session.
function helpers({page,tap:rawTap,dock,dismiss,hero,screenshot,clip,phase,motion}){
 const ordinary='.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden),.tb-polish-backdrop.tb-levelup-burst,.tb-level-up-modal';
 const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
 const activeOrdinary=()=>page.evaluate(sel=>[...document.querySelectorAll(sel)].some(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);if(!r.width||!r.height||s.display==='none'||s.visibility==='hidden'||Number(s.opacity)<.05)return false;for(const fx of [.25,.5,.75])for(const fy of [.25,.5,.75]){const h=document.elementFromPoint(r.x+r.width*fx,r.y+r.height*fy);if(h&&el.contains(h))return true;}return false;}),ordinary);
 const quiet=async()=>{for(let i=0;i<12;i++){await dismiss();if(!await activeOrdinary()){await page.waitForTimeout(180);if(!await activeOrdinary())return;}await page.waitForTimeout(90);}throw Error('ordinary popup still intercepts native touch');};
 const tap=async(sel,opts)=>{await quiet();await settle();try{return await rawTap(sel,opts)}catch(e){if(!await activeOrdinary())throw e;await quiet();await settle();return rawTap(sel,opts)}};
 // Profile/dock and progression overlays restore nested scroll in subsequent
 // rAFs. Move actual scrollports into reach, then hit-test without auto-scroll.
 const touchCentered=async(sel,opts={})=>{await quiet();await settle();const loc=page.locator(sel).filter({visible:true}).nth(opts.index||0);await loc.waitFor({state:'visible'});await loc.evaluate(el=>{
  el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  for(let port=el.parentElement;port&&port!==document.body;port=port.parentElement){const s=getComputedStyle(port);if(!/(auto|scroll)/.test(s.overflowY)||port.scrollHeight<=port.clientHeight+2)continue;const r=el.getBoundingClientRect(),p=port.getBoundingClientRect(),top=Math.max(0,p.top),bottom=Math.min(innerHeight,p.bottom);if(bottom-top<40)continue;port.scrollTop+=(r.y+r.height/2)-(top+(bottom-top)*.38);}
 });await settle();try{return await rawTap(sel,{...opts,scroll:false,timeout:5000});}catch(err){console.error('CENTERED TOUCH',sel,JSON.stringify(await loc.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {rect:[r.x,r.y,r.width,r.height],hit:h?.outerHTML?.slice(0,220),scroll:[...document.querySelectorAll('.tb-v2,.tb-profile,.tbp-content')].map(p=>({cls:p.className,top:p.scrollTop,height:p.clientHeight,scrollHeight:p.scrollHeight}))}})));throw err;}};
 const tab=async(id,dest)=>{for(let i=0;i<3;i++){if(await page.locator(dest).isVisible())return;const sel='#tbRpg .tb-v2[data-screen="profile"] .tb-sheet-tabs button[data-tab="'+id+'"]';await tap(sel);await settle();if(await page.locator(dest).isVisible())return;await quiet();}throw Error('actual profile tab failed '+id)};
 return {quiet,tap,touchCentered,tab,settle};
}
async function talentDeck(ctx){
 const {page,dock,dismiss,hero,screenshot,clip,phase,motion}=ctx;const {quiet,tap,touchCentered,tab,settle}=helpers(ctx);
 const state=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return {ranks:{...c.talentTree?.ranks},decks:c.cardDecks,diary:[...(c.progression?.liraDiaryRead||[])],achievements:[...(c.achievements||[])]};});
 const shot=(label,selector)=>screenshot(label,{selector,alternate:motion==='reduce'});
 const anim=async(selector,pseudo)=>page.locator(selector).first().evaluate((e,p)=>{const c=getComputedStyle(e,p||null);return {name:c.animationName,opacity:c.opacity,image:c.backgroundImage,position:c.backgroundPosition,pointers:c.pointerEvents};},pseudo);
 phase('real talent constellation');
 await hero({classId:'assassin',branch:'bleed',level:25});
 // The shared native helper now legitimately equips the first starter deck.
 // Prepare a distinct second saved loadout for the actual touch-to-apply flow,
 // validate its exact content with the production engine, leave first equipped.
 const setup=await page.evaluate(()=>{const Q=window.TowerboundBalanceQA,E=Q.engine(),c=E.state.characters[0],d=c.cardDecks,first=E.equippedSavedDeck(c.id);if(!first||!E.validateSavedDeck(c.id,first).valid)throw Error('expected real equipped starter deck');let second=null;for(const id of Object.keys(Q.cardDatabase())){if(first.cards.includes(id))continue;const candidate={id:'visual210-p2-second',name:'Путь алой печати',icon:1,cards:[...first.cards.slice(0,-1),id]};if(E.validateSavedDeck(c.id,candidate).valid){second=candidate;break;}}if(!second)throw Error('could not find real unlocked card for second saved loadout');d.list.push(second);return {first:first.id,second:second.id,card:second.cards.at(-1),valid:E.validateSavedDeck(c.id,second).valid};});
 assert.ok(setup.valid&&setup.first!==setup.second&&setup.card);
 await quiet();await dock('profile');await quiet();await tab('talents','.tb-tn-screen');await page.locator('.tb-tn-links line').first().waitFor({state:'attached'});
 const star=await anim('.tb-tn-tiers');assert.match(star.image,/star-chart.svg/);await shot('61-constellation','.tb-tn-tiers');
 const branches=await page.locator('.tb-tn-tabs [data-tree-branch]').evaluateAll(nodes=>nodes.map(n=>{const c=getComputedStyle(n,'::before');return{branch:n.dataset.treeBranch,image:c.backgroundImage,position:c.backgroundPosition,pointer:c.pointerEvents};}));assert.equal(branches.length,3);assert.equal(new Set(branches.map(b=>b.position)).size,3);assert.ok(branches.every(b=>b.image.includes('branch-sigils.svg')&&b.pointer==='none'));await shot('63-branch-symbols','.tb-tn-tabs');
 const before=await state(),core=page.locator('.tb-tn.is-core'),id=await core.getAttribute('data-tree-select');assert(id);await tap('.tb-tn.is-core');const purchase=await clip('64-talent-rune',{tail:940});await tap('.tb-tn-buy:not([disabled])');await page.waitForFunction(id=>!!document.querySelector('.tb-tn[data-tree-select="'+id+'"][data-tb210-talent-receipt]'),id);const after=await state();assert.equal(after.ranks[id],(before.ranks[id]||0)+1,'real accepted talent rank');const rune=await anim('.tb-tn[data-tb210-talent-receipt]','::after');assert.equal(rune.name,motion==='reduce'?'none':'tb210-talent-rune');await shot('64-talent-rune','.tb-tn[data-tb210-talent-receipt]');await purchase();
 // Learn an actually connected available branch talent, not forged rank.
 const linked=page.locator('.tb-tn.tb-tn-available:not(.is-core)').first();await linked.waitFor({state:'visible'});const linkedId=await linked.getAttribute('data-tree-select');await tap('.tb-tn[data-tree-select="'+linkedId+'"]');await tap('.tb-tn-buy:not([disabled])');await page.waitForFunction(()=>!!document.querySelector('.tb-tn-links line.is-learned'));const links=await page.locator('.tb-tn-links line.is-learned').evaluateAll(n=>n.map(x=>({stroke:getComputedStyle(x).stroke,dash:getComputedStyle(x).strokeDasharray})));assert.ok(links.length&&links.every(l=>l.stroke==='rgb(255, 233, 167)'&&l.dash!=='none'));await shot('62-learned-links','.tb-tn-tiers');
 phase('actual saved deck apply and fan');
 await tab('skills','.tb-deck-hub');await page.locator('.tb-dk-deck[data-deck-pick="'+setup.first+'"]').waitFor();await page.locator('.tb-dk-deck[data-deck-pick="'+setup.second+'"]').waitFor();const cover=await anim('.tb-dk-deck[data-deck-pick]','::before');assert.match(cover.image,/folio-frame.svg/);assert.equal(cover.pointers,'none');await shot('65-deck-covers','.tb-dk-decklist');
 const beforePick=await state();assert.equal(beforePick.decks.equippedSnapshot.id,setup.first);
 await touchCentered('[data-deck-pick="'+setup.second+'"]');await page.locator('.tb-dk-deck.is-active[data-deck-pick="'+setup.second+'"]').waitFor();
 const old=await state();assert.equal(old.decks.equippedSnapshot.id,setup.first,'selecting saved deck for editing must not equip it');assert.equal(old.decks.active,setup.second);
 const apply=page.locator('[data-deck-equip="'+setup.second+'"]:not([disabled])');
 try{await apply.waitFor({state:'visible',timeout:7000});}catch(e){console.error('DECK APPLY ELIGIBILITY',JSON.stringify(await page.evaluate(id=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0],d=c.cardDecks,b=document.querySelector('.tb-dk-equip');return{active:d.active,equipped:d.equippedSnapshot?.id,validation:E.validateSavedDeck(c.id,d.list.find(x=>x.id===id)),button:b&&{text:b.textContent,disabled:b.disabled,target:b.dataset.deckEquip},surface:document.querySelector('#tbRpg .tb-v2')?.dataset.screen};},setup.second)));throw e;}
 const deckId=await apply.getAttribute('data-deck-equip');assert.equal(deckId,setup.second);const fanClip=await clip('66-deck-fan',{tail:900});await touchCentered('[data-deck-equip="'+deckId+'"]');await page.locator('.tb210-deck-fan[data-tb210-deck-receipt]').waitFor({state:'visible'});const now=await state();assert.deepEqual(now.decks.list,old.decks.list,'saved deck contents unchanged by application');assert.equal(now.decks.equippedSnapshot.id,deckId);const fan=await page.locator('.tb210-deck-fan').evaluate(e=>({id:e.dataset.tb210DeckId,pointers:getComputedStyle(e).pointerEvents,children:e.children.length,animation:getComputedStyle(e.firstElementChild).animationName}));assert.deepEqual(fan,{id:deckId,pointers:'none',children:4,animation:motion==='reduce'?'none':'tb210-deck-fan-open'});await shot('66-deck-fan','.tb210-deck-fan');await fanClip();
}
async function trophy(ctx){
 const {page,dock,dismiss,hero,screenshot,clip,phase,motion}=ctx;const {quiet,tap,touchCentered,tab,settle}=helpers(ctx);
 const state=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return {ranks:{...c.talentTree?.ranks},decks:c.cardDecks,diary:[...(c.progression?.liraDiaryRead||[])],achievements:[...(c.achievements||[])]};});
 const shot=(label,selector)=>screenshot(label,{selector,alternate:motion==='reduce'});
 const anim=async(selector,pseudo)=>page.locator(selector).first().evaluate((e,p)=>{const c=getComputedStyle(e,p||null);return {name:c.animationName,opacity:c.opacity,image:c.backgroundImage,position:c.backgroundPosition,pointers:c.pointerEvents};},pseudo);
 phase('actual boss victory and earned achievements');
 await hero({classId:'assassin',branch:'bleed',level:10,deck:false});await quiet();
 const earned=await page.evaluate(()=>{const E=window.TowerboundRework,c=E.state.characters[0];c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;c.run.stage=null;E.beginStage(c.id,10);E.setExpeditionEncounter(c.id,'boss',true,true);const r=E.finishEnemy(c.id,{targetIndex:0});if(!r.stageComplete)throw Error('actual gate was not completed');for(const id of ['achievement_01','achievement_07']){const s=E.achievementState(c.id,id);if(!s.ready)throw Error(id+' not actually earned');E.claimAchievement(c.id,id);}window.TowerboundReworkUI.showMap();return {archive:E.getBossVictoryArchive(c.id),claimed:c.achievements.slice()};});assert.ok(earned.archive.entries.some(x=>x.stage===10));assert.ok(earned.claimed.includes('achievement_01')&&earned.claimed.includes('achievement_07'));
 await quiet();await dock('progress');await page.locator('.tbp-trophy-hall').waitFor({state:'visible'});await touchCentered('.tbp-trophy-hall>summary');await page.locator('.tbp-trophy-hall[open]').waitFor({state:'visible'});await touchCentered('.tbp-trophy-shelf>summary',{index:0});const actualBoss=page.locator('[data-trophy-boss="10"]');await actualBoss.waitFor({state:'visible'});const display=await anim('[data-trophy-boss="10"] .tbp-trophy-art');assert.match(display.image,/radial-gradient/);await shot('67-trophy-hall','[data-trophy-boss="10"]');
 await touchCentered('.tbp-trophy-shelf>summary',{index:2});const medals=await page.locator('.tbp-trophy-row[data-trophy-achievement]>.tbp-trophy-medal').evaluateAll(n=>n.map(e=>({id:e.parentElement.dataset.trophyAchievement,image:getComputedStyle(e).backgroundImage,position:getComputedStyle(e).backgroundPosition})));assert.ok(medals.some(x=>x.id==='achievement_01')&&medals.some(x=>x.id==='achievement_07'));assert.ok(medals.every(x=>x.image.includes('achievement-medals.svg')));assert.equal(new Set(medals.map(x=>x.position)).size,medals.length);await shot('68-achievement-art','[data-trophy-achievement="achievement_07"]');
}
async function diary(ctx){
 const {page,dock,dismiss,hero,screenshot,clip,phase,motion}=ctx;const {quiet,tap,touchCentered,tab,settle}=helpers(ctx);
 const state=()=>page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return {ranks:{...c.talentTree?.ranks},decks:c.cardDecks,diary:[...(c.progression?.liraDiaryRead||[])],achievements:[...(c.achievements||[])]};});
 const shot=(label,selector)=>screenshot(label,{selector,alternate:motion==='reduce'});
 const anim=async(selector,pseudo)=>page.locator(selector).first().evaluate((e,p)=>{const c=getComputedStyle(e,p||null);return {name:c.animationName,opacity:c.opacity,image:c.backgroundImage,position:c.backgroundPosition,pointers:c.pointerEvents};},pseudo);
 phase('read actual diary entry');
 await hero({classId:'assassin',branch:'bleed',level:10,deck:false});await quiet();await dock('progress');await page.locator('#tbProgressionOverlay:not([hidden])').waitFor({state:'visible'});await tap('#tbProgressionOverlay [data-progress-tab="lore"]');await page.locator('.tbp-lira-diary-entry.is-next').waitFor({state:'visible'});const paper=await anim('.tbp-lira-diary-entry.is-next .tbp-lira-diary-copy');assert.match(paper.image,/linear-gradient/);await shot('69-diary-book','.tbp-lira-diary-entry.is-next');
 const prior=await state(),diaryButton=page.locator('.tbp-lira-diary-entry.is-next [data-tbp^="read-lira-diary:"]'),action=await diaryButton.getAttribute('data-tbp');assert(action.startsWith('read-lira-diary:'));const diaryId=action.slice(16),diaryClip=await clip('70-new-diary-entry',{tail:950});await touchCentered('[data-tbp="'+action+'"]');try{await page.waitForFunction(()=>document.querySelector('.tbp-lira-diary-entry.is-read[data-tb210-new-archive="read"]'),null,{timeout:7000});}catch(err){console.error('DIARY RECEIPT DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({read:window.TowerboundRework.state.characters[0].progression?.liraDiaryRead,trace:window.__tb210DiaryTrace,events:window.__tb210DiaryEvents,entry:[...document.querySelectorAll('.tbp-lira-diary-entry')].map(x=>({cls:x.className,mark:x.dataset.tb210NewArchive,title:x.querySelector('b')?.textContent})),visible:!!document.querySelector('#tbProgressionOverlay:not([hidden])')}))));throw err;}console.log('ACTUAL DIARY DISPATCH',JSON.stringify(await page.evaluate(()=>({trace:window.__tb210DiaryTrace,events:window.__tb210DiaryEvents}))));const read=await state();assert.deepEqual(read.diary,[...prior.diary,diaryId]);const ink=await anim('.tbp-lira-diary-entry.is-read[data-tb210-new-archive] >summary','::after');assert.equal(ink.name,motion==='reduce'?'none':'tb210-archive-ink');await shot('70-new-diary-entry','.tbp-lira-diary-entry.is-read[data-tb210-new-archive]');await diaryClip();
 await tap('#tbProgressionOverlay button[data-tbp="close"]');await page.locator('#tbProgressionOverlay:not([hidden])').waitFor({state:'hidden'});
}

// Test-only, non-mutating trace of the actual delivered progression source.
// It does not synthesize a click or receipt. Records the event and each real
// branch so a missed gesture is distinguishable from a persistence defect.
const diaryIntercept=async({file})=>{
 if(path.basename(file)!=='progression-24.js')return null;
 let source=fs.readFileSync(file,'utf8');
 const put=(a,b)=>{assert.equal(source.split(a).length,2,'exact diary trace anchor '+a.slice(0,80));source=source.replace(a,b);};
 put("async function act(a){const c=active();if(!c)return;","async function act(a){const c=active();if(String(a).startsWith('read-lira-diary:'))window.__tb210DiaryTrace.push({where:'act',action:a,active:c?.id,sameEngine:engine===window.TowerboundRework,sameHero:c===window.TowerboundRework?.state?.characters?.[0],floor:c?.progress?.currentStage,read:c?.progression?.liraDiaryRead?.slice()});if(!c)return;");
 put("case'read-lira-diary':{const id=String(a).slice(16),entry=LIRA_DIARY.find(x=>x.id===id);","case'read-lira-diary':{const id=String(a).slice(16),entry=LIRA_DIARY.find(x=>x.id===id);window.__tb210DiaryTrace.push({where:'branch',id,entry:entry?.id,stage:entry?.stage});");
 put("p.liraDiaryRead.push(id);msg='Запись «'","p.liraDiaryRead.push(id);window.__tb210DiaryTrace.push({where:'receipt',read:p.liraDiaryRead.slice(),sameProgression:p===c.progression});msg='Запись «'");
 put("}save();render();if(msg)toast(msg)}catch(e){toast(e.message||'Операция не выполнена')}}","}if(String(a).startsWith('read-lira-diary:'))window.__tb210DiaryTrace.push({where:'pre-save',read:c.progression?.liraDiaryRead?.slice()});save();render();if(String(a).startsWith('read-lira-diary:'))window.__tb210DiaryTrace.push({where:'post-render',read:c.progression?.liraDiaryRead?.slice(),rows:[...document.querySelectorAll('.tbp-lira-diary-entry')].map(x=>x.className)});if(msg)toast(msg)}catch(e){if(String(a).startsWith('read-lira-diary:'))window.__tb210DiaryTrace.push({where:'caught',error:String(e),stack:e.stack});toast(e.message||'Операция не выполнена')}}");
 put("overlay.addEventListener('click',e=>{const t=e.target.closest('[data-progress-tab]');","overlay.addEventListener('click',e=>{window.__tb210DiaryTrace.push({where:'overlay-click',action:e.target?.closest?.('[data-tbp]')?.dataset.tbp,tab:e.target?.closest?.('[data-progress-tab]')?.dataset.progressTab,target:e.target?.outerHTML?.slice(0,160),prevented:e.defaultPrevented});const t=e.target.closest('[data-progress-tab]');");
 return "window.__tb210DiaryTrace=[];"+source;
};
const diaryInit=async page=>page.addInitScript(()=>{
 window.__tb210DiaryEvents=[];
 for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])for(const capture of [true,false])document.addEventListener(type,e=>{
  if(!e.target?.closest?.('#tbProgressionOverlay'))return;
  const t=e.target,button=t.closest?.('[data-tbp]'),r=button?.getBoundingClientRect();
  window.__tb210DiaryEvents.push({type,capture,time:performance.now(),trusted:e.isTrusted,action:button?.dataset.tbp,target:t.outerHTML?.slice(0,160),prevented:e.defaultPrevented,rect:r&&[r.x,r.y,r.width,r.height],x:e.clientX,y:e.clientY});
  if(window.__tb210DiaryEvents.length>50)window.__tb210DiaryEvents.shift();
 },{capture,passive:true});
});
(async()=>{
 const requested=process.env.TB_PROGRESSION_GROUP||'',groups=[['talent-deck',talentDeck],['trophy',trophy],['diary',diary]];
 assert.ok(!requested||groups.some(g=>g[0]===requested),'unknown TB_PROGRESSION_GROUP');
 const failures=[];
 for(const [name,fixture] of groups){if(requested&&requested!==name)continue;
  // Preserve each helper-generated evidence manifest when successive fresh
  // browsers use the same viewport/motion file names.
  const out=process.env.TB_CAPTURE,old=new Map();if(out&&fs.existsSync(out))for(const f of fs.readdirSync(out))if(/^captures-.*\.json$/.test(f))old.set(f,JSON.parse(fs.readFileSync(path.join(out,f),'utf8')));
  try{await runNative({domain:'progression',fixture,...(name==='diary'?{intercept:diaryIntercept,init:diaryInit}:{})});}catch(err){failures.push(name+': '+String(err));console.error('PROGRESSION GROUP FAILURE',name,String(err));}
  finally{if(out&&fs.existsSync(out))for(const [f,prior] of old){const file=path.join(out,f),current=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];const map=new Map([...prior,...current].map(x=>[x.file,x]));fs.writeFileSync(file,JSON.stringify([...map.values()],null,2));}}
 }
 assert.deepEqual(failures,[],'all independent progression journeys must pass');
})().catch(e=>{console.error(e);process.exitCode=1});
