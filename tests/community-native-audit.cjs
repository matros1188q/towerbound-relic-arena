'use strict';
// Actual TowerBound production DOM + locally hosted synthetic server responses.
// No sign-in, external traffic, real accounts, purchases or mutations.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||process.cwd();
const pw=require(require.resolve('playwright',{paths:[root,__dirname]}));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const out=path.resolve(process.env.TB_LAYOUT_CAPTURE||'/tmp/tb-community-native'),manifest=[],geometry=[],failures=[];
const cssFile=process.env.TB_COMMUNITY_CSS; // optional local standalone reconstruction
function fakeCloud(){
 const uid='qa-community-user',gid='qa-guild',since='2026-01-01T00:00:00.123456Z',expiry=new Date(Date.now()+5*86400000).toISOString();
 const friends=[{user_id:'qa-friend-1',nickname:'Северный Страж',class:'bishop',battle_power:19230,max_stage:60,since},{user_id:'qa-friend-2',nickname:'Морозная Луна',class:'shaman',battle_power:12440,max_stage:42,since}];
 const ranking=[{user_id:'qa-friend-1',nickname:'Северный Страж',class:'bishop',battle_power:19230,max_stage:60},{user_id:'qa-friend-2',nickname:'Морозная Луна',class:'shaman',battle_power:12440,max_stage:42},{user_id:'qa-rank-3',nickname:'Багровый клинок',class:'duelist',battle_power:9850,max_stage:35},{user_id:uid,nickname:'Артур',class:'assassin',battle_power:8670,max_stage:25},{user_id:'qa-rank-5',nickname:'Следопыт Пепла',class:'assassin',battle_power:7210,max_stage:19}];
 const guild={member:true,guild:{id:gid,name:'Стражи Алого Дозора',tag:'TWR',is_leader:true,leader_user_id:uid},members:[{user_id:uid,nickname:'Артур',role:'leader',class_id:'assassin',level:55,online:true,joined_at:since},{user_id:friends[0].user_id,nickname:friends[0].nickname,role:'member',class_id:'bishop',level:34,online:true,joined_at:since},{user_id:friends[1].user_id,nickname:friends[1].nickname,role:'member',class_id:'shaman',level:29,online:false,joined_at:since}],treasury:{silver:24200,diamonds:25},daily_bonus:{exp_bonus_percent:4,drop_bonus_percent:5},contributions_today:{silver:2,diamonds:1},buffs:{attack:2,hp:1},boss:{boss_name:'Древний Пожиратель',hp:41800000,max_hp:50000000,killed:false},leaderboard:[{nickname:friends[0].nickname,damage:2800000},{nickname:'Артур',damage:1200000}],chat:[{id:1,nickname:'Северный Страж',created_at:since,body:'Собираемся на рейд вечером.'}]};
 const row={user_id:friends[0].user_id,class_id:'bishop',level:34,event_floor:56,outcome:'defeat',heroic:false,expires_at:expiry};
 const outgoing={user_id:friends[1].user_id,class_id:'assassin',level:55,event_floor:41,outcome:'defeat',heroic:false,expires_at:expiry};
 const now=Date.now(),season={seasonId:Math.floor(now/2592000000),startAt:now-5*86400000,endAt:now+25*86400000,verification:'cloud_snapshot_not_anticheat',rows:[{rank:1,nickname:'Северный Страж',class:'bishop',stage:60},{rank:2,nickname:'Артур',class:'assassin',stage:41,isMe:true}],mine:{rank:2,stage:41},awards:[],previous:null};
 const client={
  // Production online module registers this listener before exporting its API.
  auth:{onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:{user:{id:uid}}},error:null})},
  rpc:async(name,args)=>{
   window.__communityCalls.push({name,args});
   const data=({
    tb_friend_list:friends,tb_friend_requests_list:{incoming:[{id:'qa-req',user_id:'qa-rank-3',nickname:'Багровый клинок',class:'duelist',battle_power:9850,max_stage:35}],outgoing:[]},
    tb_friend_gift_inbox:[{sender_name:friends[0].nickname,item_name:'Лечебное зелье',quantity:1,created_at:since}],
    tb_friend_run_ghost_list:{incoming:[row],outgoing:[outgoing]},
    tb_guild_snapshot:guild,tb_guild_class_task_status:{week_start:'2026-12-21',classes:{assassin:0,bishop:2,shaman:1},mine:{class_id:'assassin',progress:7,target:12,completed:false,active_match:true,locked:false},verification:'cloud_snapshot_not_anticheat'},
    tb_season_rank_status:season
   })[name];
   return data===undefined?{data:null,error:{message:'Blocked synthetic RPC: '+name}}:{data,error:null};
  },
  from(name){
   const q={select(){return q},order(){return q},eq(){return q},limit(){return Promise.resolve({data:name==='leaderboard'?ranking:[],error:null})},upsert(){return Promise.resolve({data:null,error:null})}};return q;
  }
 };
 window.__communityCalls=[];window.TowerboundCloud={signedIn:true,savesReady:true,configured:true,client,session:{user:{id:uid}},revision:1,queueSave:()=>{},flushSave:async()=>true,syncNow:async()=>({revision:1}),refreshFromServer:async()=>{},loadGame:async()=>({revision:1}),status:()=>({})};
 localStorage.setItem('tb-cloud-user-id',uid);window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await pw[process.env.TB_BROWSER||'chromium'].launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...((process.env.TB_BROWSER||'chromium')==='chromium'?{args:['--no-sandbox']}: {})});
 try{for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}].filter(v=>!process.env.TB_AUDIT_VIEWPORT||process.env.TB_AUDIT_VIEWPORT===v.width+'x'+v.height)){
  const key=viewport.width+'x'+viewport.height,dir=path.join(out,key);fs.mkdirSync(dir,{recursive:true});
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[],missing=new Set();let serial=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))missing.add(r.url().slice(url.length));});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.route('**/towerbound-cloud.js*',r=>r.fulfill({contentType:'application/javascript; charset=utf-8',body:'('+fakeCloud.toString()+')();'}));
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  const closeLira=async()=>{const l=page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden) .tb-lira-close').first();if(await l.isVisible())await l.tap({timeout:4000});};
  const tap=async(sel)=>{await closeLira();const l=page.locator(sel).filter({visible:true}).first();await l.waitFor({state:'visible',timeout:7000});await l.scrollIntoViewIfNeeded();await l.tap({timeout:7000});};
  const route=async expected=>page.waitForFunction(t=>{const panel=document.querySelector('#socPanel'),win=panel?.querySelector('.soc-window');return panel?.dataset.tab===t&&!!win&&(t==='home'?win.classList.contains('soc-home')&&win.querySelectorAll('.soc-hub-card').length===6:win.dataset.socTab===t);},expected,{timeout:7000});
  const hub=async()=>{if(await page.locator('#socPanel[data-tab="home"]').isVisible())return;await tap('#socPanel .soc-back-home[data-soc="home"]');await route('home');};
  async function capture(label,selector='#socPanel .soc-window'){
   const scope=page.locator(selector).first();await scope.waitFor({state:'visible',timeout:7000});await closeLira();
   await page.evaluate(async sel=>{const el=document.querySelector(sel);if(el){for(const x of [el,...el.querySelectorAll('*')])if(x.scrollHeight>x.clientHeight+1&&['scroll','auto'].includes(getComputedStyle(x).overflowY))x.scrollTop=0;}await document.fonts?.ready},selector);
   await page.waitForTimeout(300);
   const file=path.join(dir,String(++serial).padStart(2,'0')+'-'+label+'.png');await page.screenshot({path:file,animations:'disabled'});manifest.push({viewport:key,label,file:path.relative(out,file)});
   const g=await page.evaluate(selector=>{
    const scope=document.querySelector(selector),main=scope?.querySelector(':scope > main')||scope,nav=document.querySelector('#tbGlobalBottomNav');const r=e=>{const b=e?.getBoundingClientRect();return b?{top:b.top,bottom:b.bottom,left:b.left,right:b.right,width:b.width,height:b.height}:null};
    const shown=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width>0&&b.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    const controls=[...main.querySelectorAll('button,a[href],select,input,textarea,summary,[role=button]')].filter(e=>shown(e)&&!e.disabled&&!e.closest('[hidden],[aria-hidden=true]'));
    const probes=[];for(const e of [...new Set([controls[0],...controls.slice(-5)])].filter(Boolean)){e.scrollIntoView({block:'end',inline:'nearest',behavior:'instant'});const b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);probes.push({label:e.textContent?.trim().slice(0,70)||e.getAttribute('aria-label'),box:r(e),hit:!!hit&&(hit===e||e.contains(hit)),blockedByDock:!!hit?.closest('#tbGlobalBottomNav')})}
    const header=['.soc-back-home','.soc-reference-heading .soc-close'].map(s=>{const e=scope.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect(),h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return{selector:s,box:r(e),reachable:!!h&&e.contains(h)}});
    const dock=[...nav?.querySelectorAll('button[data-nav-tab]')||[]].map(b=>{const r=b.getBoundingClientRect();return{tab:b.dataset.navTab,reachable:[.6,.7,.78,.88].some(f=>b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*f)))}})
    return{viewport:{w:innerWidth,h:innerHeight},scope:r(scope),main:r(main),nav:r(nav),docW:document.documentElement.scrollWidth,contentW:main.scrollWidth,mainScroll:{client:main.clientHeight,scroll:main.scrollHeight},header,dock,probes};
   },selector);
   geometry.push({viewport:key,label,...g});console.log('COMMUNITY_GEOMETRY',JSON.stringify({viewport:key,label,...g}));
   if(g.docW>viewport.width+1||g.contentW>g.main.width+2)failures.push({viewport:key,label,problem:'horizontal overflow',g});
   if(label!=='pvp.map'&&(g.dock.length!==6||g.dock.some(x=>!x.reachable)||g.main.bottom>g.nav.top+1))failures.push({viewport:key,label,problem:'dock geometry/reachability',g});
   if(label!=='community.home'&&label!=='pvp.map'&&g.header.some(x=>!x?.reachable))failures.push({viewport:key,label,problem:'community back/close unreachable',g});
   if(g.probes.some(x=>x.blockedByDock))failures.push({viewport:key,label,problem:'scrollable control intercepted by dock',g});
  }
  async function section(tab,button,body){await hub();await tap('#socPanel [data-soc="open-'+button+'"]');await route(tab);if(body)await page.locator(body).filter({visible:true}).first().waitFor({timeout:10000});await capture('community.'+tab);}
  try{
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundSocial&&window.TowerboundFriends&&window.TowerboundGuild&&window.TowerboundOnline);
   if(cssFile)await page.addStyleTag({content:fs.readFileSync(cssFile,'utf8')});
   await page.evaluate(()=>{const q=window.TowerboundBalanceQA;q.createCharacter('Артур','assassin');q.prepareSpecialization('poison',55);const e=q.engine(),c=e.state.characters[0];c.friendRunGhost={class_id:'assassin',level:55,event_floor:41,outcome:'defeat',heroic:false};window.TowerboundEndgame?.addBP?.(1500);window.TowerboundReworkUI.showMap();});
   await closeLira();const nav=page.locator('#tbGlobalBottomNav [data-nav-tab="community"]');const point=await nav.evaluate(b=>{const r=b.getBoundingClientRect();for(const f of [.6,.7,.78,.88,.5]){const x=r.x+r.width/2,y=r.y+r.height*f;if(b.contains(document.elementFromPoint(x,y)))return{x,y}}return null});assert.ok(point,'real community dock touch target');await page.touchscreen.tap(point.x,point.y);await route('home');
   // Community is a real blocking overlay over the map; a delayed Lira dialog
   // must retain its pending story without becoming hidden-but-interactive.
   await page.waitForFunction(()=>{const o=document.querySelector('.tb-lira-orb');return o&&getComputedStyle(o).display==='none'&&!document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)')});
   await page.evaluate(()=>window.TowerboundLira?.open());
   assert.equal(await page.locator('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)').count(),0,'Lira must not open behind community');
   await capture('community.home');
   await section('duels','friends','.tbf-wrap .tbf-person');
   await tap('#socPanel [data-friends-tab="ghosts"]');await page.getByText('Полученные результаты',{exact:true}).waitFor();await capture('community.ghosts');
   await tap('#socPanel [data-friends-tab="requests"]');await page.getByText('Входящие', {exact:false}).first().waitFor();await capture('community.requests');
   await section('guild','guild','.tbg-shell');
   if(await page.locator('#socPanel [data-guild="enter"]').isVisible())await tap('#socPanel [data-guild="enter"]');
   await page.locator('#socPanel .tbg-nav').waitFor();await capture('community.guild.membership');
   await tap('#socPanel .tbg-nav [data-tab="tasks"]');await page.getByText('Совместный вклад · выполнено',{exact:true}).waitFor();await capture('community.guild.tasks');
   await tap('#socPanel .tbg-nav [data-tab="boss"]');await capture('community.guild.raid');
   await section('pass','pass','.soc-pass-hero');
   await tap('#socPanel [data-eg="pass-tab"][data-tab="quests"]');await capture('community.pass.quests');
   await section('leaderboard','rating','.soc-rating-podium-card');
   await tap('#socPanel [data-soc="rating-tab"][data-tab="season"]');await page.locator('.soc-season-row').first().waitFor();await capture('community.leaderboard.season');
   await section('endgame','endgame','.soc-endgame-hero');
   await section('tower','tower','.soc-tower-cover');
   await page.locator('#socPanel [data-endless-challenge]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(dir,'challenge-scroll.png'),animations:'disabled'});
   await hub();await tap('#socPanel .soc-home [data-soc="close"]');
   await page.waitForFunction(()=>{const o=document.querySelector('.tb-lira-orb');return !document.querySelector('#socPanel')&&o&&getComputedStyle(o).display!=='none'});
   // #57 controls are located on the map activity, outside Society. Capture only
   // if this actual production path is present; no simulated action or write.
   if(await page.locator('.tb-home-more > summary').isVisible()){await tap('.tb-home-more > summary');if(await page.locator('.tb-map-pvp > summary').isVisible()){await tap('.tb-map-pvp > summary');const consent=page.locator('.tb-map-pvp [data-action="pvp-ghost-publish"]');if(await consent.isVisible())await capture('pvp.map','.tb-map-pvp');}}
  }catch(e){const info={viewport:key,problem:'navigation/capture failure',error:String(e),state:await page.evaluate(()=>({tab:document.querySelector('#socPanel')?.dataset.tab,sectionTab:document.querySelector('#socPanel .soc-window')?.dataset.socTab,hubCards:[...document.querySelectorAll('#socPanel .soc-hub-card')].map(e=>({label:e.getAttribute('aria-label'),action:e.dataset.soc})),screen:window.TowerboundReworkUI?.inspect?.()?.screen,panel:document.querySelector('#socPanel')?.innerText?.slice(0,3000),calls:window.__communityCalls?.slice(-10)})).catch(()=>null)};failures.push(info);console.error(info);await page.screenshot({path:path.join(dir,'FAILED.png')}).catch(()=>{});}
  if(errors.length)failures.push({viewport:key,problem:'uncaught browser error',errors});
  manifest.push({viewport:key,diagnostics:{errors,missingAssets:[...missing]}});
  await page.close();
 }}finally{await browser.close();server.close();fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));fs.writeFileSync(path.join(out,'geometry.json'),JSON.stringify(geometry,null,2));fs.writeFileSync(path.join(out,'failures.json'),JSON.stringify(failures,null,2));}
 console.log('COMMUNITY_AUDIT',JSON.stringify({captures:manifest.filter(x=>x.file).length,failures:failures.length,out}));if(process.env.TB_LAYOUT_ASSERT==='1')assert.deepEqual(failures,[]);
})().catch(err=>{console.error(err);process.exitCode=1;});
