'use strict';
// Real engine, local memory heroes, no actual account or persistence. RED on baseline missing API.
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x));let now=Date.UTC(2026,11,23),tick=0;
const boot=(state,random=()=>((++tick*31)%997)/997)=>createEngine(clone(config),{state,now:()=>now,random});
function hero(e,name='Артур'){const made=e.createCharacter(name,'assassin');return e.state.characters.find(x=>x.id===made.id);}
const auth='auth-user-a',enemyId='auth-user-b';
function enemy(e,c,override={}){return{...clone(e.createPvpGhostBuild(c.id)),id:enemyId,name:'Игрок',online:true,bot:false,updatedAt:now-1000,expiresAt:now+7*86400000,...override};}
function match(e,c,o=enemy(e,c),actor=auth){return e.matchmakePvp(c.id,o,actor);}
function pending(e){return e.getPvpPending();}
let failures=0;function check(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.stack)}}
check('canonical build contains only bounded public fields and aggregate scores, never raw gear/talents/cards',()=>{
 const e=boot(),c=hero(e);c.talents={privateTalent:2};c.deck=Array.from({length:100},(_,i)=>({id:'secret-card',instanceId:'raw-card-'+i,name:'secret private card',rarity:'legendary',effects:{poison:1}}));c.gear[0]={id:'private-item',type:'equipment',slot:'weapon',rarity:'Редкая',stats:{attack:1000000000},itemLevel:250,refine:20};c.bag.push({id:'secret-inventory',type:'healing_potion',quantity:1});c.skillLoadout=['secret-skill'];
 const s=e.createPvpGhostBuild(c.id),raw=JSON.stringify(s);
 assert.deepEqual(Object.keys(s.build).sort(),['branch','deckScore','skillScore','version','visibility']);assert(s.build.deckScore<=10000);assert(s.build.skillScore<=1000);
 assert(!/privateTalent|raw-card|secret private|private-item|secret-inventory|secret-skill/.test(raw));assert(s.stats.attack<=2147483647);
});
check('canonical result requires exact hero, actor and pending token; direct boolean cannot award points',()=>{
 const e=boot(),a=hero(e),b=hero(e,'Друг');const o=enemy(e,a);match(e,a,o);const p=pending(e),before=JSON.stringify(e.state);
 assert.equal(p.characterId,a.id);assert.equal(p.author,auth);assert.equal(p.opponentId,enemyId);assert.ok(p.id);assert(p.ownSnapshot.build.deckScore>=0);
 assert.throws(()=>e.resolvePvpDuel(a.id,true),/проверки/);assert.throws(()=>e.simulatePvpDuel(b.id,p.id,auth),/другому персонажу/);assert.throws(()=>e.simulatePvpDuel(a.id,p.id,'wrong'),/другому персонажу/);assert.throws(()=>e.simulatePvpDuel(a.id,'stale',auth),/устарел/);assert.equal(JSON.stringify(e.state),before);
 const r=e.simulatePvpDuel(a.id,p.id,auth);assert.equal(r.verification,'local_recorded_snapshot');assert.equal(r.pointsAwarded,r.won?config.pvp.win_points:config.pvp.loss_points);assert.equal(e.state.account.pvpPoints,r.pointsAwarded);assert.equal(a.stats.pvp_duels,1);assert.equal(b.stats.pvp_duels||0,0);assert.equal(pending(e),null);
 assert.throws(()=>e.simulatePvpDuel(a.id,p.id,auth));assert.equal(e.state.account.pvpPoints,r.pointsAwarded);
});
check('both recorded builds freeze, reload and random tie cannot reroll, new gear/card changes have no effect',()=>{
 const e=boot(),c=hero(e);match(e,c);const p=pending(e),saved=clone(e.state),a=boot(clone(saved),()=>.01),b=boot(clone(saved),()=>.99),bc=b.state.characters[0];
 bc.deck=[{rarity:'godlike',id:'late-card'}];bc.gear[0]={id:'late-item',type:'equipment',slot:'weapon',rarity:'Легендарная',stats:{attack:100000}};bc.skillLoadout=['new','new','new','new'];
 const r1=a.simulatePvpDuel(c.id,p.id,auth),r2=b.simulatePvpDuel(c.id,p.id,auth);
 assert.deepEqual(r1,r2);assert.equal(a.state.account.pvpPoints,b.state.account.pvpPoints);assert.equal(a.state.account.pvpDaily.duels,1);assert.equal(p.ownSnapshot.build.deckScore,p.opponent.build.deckScore);
});
check('reject self, expired, malformed, noncanonical or out-of-range remote before consuming attempt',()=>{
 const e=boot(),c=hero(e),base=enemy(e,c);
 for(const bad of [{...base,id:auth},{...base,expiresAt:now-1},{...base,bot:true},{...base,bp:Math.round(base.bp*2+10)},{...base,stats:{...base.stats,maxHp:0}},{...base,build:{...base.build,deckScore:10001}},{...base,build:{...base.build,gear:[{id:'secret'}]}},{...base,build:{...base.build,skillScore:'1'}},{...base,build:{...base.build,branch:'fists'}},{...base,build:undefined}]){
  assert.throws(()=>match(e,c,bad),/не прошли проверку/);assert.equal(e.state.account.pvpDaily.duels,0);assert.equal(pending(e),null);
 }
});
check('discard is explicit, never grants or refunds; stale token cannot consume next duel',()=>{
 const e=boot(),c=hero(e);match(e,c);const p=pending(e);assert.throws(()=>e.discardPvpDuel(c.id,p.id,'wrong'));assert(e.discardPvpDuel(c.id,p.id,auth));assert.equal(e.state.account.pvpDaily.duels,1);assert.equal(e.state.account.pvpPoints,0);
 match(e,c);const next=pending(e);assert.notEqual(next.id,p.id);assert.throws(()=>e.discardPvpDuel(c.id,p.id,auth));assert.equal(e.state.account.pvpDaily.duels,2);assert.equal(pending(e).id,next.id);
});
check('legacy unverifiable online pending cannot award in actual authenticated path; explicit discard',()=>{
 const e=boot(),c=hero(e);const legacy={id:enemyId,online:true,bot:false,name:'Игрок',classId:c.classId,bp:e.combatPower(c),stats:{attack:10,maxHp:100,defense:10}};e.matchmakePvp(c.id,legacy);const p=pending(e);
 assert.throws(()=>e.simulatePvpDuel(c.id,p.receiptId,auth),/Старый вызов/);assert(e.discardPvpDuel(c.id,p.receiptId,auth));assert.equal(e.state.account.pvpPoints,0);assert.equal(e.state.account.pvpDaily.duels,1);
});
check('day rollover never settles old receipt or increases previous award',()=>{
 const e=boot(),c=hero(e);match(e,c);const p=pending(e),day=now;now+=86400000;assert.equal(pending(e),null);assert.throws(()=>e.simulatePvpDuel(c.id,p.id,auth));assert.equal(e.state.account.pvpPoints,0);match(e,c);assert.equal(e.state.account.pvpDaily.duels,1);assert.notEqual(pending(e).id,p.id);now=day;
});
check('legacy offline API existing configured points unchanged',()=>{
 const e=boot(),c=hero(e);e.matchmakePvp(c.id);const r=e.resolvePvpDuel(c.id,true);assert.equal(r.pointsAwarded,config.pvp.win_points);assert.equal(e.state.account.pvpPoints,config.pvp.win_points);
});
if(failures)process.exitCode=1;
