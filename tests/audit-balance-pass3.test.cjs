'use strict';
// Actual auto engine, with a read-only test trace at the point where real effects resolve.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const C=require('../supabase/functions/towerbound-arena-v1/catalog.json'),balance=require('../configs/balance/bundle.json').configs;
function run(ids,{classId='assassin',hp=.9,energy=3}={}){
 const filename=require.resolve('../rpg-rework-v2.js'),source=fs.readFileSync(filename,'utf8');
 const action='cardsPlayed++;playedThisTurn++;',raw='const specializationCard=!!character.branch';
 assert.equal(source.split(action).length,2);assert.equal(source.split(raw).length,2);
 const rows=[],prior=globalThis.TowerboundCards;globalThis.TowerboundCards={database:C};
 globalThis.__auditCardTrace=row=>rows.push({...row,effects:structuredClone(row.effects)});
 const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));
 try{
  mod._compile(source.replace(raw,'globalThis.__auditCardTrace({card,effects,base:singleBase,areaBase,playedThisTurn,turns});'+raw),filename);
  const e=mod.exports.createEngine(structuredClone(balance),{random:()=>.5,now:()=>1700000000000});e.createCharacter('QA',classId);const c=e.state.characters[0];
  c.progress.highestEver=40;c.progress.currentStage=1;c.run.active=true;
  c.deck=ids.map((x,i)=>({...structuredClone(C[x]),instanceId:x+'-'+i}));c.hand=[];c.discard=[];c.exhaustPile=[];c.energy=energy;c.currentEnergy=energy;c.run.playerHp=Math.floor(e.maxHp(c)*hp);
  const original=JSON.stringify(c.deck.slice().sort((a,b)=>a.instanceId.localeCompare(b.instanceId)));
  const result=e.autoBattle(c.id,{maxStages:1});
  assert.equal(JSON.stringify(c.deck.slice().sort((a,b)=>a.instanceId.localeCompare(b.instanceId))),original,'temporary encounter buffs never change durable deck');
  return{rows,result};
 }finally{delete globalThis.__auditCardTrace;if(prior===undefined)delete globalThis.TowerboundCards;else globalThis.TowerboundCards=prior;}
}
test('Auto sim: canonical Snowball and Growing Wall build up on repeated plays, but durable deck is unchanged',()=>{
 const snow=run(['snowball']).rows.filter(x=>x.card.id==='snowball');
 assert.ok(snow.length>=2);assert.equal(snow[0].effects.damage,6);assert.equal(snow[1].effects.damage,8);
 const wall=run(['growing_wall']).rows.filter(x=>x.card.id==='growing_wall');
 assert.ok(wall.length>=2);assert.equal(wall[0].effects.block,6);assert.equal(wall[1].effects.block,8);
});
test('Auto sim: actual Chain Strike damage includes every previously played card, not itself',()=>{
 const {rows}=run(['chain_strike','chain_strike','chain_strike']);
 const chain=rows.filter(x=>x.card.id==='chain_strike');
 assert.ok(chain.some(x=>x.playedThisTurn>1));
 for(const row of chain)assert.equal(row.base,4+3*(row.playedThisTurn-1));
});
test('Auto sim: intrinsic Whetstone hand buff applied before attack, and never persistent',()=>{
 const {rows}=run(['whetstone','strike','strike','defend']);
 const buff=rows.findIndex(x=>x.card.id==='whetstone');
 assert.ok(buff>=0,'a zero-cost useful hand buff must be considered');
 assert.ok(rows.slice(buff+1).some(x=>x.card.id==='strike'&&x.effects.damage>=8));
});
test('Auto sim: actual Apotheosis upgrades canonical hand damage for the encounter only',()=>{
 const {rows}=run(['apotheosis_lite','strike','strike','strike','defend'],{energy:6});
 const upgrade=rows.findIndex(x=>x.card.id==='apotheosis_lite');
 assert.ok(upgrade>=0,'useful whole-hand upgrade must be considered');
 assert.ok(rows.slice(upgrade+1).some(x=>x.card.id==='strike'&&x.effects.damage===9));
});
const A=require('../arena-tournament.js'),P=require('../arena-tournament-profile.js');
test('PvP: actual Fire Dragon burn ticks once then clears, as described by Tower combat',()=>{
 const p=P.rankedProfile({id:'fire',name:'Fire',classId:'dragonkin'},C,A),q={...p,id:'enemy',name:'Enemy'};
 const deck=['fire_dragon_x_apply',...Array(7).fill('strike'),...Array(7).fill('defend'),...Array(5).fill('dash')];let b,card;
 for(let seed=1;seed<1000;seed++){b=A.begin(p,q,deck,deck,C,seed,0);card=b.sides[0].hand.find(x=>x.id==='fire_dragon_x_apply');if(card)break;}
 assert.ok(card);A.lock(b,0,[card.uid],C,1);A.lock(b,1,[],C,1);A.advance(b,C,1);
 assert.ok(b.history[0].damage[1]>=C.fire_dragon_x_apply.effects.burn);
 assert.equal(b.sides[1].burn,0,'burn is one end-of-turn tick, not persistent bleed');
 const hp=b.sides[1].hp;A.lock(b,0,[],C,2);A.lock(b,1,[],C,2);A.advance(b,C,2);
 assert.equal(b.sides[1].hp,hp,'no new burn, no hidden extra damage next round');
});
test('PvP: both simultaneous stacked burns tick exactly once; existing direct shield rule and no second-round damage',()=>{
 const p=P.rankedProfile({id:'fire',name:'Fire',classId:'dragonkin'},C,A),q={...p,id:'enemy',name:'Enemy'};
 const deck=['fire_dragon_x_apply','fire_dragon_x_apply',...Array(7).fill('strike'),...Array(7).fill('defend'),...Array(4).fill('dash')];let b,plans;
 for(let seed=1;seed<20000;seed++){
  b=A.begin(p,q,deck,deck,C,seed,0);const handPlans=b.sides.map(s=>({burn:s.hand.filter(x=>x.id==='fire_dragon_x_apply'),shield:s.hand.find(x=>x.id==='defend')}));
  if(handPlans.every(h=>h.burn.length===2&&h.shield)){plans=handPlans.map(h=>[...h.burn.map(x=>x.uid),h.shield.uid]);break;}
 }
 assert.ok(plans,'natural shuffle gives both sides same legal three-action plan');
 const attack=A.cardEffects(C.fire_dragon_x_apply,p),damage=2*Math.round(attack.damage*A.damageScale(C.fire_dragon_x_apply,p)),shield=C.defend.effects.block,burn=2*attack.burn;
 A.lock(b,0,plans[0],C,1);A.lock(b,1,plans[1],C,1);A.advance(b,C,1);
 // PvP armor's existing contract is direct defense; all DOT bypasses it.
 assert.deepEqual(b.history[0].damage,[Math.max(0,damage-shield)+burn,Math.max(0,damage-shield)+burn]);
 assert.deepEqual(b.sides.map(x=>x.burn),[0,0]);const hp=b.sides.map(x=>x.hp);
 A.lock(b,0,[],C,2);A.lock(b,1,[],C,2);A.advance(b,C,2);assert.deepEqual(b.sides.map(x=>x.hp),hp);
});
test('PvP: lethal simultaneous burn still causes double KO; last-round burn counted before terminal tie',()=>{
 const p=P.rankedProfile({id:'fire',name:'Fire',classId:'dragonkin'},C,A),q={...p,id:'enemy',name:'Enemy'};
 const deck=['fire_dragon_x_apply',...Array(7).fill('strike'),...Array(7).fill('defend'),...Array(5).fill('dash')];let b,plans;
 for(let seed=1;seed<2000;seed++){
  b=A.begin(p,q,deck,deck,C,seed,0);plans=b.sides.map(s=>s.hand.find(x=>x.id==='fire_dragon_x_apply')?.uid);if(plans.every(Boolean))break;
 }
 assert.ok(plans.every(Boolean));const final=structuredClone(b),effect=A.cardEffects(C.fire_dragon_x_apply,p),direct=Math.round(effect.damage*A.damageScale(C.fire_dragon_x_apply,p));
 for(const side of b.sides)side.hp=direct+1;
 A.lock(b,0,[plans[0]],C,1);A.lock(b,1,[plans[1]],C,1);A.advance(b,C,1);
 assert.equal(b.finished,true);assert.equal(b.reason,'knockout');assert.equal(b.winner,null);assert.deepEqual(b.sides.map(s=>s.hp),[0,0]);
 final.round=48;A.lock(final,0,[plans[0]],C,1);A.lock(final,1,[plans[1]],C,1);A.advance(final,C,1);
 assert.equal(final.reason,'round_limit');assert.equal(final.winner,null);assert.deepEqual(final.history[0].damage,[direct+effect.burn,direct+effect.burn]);assert.deepEqual(final.sides.map(s=>s.burn),[0,0]);
});
