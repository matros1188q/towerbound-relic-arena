'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {runNative}=require('./visual210-p2-native.cjs');
const anim=(page,selector,pseudo=null)=>page.locator(selector).first().evaluate((e,p)=>{const c=getComputedStyle(e,p);return {name:c.animationName,opacity:c.opacity,image:c.backgroundImage,position:c.backgroundPosition,pointer:c.pointerEvents,content:c.content};},pseudo);
const waitFrames=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
async function quiet(ctx){for(let i=0;i<8;i++){await ctx.dismiss();await ctx.page.waitForTimeout(150);const blocking=await ctx.page.evaluate(()=>[...document.querySelectorAll('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden),.tb-polish-backdrop.tb-levelup-burst')].some(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return h&&e.contains(h)}));if(!blocking)return;}throw Error('ordinary popup still blocks actual controls')}
async function touch(ctx,sel,opts){await quiet(ctx);await waitFrames(ctx.page);await ctx.tap(sel,opts);}
// Diagnostics are observation-only. Record real native control dispatch,
// exact floor identity and any notification when a route fails to mount.
async function route(ctx,sel,expected){const page=ctx.page;
 await page.evaluate(()=>{window.__tbCinemaRouteTrace=[];for(const type of ['touchstart','touchend','click'])document.addEventListener(type,e=>{const t=e.target?.closest?.('button,[data-action],[data-stage]');window.__tbCinemaRouteTrace.push({type,action:t?.dataset?.action,stage:t?.dataset?.stage,className:typeof t?.className==='string'?t.className:''});},{capture:true,once:true});});
 await touch(ctx,sel);
 try{await page.locator(expected).waitFor({state:'visible',timeout:12000});}
 catch(error){console.error('CINEMA_ROUTE_NATIVE_TRACE',JSON.stringify(await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0],r=c?.run;return {trace:window.__tbCinemaRouteTrace,progress:c?.progress,stage:r?.stage?.stage,mapStage:r?.expeditionMap?.stage,graph:document.querySelector('.tb-expedition-graph')?.dataset?.biome,heading:document.querySelector('.tb-expedition-heading')?.dataset,toast:document.querySelector('.tb-toast')?.textContent,screen:document.querySelector('#tbRpg .tb-v2')?.dataset?.screen,overlays:[...document.body.children].filter(e=>e.className&&typeof e.className==='string'&&e.className.includes('overlay')).map(e=>e.className)};}).catch(()=>null)));throw error;}
}
const expected=(motion,name)=>motion==='reduce'?'none':name;
async function titleScenario(ctx){
 const {page,hero,phase,screenshot,clip,motion}=ctx;phase('101–109 actual home, chapter plaque, elite offer');
 await hero({classId:'assassin',branch:'bleed',level:25});
 await ctx.dismiss();
 await page.locator('.tb210-cinema-silhouette[data-tb210-cinema-chapter="1"]').waitFor({state:'visible'});
 const home1=await anim(page,'.tb210-cinema-silhouette');assert.match(home1.image,/asset-polish\/tower-cutout\.webp/);assert.equal(home1.pointer,'none');await screenshot('103-tower-silhouette1',{selector:'.tb-home-scene'});
 const lightning=await anim(page,'.tb210-cinema-lightning'),reflection=await anim(page,'.tb-home-floor-card .tb210-cinema-reflection');
 assert.equal(lightning.name,expected(motion,'tb210-distant-lightning'));assert.equal(reflection.name,expected(motion,'tb210-metal-reflection'));
 if(motion==='no-preference'){
  // Native CSS animation progresses naturally, without seeking or pausing.
  for(const [label,selector,timeA,timeB] of [['107-distant-lightning','.tb210-cinema-lightning',0,6080]]){
   // Observe real painted CSS frames without forcing a compositor currentTime.
   // WebKit can retain accelerated animation backing surfaces after seeking.
   const a=await page.locator(selector).evaluate(e=>getComputedStyle(e).opacity);await screenshot(label+'-a',{selector:'.tb-home-scene'});
   await page.waitForFunction(({selector,a})=>{const e=document.querySelector(selector);return e&&Math.abs(Number(getComputedStyle(e).opacity)-Number(a))>.12;},{selector,a},{polling:'raf',timeout:18000});
   const b=await page.locator(selector).evaluate(e=>getComputedStyle(e).opacity);assert.notEqual(a,b,label+' actual rendered opacity');await screenshot(label+'-b',{selector:'.tb-home-scene'});
  }
 }else {assert.equal(lightning.opacity,'0');await screenshot('107-distant-lightning-reduced',{selector:'.tb-home-scene',alternate:true});}
 // Isolated QA fixture seeds one valid special event type at the actual floor.
 // Real UI still computes availability and renders its original offer.
 await page.evaluate(()=>{const c=window.TowerboundBalanceQA.engine().state.characters[0];c.run.mapEvents[1]='trial';window.TowerboundReworkUI.showMap();});
 const gate=await clip('108-gate-dust',{tail:1000});await route(ctx,'.tb-home-start-button','.tb-expedition-overlay[data-tb210-cinema-gate]');const dust=await anim(page,'.tb210-cinema-dust');assert.match(dust.image,/gate-dust.svg/);assert.equal(dust.name,expected(motion,'tb210-gate-dust'));await screenshot('108-gate-dust',{selector:'.tb-expedition-graph'});await gate();
 const h='.tb-expedition-heading[data-tb210-cinema-chapter="1"]';await page.locator(h).waitFor();assert.equal(await page.locator(h+' h2').getAttribute('data-tb210-cinema-roman'),'I');const plate=await anim(page,h);assert.match(plate.image,/chapter-reliefs.webp/);await screenshot('101-chapter1-title',{selector:h});await screenshot('102-chapter1-relief',{selector:h});
 // The compact home plaque hides this highlight. Verify motion on the visible floor badge.
 assert.equal(await page.locator('.tb-home-floor-card .tb210-cinema-reflection').isVisible(),false);
 const badge='.tb-expedition-floor-badge .tb210-cinema-reflection';
 await page.locator(badge).waitFor();
 const glint=await anim(page,badge);assert.equal(glint.name,expected(motion,'tb210-metal-reflection'));
 if(motion==='no-preference')await page.waitForFunction(({badge,a})=>Math.abs(Number(getComputedStyle(document.querySelector(badge)).opacity)-a)>.12,{badge,a:Number(glint.opacity)},{timeout:8000});
 const scrollClip=await clip('105-special-scroll',{tail:900});await touch(ctx,'.tb-expedition-special-event');const special='.tb-map-event-overlay[data-event-type="trial"]';await page.locator(special).waitFor();const name=await page.locator(special+' h2').innerText();assert.match(name,/Испытание Башни/);assert.match((await anim(page,special+' h2','::before')).image,/elite-crown.webp/);assert.equal((await anim(page,special+' .tb210-cinema-scroll')).name,expected(motion,'tb210-scroll-reveal'));await screenshot('104-elite-crown',{selector:special+' h2'});await screenshot('105-special-scroll',{selector:special+' .tb210-cinema-scroll'});await scrollClip();
 await touch(ctx,special+' [data-map-event-choice="leave"]');await page.locator(special).waitFor({state:'detached'});await touch(ctx,'.tb-expedition-back');
 // Actual current floor is an isolated QA setup, and actual tower stage touch opens
 // new chapter as regular player would. Never invent a displayed chapter title.
 await page.evaluate(()=>{const c=window.TowerboundBalanceQA.engine().state.characters[0];c.progress.highestEver=50;c.progress.currentStage=51;c.run.stage=null;c.run.expeditionMap=null;window.TowerboundReworkUI.showMap();});
 await page.locator('.tb210-cinema-silhouette[data-tb210-cinema-chapter="2"]').waitFor();const home2=await anim(page,'.tb210-cinema-silhouette');assert.notEqual(home2.position,home1.position);await screenshot('103-tower-silhouette2',{selector:'.tb-home-scene'});
 await touch(ctx,'.tb-home-prestart [data-action="tower-map-focus"]');const ch2='.tb-expedition-heading[data-tb210-cinema-chapter="2"][data-tb210-cinema-chapter-enter]';await route(ctx,'.tb-tower-map-overlay [data-stage="51"]',ch2);assert.equal(await page.locator(ch2+' h2').getAttribute('data-tb210-cinema-roman'),'II');assert.match(await page.locator(ch2+' h2').innerText(),/Пепельные владения/);assert.notEqual((await anim(page,ch2)).position,plate.position);assert.equal((await anim(page,ch2+' h2','::before')).name,expected(motion,'tb210-chapter-title'));await screenshot('101-chapter2-title',{selector:ch2});await screenshot('102-chapter2-relief',{selector:ch2});
}
async function seedAvailable(page,type){
 return page.evaluate(type=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0],r=c.run,API=window.TowerboundExpeditionMap,f=Number(r.stage.stage);for(let attempt=100;attempt<600;attempt++){const seed=String(c.id)+":"+f+":"+String(r.id||"run")+":attempt:"+attempt,m=API.createMap(f,seed,{attempt,bossEvery:10,chapters:E.balance.chapters.chapters});const n=API.availableNodes(m).find(n=>n.type===type);if(n){r.expeditionMapAttempts[String(f)]=attempt;r.expeditionMap=m;return n.id;}}throw Error('no real map seed for '+type);},type);
}
async function restTreasure(ctx){
 const {page,hero,phase,screenshot,clip,motion}=ctx;phase('110 actual rest and treasure route offers');
 await hero({classId:'assassin',branch:'bleed',level:10});await route(ctx,'.tb-home-start-button','.tb-expedition-graph');await touch(ctx,'.tb-expedition-back');
 const rest=await seedAvailable(page,'rest');await route(ctx,'.tb-home-start-button','.tb-expedition-graph');const rc=await clip('110-rest-entry',{tail:900});await touch(ctx,'[data-expedition-node="'+rest+'"]:not([disabled])');const camp='.tb-rest-node-overlay[data-tb210-cinema-entry="rest"]';await page.locator(camp).waitFor();assert.equal((await anim(page,camp+' .tb-camp-eyebrow','::after')).name,expected(motion,'tb210-rest-entry'));await screenshot('110-rest-entry',{selector:camp+' .tb-camp-modal'});await rc();await touch(ctx,camp+' [data-node-rest-heal]');await page.locator(camp).waitFor({state:'detached'});await touch(ctx,'.tb-expedition-back');
 const treasure=await seedAvailable(page,'treasure');await route(ctx,'.tb-home-start-button','.tb-expedition-graph');const tc=await clip('110-treasure-entry',{tail:900});await touch(ctx,'[data-expedition-node="'+treasure+'"]:not([disabled])');const offer='.tb-map-event-overlay[data-expedition-node-type="treasure"][data-tb210-cinema-entry="treasure"]';await page.locator(offer).waitFor();assert.equal((await anim(page,offer+' .tb-map-event-art-glint')).name,expected(motion,'tb210-treasure-entry'));await screenshot('110-treasure-entry',{selector:offer+' .tb-map-event-modal'});await tc();await touch(ctx,offer+' [data-expedition-node-action="leave"]');await page.locator(offer+' [data-expedition-node-action="continue"]').waitFor({state:'visible'});await touch(ctx,offer+' [data-expedition-node-action="continue"]');
}
async function battleStory(ctx){
 const {page,hero,phase,screenshot,clip,motion}=ctx;phase('110 actual battle and 106 true boss-echo story');
 await hero({classId:'assassin',branch:'bleed',level:25});
 // Set eligibility at actual floor 10, no false boss/echo/read flags. Traverse
 // valid generated swift nodes as scenario setup, then tap actual Boss marker.
 await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0];c.progress.highestEver=9;c.progress.currentStage=10;c.run.stage=null;c.run.expeditionMap=null;window.TowerboundReworkUI.showMap();});
 await touch(ctx,'.tb-home-prestart [data-action="tower-map-focus"]');await route(ctx,'.tb-tower-map-overlay [data-stage="10"]','.tb-expedition-graph');await touch(ctx,'.tb-expedition-back');
 await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0],m=c.run.expeditionMap,API=window.TowerboundExpeditionMap;for(let i=0;i<10;i++){const a=API.availableNodes(m);if(a.some(n=>n.type==='boss'))return;const n=a.find(n=>n.routeId==='swift')||a[0];if(!n)throw Error('actual route unavailable');API.selectNode(m,n.id);API.completeCurrentNode(m);}throw Error('boss never became available');});
 await touch(ctx,'.tb-home-start-button');await page.locator('.tb-expedition-node.is-boss.is-available').waitFor();const bc=await clip('110-battle-entry',{tail:750});await touch(ctx,'.tb-expedition-node.is-boss.is-available');const battle='.tb-v2[data-screen="battle"][data-tb210-cinema-entry="battle"]';await page.locator(battle).waitFor();assert.equal((await anim(page,battle+' .new-battle-top','::after')).name,expected(motion,'tb210-battle-entry'));await screenshot('110-battle-entry',{selector:'.new-battle-top'});await bc();
 // Isolated test hook only prepares a low-health original boss for a bounded
 // native accepted card action. The unmodified resolver alone earns the boss
 // victory, opens the real echo and records the authentic read receipt.
 const actual=await page.evaluate(()=>window.__tb210CinemaQA.prepare());assert.equal(actual.stage,10);assert.ok(actual.enemies.some(e=>e.type==='boss'&&e.phase===4));assert.equal(actual.enemies.length,3,'real phase transition summons two actual adds');console.log('CINEMA BOSS PREP',JSON.stringify(actual));
 // Phase advancement legitimately restores armor and summons adds. In this
 // bounded low-health fixture, the hook prepares all actual actors once.
 // Real native card touches defeat the adds first, then the boss; no flags,
 // fake receipts or direct finish calls. Never reset enemies after a hit.
 const diagnostics=()=>page.evaluate(()=>{const Q=window.TowerboundBalanceQA,c=Q.engine().state.characters[0];return {snapshot:Q.inspect(),stage:c.run.stage&&{stage:c.run.stage.stage,killed:c.run.stage.killedIndices,mobs:c.run.stage.mobs.map(x=>({type:x.type,role:x.role}))},pendingEcho:c.run.pendingEchoStage,body:[...document.querySelectorAll('.tb-victory-overlay,.card-reward-overlay,.tb-echo-past-overlay,.tb-card-choice-overlay')].map(x=>x.className)}});
 try{
  for(let i=0;i<10;i++){
   if(!(await page.evaluate(()=>window.TowerboundBalanceQA.inspect().battle)))break;
   await page.waitForFunction(()=>window.__tb210CinemaQA.ready(),null,{timeout:10000});
   const next=await page.evaluate(()=>window.__tb210CinemaQA.next());if(!next)break;
   if(next.endTurn){await touch(ctx,'#endturn');await page.waitForFunction(()=>window.__tb210CinemaQA.ready(),null,{timeout:15000});continue;}
   await touch(ctx,'[data-card-play="'+next.card+'"]');
   await page.waitForFunction(prior=>{const b=window.TowerboundBalanceQA.inspect().battle;return !b||b.cardsPlayedThisTurn>prior.cards;},next,{timeout:10000});
   console.log('CINEMA REAL BOSS CARD',JSON.stringify(next),JSON.stringify(await page.evaluate(()=>window.TowerboundBalanceQA.inspect().battle?.enemies?.map(e=>({index:e.index,hp:e.hp,alive:e.alive})))));
  }
  await page.locator('.tb-victory-overlay [data-victory-continue]').waitFor({state:'visible',timeout:10000});
 }catch(err){console.error('CINEMA BOSS FINAL DIAGNOSTIC',JSON.stringify(await diagnostics()));throw err;}await touch(ctx,'.tb-victory-overlay [data-victory-continue]');
 // Pending reward choices can stack; actual echo must be the visible real story.
 const echo='.tb-echo-past-overlay[data-stage="10"]';await page.locator(echo).waitFor({state:'visible',timeout:10000});assert.match((await anim(page,echo+' .tb-echo-past-card')).image,/radial-gradient/);const proof=await page.evaluate(()=>{const E=window.TowerboundBalanceQA.engine(),c=E.state.characters[0];return {entries:E.getBossVictoryArchive(c.id).entries,pending:c.run.pendingEchoStage,read:c.loreRead||[]};});assert.ok(proof.entries.some(e=>e.stage===10&&e.normal));assert.equal(proof.pending,10);assert.ok(!proof.read.includes('lore_01'));// Resolve only actually topmost unrelated reward controls before story.
 for(let i=0;i<6;i++){const hit=await page.evaluate(()=>{for(const selector of ['.tb-echo-past-overlay [data-echo-read]','.card-reward-overlay [data-card-reward-skip]','.tb-relic-reward-overlay [data-relic-reward-pick]','.tb-relic-reward-overlay [data-relic-reward-dismiss]','.tb-relic-acquired-overlay [data-relic-acquired-close]'])for(const e of document.querySelectorAll(selector)){const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!e.disabled&&h&&e.contains(h))return {selector,x:r.x+r.width/2,y:r.y+r.height/2};}return null;});if(!hit)break;if(hit.selector.includes('echo-read'))break;await page.touchscreen.tap(hit.x,hit.y);await waitFrames(page);}
 await screenshot('106-echo-story-vignette',{selector:echo+' .tb-echo-past-card'});await touch(ctx,echo+' [data-echo-read]');await page.waitForFunction(()=>window.TowerboundBalanceQA.engine().state.characters[0].loreRead.includes('lore_01'));
}
const intercept=async({file})=>{
 if(path.basename(file)!=='rpg-rework-ui.js')return null;
 const src=fs.readFileSync(file,'utf8'),at=src.lastIndexOf('})();');assert.ok(at>0);
 const hook=`
if(window.__TB_BALANCE_TEST_MODE)window.__tb210CinemaQA={
 prepare(){const c=live();if(!battle||battle.stage!==10||!battle.enemies.some(e=>e.type==='boss'))throw Error('actual boss not open');const e=battle.enemies.find(e=>e.type==='boss');e.hp=1;loadBattleEnemy(e.index); // real phase 2–4, armor and adds
 for(const x of battle.enemies){if(!x.alive)continue;x.hp=1;x.shield=0;x.weakness=null;x.resistance=null;}loadBattleEnemy(e.index);render();return{stage:battle.stage,enemies:battle.enemies.map(x=>({index:x.index,type:x.type,phase:x.phase,hp:x.hp,shield:x.shield}))};},
 ready(){return !battle||battle.actor?.type==='player'&&!battle.busy&&!battle.isCardAnimating&&!battle.enemyQueueState&&!battle.pendingCardAction;},
 next(){if(!battle)return null;const c=live();if(c.currentEnergy<1)return{endTurn:true};const alive=battle.enemies.filter(e=>e.alive&&e.hp>0),target=alive.find(e=>e.type!=='boss')||alive[0];if(!target)return null;loadBattleEnemy(target.index);let card=c.hand.findIndex(x=>x.id==='strike');if(card<0){const pile=c.deck.findIndex(x=>x.id==='strike')>=0?c.deck:c.discard,idx=pile.findIndex(x=>x.id==='strike');if(idx<0)throw Error('real saved strike unavailable');c.hand.push(pile.splice(idx,1)[0]);card=c.hand.length-1;}render();return{card,target:target.index,hp:target.hp,cards:Number(battle.cardsPlayedThisTurn)||0,energy:c.currentEnergy};}
};
`;

 return src.slice(0,at)+hook+src.slice(at);
};
(async()=>{const groups=[['title',titleScenario],['routes',restTreasure],['story',battleStory]],requested=process.env.TB_CINEMA_GROUP||'',failures=[];assert.ok(!requested||groups.some(g=>g[0]===requested));for(const [name,fixture] of groups){if(requested&&requested!==name)continue;
 const out=process.env.TB_CAPTURE,old=new Map();if(out&&fs.existsSync(out))for(const f of fs.readdirSync(out))if(/^captures-.*\.json$/.test(f))old.set(f,JSON.parse(fs.readFileSync(path.join(out,f),'utf8')));
 try{await runNative({domain:'chapter-cinema',fixture,...(name==='story'?{intercept}:{})});}catch(e){failures.push(name+': '+String(e));}
 finally{if(out&&fs.existsSync(out))for(const [f,prior] of old){const dest=path.join(out,f),current=fs.existsSync(dest)?JSON.parse(fs.readFileSync(dest,'utf8')):[];fs.writeFileSync(dest,JSON.stringify([...new Map([...prior,...current].map(x=>[x.file,x])).values()],null,2));}}
 }assert.deepEqual(failures,[],'all actual chapter cinema journeys must pass');})().catch(e=>{console.error(e);process.exitCode=1});
