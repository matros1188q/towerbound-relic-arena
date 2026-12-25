'use strict';
// Actual PvP renderer and modern click cases, disposable engine and mocked service calls.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x)),now=Date.UTC(2026,11,23);let seed=0;
const e=createEngine(clone(config),{now:()=>now,random:()=>((++seed*31)%997)/997}),newHero=name=>{const made=e.createCharacter(name,'assassin');return e.state.characters.find(x=>x.id===made.id);};
const a=newHero('Артур'),b=newHero('Друг');let active=a,actor='qa-auth',publish=0,withdraw=0,saves=0;
const notifications=[];
const online={findGhost:async c=>({...e.createPvpGhostBuild(c.id),id:'remote-auth',name:'Соперник',online:true,bot:false,updatedAt:now,expiresAt:now+86400000}),publishGhost:async()=>{publish++;return{published:true}},withdrawGhost:async()=>{withdraw++;return{withdrawn:true}}};
const context=vm.createContext({window:{TowerboundOnline:online,TowerboundCloud:{get session(){return{user:{id:actor}}}}},engine:e,balance:e.balance,live:()=>active,esc:x=>String(x??''),button:(act,label,attrs='')=>'<button data-action="'+act+'" '+attrs+'>'+label+'</button>',notify:x=>notifications.push(x),save:()=>saves++,render(){},activityScreen:null,root:{querySelector(){return null}},battle:null,trainingSession:null,setTimeout:()=>0,ruPoints:()=>'очков',performance:{now:()=>now}});
function between(a,b){const x=source.indexOf(a),y=source.indexOf(b,x+a.length);assert(x>=0&&y>x);return source.slice(x,y);}
vm.runInContext(between(' const recentPurchases=new Map();',' async function handleModernClick(event){')+between(' function pvpDuelControls(',' function activityScreenMarkup(){')+';this.click=async function(t){switch(t.dataset.action){'+between('   case "pvp-match":{','   case "open-season-modifiers"')+'}};',context);
const press=(action,duelId,extra={})=>context.click({isConnected:true,disabled:false,dataset:{action,duelId,...extra}});
(async()=>{
 const markup=context.pvpGhostConsentMarkup();assert.match(markup,/Только по твоему выбору/);assert.match(markup,/на 7 дней/);assert.match(markup,/Инвентарь[^<]+не публикуются/);assert.equal(publish,0);assert.equal(withdraw,0);
 await press('pvp-ghost-publish');assert.equal(publish,1);await press('pvp-ghost-withdraw');assert.equal(withdraw,1);assert.equal(e.state.account.pvpPoints,0);
 await press('pvp-match');let p=e.getPvpPending();assert(p);assert.equal(p.author,actor);assert.equal(p.characterId,a.id);let html=context.pvpDuelControls(a,p);assert.match(html,/data-action="open-pvp"/);assert.match(html,/data-duel-id="/);assert.match(html,/Изменения экипировки после поиска не учитываются/);
 active=b;assert(!context.pvpDuelControls(b,p).includes('data-action="open-pvp"'));await press('pvp-fight',p.id);assert.equal(e.state.account.pvpPoints,0);assert.deepEqual(e.getPvpPending(),p);
 active=a;await press('pvp-fight',p.id);assert.equal(e.getPvpPending().arena.round,1);while(e.getPvpPending()){const d=e.startArenaDuel(a.id,p.id,actor);await press('pvp-play-card',p.id,{round:String(d.round),arenaCard:d.energy<d.costs[({attack:'guard',guard:'technique',technique:'attack'})[d.intent]]?'guard':({attack:'guard',guard:'technique',technique:'attack'})[d.intent]});}const award=e.state.account.pvpPoints;assert([config.pvp.win_points,config.pvp.loss_points].includes(award));assert.equal(e.getPvpPending(),null);await press('pvp-fight',p.id);assert.equal(e.state.account.pvpPoints,award);
 await press('pvp-match');const next=e.getPvpPending();assert.notEqual(next.id,p.id);await press('pvp-fight',p.id);assert.deepEqual(e.getPvpPending(),next);assert.equal(e.state.account.pvpPoints,award);
 actor='another-auth';await press('pvp-cancel',next.id);assert.deepEqual(e.getPvpPending(),next);actor='qa-auth';await press('pvp-cancel',next.id);assert.equal(e.getPvpPending(),null);assert.equal(e.state.account.pvpPoints,award);assert.equal(e.state.account.pvpDaily.duels,2);
 console.log('PASS actual renderer and click cases opt-in, bound own hero/auth/token, stale replay and cancellation without extra points');
})().catch(err=>{console.error(err);process.exitCode=1});
