'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const guild=fs.readFileSync('towerbound-guild.js','utf8');
const depositFn=guild.slice(guild.indexOf('async function deposit(currency)'),guild.indexOf('async function buyBuff('));
const guardFn=guild.slice(guild.indexOf('function pendingGuildAction()'),guild.indexOf('async function action(name,b)'));
assert.ok(guild.includes('if(busy)return;busy=true;try{await action(b.dataset.guild,b);'),'existing click lock covers asynchronous deposit');
function env({fail=false,switchAccount=false,battle=false,switchHero=false,switchGuild=false}={}){
 const calls=[],cl={signedIn:true,savesReady:true,session:{user:{id:'qa'}},async syncNow(){calls.push('sync');if(fail)throw Error('SAVE_CONFLICT');if(switchAccount)this.session={user:{id:'other'}};if(switchHero)sandbox.generation++;if(switchGuild)sandbox.snapshot={guild:{id:'other'}}},async refreshFromServer(){calls.push('refresh')}};
 const sandbox={identity:()=>cl.session.user.id,generation:1,snapshot:{guild:{id:'qa-guild'}},cloud:()=>cl,$:()=>({value:'1000'}),window:{TowerboundReworkUI:{inspect:()=>({battle:battle?{}:null})},saveTowerboundRework(){calls.push('save')}},rpc:async(name,args)=>{calls.push(name);assert.equal(args.p_amount,1000);assert.equal(args.p_currency,'silver')},notify:()=>calls.push('notify'),load:async()=>calls.push('load'),renderSocial:()=>calls.push('render')};
 vm.createContext(sandbox);vm.runInContext(guardFn+depositFn,sandbox);return{calls,deposit:sandbox.deposit};
}
(async()=>{
 let e=env();await e.deposit('silver');assert.deepEqual(e.calls.slice(0,4),['save','sync','tb_guild_deposit','notify']);
 assert.ok(e.calls.includes('refresh'),'server wallet is reloaded');
 e=env({fail:true});await assert.rejects(e.deposit('silver'),/SAVE_CONFLICT/);assert.deepEqual(e.calls,['save','sync']);
 e=env({switchAccount:true});await assert.rejects(e.deposit('silver'),/Сессия/);assert.deepEqual(e.calls,['save','sync']);
 e=env({switchHero:true});await assert.rejects(e.deposit('silver'),/Герой или гильдия/);assert.deepEqual(e.calls,['save','sync']);
 e=env({switchGuild:true});await assert.rejects(e.deposit('silver'),/Герой или гильдия/);assert.deepEqual(e.calls,['save','sync']);
 e=env({battle:true});await assert.rejects(e.deposit('silver'),/заверши бой/);assert.deepEqual(e.calls,[]);
 console.log('Guild deposit safety: successful flush required before debit; no cross-account or in-battle debit; existing click lock intact.');
})().catch(err=>{console.error(err);process.exitCode=1;});
