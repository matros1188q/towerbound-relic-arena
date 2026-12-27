'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(process.env.TB_MOTION_SOURCE||path.join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const start=source.indexOf(' function lateFirstAttackAllowed('),end=source.indexOf(' function flushCombatAnimations(',start);
assert.ok(start>=0&&end>start,'actual bounded first-paint predicate must exist');
const allowed=vm.runInNewContext(source.slice(start,end)+';lateFirstAttackAllowed');
const current={round:3,cardsPlayedThisTurn:2,targetIndex:1,characterId:'hero-a',actor:{type:'player'},paused:false};
const item={expires:1850,created:1000,node:null,kind:'class-attack',target:'player',firstPaintTicket:7,round:3,cardCount:2,selectedTarget:1,characterId:'hero-a'};
const proof={current,scheduledBattle:current,scheduledRound:3,ticket:7,latestTicket:7,activeBattle:current,heroId:'hero-a',hidden:false,now:2520};
assert.equal(allowed(item,proof),true,'accepted current hero attack awaiting its first real paint after 1520ms');
for(const [label,mutItem,mutProof] of [
 ['ordinary on-time pose',{}, {now:1800}],
 ['already painted',{node:{}},{}],
 ['enemy attack',{kind:'enemy-attack',target:1},{}],
 ['death',{kind:'death'},{}],
 ['other receipt',{firstPaintTicket:6},{}],
 ['newer render',{}, {latestTicket:8}],
 ['unrelated scheduled battle',{}, {scheduledBattle:{...current}}],
 ['other active battle',{}, {activeBattle:{...current}}],
 ['old round',{round:2},{}],
 ['wrong scheduled round',{}, {scheduledRound:2}],
 ['more cards accepted',{cardCount:1},{}],
 ['changed target',{selectedTarget:0},{}],
 ['other character',{characterId:'hero-b'},{}],
 ['other live character',{}, {heroId:'hero-b'}],
 ['background tab',{}, {hidden:true}],
 ['expired beyond bounded window',{}, {now:6001}]
])assert.equal(allowed({...item,...mutItem},{...proof,...mutProof}),false,label);
for(const [label,change] of [['paused',{paused:true}],['enemy turn',{actor:{type:'enemy'}}],['new round',{round:4}],['changed hero',{characterId:'hero-b'}],['changed target index',{targetIndex:0}],['new accepted card',{cardsPlayedThisTurn:3}]]){
 const next={...current,...change};assert.equal(allowed(item,{...proof,current:next,scheduledBattle:next,activeBattle:next}),false,label);
}
assert.match(source,/item.eventId>animationRenderSequence&&item.round===round/,'only freshly accepted events get render tickets');
assert.ok(source.includes("if(ticket===animationRenderSerial)flushCombatAnimations(ticket,current,round)"), "obsolete DOM render callbacks ignored");
assert.ok(source.includes("if(firstPaint)item.expires=now+850"), "normal painted TTL anchored once, not extended for arbitrary events");
console.log('First-paint receipt: exact current valid + 22 stale/hidden/new hero/round/target/card/painted bounds passed.');
const enemyAllowed=vm.runInNewContext(source.slice(start,end)+';lateEnemyPaintAllowed');
const actor={index:1,alive:true,hp:30,turnsTaken:2};
const enemy={...item,kind:'enemy-attack',target:1,actor,phaseActor:'enemy',queueToken:8,queueCursor:0,enemyTurnCount:2,playerTurnCount:2};
const enemyCurrent={...current,actor:{type:'enemy'},enemies:[actor],enemyQueueToken:8,enemyQueueState:{cursor:1},playerTurnCount:2};
const ep={...proof,current:enemyCurrent,scheduledBattle:enemyCurrent,activeBattle:enemyCurrent};
assert.equal(enemyAllowed(enemy,ep),true,'exact recent enemy receipt may paint on delayed WebKit');
const next={...enemyCurrent,round:4,actor:{type:'player'},cardsPlayedThisTurn:0,enemyQueueToken:9,enemyQueueState:null,playerTurnCount:3};
const np={...ep,current:next,scheduledBattle:next,activeBattle:next,scheduledRound:4};
assert.equal(enemyAllowed(enemy,np),true,'last enemy may paint on exact next player render before input');
for(const [label,mutItem,mutProof] of [
 ['already painted',{node:{}},{}],['obsolete ticket',{firstPaintTicket:6},{}],['too old',{}, {now:3501}],['wrong actor',{actor:{...actor}},{}],['stale enemy turn count',{enemyTurnCount:1},{}],['hidden',{}, {hidden:true}],['sender was not enemy',{phaseActor:'player'},{}]
])assert.equal(enemyAllowed({...enemy,...mutItem},{...ep,...mutProof}),false,label);
for(const [label,change] of [['new card',{cardsPlayedThisTurn:1}],['new queue',{enemyQueueToken:10}],['older round',{round:5}]]){let c={...next,...change};assert.equal(enemyAllowed(enemy,{...np,current:c,scheduledBattle:c,activeBattle:c,scheduledRound:c.round}),false,label);}
console.log('Enemy first paint: exact current queue and immediate next turn only; stale receipt cases PASS');
const allowedSupport=vm.runInNewContext(source.slice(start,end)+';supportPaintAllowed');
const support={battle:current,round:3,cardCount:2,heroId:'hero-a',created:1000};
assert.equal(allowedSupport(support,{current,heroId:'hero-a',screen:'battle',hidden:false,now:1750}),true,'paid support survives the post-card DOM commit');
for(const change of [{hidden:true},{screen:'map'},{heroId:'hero-b'},{now:5501},{current:{...current,round:4}},{current:{...current,cardsPlayedThisTurn:3}},{current:{...current,actor:{type:'enemy'}}},{current:{...current,isCardAnimating:true}}])assert.equal(allowedSupport(support,{current,heroId:'hero-a',screen:'battle',hidden:false,now:1750,...change}),false);
assert.match(source,/if\(paintCommittedSupport\)paintCommittedSupport\(\)/,'support poses begin only after the accepted card render');

for(const delta of [{round:4},{cardsPlayedThisTurn:3},{actor:{type:'enemy'}},{isCardAnimating:true},{paused:true},{busy:true}]){const same={...current,...delta};assert.equal(allowedSupport({...support,battle:same},{current:same,heroId:'hero-a',screen:'battle',hidden:false,now:1750}),false);}
console.log('Support first paint: same accepted receipt after DOM commit only, stale or busy events rejected PASS');

const paintAccepted=vm.runInNewContext(source.slice(start,end)+';paintAcceptedSupport');
let frames=[],attempts=0,state={...current,isCardAnimating:true},committed={...support,battle:state};
const proofSupport=()=>({current:state,heroId:'hero-a',screen:'battle',hidden:false,now:1800});
paintAccepted(committed,proofSupport,()=>++attempts===2,fn=>frames.push(fn));frames.shift()();assert.equal(attempts,0);state.isCardAnimating=false;frames.shift()();assert.equal(attempts,1);frames.shift()();assert.equal(attempts,2);assert.equal(frames.length,0);
paintAccepted(committed,proofSupport,()=>{attempts++;return true;},fn=>frames.push(fn));state.cardsPlayedThisTurn++;frames.shift()();assert.equal(attempts,2,'a newer paid card invalidates even a waiting support frame');
