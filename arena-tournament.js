/* One deterministic finite-deck resolver for online and AI duels. No Tower state is mutated. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;root.TowerboundArenaTournament=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const VERSION=1,DECK_SIZE=20,ROUND_MS=30000,MATCHES=10,MAX_ROUNDS=48,copy=x=>JSON.parse(JSON.stringify(x)),n=x=>Number.isFinite(Number(x))?Number(x):0,clamp=(x,a,b)=>Math.max(a,Math.min(b,n(x)));
function hash(s){let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h>>>0;}
function rand(seed){let x=hash(seed)||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function shuffle(xs,seed){const a=[...xs],r=rand(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function allowed(c){return !!c&&!['curse','status'].includes(c.type)&&!c.effects?.unplayable;}
function available(owned,C){return [...new Set(['strike','defend','dash',...(Array.isArray(owned)?owned:[])])].filter(id=>allowed(C[id]));}
function limit(id,C){return ['strike','defend','dash'].includes(id)?7:C[id]?.rarity==='legendary'||C[id]?.eliteTrophy?1:2;}
function validateDeck(deck,owned,C){if(!Array.isArray(deck)||deck.length!==DECK_SIZE)throw Error('Нужно ровно 20 карт');const valid=new Set(available(owned,C)),counts={};for(const id of deck){if(typeof id!=='string'||!valid.has(id))throw Error('Карта не открыта: '+id);if((counts[id]=(counts[id]||0)+1)>limit(id,C))throw Error('Слишком много копий: '+C[id].name);}return [...deck];}
// A draft is a temporary run-owned deck, never an unlock or a saved hero deck.
const DRAFT_VERSION=1,LOSS_LIMIT=3;
function createDraft(profile,C,seed){
 const pool=available(Object.keys(C),C).sort();
 if(pool.length<DECK_SIZE+2||pool.reduce((a,id)=>a+limit(id,C),0)<DECK_SIZE)throw Error('Недостаточно карт для драфта');
 if(typeof seed!=='string'||!seed)throw Error('Недопустимый драфт');
 return {version:DRAFT_VERSION,seed,classId:String(profile.classId||''),pool,picks:[]};
}
function draftOffer(d,C){
 if(!d||d.version!==DRAFT_VERSION||!Array.isArray(d.pool)||!Array.isArray(d.picks)||d.picks.length>DECK_SIZE)throw Error('Драфт недоступен');
 if(d.picks.length===DECK_SIZE)return [];
 const counts={};for(const id of d.picks)counts[id]=(counts[id]||0)+1;
 const legal=shuffle([...new Set(d.pool)].filter(id=>allowed(C[id])&&(counts[id]||0)<limit(id,C)).sort(),d.seed+':offer:'+d.picks.length);
 if(legal.length<3)throw Error('Недостаточно вариантов драфта');
 // One random native card (when available) and two other random legal cards:
 // the draft regularly presents a meaningful class choice without forced picks.
 const native=legal.find(id=>C[id].classId===d.classId),offer=native?[native,...legal.filter(id=>id!==native).slice(0,2)]:legal.slice(0,3);
 return shuffle(offer,d.seed+':order:'+d.picks.length);
}
function pickDraft(d,step,id,C){
 if(!Number.isInteger(step)||step!==d?.picks?.length||step>=DECK_SIZE)throw Error('Этот выбор уже обновился');
 if(typeof id!=='string'||!draftOffer(d,C).includes(id))throw Error('Выбери одну из предложенных карт');
 return {...d,picks:[...d.picks,id]};
}
function draftBotDeck(profile,C,seed){
 let d=createDraft(profile,C,String(seed)+':bot');
 const r=rand(String(seed)+':bot-choice');
 while(d.picks.length<DECK_SIZE){
  const best=draftOffer(d,C).map(id=>{const c=C[id],e=c.effects||{};return{id,score:r()*4+(isNative(c,profile)?2:0)+(n(e.damage)+n(e.damageAll)+n(e.damagePerEnergy)*2+n(e.block)*.65+n(e.heal)*.9+n(e.draw)*2+n(e.energy)*2+n(e.poison)+n(e.bleed))/(1+Math.max(0,n(c.cost)))};}).sort((a,b)=>b.score-a.score)[0];
  d=pickDraft(d,d.picks.length,best.id,C);
 }
 return validateDeck(d.picks,d.pool,C);
}
function runComplete(results,drafted=false){return results.length>=MATCHES||drafted&&results.filter(r=>r.won===false).length>=LOSS_LIMIT;}
function resultPoints(winPoints,lossPoints,completed,won,drafted=false,reason=''){
 const base=won===true?winPoints:won===false?lossPoints:0;
 if(drafted&&reason==='forfeit'&&won===false)return 0;
 return Math.max(0,n(base))*(drafted?Math.max(1,Math.min(MATCHES,Math.floor(n(completed))+1)):1);
}
function isNative(card,p){return card.classId===p.classId&&card.classId!=='common';}
function cardEffects(card,p,instance={}){const e=copy(instance.upgraded&&card.upgradedEffects?card.upgradedEffects:card.effects||{});if(isNative(card,p)){for(const [k,v] of Object.entries(p.nativeBonuses?.[card.id]||{}))if(Number.isFinite(v))e[k]=n(e[k])+v;const percent=clamp(p.nativePercent?.[card.id],0,4);if(percent)for(const k of ['damage','damageAll','damagePerEnergy','damagePerPoison','damagePerBleed','damageMissingHp'])if(n(e[k])>0)e[k]*=1+percent;}
if(n(e.damage)>0)e.damage+=n(instance.damageBonus);if(n(e.block)>0)e.block+=n(instance.blockBonus);if(n(instance.magic)>0){if(n(e.damage)>0)e.damage+=n(instance.magic);if(n(e.block)>0)e.block+=n(instance.magic);}return e;}
function damageScale(card,p){return isNative(card,p)?clamp((1+Math.max(0,n(p.attack))/100)*clamp(p.damageMultiplier||1,.1,10),1,1000):1;}
function deckFor(owned,C,p,seed){const pool=available(owned,C),r=rand(seed),list=[],counts={};if(!pool.length)throw Error('Нет карт');const priority=()=>pool.map(id=>({id,score:r()+ (isNative(C[id],p)?.8:0)+(n(C[id].effects?.damage)>0?.25:0)})).sort((a,b)=>b.score-a.score);while(list.length<DECK_SIZE){let picked=false;for(const x of priority()){if((counts[x.id]||0)>=limit(x.id,C))continue;list.push(x.id);counts[x.id]=(counts[x.id]||0)+1;picked=true;if(list.length===DECK_SIZE)break;}if(!picked)throw Error('Недостаточно открытых карт');}return list;}
function draw(s,count){for(let i=0;i<Math.max(0,Math.floor(count))&&s.draw.length&&s.hand.length<12;i++)s.hand.push(s.draw.shift());}
function side(profile,deck,seed,label){const p=copy(profile);const maxHp=Math.max(1,Math.round(n(p.maxHp)));const s={profile:p,hp:maxHp,maxHp,hand:[],draw:shuffle(deck,seed).map((id,i)=>({id,uid:label+'-'+i})),discarded:0,generated:0,energy:3,block:0,poison:0,bleed:0,burn:0,weak:0,vulnerable:0,strength:0,dexterity:0,spellPower:0,nextAttack:0,fury:0,charges:0,ravenUsed:false,plan:null};draw(s,5);if(p.familiar){const roll=rand(seed+':familiar')();if(p.familiar==='bat'&&roll<.10){draw(s,1);s.familiarEvent='Дополнительная карта';}if(p.familiar==='golem'&&roll<.10){s.block=Math.floor(maxHp*.03);s.familiarEvent='Стартовая броня +'+s.block;}if(p.familiar==='wolf'&&roll<.10){s.hp=Math.min(maxHp,s.hp+Math.floor(maxHp*.05));s.familiarEvent='Восстановление здоровья (полное ОЗ)';}if(p.familiar==='owl'&&roll<.10){s.owl=true;s.familiarEvent='Слабость соперника';}}return s;}
function begin(p1,p2,deck1,deck2,C,seed,now){validateDeck(deck1,p1.owned,C);validateDeck(deck2,p2.owned,C);const sides=[side(p1,deck1,seed+':a','a'),side(p2,deck2,seed+':b','b')];if(sides[0].owl)sides[1].weak++;if(sides[1].owl)sides[0].weak++;return{version:VERSION,seed:String(seed),round:1,deadline:n(now)+ROUND_MS,sides,history:[],finished:false,winner:null};}
function cost(card,s,energy,round,uid,seed){let base=card.costX||card.isXCost?energy:Math.max(0,Math.floor(n(card.cost)));if(!(card.costX||card.isXCost)&&isNative(card,s.profile))base=Math.max(0,base-Math.max(0,Math.floor(n(s.profile.costReduction?.[card.id]))));let raven=false;if(base>0&&!(card.costX||card.isXCost)&&s.profile.familiar==='raven'&&!s.ravenUsed&&(seed===undefined?s.hand.find(x=>x.uid===uid)?.ravenFree===true:rand(seed+':'+s.profile.id+':'+round+':'+uid)()<.05)){base=0;raven=true;}return{base,raven};}
function evaluatePlan(b,index,uids,C){if(!Array.isArray(uids)||uids.length>12||new Set(uids).size!==uids.length)throw Error('Недопустимый набор карт');const s=copy(b.sides[index]),rows=[],spent=new Set();let energy=s.energy;for(const uid of uids){const card=s.hand.find(x=>x.uid===uid),def=card&&C[card.id];if(!allowed(def))throw Error('Карта не в руке');const e=cardEffects(def,s.profile,card),price=cost(def,s,energy,b.round,uid,b.seed);if(price.base>energy)throw Error('Недостаточно энергии');energy-=price.base;if(price.raven)s.ravenUsed=true;energy=Math.min(12,energy+Math.max(0,Math.floor(n(e.energy))));rows.push({uid,id:card.id,cost:price.base,raven:price.raven});spent.add(uid);
 // Whole-hand upgrades have a guaranteed result and can fund later cards in this plan.
 // Random partial upgrades intentionally do not increase the selectable energy budget.
 const eligible=s.hand.filter(x=>!spent.has(x.uid)&&!x.upgraded&&C[x.id]?.upgradedEffects);
 if(n(e.upgradeHand)>=99)for(const x of eligible)x.upgraded=true;
 }return{rows,energy};}
function lock(b,index,uids,C,now){if(b.finished||![0,1].includes(index)||b.sides[index].plan!==null||n(now)>b.deadline)throw Error('Ход уже закрыт');const plan=evaluatePlan(b,index,uids,C);b.sides[index].plan=plan.rows;return b;}
function canPlay(b,index,uids,C){try{return{valid:true,...evaluatePlan(b,index,uids,C)}}catch(e){return{valid:false,reason:e.message}};}
function botPlan(b,index,C){const s=b.sides[index],enemy=b.sides[1-index],r=rand(b.seed+':ai:'+index+':'+b.round),chosen=[];const cards=s.hand.map(x=>{const c=C[x.id],e=cardEffects(c,s.profile,x);let score=(n(e.damage)+n(e.damageAll)+n(e.damagePerEnergy)*2+n(e.poison)*2+n(e.bleed)*2)*damageScale(c,s.profile)+n(e.block)*(s.hp/s.maxHp<.45?2:1.1)+Math.min(s.maxHp-s.hp,n(e.heal))*1.6+n(e.draw)*2+n(e.energy)*4+n(e.strength)*2+n(e.dexterity)*2+n(e.weak)*1.5+n(e.vulnerable)*1.5+n(e.damageMissingHp)*(s.maxHp-s.hp)+n(e.damagePerPoison)*enemy.poison+n(e.damagePerBleed)*enemy.bleed+r()*2;return{x,score,c};}).sort((a,b)=>b.score-a.score);for(const row of cards){if(row.score<=0)continue;const trial=[...chosen,row.x.uid];if(canPlay(b,index,trial,C).valid)chosen.push(row.x.uid);}return chosen;}
function prepare(b,index,C){const s=b.sides[index],other=b.sides[1-index],plan=s.plan||[],used=new Set(plan.map(x=>x.uid));const out={damage:0,pierce:0,heal:0,poison:0,bleed:0,burn:0,weak:0,vulnerable:0,cards:[],draw:0,strength:0,dexterity:0,spellPower:0,nextAttack:0,fury:0,selfWeak:0};let strength=s.strength,dex=s.dexterity,spell=s.spellPower,next=s.nextAttack,fury=s.fury,charges=s.charges;
for(let idx=0;idx<plan.length;idx++){const row=plan[idx],card=s.hand.find(x=>x.uid===row.uid),def=C[row.id],e=cardEffects(def,s.profile,card),native=isNative(def,s.profile);out.cards.push(def.id);if(row.raven){s.ravenUsed=true;s.familiarEvent='Ворон: карта без расхода энергии';}
 const attack=n(e.damage)+n(e.damageAll)+n(e.damagePerEnergy)*row.cost+n(e.damagePerPoison)*other.poison+n(e.damagePerBleed)*other.bleed+n(e.damageMissingHp)*(s.maxHp-s.hp)+n(e.damagePerCardPlayed)*idx+n(e.bonusDamageIfBlock)*(s.block>0?1:0);if(attack>0){let dmg=(attack+(native?strength+next+spell:0))*Math.max(1,n(e.hits)||1)*damageScale(def,s.profile)*(s.weak>0?.75:1)*(other.vulnerable>0?1.5:1);if(native&&n(e.finisher)&&charges>=3){dmg*=3;charges-=3;}if(native&&rand(b.seed+':crit:'+index+':'+b.round+':'+row.uid)()<clamp(s.profile.critChance,0,.8))dmg*=clamp(s.profile.critMultiplier||1.75,1,4);if(native){next=0;if(s.profile.classId==='duelist')charges=Math.min(3,charges+1);if(fury>0)dmg*=1+Math.min(.5,fury*.05);}if(e.ignoreArmor)out.pierce+=Math.round(dmg);else out.damage+=Math.round(dmg);}
 let block=Math.max(0,n(e.block)+(n(e.block)>0&&native?dex:0));if(native)block*=1+Math.max(0,n(s.profile.defense))/100;s.block+=Math.round(block);
 out.heal+=Math.round((n(e.heal)+n(e.healPerBleed)*other.bleed)*(native?clamp(s.profile.healingMultiplier||1,0,10):1));for(const k of ['poison','bleed','burn','weak','vulnerable'])out[k]+=Math.max(0,n(e[k]));if(other.poison>0)out.bleed+=n(e.conditionalBleed);out.selfWeak+=n(e.endTurnPlayerWeak);
 if(native){strength+=n(e.strength);dex+=n(e.dexterity);spell+=n(e.spellPower);next+=n(e.nextAttackDamage);fury+=n(e.fury);}else { // Intrinsic permanent card effects also work when borrowed, but only on the borrowed card's side.
  strength+=n(e.strength);dex+=n(e.dexterity);spell+=n(e.spellPower);next+=n(e.nextAttackDamage);fury+=n(e.fury);
 }
 out.draw+=Math.max(0,n(e.draw));for(const otherCard of s.hand){if(otherCard.uid===card.uid||used.has(otherCard.uid)&&plan.findIndex(v=>v.uid===otherCard.uid)<idx)continue;if(e.buffHand){otherCard.damageBonus=n(otherCard.damageBonus)+n(e.buffHand.damage);otherCard.blockBonus=n(otherCard.blockBonus)+n(e.buffHand.block);}}
 let upgrades=Math.floor(n(e.upgradeHand));for(const otherCard of shuffle(s.hand.filter(x=>x.uid!==card.uid&&!(used.has(x.uid)&&plan.findIndex(v=>v.uid===x.uid)<idx)&&!x.upgraded&&C[x.id]?.upgradedEffects),b.seed+':'+b.round+':'+card.uid)){if(upgrades--<=0)break;otherCard.upgraded=true;}
 const generators=card.upgraded&&Array.isArray(def.upgradedGenerateCards)?def.upgradedGenerateCards:Array.isArray(def.generateCards)?def.generateCards:def.generate?[{id:def.generate,count:1}]:[];for(const g of generators){for(let i=0;i<Math.min(5,n(g.count))&&s.generated<40&&allowed(C[g.id]);i++)s.hand.push({id:g.id,uid:'g'+index+'-'+(++s.generated),fresh:true});}
 // The selected card is spent permanently; growth cannot cause a shuffle or a duplicate.
 if(e.selfDiscard){const candidate=s.hand.find(x=>x.uid!==card.uid&&!used.has(x.uid));if(candidate)used.add(candidate.uid);}
}
s.strength=strength;s.dexterity=dex;s.spellPower=spell;s.nextAttack=next;s.fury=fury;s.charges=charges;
const kept=s.hand.filter(x=>!used.has(x.uid));s.discarded+=s.hand.length-kept.length;s.hand=kept.map(x=>{delete x.fresh;return x;});return out;}
function advance(b,C,now){if(b.finished)return b;if(n(now)<b.deadline&&b.sides.some(s=>s.plan===null))return b;const s=b.sides;for(const side of s)if(side.plan===null)side.plan=[];const a=prepare(b,0,C),z=prepare(b,1,C),p=[a,z],damage=[0,0];for(let i=0;i<2;i++){const own=s[i],incoming=p[1-i],out=p[i];const hit=Math.max(0,incoming.damage-own.block)+incoming.pierce;const reduction=clamp(own.profile.damageReduction,0,.75);const direct=Math.round(hit*(1-reduction));own.block=Math.max(0,own.block-incoming.damage);own.hp=Math.min(own.maxHp,own.hp+out.heal);own.hp=Math.max(0,own.hp-direct);damage[i]=direct;}
for(let i=0;i<2;i++){const own=s[i],incoming=p[1-i],out=p[i];for(const k of ['poison','bleed','weak','vulnerable'])own[k]=Math.min(100,Math.max(0,own[k]-1)+incoming[k]+(k==='weak'?out.selfWeak:0));const burn=Math.min(100,Math.max(0,n(incoming.burn)));const dot=Math.round(own.poison+own.bleed+burn);own.burn=0;own.hp=Math.max(0,own.hp-dot);damage[i]+=dot;}
b.history.push({round:b.round,cards:[a.cards,z.cards],damage,heals:[a.heal,z.heal],hp:s.map(x=>x.hp)});
const exhausted=s.every(x=>x.draw.length===0&&x.hand.length===0);if(s.some(x=>x.hp<=0)||exhausted||b.round>=MAX_ROUNDS){b.finished=true;b.winner=s[0].hp===s[1].hp?null:s[0].hp>s[1].hp?0:1;b.reason=s.some(x=>x.hp<=0)?'knockout':exhausted?'exhaustion':'round_limit';return b;}
for(let i=0;i<2;i++){const side=s[i];side.plan=null;side.block=0;side.energy=3;draw(side,Math.max(0,5-side.hand.length));draw(side,p[i].draw);}b.round++;b.deadline=n(now)+ROUND_MS;return b;}
function publicProfile(p){const{owned,nativeBonuses,nativePercent,costReduction,...pub}=p;return pub;}
function view(b,index){const own=b.sides[index],enemy=b.sides[1-index],pub=s=>({profile:publicProfile(s.profile),hp:s.hp,maxHp:s.maxHp,block:s.block,poison:s.poison,bleed:s.bleed,burn:s.burn,weak:s.weak,vulnerable:s.vulnerable,remaining:s.draw.length+s.hand.length,familiarEvent:s.familiarEvent||null,handCount:s.hand.length,locked:s.plan!==null});return{round:b.round,deadline:b.deadline,finished:b.finished,winner:b.winner===null?null:b.winner===index?'win':'loss',reason:b.reason||null,own:{...pub(own),hand:own.hand.map(card=>({...copy(card),...(own.profile.familiar==='raven'?{ravenFree:!own.ravenUsed&&rand(b.seed+':'+own.profile.id+':'+b.round+':'+card.uid)()<.05}:{})})),energy:own.energy,ravenUsed:own.ravenUsed,plan:own.plan?copy(own.plan):null,profile:copy(own.profile)},opponent:pub(enemy),history:b.history.slice(-6).map(x=>({...x,cards:[x.cards[index],x.cards[1-index]],damage:[x.damage[index],x.damage[1-index]],heals:[x.heals[index],x.heals[1-index]],hp:[x.hp[index],x.hp[1-index]]}))};}
return Object.freeze({VERSION,DECK_SIZE,ROUND_MS,MATCHES,DRAFT_VERSION,LOSS_LIMIT,createDraft,draftOffer,pickDraft,draftBotDeck,runComplete,resultPoints,allowed,available,limit,validateDeck,cardEffects,damageScale,botDeck:deckFor,begin,lock,canPlay,botPlan,advance,view,rand,shuffle});});
