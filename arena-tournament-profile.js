/* Shared profile extraction from an existing, canonical game save; no writes to the hero. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;root.TowerboundArenaProfile=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';const n=x=>Number.isFinite(Number(x))?Number(x):0;
const effects=['Damage','Bleed','Poison','Burn','Weak','Vulnerable','Block','Heal','Draw','Fury','SpellPower','NextAttackDamage','DamagePerPoison','DamagePerBleed','HealPerBleed','Energy'];
function profile(engine,c,C,nodes){const stats=engine.getCombatStats(c),owned=[...new Set(['strike','defend','dash',...(engine.state.account.unlockedCards||[]),...engine.state.characters.flatMap(x=>x.unlockedCards||[])])].filter(id=>C[id]&& !['curse','status'].includes(C[id].type)&&!C[id].effects?.unplayable);const tree={},ranks=c.talentTree?.ranks||{};for(const node of nodes||[]){if(node.classId!==c.classId)continue;const rank=Math.max(0,Math.min(n(node.maxRank)||n(node.maxRanks)||10,n(ranks[node.id])));for(const[k,v]of Object.entries(node.effect||{}))tree[k]=(tree[k]||0)+n(v)*rank;}
const nativeBonuses={},nativePercent={},costReduction={};for(const id of owned){const card=C[id];if(card.classId!==c.classId)continue;const e={};for(const k of effects){const v=n(tree['card'+k+'_'+id]);if(v)e[k[0].toLowerCase()+k.slice(1)]=v;}const eq=engine.getEquipmentCardBonus?.(c.id,card);if(eq?.effect&&n(eq.amount)>0)e[eq.effect]=n(e[eq.effect])+n(eq.amount);if(tree.poisonStacks&&/poison|яд|отрав/i.test(id+' '+card.name))e.poison=n(e.poison)+n(tree.poisonStacks);if(tree.bleedStacks&&/bleed|кров|рана/i.test(id+' '+card.name))e.bleed=n(e.bleed)+n(tree.bleedStacks);if(Object.keys(e).length)nativeBonuses[id]=e;if(tree['cardDamagePercent_'+id])nativePercent[id]=n(tree['cardDamagePercent_'+id]);if(tree['cardCostReduction_'+id]||tree.cardCostReduction)costReduction[id]=Math.max(0,n(tree['cardCostReduction_'+id])+n(tree.cardCostReduction));}
const familiar=engine.familiarOffer?.(c.id)?.selected||null;return{id:String(c.id),name:String(c.name).slice(0,24),classId:c.classId,branch:c.branch||null,gender:c.gender||'male',level:n(c.level)||1,bp:Math.max(1,Math.round(engine.combatPower(c))),maxHp:Math.max(1,Math.round(stats.maxHp)),attack:Math.max(0,n(stats.attack)),defense:Math.max(0,n(stats.defense)),damageMultiplier:Math.max(.1,n(stats.damageMultiplier)||1),critChance:Math.max(0,n(stats.critChance)+n(tree.critChance)),critMultiplier:Math.max(1,n(stats.critMultiplier)||1.75),damageReduction:Math.min(.75,Math.max(0,n(stats.damageReduction))),healingMultiplier:n(stats.healingMultiplier)||1,nativeBonuses,nativePercent,costReduction,familiar,owned};}
function bot(p,C,A,seed,classes){const r=A.rand(seed),names=['Морвен','Сайрен','Астериус','Воронар','Тальмор','Ноктюрн','Эльвар','Дракор','Кайрос','Варрик','Лиандра','Равенна','Серис','Мираэль'];const titles=['из Пепла','из Тени','из Бездны','из Кузни','из Льда','из Башни'];const pick=a=>a[Math.floor(r()*a.length)],pool=[...new Set(p.owned.map(id=>C[id]?.classId).filter(x=>classes[x]))];const classId=pick(pool.length?pool:[p.classId]),branches=classes[classId]?.branches||[],branch=p.level>=10&&branches.length?(p.classId===classId?p.branch:(pick(branches)?.id||null)):null;const min=Math.ceil(p.bp*.85),max=Math.floor(p.bp*1.15),bp=min+Math.floor(r()*(max-min+1)),factor=bp/p.bp,gender=r()<.5?'female':'male';return{...p,id:'arena-ai-'+seed,name:pick(names)+' '+pick(titles),bot:true,classId,branch,gender,bp,maxHp:Math.max(1,Math.round(p.maxHp*factor)),attack:p.attack*factor,defense:p.defense*factor,nativeBonuses:classId===p.classId?p.nativeBonuses:{},nativePercent:classId===p.classId?p.nativePercent:{},costReduction:classId===p.classId?p.costReduction:{},familiar:p.familiar,owned:[...p.owned]};}
// League is intentionally independent of the save-derived economy. Purchased items,
 // familiar perks, talents and unlocks remain useful in Tower/practice, never in ranked.
const CLASSES=new Set(['assassin','destroyer','bishop','dragonkin','elemental','duelist','shaman']);
function rankedProfile(c,C,A){
 const classId=String(c.classId);if(!CLASSES.has(classId))throw Error('Неизвестный класс героя');
 return {id:String(c.id),name:String(c.name||'Герой').slice(0,24),classId,branch:null,gender:c.gender==='female'?'female':'male',level:1,bp:1000,mode:'ranked',maxHp:100,attack:15,defense:0,damageMultiplier:1,critChance:0,critMultiplier:1.75,damageReduction:0,healingMultiplier:1,nativeBonuses:{},nativePercent:{},costReduction:{},familiar:null,owned:A.available(Object.keys(C),C)};
}
function rankedBot(p,C,A,seed,classes){
 const identity=bot(p,C,A,seed,classes);
 return {...rankedProfile(identity,C,A),bot:true,id:identity.id};
}
function season(now=Date.now()){
 const d=new Date(now);if(!Number.isFinite(d.getTime()))throw Error('Недопустимая дата сезона');
 d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
 const startsAt=d.toISOString(),id=startsAt.slice(0,10);d.setUTCDate(d.getUTCDate()+7);
 return {id,startsAt,endsAt:d.toISOString()};
}
return Object.freeze({profile,bot,rankedProfile,rankedBot,season});});
