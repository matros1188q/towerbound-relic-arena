'use strict';
// Local UI + real local PostgreSQL. No calls to the user's database.
// TB_ROOT=/path/to/checkout TB_RANKED_UI=/path/to/new-ui.js PGLITE_PATH=... node tests/weekly-ranked-browser.test.cjs
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),ui=process.env.TB_RANKED_UI||path.join(root,'rpg-rework-ui.js'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const {PGlite}=await import(path.join(process.env.PGLITE_PATH||'/tmp/tb-weekly-pg/node_modules/@electric-sql/pglite','dist/index.js'));
 const db=new PGlite(),id='00000000-0000-0000-0000-000000000001',calls=[];
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${id}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 const migration=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_weekly_ranked_tournament.sql'));
 await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',migration),'utf8'));
 const hardening=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_weekly_ranked_seed_datestyle.sql'));if(hardening)await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',hardening),'utf8'));
 await db.exec("select set_config('request.jwt.claim.sub','"+id+"',false);set role authenticated;");
 const server=http.createServer(async(req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  if(p==='/__ranked'){
   let payload='';for await(const chunk of req)payload+=chunk;const {name,args}=JSON.parse(payload);calls.push({name,args});
   try{
    let sql='',values=[];if(name==='tb_weekly_ranked_status')sql='select public.tb_weekly_ranked_status() as data';
    else if(name==='tb_weekly_ranked_start'){sql='select public.tb_weekly_ranked_start($1,$2,$3) as data';values=[args.p_restart,args.p_attempt??null,args.p_revision??null];}
    else if(name==='tb_weekly_ranked_act'){assert.deepEqual(Object.keys(args).sort(),['p_action','p_attempt','p_revision','p_week']);sql='select public.tb_weekly_ranked_act($1,$2,$3,$4) as data';values=[args.p_week,args.p_attempt,args.p_revision,args.p_action];}else throw Error('unknown');
    const data=(await db.query(sql,values)).rows[0].data;res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({data,error:null}));
   }catch(error){res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({data:null,error:{message:error.message}}));}return;
  }
  const local=path.resolve(__dirname,'..','.'+decodeURIComponent(p));const base=path.resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));const override=p==='/rpg-rework-ui.js'?ui:p==='/towerbound-stage4-6-polish.css'&&process.env.TB_RANKED_CSS?process.env.TB_RANKED_CSS:p.startsWith('/assets/')&&local.startsWith(path.resolve(__dirname,'../assets')+path.sep)&&fs.existsSync(local)?local:null;const f=override||base;if(!override&&!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:440,height:770},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1')});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundRework);
  await page.evaluate(id=>{window.TowerboundBalanceQA.createCharacter('Артур','assassin');window.TowerboundReworkUI.showMap();window.TowerboundCloud={...window.TowerboundCloud,session:{user:{id}},client:{rpc:async(name,args)=>await (await fetch('/__ranked',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,args})})).json()},signedIn:true};},id);
  await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
  const openChallenges=async()=>{const section=page.locator('.tb-challenges');if(!await section.evaluate(el=>el.open))await section.locator(':scope > summary').tap();};
  await openChallenges();const entry=page.locator('[data-action=ranked-weekly]');await entry.scrollIntoViewIfNeeded();
  await entry.tap();const modal=page.locator('#tbWeeklyRanked');await modal.waitFor();await modal.locator('[data-ranked-start]:enabled').tap();
  await modal.locator('[data-ranked-card="0"]:enabled').waitFor();
  const box=await modal.boundingBox();assert.ok(box.width<=440&&box.height<=770,'modal fits phone');
  for(const viewport of [{width:440,height:956},{width:440,height:770},{width:375,height:812}]){
   await page.setViewportSize(viewport);await page.waitForFunction(v=>innerWidth===v.width&&innerHeight===v.height,viewport);await page.waitForTimeout(100);
   const fit=await modal.evaluate(el=>{const a=el.getBoundingClientRect(),scroll=el.querySelector('.tb-ranked-scroll'),end=el.querySelector('[data-ranked-card="0"]').getBoundingClientRect();return {width:a.width,height:a.height,left:a.left,right:a.right,top:a.top,bottom:a.bottom,endTop:end.top,endBottom:end.bottom,endHeight:end.height,scroll:scroll.scrollHeight,visible:scroll.clientHeight};});
   assert.ok(fit.left>=0&&fit.right<=viewport.width+1&&fit.top>=0&&fit.bottom<=viewport.height+1,'modal inside viewport');
   assert.ok(fit.endHeight>=44&&fit.endTop>=0&&fit.endBottom<=viewport.height,'end turn remains tappable');
   const hand=await modal.locator('.tb-ranked-hand').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth,rect:el.getBoundingClientRect().toJSON()}));assert.ok(hand.scroll>hand.client,'hand can swipe horizontally');assert.ok(hand.rect.bottom<=fit.endTop+1,'entire card row fits above pinned footer');
   await modal.locator('.tb-ranked-scroll').evaluate(el=>el.scrollTop=0);
   const decoded=await modal.locator('img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{try{await img.decode()}catch(_){}return {src:img.getAttribute('src'),width:img.naturalWidth};})));
   assert.ok(decoded.every(i=>i.width>0),'all displayed actual game art decoded: '+JSON.stringify(decoded));
   if(process.env.TB_SCREENSHOT)await page.screenshot({path:process.env.TB_SCREENSHOT.replace(/\.png$/, '-'+viewport.width+'x'+viewport.height+'.png')});
  }
  await page.setViewportSize({width:440,height:770});
  const first=(await db.query('select public.tb_weekly_ranked_status() as data')).rows[0].data;
  const before=await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state));
  const card=modal.locator('[data-ranked-card]:not([data-ranked-card="0"]):enabled').last();await card.scrollIntoViewIfNeeded();await card.tap();await page.waitForFunction(()=>!!document.querySelector('#tbWeeklyRanked [data-ranked-card="0"]:enabled'));
  const current=(await db.query('select public.tb_weekly_ranked_status() as data')).rows[0].data;assert.equal(current.state.revision,1);
  await modal.locator('[data-ranked-close]').click();await openChallenges();await entry.click();await modal.locator('[data-ranked-card="0"]:enabled').waitFor();assert.equal((await db.query('select public.tb_weekly_ranked_status() as data')).rows[0].data.state.revision,1);
  assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state)),before,'main hero untouched');
  await modal.locator('[data-ranked-restart]').click();await modal.locator('[data-ranked-restart-cancel]').click();assert.equal((await db.query('select public.tb_weekly_ranked_status() as data')).rows[0].data.state.revision,1);
  await modal.locator('[data-ranked-restart]').click();await modal.locator('[data-ranked-restart-confirm]').click();await modal.locator('[data-ranked-card="0"]:enabled').waitFor();
  const restarted=(await db.query('select public.tb_weekly_ranked_status() as data')).rows[0].data;assert.equal(restarted.attempt,2);assert.deepEqual(restarted.state,first.state);
  await modal.locator('[data-ranked-close]').tap();
  await openChallenges();const puzzle=page.locator('[data-action=tactical-puzzle-1]');
  await puzzle.scrollIntoViewIfNeeded();await puzzle.tap();
  await page.waitForFunction(()=>window.TowerboundReworkUI.isTraining());
  for(const name of ['Отравленный клинок','Кровопускание','Точный выстрел']){
   const card=page.locator('#cardHand [data-card-play]:enabled').filter({hasText:name}).first();
   await card.waitFor();await card.scrollIntoViewIfNeeded();await card.tap();
   await page.waitForTimeout(700);
  }
  const outcome=page.locator('#tbTacticalResult');await outcome.waitFor({timeout:15000});
  assert.ok((await outcome.textContent()).includes('Головоломка решена'));assert.equal(await page.evaluate(()=>window.TowerboundReworkUI.isTraining()),false);
  if(process.env.TB_SCREENSHOT)await page.screenshot({path:process.env.TB_SCREENSHOT.replace(/\.png$/,'-puzzle-result.png')});
  await outcome.locator('[data-tactical-result-retry]').tap();await page.waitForFunction(()=>window.TowerboundReworkUI.isTraining());await page.locator('[data-action=training-exit]').tap();
  await page.waitForFunction(()=>!window.TowerboundReworkUI.isTraining());assert.equal(await page.evaluate(()=>JSON.stringify(window.TowerboundRework.state)),before,'local puzzle/retry leaves hero unchanged');
  assert.ok(calls.some(x=>x.name==='tb_weekly_ranked_act'));assert.equal(errors.length,0,errors.join('\n'));
  console.log('Local Chromium mobile: three viewport/touch/art decode, actual entry, RPC start/card, resume, confirmation/restart, main state untouched PASS');
 }finally{await browser?.close();server.close();await db.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
