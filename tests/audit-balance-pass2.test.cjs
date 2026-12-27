'use strict';
// Pass2: real public engine / tournament entry points, deterministic isolated fixtures.
const test=require('node:test'),assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js'),C=require('../supabase/functions/towerbound-arena-v1/catalog.json'),balance=require('../configs/balance/bundle.json').configs;
const A=require('../arena-tournament.js'),P=require('../arena-tournament-profile.js');
function simulate(classId,ids,opts={}){
 const makeEngine=opts.makeEngine||createEngine;const e=makeEngine(structuredClone(balance),{random:()=>.5,now:()=>1700000000000});e.createCharacter('QA',classId);const c=e.state.characters[0];
 c.progress.highestEver=40;c.progress.currentStage=opts.stage||1;c.run.active=true;
 c.deck=ids.map((x,i)=>({...structuredClone(C[x]),instanceId:x+'-'+i}));c.hand=[];c.discard=[];c.exhaustPile=[];c.energy=3;c.currentEnergy=3;
 if(opts.rage)c.rage=opts.rage;if(opts.totem)c.totem=opts.totem;
 if(opts.hp)c.run.playerHp=e.maxHp(c)*opts.hp;
 const start=c.run.playerHp,result=e.autoBattle(c.id,{maxStages:1});
 return{start,hp:c.run.playerHp,result,deck:c.deck,totem:c.totem};
}
test('Auto sim: canonical Defend cannot damage enemies even with accumulated Destroyer rage',()=>{
 const {result}=simulate('destroyer',['defend'],{rage:10});
 assert.ok(result.cardsPlayed>0);assert.ok(result.blockGenerated>0);assert.equal(result.cardDamage,0);
 assert.equal(result.cleared,0);
});
test('Auto sim: the same non-attack draw/energy card instance cannot recycle during its turn',()=>{
 const {result}=simulate('elemental',['dash','elemental_meditation']);
 assert.ok(result.turns>0);assert.ok(result.cardsPlayed>=2);
 assert.ok(result.cardsPlayed<=2*result.turns,'two physical producer copies, at most two resource-support plays per turn');
});
test('Auto sim: real conditional bleed healing must actually be valuable and resolve healing',()=>{
 const healed=simulate('assassin',['bleed_x_apply','assassin_bleed_utility'],{hp:.6});
 const noHeal=simulate('assassin',['bleed_x_apply'],{hp:.6});
 assert.ok(healed.result.statusDamage>0&&noHeal.result.statusDamage>0);
 assert.ok(healed.result.cardsPlayed>noHeal.result.cardsPlayed,'conditional healing was played');
 assert.ok(healed.hp>noHeal.hp,'conditional healing improved actual HP');
});
const base=P.rankedProfile({id:'a',name:'A',classId:'elemental'},C,A),enemy={...base,id:'b',name:'B'};
const deckFor=(ids)=>{const rest=[...Array(7).fill('strike'),...Array(7).fill('defend'),...Array(6).fill('dash')];return [...ids,...rest.slice(0,20-ids.length)];};
test('PvP all-hand guaranteed upgrade changes meditation energy in the same legal plan, on both public preview and server',()=>{
 const deck=deckFor(['apotheosis_lite','elemental_meditation','heavy_blow','heavy_blow']);let b,plan;
 for(let seed=1;seed<200000;seed++){b=A.begin(base,enemy,deck,deck,C,seed,0);const h=b.sides[0].hand,up=h.find(x=>x.id==='apotheosis_lite'),med=h.find(x=>x.id==='elemental_meditation'),hit=h.filter(x=>x.id==='heavy_blow');if(up&&med&&hit.length===2){plan=[up.uid,med.uid,...hit.map(x=>x.uid)];break;}}
 assert.ok(plan,'natural valid shuffle fixture');
 const publicOwn=A.view(b,0).own;const preview=A.canPlay({round:b.round,sides:[publicOwn]},0,plan,C);
 assert.ok(preview.valid,preview.reason);assert.equal(preview.energy,0);
 A.lock(b,0,plan,C,1);A.lock(b,1,[],C,1);A.advance(b,C,1);
 assert.deepEqual(b.history[0].cards[0],['apotheosis_lite','elemental_meditation','heavy_blow','heavy_blow']);
});
test('PvP Raven: private own-hand price preview matches actual authoritative random discount without exposing seed',()=>{
 const profile={...base,familiar:'raven'},deck=deckFor(['heavy_blow']);let b,card;
 for(let seed=1;seed<50000;seed++){b=A.begin(profile,enemy,deck,deck,C,seed,0);card=b.sides[0].hand.find(x=>x.id==='heavy_blow');
  if(card&&A.canPlay(b,0,[card.uid],C).rows[0].raven)break;card=null;}
 assert.ok(card,'natural familiar fixture');
 const view=A.view(b,0),server=A.canPlay(b,0,[card.uid],C),client=A.canPlay({round:b.round,sides:[view.own]},0,[card.uid],C);
 assert.equal(client.rows[0].cost,server.rows[0].cost);assert.equal(client.rows[0].raven,server.rows[0].raven);
 assert.equal(Object.hasOwn(view,'seed'),false);assert.equal(Object.hasOwn(view.opponent,'hand'),false);
 const other=b.sides[0].hand.find(x=>x.uid!==card.uid&&C[x.id].cost>0);
 assert.ok(other);const plan=[card.uid,other.uid],second=A.canPlay(b,0,plan,C);
 assert.ok(second.valid);assert.equal(second.rows.filter(row=>row.raven).length,1);assert.equal(second.rows[1].cost,C[other.id].cost);
 A.lock(b,0,plan,C,1);A.lock(b,1,[],C,1);A.advance(b,C,1);assert.equal(b.sides[0].ravenUsed,true);
});

