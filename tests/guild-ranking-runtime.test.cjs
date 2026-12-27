'use strict';
// Local PostgreSQL + production social DOM and RPC client. Disposable fixture only.
// npm install --prefix /tmp/tb-guild-rank-deps @electric-sql/pglite@0.6.4 linkedom@0.18.12
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),deps=process.env.TB_GUILD_RANK_DEPS||'/tmp/tb-guild-rank-deps/node_modules';
const file=name=>fs.readFileSync(path.join(root,name),'utf8');
(async()=>{
 const {PGlite}=await import(path.join(deps,'@electric-sql/pglite/dist/index.js'));
 const {parseHTML}=require(path.join(deps,'linkedom'));
 const db=new PGlite(),id='61000000-0000-0000-0000-000000000001',id2='61000000-0000-0000-0000-000000000002',outsider='61000000-0000-0000-0000-000000000003';
 await db.waitReady;
 try{
  // Exactly the rank query's columns from the live schema, plus deliberately
  // private columns. No player_saves or private account fields are required.
  await db.exec(`
   create role anon;create role authenticated;create schema auth;
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;
   create table public.tb_guilds(id uuid primary key,name text not null,tag text not null,leader_user_id uuid,created_at timestamptz not null,is_open bool not null);
   create table public.tb_guild_members(id bigint generated always as identity primary key,guild_id uuid,user_id uuid,role text,nickname text,class_id text,level integer,joined_at timestamptz,left_at timestamptz,last_seen_at timestamptz);
   create table public.tb_guild_boss_weeks(guild_id uuid,week_start date,max_hp bigint,hp bigint,killed bool,primary key(guild_id,week_start));
   create table public.tb_guild_class_tasks(week_start date,user_id uuid,guild_id uuid,hero_id text,completed_at timestamptz);
   alter table public.tb_guilds enable row level security;alter table public.tb_guild_members enable row level security;alter table public.tb_guild_boss_weeks enable row level security;alter table public.tb_guild_class_tasks enable row level security;
   create function public.tb_guild_week_start(p_at timestamptz default now()) returns date language sql stable as $$select date_trunc('week',(p_at at time zone 'Europe/Berlin'))::date$$;
   insert into public.tb_guilds values
   ('61000000-0000-0000-0000-000000000010','Вторая','TWO','${id2}','2026-01-02',true),
   ('61000000-0000-0000-0000-000000000020','Первая <&>','ONE','${id}','2026-01-03',true),
   ('61000000-0000-0000-0000-000000000030','Третья','THR',null,'2026-01-01',true),
   ('61000000-0000-0000-0000-000000000040','Закрытая SECRET','SECRET',null,'2026-01-01',false),
   ('61000000-0000-0000-0000-000000000050','Пустая','EMP',null,'2026-01-01',true);
   insert into public.tb_guild_members(guild_id,user_id,nickname,left_at) values
   ('61000000-0000-0000-0000-000000000010','${id2}','PRIVATE-NICK-2',null),
   ('61000000-0000-0000-0000-000000000020','${id}','PRIVATE-NICK-1',null),
   ('61000000-0000-0000-0000-000000000020','61000000-0000-0000-0000-000000000004','PRIVATE-LEFT',now()),
   ('61000000-0000-0000-0000-000000000030','61000000-0000-0000-0000-000000000005','PRIVATE-NICK-3',null),
   ('61000000-0000-0000-0000-000000000040','61000000-0000-0000-0000-000000000006','PRIVATE-NICK-4',null);
   insert into public.tb_guild_boss_weeks values
   ('61000000-0000-0000-0000-000000000010',public.tb_guild_week_start(),50000000,25000000,false),
   ('61000000-0000-0000-0000-000000000020',public.tb_guild_week_start(),10000000,5000000,false),
   ('61000000-0000-0000-0000-000000000030',public.tb_guild_week_start()-7,10000000,0,true),
   ('61000000-0000-0000-0000-000000000040',public.tb_guild_week_start(),50000000,0,true);
   insert into public.tb_guild_class_tasks values
   (public.tb_guild_week_start(),'${id}','61000000-0000-0000-0000-000000000020','PRIVATE-HERO',now()),
   (public.tb_guild_week_start(),'${id2}','61000000-0000-0000-0000-000000000010','PRIVATE-HERO2',null),
   (public.tb_guild_week_start()-7,'${id2}','61000000-0000-0000-0000-000000000010','PRIVATE-OLD',now());
  `);
  const migration=fs.readdirSync(path.join(root,'supabase/migrations')).find(x=>x.endsWith('_guild_ranking.sql'));
  assert.ok(migration,'guild ranking migration is missing');
  await db.exec(file('supabase/migrations/'+migration));
  // Private tables remain inaccessible, anonymous RPC is not executable, and
  // the public API is a narrow invoker wrapper around an auth-gated helper.
  const permissions=(await db.query(`select has_function_privilege('anon','public.tb_guild_rank_status()','execute') anon_exec,
       has_function_privilege('authenticated','public.tb_guild_rank_status()','execute') auth_exec,
       has_table_privilege('authenticated','public.tb_guild_members','select') member_read,
       has_table_privilege('authenticated','public.tb_guild_boss_weeks','select') raid_read`)).rows[0];
  assert.deepEqual(permissions,{anon_exec:false,auth_exec:true,member_read:false,raid_read:false});
  await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','',false)");
  await assert.rejects(db.query('select public.tb_guild_rank_status()'),/AUTH_REQUIRED/);
  const own=async user=>{await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);return (await db.query('select public.tb_guild_rank_status() as data')).rows[0].data;};
  const first=await own(id);
  assert.equal(first.verification,'guild_week_receipts_not_anticheat');
  assert.equal(first.total,3);
  assert.deepEqual(first.rows.map(r=>[r.rank,r.name,r.progressBps,r.completedTasks,r.members,r.isMine]),[[1,'Первая <&>',5000,1,1,true],[2,'Вторая',5000,0,1,false],[3,'Третья',0,0,1,false]]);
  assert.equal(first.mine.rank,1);
  assert.ok(!/PRIVATE|SECRET|61000000/.test(JSON.stringify(first)),'no member ids, closed guild or private fields');
  assert.equal((await own(id2)).mine.rank,2);
  assert.equal((await own(outsider)).mine,null);
  // Real production client + DOM action dispatch, RPC transport connected to
  // exact candidate SQL, not synthetic response rows.
  const {window,document,Event}=parseHTML('<html><head></head><body></body></html>');
  const hero={id:'hero',classId:'assassin',name:'Тестовый герой',level:35,silver:100,xp:0};
  const engine={state:{characters:[hero],activeCharacterId:'hero',account:{diamonds:0}},requiredXp:()=>100,combatPower:()=>1000,balance:{xp_curve:{max_level:100}}};
  let owner=id,mode='ok',calls=[],release;
  const client={auth:{onAuthStateChange:()=>({})},from:()=>{const q={select:()=>q,order:()=>q,limit:async()=>({data:[],error:null})};return q;},rpc:async(name,args)=>{
   calls.push(name);assert.equal(name,'tb_guild_rank_status');assert.equal(args,undefined,'read-only no user-selected metric');
   const requestOwner=owner;
   if(mode==='error')return {data:null,error:{code:'PGRST202'}};
   if(mode==='pending')await new Promise(r=>release=r);
   return {data:await own(requestOwner),error:null};
  }};
  window.TowerboundCloud={client,session:{user:{id}},savesReady:true};
  window.TowerboundUtils={clamp:(n,a,b)=>Math.max(a,Math.min(b,n))};
  window.TowerboundReworkReady=Promise.resolve(engine);window.TowerboundRework=engine;
  const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  const ctx=vm.createContext({window,document,localStorage:storage,location:{hash:''},console,setTimeout:()=>0,clearTimeout:()=>{},alert:m=>{throw Error(m)}});
  vm.runInContext(file('towerbound-online.js'),ctx);vm.runInContext(file('social-endgame.js'),ctx);
  const wait=async(test)=>{for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,5));}throw Error('DOM timeout');};
  const panel=()=>document.querySelector('#socPanel');
  const tap=selector=>{const el=panel().querySelector(selector);assert.ok(el,selector);assert.ok(!el.hasAttribute('disabled'),selector+' enabled');el.dispatchEvent(new Event('click',{bubbles:true}));};
  await Promise.resolve();window.TowerboundSocial.open();tap('[data-soc="open-rating"]');tap('[data-soc="rating-tab"][data-tab="guild"]');
  await wait(()=>panel()?.querySelector('.tb-guild-rank-row'));
  assert.equal(panel().querySelectorAll('.tb-guild-rank-row').length,3);assert.ok(panel().textContent.includes('Первая <&>'));assert.equal(panel().querySelector('.tb-guild-rank-row.is-me strong').textContent,'Первая <&>');
  assert.ok(!panel().innerHTML.includes('Рейтинг гильдий скоро появится'));
  tap('[data-soc="home"]');tap('[data-soc="open-rating"]');await wait(()=>calls.length>=2&&panel().querySelector('.tb-guild-rank-row'));
  mode='error';tap('[data-soc="guild-rank-refresh"]');await wait(()=>panel().querySelector('.tb-rank-state-error'));assert.ok(!panel().querySelector('.tb-guild-rank-row'),'error must not show stale data');
  mode='ok';tap('.tb-rank-state-error [data-soc="guild-rank-refresh"]');await wait(()=>panel().querySelector('.tb-guild-rank-row'));
  mode='pending';tap('[data-soc="guild-rank-refresh"]');await wait(()=>panel().querySelector('.tb-rank-state-loading')&&release);
  owner=id2;window.TowerboundCloud.session={user:{id:id2}};window.dispatchEvent(new Event('towerbound-auth-change'));
  mode='ok';release();await wait(()=>panel()?.querySelector('.tb-guild-rank-row.is-me strong')?.textContent==='Вторая');
  owner=outsider;window.TowerboundCloud.session={user:{id:outsider}};window.dispatchEvent(new Event('towerbound-auth-change'));
  await wait(()=>panel()?.querySelector('.tb-guild-rank-row')&&!panel().querySelector('.tb-guild-rank-row.is-me'));
  // An empty leaderboard must have a real empty state (not fake guilds).
  await db.exec('reset role;update public.tb_guilds set is_open=false;set role authenticated');
  tap('[data-soc="guild-rank-refresh"]');await wait(()=>panel()?.querySelector('.tb-rank-state-empty'));
  assert.ok(!panel().querySelector('.tb-guild-rank-row'));
  // Deterministic equal-score ordering and own position even beyond top 100.
  await db.exec(`reset role;
    insert into public.tb_guilds(id,name,tag,created_at,is_open)
    select ('62000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'Guild '||n,'R'||n,'2026-01-01',true from generate_series(1,102) n;
    insert into public.tb_guild_members(guild_id,user_id,left_at)
    select id,case when name='Guild 102' then '${outsider}'::uuid else id end,null
      from public.tb_guilds where tag like 'R%';
    set role authenticated;`);
  const many=await own(outsider);assert.equal(many.total,102);assert.equal(many.rows.length,100);
  assert.equal(many.rows[0].name,'Guild 1');assert.equal(many.rows[99].name,'Guild 100');
  assert.equal(many.mine.rank,102);assert.ok(many.rows.every(r=>!r.isMine));
  tap('[data-soc="guild-rank-refresh"]');await wait(()=>panel()?.querySelector('.tb-guild-rank-mine-row strong')?.textContent==='Guild 102');
  assert.equal(panel().querySelectorAll('.tb-guild-rank-row').length,100);
  console.log('PASS SQL ranks/weekly boundary/ACL/member privacy + actual Community → Rating → Guild tab, reopen, retry, auth switch, empty/top100/mine.');
 }finally{await db.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
