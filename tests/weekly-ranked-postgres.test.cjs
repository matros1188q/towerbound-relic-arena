'use strict';
// Local PostgreSQL WASM test. npm install --prefix /tmp/tb-weekly-pg @electric-sql/pglite@0.6.4
// PGLITE_PATH=/tmp/tb-weekly-pg/node_modules/@electric-sql/pglite node tests/weekly-ranked-postgres.test.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const {PGlite}=await import(path.join(process.env.PGLITE_PATH||'/tmp/tb-weekly-pg/node_modules/@electric-sql/pglite','dist/index.js'));
 const db=new PGlite();
 const A='00000000-0000-0000-0000-000000000001',B='00000000-0000-0000-0000-000000000002';
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${A}'),('${B}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 const migration=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_weekly_ranked_tournament.sql'));
 await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',migration),'utf8'));
 const hardening=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_weekly_ranked_seed_datestyle.sql'));if(hardening)await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',hardening),'utf8'));
 // The pure replay must not depend on database DateStyle settings.
 const replaySql="select tb_weekly_private.replay(date '2026-12-21','[]'::jsonb) as data";
 const iso=(await db.query(replaySql)).rows[0].data;await db.exec("set datestyle to 'German, DMY'");
 const german=(await db.query(replaySql)).rows[0].data;assert.deepEqual(german,iso);await db.exec("set datestyle to 'ISO, MDY'");
 const auth=async id=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');};
 const rpc=async(name,args=[])=> (await db.query('select public.tb_weekly_ranked_'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as data',args)).rows[0].data;
 await db.exec('set role anon');await assert.rejects(rpc('status'),/permission denied/);
 await auth('');await assert.rejects(rpc('status'),/AUTH_REQUIRED/);
 await auth(A);let a=await rpc('start',[false]);assert.equal(a.attempt,1);assert.equal(a.state.revision,0);assert.equal(a.state.round,1);assert.equal(a.state.energy,3);assert.equal(a.state.hand.length,5);const first=a.state;
 await assert.rejects(db.query('select * from tb_weekly_private.attempts'),/permission denied/);
 await assert.rejects(db.query('update tb_weekly_private.attempts set best_score=1100'),/permission denied/);
 await assert.rejects(db.query("select tb_weekly_private.replay('2026-12-21','[]')"),/permission denied/);
 await auth(B);let b=await rpc('start',[false]);assert.deepEqual(b.state,first,'both accounts receive exact same encounter');
 await auth(A);let outside=[1,2,3,4,5,6,7,8,9,10,11,12].find(i=>!a.state.hand.some(x=>x.i===i));
 await assert.rejects(rpc('act',[a.week,a.attempt,0,outside]),/CARD_NOT_IN_HAND/);
 await assert.rejects(rpc('act',['2020-01-06',a.attempt,0,0]),/WEEK_CHANGED/);
 const action=async (state,i)=>rpc('act',[state.week,state.attempt,state.state.revision,i]);
 let free=a.state.hand.find(c=>c.cost===0);
 a=await action(a,free?free.i:0);
 assert.equal(a.state.revision,1);
 await assert.rejects(rpc('act',[a.week,a.attempt,0,0]),/STALE_ACTION/);
 await auth(B);assert.deepEqual((await rpc('status')).state,first,'B state unaffected');
 await auth(A);assert.deepEqual((await rpc('status')).state,a.state,'resume after disconnect');
 a=await rpc('start',[true,a.attempt,a.state.revision]);assert.equal(a.attempt,2);assert.deepEqual(a.state,first);
 // Play real legal cards through authenticated RPC only; preserve exact trace for B.
 const trace=[];
 const choose=s=>{const free=s.hand.find(x=>x.cost===0),attack=s.hand.find(x=>x.id==='assassin_poison_blade'&&x.cost<=s.energy)||s.hand.find(x=>['assassin_bleed','precise_shot','strike'].includes(x.id)&&x.cost<=s.energy);return (free||attack||s.hand.find(x=>x.cost<=s.energy))?.i||0;};
 while(a.state.outcome==='active'){assert.ok(trace.length<64);const move=choose(a.state);trace.push(move);a=await action(a,move);}
 console.log('A actual outcome',a.state.outcome,a.state.round,a.state.playerHp,a.state.score,trace);
 assert.equal(a.state.outcome,'win');assert.equal(a.best,a.state.score);assert.equal(a.rank,1);assert.equal(a.board.length,1);assert.equal(a.board[0].own,true);assert.ok(!JSON.stringify(a.board).includes(A));
 await assert.rejects(action(a,0),/INVALID_ACTION/);
 await auth(B);for(const move of trace)b=await action(b,move);
 assert.deepEqual(b.state,a.state,'identical trace gives exact same server state and score');assert.equal(b.board.length,2);assert.equal(b.rank,2);assert.equal(b.board[0].own,false);assert.equal(b.board[1].own,true);
 assert.equal(b.best,a.best);
 b=await rpc('start',[true,b.attempt,b.state.revision]);const preserved=b.best;while(b.state.outcome==='active')b=await action(b,0);
 assert.ok(['loss','timeout'].includes(b.state.outcome));assert.equal(b.best,preserved,'failure cannot overwrite best');
 // Sample an entire year using only the pure trusted replay, legal moves.
 await db.exec('reset role');
 const diverse=await db.query(`with recursive games(w,trace,state) as (
 select d::date,'[]'::jsonb,tb_weekly_private.replay(d::date,'[]'::jsonb) from generate_series(date '2026-01-05',date '2026-12-28',interval '7 days') d
 union all select w,trace||jsonb_build_array(move.i),tb_weekly_private.replay(w,trace||jsonb_build_array(move.i)) from games
 cross join lateral (select coalesce((select (card->>'i')::int from jsonb_array_elements(state->'hand') card
 where (card->>'cost')::int<=(state->>'energy')::int order by case when card->>'cost'='0' then 0 when card->>'id'='assassin_poison_blade' then 1 when card->>'id' in ('assassin_bleed','precise_shot','strike') then 2 else 3 end limit 1),0) as i) move
 where state->>'outcome'='active' and jsonb_array_length(trace)<64
 )select state->>'outcome' as outcome,count(*)::int from games where state->>'outcome'<>'active' group by 1`);
 console.log('52-week legal greedy play outcomes:',diverse.rows);assert.equal(diverse.rows.reduce((n,r)=>n+r.count,0),52);assert.ok(diverse.rows.find(r=>r.outcome==='win')?.count>=48);
 if(hardening)await assert.rejects(db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',hardening),'utf8')),/RANKED_RULESET_ALREADY_IN_USE/);
 console.log('Local PostgreSQL: authenticated, direct DML denied, deterministic fair replay, forged/stale/cross-week invalid, rank and privacy, restart/resume tested PASS.');
 await db.close();
})().catch(err=>{console.error(err);process.exitCode=1;});
