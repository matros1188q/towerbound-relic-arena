'use strict';
// Actual dialog DOM/event handlers against an isolated PostgreSQL WASM database.
// npm install --prefix /tmp/tb-weekly-pg @electric-sql/pglite@0.6.4 linkedom@0.18.12
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const deps=process.env.TB_WEEKLY_DEPS||'/tmp/tb-weekly-pg/node_modules';
(async()=>{
 const {PGlite}=await import(path.join(deps,'@electric-sql/pglite/dist/index.js'));
 const {parseHTML}=require(path.join(deps,'linkedom'));
 const db=new PGlite(),id='00000000-0000-0000-0000-000000000001';
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${id}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 const migration=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_weekly_ranked_tournament.sql'));await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',migration),'utf8'));
 const hardening=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_weekly_ranked_seed_datestyle.sql'));if(hardening)await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',hardening),'utf8'));
 await db.exec("select set_config('request.jwt.claim.sub','"+id+"',false);set role authenticated;");
 const {document,Event}=parseHTML('<html><body></body></html>'),calls=[],notices=[];
 let owner=id,allow=true,fail=false;
 const rpc=async(name,args)=>{
   calls.push({name,args});
   if(fail)return{error:{code:'PGRST202',message:'function not available'}};
   try{
    let sql='',values=[];if(name==='tb_weekly_ranked_status')sql='select public.tb_weekly_ranked_status() as data';
    else if(name==='tb_weekly_ranked_start'){sql='select public.tb_weekly_ranked_start($1,$2,$3) as data';values=[args.p_restart,args.p_attempt??null,args.p_revision??null];}
    else if(name==='tb_weekly_ranked_act'){assert.deepEqual(Object.keys(args).sort(),['p_action','p_attempt','p_revision','p_week']);sql='select public.tb_weekly_ranked_act($1,$2,$3,$4) as data';values=[args.p_week,args.p_attempt,args.p_revision,args.p_action];}else throw Error('unknown');
    return {data:(await db.query(sql,values)).rows[0].data,error:null};
   }catch(error){return{error:{message:error.message}};}
 };
 const ui=fs.readFileSync(process.env.TB_RANKED_UI||path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
 // Execute the actual production functions, with only the surrounding game
 // and transport substituted. SQL behind each RPC is unchanged.
 const start=ui.indexOf(' function rankedWeeklyError('),end=ui.indexOf(' function tacticalMarkup()',start);
 assert.ok(start>0&&end>start);const ctx={document,window:{TowerboundCloud:{client:{rpc}}},notify:t=>notices.push(t),canStartTraining:()=>allow,actionAuthor:()=>owner,baseArt:()=>'/assets/characters/base/assassin-base.png',cardArtPath:c=>'/assets/cards/'+c.id+'.png',cardDefinition:id=>({id,rarity:'rare',type:'attack'}),displayCardType:()=> 'attack',esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
 vm.createContext(ctx);vm.runInContext(ui.slice(start,end),ctx);
 const panel=()=>document.getElementById('tbWeeklyRanked'),wait=async test=>{for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,5));}throw Error('DOM timeout');};
 const click=selector=>{const el=panel().querySelector(selector);assert.ok(el,selector);assert.ok(!el.hasAttribute('disabled'),selector+' enabled');el.dispatchEvent(new Event('click',{bubbles:true}));};
 allow=false;assert.equal(ctx.openRankedWeekly(),false);allow=true;owner='local';assert.equal(ctx.openRankedWeekly(),false);owner=id;
 fail=true;assert.equal(ctx.openRankedWeekly(),true);await wait(()=>panel()?.textContent.includes('ещё не подключён'));click('[data-ranked-close]');assert.equal(panel(),null);
 fail=false;ctx.openRankedWeekly();await wait(()=>panel()?.querySelector('[data-ranked-start]:not([disabled])'));click('[data-ranked-start]');await wait(()=>panel()?.querySelector('[data-ranked-card="0"]:not([disabled])'));
 assert.ok(panel().textContent.includes('45 / 45'));assert.ok(panel().querySelector('img[src*="/assets/cards/"]'));
 const first=panel().querySelector('[data-ranked-card]:not([data-ranked-card="0"]):not([disabled])');assert.ok(first);click('[data-ranked-card="'+first.getAttribute('data-ranked-card')+'"]');
 await wait(()=>panel()?.querySelector('[data-ranked-card="0"]:not([disabled])'));const status=() => rpc('tb_weekly_ranked_status',{});
 assert.equal((await status()).data.state.revision,1);
 click('[data-ranked-close]');ctx.openRankedWeekly();await wait(()=>panel()?.querySelector('[data-ranked-card="0"]:not([disabled])'));assert.equal((await status()).data.state.revision,1);
 click('[data-ranked-restart]');assert.ok(panel().querySelector('[data-ranked-restart-confirm]'));click('[data-ranked-restart-cancel]');assert.equal((await status()).data.state.revision,1);
 click('[data-ranked-restart]');click('[data-ranked-restart-confirm]');await wait(()=>panel()?.querySelector('[data-ranked-card="0"]:not([disabled])'));assert.equal((await status()).data.attempt,2);assert.equal((await status()).data.state.revision,0);
 // A changed account cannot reuse the opened opponent's state.
 owner='different';click('[data-ranked-card="0"]');assert.equal(panel(),null);assert.equal((await status()).data.state.revision,0);
 console.log('Ranked dialog DOM, actual RPC start/card/resume/restart/missing backend/account-switch test PASS.');
 await db.close();
})().catch(err=>{console.error(err);process.exitCode=1;});