// Observe resolved auto actions in an isolated copy of the exact source, not a second
// implementation. The trace is inserted after real energy expenditure, before effects.
function traceEngine(trace){
 const Module=require('node:module'),fs=require('node:fs'),path=require('node:path');
 const filename=require.resolve('../rpg-rework-v2.js'),source=fs.readFileSync(process.env.TB_AUDIT_AUTO_SOURCE||filename,'utf8');
 const marker='cardsPlayed++;playedThisTurn++;';
 assert.equal(source.split(marker).length,2,'trace must attach to exactly one actual auto resolver');
 const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));
 // No persistent code instrumentation in the production patch.
 globalThis.__auditAutoAction=trace;
 mod._compile(source.replace(marker,marker+'globalThis.__auditAutoAction({card,energy,spent,turns,totem:character.totem});'),filename);
 return mod.exports.createEngine;
}
test('Auto sim: an X attack spends actual energy rather than getting a full X effect for a free Shaman totem',()=>{
 const rows=[],makeEngine=traceEngine(row=>rows.push(row));try{
  simulate('shaman',['nature_x_xcost'],{totem:3,makeEngine});
  const first=rows[0];assert.ok(first);assert.equal(first.card.id,'nature_x_xcost');
  assert.equal(first.spent,3);assert.equal(first.energy,0);assert.equal(first.totem,3);
 }finally{delete globalThis.__auditAutoAction;}
});
test('Auto sim: generated Strike is single-use, like real Tower encounter-only cards',()=>{
 const rows=[],makeEngine=traceEngine(row=>rows.push(row)),prior=globalThis.TowerboundCards;globalThis.TowerboundCards={database:C};
 try{
  simulate('assassin',['backstab'],{makeEngine});
  const temporary=rows.filter(x=>x.card.autoTemporary);
  assert.ok(temporary.length>0,'actual Backstab produced an attack');
  assert.equal(new Set(temporary.map(x=>x.card)).size,temporary.length,'same generated physical card never resolves twice');
 }finally{delete globalThis.__auditAutoAction;if(prior===undefined)delete globalThis.TowerboundCards;else globalThis.TowerboundCards=prior;}
});
