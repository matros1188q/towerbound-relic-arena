'use strict';
// Real browser entry-point plus isolated PostgreSQL-compatible RPC service.
// Never contacts production, creates a disposable account+hero in memory.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const{pathToFileURL}=require('node:url');
const{chromium}=require('playwright');
const G=require('./helpers/golden-browser.cjs');
const root=path.resolve(__dirname,'..'),uid='a0000000-0000-4000-8000-000000000033';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const CLOUD=`(()=>{let revision=0,pending=0;async function api(url,body){pending++;try{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return await r.json();}finally{pending--;}}
const cloud={configured:true,signedIn:true,savesReady:true,session:{user:{id:'${uid}'}},get revision(){return revision},get qaPending(){return pending},queueSave(){},status(){return{}},
client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc:async(name,args)=>api('/__rpc',{name,args})},
flushSave:async()=>{const save=JSON.parse(localStorage.getItem('tb-rpg-v2')||'null');const r=await api('/__save',{save,revision});if(r.error)throw Error(r.error.message);revision=r.data;return true;},
refreshFromServer:async()=>{const r=await api('/__read',{});if(r.error)throw Error(r.error.message);revision=r.data.revision;localStorage.setItem('tb-rpg-v2',r.data.game);window.dispatchEvent(new Event('towerbound-cloud-restore'));return revision;},
reloadAuthoritative:async()=>cloud.refreshFromServer(),syncNow:async()=>cloud.flushSave()};
window.TowerboundCloud=cloud;window.TowerboundCloudReady=Promise.resolve(cloud);})();`;
(async()=>{
 const{PGlite}=await import(process.env.TB_PGLITE_MODULE?pathToFileURL(process.env.TB_PGLITE_MODULE).href:'@electric-sql/pglite');
 const db=new PGlite();await db.waitReady;
 await db.exec("create role anon nologin;create role authenticated nologin;create role service_role nologin;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;");
 for(const file of ['202611090001_cloud_saves.sql','202611240004_durable_player_save_history.sql','202612060001_player_save_history_all_mutations.sql','20261228060349_save_conflict_http409_stop_transaction_retry.sql','20261228130000_inventory_undo.sql'])await db.exec(fs.readFileSync(path.join(root,'supabase/migrations',file),'utf8'));
 await db.query('insert into auth.users values($1)',[uid]);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role authenticated');
 const calls=[];
 const server=http.createServer(async(req,res)=>{
  let p=new URL(req.url,'http://localhost').pathname;
  if(p.startsWith('/__')){
   try{let raw='';for await(const chunk of req)raw+=chunk;const b=JSON.parse(raw||'{}');let data;
    if(p==='/__save'){data=Number((await db.query('select * from public.save_player_game($1,$2)',[{keys:{'tb-rpg-v2':JSON.stringify(b.save)}},b.revision])).rows[0].revision);}
    else if(p==='/__read'){const r=(await db.query('select revision,save_data from public.player_saves where user_id=$1',[uid])).rows[0];data={revision:Number(r.revision),game:r.save_data.keys['tb-rpg-v2']};}
    else if(p==='/__rpc'){
      const allowed={tb_inventory_salvage:['p_character_id','p_item_id','p_expected_revision','p_request_id','p_confirmed'],tb_inventory_undo:['p_receipt_id','p_character_id','p_expected_revision','p_request_id'],tb_inventory_undo_receipts:['p_character_id']};assert.ok(allowed[b.name]);calls.push(b.name);
      data=(await db.query('select public.'+b.name+'('+allowed[b.name].map((_,i)=>'$'+(i+1)).join(',')+') as data',allowed[b.name].map(k=>b.args[k]))).rows[0].data;
    }else throw Error('unexpected path');
    return res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify({data,error:null}));
   }catch(e){return res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify({data:null,error:{message:e.message,code:e.code}}));}
  }
  if(p==='/towerbound-cloud.js')return res.writeHead(200,{'content-type':'application/javascript'}).end(CLOUD);
  const f=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
  fs.readFile(f,(err,b)=>{if(err)return res.writeHead(404).end();if(path.basename(f)==='index.html'&&!b.toString().includes('towerbound-inventory-undo.js'))b=b.toString().replace('</body>','<link rel="stylesheet" href="./towerbound-inventory-undo.css"><script src="./towerbound-inventory-undo.js"></script></body>');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b)});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=process.env.TB_GOLDEN_BROWSER?await G.launch():await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const page=await browser.newPage(process.env.TB_GOLDEN_BROWSER?G.options():{viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundInventoryUndo,{},{timeout:10000});
  const original=await page.evaluate(()=>{
    const qa=window.TowerboundBalanceQA;qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);
    const c=window.TowerboundRework.state.characters[0],item={id:'undo-qa-item',name:'Клинок отмены',slot:'weapon',rarity:'Обычная',type:'equipment',classId:'assassin',stats:{attack:5,health:10},itemLevel:25,refine:0,socketsAvailable:0,installedGems:[]};
    c.run.stage=null;c.bag=[item,{id:'undo-qa-cores',type:'craft_material',quantity:7}];c.gear=Array(9).fill(null);window.__TB_BALANCE_TEST_MODE=false;
    window.TowerboundSaveManager.save(window.TowerboundRework.state);window.TowerboundReworkUI.showMap();return structuredClone(item);
  });
  const click=async l=>{if(process.env.TB_GOLDEN_BROWSER)return G.input(l);await l.scrollIntoViewIfNeeded();await l.tap({timeout:8000});};
  await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
  await click(page.locator('#tbGlobalBottomNav [data-nav-tab=profile]'));
  await click(page.locator('.tb-sheet-tabs button[data-tab=gear]'));
  await click(page.locator('.tb-paper-slot[data-slot-index="0"]'));
  await page.locator('dialog.tb-forge-picker').waitFor();
  const candidate=page.locator('[data-action=forge-candidate][data-forge-item="undo-qa-item"]');if(await candidate.isVisible())await click(candidate);
  const salvage=page.locator('[data-salvage="undo-qa-item"]:visible');
  await click(salvage);
  await page.waitForFunction(()=>!TowerboundRework.state.characters[0].bag.some(x=>x.id==='undo-qa-item'),{},{timeout:15000});
  assert.equal(await page.evaluate(()=>TowerboundRework.state.characters[0].bag.find(x=>x.type==='craft_material').quantity),8);
  assert.equal(calls.filter(s=>s==='tb_inventory_salvage').length,1);
  const picker=page.locator('dialog.tb-forge-picker');if(await picker.isVisible())await click(picker.locator('[data-action=forge-slot-close]'));
  await click(page.locator('.tb-forge-subnav-more summary'));
  await click(page.locator('.tb-forge-subnav-more [data-inventory-undo-open]'));
  const dialog=page.locator('.tb-inventory-undo-dialog');await dialog.waitFor();
  await dialog.getByText('Клинок отмены',{exact:true}).waitFor();await click(dialog.locator('[data-inventory-undo-id]'));
  await page.waitForFunction(()=>TowerboundRework.state.characters[0].bag.some(x=>x.id==='undo-qa-item'),{},{timeout:15000});
  assert.deepEqual(await page.evaluate(()=>TowerboundRework.state.characters[0].bag.find(x=>x.id==='undo-qa-item')),original);
  assert.equal(await page.evaluate(()=>TowerboundRework.state.characters[0].bag.find(x=>x.type==='craft_material').quantity),7);
  assert.equal(calls.filter(s=>s==='tb_inventory_undo').length,1);assert.deepEqual(errors,[]);
  if(process.env.TB_GOLDEN_BROWSER){
   G.checkpoint('undo','item restored',{salvages:1,undos:1,cores:7,originalItem:original.id});
   await dialog.getByText('Предмет возвращён. Материалы списаны.',{exact:true}).waitFor();await click(dialog.locator('[data-inventory-undo-close]'));await page.waitForFunction(()=>TowerboundCloud.qaPending===0);await G.screenshot(page,'undo','restored');
   // Chromium reloads the actual app. The WPE adapter has an unload-fetch limitation;
   // verify its authoritative SQL reread without navigation, do not claim reload.
   if(G.name!=='webkit'){await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundRework?.state?.characters?.length&&window.TowerboundCloud?.refreshFromServer);}
   await page.evaluate(()=>TowerboundCloud.refreshFromServer());
   await page.waitForFunction(()=>TowerboundRework.state.characters[0].bag.some(x=>x.id==='undo-qa-item')&&TowerboundRework.state.characters[0].bag.find(x=>x.type==='craft_material').quantity===7);
   assert.deepEqual(await page.evaluate(()=>TowerboundRework.state.characters[0].bag.find(x=>x.id==='undo-qa-item')),original);
   assert.equal(calls.filter(s=>s==='tb_inventory_undo').length,1);assert.deepEqual(errors,[]);
   G.checkpoint('undo',G.name==='webkit'?'authoritative reread':'authoritative reload',{item:original.id,cores:7,undos:1});
  }
  console.log('PASS native inventory tap → real SQL salvage → 10-minute receipt → tap undo → exact persisted item, cores restored');
  await page.close();
 }finally{await browser?.close();await new Promise(r=>server.close(r));await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
