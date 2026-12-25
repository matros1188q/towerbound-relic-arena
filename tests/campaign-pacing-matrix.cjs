'use strict';
const assert=require('node:assert/strict'),{create}=require('./campaign-pacing.test.cjs');
const balance=require('../configs/balance/bundle.json').configs,synergy=require('../deck-synergy.js');
async function fight(classId,branch,stage,kind,refine){
 const t=await create(classId,branch,stage,refine),{qa,c,engine,h}=t,initial=h.state();const max=engine.maxHp(c);
 // The Living Tower often presents one actual enemy, rather than a whole
 // traditional-floor group. Use an existing generated enemy and live stats.
 if(kind!=='boss'){
  const source=initial.enemies.find(e=>e.role==='poison')||initial.enemies[0],e={...source,index:0,type:kind,hp:1,maxHp:1,alive:true,shield:0,turnsTaken:0};
  const hp=Math.max(1,Math.round(engine.cardEnemyStats(c.id,stage,e).hp*synergy.enemyHpMultiplier(balance,e)));
  Object.assign(e,{hp,maxHp:hp});initial.enemies=[e];initial.targetIndex=0;initial.enemy=e;initial.enemyHp=initial.enemyMax=hp;c.run.stage.mobs=[{...e}];c.run.stage.killedIndices=[];c.run.stage.targetIndex=0;c.run.stage.enemyIndex=0;h.plan();
 }
 const startHp=h.state().enemies.reduce((s,e)=>s+e.hp,0);let rounds=1,usedBlock=0,usedHeal=0,actions=0,lastRound=1;const firstHp=c.run.playerHp;
 while(h.state()&&rounds<=25){
  const b=h.state();lastRound=b.round;if(b.actor?.type!=='player')break;
  if(c.run.playerHp<max*.28)qa.usePotion();
  for(let tries=0;tries<20&&h.state()?.actor?.type==='player';tries++){
   const current=h.state(),alive=current.enemies.filter(e=>e.alive&&e.hp>0);
   if(!alive.length)break;
   const enemy=alive.find(e=>e.role==='poison'&&e.type!=='boss')||alive.find(e=>e.type==='boss')||alive[0];if(current.targetIndex!==enemy.index)qa.setTarget(enemy.index);
   const incoming=alive.reduce((sum,e)=>sum+Math.max(0,Number(e.intent?.damage)||0),0),needed=Math.max(0,incoming-(Number(current.cardBlock)||0));
   let opts=c.hand.map((card,index)=>({card,index,p:h.preview(card,enemy)})).filter(x=>x.p&&!x.p.lock&&!x.p.deadFromCost&&!['curse','status'].includes(x.card.type)&&x.p.price.cost<=c.currentEnergy&&!x.p.effects.unplayable);
   if(!opts.length)break;
   const score=({p})=>{const effect=p.effects,damage=Object.values(p.byTarget).reduce((sum,r)=>sum+Number(r.damage||0)+.90*Number(r.shieldDamage||0),0),u=Number(p.heal)||0,hpPct=c.run.playerHp/max,defenseWeight=hpPct<.35?1.1:hpPct<.65?.45:.11,timerPressure=kind==='boss'&&current.round>=10?1.5:1;return(damage*timerPressure+defenseWeight*Math.min(needed,p.block||0)+u*(hpPct<.5?1.35:hpPct<.8?.4:.03)+(Number(effect.poison)||0)*enemy.maxHp*.018+(Number(effect.bleed)||0)*enemy.maxHp*.015+(Number(effect.burn)||0)*Math.max(1,enemy.maxHp*.004)+(Number(effect.draw)||0)*enemy.maxHp*(c.hand.length<=2?.026:.012)+(Number(effect.energy)||0)*enemy.maxHp*.055)/(p.price.cost+.65);};
   opts.sort((a,b)=>score(b)-score(a));const best=opts[0];if(score(best)<=0)break;
   const before=current.cardsPlayedThisTurn;qa.playCard(best.index);if(!h.state()||h.state().cardsPlayedThisTurn!==before){usedBlock+=best.p.block||0;usedHeal+=best.p.heal||0;actions++;}else break;
  }
  if(!h.state())break;qa.endTurn();rounds++;
 }
 return{classId,branch,stage,kind,refine,rounds:lastRound,win:!h.state()&&c.progress.highestEver>=stage,remainingPct:Math.round(100*c.run.playerHp/max),startHp,bossHp:kind==='boss'?initial.enemies.find(x=>x.type==='boss')?.hp:undefined,bossShield:kind==='boss'?initial.enemies.find(x=>x.type==='boss')?.shield:undefined,heroHp:max,usedBlock,usedHeal,actions,errors:t.errors};
}
(async()=>{const out=[];for(const [cls,d] of Object.entries(balance.classes.classes))for(const b of d.branches)if(!process.env.TB_PACING_ONLY||process.env.TB_PACING_ONLY.split(',').includes(cls+':'+b.id))for(const [stage,kind,refine] of [[29,'normal',0],[30,'boss',0],[100,'boss',5],[178,'normal',10],[178,'elite',10],[180,'boss',10],[249,'normal',15],[250,'boss',15]]){const x=await fight(cls,b.id,stage,kind,refine);out.push(x);assert.deepEqual(x.errors,[]);console.log(JSON.stringify(x));}for(const [stage,kind] of [[29,'normal'],[30,'boss'],[100,'boss'],[178,'normal'],[178,'elite'],[180,'boss'],[249,'normal'],[250,'boss']]){const rows=out.filter(x=>x.stage===stage&&x.kind===kind),rounds=rows.map(x=>x.rounds).sort((a,b)=>a-b),median=rounds[Math.floor(rounds.length/2)];const wins=rows.filter(x=>x.win).length;console.log('SUMMARY',JSON.stringify({stage,kind,cases:rows.length,wins,median,min:rounds[0],max:rounds.at(-1),averageHp:Math.round(rows.reduce((a,b)=>a+b.remainingPct,0)/rows.length)}));if(!process.env.TB_PACING_ONLY){assert.equal(rows.length,21);assert.equal(wins,21,'all builds can win '+stage+'/'+kind);if(kind==='normal')assert(median>=2&&median<=4,'normal median 2–4');if(kind==='elite')assert(median>=4&&median<=6,'elite median 4–6');if(kind==='boss'&&stage>=100)assert(median>=6&&median<=10,'boss median 6–10');}}})().catch(e=>{console.error(e);process.exitCode=1});
