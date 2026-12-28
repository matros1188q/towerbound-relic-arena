'use strict';
// Disposable local PostgreSQL WASM. No production connection.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const {PGlite}=await import(path.join(process.env.PGLITE_PATH||'/workspace/scratch/2e126b864e1c/tb-audit50-state/runtime/deps/node_modules/@electric-sql/pglite','dist/index.js'));
 const db=new PGlite(),A='00000000-0000-0000-0000-000000000001',B='00000000-0000-0000-0000-000000000002',id=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${A}'),('${B}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 const migration=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_player_bug_reports.sql'));
 await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',migration),'utf8'));
 const auth=async who=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[who]);await db.exec('set role authenticated');};
 const tech={schema:1,release:1869,screen:'battle',width:440,height:956,browser:'Safari',online:true,events:[{code:'CARD_RECOVERY',count:1,screen:'battle',errorClass:'Other',cloudCode:'OTHER',password:'secret'}],rawSave:'secret'};
 const rpc=(n,d='Ошибка боя',meta=tech,image=null)=>db.query('select public.tb_submit_bug_report_v1($1::uuid,$2::text,$3::jsonb,$4::text) as data',[id(n),d,JSON.stringify(meta),image]).then(r=>r.rows[0].data);
 await db.exec('set role anon');await assert.rejects(rpc(1),/permission denied/);await auth('');await assert.rejects(rpc(1),/AUTH_REQUIRED/);
 await auth(A);await assert.rejects(rpc(1,'   '),/DESCRIPTION_REQUIRED/);
 const first=await rpc(1,'Ошибка password=Hunter2 bearer abc123 test@example.com https://example.com?token=abcd');
 assert.equal(first.reportId,id(1));assert.ok(first.createdAt);assert.deepEqual(await rpc(1,'Не дубль'),first);
 const own=(await db.query('select owner,description,diagnostic from public.tb_player_bug_reports_v1')).rows;
 assert.equal(own.length,1);assert.equal(own[0].owner,A);for(const token of ['Hunter2','abc123','test@example.com','example.com','secret','rawSave'])assert.ok(!JSON.stringify(own).includes(token));
 assert.equal(own[0].diagnostic.events[0].code,'CARD_RECOVERY');assert.equal(own[0].diagnostic.width,440);
 await assert.rejects(db.exec("insert into public.tb_player_bug_reports_v1(owner,request_id,description,diagnostic) values ('"+A+"','"+id(3)+"','x','{}')"),/permission denied/);
 await assert.rejects(rpc(2,'image invalid',tech,'data:image/svg+xml;base64,AAAA'),/INVALID_IMAGE/);
 await assert.rejects(rpc(2,'image invalid',tech,'data:image/jpeg;base64,AAAA'),/INVALID_IMAGE/);
 // JPEG start/end markers valid: server enforces bounded binary type; browser re-encodes actual images.
 await rpc(2,'Screenshot',tech,'data:image/jpeg;base64,/9j/2Q==');
 await auth(B);assert.equal((await db.query('select * from public.tb_player_bug_reports_v1')).rows.length,0);
 assert.equal((await rpc(1)).reportId,id(1),'owner-specific idempotence; no cross-account collisions');
 await auth(A);for(let n=3;n<=5;n++)await rpc(n);await assert.rejects(rpc(6),/TOO_MANY_REPORTS/);assert.deepEqual(await rpc(1),first);
 assert.equal((await db.query('select * from public.tb_player_bug_reports_v1')).rows.length,5);
 console.log('Private report RPC, RLS, idempotency, rate-limit, redaction and image validation passed');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
