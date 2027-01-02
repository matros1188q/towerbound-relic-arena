'use strict';
// Real browser UI, isolated local transport fixtures. Server replay and
// permissions are independently checked in guild-league-season-vote-postgres.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const {serverFor,setupPage,realTouch,realDock,localHero,dismissOrdinary}=require('./visual210-p2-native.cjs');
const {fakeCloud}=require('./visual210-p4-social-cloud.cjs');
const root=path.resolve(__dirname,'..');
function fixture(){
 const client=window.TowerboundCloud.client,rpc=client.rpc.bind(client);
 let enrolled=false,vote=null;
 const options=['swift_enemies','double_elites','boss_no_heal','cursed_levels'];
 const tally=(seasonId,items=[])=>({seasonId,total:items.length,rows:options.map(choice=>({choice,votes:items.filter(i=>i===choice).length})),leaders:items.length?[...new Set(items)]:[]});
 window.__leagueMode='ok';
 client.rpc=async(name,args)=>{
   if(name==='tb_season_modifier_status'){window.__communityCalls.push({name});return {data:{seasonId:Math.floor(Date.now()/2592000000),selectedChoice:'double_elites',serverNow:new Date().toISOString(),source:'closed_season_poll'},error:null};}
   if(name==='tb_guild_rank_status')return {data:{verification:'guild_week_receipts_not_anticheat',weekStart:'2026-12-28',total:0,rows:[],mine:null},error:null};
   if(!['tb_guild_league_status','tb_guild_league_enroll','tb_season_vote_status','tb_season_vote'].includes(name))return rpc(name,args);
   window.__communityCalls.push({name,args});
   if(window.__leagueMode==='error')return {data:null,error:{code:'PGRST202'}};
   if(window.__leagueMode==='pending')await new Promise(r=>window.__releaseLeague=r);
   if(name.startsWith('tb_guild_league')){
    const state=window.TowerboundRework.state;
    if(args?.p_character_id!==state.activeCharacterId)throw Error('wrong hero');
    if(name.endsWith('enroll')){if(args.p_week!=='2026-12-28')throw Error('wrong week');enrolled=true;}
    return {data:{weekStart:'2026-12-28',endAt:'2027-01-04T00:00:00Z',serverNow:'2026-12-28T08:00:00Z',rows:window.__leagueMode==='empty'?[]:[{rank:1,name:'Лига <&> тест',tag:'QA',points:1034,players:1,isMine:enrolled}],previous:[],canEnroll:!enrolled,enrolled,lockedElsewhere:false,myScore:enrolled?1034:null,verification:'server_replayed_weekly_ranked',maxPlayers:10},error:null};
   }
   if(name==='tb_season_vote'){if(args?.p_season_id!==700||args?.p_choice!=='swift_enemies')throw Error('wrong poll');vote=args.p_choice;}
   return {data:{seasonId:700,closeAt:'2027-01-01T00:00:00Z',serverNow:'2026-12-28T08:00:00Z',eligible:true,myVote:vote,current:tally(700,vote?[vote]:[]),previous:{...tally(699),selectedChoice:null},application:'next_season'},error:null};
 };
}
(async()=>{
 const {server,url}=await serverFor(root);
 const browser=await (process.env.TB_BROWSER==='webkit'?webkit:chromium).launch({headless:true});
 try {
  for(const viewport of [{width:375,height:812},{width:440,height:956},{width:1440,height:900}]){
   if(process.env.TB_BROWSER==='webkit'&&viewport.width>=900)continue;
   const page=await browser.newPage({viewport,isMobile:viewport.width<900,hasTouch:viewport.width<900,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',err=>errors.push(err.message));page.setDefaultTimeout(45000);
   const tap=async(sel)=>{try{if(viewport.width>=900)return await page.locator(sel).click();if(process.env.TB_BROWSER!=='webkit')return await realTouch(page,sel);const target=page.locator(sel);await target.waitFor({state:'visible',timeout:8000});await target.scrollIntoViewIfNeeded();const hit=await target.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {hit:e.contains(document.elementFromPoint(x,y)),rect:r.toJSON()};});assert(hit.hit,'WebKit actual tap target obstructed '+sel+' '+JSON.stringify(hit));await target.tap({timeout:8000});await page.waitForTimeout(100);console.log('LEAGUE_STEP '+JSON.stringify({sel,viewport,events:await page.evaluate(()=>window.__qaAllTouch?.slice(-5)||[]),visible:await page.evaluate(()=>({guild:!!document.querySelector('#socPanel [data-league-open="league"]'),dlg:!!document.querySelector('#tbLeagueVote'),cancel:!!document.querySelector('#tbLeagueVote [data-tblv="cancel"]')}))}));}catch(e){console.log('LEAGUE_STEP_FAIL '+JSON.stringify({sel,viewport,events:await page.evaluate(()=>window.__qaAllTouch?.slice(-12)||[]),body:await page.evaluate(()=>document.querySelector('#socPanel')?.innerText?.slice(0,1600)),dlg:await page.evaluate(()=>document.querySelector('#tbLeagueVote')?.innerText)}));throw e;}};
   try{
    await setupPage(page,{url,seed:2712,cloudBody:'('+fakeCloud.toString()+')();('+fixture.toString()+')();'});
    await localHero(page,{classId:'assassin',branch:'poison',level:35,name:'Тестовый герой',deck:true});await dismissOrdinary(page);await page.evaluate(()=>{window.__qaAllTouch=[];for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])document.addEventListener(type,e=>{const b=e.target?.closest?.('button,[data-soc],[data-league-open],[data-tblv]');window.__qaAllTouch.push({type,trusted:e.isTrusted,action:b?.getAttribute('data-tblv')||b?.getAttribute('data-soc')||b?.getAttribute('data-league-open')||'',text:b?.textContent?.trim().slice(0,60)||''});},true);});
    if(viewport.width<900)await realDock(page,'community');else await page.locator('#tbGlobalBottomNav [data-nav-tab="community"]').click();
    await tap('#socPanel [data-soc="open-rating"]');await tap('#socPanel [data-soc="rating-tab"][data-tab="guild"]');
    await tap('#socPanel [data-league-open="league"]');
    const dlg=page.locator('#tbLeagueVote');await dlg.locator('.tblv-row').waitFor();
    assert.ok((await dlg.locator('.tblv-row strong').innerText()).includes('Лига <&> тест'));
    await page.evaluate(()=>{window.__qaLeagueTouch=[];for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])document.addEventListener(type,e=>{if(e.target?.closest?.('#tbLeagueVote'))window.__qaLeagueTouch.push({type,target:e.target.closest('[data-tblv]')?.getAttribute('data-tblv')||'',trusted:e.isTrusted});},true);});await tap('#tbLeagueVote [data-tblv="enroll"]');await dlg.locator('[data-tblv="cancel"]').waitFor({state:'visible',timeout:4000}).catch(async e=>{console.log('LEAGUE_TOUCH_DIAG '+JSON.stringify(await page.evaluate(()=>({events:window.__qaLeagueTouch,html:document.querySelector('#tbLeagueVote')?.innerText,buttons:[...document.querySelectorAll('#tbLeagueVote [data-tblv]')].map(b=>({id:b.dataset.tblv,disabled:b.disabled,rect:b.getBoundingClientRect().toJSON()}))}))));throw e;});assert.equal(await page.evaluate(()=>window.__communityCalls.filter(x=>x.name==='tb_guild_league_enroll').length),0);
    await tap('#tbLeagueVote [data-tblv="cancel"]');await tap('#tbLeagueVote [data-tblv="enroll"]');await tap('#tbLeagueVote [data-tblv="confirm"]');
    await dlg.locator('.tblv-personal [data-tblv="play"]').waitFor();assert.match(await dlg.locator('.tblv-personal').filter({has:page.locator('[data-tblv="play"]')}).innerText(),/1.?034/);
    const geometry=await dlg.evaluate(p=>{const r=p.getBoundingClientRect(),scroll=p.querySelector('.tblv-scroll');return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,scroll:scroll.scrollWidth,client:scroll.clientWidth};});
    assert.ok(geometry.x>=0&&geometry.y>=0&&geometry.right<=viewport.width&&geometry.bottom<=viewport.height&&geometry.scroll<=geometry.client+1,JSON.stringify(geometry));
    await tap('#tbLeagueVote [data-tblv="play"]');await dlg.waitFor({state:'detached'});
    await page.locator('#tbWeeklyRanked').waitFor();
    await tap('#tbWeeklyRanked [data-ranked-close]');await page.locator('#tbWeeklyRanked').waitFor({state:'detached'});
    await tap('#socPanel [data-league-open="league"]');await dlg.locator('.tblv-row').waitFor();
    await page.evaluate(()=>window.__leagueMode='empty');await tap('#tbLeagueVote [data-tblv="refresh"]');await dlg.locator('.tblv-empty').first().waitFor();assert.equal(await dlg.locator('.tblv-row').count(),0);
    await page.evaluate(()=>window.__leagueMode='error');await tap('#tbLeagueVote [data-tblv="refresh"]');await dlg.locator('.tblv-error').waitFor();assert.equal(await dlg.locator('.tblv-row').count(),0);
    await page.evaluate(()=>window.__leagueMode='ok');await tap('#tbLeagueVote [data-tblv="close"]');await dlg.waitFor({state:'detached'});
    await tap('#socPanel [data-soc="rating-tab"][data-tab="season"]');await tap('#socPanel [data-league-open="vote"]');
    await dlg.locator('[data-choice="swift_enemies"]').waitFor();assert.equal(await dlg.locator('.tblv-options article').count(),4);
    await tap('#tbLeagueVote [data-choice="swift_enemies"]');assert.equal(await page.evaluate(()=>window.__communityCalls.filter(x=>x.name==='tb_season_vote').length),0);
    await tap('#tbLeagueVote [data-tblv="confirm"]');await dlg.locator('.tblv-personal').waitFor();assert.equal(await dlg.locator('.tblv-options button:enabled').count(),0);assert.match(await dlg.locator('.tblv-personal').innerText(),/Натиск/);
    await page.evaluate(()=>window.__leagueMode='pending');await tap('#tbLeagueVote [data-tblv="refresh"]');await page.waitForFunction(()=>!!window.__releaseLeague);
    await page.evaluate(()=>{window.TowerboundCloud.session={user:{id:'other-account'}};window.dispatchEvent(new Event('towerbound-auth-change'));window.__releaseLeague()});
    await dlg.waitFor({state:'detached'});
    await page.evaluate(()=>{window.__TB_BALANCE_TEST_MODE=false;window.__leagueMode='ok';document.dispatchEvent(new Event('visibilitychange'));});
    await page.waitForFunction(()=>window.TowerboundRework.state.season?.modifier?.id==='double_elites'&&window.__communityCalls.some(c=>c.name==='tb_season_modifier_status'));
    assert.deepEqual(errors,[]);
    console.log('PASS native league and season vote',viewport,geometry);
   }finally{await page.close();}
  }
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
