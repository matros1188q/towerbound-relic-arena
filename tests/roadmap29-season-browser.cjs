'use strict';
const {chromium,webkit}=require('playwright'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
(async()=>{let browser,server=http.createServer((_,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end('<html><meta name="viewport" content="width=device-width, initial-scale=1"><body></body></html>'));await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 browser=await (process.env.TB_BROWSER==='webkit'?webkit:chromium).launch({headless:true,...(process.env.TB_BROWSER==='webkit'?{}:{args:['--no-sandbox'],...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{})})});
 for(const viewport of [{width:440,height:956},{width:440,height:770}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(()=>{
  let owner='a';window.rpcCalls=[];window.mockMode='normal';window.claimed=false;window.published=false;window.TowerboundToast=()=>{};
  const c={id:'a',name:'Same',classId:'assassin',level:20,xp:900,progress:{highestEver:100},gear:[],silver:10};
  const e={state:{characters:[c],activeCharacterId:'a',account:{diamonds:2}},balance:{xp_curve:{max_level:100}},combatPower:()=>1000,requiredXp:()=>100,getCombatStats:()=>({attack:10,defense:10,maxHp:100}),maxHp:()=>100};window.TowerboundRework=e;window.TowerboundReworkReady=Promise.resolve(e);window.TowerboundUtils={clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};window.TowerboundTopBar=()=>'<header>QA</header>';
  const client={auth:{onAuthStateChange(){}},from(){return {upsert:async()=>({}),select(){return this},order(){return this},limit:async()=>({data:[{user_id:'a',nickname:'Same',class:'assassin',battle_power:1000,max_stage:100}]})}} ,rpc:async(name,args)=>{
   window.rpcCalls.push({name,args,owner});if(window.mockMode==='old')return {error:{code:'PGRST202'}};
   if(name.endsWith('publish')){window.published=true;return {data:{record:{stage:100},verification:'cloud_snapshot_not_anticheat'}}}
   if(name.endsWith('claim')){window.claimed=true;return {data:{seasonId:args.p_season_id,awardKey:'season_champion'}}}
   const requestOwner=owner;if(name==='tb_season_rank_status'&&requestOwner==='a'&&window.holdSeasonA){await new Promise(resolve=>{window.releaseSeasonA=resolve});}if(requestOwner==='b')return {data:{seasonId:10,startAt:'2026-12-01T00:00:00Z',endAt:'2026-12-31T00:00:00Z',verification:'cloud_snapshot_not_anticheat',rows:[{rank:1,nickname:'Second',class:'bishop',stage:140,isMe:true}],mine:{rank:1,stage:140},previous:null,awards:[]}};return {data:{seasonId:10,startAt:'2026-12-01T00:00:00Z',endAt:'2026-12-31T00:00:00Z',verification:'cloud_snapshot_not_anticheat',rows:[{rank:1,nickname:'Same',class:'duelist',stage:120,isMe:false},{rank:2,nickname:'Same',class:'assassin',stage:100,isMe:true}],mine:{rank:2,stage:100},previous:{seasonId:9,rank:1,eligible:true,claimed:window.claimed},awards:window.claimed?[{seasonId:9,rank:1,awardKey:'season_champion'}]:[]}};
  }};
  window.TowerboundCloud={client,get session(){return owner?{user:{id:owner}}:null},syncNow:async()=>{window.rpcCalls.push({name:'sync'})}};
  window.login=id=>{owner=id;window.dispatchEvent(new Event('towerbound-auth-change'))};window.logout=()=>window.login(null);
 });
 await page.addScriptTag({path:path.join(root,'towerbound-online.js')});await page.addScriptTag({path:path.join(root,'social-endgame.js')});await page.evaluate(()=>window.TowerboundSocial.openTab('leaderboard'));
 await page.locator('[data-soc=rating-tab][data-tab=season]').tap();await page.locator('.tb-cit-rank-mine').waitFor();assert.match(await page.locator('.tb-cit-rank-mine').innerText(),/МОЯ ПОЗИЦИЯ/);
 assert.equal(await page.locator('.soc-season-row.is-me').count(),1);assert.match(await page.locator('.tb-rank-mine-position').innerText(),/#2/);assert.match(await page.locator('.soc-season-rule').innerText(),/не античит/);
 await page.locator('[data-soc=season-publish]').tap();await page.getByText('Рекорд подтверждён сервером', {exact:false}).waitFor();let calls=await page.evaluate(()=>window.rpcCalls);const p=calls.findIndex(x=>x.name==='tb_season_rank_publish');assert.equal(calls[p-1].name,'sync');assert.equal(calls[p].args,undefined);
 await page.locator('[data-soc=season-claim]').tap();await page.getByText('Чемпион сезона', {exact:false}).waitFor();assert.equal(await page.locator('[data-soc=season-claim]').count(),0);
 await page.evaluate(()=>window.mockMode='old');await page.locator('[data-soc=season-refresh]').first().tap();await page.getByText('пока не подключён на сервере',{exact:false}).waitFor();assert.equal(await page.locator('.soc-season-row').count(),0);
 await page.locator('[data-soc=rating-tab][data-tab=all]').tap();await page.locator('.tb-cit-rank-table .tb-rank-row').waitFor();assert.equal(await page.locator('[data-soc=rating-tab][data-tab=all]').getAttribute('aria-selected'),'true');assert.equal(await page.locator('.soc-season-row').count(),0);assert.match(await page.locator('.tb-rank-footnote').innerText(),/100 опубликованных игроков/);
 await page.locator('[data-soc=rating-tab][data-tab=season]').tap();await page.evaluate(()=>window.logout());await page.getByText('Войди в облачный аккаунт',{exact:false}).waitFor();assert.equal(await page.locator('.soc-season-row').count(),0);
 // A hung status from account A must not block or overwrite account B.
 await page.evaluate(()=>{window.mockMode='normal';window.holdSeasonA=true;window.login('a')});await page.waitForFunction(()=>typeof window.releaseSeasonA==='function',null,{timeout:5000,polling:100});
 await page.evaluate(()=>window.login('b'));await page.waitForFunction(()=>[...document.querySelectorAll('.soc-season-row.is-me')].some(x=>x.textContent.includes('Second')),null,{timeout:5000,polling:100});
 assert.equal(await page.locator('.tb-rank-mine-position').innerText(),'#1');await page.evaluate(()=>window.releaseSeasonA());await page.waitForTimeout(100);assert.equal(await page.locator('.soc-season-row.is-me').innerText().then(x=>x.includes('Second')),true,'late account A cannot replace B');
 assert.deepEqual(errors,[]);
 console.log(process.env.TB_BROWSER||'chromium',viewport,'real mobile season controls, mocked authenticated receipts, account scope switch and old server fallback passed');await page.close();
 }
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
