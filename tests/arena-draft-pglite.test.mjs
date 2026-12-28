import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');const {PGlite}=await import(process.env.TB_PGLITE_MODULE?pathToFileURL(process.env.TB_PGLITE_MODULE).href:'@electric-sql/pglite');
const db=new PGlite();await db.waitReady;
try{
 for(const f of ['tests/arena-ranked-postgres.sql','supabase/migrations/20261225161600_arena_tournament_v1.sql','supabase/migrations/20261226111500_arena_ranked_seasons.sql','tests/arena-ranked-postgres-assertions.sql'])await db.exec(fs.readFileSync(path.join(root,f),'utf8'));
 const prior=(await db.query('select * from public.arena_tournament_runs_v1 order by owner')).rows;
 await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261228120001_arena_draft_runs.sql'),'utf8'));
 assert.deepEqual((await db.query('select * from public.arena_tournament_runs_v1 order by owner')).rows,prior,'migration never rewrites live preexisting rows');
 await db.exec("update public.arena_tournament_runs_v1 set status='draft' where character_id='legacy'");
 const pair=await db.query("select public.arena_tournament_pair_v1('00000000-0000-0000-0000-000000000003',null,0,null,'00000000-0000-0000-0000-000000000099','{}') as paired");
 assert.equal(pair.rows[0].paired,false,'draft cannot enter pairing before explicit queue');
 await assert.rejects(db.exec("update public.arena_tournament_runs_v1 set status='invented' where character_id='legacy'"),/check constraint/i);
 const access=await db.query("select has_table_privilege('authenticated','public.arena_tournament_runs_v1','SELECT') as auth_read,has_table_privilege('anon','public.arena_tournament_runs_v1','UPDATE') as anon_write,has_table_privilege('service_role','public.arena_tournament_runs_v1','UPDATE') as service_write");
 assert.deepEqual(access.rows,[{auth_read:false,anon_write:false,service_write:true}]);
 console.log('PASS draft status migration preserves existing runs and private service-role permissions; atomic pairing rejects draft');
}finally{await db.close();}
