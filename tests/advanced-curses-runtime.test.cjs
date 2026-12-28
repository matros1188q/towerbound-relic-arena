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
test('Advanced curses gate post-250 and affect real encounters, only one title receipt',()=>{
 const f=fixture();f.c.progress.highestEver=249;
 assert.equal(f.ctx.challengePower(1,'hollow',null),null);
 assert.throws(()=>f.ctx.launchChallenge('blood'),/250/);
 f.c.progress.highestEver=250;
 const base=f.ctx.challengePower(1,'iron',null),hollow=f.ctx.challengePower(1,'hollow',null);
 assert.equal(base.maxHp,hollow.maxHp);assert.ok(hollow.damage>base.damage);
 assert.equal(f.ctx.launchChallenge('hollow'),true);
 for(let i=1;i<=10;i++){
  if(i>1)assert.equal(f.ctx.launchChallenge('hollow'),true);
  const a=f.launches.at(-1);assert.equal(a.bossNoPotion,true);
  assert.equal(f.ctx.finishChallengeAttempt(true,100,a.attempt),true);
  assert.equal(f.ctx.challengeState().hp,100,'no recovery in Hollow');
  assert.equal(f.ctx.finishChallengeAttempt(true,100,a.attempt),false);
 }
 assert.deepEqual(copy(f.c.endlessChallengeTitles),['tower-hollow-10']);assert.equal(f.saves(),1);
 f.ctx.abandonChallenge();assert.equal(f.ctx.launchChallenge('blood'),true);
 assert.equal(f.launches.at(-1).playerHp,Math.round(f.e.maxHp(f.c)*.65));
 assert.equal(f.ctx.finishChallengeAttempt(true,100,f.launches.at(-1).attempt),true);
 assert.equal(f.ctx.challengeState().hp,100+Math.round(f.e.maxHp(f.c)*.03));
 f.ctx.abandonChallenge();assert.equal(f.ctx.launchChallenge('hollow'),true);
 for(let i=1;i<=10;i++){if(i>1)f.ctx.launchChallenge('hollow');f.ctx.finishChallengeAttempt(true,100,f.launches.at(-1).attempt);}
 assert.equal(f.saves(),1);
});
test('Challenge visual cards show real art, locks and precise restriction',()=>{
 const f=fixture();f.c.progress.highestEver=249;let markup=f.ctx.challengePanel();
 // The current Citadel screen uses a four-frame WebP atlas instead of
 // separate legacy img tags; verify the real art and distinct locked frames.
 assert.match(markup,/egc-trial-card is-locked is-advanced" data-eg-trial="hollow"/);
 assert.match(markup,/egc-trial-card is-locked is-advanced" data-eg-trial="blood"/);
 const css=fs.readFileSync(path.join(root,'citadel-endgame-tower.css'),'utf8');
 const atlas=fs.readFileSync(path.join(root,'assets/ui/citadel-endgame/challenges.webp'));
 assert.equal(atlas.toString('ascii',0,4),'RIFF');assert.equal(atlas.toString('ascii',8,12),'WEBP');assert.ok(atlas.length>10000);
 assert.match(css,/\.egc-trial-scene\{[^}]*background-image:url\(['"]?\.\/assets\/ui\/citadel-endgame\/challenges\.webp/);
 assert.match(css,/data-eg-trial=hollow\] \.egc-trial-scene\{background-position:0 100%\}/);
 assert.match(css,/data-eg-trial=blood\] \.egc-trial-scene\{background-position:100% 100%\}/);
 assert.match(markup,/data-mode="hollow" disabled/);
 assert.match(markup,/Откроется после 250-го этажа/);
 f.c.progress.highestEver=250;markup=f.ctx.challengePanel();
 assert.doesNotMatch(markup,/data-mode="hollow" disabled/);
 assert.match(markup,/ОЗ врагов \+10–30%, урон \+15–45%/);
});
