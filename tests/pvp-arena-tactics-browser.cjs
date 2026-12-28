'use strict';
// The approved arena is the card tournament, not the retired three-action duel.
// Real local practice: exact two played -> three retained -> two drawn, no rank/currency/player mutation.
const assert=require('node:assert/strict');
const{runNative,VIEWPORTS}=require('./visual210-p2-native.cjs');
runNative({domain:'arena-card-tactics',cases:VIEWPORTS.filter(v=>!process.env.TB_NATIVE_HEIGHT||v.height===Number(process.env.TB_NATIVE_HEIGHT)).map(viewport=>({viewport,motion:process.env.TB_MOTION==='normal'?'no-preference':'reduce'})),routes:p=>p.route('**/towerbound-online.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.TowerboundOnline={queuePublish(){}};'})),fixture:async({page,hero,dismiss,tap,point,phase})=>{
 await hero({classId:'assassin',branch:'bleed',level:10});await dismiss();
 const snapshot=()=>page.evaluate(()=>{const e=TowerboundBalanceQA.engine(),c=e.state.characters[0],a=e.state.account;return JSON.stringify({points:a.pvpPoints,xp:c.xp,silver:c.silver,bag:c.bag,gear:c.gear,run:c.run});});
 const original=await snapshot();
 phase('current arena practice and actual 20-card builder');await tap('[data-action="open-pvp"]');await tap('[data-at-action="practice"]');await tap('.tb-at-home-deck');await tap('[data-at-action="auto"]');await tap('[data-at-action="start"]');await page.locator('.tb-at-opponent').waitFor();
 const state=()=>page.evaluate(()=>{const t=TowerboundBalanceQA.engine().state.account.arenaTournamentPractice;return {status:t.status,deck:t.deck,profile:t.profile,results:t.results,battle:t.match?.battle};});
 const match=await state();assert.equal(match.deck.length,20);await tap('[data-at-action="ready"]');await page.locator('.tb-at-hand').waitFor();
 const before=await state(),own=before.battle.sides[0];assert.equal(own.hand.length,5);assert.equal(own.draw.length,15);assert.equal(own.energy,3);assert.equal(own.hp,own.maxHp);
 const pair=await page.evaluate(()=>{const q=TowerboundBalanceQA,b=q.engine().state.account.arenaTournamentPractice.match.battle,A=TowerboundArenaTournament,C=q.cardDatabase(),hand=b.sides[0].hand;
  const simple=x=>{const c=C[x.id],e=A.cardEffects(c,b.sides[0].profile,x);return !e.draw&&!e.energy&&!c.generate&&!c.generateCards?.length&&!c.costX&&!c.isXCost};
  for(const a of hand.filter(simple))for(const z of hand.filter(simple)){if(a.uid===z.uid)continue;const plan=A.canPlay(b,0,[a.uid,z.uid],C);if(plan.valid)return [a.uid,z.uid]}return null;});
 assert.ok(pair,'legal two-card non-draw pair exists');
 for(const uid of pair){const sel='.tb-at-hand-card[data-uid="'+uid+'"]';await point(sel);await tap(sel);}
 assert.equal(await page.locator('.tb-at-hand-card.selected').count(),2);await tap('[data-at-action="lock"]');
 await page.waitForFunction(()=>TowerboundBalanceQA.engine().state.account.arenaTournamentPractice.match.battle.round>1,null,{timeout:15000,polling:100});
 const after=await state(),newOwn=after.battle.sides[0];assert.equal(newOwn.hand.length,5);assert.equal(newOwn.draw.length,13);assert.equal(newOwn.energy,3);
 const oldIds=own.hand.map(x=>x.uid),newIds=newOwn.hand.map(x=>x.uid);assert.deepEqual(newIds.filter(x=>oldIds.includes(x)).sort(),oldIds.filter(x=>!pair.includes(x)).sort());assert.equal(newIds.filter(x=>!oldIds.includes(x)).length,2);assert.ok(pair.every(x=>!newIds.includes(x)));
 phase('finish actual native practice duel and verify no Tower or ranking mutations');
 for(let i=0;i<48;i++){if(await page.locator('.tb-at-results').isVisible())break;const turn=await state();if(turn.status!=='match')break;
  const card=page.locator('.tb-at-hand-card:not([disabled])').first();if(await card.count())await tap('.tb-at-hand-card:not([disabled])');await tap('[data-at-action="lock"]');
  await page.waitForFunction(round=>{const t=TowerboundBalanceQA.engine().state.account.arenaTournamentPractice;return t.status!=='match'||t.match.battle.round!==round},turn.battle.round,{timeout:15000,polling:100});}
 await page.locator('.tb-at-results').waitFor({timeout:15000});assert.equal((await state()).results.length,1);assert.equal(await snapshot(),original);
 console.log('NATIVE_ARENA_TWO_CARD_RETENTION_PASS',JSON.stringify({played:pair,retained:newIds.filter(x=>oldIds.includes(x)),newCards:newIds.filter(x=>!oldIds.includes(x)),round:after.battle.round}));
}});
