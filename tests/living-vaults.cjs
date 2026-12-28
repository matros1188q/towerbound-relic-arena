const assert=require('node:assert/strict');
const A=require('../living-tower-adventures.js');
const rooms=new Set(),relics=new Set(),ctx={features:['vault'],silver:0};
const reload=x=>JSON.parse(JSON.stringify(x));
for(let seed=1;seed<=180;seed++){
 const m={seed,stage:10,currentNodeId:'x',living:{path:['start','x'],world:'real'},nodes:[
  {id:'x',type:'treasure',status:'current',next:['y']},
  {id:'y',type:'battle',layer:2,routeId:'safe',status:'locked',next:['b']},
  {id:'b',type:'boss',status:'locked',next:[]}
 ]};
 A.ensure(m);
 if(!A.offer(m,'x',ctx))continue;
 assert.equal(A.offer(m,'x',{features:[]}),null);
 const take=()=>A.resolve(m,'x','adv:vault-door',ctx,()=>true);
 assert(!A.resolve(m,'x','adv:vault-door',ctx,()=>false).ok);
 assert(take().ok);assert(!take().ok);
 m.nodes[0].status='cleared';
 const room=A.complete(m,'x',{outcome:'adventure_settled'}).branch;
 assert(A.isAvailable(m,room));rooms.add(room.vaultName);
 assert.deepEqual(m.nodes[0].next,['y',room.id]);
 assert(!A.frontier(m).changed);
 room.status='current';m.currentNodeId=room.id;m.living.path.push(room.id);
 const options=A.offer(m,room,ctx).choices;
 assert.equal(options.length,2);
 assert.deepEqual(A.offer(reload(m),room,ctx).choices,options);
 const normal=reload(m);
 normal.nodes.at(-1).status='cleared';
 assert(A.complete(normal,room,{outcome:'cache_claimed'}).changed);
 assert(!normal.living.adventures.curse);
 for(const choice of options){
  const copy=reload(m);
  const bind=()=>A.resolve(copy,room,choice.id,ctx,()=>true);
  const r=bind();assert(r.ok);assert.equal(r.effects.grantReward,null);assert(!bind().ok);
  copy.nodes.at(-1).status='cleared';
  A.complete(copy,room,{outcome:'adventure_settled'});
  const saved=reload(copy),id=saved.living.adventures.curse.id;
  relics.add(id);
  for(const node of saved.nodes.slice(1,3)){
   saved.currentNodeId=node.id;node.status='current';
   const plan=A.battlePlan(saved,node);
   assert.deepEqual([plan.hpMultiplier,plan.damageMultiplier,plan.extraDraw||0],{fang:[.92,1.07,0],bell:[1.1,.92,0],eye:[1,1.08,1]}[id]);
  }
  saved.completed=true;assert(A.finishFloor(saved).length);assert(!A.finishFloor(saved).length);
  assert(!A.battlePlan(saved,'b').curseName);
 }
}
assert.equal(rooms.size,3);assert.equal(relics.size,3);
const ui=require('node:fs').readFileSync(require.resolve('../rpg-rework-ui.js'),'utf8');
const code=ui.slice(ui.indexOf(' function campaignSeal('),ui.indexOf(' function applyLocationCardAction('));
const enabled=ui.slice(ui.indexOf('function bossReactionEnabled('),ui.indexOf('function bossReactionGuide('));
const run=new Function('window','battle','engine','bossArchetypeForStage','trainingSession','drawCards','trackStatusValue','logCombatEvent',enabled+code+';return applyBossSeal');
const ids=['abyss-queen','ash-patriarch','bone-colossus','ice-abbot','mirror-executioner','root-titan','soul-devourer','void-hunter-boss','crimson-regent','heart-of-tower',...Array.from({length:20},(_,i)=>'warden-'+(20+i))];
for(const id of ids){
 const boss={type:'boss',alive:true,hp:100},battle={enemies:[boss],cardBlock:0,guildRaid:true},c={run:{stage:{expedition:true}},hand:[]};
 const play=run({TowerboundLivingAdventures:A},battle,{maxHp:()=>100},()=>({id}),null,()=>c.hand.push(1),(b,k,v)=>b[k]=v,()=>{});
 const seal=A.bossSeal(id),action={previousKind:seal.first,kind:seal.last,cost:1},hits=new Set([boss]);
 assert(!play(c,action,hits));battle.guildRaid=false;
 assert(!play(c,{...action,cost:0},hits));
 assert(!play(c,{...action,previousKind:undefined},hits));
 if(action.kind==='attack')assert(!play(c,action,new Set([{}])));
 assert(play(c,action,hits));assert(!play(c,action,hits));
 assert.equal({draw:c.hand.length,weak:boss.weak,block:battle.cardBlock}[seal.reward],seal.reward==='block'?8:1);
 battle.enemies=reload(battle.enemies);assert(!play(c,action,new Set(battle.enemies)));
}
console.log('OK: 3 vaults, 3 curses, 30 seal profiles');
