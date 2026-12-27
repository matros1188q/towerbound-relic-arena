const assert=require('node:assert/strict');
const api=require('../combat-combos.js');
const cards=Object.values(require('../cards-expansion.js').cards);
assert.equal(cards.length,462);
assert.equal(Object.keys(api.FINISHERS).length,21);
for(const [branch,[,key]] of Object.entries(api.FINISHERS)){
 const id='release:'+branch;
 let count=0;
 for(const card of cards.filter(c=>c.branchId===branch)){
  const e=card.effects,ctx={...api.cardContext(card,e,card.cost),classId:card.classId,branch,playerBlock:5,
   kind:e.damage||e.damageAll?'attack':e.block?'defense':'skill',target:{hp:30,maxHp:40,[key]:2},hp:20,maxHp:30};
  const result=api.evaluate(ctx);
  if(result.once.includes(id)){
   count++;
   assert(result.consume.includes(key));
   for(const change of [{target:{hp:30,maxHp:40}},{used:{[id]:true}},{cardCost:0},{cardBranch:'other'}])
    assert(!api.evaluate({...ctx,...change}).once.includes(id),branch);
  }
 }
 assert(count>0,branch);
}
const react=(type,history=['defense'])=>api.evaluate({kind:'skill',cardWeak:1,target:{hp:20},intent:{type},history});
for(const type of ['heal','boss_summon','boss_guard','boss_mirror']){
 assert(react(type).interrupt);
 assert(!react(type,[]).interrupt);
}
assert(!react('boss_heavy').interrupt);
assert(api.evaluate({kind:'defense',history:['skill'],target:{},intent:{type:'boss_heavy'}}).once.includes('response:brace'));
const ui=require('node:fs').readFileSync(require.resolve('../rpg-rework-ui.js'),'utf8');
const rules=ui.slice(ui.indexOf('function planningAllowed()'),ui.indexOf('function showCardInspect('));
const end=ui.slice(ui.indexOf('const retained=[],discarded=[];for(const card of c.hand)'),ui.indexOf('window.TowerboundRunDeck?.cleanupExhaust(c);',ui.indexOf('const retained=[],discarded=[];for(const card of c.hand)')));
const finish=new Function('battle','c','window','trainingSession',rules+end);
for(const special of [false,true]){
 const battle={savedHandId:'a',guildRaid:special};
 const c={hand:[{instanceId:'a'},{instanceId:'b'},{instanceId:'c',retain:true},{instanceId:'d',ethereal:true}],discard:[],exhaustPile:[],currentEnergy:3};
 finish(battle,c,{});
 assert.deepEqual(c.hand.map(x=>x.instanceId),special?['c']:['a','c']);
 assert.equal(battle.savedEnergy,special?0:1);
 assert.equal(battle.savedHandId,null);
 assert.equal(c.exhaustPile.length,1);
}
console.log('OK: 462 cards, 21 finishers, counters and hand carry');

for(const [cardElement,target,id] of [['fire',{poison:1},'fumes'],['ice',{burn:1},'thermal'],['lightning',{weak:1},'arc']]){
 const ctx={kind:'attack',cardElement,target,others:1,cardCost:1};
 assert(api.evaluate(ctx).once.includes('response:'+id));
 assert(!api.evaluate({...ctx,used:{['response:'+id]:true}}).once.includes('response:'+id));
}
