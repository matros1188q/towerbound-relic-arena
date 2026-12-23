'use strict';
// Native DOM/mobile fixture; no real authentication, network APIs or player saves.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const mod=path.resolve(__dirname,'../towerbound-friends.js');
(async()=>{
 const server=http.createServer((req,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><main style="width:100%;max-width:440px;margin:auto"><div id="socPanel" data-tab="duels"><main><button data-friends-tab="ghosts">Призраки</button></main></div></main><style>body{margin:0;color:#fff;background:#12101d}*{box-sizing:border-box}</style>'));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{for(const kind of process.env.TB_GHOST_BROWSER==='chromium'?[chromium]:[chromium,webkit]){
  const browser=await kind.launch({headless:true});
  try{for(const viewport of [{width:440,height:956},{width:390,height:844}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.goto(url);
   await page.evaluate(()=>{
    let user='a';window.calls=[];window.switchGhostUser=uid=>{user=uid;window.dispatchEvent(new Event('towerbound-auth-change'));};
    localStorage.setItem('tb-cloud-user-id','a');
    const summary={class_id:'assassin',level:12,event_floor:45,outcome:'defeat',heroic:false,gear:[{id:'secret-gear'}]};
    const row={...summary,user_id:'b',expires_at:new Date(Date.now()+3600000).toISOString()};
    window.TowerboundUtils={escapeHTML:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')};
    window.TowerboundCloud={signedIn:true,savesReady:true,get session(){return {user:{id:user}};},client:{rpc:async(name,args)=>{window.calls.push({name,args});if(name==='tb_friend_list')return {data:[{user_id:'b',nickname:'Friend B',since:'2026-12-23T00:00:00.123456Z'}]};if(name==='tb_friend_run_ghost_list')return{data:{incoming:user==='a'?[row]:[],outgoing:[]}};return{data:true};}}};
    window.TowerboundRework={state:{characters:[{id:'hero'}],activeCharacterId:'hero'},friendRunGhostSummary:()=>summary};window.TowerboundToast=()=>{};
   });
   await page.addScriptTag({path:mod});
   await page.getByText('Призраки',{exact:true}).tap();await page.getByText('Полученные результаты').waitFor();
   const share=page.locator('[data-friend-action="ghost-share"]'),revoke=page.locator('[data-friend-action="ghost-revoke-selected"]');
   assert.equal(await page.evaluate(()=>window.calls.some(x=>x.name.includes('publish'))),false);
   for(const locator of [share,revoke]){const box=await locator.boundingBox();assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=viewport.width+1);}
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile no horizontal overflow');
   let prompt='';page.once('dialog',async d=>{prompt=d.message();await d.dismiss();});await share.tap();assert(prompt.includes('Friend B'));assert(!prompt.includes('secret'));assert.equal(await page.evaluate(()=>window.calls.some(x=>x.name.includes('publish'))),false);
   page.once('dialog',d=>d.accept());await share.tap();await page.waitForFunction(()=>window.calls.some(x=>x.name==='tb_friend_run_ghost_publish'));
   const args=await page.evaluate(()=>window.calls.find(x=>x.name==='tb_friend_run_ghost_publish').args);
   assert.deepEqual(args,{p_expected_user:'a',p_friend_id:'b',p_friend_since:'2026-12-23T00:00:00.123456Z',p_class_id:'assassin',p_level:12,p_event_floor:45,p_outcome:'defeat',p_heroic:false});
   assert(!(await page.locator('#socPanel').innerText()).includes('secret'));
   await page.getByText('Полученные результаты').waitFor();
   await page.evaluate(()=>window.switchGhostUser('c'));await page.getByText('Нет доступных призраков.').waitFor();assert(await share.isDisabled());assert(!(await page.locator('#socPanel').innerText()).includes('Ассасин · ур. 12'));
   assert.deepEqual(errors,[]);await page.close();
  }}finally{await browser.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
