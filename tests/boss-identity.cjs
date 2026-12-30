const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs');const source=fs.existsSync(__dirname+'/../combat-depth.js')?'..':'../hearth-endurance-v1927/site';
const D=require(source+'/combat-depth.js');
const E=require(source+'/enemy-cards.js');
const api=require(fs.existsSync(__dirname+'/../boss-identity.js')?'../boss-identity.js':'./boss-identity.js');
test('all 30 real profiles have unique bilingual identity and bounded color',()=>{
 const ids=Object.keys(D.BOSS_REACTIONS);assert.equal(ids.length,30);
 const names=new Set();
 for(const id of ids){const p=api.identity(id);assert.ok(p,id);assert.match(p.color,/^#[0-9a-f]{6}$/i);assert.ok(p.ru);assert.ok(p.en);names.add(p.ru);}
 assert.equal(names.size,30);assert.equal(api.identity('unknown'),null);
});
test('signature and phase repertoire come from current actual game definitions',()=>{
 for(const id of Object.keys(D.BOSS_REACTIONS)){
  for(const phase of [1,2,3,4]){
   const reaction=D.BOSS_REACTIONS[id],enemy={type:'boss',bossArchetype:id,phase,enemyCardDeck:{bossMini:{profile:id,phase}},intent:{type:'boss_heavy',bossMiniPhase:phase}};
   const original=JSON.stringify(enemy),m=api.model({enemy,id,phaseText:'Фаза '+phase+' · '+reaction.name+': '+reaction.hint,reactions:D.BOSS_REACTIONS,enemyCards:E});
   if(phase<4){assert.equal(m.signature.name,reaction.name);assert.equal(m.signature.hint,reaction.hint);}else assert.equal(m.signature,null);
   assert.deepEqual(m.repertoire,E.bossPhaseGuide(id,phase,enemy.intent).planned);assert.equal(m.phase,phase);assert.equal(JSON.stringify(enemy),original);
  }
 }
});
test('raid, unknown, ordinary enemies and unavailable counter rules do not lie',()=>{
 assert.equal(api.model({enemy:{type:'normal'},id:'abyss-queen'}),null);
 assert.equal(api.model({enemy:{type:'boss'},id:'unknown'}),null);
 assert.equal(api.model({enemy:{type:'boss'},id:'abyss-queen',raid:true}),null);
 const enemy={type:'boss',bossArchetype:'abyss-queen',phase:4,enemyCardDeck:{bossMini:{profile:'abyss-queen',phase:3}}};
 const m=api.model({enemy,id:'abyss-queen',phaseText:'Фаза 4',reactions:D.BOSS_REACTIONS,enemyCards:E});
 assert.equal(m.signature,null);assert.deepEqual(m.repertoire,[]);
});
test('never suggest a planned deck for stale phase or foreign archetype',()=>{
 const enemy={type:'boss',bossArchetype:'ice-abbot',phase:2,enemyCardDeck:{bossMini:{profile:'bone-colossus',phase:2}}};
 assert.deepEqual(api.model({enemy,id:'ice-abbot',reactions:D.BOSS_REACTIONS,enemyCards:E}).repertoire,[]);
 assert.equal(api.model({enemy,id:'root-titan',reactions:D.BOSS_REACTIONS,enemyCards:E}),null);
});
