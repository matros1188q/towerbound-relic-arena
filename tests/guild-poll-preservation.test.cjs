'use strict';
// Isolated real Chromium DOM + exact production guild module, synthetic snapshot.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const mod=path.resolve(__dirname,'../towerbound-guild.js');
(async()=>{
 const server=http.createServer((req,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><div id="socPanel" data-tab="guild"><main style="height:420px;overflow:auto"></main></div><style>body{margin:0;color:#fff;background:#12101d}*{box-sizing:border-box}</style>'));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const kind=process.env.TB_GUILD_BROWSER==='webkit'?webkit:chromium;let browser;
 try{
  browser=await kind.launch({headless:true,...(kind===chromium?{args:['--no-sandbox']}: {})});const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
  await page.evaluate(()=>{
   let time=1700000000000,hp=10000;
   Date.now=()=>time;window.advanceGuild=()=>{time+=20000;hp-=1000};
   window.setInterval=(cb,ms)=>{if(ms===5000)window.guildTick=cb;return 1;};
   window.TowerboundUtils={escapeHTML:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')};
   window.TowerboundDialog={toast(){}};
   const hero={id:'hero-a',name:'Synthetic',classId:'assassin'};
   window.TowerboundRework={state:{characters:[hero],activeCharacterId:hero.id}};
   window.TowerboundCloud={signedIn:true,savesReady:true,session:{user:{id:'a'}},client:{rpc:async (name,args)=>{
     if(name!=='tb_hero_guild_snapshot'||args?.p_character_id!==hero.id)throw Error('Unexpected hero RPC '+name);
     return{data:{member:true,guild:{id:'guild-a',name:'Fixture',tag:'QA'},members:[{user_id:'a',character_id:'hero-a',nickname:'Synthetic',role:'leader'}],treasury:{},leaderboard:[],boss:{hp,max_hp:10000},my_last_attempt:new Date(1700000000000-3590000).toISOString()}};
   }}};
  });
  await page.addScriptTag({path:mod});await page.evaluate(async()=>{await TowerboundGuild.load(false,true);document.querySelector('#socPanel main').innerHTML=TowerboundGuild.render()});
  const main=page.locator('#socPanel main'),rules=main.locator('.tbct-raid-rules details').first(),summary=rules.locator('summary');
  await summary.evaluate(e=>e.scrollIntoView({block:'center'}));await summary.tap();assert(await rules.evaluate(e=>e.open),'real touch opens raid rules');
  const before=await main.evaluate(e=>e.scrollTop);assert(before>0);assert(await main.locator('[data-guild=start-raid]').isDisabled());
  await page.evaluate(async()=>{advanceGuild();await guildTick()});
  assert.equal(await main.locator('.tbg-hp').getAttribute('aria-valuenow'),'90.00');
  assert(!(await main.locator('[data-guild=start-raid]').isDisabled()),'cooldown expires after fresh snapshot');
  assert(await rules.evaluate(e=>e.open),'background polling must not close rules being read');
  const after=await main.evaluate(e=>e.scrollTop);assert(Math.abs(after-before)<3,JSON.stringify({before,after}));
  assert.deepEqual(errors,[]);await page.close();console.log('PASS real guild poll updates boss HP/cooldown and preserves expanded rules and scroll');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
