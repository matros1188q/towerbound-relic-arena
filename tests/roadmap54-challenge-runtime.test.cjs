'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.TB_ROOT||process.cwd(),source=fs.readFileSync(path.join(root,'endgame-systems.js'),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs,copy=x=>JSON.parse(JSON.stringify(x));
function fixture(seed=null){
 let draws=0,saves=0,writeCount=0,accept=true,storageOK=true;const e=createEngine(copy(config),{random:()=>((++draws*31)%997)/997,now:()=>Date.UTC(2026,11,23)});e.createCharacter('QA','assassin');const c=e.state.characters[0];c.level=55;c.run.active=true;
 const data=seed||{tower:{[c.id]:{active:true,floor:50,record:49,hp:500,seasonId:1,seasonModifier:null,rewards:{silver:123,xp:345,diamonds:2}}},pass:{xp:500}},launches=[];
 const ctx=vm.createContext({DAY:86400000,Date:{now:()=>Date.UTC(2026,11,23)},KEY:'tb-endgame-v1',engine:e,player:()=>c,stats:()=>e.getCombatStats(c),data,Math,esc:String,notify:()=>{},render:()=>{},save(){throw Error('challenge cannot call ordinary save')},battle:null,overlay:null,towerCardAttempt:null,document:{querySelector:()=>null},localStorage:{setItem(){if(!storageOK)throw Error('quota');writeCount++}},window:{TowerboundReworkUI:{startTowerFloor(info){launches.push(info);return accept}},TowerboundCloud:{session:null},saveTowerboundRework(){saves++}}});
 const section=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return source.slice(i,j)};
 vm.runInContext([section('function currentSeason()','function restoreTowerBattle()'),section('const TOWER_BASE_FLOOR=','function startTower()'),section('const FLOOR_POOLS=','function chantText(')].join('\n'),ctx);
 return{ctx,c,e,data,launches,draws:()=>draws,saves:()=>saves,writes:()=>writeCount,accept:v=>accept=v,storage:v=>storageOK=v};
}
test('RED two deterministic exact modes increase only promised dimension, cap bonus and do not consume original RNG',()=>{
 const f=fixture(),raw=f.e.getEnemyStats(f.c.id,180,{type:'boss',raw:true,role:'normal'},{ignoreRunModifiers:true}),draws=f.draws();
 for(const floor of [1,5,10,11,20,21,41,300]){const a=f.ctx.challengePower(floor,'iron',null),b=f.ctx.challengePower(floor,'fury',null),tier=floor%10===0?1.3:floor%5===0?1.15:1,baseHp=Math.round(raw.hp*Math.pow(1.04,floor-1)*tier),baseDamage=Math.round(raw.damage*Math.pow(1.04,floor-1)*tier),bonus=.10+.05*Math.min(4,Math.floor((floor-1)/10));assert.equal(a.maxHp,Math.round(baseHp*(1+bonus)));assert.equal(a.damage,baseDamage);assert.equal(b.maxHp,baseHp);assert.equal(b.damage,Math.round(baseDamage*(1+bonus)));}
 assert.equal(f.draws(),draws);assert.equal(f.ctx.challengePower(1,'forged',null),null);
});
test('RED exact accepted receipts, locked challenge, no ordinary progression or resources, only unique title at floor10',()=>{
 const f=fixture(),standard=JSON.stringify(f.data.tower),pass=JSON.stringify(f.data.pass),state=copy(f.e.state);assert.equal(f.ctx.launchChallenge('iron'),true);
 assert.equal(f.ctx.challengeState().floor,1);const first=f.launches[0];assert.equal(f.ctx.finishChallengeAttempt(true,100,{...first.attempt}),false);assert.equal(f.ctx.finishChallengeAttempt(true,100,first.attempt),true);assert.equal(f.ctx.finishChallengeAttempt(true,100,first.attempt),false);assert.equal(f.ctx.challengeState().floor,2);
 for(let i=2;i<=10;i++){assert.throws(()=>f.ctx.launchChallenge('fury'));assert.equal(f.ctx.launchChallenge('iron'),true);const a=f.launches.at(-1);assert.equal(a.floor,i);assert.equal(f.ctx.finishChallengeAttempt(true,100,a.attempt),true);}
 assert.deepEqual(copy(f.c.endlessChallengeTitles),['tower-iron-10']);assert.equal(f.ctx.challengeState().records.iron,10);assert.equal(f.saves(),1);assert.equal(JSON.stringify(f.data.tower),standard);assert.equal(JSON.stringify(f.data.pass),pass);
 const actual=copy(f.e.state);delete actual.characters[0].endlessChallengeTitles;assert.deepEqual(actual,state);assert.match(f.ctx.challengePanel(),/ТИТУЛ ПОЛУЧЕН/);
 f.ctx.abandonChallenge();assert.equal(f.ctx.challengeState().active,false);assert.equal(f.ctx.challengeState().records.iron,10);
});
test('RED aborted/reloaded attempt forfeits, failed launch does not lock a mode, forged stored record never grants title',()=>{
 const f=fixture();f.accept(false);assert.equal(f.ctx.launchChallenge('fury'),false);assert.equal(f.ctx.challengeState().active,false);
 f.storage(false);assert.throws(()=>f.ctx.launchChallenge('iron'));assert.equal(f.ctx.challengeState().active,false);f.storage(true);f.accept(true);
 assert(f.ctx.launchChallenge('fury'));const a=f.launches.at(-1).attempt;assert.equal(f.ctx.finishChallengeAttempt(false,100,a,true),true);assert.equal(f.ctx.challengeState().active,false);
 assert(f.ctx.launchChallenge('iron'));const current=f.ctx.challengeState();current.records.iron=50;f.ctx.towerCardAttempt=null;assert.equal(f.ctx.challengeState().active,false);assert.equal(f.ctx.challengeState().floor,1);assert.equal(f.ctx.challengeState().records.iron,50);assert.equal(f.c.endlessChallengeTitles,undefined);assert.equal(f.saves(),0);
});
