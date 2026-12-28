'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'towerbound-online.js'),'utf8'),ui=fs.readFileSync(path.join(root,'social-endgame.js'),'utf8');
function make(){
 const calls=[],env={setTimeout:()=>0,clearTimeout(){},console};let owner='a',conflict=false,missing=false,changeOnSync=false;const client={auth:{onAuthStateChange(){}},rpc:async(name,args)=>{calls.push([name,args]);if(missing)return {error:{code:'PGRST202'}};if(name.endsWith('status'))return {data:{seasonId:1,rows:[],awards:[],verification:'cloud_snapshot_not_anticheat'}};if(name.endsWith('publish'))return {data:{record:{stage:100},verification:'cloud_snapshot_not_anticheat'}};return {data:{seasonId:args.p_season_id,awardKey:'season_champion'}}}};
 const cloud={get session(){return owner?{user:{id:owner}}:null},client,syncNow:async()=>{calls.push(['sync']);if(conflict)throw Error('Есть конфликт сохранений');if(changeOnSync)owner='b'}};
 env.window={TowerboundCloud:cloud,TowerboundUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}};vm.createContext(env);vm.runInContext(source,env);
 return{api:env.window.TowerboundOnline,calls,missing:()=>{missing=true},conflict:()=>{conflict=true},switch:()=>{changeOnSync=true},logout:()=>{owner=null}};
}
test('publish no argument score, synchronizes first and preserves receipt',async()=>{let x=make();assert.equal((await x.api.publishSeasonRank()).record.stage,100);assert.deepEqual(x.calls,[['sync'],['tb_season_rank_publish',undefined]]);});
test('conflict and account switch stop publication',async()=>{let x=make();x.conflict();await assert.rejects(x.api.publishSeasonRank(),/конфликт/);assert.equal(x.calls.length,1);x=make();x.switch();await assert.rejects(x.api.publishSeasonRank(),/Аккаунт изменился/);assert.equal(x.calls.length,1);});
test('server fallback honest, login required and safe claim only explicit id',async()=>{let x=make();x.missing();await assert.rejects(x.api.getSeasonRank(),/пока не подключён/);x=make();assert.equal((await x.api.claimSeasonRank(123)).awardKey,'season_champion');assert.equal(x.calls[0][0],'tb_season_rank_claim');assert.equal(x.calls[0][1].p_season_id,123);x.logout();await assert.rejects(x.api.getSeasonRank(),/Войди/);});
test('season ranking isolated from legacy endpoints and honest claim label',()=>{assert.match(ui,/\['season','СЕЗОН'\]/);assert.match(ui,/не античит/);assert.match(ui,/облачн[а-яё]+ сохранени/i);assert.match(ui,/isMe/);assert.match(ui,/без серебра, алмазов, опыта и предметов/);assert.match(source,/\.rpc\(name\)/);assert.doesNotMatch(source,/\.from\(['"]tb_season_rankings['"]\)\s*\.upsert/);});
test('pending season sync from A cannot block B or dispatch after A-B-A',async()=>{
 const calls=[],listeners=new Map(),resolvers=[];let owner='a';
 const client={auth:{onAuthStateChange(){}},rpc:async(name,args)=>{calls.push([owner,name,args]);return {data:{record:{stage:100},verification:'cloud_snapshot_not_anticheat'}}}};
 const cloud={get session(){return owner?{user:{id:owner}}:null},client,syncNow:()=>new Promise(resolve=>resolvers.push(resolve))};
 const env={window:{TowerboundCloud:cloud,TowerboundUtils:{clamp:x=>x},addEventListener:(name,fn)=>listeners.set(name,fn)},console,setTimeout:()=>0,clearTimeout(){}};
 vm.createContext(env);vm.runInContext(source,env);const api=env.window.TowerboundOnline,login=id=>{owner=id;listeners.get('towerbound-auth-change')?.()};
 const old=api.publishSeasonRank();const oldError=old.catch(e=>e);assert.equal(resolvers.length,1);
 login('b');const next=api.publishSeasonRank();const nextError=next.catch(e=>e);assert.equal(resolvers.length,2,'new authenticated account gets independent request');
 resolvers[1]();assert.equal((await next).record.stage,100);assert.deepEqual(calls.map(x=>x[0]),['b']);
 login('a');resolvers[0]();assert.match(String(await oldError),/Аккаунт изменился/,'ABA old sync cannot dispatch');assert.deepEqual(calls.map(x=>x[0]),['b']);
 await nextError;
});
test('pending old season claim is isolated and same-account duplicate is blocked',async()=>{
 const listeners=new Map(),resolvers=[];let owner='a';
 const client={auth:{onAuthStateChange(){}},rpc:(name,args)=>new Promise(resolve=>resolvers.push({owner,name,args,resolve}))};
 const cloud={get session(){return owner?{user:{id:owner}}:null},client};
 const w={TowerboundCloud:cloud,TowerboundUtils:{clamp:x=>x},addEventListener:(name,fn)=>listeners.set(name,fn)};
 const env={window:w,console,setTimeout:()=>0,clearTimeout(){}};vm.createContext(env);vm.runInContext(source,env);
 const api=w.TowerboundOnline,login=id=>{owner=id;listeners.get('towerbound-auth-change')?.()};
 const old=api.claimSeasonRank(8),oldResult=old.catch(e=>e);await assert.rejects(api.claimSeasonRank(8),/уже выполняется/);
 login('b');const next=api.claimSeasonRank(9),nextResult=next.catch(e=>e);assert.equal(resolvers.length,2);
 assert.equal(resolvers[1].owner,'b');resolvers[1].resolve({data:{seasonId:9,awardKey:'season_top10'}});assert.equal((await next).awardKey,'season_top10');await nextResult;
 login('a');resolvers[0].resolve({data:{seasonId:8,awardKey:'season_champion'}});assert.match(String(await oldResult),/Аккаунт изменился/);assert.equal(resolvers.length,2);
});
