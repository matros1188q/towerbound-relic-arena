'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
function fakeCloud(){
 const uid='qa-community-user',gid='qa-guild',since='2026-01-01T00:00:00.123456Z',expiry=new Date(Date.now()+5*86400000).toISOString();
 const friends=[{user_id:'qa-friend-1',nickname:'Северный Страж',class:'bishop',battle_power:19230,max_stage:60,since},{user_id:'qa-friend-2',nickname:'Морозная Луна',class:'shaman',battle_power:12440,max_stage:42,since}];
 const ranking=[{user_id:'qa-friend-1',nickname:'Северный Страж',class:'bishop',battle_power:19230,max_stage:60},{user_id:'qa-friend-2',nickname:'Морозная Луна',class:'shaman',battle_power:12440,max_stage:42},{user_id:'qa-rank-3',nickname:'Багровый клинок',class:'duelist',battle_power:9850,max_stage:35},{user_id:uid,nickname:'Артур',class:'assassin',battle_power:8670,max_stage:25},{user_id:'qa-rank-5',nickname:'Следопыт Пепла',class:'assassin',battle_power:7210,max_stage:19}];
 const guild={member:true,guild:{id:gid,name:'Стражи Алого Дозора',tag:'TWR',is_leader:true,leader_user_id:uid},members:[{user_id:uid,nickname:'Артур',role:'leader',class_id:'assassin',level:55,online:true,joined_at:since},{user_id:friends[0].user_id,nickname:friends[0].nickname,role:'member',class_id:'bishop',level:34,online:true,joined_at:since},{user_id:friends[1].user_id,nickname:friends[1].nickname,role:'member',class_id:'shaman',level:29,online:false,joined_at:since}],treasury:{silver:24200,diamonds:25},daily_bonus:{exp_bonus_percent:4,drop_bonus_percent:5},contributions_today:{silver:2,diamonds:1},buffs:{attack:2,hp:1},boss:{boss_name:'Древний Пожиратель',hp:41800000,max_hp:50000000,killed:false},leaderboard:[{nickname:friends[0].nickname,damage:2800000},{nickname:'Артур',damage:1200000}],chat:[{id:1,nickname:'Северный Страж',created_at:since,body:'Собираемся на рейд вечером.'}]};
 const row={user_id:friends[0].user_id,class_id:'bishop',level:34,event_floor:56,outcome:'defeat',heroic:false,expires_at:expiry};
 const outgoing={user_id:friends[1].user_id,class_id:'assassin',level:55,event_floor:41,outcome:'defeat',heroic:false,expires_at:expiry};
 const now=Date.now(),season={seasonId:Math.floor(now/2592000000),startAt:now-5*86400000,endAt:now+25*86400000,verification:'cloud_snapshot_not_anticheat',rows:[{rank:1,nickname:'Северный Страж',class:'bishop',stage:60},{rank:2,nickname:'Артур',class:'assassin',stage:41,isMe:true}],mine:{rank:2,stage:41},awards:[{awardKey:"season_champion",seasonId:Math.floor(now/2592000000)-1,rank:1},{awardKey:"season_podium",seasonId:Math.floor(now/2592000000)-2,rank:3},{awardKey:"season_top10",seasonId:Math.floor(now/2592000000)-3,rank:7}],previous:{seasonId:Math.floor(now/2592000000)-1,rank:1,claimed:true,eligible:true}};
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
runNative({domain:'community',cloudBody:'('+fakeCloud.toString()+')();',ready:async page=>{console.log('COMMUNITY_BOOT auth dispatched');await page.waitForFunction(()=>window.TowerboundVisual210Community&&window.TowerboundSocial&&window.TowerboundGuild&&window.TowerboundOnline&&window.TowerboundEndgame);console.log('COMMUNITY_BOOT app ready')},fixture:async({page,phase,tap,dismiss,dock,screenshot,clip,motion})=>{
 const panel='#socPanel';
 const section=async(tab,route)=>{
  if(await page.locator('#socPanel:not([data-tab="home"])').isVisible())await tap('#socPanel .soc-back-home[data-soc="home"]');
  await page.waitForFunction(()=>document.querySelector('#socPanel')?.dataset.tab==='home');
  await tap('#socPanel [data-soc="open-'+route+'"]');
  await page.waitForFunction(t=>document.querySelector('#socPanel')?.dataset.tab===t,tab);
 };
 const style=async(selector,pseudo,prop)=>page.locator(selector).first().evaluate((e,{pseudo,prop})=>getComputedStyle(e,pseudo)[prop],{pseudo,prop});
 const paint=async(selector,pseudo,name)=>assert.ok((await style(selector,pseudo,'backgroundImage')).includes(name),'painted '+name+' on '+selector);
 const capture=async(label,selector)=>screenshot(label,{selector});
 // The legacy dock marks active buttons with translateY(-1px). A tap
 // transitions from map to community, so a transformed DOMRect is not a
 // like-for-like layout snapshot. Compare the exact untransformed layout
 // (offset geometry + fractional computed sizes), unchanged dock artwork
 // and exact container bounds. Independently require real pointer hits
 // and validate only the existing one-pixel active translation.
 const dockSnapshot=async()=>{
  const d=await page.evaluate(()=>{
   const nav=document.querySelector('#tbGlobalBottomNav'),r=nav.getBoundingClientRect(),ns=getComputedStyle(nav);
   const buttons=[...nav.querySelectorAll('[data-nav-tab]')].map(e=>{
    const b=e.getBoundingClientRect(),s=getComputedStyle(e),m=new DOMMatrixReadOnly(s.transform==='none'?undefined:s.transform),label=e.querySelector('small'),ls=getComputedStyle(label);
    const hit=[.6,.7,.78,.88].some(f=>e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height*f)));
    return {base:[e.dataset.navTab,e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight,s.width,s.height,s.backgroundImage,s.display,s.pointerEvents,ls.fontSize,ls.fontFamily],hit,active:e.classList.contains('active'),aria:e.getAttribute('aria-current'),transform:[m.a,m.b,m.c,m.d,m.e,m.f]};
   });
   return {geometry:[r.x,r.y,r.width,r.height,ns.backgroundImage,ns.gridTemplateColumns,ns.position,ns.pointerEvents],buttons};
  });
  assert.equal(d.buttons.length,6);
  assert.equal(d.buttons.filter(b=>b.active).length,1,'one actual active dock entry');
  for(const b of d.buttons){
   assert.equal(b.aria,b.active?'page':'false','existing aria-current tracks active');
   assert.ok(b.hit,'real dock pointer hit: '+JSON.stringify(b));
   assert.deepEqual(b.transform.slice(0,5),[1,0,0,1,0],'no resize or horizontal change to dock');
   assert.ok(b.transform[5]>=-1.001&&b.transform[5]<=.001,'only legacy -1px active shift '+JSON.stringify(b));
  }
  return {geometry:d.geometry,buttons:d.buttons.map(b=>b.base)};
 };
 const assertDock=async()=>{
  const state=await page.evaluate(()=>{const m=document.querySelector('#socPanel .soc-window > main'),dock=document.querySelector('#tbGlobalBottomNav');const b=dock.getBoundingClientRect();return{overflow:m.scrollWidth-m.clientWidth,underDock:m.getBoundingClientRect().bottom>b.top+1,count:dock.querySelectorAll('[data-nav-tab]').length}});
  assert.ok(state.overflow<=2,JSON.stringify(state));assert.equal(state.underDock,false);assert.equal(state.count,6);
  assert.deepEqual(await dockSnapshot(),initialDock,'protected dock exact base layout/art/hit targets across community routes');
 };
 // Seed still uses real engine QA APIs at exactly the previous level and
 // BP, but give each accepted operation its own browser turn. In particular
 // prepareSpecialization() itself calls render(); immediately calling
 // showMap() used to destroy/rebuild the entire expensive DOM a second time
 // in the same JS turn. Let the real map paint instead of forcing a duplicate.
 phase('boot · create local hero');
 await page.evaluate(()=>window.TowerboundBalanceQA.createCharacter('Артур','assassin'));
 await page.waitForTimeout(100);
 phase('boot · prepare specialization and map');
 const prepared=await page.evaluate(()=>window.TowerboundBalanceQA.prepareSpecialization('poison',55));
 assert.equal(prepared.level,55);assert.equal(prepared.branch,'poison');
 await page.locator('#tbRpg .tb-v2[data-screen="map"]').waitFor();
 await page.waitForTimeout(180);
 phase('boot · add real pass BP');
 const bp=await page.evaluate(()=>window.TowerboundEndgame.addBP(1500));
 assert.equal(bp,1500);
 await page.waitForTimeout(100);
 phase('boot · real community touch');
 await dismiss();await dock('community');await page.waitForFunction(()=>document.querySelector('#socPanel')?.dataset.tab==='home');
 await page.waitForTimeout(300); // existing dock press/selection animation settles
 const initialDock=await dockSnapshot();
 phase('81 banner');
 await section('guild','guild');await page.locator('#socPanel [data-guild="enter"]').waitFor();await tap('#socPanel [data-guild="enter"]');
 await page.locator('.tbg-head[data-v210-heraldry]').waitFor();
 const tag=await page.locator('.tbg-head[data-v210-heraldry]').getAttribute('data-v210-heraldry');
 assert.equal(await page.locator('.tbg-hero').getAttribute('data-v210-heraldry'),tag);
 assert.match(await page.locator('.tbg-head h3').innerText(),/Стражи Алого Дозора.*TWR/s);
 await paint('.tbg-head','::before','banner-'+tag+'.webp');await capture('81-banner','.tbg-head');await assertDock();
 phase('82 guild hall');
 await paint('.tbg-hero',null,'hall-vault.webp');assert.match(await page.locator('.tbg-hero').innerText(),/24\s?200/);
 await capture('82-guild-hall','.tbg-hero');
 phase('89 guild boss');
 await tap('.tbg-nav [data-tab="boss"]');await page.locator('.tbg-boss').waitFor();
 await paint('.tbg-boss','::before','titan-bg.png');assert.match(await page.locator('.tbg-boss').innerText(),/41\s?800\s?000/);
 await capture('89-guild-boss','.tbg-boss h4');await assertDock();
 phase('83 podium');
 await section('leaderboard','rating');await page.locator('.soc-rating-podium-card.place-1').waitFor();
 assert.equal(await page.locator('.soc-rating-podium-card').count(),3);
 assert.match(await page.locator('.soc-rating-podium-card.place-1').innerText(),/Северный Страж/);
 const podium=await page.evaluate(()=>[1,2,3].map(i=>{const el=document.querySelector('.soc-rating-podium-card.place-'+i),r=el.getBoundingClientRect();const cs=getComputedStyle(el);return {x:r.x,y:r.y,h:r.height,bottom:r.bottom,clientHeight:el.clientHeight,scrollHeight:el.scrollHeight,marginTop:cs.marginTop,alignSelf:cs.alignSelf,minHeight:cs.minHeight,children:[...el.children].filter(e=>getComputedStyle(e).display!=='none').map(e=>({name:e.className||e.tagName,height:e.getBoundingClientRect().height,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight}))}}));
 assert.ok(podium[1].x<podium[0].x&&podium[0].x<podium[2].x,'real rank podium horizontal positions');
 assert.ok(podium[0].h>podium[1].h&&podium[1].h>podium[2].h,'rank-specific plinth heights '+JSON.stringify(podium));
 assert.ok(podium.every(p=>Math.abs(p.bottom-podium[0].bottom)<=1&&p.scrollHeight<=p.clientHeight+1),'podium shares one baseline, all text fits '+JSON.stringify(podium));
 if(await page.evaluate(()=>innerWidth<=390)){assert.ok(Math.abs(podium[0].h-podium[1].h-14)<=1&&Math.abs(podium[0].h-podium[2].h-26)<=1,'narrow podium exact rank steps '+JSON.stringify(podium));}
 await capture('83-podium','.soc-rating-podium');await assertDock();
 phase('84 medals');
 for(const i of [1,2,3])await paint('.soc-rating-podium-card.place-'+i+' .soc-rating-place',null,'medal-'+i+'.webp');
 await capture('84-medals','.soc-rating-podium');
 phase('90 seasonal medals');
 await tap('#socPanel [data-soc="rating-tab"][data-tab="season"]');
 await page.locator('.soc-season-awards > li[data-v210-medal="honor"]').waitFor();
 assert.equal(await page.locator('.soc-season-awards > li').count(),3);
 for(const [rank,name] of [['1','medal-1.webp'],['3','medal-3.webp'],['honor','season-honor.webp']])await paint('.soc-season-awards > li[data-v210-medal="'+rank+'"]','::before',name);
 assert.equal(await page.locator('[data-soc="season-claim"]').count(),0,'already claimed award must remain claimed');
 await capture('90-season-medals','.soc-season-awards');await assertDock();
 phase('85 pass');
 await section('pass','pass');await page.locator('.soc-pass-milestones').waitFor();
 const first='.soc-pass-reward-card.is-free:has([data-eg="claim-free"][data-level="5"])';
 const button='button[data-eg="claim-free"][data-level="5"]';
 assert.equal(await page.locator('.soc-pass-milestone').count(),10);
 await paint('.soc-pass-milestone','::before','seal-closed.webp');
 await paint(first,'::after','seal-closed.webp');
 assert.equal(await page.locator(button).isEnabled(),true);
 await capture('85-pass','.soc-pass-milestone');await assertDock();
 phase('86 real pass claim');
 const effect=await clip('86-pass-claim',{tail:850});
 await capture('86-pass-claim-a',first);
 await tap(button);await page.waitForFunction(()=>window.TowerboundVisual210Community.inspect().played===1);
 assert.equal(await page.locator(button).isDisabled(),true);await paint(first,'::after','seal-open.webp');
 if(motion==='reduce')assert.equal(await style(first,'::after','animationName'),'none');
 else assert.equal(await style(first,'::after','animationName'),'v210-seal-open');
 await capture('86-pass-claim-b',first);await effect();
 await page.waitForTimeout(900);
 assert.equal(await page.locator('[data-v210-seal-open]').count(),0);
 assert.equal(await page.evaluate(()=>window.TowerboundVisual210Community.inspect().played),1);
 phase('87 endgame');
 await section('endgame','endgame');
 for(const [s,name] of [['[data-eg="open-tower"]','tower'],['[data-soc="open-pass"]','pass'],['[data-soc="open-guild"]','raid']])await paint('.soc-endgame-tiles .soc-endgame-link'+s,null,({tower:'tower-cathedral',pass:'battle-pass-book',raid:'guild-fellowship'})[name]+'.webp');
 await capture('87-endgame','.soc-endgame-tiles');await assertDock();
 assert.deepEqual(await dockSnapshot(),initialDock,'protected global dock identical across community pages');
 phase('88 living portal');
 await tap('#socPanel .soc-back-home[data-soc="home"]');await tap('#socPanel .soc-home [data-soc="close"]');
 await dismiss();await page.locator('.tb-home-more > summary').waitFor();
 if(!await page.locator('.tb-home-more').evaluate(e=>e.open))await tap('.tb-home-more > summary');
 await page.locator('.tb-map-pvp > summary').waitFor();
 await paint('.tb-map-pvp > summary','::before','portal.webp');
 const portalClip=await clip('88-pvp',{tail:1200});
 await capture('88-pvp-a','.tb-map-pvp > summary');
 if(!await page.locator('.tb-map-pvp').evaluate(e=>e.open))await tap('.tb-map-pvp > summary');
 assert.equal(await style('.tb-map-pvp > summary','::before','animationName'),motion==='reduce'?'none':'v210-pvp-portal');
 await page.waitForTimeout(650);await capture('88-pvp-b','.tb-map-pvp > summary');await portalClip();
 assert.equal(await page.locator('.tb-map-pvp [data-action="pvp-ghost-publish"]').count(),1);
 assert.equal(await page.evaluate(()=>window.__communityCalls.some(x=>/claim|publish|deposit|gift|send|join|create/.test(x.name))),false,'no remote mutations from visuals');
}}).catch(e=>{console.error(e);process.exitCode=1});
