'use strict';
// Read-only actual native idle/breathing audit, synthetic local state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'qa-artifacts','polish50-talent-nav'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});assert.equal(execFileSync('git',['hash-object','rpg-rework-ui.js'],{encoding:'utf8'}).trim(),'4e12f7953dbd0a68441b497721ce7c0aed7c289a');
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),ref=process.env.QA_BASE_REF;assert(ref);let variant='before';const baselineUI=execFileSync('git',['show',ref+':rpg-rework-ui.js'],{encoding:'utf8',maxBuffer:4*1024*1024}),baselineCSS=execFileSync('git',['show',ref+':talent-schools.css'],{encoding:'utf8'});const key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaTalentInit=()=>{const c=live(),nodes=treeNodes(c),core=nodes.find(x=>x.branch==="core");if(!core)throw Error('Missing canonical root');const tree=ensureTalentTreeState(c);tree.ranks[core.id]=Math.min(1,core.maxRank);rebuildTreeCache(c);const all=nodes.map(n=>({id:n.id,name:n.name,branch:n.branch,rank:Number(tree.ranks[n.id])||0,max:n.maxRank,status:treeStatus(c,n),description:n.description,connections:n.connections||[],required:n.requiredBranchPoints||0}));render();return all;};window.__qaIdleCanonicalize=()=>{const c=live();c.id='qa-talent-canonical';selectedId=c.id;engine.state.activeCharacterId=c.id;};window.__qaTalentState=()=>{const c=live();return JSON.stringify({level:c.level,xp:c.xp,branch:c.branch,legacy:c.talents,ranks:ensureTalentTreeState(c).ranks,points:treePointsEarned(c.level),silver:c.silver,diamonds:engine.state.account.diamonds,progress:c.progress,gear:c.gear,bag:c.bag,deck:c.cardDecks,hp:c.run.playerHp});};}`;
const fixture=original.replace(key,key+hook),baselineFixture=baselineUI.replace(key,key+hook);
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';assert.equal(progressionSource.split(playTick).length,2);
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');
const cases=[
 {name:'assassin-small',mode:'profile',w:375,h:667,stage:92,lang:'ru',classId:'assassin',branch:'poison'},
 {name:'bishop-mobile',mode:'profile',w:375,h:812,stage:92,lang:'ru',classId:'bishop',branch:'healing'},
 {name:'destroyer-short',mode:'profile',w:440,h:770,stage:92,lang:'ru',classId:'destroyer',branch:'greatsword'},
 {name:'dragonkin-tall',mode:'profile',w:440,h:956,stage:92,lang:'ru',classId:'dragonkin',branch:'fire_dragon'},
 {name:'duelist-desktop',mode:'profile',w:1280,h:720,stage:92,lang:'ru',classId:'duelist',branch:'rapier'},
 {name:'elemental-desktop',mode:'profile',w:1440,h:900,stage:92,lang:'ru',classId:'elemental',branch:'water'},
 {name:'shaman-small',mode:'profile',w:375,h:667,stage:92,lang:'ru',classId:'shaman',branch:'spirits'},
].filter(x=>!process.env.QA_TALENT_CASE||process.env.QA_TALENT_CASE===x.name);assert(cases.length);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
let missing=[];
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(/\.(mp3|wav|ogg|mp4)$/i.test(f)){res.writeHead(204);return res.end();}
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',variant==='before'?baselineFixture:fixture,'no-store');
 if(f==='talent-schools.css'&&variant==='before')return body('text/css',baselineCSS,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))missing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
async function open(browser,test){
 missing=[];const errors=[],page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:test.lang==='en'?'en-US':'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:test.reduced?'reduce':'no-preference'});page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(lang=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1',lang);localStorage.setItem('tb_lira_voice_enabled','0');},test.lang);
 await page.goto(base+'?localQA=idle-breath',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundLiraLive&&window.TowerboundPveWorldArt&&window.TowerboundAAASpriteMotion,null,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA Hero',test.classId||'assassin',test.gender||'male');window.__qaIdleCanonicalize();q.prepareSpecialization(test.branch||'poison',55);const c=e.state.characters[0];c.progress.highestEver=250;c.silver=1000000;e.state.account.diamonds=1000;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira.close(true);TowerboundSpeech.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();TowerboundReworkUI.openProfileTab('talents')},test);
 await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.race([Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,6000))]);});
 return {page,errors};
}



const state=p=>p.evaluate(()=>__qaTalentState()),shot=(p,t,n)=>p.screenshot({path:path.join(out,t.name+'-'+variant+'-'+n+'.jpg'),type:'jpeg',quality:80});
async function tap(p,t,loc){await loc.waitFor({state:'visible',timeout:12000});if(t.w<900)await loc.tap({timeout:15000});else await loc.click({timeout:15000});}
const geometry=p=>p.evaluate(()=>{const rect=e=>{if(!e)return null;const b=e.getBoundingClientRect();return{x:b.left,y:b.top,w:b.width,h:b.height,r:b.right,b:b.bottom}};const list=document.querySelector('.tb-tn-tiers'),header=document.querySelector('.tb-ch-topbar'),dock=document.querySelector('#tbGlobalBottomNav'),detail=document.querySelector('.tb-tn-detail'),shell=document.querySelector('.tb-talent-schools'),tabs=document.querySelector('.tb-sheet-tabs');return{header:rect(header),dock:rect(dock),tabs:rect(tabs),list:rect(list),detail:rect(detail),shell:rect(shell),scroll:{top:list.scrollTop,max:list.scrollHeight-list.clientHeight,h:list.clientHeight},selected:document.querySelector('.tb-tn.is-selected')?.dataset.treeSelect||null,points:document.querySelector('.tb-tree-points')?.innerText,scale:visualViewport?.scale||1,viewport:[innerWidth,innerHeight],bodyScroll:[document.documentElement.scrollLeft,document.documentElement.scrollTop],layoutOverflow:document.documentElement.scrollWidth-innerWidth}});
async function nativeScroll(p,t,down=true,fine=false){
 const l=p.locator('.tb-tn-tiers'),b=await l.boundingBox();if(!b||b.height<28)return false;const x=Math.round(b.x+b.width*.5),start=Math.round(b.y+b.height*(down?.83:.17)),end=Math.round(b.y+b.height*(down?.17:.83));
 if(t.w>=900){await p.mouse.move(x,Math.round((start+end)/2));await p.mouse.wheel(0,(down?1:-1)*(fine?48:Math.max(300,b.height*2)));await p.waitForTimeout(180);}
 else{const c=await p.context().newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start}]});for(let i=1;i<=8;i++){await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(start+(end-start)*i/8)}]});await p.waitForTimeout(30);}await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(250);await c.detach();}return true;
}
async function hit(p,l){return await l.evaluate(e=>{const b=e.getBoundingClientRect(),list=e.closest('.tb-tn-tiers')?.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,top=document.elementFromPoint(x,y);return{box:[b.x,b.y,b.width,b.height],visible:b.width>0&&b.height>0&&x>=0&&y>=0&&x<innerWidth&&y<innerHeight&&(!list||x>=list.left&&x<=list.right&&y>=list.top&&y<=list.bottom),fullyVisible:!!list&&b.top>=list.top-1&&b.bottom<=list.bottom+1&&b.bottom<=innerHeight+1,hit:top===e||e.contains(top),top:top?.className||top?.tagName};});}
async function choose(p,t,id,expected,record){
 const l=p.locator('[data-tree-select="'+id+'"]');const h=await hit(p,l);record.hit=h;if(!h.visible||!h.hit){record.issue='node not actually clickable at centre';return false;}await tap(p,t,l);await p.waitForTimeout(250);const g=await geometry(p);record.result=g;const detail=p.locator('.tb-tn-detail');if(expected.branch!=='core'){if(!await detail.isVisible()){record.issue='detail missing after selection';return false;}record.text=await detail.innerText();record.button=await detail.locator('[data-tree-node]').count()?await detail.locator('[data-tree-node]').evaluate(e=>({disabled:e.disabled,id:e.dataset.treeNode,label:e.textContent})):null;record.detailContains=record.text.includes(expected.name);}
 if(g.selected!==id||expected.branch!=='core'&&!record.detailContains){record.issue='wrong selected talent/detail';return false;}return true;
}
async function record(b,t){const {page:p,errors}=await open(b,t);let rep={variant,name:t.name,width:t.w,height:t.h,issues:[],errors,missing};try{
 const list=p.locator('.tb-tn-tiers');await list.waitFor({state:'visible',timeout:15000});const nodes=await p.evaluate(()=>__qaTalentInit());await list.waitFor({state:'visible',timeout:15000});await p.waitForTimeout(350);const original=await state(p);rep.initial=await geometry(p);rep.nodes={total:nodes.length,branches:[...new Set(nodes.map(x=>x.branch))]};await shot(p,t,'initial');
 const core=nodes.find(n=>n.branch==='core'),available=nodes.find(n=>n.branch!=='core'&&n.status==='available'),locked=nodes.find(n=>n.branch!=='core'&&n.status==='locked');assert(core?.rank===1&&available&&locked,'fixture has canonical learned core, available and locked nodes');
 rep.core={id:core.id,rank:core.rank};rep.available={id:available.id};rep.locked={id:locked.id};
 // The first available and locked node are native selected from the current visible lanes.
 for(const n of [available,locked]){const l=p.locator('[data-tree-select="'+n.id+'"]');for(let i=0;i<20;i++){const h=await hit(p,l);if(h.visible&&h.hit)break;const g=await geometry(p);if(!await nativeScroll(p,t,h.box[1]+h.box[3]/2>g.list.y+g.list.h/2,true))break;}
 const rec=n===available?rep.available:rep.locked;await choose(p,t,n.id,n,rec);if(rec.issue)rep.issues.push(rec.issue+': '+n.id);assert.equal(await state(p),original,'viewing node must not learn or spend');if(n===available){rep.afterAvailable=await geometry(p);await shot(p,t,'available');}}
 await shot(p,t,'locked');rep.afterLocked=await geometry(p);
 // Search for last node in each actual class lane. This must select and reveal
 // that exact node, never buy it or move the fixed header/dock out of view.
 rep.search=[];
 for(const br of rep.nodes.branches.filter(x=>x!=='core')){
  const lane=nodes.filter(n=>n.branch===br),last=lane[lane.length-1],input=p.locator('#talentTreeSearch');await input.waitFor({state:'visible'});await input.fill(last.name);await p.waitForTimeout(130);
  const found=p.locator('[data-tree-search-result="'+last.id+'"]');await found.waitFor({state:'visible',timeout:6000});await tap(p,t,found);await p.waitForTimeout(350);
  const g=await geometry(p),l=p.locator('[data-tree-select="'+last.id+'"]'),h=await hit(p,l),text=await p.locator('.tb-tn-detail').innerText();const r={branch:br,id:last.id,selected:g.selected,name:last.name,hit:h,geometry:g,detail:text,rankShown:text.includes(last.rank+' / '+last.max)};
  if(g.selected!==last.id||!text.includes(last.name)||!h.visible||!h.hit||!h.fullyVisible)rep.issues.push(['search did not reveal exact real target',r]);
  rep.search.push(r);assert.equal(await state(p),original,'search selection read-only');
  const clear=p.locator('[data-tree-search-clear]');if(await clear.isVisible())await tap(p,t,clear);await p.waitForTimeout(180);
 }
 await shot(p,t,'last-search');
 // Native scroll from current location to top and bottom; touch gestures
 // begin inside the existing scrollport, never directly call scrollTop.
 rep.scrollTrace=[];
 for(const down of [false,true]){for(let i=0;i<50;i++){const g=await geometry(p);rep.scrollTrace.push({down,top:g.scroll.top,max:g.scroll.max,h:g.scroll.h});if(down?g.scroll.top>=g.scroll.max-3:g.scroll.top<=3)break;if(!await nativeScroll(p,t,down)){rep.issues.push(['scrollport too short for native scroll',g.scroll]);break;}assert.equal(await state(p),original,'scrolling may not learn a node');}}
 rep.bottom=await geometry(p);await shot(p,t,'bottom');
 if(rep.bottom.scroll.top<rep.bottom.scroll.max-8)rep.issues.push(['native scroll not reaching bottom',rep.bottom.scroll]);
 rep.last=[];
 for(const br of rep.nodes.branches.filter(x=>x!=='core')){const lane=nodes.filter(n=>n.branch===br),n=lane[lane.length-1],rec={branch:br,id:n.id};await choose(p,t,n.id,n,rec);rep.last.push(rec);if(variant==='after'&&!rec.hit.fullyVisible)rep.issues.push(['last node not fully visible',rec]);if(rec.issue)rep.issues.push(rec.issue+': '+n.id);assert.equal(await state(p),original,'viewing final node read-only');}
 await shot(p,t,'last-selected');rep.final=await geometry(p);
 if(variant==='after'){const inspector=p.locator('.tb-tn-inspection');assert(await inspector.isVisible(),'selected talent inspector visible');const b=await inspector.boundingBox();rep.inspector=await inspector.evaluate(e=>({h:e.clientHeight,scroll:e.scrollHeight,top:e.scrollTop,controls:[...e.querySelectorAll('button')].map(x=>({txt:x.textContent,action:x.dataset.treeNode||x.dataset.treePathStep||null,disabled:x.disabled}))}));assert(rep.inspector.h>=44,'readable inspector scrollport');
  for(let n=0;n<16;n++){const q=await inspector.evaluate(e=>({top:e.scrollTop,max:e.scrollHeight-e.clientHeight}));if(q.top>=q.max-3)break;const x=Math.round(b.x+b.width*.5),sy=Math.round(b.y+b.height*.84),ey=Math.round(b.y+b.height*.18);if(t.w>=900){await p.mouse.move(x,Math.round((sy+ey)/2));await p.mouse.wheel(0,200);await p.waitForTimeout(140);}else{const c=await p.context().newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:sy}]});for(let i=1;i<=6;i++){await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(sy+(ey-sy)*i/6)}]});await p.waitForTimeout(30);}await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(150);await c.detach();}}
  rep.inspector.tail=await inspector.evaluate(e=>({top:e.scrollTop,max:e.scrollHeight-e.clientHeight}));assert(rep.inspector.tail.top>=rep.inspector.tail.max-8,'entire selected description/path reachable via actual scroll');await shot(p,t,'inspector-tail');
  for(const g of [rep.afterAvailable,rep.afterLocked,rep.bottom,rep.final,...rep.search.map(x=>x.geometry)])assert(g.scroll.h>=100,'selected tree retains at least one full row: '+JSON.stringify(g.scroll));
  assert.deepEqual(rep.issues,[],'no actual usability failure in candidate');
 }
 for(const g of [rep.initial,rep.afterLocked,rep.bottom,rep.final,...rep.search.map(x=>x.geometry)]){if(!g.header||g.header.y<-2||g.header.b>t.h||g.dock&&g.dock.y<g.header.b)rep.issues.push(['fixed header/dock geometry',g]);}
 assert.equal(await state(p),original);assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);console.log('TALENT_NAV_AUDIT '+JSON.stringify(rep));return rep;
 }finally{fs.writeFileSync(path.join(out,t.name+'-'+variant+'.json'),JSON.stringify(rep,null,2));await p.close();}}
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const b=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{for(const t of cases){variant='before';const a=await record(b,t);variant='after';const z=await record(b,t);assert.deepEqual(a.nodes,z.nodes);assert.deepEqual(a.core,z.core);assert.equal(a.initial.points,z.initial.points);console.log('TALENT_NAV_PAIR '+JSON.stringify({name:t.name,before:{selected:a.afterAvailable?.scroll,locked:a.afterLocked?.scroll,bottom:a.bottom?.scroll,issues:a.issues},after:{selected:z.afterAvailable?.scroll,locked:z.afterLocked?.scroll,bottom:z.bottom?.scroll,inspector:z.inspector,issues:z.issues},exact:true}));}}finally{await b.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
