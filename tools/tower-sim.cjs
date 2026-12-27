// Run from the repository root with Node. Instrument a private copy only.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),file=path.join(root,'rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
const cards=Object.values(require('../cards-expansion.js').cards);
const seedRand=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const source=fs.readFileSync(file,'utf8').replace('return{state,balance,chronicleShopView','return{simulateAutoCardStage,state,balance,chronicleShopView')
.replace('const best=candidates[0];if(!best||best.score<=0)break;',`
 const rawValue=item=>{const fx=autoEffects(item.card);return (fx.damage||0)*(fx.hits||1)+(fx.damageAll||0)*alive().length+(fx.damagePerEnergy||0)*energy;};
 if(options.policy==='damage')candidates.sort((a,b)=>rawValue(b)-rawValue(a));
 const best=options.policy==='random'?candidates[Math.floor(options.pick()*candidates.length)]:candidates[0];
 if(!best||options.policy==='tactic'&&best.score<=0)break;`);
assert(source.includes('options.pick()'));
const m=new Module(file);m.filename=file;m.paths=module.paths;m._compile(source,file);
const policies=['random','damage','tactic'],results=[];
for(const branch of new Set(cards.map(c=>c.branchId))){
 const pool=cards.filter(c=>c.branchId===branch),classId=pool[0].classId;
 const totals=policies.map(()=>({wins:0,bosses:0,turns:0,hp:0}));
 for(let stage=1;stage<=250;stage++){
  const seed=stage*997+17;
  for(const [i,policy] of policies.entries()){
   const engine=m.exports.createEngine(balance,{random:seedRand(seed),pick:seedRand(seed+1),policy});
   engine.createCharacter('Tester',classId);
   const c=engine.state.characters[0];c.branch=branch;c.level=Math.ceil(stage/3);c.progress.currentStage=stage;
   c.run.playerHp=engine.maxHp(c);
   c.deck=[0,1,2,3,4,5,6,7,9,10,13,14,15,17,18].map(k=>({...pool[k],instanceId:'test'+k}));
   const plan=engine.stagePlan(c,stage);
   const f=engine.simulateAutoCardStage(c,stage,plan,engine.getCombatStats(c)),t=totals[i];
   t.wins+=Number(f.won);t.bosses+=Number(f.won&&plan.boss);t.turns+=f.turns;t.hp+=Math.max(0,f.hpPct);
  }
 }
 results.push({branch,totals});
 console.log(branch,totals.map(t=>t.wins+'/'+t.bosses).join(' '));
}
console.log(policies.map((p,i)=>[p,...['wins','bosses','turns','hp'].map(k=>Math.round(results.reduce((a,r)=>a+r.totals[i][k],0)))]));
