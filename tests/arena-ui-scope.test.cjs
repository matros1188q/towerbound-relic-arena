'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(process.env.TB_ARENA_UI||require('node:path').join(__dirname,'..','arena-tournament-ui.js'),'utf8');
const turn=()=>new Promise(setImmediate);
function fixture({autoMarkup=true}={}){
 let hero={id:'a',classId:'assassin'},rendered='',calls=[],handlers={},state={account:{}},saveCount=0;
 const cloud={signedIn:true,savesReady:true,session:{user:{id:'account-a'}},flushSave:async()=>true,client:{functions:{invoke(name,{body}){return new Promise(resolve=>calls.push({body,resolve}));}}}};
 const c={console,document:{querySelector:()=>null},setInterval:()=>1,clearInterval(){},setTimeout,clearTimeout,Date,window:null,TowerboundCloud:cloud,TowerboundArenaTournament:{MATCHES:10,available:()=>[],botDeck:()=>[],validateDeck:()=>true},TowerboundArenaProfile:{}};c.window=c;vm.createContext(c);vm.runInContext(source,c);
 const api=c.TowerboundArenaTournamentUI.create({root:{addEventListener:(type,fn)=>handlers[type]=fn,querySelector:()=>null},engine:()=>({state,combatPower:()=>100}),hero:()=>hero,catalog:()=>({}),unlocked:()=>[],visible:()=>true,render:()=>{if(autoMarkup)rendered=api.markup()},save:()=>saveCount++});
 return{api,cloud,calls,root:c,changeHero(id){hero={id,classId:'assassin'}},markup:()=>api.markup(),rendered:()=>rendered,saveCount:()=>saveCount,click:action=>handlers.click({target:{closest:()=>({dataset:{atAction:action},disabled:false})}})};
}
const finish=(call,data)=>call.resolve({data});
test('current arena frees a pending request on a hero switch without accepting stale receipts',async()=>{
 const h=fixture();h.api.open();assert.equal(h.calls.length,1);
 h.changeHero('b');h.api.open();assert.equal(h.calls.length,2,'new hero status must start even if old response is pending');
 finish(h.calls[0],{status:'none',characterId:'a',serverNow:1});await turn();assert.match(h.markup(),/Подключение к арене/,'old hero response cannot replace new status');
 finish(h.calls[1],{status:'none',characterId:'b',serverNow:2});await turn();assert.match(h.markup(),/Найти соперника/);assert.doesNotMatch(h.markup(),/турнир другого героя|ТУРНИР ДРУГОГО ГЕРОЯ/);
});
test('explicit reset on auth change invalidates pending same-key response and keeps new request live',async()=>{
 const h=fixture();h.api.open();h.api.reset();h.api.open();assert.equal(h.calls.length,2,'auth epoch reset must release old request');
 finish(h.calls[0],{status:'none',characterId:'a',serverNow:1});await turn();assert.match(h.markup(),/Подключение к арене/);
 finish(h.calls[1],{status:'none',characterId:'a',serverNow:2});await turn();assert.match(h.markup(),/Найти соперника/);
});
test('ABA hero transitions reject the oldest matching key response',async()=>{
 const h=fixture();h.api.open();h.changeHero('b');h.api.open();h.changeHero('a');h.api.open();assert.equal(h.calls.length,3);
 finish(h.calls[0],{status:'none',characterId:'a'});await turn();assert.match(h.markup(),/Подключение к арене/);
 finish(h.calls[1],{status:'none',characterId:'b'});await turn();assert.match(h.markup(),/Подключение к арене/);
 finish(h.calls[2],{status:'none',characterId:'a'});await turn();assert.match(h.markup(),/Найти соперника/);
});
test('hero switch during start cloud flush must not send stale start RPC',async()=>{
 const h=fixture();h.api.open();finish(h.calls[0],{status:'none',characterId:'a'});await turn();let flush;h.cloud.flushSave=()=>new Promise(resolve=>{flush=resolve});await h.click('start');assert.equal(typeof flush,'function');assert.equal(h.calls.length,1);
 h.changeHero('b');h.api.open();assert.equal(h.calls.length,2);flush(true);await turn();assert.equal(h.calls.filter(c=>c.body.action==='start').length,0,'stale start must not be sent after asynchronous save');
 finish(h.calls[1],{status:'none',characterId:'b'});await turn();assert.match(h.markup(),/Найти соперника/);
});

test('stale change-mode confirmation cannot switch the new hero arena',async()=>{
 const h=fixture({autoMarkup:false});h.api.open();finish(h.calls[0],{status:'match',characterId:'a',mode:'ranked',match:{id:'qa-match',bot:true}});await turn();let confirm;h.root.TowerboundDialog={ask:()=>new Promise(resolve=>{confirm=resolve})};const pending=h.click('switch-legacy');assert.equal(typeof confirm,'function');
 h.changeHero('b');h.api.open();assert.equal(h.calls.length,2);confirm(true);await pending;await turn();assert.equal(h.calls.filter(c=>c.body.action==='switch_to_legacy').length,0);finish(h.calls[1],{status:'none',characterId:'b'});await turn();assert.match(h.markup(),/Найти соперника/);
});
