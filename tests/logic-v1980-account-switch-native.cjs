'use strict';
// Exact production cloud JS, pinned real SDK, isolated loopback Auth/REST/CAS.
// Full production UI used only by the legacy tests. No production service/account.
// Test-only fixture writes represent player save mutations, no game source instrumentation.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.cwd()),mode=process.env.QA_SAVE_CASE||'cloud',browserName=process.env.QA_BROWSER||'chromium';
const user={id:'00000000-0000-4000-8000-000000000123',aud:'authenticated',role:'authenticated',email:'qa-release@towerbound.com',email_confirmed_at:'2026-01-01T00:00:00Z',app_metadata:{provider:'email'},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
let row=null,transport='normal',writes=[],reads=[],auths=0,history=[],tokens=new Set(),unexpected=[];const tokenOwners=new Map(),accountRows=new Map(),accountHistory=new Map();const otherUser={...user,id:'00000000-0000-4000-8000-000000000456',email:'qa-other@towerbound.com'},emptyUser={...user,id:'00000000-0000-4000-8000-000000000789',email:'qa-empty@towerbound.com'};
const copy=x=>JSON.parse(JSON.stringify(x));
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function session(owner=user){const now=Math.floor(Date.now()/1000),id='session-'+(++auths),token=b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:owner.id,aud:'authenticated',role:'authenticated',exp:now+3600,iat:now,session_id:id})+'.synthetic';tokens.add(token);tokenOwners.set(token,owner);return{access_token:token,token_type:'bearer',expires_in:3600,expires_at:now+3600,refresh_token:'refresh-'+id,user:owner}}
const json=(res,s,d)=>res.writeHead(s,{'Content-Type':'application/json','Cache-Control':'no-store','x-supabase-api-version':'2024-01-01'}).end(JSON.stringify(d));
const mime=f=>({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream');
const balance=Object.fromEntries(fs.readdirSync(path.join(root,'configs/balance')).filter(n=>n.endsWith('.json')).map(n=>[n.slice(0,-5),JSON.parse(fs.readFileSync(path.join(root,'configs/balance',n),'utf8'))]));
const {createEngine}=require('../rpg-rework-v2.js');let stamp=Date.UTC(2026,0,1),rnd=0;
const e=createEngine(balance,{now:()=>++stamp,random:()=>((++rnd*.61803398875)%1)});
const a=e.createCharacter('Legacy Bishop','bishop'),b=e.createCharacter('Legacy Assassin','assassin');
const state=e.saveSnapshot();state.account.diamonds=123;state.account.tomeCopies={assassin_bleed:3};state.account.unlockedCards=[];state.account.liraName={n:2};state.bank.silver=345;
const first=state.characters[0],second=state.characters[1];state.activeCharacterId=second.id;
Object.assign(first,{silver:0,level:12,xp:5000,branch:'healing',progress:{highestEver:10,currentStage:11,checkpoints:[10]},equipmentSystemVersion:2});
Object.assign(second,{silver:987,level:20,xp:16000,branch:'bleed',progress:{highestEver:20,currentStage:21,checkpoints:[10,20]},equipmentSystemVersion:2});
first.gear[0]={id:'old-gear-equipped',type:'equipment',slot:'weapon',itemLevel:14,rarity:'Редкая',stats:{attack:11,defense:0,health:0},refine:3};
first.bag.push({id:'old-gear-bag',type:'equipment',slot:'accessory',itemLevel:12,rarity:'Редкая',stats:{attack:2,defense:3,health:4},refine:2});
first.bag.push({id:'old-core-a',type:'craft_material',quantity:750},{id:'old-core-b',type:'craft_material',quantity:450});
second.bag.push({id:'old-core-c',type:'craft_material',quantity:8},{id:'old-core-d',type:'craft_material',quantity:12});
second.cardDecks={active:'legacy-deck',equipped:'',list:[{id:'legacy-deck',name:'Legacy saved deck',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};
const legacyState=copy(state);
const modern=createEngine(balance,{state:copy(state),now:()=>++stamp,random:()=>0.23}).saveSnapshot();
// Genuine v3 drops acquired by an affected character whose restored schema
// flag remained stale. Retain the old source alongside valid current items.
let gearStamp=Date.UTC(2026,1,1);
const lootEngine=createEngine(balance,{now:()=>++gearStamp,random:()=>0}),lootHero=lootEngine.createCharacter('Current Gear QA','bishop'),lootLive=lootEngine.state.characters[0];
lootLive.level=70;lootLive.branch='healing';lootLive.progress={highestEver:10,currentStage:11,checkpoints:[10]};
const currentWorn=lootEngine.rollLoot(lootLive,{type:'boss'},1,true,false)[0];assert.equal(currentWorn.equipmentVersion,3);lootEngine.equipItem(lootHero.id,currentWorn.id);
const currentBag=lootEngine.rollLoot(lootLive,{type:'boss'},4,true,false)[0];assert.equal(currentBag.equipmentVersion,3);
const wornSlot=lootLive.gear.findIndex(x=>x?.id===currentWorn.id);assert.equal(wornSlot,0);
const mixedModern=copy(legacyState),mixedHero=mixedModern.characters[0],retiredWorn=mixedHero.gear[0];
mixedHero.gear[0]=copy(currentWorn);mixedHero.gear[1]=retiredWorn;mixedHero.bag.push(copy(currentBag));mixedHero.equipmentGuaranteedAtStage=copy(lootLive.equipmentGuaranteedAtStage);
mixedHero.run.snapshot={stage:11,hp:mixedHero.run.playerHp,silver:mixedHero.silver,deck:[],relics:[],gear:copy(mixedHero.gear),marker:'preserve'};
mixedHero.run.snapshot.gear[1]={...copy(currentBag),id:'stale-snapshot-no-longer-owned'};
const expectedModernWorn=copy(currentWorn),expectedModernBag=copy(currentBag),expectedModernGuarantee=copy(lootLive.equipmentGuaranteedAtStage);
const v1={active:'hero-legacy-b',chars:[{id:'hero-legacy-a',name:'Ancient Warden',cls:'warden',branch:1,level:12,xp:5000,stage:11,bestStage:11,silver:0,diamonds:42,bag:[{id:'old-potion-a',type:'potion',quantity:2}],gear:[{id:'legacy-v1-equip',name:'Old sword',slot:0,ri:2,rarity:'Редкая',stat:{atk:17,def:3,hp:8,crit:2,evade:1}}],tal:{legacySkill:2},kills:5},{id:'hero-legacy-b',name:'Ancient Reaper',cls:'reaper',branch:'1',level:20,xp:16000,stage:21,bestStage:21,silver:876,diamonds:81,bag:[{id:'old-potion-b',type:'potion',quantity:1},{id:'legacy-v1-bag',name:'Old amulet',slot:5,ri:2,rarity:'Редкая',stat:{atk:8,def:6,hp:10,crit:2,evade:1}}],gear:[],kills:7}]};
function snapshot(value){return{schemaVersion:1,game:'towerbound-relic-arena',savedAt:'2026-01-01T00:00:00Z',keys:value}}
function serverValue(){return JSON.parse(row.save_data.keys['tb-rpg-v2'])}
function rowFrom(keys,revision=7){return{save_data:snapshot(keys),revision,updated_at:new Date(1767225600000+revision*1000).toISOString()}}
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'),p=u.pathname;let body='';if(req.method==='POST')for await(const chunk of req)body+=chunk;
 if(mode==='account-switch'&&p.startsWith('/auth/v1/')){
  if(p.endsWith('/token')){const request=JSON.parse(body||'{}'),mail=request.email||'';return json(res,200,session(mail.startsWith('qa-other')?otherUser:mail.startsWith('qa-empty')?emptyUser:user));}
  if(p.endsWith('/logout'))return json(res,200,{});
  if(p.endsWith('/user'))return json(res,200,tokenOwners.get((req.headers.authorization||'').slice(7))||user);
  return json(res,404,{});
 }
 if(mode==='account-switch'&&p.startsWith('/rest/v1/')){
  const owner=tokenOwners.get((req.headers.authorization||'').slice(7));if(!owner)return json(res,401,{code:'PGRST301',message:'JWT expired'});
  const current=accountRows.get(owner.id)||null,prior=accountHistory.get(owner.id)||[];
  if(p.endsWith('/player_saves')){assert.equal(u.searchParams.get('user_id'),'eq.'+owner.id);const fields=u.searchParams.get('select');reads.push({owner:owner.id,fields,revision:current?.revision||0});return json(res,200,current?[fields==='revision,updated_at'?{revision:current.revision,updated_at:current.updated_at}:current]:[]);}
  if(p.endsWith('/player_save_history')){assert.equal(u.searchParams.get('user_id'),'eq.'+owner.id);return json(res,200,prior);}
  if(p.endsWith('/save_player_game')){const x=JSON.parse(body),game=JSON.parse(x.p_save_data.keys['tb-rpg-v2']||'{}');writes.push({owner:owner.id,expected:x.p_expected_revision,heroes:game.characters?.map(c=>c.id),silver:game.characters?.[0]?.silver,transport});if(transport==='account-a-unavailable'&&owner.id===user.id)return json(res,504,{code:'PGRST003',message:'connection pool timeout'});if(x.p_expected_revision!==(current?.revision||0))return json(res,409,{code:'40001',message:'SAVE_CONFLICT'});if(!game.characters?.length)return json(res,400,{code:'SAVE_GUARD_BLOCKED',message:'empty save'});if(current)prior.push(current);accountHistory.set(owner.id,prior);const next={save_data:x.p_save_data,revision:(current?.revision||0)+1,updated_at:new Date(1767225600000+((current?.revision||0)+1)*1000).toISOString()};accountRows.set(owner.id,next);return json(res,200,[{revision:next.revision,updated_at:next.updated_at}]);}
  if(req.method!=='GET')unexpected.push(p);return json(res,200,[]);
 }
 if(p.startsWith('/auth/v1/')){if(p.endsWith('/token'))return json(res,200,session());if(p.endsWith('/logout'))return json(res,200,{});if(p.endsWith('/user'))return json(res,200,user);return json(res,404,{})}
 if(p.startsWith('/rest/v1/')){const valid=tokens.has((req.headers.authorization||'').slice(7));if(!valid)return json(res,401,{code:'PGRST301',message:'JWT expired'});
 if(p.endsWith('/player_saves')){assert.equal(u.searchParams.get('user_id'),'eq.'+user.id);const fields=u.searchParams.get('select');reads.push({transport,fields,revision:row?.revision||0});if(transport==='unavailable'||transport==='stale-read-504')return json(res,504,{code:'PGRST003',message:'connection pool timeout'});return json(res,200,row?[fields==='revision,updated_at'?{revision:row.revision,updated_at:row.updated_at}:row]:[])}
 if(p.endsWith('/player_save_history'))return json(res,200,history);
 if(p.endsWith('/save_player_game')){const x=JSON.parse(body);writes.push({transport,readCount:reads.length,expected:x.p_expected_revision,keys:Object.keys(x.p_save_data.keys),canonicalHeroes:JSON.parse(x.p_save_data.keys['tb-rpg-v2']||'{}').characters?.length??null});if(transport==='unavailable')return json(res,504,{code:'PGRST003',message:'connection pool timeout'});if(transport==='precommit-gateway'){transport='normal';return json(res,504,{code:'PGRST003',message:'connection pool timeout'})}if(x.p_expected_revision!==(row?.revision||0))return json(res,409,{code:'40001',message:'SAVE_CONFLICT'});if(!JSON.parse(x.p_save_data.keys['tb-rpg-v2']||'{}').characters?.length&&!JSON.parse(x.p_save_data.keys['tb-rpg-v1']||'{}').chars?.length)return json(res,400,{code:'SAVE_GUARD_BLOCKED',message:'empty save'});if(row)history.push(row);row={save_data:x.p_save_data,revision:(row?.revision||0)+1,updated_at:new Date(1767225600000+((row?.revision||0)+1)*1000).toISOString()};if(transport==='lost-response'){transport='normal';return res.destroy()}if(transport==='lost-gateway'){transport='normal';return json(res,504,{code:'PGRST003',message:'gateway lost committed response'})}return json(res,200,[{revision:row.revision,updated_at:row.updated_at}])}
 // Other production modules may request social/news. Explicitly refuse every unknown mutation.
 if(req.method!=='GET')unexpected.push(p);return json(res,200,[])}
 if(p==='/supabase-2.120.0.js'){assert.equal(require('../node_modules/@supabase/supabase-js/package.json').version,'2.120.0');return res.writeHead(200,{'Content-Type':'application/javascript'}).end(fs.readFileSync(path.join(root,'node_modules/@supabase/supabase-js/dist/umd/supabase.js')))}
 if(p==='/supabase-config.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end('window.TOWERBOUND_SUPABASE_CONFIG={url:location.origin,publishableKey:"qa-local-fake"};');
 if(p==='/'){if(mode==='cloud'||mode==='account-switch')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><script src="/supabase-config.js"></script><script src="/supabase-2.120.0.js"></script><script src="/towerbound-cloud.js"></script></body>');
 let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0','./supabase-2.120.0.js').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./node_modules/phaser/dist/phaser.min.js');
 return res.writeHead(200,{'Content-Type':'text/html'}).end(html)}
 const f=path.resolve(root,'.'+decodeURIComponent(p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime(f),'Content-Length':fs.statSync(f).size,'Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);
 }catch(err){console.error('fixture server',err.message);if(!res.headersSent)res.writeHead(500);res.end('fixture error')}});
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:45000});
const localState=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('tb-rpg-v2')||'null'));
const engineState=p=>p.evaluate(()=>window.TowerboundRework?.state||null);
const localSilver=p=>localState(p).then(s=>s.characters[0].silver);
const setSilver=(p,value)=>p.evaluate(v=>{const s=JSON.parse(localStorage.getItem('tb-rpg-v2'));s.characters[0].silver=v;localStorage.setItem('tb-rpg-v2',JSON.stringify(s));},value);
const ready=p=>wait(p,()=>TowerboundCloud.savesReady&&!TowerboundCloud.recoveryStatus().syncing);
const settled=p=>wait(p,()=>TowerboundCloud.savesReady&&!TowerboundCloud.recoveryStatus().syncing&&!TowerboundCloud.recoveryStatus().dirty);
const pageErrors=[];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await ({chromium,webkit})[browserName].launch({headless:true,...(browserName==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 const context=()=>browser.newContext({viewport:{width:440,height:956},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
 try{
 async function page(ctx,seed){const p=await ctx.newPage();p.on('pageerror',err=>{pageErrors.push(err.message);console.log('PAGEERROR',err.message)});await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
 if(seed)await p.addInitScript(seed=>{if(!sessionStorage.getItem('qa-initialized')){for(const[k,v]of Object.entries(seed))localStorage.setItem(k,v);localStorage.setItem('tb-new-player-guide-v1','1');sessionStorage.setItem('qa-initialized','1')}},seed);
 await p.goto(base,{waitUntil:'domcontentloaded',timeout:90000});await wait(p,()=>window.TowerboundCloud&&window.TowerboundCloudReady&&(window.TowerboundReworkUI||!document.querySelector('#tbRpg')));await p.evaluate(()=>TowerboundCloudReady);return p}
 const login=async p=>{await p.evaluate(()=>TowerboundCloud.signIn('qa-release','synthetic-password',true));await ready(p)};
 if(mode==='account-switch'){
 const A=copy(modern),other=createEngine(balance,{now:()=>++stamp,random:()=>0.4});other.createCharacter('Other Owner QA','duelist');const B=other.saveSnapshot();
 A.characters[0].silver=111;B.characters[0].silver=222;
 accountRows.set(user.id,rowFrom({'tb-rpg-v2':JSON.stringify(A)},7));accountRows.set(otherUser.id,rowFrom({'tb-rpg-v2':JSON.stringify(B)},3));
 const ctx=await context(),p=await page(ctx);await login(p);await settled(p);assert.deepEqual(await localState(p),A);
 transport='account-a-unavailable';await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('tb-rpg-v2'));s.characters[0].silver=333;s.characters[1].level+=2;s.characters[1].progress.highestEver+=2;s.characters[1].progress.currentStage+=2;localStorage.setItem('tb-rpg-v2',JSON.stringify(s));});const unsaved=await localState(p);assert.equal(await p.evaluate(()=>TowerboundCloud.flushSave()),false);assert.equal(writes.length,1);assert.equal(JSON.parse(accountRows.get(user.id).save_data.keys['tb-rpg-v2']).characters[0].silver,111);
 await p.evaluate(()=>TowerboundCloud.signOut());transport='normal';assert.deepEqual(await localState(p),unsaved);
 await p.evaluate(()=>TowerboundCloud.signIn('qa-other','synthetic-password',true));await settled(p);assert.deepEqual(await localState(p),B);assert.equal(await p.evaluate(()=>localStorage.getItem('tb-cloud-user-id')),otherUser.id);
 const foreignBackup=await p.evaluate(()=>TowerboundCloud.inspectLocalBackup());assert(foreignBackup.available&&!foreignBackup.userMatch,'A recovery backup visible but cannot be restored by B');
 const beforeB=writes.length;await assert.rejects(p.evaluate(()=>TowerboundCloud.restoreLocalBackup()),/другому аккаунту/i);assert.equal(writes.length,beforeB);
 await setSilver(p,777);await p.evaluate(()=>TowerboundCloud.flushSave());await settled(p);assert.equal(accountRows.get(otherUser.id).revision,4);assert.equal(JSON.parse(accountRows.get(otherUser.id).save_data.keys['tb-rpg-v2']).characters[0].silver,777);
 assert.equal(JSON.parse(accountRows.get(user.id).save_data.keys['tb-rpg-v2']).characters[0].silver,111);
 await p.evaluate(()=>TowerboundCloud.signOut());await p.evaluate(()=>TowerboundCloud.signIn('qa-release','synthetic-password',true));await settled(p);
 assert.deepEqual(await localState(p),A);const backup=await p.evaluate(()=>TowerboundCloud.inspectLocalBackup());assert(backup.available&&backup.userMatch);
 await p.evaluate(()=>TowerboundCloud.restoreLocalBackup());await settled(p);assert.deepEqual(await localState(p),unsaved);assert.equal(accountRows.get(user.id).revision,8);assert.deepEqual(JSON.parse(accountRows.get(user.id).save_data.keys['tb-rpg-v2']),unsaved);
 assert.equal(JSON.parse(accountRows.get(otherUser.id).save_data.keys['tb-rpg-v2']).characters[0].silver,777);
 await p.evaluate(()=>TowerboundCloud.signOut());await p.evaluate(()=>TowerboundCloud.signIn('qa-empty','synthetic-password',true));
 await wait(p,()=>TowerboundCloud.status().loadCode==='SAVE_OWNER_MISMATCH'||(!TowerboundCloud.savesReady&&TowerboundCloud.status().kind==='error'));
 assert.deepEqual(await localState(p),unsaved);assert.equal(await p.evaluate(()=>localStorage.getItem('tb-cloud-user-id')),user.id);assert.equal(accountRows.has(emptyUser.id),false);
 assert.deepEqual(writes.map(x=>[x.owner,x.expected,x.silver,x.transport]),[[user.id,7,333,'account-a-unavailable'],[otherUser.id,3,777,'normal'],[user.id,7,333,'normal']]);
 assert.deepEqual(pageErrors,[]);console.log('ACCOUNT_SWITCH_PASS '+JSON.stringify({browserName,writes,reads,auths,foreignBackup,ownBackup:backup,emptyGate:await p.evaluate(()=>TowerboundCloud.status())}));await ctx.close();return;
 }
 if(mode==='cloud'){
 row=rowFrom({'tb-rpg-v2':JSON.stringify(modern)},7);
 const ca=await context(),cb=await context(),pa=await page(ca),pb=await page(cb);await login(pa);await login(pb);assert.deepEqual(await localState(pa),modern);assert.deepEqual(await localState(pb),modern);
 // Competing writes, exact current revision, explicit conflict choice via real DOM tap.
 await setSilver(pa,111);await pa.evaluate(()=>TowerboundCloud.flushSave());await settled(pa);assert.equal(serverValue().characters[0].silver,111);
 await setSilver(pb,222);await pb.evaluate(()=>TowerboundCloud.flushSave());await wait(pb,()=>TowerboundCloud.recoveryStatus().conflict);assert.equal(await localSilver(pb),222);assert.equal(serverValue().characters[0].silver,111);await pb.locator('#tbCloudUseRemote').tap();await settled(pb);assert.equal(await localSilver(pb),111);
 console.log('native conflict source choice exact',JSON.stringify({revision:row.revision,writes:writes.length,reads:reads.length}));
 // Real browser offline emulation, real network fetch rejection, real online transition.
 await pb.evaluate(()=>{window.__networkEvents=[];for(const name of ['online','offline'])window.addEventListener(name,()=>window.__networkEvents.push({name,onLine:navigator.onLine,state:TowerboundCloud.recoveryStatus()}))});await cb.setOffline(true);await setSilver(pb,333);await pb.evaluate(()=>TowerboundCloud.flushSave());assert.equal(await localSilver(pb),333);assert.equal(serverValue().characters[0].silver,111);console.log('offline before reconnect',JSON.stringify(await pb.evaluate(()=>({onLine:navigator.onLine,state:TowerboundCloud.recoveryStatus(),status:TowerboundCloud.status(),events:window.__networkEvents,revision:TowerboundCloud.revision}))),JSON.stringify({reads,writes}));await cb.setOffline(false);await wait(pb,()=>TowerboundCloud.recoveryStatus().conflict||TowerboundCloud.savesReady&&!TowerboundCloud.recoveryStatus().syncing&&!TowerboundCloud.recoveryStatus().dirty);console.log('offline after reconnect',JSON.stringify(await pb.evaluate(()=>({onLine:navigator.onLine,state:TowerboundCloud.recoveryStatus(),status:TowerboundCloud.status(),events:window.__networkEvents,revision:TowerboundCloud.revision}))),JSON.stringify({reads,writes,serverSilver:serverValue().characters[0].silver}));assert.equal(await pb.evaluate(()=>TowerboundCloud.recoveryStatus().conflict),false,'unchanged authoritative server base, same revision and local provenance: reconnect should retry actual dirty save without a false conflict');await settled(pb);assert.equal(serverValue().characters[0].silver,333);
 console.log('native offline/reconnect exact',row.revision);
 // Ambiguous committed write: never retry RPC, reconcile by fresh read.
 await pb.evaluate(()=>{window.__saveFetches=[];const nativeFetch=window.fetch;window.fetch=function(input,init){const url=new URL(typeof input==='string'?input:input.url||String(input));if(url.pathname.endsWith('/save_player_game'))window.__saveFetches.push(JSON.parse(init.body).p_expected_revision);return nativeFetch.apply(this,arguments)};});
 transport=process.env.QA_LOST_GATEWAY==='1'?'lost-gateway':'lost-response';const before=writes.length,revBefore=row.revision;await setSilver(pb,444);const lostFlush=await pb.evaluate(()=>TowerboundCloud.flushSave());assert.equal(serverValue().characters[0].silver,444);await pb.evaluate(()=>window.dispatchEvent(new Event('online')));await settled(pb);const jsFetches=await pb.evaluate(()=>window.__saveFetches);console.log('lost receipt transport audit',JSON.stringify({lostFlush,jsFetches,serverRequests:writes.slice(before),revBefore,revAfter:row.revision}));assert.deepEqual(jsFetches,[revBefore],'application must not replay an ambiguously committed POST');assert.ok(writes.slice(before).every(x=>x.expected===revBefore),'if the browser transport replays a closed socket, server CAS rejects old expected revision');assert.equal(row.revision,revBefore+1,'exactly one durable revision advanced for the lost receipt');assert.equal(await localSilver(pb),444);
 console.log('lost receipt exact',row.revision);
 // Visibility lifecycle: actual Chromium freeze/resume followed by genuine reload/pagehide; do not pretend event injection is physical phone suspension.
 await pb.evaluate(()=>{window.__visibility=[];document.addEventListener('visibilitychange',()=>window.__visibility.push(document.visibilityState));window.addEventListener('pagehide',()=>{sessionStorage.setItem('qa-pagehide','true')})});
 if(browserName==='chromium'){const cdp=await cb.newCDPSession(pb);await cdp.send('Page.setWebLifecycleState',{state:'frozen'});await new Promise(r=>setTimeout(r,150));await cdp.send('Page.setWebLifecycleState',{state:'active'});console.log('Chromium lifecycle freeze/resume command applied',await pb.evaluate(()=>window.__visibility));}
 await pb.reload({waitUntil:'domcontentloaded'});await settled(pb);assert.equal(await localSilver(pb),444);assert.equal(await pb.evaluate(()=>sessionStorage.getItem('qa-pagehide')),'true');
 console.log('native pagehide and rehydrate exact',row.revision);
 // Stale write with failed authoritative fetch, repeated flush requests: only original RPC.
 transport='stale-read-504';const staleBefore=writes.length;await setSilver(pa,999);await pa.evaluate(()=>TowerboundCloud.flushSave());for(let i=0;i<5;i++)await pa.evaluate(()=>TowerboundCloud.flushSave());assert.equal(writes.length-staleBefore,1);assert.equal(await localSilver(pa),999);assert.equal(serverValue().characters[0].silver,444);
 transport='normal';await pa.evaluate(()=>window.dispatchEvent(new Event('online')));await wait(pa,()=>TowerboundCloud.recoveryStatus().conflict);assert.equal(writes.length-staleBefore,1);await pa.locator('#tbCloudUseRemote').tap();await settled(pa);assert.equal(await localSilver(pa),444);
 // Same server revision/content but stale mutation provenance still must
 // require explicit conflict resolution. Real offline/online transport.
 await cb.setOffline(true);await setSilver(pb,555);await pb.evaluate(()=>localStorage.setItem('tb-cloud-local-origin-v1',JSON.stringify({userId:'00000000-0000-4000-8000-000000000123',revision:TowerboundCloud.revision-1})));
 const provenanceWrites=writes.length;await pb.evaluate(()=>TowerboundCloud.flushSave());await cb.setOffline(false);await wait(pb,()=>TowerboundCloud.recoveryStatus().conflict);assert.equal(writes.length,provenanceWrites);assert.equal(serverValue().characters[0].silver,444);assert.equal(await localSilver(pb),555);await pb.locator('#tbCloudUseRemote').tap();await settled(pb);assert.equal(await localSilver(pb),444);console.log('native stale-origin blocked',row.revision);
 // True precommit gateway failure: still retain local value, and only retry after authoritative read.
 await pb.evaluate(()=>{window.__saveFetches=[];const nativeFetch=window.fetch;window.fetch=function(input,init){const url=new URL(typeof input==='string'?input:input.url||String(input));if(url.pathname.endsWith('/save_player_game'))window.__saveFetches.push(JSON.parse(init.body).p_expected_revision);return nativeFetch.apply(this,arguments)};});const beforePre=writes.length,preRev=row.revision,preRead=reads.length;
 transport='precommit-gateway';await setSilver(pb,666);const preFlush=await pb.evaluate(()=>TowerboundCloud.flushSave());
 assert.equal(preFlush,false);assert.equal(serverValue().characters[0].silver,444);assert.equal(await localSilver(pb),666);
 assert.equal(row.revision,preRev);assert.equal(writes.length-beforePre,1);
 await pb.evaluate(()=>window.dispatchEvent(new Event('online')));await settled(pb);
 const preRequests=writes.slice(beforePre),preFetches=await pb.evaluate(()=>window.__saveFetches);
 assert.deepEqual(preFetches,[preRev,preRev]);assert.equal(preRequests.length,2);
 assert(preRequests[1].readCount>preRequests[0].readCount,'retry requires authoritative read first');
 assert.equal(row.revision,preRev+1);assert.equal(serverValue().characters[0].silver,666);assert.equal(await localSilver(pb),666);
 console.log('PRECOMMIT_GATEWAY_PASS',JSON.stringify({preRev,revision:row.revision,preRequests,preFetches,reads:reads.slice(preRead)}));
 assert.deepEqual(pageErrors,[]);await ca.close();await cb.close();console.log('CLOUD_PASS',JSON.stringify({browserName,writes:writes.length,reads:reads.length,auths,revision:row.revision,writeLog:writes}));return;
 }
 // Rehearse exact old canonical or v1 cloud-only snapshot. For migration results,
 // detect real live state at entry point, not just core unit-level migration.
 const isV1=mode.includes('v1'),fromRemote=mode.startsWith('remote');
 const legacyRaw=JSON.stringify(v1),empty={account:{diamonds:0,unlockedCards:[]},bank:{silver:0,transfers:{}},characters:[],activeCharacterId:null};
 const raw=isV1?{'tb-rpg-v1':legacyRaw}:mode==='remote-alias'?{'towerbound-save-v1':JSON.stringify(legacyState)}:mode==='remote-mixed'?{'tb-rpg-v2':JSON.stringify(empty),'tb-rpg-v1':legacyRaw}:mode==='remote-current'?{'tb-rpg-v2':JSON.stringify(modern),'tb-rpg-v1':legacyRaw}:mode==='remote-modern-gear'?{'tb-rpg-v2':JSON.stringify(mixedModern)}:mode.startsWith('empty-new')?{}:{'tb-rpg-v2':JSON.stringify(legacyState)};
 row=fromRemote?rowFrom(raw):null;
 const ctx=await context(),p=await page(ctx,fromRemote?{}:raw);await wait(p,()=>window.TowerboundReworkUI&&window.TowerboundRework&&document.querySelector('#tbRpg'));
 if(fromRemote){await login(p);await wait(p,()=>window.TowerboundCloud.savesReady);await p.waitForTimeout(300)}
 if(mode==='remote-mixed'){
  const observed=await engineState(p);assert.equal(observed.characters.length,0,'do not silently revive a stale alias over an explicit canonical roster');assert.equal(await p.evaluate(()=>localStorage.getItem('tb-rpg-v1')),legacyRaw);
  const oldRow=copy(row),before=writes.length;assert.equal(await p.evaluate(()=>TowerboundCloud.flushSave()),false);assert.equal(writes.length,before);assert.equal(writes.length,0,'mixed empty canonical cannot reach CAS');assert.deepEqual(row,oldRow);assert.equal(row.revision,7);
  console.log('MIXED_GUARD_PASS',JSON.stringify({revision:row.revision,writes:writes.length,gate:await p.evaluate(()=>TowerboundCloud.status().kind)}));assert.deepEqual(pageErrors,[]);await ctx.close();return;
 }
 if(mode.startsWith('empty-new')){
  await login(p);assert.equal((await engineState(p)).characters.length,0);assert.equal(await p.evaluate(()=>TowerboundCloud.flushSave()),true);assert.equal(writes.length,0);
  if(mode==='empty-new-precommit')transport='precommit-gateway';if(mode==='empty-new-postcommit')transport='lost-gateway';await p.locator('[data-action=new]:visible').first().tap();await p.locator('#name:visible').fill('New Save QA');await p.locator('[data-action=confirm-create]:visible').first().tap();if(mode!=='empty-new'){
  const started=Date.now();while(!writes.some(x=>x.transport==='precommit-gateway'||x.transport==='lost-gateway')){if(Date.now()-started>30000)throw Error('first synthetic save did not reach gateway');await new Promise(r=>setTimeout(r,25))}
  const debug=async(label)=>{const observed=await p.evaluate(()=>({rev:TowerboundCloud.revision,recovery:TowerboundCloud.recoveryStatus(),status:TowerboundCloud.status(),owner:localStorage.getItem('tb-cloud-user-id'),origin:localStorage.getItem('tb-cloud-local-origin-v1'),keys:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('tb-')||k.startsWith('towerbound-')).map(k=>[k,localStorage.getItem(k)]))}));const diff=Object.keys(row?.save_data?.keys||{}).filter(k=>row.save_data.keys[k]!==observed.keys[k]);console.log('FIRST_SAVE_DIAG '+JSON.stringify({label,rev:observed.rev,recovery:observed.recovery,status:observed.status,owner:observed.owner,origin:observed.origin,serverRevision:row?.revision,writes,reads,diff}));};
  await wait(p,()=>!TowerboundCloud.recoveryStatus().syncing);
  await debug('after real gateway response');
  await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  try{await wait(p,()=>TowerboundCloud.revision>0);await settled(p)}catch(error){await debug('timeout');throw error}
 }else{await wait(p,()=>window.TowerboundCloud.revision>0);await settled(p);}
  assert.equal(serverValue().characters.length,1);assert.equal(serverValue().characters[0].name,'New Save QA');assert.ok(writes.every(x=>x.canonicalHeroes===1));if(mode==='empty-new-precommit'){assert.equal(writes.filter(x=>x.expected===0).length,2);const p=writes.filter(x=>x.expected===0);assert(p[1].readCount>p[0].readCount,'first save retry requires fresh absent row read');}if(mode==='empty-new-postcommit')assert.equal(writes.filter(x=>x.expected===0).length,1);console.log('EMPTY_NEW_PASS',JSON.stringify({revision:row.revision,writes:writes.length}));assert.deepEqual(pageErrors,[]);await ctx.close();return;
 }
 const collected=await engineState(p),persisted=await localState(p);
 const summary=s=>s?{characters:s.characters.map(c=>({id:c.id,name:c.name,classId:c.classId,branch:c.branch,level:c.level,xp:c.xp,silver:c.silver,progress:c.progress,equipmentSystemVersion:c.equipmentSystemVersion,oldArchive:c.legacyEquipmentArchive?.map(x=>x.id)||[],gear:c.gear?.filter(Boolean).map(x=>x.id),modernGear:c.gear?.filter(x=>x?.equipmentVersion===3),modernBag:c.bag?.filter(x=>x?.equipmentVersion===3),guarantees:c.equipmentGuaranteedAtStage,checkpointGear:c.run?.snapshot?.gear,cores:c.bag?.filter(x=>x.type==='craft_material').map(x=>x.quantity),deck:c.cardDecks?.list?.[0]?.cards,lira:c.liraName})),active:s.activeCharacterId,diamonds:s.account?.diamonds,bank:s.bank?.silver,accountLira:s.account?.liraName,unlockedCards:s.account?.unlockedCards}:null;
 console.log('LEGACY_OBSERVED',JSON.stringify({mode,browserName,live:summary(collected),stored:summary(persisted),remote:row?.revision,errors:pageErrors,expected:summary(modern)}));
 if(isV1){assert.equal(collected.characters.length,2,'v1-only restore must populate roster without requiring player data deletion');assert.deepEqual(collected.characters.map(c=>c.id),v1.chars.map(c=>c.id));assert.equal(collected.activeCharacterId,v1.active);assert.deepEqual(collected.characters.map(c=>c.classId),['destroyer','assassin']);assert.deepEqual(collected.characters.map(c=>c.branch),['greatsword','poison']);assert.deepEqual(collected.characters.map(c=>c.silver),[0,876]);assert.equal(collected.account.diamonds,123);assert.deepEqual(collected.characters.map(c=>c.progress.currentStage),[11,21]);assert.deepEqual(collected.characters.map(c=>c.equipmentSystemVersion),[3,3]);assert.equal(collected.characters[0].legacyEquipmentArchive[0].id,'legacy-v1-equip');assert.equal(collected.characters[1].legacyEquipmentArchive[0].id,'legacy-v1-bag');assert.deepEqual(collected.characters[0].legacyEquipmentArchive[0].legacyStats,{atk:17,def:3,hp:8,crit:2,evade:1});assert.equal(collected.characters[0].legacyEquipmentArchive[0].legacySlot,0);assert.deepEqual(collected.characters.map(c=>c.bag.filter(x=>x.type==='healing_potion').map(x=>[x.id,x.quantity])),[[['old-potion-a',2]],[['old-potion-b',1]]]);}
 else{assert.equal(collected.activeCharacterId,legacyState.activeCharacterId);assert.deepEqual(collected.characters.map(c=>c.id),legacyState.characters.map(c=>c.id));assert.deepEqual(collected.characters.map(c=>c.silver),[0,987]);assert.deepEqual(collected.characters.map(c=>c.progress),legacyState.characters.map(c=>c.progress));assert.equal(collected.account.diamonds,123);assert.equal(collected.bank.silver,345);assert.deepEqual(collected.characters.map(c=>c.equipmentSystemVersion),[3,3],'live restored state must have same migration as core startup');assert.deepEqual(collected.characters[0].legacyEquipmentArchive.map(x=>x.id),['old-gear-equipped','old-gear-bag']);assert.deepEqual(collected.characters[0].bag.filter(x=>x.type==='craft_material').map(x=>x.quantity),[1000,200]);assert.deepEqual(collected.characters[1].bag.filter(x=>x.type==='craft_material').map(x=>x.quantity),[20]);assert.deepEqual(collected.characters[1].cardDecks.list[0].cards,second.cardDecks.list[0].cards);assert.equal(collected.characters[0].liraName.n,2);assert.equal(collected.account.liraName,undefined);assert.ok(collected.account.unlockedCards.includes('assassin_bleed'));}
 if(mode==='remote-modern-gear'){
  const c=collected.characters[0];assert.deepEqual(c.gear[0],expectedModernWorn);assert.deepEqual(c.bag.find(x=>x.id===expectedModernBag.id),expectedModernBag);
  assert.deepEqual(c.equipmentGuaranteedAtStage,expectedModernGuarantee);assert.deepEqual(c.run.snapshot.gear[0],expectedModernWorn);assert.equal(c.run.snapshot.gear[1],null);
  assert.equal(c.run.snapshot.marker,'preserve');assert.ok(![...c.gear.filter(Boolean),...c.bag,...c.legacyEquipmentArchive].some(x=>x.id==='stale-snapshot-no-longer-owned'));
  assert.ok(c.legacyEquipmentArchive.every(x=>x.equipmentVersion!==3),'current generated items are never retired');
 }
 // No source key is deleted; reload and genuine SDK round-trip use the same normalized result.
 if(isV1||mode==='remote-current')assert.equal(await p.evaluate(()=>localStorage.getItem('tb-rpg-v1')),legacyRaw);
 if(mode==='remote-alias')assert.equal(await p.evaluate(()=>localStorage.getItem('towerbound-save-v1')),JSON.stringify(legacyState));
 if(!fromRemote)await login(p);
 await p.evaluate(()=>TowerboundCloud.flushSave());await settled(p);
 const beforeReload=summary(await engineState(p));const durable=summary(await localState(p));const remoteDurable=summary(serverValue());
 const uiText=await p.locator('#tbRpg').innerText();const selected=beforeReload.characters.find(c=>c.id===beforeReload.active);
 assert.ok(selected&&uiText.includes(selected.name),'actual authenticated restored roster displays the selected hero, not a cloud-loading gate');
 if(process.env.QA_SAVE_CAPTURE){fs.mkdirSync(process.env.QA_SAVE_CAPTURE,{recursive:true});await p.screenshot({path:path.join(process.env.QA_SAVE_CAPTURE,mode+'-'+browserName+'.png'),animations:'allow'});}

 assert.ok(['strike','defend','dash'].every(id=>beforeReload.unlockedCards.includes(id)),'cloud-only hydration receives all existing free starter cards before persistence');
 assert.deepEqual(durable,beforeReload,'canonical local and live migration exact');assert.deepEqual(remoteDurable,durable,'canonical authenticated CAS state exact');
 assert.ok(writes.every(x=>x.canonicalHeroes===2),'no empty canonical write sent for existing two-hero roster');
 await p.reload({waitUntil:'domcontentloaded'});await wait(p,()=>window.TowerboundReworkUI&&window.TowerboundCloud.savesReady);await settled(p);
 assert.deepEqual(summary(await engineState(p)),beforeReload,'reload must not repeat migration, archive items or change active selection');
 assert.deepEqual(summary(await localState(p)),durable);assert.deepEqual(summary(serverValue()),remoteDurable);
 if(isV1||mode==='remote-current')assert.equal(await p.evaluate(()=>localStorage.getItem('tb-rpg-v1')),legacyRaw);
 assert.deepEqual(pageErrors,[]);console.log('LEGACY_PASS',mode,browserName,JSON.stringify({revision:row.revision,writes,reads:reads.length,summary:beforeReload}));await ctx.close();
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);server.close();process.exitCode=1});
