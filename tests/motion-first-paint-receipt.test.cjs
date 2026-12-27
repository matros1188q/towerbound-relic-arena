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
