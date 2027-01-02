'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');const root=path.resolve(__dirname,'..'),balance=Object.fromEntries(fs.readdirSync(path.join(root,'configs/balance')).filter(x=>x.endsWith('.json')).map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(root,'configs/balance',x),'utf8'))]));
let now=Date.UTC(2027,0,2,12),seed=0;const opts=()=>({now:()=>++now,random:()=>((seed++*.61803398875)%1)});let e=createEngine(balance,opts());const id=e.createCharacter('Durable development QA','assassin').id,h=()=>e.state.characters[0];
e.setDifficulty(id,'easy');h().xp=Array.from({length:99},(_,i)=>e.requiredXp(i+1)).reduce((a,b)=>a+b,0)+2*(balance.paragon.xp_per_point||500000);e.recalcLevel(h());
h().progress.highestEver=9;h().progress.currentStage=10;h().silver=50000;
e.beginStage(id,10);while(h().run.stage){const s=h().run.stage,i=s.mobs.findIndex((_,i)=>!s.killedIndices.includes(i));assert(i>=0);e.finishEnemy(id,{targetIndex:i});}
const offer=e.getBossRelicOffer(id);if(offer?.available?.length)e.claimRelic(id,offer.available[0],offer.id);else if(offer)e.dismissUnavailableBossRelicOffer(id,offer.id);
assert.equal(h().run.snapshot.stage,11);assert.equal(h().level,100);
e=createEngine(balance,{...opts(),state:e.saveSnapshot()});
function death(gift=1){e.beginStage(id,11);h().run.playerHp=0;h().run.rebirthOffer=true;e.confirmDeath(id,gift);assert.equal(h().progress.currentStage,11);}
function roundtrip(){const state=e.saveSnapshot();e=createEngine(balance,{...opts(),state:JSON.parse(JSON.stringify(state))});const after=e.saveSnapshot();for(const snap of [state,after])delete snap.characters[0].run.foundItemIds;assert.deepEqual(after,state);}
const results=[];
function test(label,op,assertAfter){const before=h().silver,receipt=op(),paid=h().silver,cp=h().run.snapshot.silver;assert.notEqual(before,paid);roundtrip();death();const actual=h().silver;assertAfter();results.push({label,before,paid,cp,actual,receipt});console.log('DEVELOPMENT_WALLET '+JSON.stringify(results.at(-1)));}
e.chooseBranch(id,'bleed');test('respec',()=>e.chooseBranch(id,'poison'),()=>assert.equal(h().branch,'poison'));
e.useTalentPoint(id,'assassin_bleed_edge',3);assert.equal(h().talents.assassin_bleed_edge,1);test('talent-reset',()=>e.resetTalents(id),()=>assert.deepEqual(h().talents,{}));
e.assignParagon(id,balance.paragon.stats[0]);assert.equal(h().paragon.stats[balance.paragon.stats[0]],1);test('paragon-reset',()=>e.resetParagon(id),()=>assert.deepEqual(h().paragon.stats,{}));
const beforeGift=h().silver;death(0);const gifted=h().silver;assert.equal(gifted,beforeGift+250);roundtrip();death(1);const afterGift=h().silver;
console.log('DEVELOPMENT_GIFT '+JSON.stringify({beforeGift,gifted,afterGift,checkpoint:h().run.snapshot.silver}));results.push({label:'rebirth-silver-gift',paid:gifted,actual:afterGift});
for(const r of results)assert.equal(r.actual,r.paid,r.label+' durable debit/reward must not rewind independently of its persisted effect');
console.log('DEVELOPMENT_WALLET_PASS');
