'use strict';
// Local PostgreSQL WASM. Authenticate each request through the real RPC.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const {PGlite}=await import(path.join(process.env.PGLITE_PATH||'/tmp/tb-weekly-pg/node_modules/@electric-sql/pglite','dist/index.js'));
 const db=new PGlite();
 const A='00000000-0000-0000-0000-000000000001',B='00000000-0000-0000-0000-000000000002',C='00000000-0000-0000-0000-000000000003',G='10000000-0000-0000-0000-000000000001',H='10000000-0000-0000-0000-000000000002';
 const root=path.resolve(__dirname,'..'),file=f=>fs.readFileSync(path.join(root,'supabase/migrations',f),'utf8');
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${A}'),('${B}'),('${C}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create table public.player_saves(user_id uuid primary key, save_data jsonb,revision bigint);
 create table public.tb_guilds(id uuid primary key,name text,tag text,is_open boolean);
 create table public.tb_guild_members(id bigint primary key,user_id uuid,guild_id uuid,character_id text,left_at timestamptz);
 insert into public.tb_guilds values('${G}','Клан <&>','G',true),('${H}','Орден','H',false);
 insert into public.tb_guild_members values(1,'${A}','${G}','a-hero',null),(2,'${A}','${H}','a-second',null),(3,'${B}','${H}','b-hero',null);`);
 // Use exact hero-scoped helper from the production membership migration.
 const helper=file('20261228020416_guild_membership_by_character.sql').match(/create or replace function public.tb_current_guild_hero\(\)[\s\S]+?revoke all on function public.tb_current_guild_hero\(\) from public,anon,authenticated;/)[0];
 await db.exec(helper);
 await db.exec(file('20261225133518_weekly_ranked_tournament.sql'));
 await db.exec(file('20261225134038_weekly_ranked_seed_datestyle.sql'));
 await db.exec(file('20261228130500_guild_league_and_season_vote.sql'));
 const admin=()=>db.exec('reset role');
 const save=async(id,hero,levels)=>{await admin();const chars=Object.entries(levels).map(([hid,highestEver])=>({id:hid,classId:'assassin',progress:{highestEver}}));await db.query("insert into public.player_saves values($1,$2,1) on conflict(user_id) do update set save_data=excluded.save_data,revision=player_saves.revision+1",[id,{keys:{'tb-rpg-v2':JSON.stringify({activeCharacterId:hero,characters:chars})}}]);};
 await save(A,'a-hero',{'a-hero':10,'a-second':20});await save(B,'b-hero',{'b-hero':20});await save(C,'c-hero',{'c-hero':1});
 const auth=async id=>{await admin();await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');};
 const rpc=async(name,...args)=>(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as data',args)).rows[0].data;
 const league='tb_guild_league_status',enroll='tb_guild_league_enroll',poll='tb_season_vote_status',vote='tb_season_vote',start='tb_weekly_ranked_start',act='tb_weekly_ranked_act';
 await db.exec('set role anon');await assert.rejects(rpc(league,'a-hero'),/permission denied/);await assert.rejects(rpc(poll),/permission denied/);
 await auth('');await assert.rejects(rpc(league,'a-hero'),/AUTH_REQUIRED/);await assert.rejects(rpc(poll),/AUTH_REQUIRED/);
 await auth(A);let l=await rpc(league,'a-hero');assert.equal(l.canEnroll,true);assert.deepEqual(l.rows,[]);const w=l.weekStart;
 await assert.rejects(rpc(enroll,'a-second',w),/GUILD_HERO_SYNC/);
 await assert.rejects(rpc(enroll,'a-hero','2026-01-05'),/LEAGUE_WEEK_CHANGED/);
 await assert.rejects(db.query('select * from tb_league_private.entries'),/permission denied/);
 await assert.rejects(db.query("insert into tb_league_private.entries default values"),/permission denied/);
 await assert.rejects(db.query('select tb_league_private.poll_tally(700)'),/permission denied/);
 // Starting before enrollment must not count, even if a real win.
 let a=await rpc(start,false);
 assert.equal((await rpc(enroll,'a-hero',w)).enrolled,true);
 const choose=s=>{const free=s.hand.find(x=>x.cost===0),attack=s.hand.find(x=>x.id==='assassin_poison_blade'&&x.cost<=s.energy)||s.hand.find(x=>['assassin_bleed','precise_shot','strike'].includes(x.id)&&x.cost<=s.energy);return (free||attack||s.hand.find(x=>x.cost<=s.energy))?.i||0;};
 const play=async s=>{while(s.state.outcome==='active'){s=await rpc(act,s.week,s.attempt,s.state.revision,choose(s.state));}assert.equal(s.state.outcome,'win');return s;};
 a=await play(a);assert.deepEqual((await rpc(league,'a-hero')).rows,[],'old attempt not credited');
 a=await rpc(start,true,a.attempt,a.state.revision);a=await play(a);
 l=await rpc(league,'a-hero');assert.equal(l.myScore,a.state.score);assert.equal(l.rows.length,1);assert.equal(l.rows[0].points,a.state.score);assert.equal(l.rows[0].players,1);assert.equal(l.rows[0].isMine,true);
 assert.ok(!JSON.stringify(l).includes(A)&&!JSON.stringify(l).includes('a-hero')&&!JSON.stringify(l).includes(G));
 const prev=l.myScore;assert.equal((await rpc(enroll,'a-hero',w)).myScore,prev,'idempotent enrollment');
 await assert.rejects(rpc(act,a.week,a.attempt,a.state.revision-1,0),/STALE_ACTION/);
 a=await rpc(start,true,a.attempt,a.state.revision);a=await play(a);assert.equal((await rpc(league,'a-hero')).myScore,prev,'no farming by replay');
 // Account can't move points to a different character/guild.
 await save(A,'a-second',{'a-hero':10,'a-second':20});await auth(A);l=await rpc(league,'a-second');assert.equal(l.lockedElsewhere,true);assert.equal(l.myScore,null);await assert.rejects(rpc(enroll,'a-second',w),/LEAGUE_ALREADY_BOUND/);
 await auth(B);let b=await rpc(enroll,'b-hero',w);assert.equal(b.enrolled,true);assert.equal(b.myScore,null);b=await play(await rpc(start,false));l=await rpc(league,'b-hero');assert.deepEqual(l.rows.map(r=>r.rank),[1,1],'identical scores share place');assert.equal(l.rows.filter(r=>r.isMine).length,1);assert.equal(l.rows[0].points,l.rows[1].points);
 await auth(C);assert.equal((await rpc(league,'c-hero')).canEnroll,false);await assert.rejects(rpc(enroll,'c-hero',w),/NOT_IN_GUILD/);
 const p=await rpc(poll);assert.equal(p.eligible,false);assert.equal(p.current.total,0);await assert.rejects(rpc(vote,p.seasonId,'swift_enemies'),/POLL_NOT_ELIGIBLE/);
 await auth(A);let v=await rpc(poll);assert.equal(v.eligible,true);assert.equal(v.application,'next_season');assert.equal(v.previous.total,0);
 await assert.rejects(rpc(vote,v.seasonId-1,'swift_enemies'),/POLL_CLOSED/);await assert.rejects(rpc(vote,v.seasonId,'unknown'),/INVALID_CHOICE/);
 v=await rpc(vote,v.seasonId,'swift_enemies');assert.equal(v.myVote,'swift_enemies');assert.equal(v.current.total,1);assert.equal(v.current.leaders[0],'swift_enemies');
 await assert.rejects(rpc(vote,v.seasonId,'double_elites'),/ALREADY_VOTED/);
 await auth(B);v=await rpc(vote,v.seasonId,'double_elites');assert.equal(v.current.total,2);assert.equal(v.current.leaders.length,2);assert.ok(!JSON.stringify(v).includes(B));
 await assert.rejects(db.query('select * from tb_league_private.season_votes'),/permission denied/);
 // A bound account that leaves the guild cannot register somewhere else
 // or earn further points. Fixture D performs a genuine replay after leaving.
 const D='00000000-0000-0000-0000-000000000004';
 await admin();await db.query('insert into auth.users values($1)',[D]);await save(D,'d-hero',{'d-hero':10});
 await db.query('insert into public.tb_guild_members values(4,$1,$2,$3,null)',[D,G,'d-hero']);await auth(D);
 await rpc(enroll,'d-hero',w);let d=await rpc(start,false);
 await admin();await db.query('update public.tb_guild_members set left_at=clock_timestamp() where id=4');
 await db.query('insert into public.tb_guild_members values(5,$1,$2,$3,null)',[D,H,'d-hero']);
 await auth(D);await assert.rejects(rpc(enroll,'d-hero',w),/LEAGUE_ALREADY_BOUND/);d=await play(d);assert.equal((await rpc(league,'d-hero')).myScore,null);
 // Past-week standings use the best 10 scores, independent of extra members.
 // These are admin-only synthetic receipt fixtures, never client-supplied.
 await admin();await db.exec(`insert into auth.users select ('20000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid from generate_series(1,11)i;
 insert into tb_league_private.entries(week,user_id,guild_id,membership_id,character_id,guild_name,guild_tag,enrolled_at,score,scored_at)
 select tb_weekly_private.week()-7,('20000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid,'${G}',100+i,'test-old','Клан','G',clock_timestamp()-interval '10 days',500+i,clock_timestamp()-interval '9 days' from generate_series(1,11)i;`);
 await auth(A);l=await rpc(league,'a-second');assert.equal(l.previous[0].players,10);assert.equal(l.previous[0].points,5000+65,'eleventh lowest receipt excluded');
 // Once closed, published aggregate does not change even if administrative
 // cleanup/deletion changes raw old vote rows.
 await admin();await db.query("insert into tb_league_private.season_votes(season_id,user_id,choice) values($1,$2,'swift_enemies')",[v.seasonId-1,D]);await auth(D);
 assert.equal((await rpc(poll)).previous.total,0,'closed aggregate remains unchanged');
 await auth(A);assert.equal((await rpc('tb_season_modifier_status')).selectedChoice,null);
 // Simulate the UTC season boundary in this isolated test only.
 await admin();await db.exec(`create or replace function tb_league_private.season_id() returns bigint language sql volatile set search_path='' as $$select ${v.seasonId}::bigint$$;`);
 await auth(A);const elected=await rpc('tb_season_modifier_status');assert.equal(elected.seasonId,v.seasonId);assert.equal(elected.selectedChoice,'swift_enemies');assert.equal(elected.source,'closed_season_poll');
 const newPoll=await rpc(poll);assert.equal(newPoll.seasonId,v.seasonId+1);assert.equal(newPoll.previous.selectedChoice,'swift_enemies');assert.equal(newPoll.previous.total,2);
 await assert.rejects(rpc(vote,v.seasonId,'swift_enemies'),/POLL_CLOSED/);
 await admin();let result=await db.query("select score from tb_league_private.entries where user_id=$1",[A]);assert.equal(result.rows[0].score,prev);
 await db.close();console.log('Real weekly puzzle replay, idempotent and bound guild enrollment, per-account vote, auth and privacy: PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
