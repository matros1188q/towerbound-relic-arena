'use strict';
// Read-only actual native idle/breathing audit, synthetic local state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'qa-artifacts','polish50-compact-hand'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});assert.equal(execFileSync('git',['hash-object','rpg-rework-ui.js'],{encoding:'utf8'}).trim(),'235729e8a692e4015942db35a682102f981c9648');
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaHand=()=>{const c=live(),b=battle;return JSON.parse(JSON.stringify({hand:c.hand.map(x=>[x.id,x.instanceId]),deck:c.deck.map(x=>[x.id,x.instanceId]),discard:c.discard.map(x=>[x.id,x.instanceId]),energy:c.currentEnergy,playerHp:c.run.playerHp,target:b?.targetIndex,enemies:b?.enemies.map(x=>[x.index,x.hp,x.alive]),cardsPlayed:b?.cardsPlayedThisTurn,round:b?.round,silver:c.silver,stage:c.run.stage?.stage,saves:c.cardDecks}));};window.__qaIdleCanonicalize=()=>{const c=live();c.id='qa-idle-canonical';selectedId=c.id;engine.state.activeCharacterId=c.id;};window.__qaIdleBattle=(test)=>{const c=live(),q=TowerboundBalanceQA;c.run.offeredModifierIds=['glass_cannon','iron_skin','last_stand'];engine.setRunModifier(c.id,'last_stand');q.startStage(test.stage);if(!battle)throw Error('Missing canonical battle');c.hand=['strike','defend','dash','strike','defend'].map(createCardInstance);c.currentEnergy=3;render();};}`;
const fixture=original.replace(key,key+hook);
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';assert.equal(progressionSource.split(playTick).length,2);
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');
const cases=[
 {name:'short-pve',w:375,h:667,stage:92,reduced:true},
 {name:'mobile-pve',w:375,h:812,stage:92},
 {name:'tall-pve',w:440,h:956,stage:92},
 {name:'short-boss',w:440,h:770,stage:50,reduced:true},
 {name:'desktop-pve',w:1440,h:900,stage:92},
 {name:'desktop-boss',w:1280,h:720,stage:50},
].filter(x=>!process.env.QA_HAND_CASE||process.env.QA_HAND_CASE===x.name);assert(cases.length);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
let missing=[];
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(/\.(mp3|wav|ogg|mp4)$/i.test(f)){res.writeHead(204);return res.end();}
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',fixture,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))missing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
async function open(browser,test){
 missing=[];const errors=[],page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:test.reduced?'reduce':'no-preference'});page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');localStorage.setItem('tb_lira_voice_enabled','0');});
 await page.goto(base+'?localQA=idle-breath',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundLiraLive&&window.TowerboundPveWorldArt&&window.TowerboundAAASpriteMotion,null,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA покой',test.classId||'assassin',test.gender||'male');window.__qaIdleCanonicalize();q.prepareSpecialization(test.branch||'poison',55);const c=e.state.characters[0];c.progress.highestEver=250;c.progress.currentStage=test.stage||92;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira.close(true);TowerboundSpeech.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();window.__qaIdleBattle(test)},test);
 await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.race([Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,6000))]);});
 return {page,errors};
}

const state=p=>p.evaluate(()=>__qaHand()), eq=assert.deepEqual;
const shot=(p,t,tag)=>p.screenshot({path:path.join(out,t.name+'-'+tag+'.jpg'),type:'jpeg',quality:80});
async function tap(p,loc){await loc.waitFor({state:'visible',timeout:15000});await loc.scrollIntoViewIfNeeded();if(p.context().pages().length&&await p.evaluate(()=>matchMedia('(pointer:coarse)').matches))await loc.tap({timeout:15000});else await loc.click({timeout:15000});}
const center=async l=>{const b=await l.boundingBox();assert(b&&b.width>0&&b.height>0);return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}};
const nativeGeom=p=>p.evaluate(()=>{const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();const s=getComputedStyle(e);const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;return {x:r.x,y:r.y,w:r.width,h:r.height,visible:r.width>0&&r.height>0&&s.visibility==='visible'&&s.display!=='none',hit:e===document.elementFromPoint(x,y)||e.contains(document.elementFromPoint(x,y)),name:e.getAttribute('aria-label')||e.title||e.textContent?.trim().slice(0,30)};};return {list:TowerboundHandModes.isList(),classList:!!document.querySelector('.tb-hand-list-mode'),toggle:box(document.querySelector('[data-action="hand-mode-toggle"]')),potion:box(document.querySelector('[data-battle-potion]')),energy:box(document.querySelector('.tb-reference-energy,.new-energy-pill,.tb-redesign-commandbar [class*=energy]')),hand:box(document.querySelector('#cardHand')),cards:[...document.querySelectorAll('#cardHand [data-card-play]')].map(e=>({index:e.dataset.cardPlay,type:e.dataset.cardType,cost:e.querySelector('.card-cost').textContent,box:box(e)})),enemies:[...document.querySelectorAll('.new-enemy-item')].map(e=>({index:e.dataset.target,art:box(e.querySelector('.new-enemy-img')),hp:box(e.querySelector('.new-enemy-hp-text'))})),scroll:[document.querySelector('#cardHand').scrollTop,document.querySelector('#cardHand').scrollHeight,document.querySelector('#cardHand').clientHeight]}});
const intersect=(a,b)=>a&&b?Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)):0;
function normalize(s){return {hand:s.hand.map(x=>x[0]),deck:s.deck.map(x=>x[0]),discard:s.discard.map(x=>x[0]),energy:s.energy,playerHp:s.playerHp,target:s.target,enemies:s.enemies,cardsPlayed:s.cardsPlayed,round:s.round,silver:s.silver,stage:s.stage,saves:s.saves}}
async function inspect(p,t,mode){
 const card=p.locator('#cardHand [data-card-play="0"] .card-img-wrapper');await card.scrollIntoViewIfNeeded();const pt=await center(card),s=await state(p),mobile=t.w<900,cdp=mobile?await p.context().newCDPSession(p):null;
 if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});else await p.mouse.move(pt.x,pt.y),await p.mouse.down();
 await p.waitForTimeout(1250);
 const overlay=p.locator('.tb-card-inspect-overlay:not(.tb-class-resource-overlay)'),visible=await overlay.isVisible();
 let detail=null;if(visible){detail=await p.evaluate(()=>{const o=document.querySelector('.tb-card-inspect-overlay:not(.tb-class-resource-overlay)'),m=o.querySelector('.tb-card-inspect-modal'),r=m.getBoundingClientRect();const enemies=[...document.querySelectorAll('.new-enemy-item .new-enemy-img')].map(e=>{const z=e.getBoundingClientRect(),area=Math.max(0,Math.min(r.right,z.right)-Math.max(r.left,z.left))*Math.max(0,Math.min(r.bottom,z.bottom)-Math.max(r.top,z.top));return{overlap:area/(z.width*z.height),idx:e.closest('[data-target]')?.dataset.target};});return{place:o.dataset.tbHandPlacement||'center',peek:o.hasAttribute('data-card-peek'),rect:[r.x,r.y,r.width,r.height],enemies,scroll:[m.scrollHeight,m.clientHeight],text:m.innerText.slice(0,500)};});await shot(p,t,mode+'-hold');}
 if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.mouse.up();
 await p.waitForTimeout(180);let closed=!(await overlay.isVisible());if(!closed){const close=overlay.locator('[data-card-inspect-close]');if(await close.count())await tap(p,close);}
 eq(await state(p),s,'hold/release must not play/reorder');
 return {visible,closed,detail};
}
async function record(browser,t){
 const {page:p,errors}=await open(browser,t);let report={name:t.name,stage:t.stage,width:t.w,height:t.h,errors,missing,issues:[]};try{
 await p.waitForFunction(()=>document.querySelector('#cardHand [data-card-play] .card-image')?.naturalWidth&&document.querySelector('.new-enemy-img')?.naturalWidth,null,{timeout:20000});await p.waitForTimeout(700);
 const original=await state(p);report.row=await nativeGeom(p);await shot(p,t,'row');
 assert.equal(report.row.cards.length,5);const toggle=p.locator('[data-action="hand-mode-toggle"]');
 if(t.w>=900){report.desktop={toggle:await toggle.count(),row:!report.row.classList};report.hold=await inspect(p,t,'desktop');if(!report.hold.visible)report.issues.push('desktop hold failed');eq(await state(p),original);console.log('HAND_AUDIT '+JSON.stringify(report));return;}
 assert.equal(await toggle.count(),1);report.holdRow=await inspect(p,t,'row');if(!report.holdRow.visible)report.issues.push('row hold failed');
 const target=p.locator('.new-enemy-item[data-target]').last().locator('.new-enemy-img');await tap(p,target);await p.waitForTimeout(300);const selected=await state(p);assert.notEqual(selected.target,undefined);report.selectedTarget=selected.target;
 await tap(p,toggle);await p.waitForTimeout(200);report.list=await nativeGeom(p);await shot(p,t,'list');eq(await state(p),selected,'toggle pure presentation');assert(report.list.list&&report.list.classList);
 for(const geom of [report.row,report.list]){if(!geom.toggle?.visible||geom.toggle.w<44||geom.toggle.h<44||!geom.toggle.hit)report.issues.push(['toggle target',geom.toggle]);if(intersect(geom.toggle,geom.potion)>1||intersect(geom.toggle,geom.energy)>1)report.issues.push(['overlap command',geom.toggle,geom.potion,geom.energy]);}
 eq(report.row.cards.map(x=>[x.index,x.type,x.cost]),report.list.cards.map(x=>[x.index,x.type,x.cost]),'costs/types same');
 report.holdList=await inspect(p,t,'list');if(!report.holdList.visible)report.issues.push('list hold failed');
 if((report.holdRow.detail?.peek&&!report.holdRow.closed)||(report.holdList.detail?.peek&&!report.holdList.closed))report.issues.push(['read-only peek persists after release',report.holdRow,report.holdList]);
 // Native swipe from text, not drag handle. A scroll operation must not play a card.
 const card=p.locator('#cardHand [data-card-play="0"] .card-name');await card.scrollIntoViewIfNeeded();const pt=await center(card),cdp=await p.context().newCDPSession(p),h=report.list.hand,dy=Math.min(100,Math.max(25,pt.y-h.y-8));await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pt.x,y:Math.round(pt.y-dy*i/5)}]});await p.waitForTimeout(35);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(400);report.scrollAfter=(await nativeGeom(p)).scroll;eq(await state(p),selected,'text scroll never casts');
 // Toggle back and forth after scroll; saved mode is local and exact.
 await tap(p,toggle);assert(!(await nativeGeom(p)).list);eq(await state(p),selected);
 await tap(p,toggle);assert((await nativeGeom(p)).list);eq(await state(p),selected);report.preference=await p.evaluate(()=>localStorage.getItem('tb-combat-hand-mode-v1'));assert.equal(report.preference,'list');
 // Existing attack in list uses actual native tap; verify no duplicate play.
 await tap(p,p.locator('#cardHand [data-card-play="0"] .card-name'));await p.waitForTimeout(1700);const played=await state(p);report.afterTap=normalize(played);report.preTap=normalize(selected);
 if(played.hand.length!==selected.hand.length-1||played.energy!==selected.energy-1||played.cardsPlayed!==selected.cardsPlayed+1)report.issues.push(['native list tap unexpected',report.preTap,report.afterTap]);
 report.afterPlayMode=await p.evaluate(()=>({mode:TowerboundHandModes.isList(),mounted:!!document.querySelector('.tb-hand-list-mode')}));if(!report.afterPlayMode.mode||!report.afterPlayMode.mounted)report.issues.push(['mode lost after play',report.afterPlayMode]);await shot(p,t,'after-play');
 const reloadMode=await p.evaluate(()=>localStorage.getItem('tb-combat-hand-mode-v1'));assert.equal(reloadMode,'list');
 console.log('HAND_AUDIT '+JSON.stringify(report));assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 }finally{fs.writeFileSync(path.join(out,t.name+'.json'),JSON.stringify(report,null,2));await p.close();}}
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const b=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{for(const t of cases)await record(b,t)}finally{await b.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
