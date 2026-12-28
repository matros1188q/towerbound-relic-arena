'use strict';
// Native guild-module interaction, synthetic server and clients only.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const mod=path.resolve(__dirname,'../towerbound-guild.js');
(async()=>{
 const server=http.createServer((req,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><div id="socPanel" data-tab="guild"><main></main></div><style>body{margin:0;color:#fff;background:#12101d}*{box-sizing:border-box}</style>'));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{for(const kind of process.env.TB_GUILD_BROWSER==='chromium'?[chromium]:[chromium,webkit]){
  const browser=await kind.launch({headless:true});
  try{for(const viewport of [{width:440,height:956},{width:390,height:844}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.goto(url);await page.evaluate(()=>{
    window.calls=[];let mine=null;const hero={id:'hero-a',name:'Synthetic',classId:'assassin',guildTaskV1:20};
    const taskData=()=>({week_start:'2026-12-21',classes:{assassin:mine?.completed?1:0},mine,verification:'cloud_snapshot_not_anticheat'});
    localStorage.setItem('tb-cloud-user-id','a');
    window.TowerboundUtils={escapeHTML:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')};
    window.TowerboundRework={state:{characters:[hero,{id:'hero-b',name:'Second Hero',classId:'shaman'}],activeCharacterId:hero.id}};
    window.saveTowerboundRework=()=>window.calls.push({name:'save'});
    window.TowerboundCloud={signedIn:true,savesReady:true,session:{user:{id:'a'}},syncNow:async()=>{window.calls.push({name:'sync'});return {revision:2};},client:{rpc:async(name,args)=>{
     window.calls.push({name,args});if(args?.p_character_id!==window.TowerboundRework.state.activeCharacterId)throw Error('wrong hero RPC');
     if(name==='tb_hero_guild_snapshot'&&args.p_character_id==='hero-b')return{data:{member:false,guilds:[]}};
     if(name==='tb_hero_guild_snapshot')return{data:{member:true,guild:{id:'guild-a',name:'Fixture',tag:'QA',is_leader:false},members:[{user_id:'a',character_id:'hero-a',nickname:'Synthetic',role:'leader',joined_at:'2026-01-01T00:00:00.123456Z'}],treasury:{},leaderboard:[],boss:{}}};
     if(name==='tb_hero_guild_class_task_status')return{data:taskData()};
     if(name==='tb_hero_guild_class_task_action'){mine={class_id:'assassin',target:12,progress:args.p_action==='claim'?12:0,completed:args.p_action==='claim',active_match:true,locked:false};return{data:taskData()};}
     throw Error('Unexpected RPC '+name);
    }}};
    window.TowerboundDialog={ask:async(_title,_action,message)=>confirm(message),toast(){}};window.TowerboundToast=()=>{};window.TowerboundSocial={refresh:()=>{document.querySelector('#socPanel main').innerHTML=window.TowerboundGuild.render();}};
   });await page.addScriptTag({path:mod});
   await page.evaluate(async()=>{await window.TowerboundGuild.load(false,true);window.TowerboundSocial.refresh();});
   await page.locator('[data-guild-view="boss"]').waitFor();await page.locator('[data-tab="tasks"]').tap();const enroll=page.locator('[data-guild="task-enroll"]');await enroll.waitFor();
   await page.waitForFunction(()=>!document.querySelector('[data-guild="task-enroll"]').disabled);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));const box=await enroll.boundingBox();assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=viewport.width+1);
   let prompt='';page.once('dialog',async d=>{prompt=d.message();await d.dismiss();});await enroll.tap();assert(prompt.includes('Synthetic'));assert(!(await page.evaluate(()=>window.calls)).some(c=>c.name==='tb_hero_guild_class_task_action'));
   page.once('dialog',d=>d.accept());await enroll.tap();await page.locator('[data-guild="task-claim"]').waitFor();await page.waitForFunction(()=>!document.querySelector('[data-guild="task-claim"]').disabled);
   const writes=await page.evaluate(()=>window.calls.filter(x=>['save','sync','tb_hero_guild_class_task_action'].includes(x.name)));
   assert.deepEqual(writes.map(x=>x.name),['save','sync','tb_hero_guild_class_task_action']);
   assert.deepEqual(writes[2].args,{p_character_id:'hero-a',p_expected_user:'a',p_expected_guild:'guild-a',p_expected_joined_at:'2026-01-01T00:00:00.123456Z',p_expected_week:'2026-12-21',p_expected_hero:'hero-a',p_action:'enroll'});
   page.once('dialog',d=>d.accept());await page.locator('[data-guild="task-claim"]').tap();await page.getByText('Вклад зачислен:',{exact:false}).waitFor();assert.equal(await page.locator('[data-guild="task-claim"]').count(),0);
   assert.equal((await page.evaluate(()=>window.calls.filter(x=>x.name==='tb_hero_guild_class_task_action'))).length,2);
   const other=await page.evaluate(async()=>{window.TowerboundRework.state.activeCharacterId='hero-b';await TowerboundGuild.load(false,true);TowerboundSocial.refresh();return {snapshot:TowerboundGuild.snapshot,heroB:TowerboundRework.state.characters[1],calls:window.calls.slice(-2)}});
   assert.equal(other.snapshot.member,false,'same account second hero does not inherit membership');assert.ok(other.calls.some(c=>c.name==='tb_hero_guild_snapshot'&&c.args.p_character_id==='hero-b'));assert.equal(await page.locator('[data-guild="task-claim"]').count(),0);assert.deepEqual(errors,[]);await page.close();
  }}finally{await browser.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
