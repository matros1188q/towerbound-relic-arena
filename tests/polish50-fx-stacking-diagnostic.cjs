'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-fx-readability-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts','polish50-fx-readability'),base='http://127.0.0.1:8123/';
const sourceBlobs=Object.fromEntries(['rpg-rework-ui.js','pve-cinema.js','pve-cinema.css','aaa-perspective-motion.js'].map(f=>[f,execFileSync('git',['hash-object',f],{encoding:'utf8'}).trim()]));console.log('FX_SOURCE '+JSON.stringify(sourceBlobs));
fs.mkdirSync(out,{recursive:true});
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaAttackState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaFxScene=(mode,stage,count)=>{const c=live(),q=TowerboundBalanceQA,canonical=['epic','aoe','status-aoe'].includes(mode);if(canonical){c.run.offeredModifierIds=['glass_cannon','iron_skin','last_stand'];engine.setRunModifier(c.id,'glass_cannon');}q.startStage(stage);const source=battle.enemies.slice();if(canonical){if(source.length!==count)throw Error('Canonical encounter count '+source.length+' expected '+count);for(const enemy of battle.enemies)enemy.shield=0;window.__qaReset(false);}else battle.enemies=Array.from({length:count||1},(_,i)=>({...JSON.parse(JSON.stringify(source[i%source.length])),index:i}));battle.targetIndex=battle.enemies[0].index;selectBattleTarget(battle.targetIndex,false);planEnemyIntents();const candidates=Object.values(CARD_DATABASE).filter(card=>card&&deckClassScope(c,card)&&(card.classId===c.classId||card.class_id===c.classId)&&Number(card.cost)>=0&&Number(card.cost)<=3&&(canonical?Number(cardEffects(card).damageAll)>0:Number(cardEffects(card).damage)>0)&&!card.costX&&!card.isXCost&&cardChoiceOptions(card,c,battle.enemies[0],battle).length===1);candidates.sort((a,b)=>Math.abs(Number(a.cost)-1)-Math.abs(Number(b.cost)-1)||Number(cardEffects(b).damage)-Number(cardEffects(a).damage)||a.id.localeCompare(b.id));const card=mode==='epic'?CARD_DATABASE.water_x_bigaoe:mode==='status-aoe'?CARD_DATABASE.water_x_apply:candidates[0];if(!card||!deckClassScope(c,card))throw Error('Missing legal existing card '+c.classId);const second=mode==='status-aoe'?CARD_DATABASE.water_x_aoe:mode==='rapid'?card:null;if(second&&!deckClassScope(c,second))throw Error('Missing legal second card');c.hand=[createCardInstance(card.id),createCardInstance(second?.id||'defend'),createCardInstance('dash'),createCardInstance('defend'),createCardInstance('strike')];c.currentEnergy=3;render();};window.__qaCanonicalize=()=>{const c=live();c.id='qa-hit-canonical';selectedId=c.id;engine.state.activeCharacterId=c.id;};}`;
const fixture=original.replace(key,key+hook);
// The progression module increments real elapsed-playtime once per 10 s.
// Freeze ONLY this independently scheduled accounting tick in synthetic
// QA, not engine/battle/animation timers; boot/auth tracking remains live.
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';
assert.equal(progressionSource.split(playTick).length,2,'expected exact independent playtime accounting interval');
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');

const cfg=(name,w,h,mode,stage,count,motion=true,classId='elemental',branch='water')=>({name,w,h,mode,stage,count,motion,classId,branch,gender:'male'});
const cases=[cfg('rapid-two',440,956,'rapid',92,1,true,'duelist',null),cfg('fatal-nonfinal',375,812,'fatal',2,2,true,'destroyer',null)];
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
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;const realDate=Date.now.bind(Date);Date.now=()=>window.__qaFixtureDate??realDate();window.__qaFixtureDate=1798600000000;let forced=0;window.__qaReset=(dense=false)=>{seed=5192;forced=dense?40:0};Math.random=()=>{const r=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;return forced>0?(forced--,.94+r*.05):r};localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');});
 await page.goto(base+'?localQA=attack-audit',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();e.state.account.settings={...e.state.account.settings,sound_enabled:true,music_enabled:false,volume_master:1,volume_effects:.8,volume_music:0};q.createCharacter('QA анимация',test.classId);if(['epic','aoe','status-aoe'].includes(test.mode))window.__qaCanonicalize();if(test.branch)q.prepareSpecialization(test.branch,55);const c=e.state.characters[0];c.gender=test.gender;c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=55;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset(test.count===7);window.__qaFxScene(test.mode,test.stage,test.count)},test);
 return {page,errors,missing,requests};
}

async function record(browser,test){
 const {page,errors,missing}=await open(browser,test,'baseline');try{
 await page.waitForSelector('.new-battle-wrap .new-hero-stage-img',{state:'attached',timeout:30000});await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{})))});await page.waitForTimeout(500);
 const before=await page.evaluate(()=>{window.__qaFixtureDate=null;return window.__qaAttackState()});
 const snapshot=()=>page.evaluate(()=>{const info=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {class:e.className,tag:e.tagName,z:s.zIndex,position:s.position,transform:s.transform,filter:s.filter,opacity:s.opacity,isolation:s.isolation,contain:s.contain,overflow:s.overflow,background:s.background,clip:s.clipPath,display:s.display,box:[r.x,r.y,r.width,r.height].map(x=>+x.toFixed(1))}};const all=['.new-battle-wrap','.new-battle-middle','.new-enemies-side','.new-enemy-item','.new-enemy-img','.tb-perspective-enemy-plate','.new-enemy-intent','.tb-cine-target-info','.new-enemy-hp-text','.new-enemy-hp-bar','.new-enemy-name','[data-combat-status]','.v2-damage-preview','.new-hero-stage','.tb-cine-ghost','.tb-cine-class-mark'];return all.flatMap(sel=>[...document.querySelectorAll(sel)].slice(0,3).map(e=>({sel,node:info(e),ancestors:[...function*(x){while(x){yield x;x=x.parentElement}}(e.parentElement)].slice(0,8).map(info)})))});console.log('STACK_INITIAL '+JSON.stringify({name:test.name,data:await snapshot()}));
 await page.evaluate(()=>{window.__qaStackSamples=[];const q=window.__qaStackSamples;let last='';function raf(){const f=[...document.querySelectorAll('.tb-cine-ghost,.tb-cine-class-mark')];for(const e of f){const c=getComputedStyle(e),r=e.getBoundingClientRect(),animations=e.getAnimations().map(a=>[a.animationName,a.currentTime,a.playState]);const entry={kind:e.className,ms:c.animationDuration,parent:e.parentElement.className,z:c.zIndex,opacity:c.opacity,rect:[r.x,r.y,r.width,r.height],animations};if(q.length<200)q.push(entry)}requestAnimationFrame(raf)}requestAnimationFrame(raf)});
 const tap=async l=>test.w<900?l.tap({timeout:15000}):l.click({timeout:15000});
 await tap(page.locator('#cardHand [data-card-play="0"]').first());await page.waitForFunction(n=>window.__qaAttackState().battle?.cardsPlayedThisTurn>n,before.battle.cardsPlayedThisTurn,{timeout:15000});await page.waitForFunction(()=>document.querySelector('.tb-cine-ghost,.tb-cine-class-mark'),null,{timeout:1500}).catch(()=>{});
 console.log('STACK_AFTER '+JSON.stringify({name:test.name,data:await snapshot()}));
 await page.screenshot({path:path.join(out,test.name+'-actual.png')});await page.waitForTimeout(1000);let samples=await page.evaluate(()=>window.__qaStackSamples);console.log('STACK_SAMPLES '+JSON.stringify({name:test.name,samples:samples.slice(0,30)}));assert.deepEqual(errors,[]);assert.deepEqual([...new Set(missing)],[]);return {name:test.name,samples:samples.length,errors,missing};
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
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{const results=[];for(const test of cases)results.push(await record(browser,test));fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2));console.log('PASS_ALL '+results.length);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
