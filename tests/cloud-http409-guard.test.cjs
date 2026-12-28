'use strict';
// A deterministic revision mismatch is an application conflict, not a SQL
// serialization retry; PostgREST must never replay it indefinitely.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../supabase/migrations');
const old=fs.readFileSync(path.join(dir,'20261226212835_save_conflict_fast_guard_and_nonblocking_lock.sql'),'utf8');
const fix=fs.readFileSync(path.join(dir,'20261228060349_save_conflict_http409_stop_transaction_retry.sql'),'utf8');
assert.equal((fix.match(/errcode='PT409'/g)||[]).length,5);
assert.doesNotMatch(fix,/errcode='40001'/);
assert.equal(fix.replaceAll("errcode='PT409'","errcode='40001'"),old,'all authentication, revision checks, nonblocking lock, history and empty-save protection must be byte-identical');
console.log('Cloud conflict HTTP409 migration: exact guards retained; no deterministic 40001');
