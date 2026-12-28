import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.TB_PGLITE_MODULE?pathToFileURL(process.env.TB_PGLITE_MODULE).href:'@electric-sql/pglite');
const db=new PGlite(),root=path.resolve(import.meta.dirname,'..');await db.waitReady;
const A='a0000000-0000-4000-8000-000000000001',B='a0000000-0000-4000-8000-000000000002';
const q=(sql,args=[])=>db.query(sql,args),as=async user=>{await db.exec('reset role');await q("select set_config('request.jwt.claim.sub',$1,false)",[user]);await db.exec('set role authenticated');};
const encode=state=>({keys:{'tb-rpg-v2':JSON.stringify(state),'qa-extra':'unchanged'}});
const hero=(id,silver)=>({id,classId:'assassin',silver,gear:[],bag:[],stats:{},run:{stage:null}});
const write=async(state,revision)=>Number((await q('select * from public.save_player_game($1,$2)',[encode(state),revision])).rows[0].revision);
const read=async()=>{const r=(await q('select user_id,revision,save_data from public.player_saves')).rows;assert.equal(r.length,1,'authenticated user reads only own save');return {user:r[0].user_id,revision:Number(r[0].revision),doc:r[0].save_data};};
try{
 await db.exec("create role anon nologin;create role authenticated nologin;create role service_role nologin;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;");
 const files=['202611090001_cloud_saves.sql','202611240004_durable_player_save_history.sql','202612060001_player_save_history_all_mutations.sql','20261228060349_save_conflict_http409_stop_transaction_retry.sql','20261225133518_weekly_ranked_tournament.sql','20261225134038_weekly_ranked_seed_datestyle.sql','20261228130000_inventory_undo.sql','20261228131500_player_market.sql'];
 for(const f of files)await db.exec(fs.readFileSync(path.join(root,'supabase/migrations',f),'utf8'));
 await q('insert into auth.users values($1),($2)',[A,B]);
 const local={activeCharacterId:'first',account:{diamonds:10},stash:[],characters:[hero('first',100),hero('second',4242)]};
 const other={activeCharacterId:'third',account:{diamonds:20},stash:[],characters:[hero('third',300)]};
 await as(A);assert.equal(await write(local,0),1);const tab1=await read();assert.equal(tab1.user,A);
 await as(B);assert.equal(await write(other,0),1);const buyer=await read();assert.equal(buyer.user,B);
 await as(A);const switched=structuredClone(local);switched.activeCharacterId='second';switched.characters[1].silver=4300;assert.equal(await write(switched,tab1.revision),2);
 const current=await read();assert.deepEqual(current.doc,encode(switched));assert.equal(current.revision,2);
 // A stale tab can neither restore the previously active hero nor erase another hero's progress.
 const stale=structuredClone(local);stale.characters[0].silver=9999;
 for(let retry=0;retry<2;retry++){await assert.rejects(()=>write(stale,tab1.revision),e=>e.code==='PT409'&&/SAVE_CONFLICT/.test(e.message));assert.deepEqual(await read(),current);}
 await assert.rejects(()=>write({...switched,characters:[]},2),/EMPTY_SAVE_GUARD/);assert.deepEqual(await read(),current);
 await as(B);assert.deepEqual(await read(),buyer);await as(A);assert.deepEqual(await read(),current);
 await db.exec('reset role');const history=(await q('select revision,save_data from public.player_save_history where user_id=$1 order by revision',[A])).rows;
 assert.deepEqual(history.map(x=>Number(x.revision)),[1,2]);assert.deepEqual(history[0].save_data,encode(local));assert.deepEqual(history[1].save_data,encode(switched));
 console.log('PASS real PGlite v1876 save: hero switch revision 1→2, duplicate stale PT409, empty overwrite rejected, exact unchanged second account and both history revisions');
}finally{await db.close();}
