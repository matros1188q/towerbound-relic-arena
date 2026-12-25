/* Bounded combat receipts: only observed deltas, no simulated damage or new game state. */
(function(root){
 "use strict";
 const MAX_RECEIPTS=60,MAX_TURNS=24;
 const num=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
 const text=(x,n=120)=>String(x??"").slice(0,n);
 const statuses={poison:"Яд",bleed:"Кровотечение",burn:"Горение",weak:"Слабость",vulnerable:"Уязвимость",stunned:"Оглушение",reflectTurns:"Отражение"};
 const heroStatuses={poisonStacks:"Яд",playerBleed:"Кровотечение",playerWeakTurns:"Слабость"};
 const stat=(o,keys)=>Object.fromEntries(Object.keys(keys).map(k=>[k,num(o?.[k])]));
 function snapshot(c,b){return {hp:num(c?.run?.playerHp),energy:num(c?.currentEnergy),block:num(b?.cardBlock),hand:(c?.hand||[]).length,hero:stat(b,heroStatuses),
  foes:(b?.enemies||[]).filter(Boolean).map(e=>({index:Number(e.index),name:text(e.name||e.mobId||e.role||"Враг",55),hp:num(e.hp),shield:num(e.shield),...stat(e,statuses)}))};}
 function begin(side,card,actor,cost,c,b){
  return{side:side==="enemy"?"enemy":"hero",cardId:text(card?.id,100),name:text(card?.name||"Карта",100),description:text(card?.description||card?.text||"",400),actor:text(actor,70),cost:num(cost),round:Math.max(1,num(b?.round)),before:snapshot(c,b),hits:[],received:0,heroBlocked:0,done:false};
 }
 function hit(f,target,damage,absorbed){if(!f||f.done)return;const d=num(damage),a=num(absorbed);if(!d&&!a)return;let row=f.hits.find(x=>x.index===Number(target?.index));if(!row){row={index:Number(target?.index),name:text(target?.name||target?.mobId||target?.role||"Враг",55),damage:0,absorbed:0};f.hits.push(row);}row.damage+=d;row.absorbed+=a;}
 function heroDamage(f,amount){if(f&&!f.done)f.received+=num(amount);}
 function heroBlock(f,amount){if(f&&!f.done)f.heroBlocked+=num(amount);}
 function changes(before,after,labels,prefix,lines){
  for(const [key,label] of Object.entries(labels)){const delta=num(after?.[key])-num(before?.[key]);if(delta)lines.push(prefix+label+" "+(delta>0?"+":"−")+Math.abs(delta));}
 }
 function finish(f,c,b,id){if(!f||f.done)return null;f.done=true;const a=snapshot(c,b),v=f.before,player=f.side==="hero",effects=[],dealt=f.hits.reduce((s,x)=>s+x.damage,0),absorbed=f.hits.reduce((s,x)=>s+x.absorbed,0),heroHeal=Math.max(0,a.hp-v.hp+f.received),blockDelta=a.block-v.block;
  changes(v.hero,a.hero,heroStatuses,"Герой · ",effects);
  for(const x of a.foes){const previous=v.foes.find(y=>y.index===x.index);if(!previous){effects.push("Призван: "+x.name);continue;}changes(previous,x,statuses,x.name+" · ",effects);if(x.shield>previous.shield)effects.push(x.name+" · щит +"+(x.shield-previous.shield));if(!player&&x.hp>previous.hp)effects.push(x.name+" · лечение +"+(x.hp-previous.hp));}
  if(heroHeal>0)effects.push("Герой · лечение +"+heroHeal);
  if(blockDelta>0)effects.push("Герой · броня +"+blockDelta);else if(blockDelta<0&&player)effects.push("Герой · броня −"+Math.abs(blockDelta));
  if(player){const gain=a.energy-v.energy+(f.prepaid?0:f.cost);if(gain>0)effects.push("Энергия +"+gain);const handGain=a.hand-v.hand+(f.handAlreadyPaid?0:1);if(handGain>0)effects.push("Карты в руке +"+handGain);}
  if(player&&f.received>0)effects.push("Герой получил "+f.received+" урона в ответ");
  if(!player&&dealt>0)effects.push("Ответ героя: "+dealt+" урона");
  return {id:num(id),side:f.side,cardId:f.cardId,name:f.name,description:f.description,actor:f.actor,cost:f.cost,round:f.round,damage:player?dealt:f.received,absorbed:player?absorbed:f.heroBlocked,heal:player?heroHeal:0,received:f.received,blockDelta,targets:player?f.hits.slice(0,8):[],effects:effects.slice(0,16)};
 }
 function append(rows,receipt){return [...(Array.isArray(rows)?rows:[]).filter(x=>x&&Number.isFinite(Number(x.id))).slice(-(MAX_RECEIPTS-1)),receipt].filter(Boolean).slice(-MAX_RECEIPTS);}
 function observeTurn(rows,turn){return [...(Array.isArray(rows)?rows:[]).filter(x=>x&&Number(x.round)!==Number(turn.round)).slice(-(MAX_TURNS-1)),{round:num(turn.round),energy:num(turn.energy),affordable:num(turn.affordable),names:(Array.isArray(turn.names)?turn.names:[]).slice(0,10).map(x=>text(x,60))}].slice(-MAX_TURNS);}
 function defeat(rows,turns,context={}){
  const cards=(Array.isArray(rows)?rows:[]).slice(-MAX_RECEIPTS),incoming=cards.filter(x=>x.side==="enemy").sort((a,b)=>num(b.damage)-num(a.damage)),worst=incoming[0]&&num(incoming[0].damage)>0?{name:text(incoming[0].name,100),actor:text(incoming[0].actor,70),round:num(incoming[0].round),damage:num(incoming[0].damage)}:null;
  const wasted=(Array.isArray(turns)?turns:[]).filter(t=>num(t.affordable)>0),hints=[];
  const roundDamage=new Map();for(const row of incoming)roundDamage.set(num(row.round),(roundDamage.get(num(row.round))||0)+num(row.damage));
  const hardest=[...roundDamage.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0],worstRound=hardest&&hardest[1]>0?{round:hardest[0],damage:hardest[1]}:null;
  const unused=wasted.slice(-5).map(t=>({round:num(t.round),energy:num(t.energy),names:(Array.isArray(t.names)?t.names:[]).slice(0,10).map(x=>text(x,60))}));
  const causeLabels={"boss-deadline":"Истёк срок победы над боссом","status":"Яд или кровотечение","enemy-attack":"Атака противника","blood-cost":"Плата здоровьем за карту"};
  const cause=Object.hasOwn(causeLabels,context.cause)?context.cause:null,causeLabel=cause?causeLabels[cause]:null;
  if(cause==="boss-deadline")hints.push("Срок победы истёк. Следи за таймером ярости; планируй добивание и накопление урона заранее.");
  if(cause==="status")hints.push("Яд или кровотечение исчерпали здоровье. Следи за ожидаемым уроном состояния и используй лечение или очищение заранее.");
  if(cause==="blood-cost")hints.push("Карта стоила здоровья из-за модификатора. Перед розыгрышем проверь остаток ОЗ.");
  if(worst)hints.push("Самый опасный приём: "+worst.name+". В следующий раз проверь намерение врага, слабость и доступную защиту перед завершением хода.");
  if(wasted.length)hints.push("В "+wasted.length+" ходах остались доступные карты. Проверь прежде всего защиту и бесплатный добор перед завершением хода.");
  if(!hints.length)hints.push("Проверь соотношение дешёвых атак, защиты и добора в колоде перед следующей попыткой.");
  return{stage:num(context.stage),round:num(context.round),cause,causeLabel,played:cards.filter(x=>x.side==="hero").length,damage:cards.filter(x=>x.side==="hero").reduce((s,x)=>s+num(x.damage),0),incoming:incoming.reduce((s,x)=>s+num(x.damage),0),wastedTurns:wasted.length,worst,worstRound,unused,scope:cards.length>=MAX_RECEIPTS?"Последние 60 карт":"Зафиксированные карты",hints:hints.slice(0,3),recent:cards.slice(-8).map(x=>({side:x.side,name:text(x.name,100),actor:text(x.actor,70),damage:num(x.damage),round:num(x.round)}))};
 }
 const api=Object.freeze({MAX_RECEIPTS,MAX_TURNS,snapshot,begin,hit,heroDamage,heroBlock,finish,append,observeTurn,defeat});
 root.TowerboundCardReceipts=api;if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
