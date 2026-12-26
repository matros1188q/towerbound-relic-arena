/* Living Tower: deterministic route consequences. Pure graph/save state; no UI,
 * currency grants, game timers or random rolls. All actions are real settlement receipts. */
(function(root,factory){
 "use strict";
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.TowerboundLivingEvolution=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const VERSION=1,MAX_BRANCHES=3,MAX_HISTORY=12,MAX_PROFILE_RECEIPTS=96,MAX_NOTICES=8;
 const ROUTES=["swift","standard","danger","secret"];
 const WORLDS=["real","reflection"];
 const TYPE={
  passage:{label:"Тихий проход",risk:0,xp:0,loot:0},
  battle:{label:"Сражение",risk:2,xp:1,loot:1},
  elite:{label:"Элита",risk:4,xp:2,loot:3},
  treasure:{label:"Клад",risk:0,xp:0,loot:3},
  rest:{label:"Привал",risk:0,xp:0,loot:0},
  event:{label:"Событие",risk:1,xp:1,loot:1},
  merchant:{label:"Торговец",risk:0,xp:0,loot:0},
  cache:{label:"Тайник",risk:1,xp:0,loot:2}
 };
 const REASONS={
  "cross-world":{label:"Отклик другого мира",description:"Решение в одной реальности открыло ответвление в другой."},
  "paired-runes":{label:"Дверь двух рун",description:"Обе руны откликнулись. Открыт обычный тайник вместо следующего участка."},
  "room-combination":{label:"Сочетание комнат",description:"Порядок посещённых комнат открыл дополнительный выбор."},
  "room-resonance":{label:"Резонанс миров",description:"Разные комнаты на одинаковой местности в обоих мирах открыли проход."},
  "interconnected-door":{label:"Связанный замок",description:"Две выполненные сделки раскрыли доступ к связанной комнате."},
  "pressure-secret":{label:"Тайник глубокого отражения",description:"Длительное исследование отражения проявило редкий тайник на опасном пути."},
  memory:{label:"Вызов Башни",description:"Башня помнит безопасный стиль прохождения и предлагает более опасный участок."},
  "memory-merchant":{label:"Память странника",description:"На прошлом этаже ты заключил сделку. Башня открыла место для подготовки."},
  "memory-protector":{label:"Память печати",description:"Ты запечатал портал на прошлом этаже. Башня сохранила тихий тайник."},
  "memory-challenger":{label:"Память вызова",description:"Ты разрушил портал на прошлом этаже. Башня открыла путь к новому противнику."},
  "memory-forge":{label:"Память кузницы",description:"Ты улучшил карту на прошлом этаже. Башня открыла торговый зал."},
  "memory-treasure":{label:"Память сокровища",description:"Ты забрал клад на прошлом этаже. Башня предупреждает о стражах на новом пути."},
  "memory-lira":{label:"Память сделки",description:"На прошлом этаже Лира предложила сделку. Башня открывает новую встречу с опасностью."},
  "memory-guide":{label:"Память проводника",description:"Ты прислушался к проводнику. Башня оставила тихую комнату для передышки."},
  "memory-delivery":{label:"Память обещания",description:"Ты сдержал обещание и доставил артефакт. Башня открыла комнату подготовки."}
 };
 const finite=(n,max=9999)=>Math.max(0,Math.min(max,Number.isFinite(Number(n))?Math.floor(Number(n)):0));
 const get=(map,id)=>id==="start"?map?.start:id==="boss"?map?.boss:(map?.nodes||[]).find(n=>n.id===id)||null;
 const seedKey=(map,id)=>JSON.stringify([String(map.seed),String(id)]);
 const MEMORY_CHOICES=Object.freeze({merchant_bought:["memory-merchant","rest"],portal_sealed:["memory-protector","cache"],portal_destroyed:["memory-challenger","elite"],rest_forged:["memory-forge","merchant"],treasure_claimed:["memory-treasure","battle"],
  "adv:lira-deal":["memory-lira","battle"],"adv:guide-help":["memory-guide","rest"],"adv:lira-guide":["memory-guide","rest"],"adv:artifact-deliver":["memory-delivery","rest"],"adv:smith-guard":["memory-forge","merchant"],"adv:smith-edge":["memory-forge","merchant"]});
 function readMemory(p){
  const m=p?.memory;
  return m&&Object.hasOwn(MEMORY_CHOICES,m.outcome)&&Number.isInteger(m.floor)&&m.floor>=1&&m.floor<=250&&typeof m.key==="string"&&m.key.length<=500?m:null;
 }
 function createProfile(){return{version:VERSION,routes:{swift:0,standard:0,danger:0,secret:0},swiftStreak:0,rooms:0,receipts:[],memory:null};}
 function normalizeProfile(p){
  if(!p||typeof p!=="object"||Array.isArray(p))return null;
  if(p.version!==VERSION||!p.routes||!Array.isArray(p.receipts)){
   Object.assign(p,createProfile());return p;
  }
  for(const route of ROUTES)p.routes[route]=finite(p.routes[route]);
  p.swiftStreak=finite(p.swiftStreak,99);p.rooms=finite(p.rooms);
  if(p.receipts.length>MAX_PROFILE_RECEIPTS)p.receipts=p.receipts.slice(-MAX_PROFILE_RECEIPTS);
  p.memory=readMemory(p);
  return p;
 }
 function emptyState(){return{version:VERSION,history:[],receipts:[],notices:[],runes:{real:null,reflection:null},reflectionVisits:0,pressure:0,branches:[],opened:[]};}
 const validMap=map=>!!map&&map.living?.version===1&&Array.isArray(map.nodes)&&Array.isArray(map.living.path);
 function stateOf(map,exclude=null){
  if(!validMap(map))return{state:null,changed:false};
  if(map.living.evolution?.version===VERSION)return{state:map.living.evolution,changed:false};
  const s=emptyState();
  // A legacy cleared room may be known, but cannot retroactively establish an
  // action, earn a rune, affect the run profile, or reroll its receipt.
  for(const id of map.living.path){
   if(id===exclude||id==="start"||id==="boss")continue;
   const n=get(map,id);if(n?.status==="cleared")s.receipts.push(seedKey(map,id));
  }
  s.receipts=s.receipts.slice(-MAX_HISTORY);
  map.living.evolution=s;return{state:s,changed:true};
 }
 function addNotice(s,message){
  s.notices.push(String(message));if(s.notices.length>MAX_NOTICES)s.notices=s.notices.slice(-MAX_NOTICES);
 }
 function normalizeOutcome(node,supplied){
  const value=typeof supplied==="string"?supplied:"completed",type=node.type,k=node.eventKind;
  if(type==="battle"||type==="elite")return ["battle_won","blockade_survived","blockade_completed"].includes(value)?value:"completed";
  if(type==="rest")return ["rest_forged","rest_healed"].includes(value)?value:"completed";
  if(type==="treasure")return value==="left"?"treasure_left":["treasure_claimed","treasure_left"].includes(value)?value:"completed";
  if(type==="cache")return value==="left"?"cache_left":["cache_claimed","cache_left"].includes(value)?value:"completed";
  if(type==="merchant")return value==="left"?"merchant_left":["merchant_bought","merchant_left"].includes(value)?value:"completed";
  if(type==="event"){
   if(k==="seal_portal"||k==="destroy_portal"){
    if(value==="left"||value==="portal_left")return"portal_left";
    if(k==="seal_portal"&&value==="portal_sealed")return value;
    if(k==="destroy_portal"&&value==="portal_destroyed")return value;
   }else if(value==="event_investigated")return value;
   else if(value==="left"||value==="event_left")return"event_left";
  }
  return"completed";
 }
 function recordProfile(profile,map,node,outcome){
  const p=normalizeProfile(profile);if(!p)return false;
  const key=seedKey(map,node.id);if(p.receipts.includes(key))return false;
  if(ROUTES.includes(node.routeId))p.routes[node.routeId]=Math.min(9999,p.routes[node.routeId]+1);
  p.swiftStreak=node.routeId==="swift"?Math.min(99,p.swiftStreak+1):0;
  p.rooms=Math.min(9999,p.rooms+1);p.receipts.push(key);p.receipts=p.receipts.slice(-MAX_PROFILE_RECEIPTS);
  // Only an actual settled decision records this promise. A previous/replayed
  // floor cannot rewrite it, nor can merely browsing a branch.
  const floor=Number(map.stage),old=readMemory(p);
  let originalSeed=null;try{originalSeed=JSON.parse(old?.key||"[]")[0];}catch(_){}
  const settled=map?.living?.adventures?.cleared?.includes?.(node.id)&&map.living.adventures.decisions?.find?.(d=>d.nodeId===node.id&&Object.hasOwn(MEMORY_CHOICES,d.action));
  const decision=settled?.action||outcome;
  if(Number.isInteger(floor)&&floor>=1&&floor<=250&&Object.hasOwn(MEMORY_CHOICES,decision)&&(!old||floor>old.floor||(floor===old.floor&&originalSeed===String(map.seed))))p.memory={outcome:decision,floor,key};
  return true;
 }
 function eligibleRune(entry){
  return entry.route!=="swift"&&((["battle","elite"].includes(entry.type)&&["battle_won","blockade_survived","blockade_completed"].includes(entry.outcome))||
    (entry.type==="event"&&["portal_sealed","portal_destroyed","event_investigated"].includes(entry.outcome)));
 }
 const claim=e=>["treasure_claimed","cache_claimed"].includes(e?.outcome);
 const battleWin=e=>["battle_won","blockade_survived","blockade_completed"].includes(e?.outcome);
 const portal=e=>["portal_sealed","portal_destroyed"].includes(e?.outcome);
 const meaningful=e=>e&&e.outcome!=="completed"&&!e.outcome.endsWith("_left");
 function pressureTier(visits){return visits<2?0:Math.min(3,visits-1);}
 function applyPressure(map,current,s){
  if(!s.pressure||current?.status!=="cleared")return false;
  let changed=false;
  for(const id of Array.isArray(current.next)?current.next:[]){
   const target=get(map,id),mirror=get(map,"mirror-"+id);
   if(!target||target.livingWorld||target.secretFloor||target.type==="boss"||target.routeId==="swift"||
      !mirror||mirror.status!=="locked"||mirror.livingWorld!=="reflection"||mirror.livingOrigin!==target.id)continue;
   const before=mirror.type;
   let desired=before;
   if(s.pressure===1&&!["battle","elite"].includes(before))desired="battle";
   if(s.pressure>=2&&before!=="elite")desired=Number(map.stage)>=5?"elite":"battle";
   if(before===desired)continue;
   const def=TYPE[desired];mirror.livingPressureOrigin=mirror.livingPressureOrigin||before;
   mirror.livingPressureTier=s.pressure;mirror.type=desired;mirror.eventKind=null;
   mirror.label=def.label+" отражения";mirror.risk=Math.min(5,def.risk+(desired==="elite"&&Number(map.stage)>=100?1:0));
   mirror.reward={xp:def.xp,loot:def.loot};changed=true;
  }
  return changed;
 }
 function profilePattern(profile){
  const p=profile&&profile.version===VERSION?profile:null;
  const swift=finite(p?.routes?.swift),others=finite(p?.routes?.standard)+finite(p?.routes?.danger)+finite(p?.routes?.secret);
  return finite(p?.swiftStreak,99)>=3||(swift>=5&&swift>=2*others)?"safe":"balanced";
 }
 function inferRule(map,current,s,profile){
  const last=s.history.at(-1),prev=s.history.at(-2),opened=new Set(s.opened);
  const candidates=[];
  if(last&&last.id===current.id&&(portal(last)||last.outcome==="treasure_claimed")){
   const other=last.world==="real"?"reflection":"real";
   candidates.push({reason:"cross-world",type:last.outcome==="portal_sealed"?"cache":last.outcome==="portal_destroyed"?"rest":"battle",eventKind:null,requiredWorld:other});
  }
  // Explicit room order, never inferred from a preview or left encounter.
  if(prev&&last?.id===current.id&&((prev.outcome==="rest_forged"&&battleWin(last))||(battleWin(prev)&&last.outcome==="rest_healed"))){
   candidates.push({reason:"room-combination",type:"cache",eventKind:null,requiredWorld:null});
  }
  if(s.runes.real&&s.runes.reflection)candidates.push({reason:"paired-runes",type:"cache",eventKind:null,requiredWorld:null});
  if(prev&&last?.id===current.id&&prev.world!==last.world&&prev.terrain&&prev.terrain===last.terrain&&prev.type!==last.type&&meaningful(prev)&&meaningful(last)){
   candidates.push({reason:"room-resonance",type:"event",eventKind:"healing",requiredWorld:null});
  }
  if(last?.id===current.id&&((claim(last)&&s.history.slice(0,-1).some(e=>e.outcome==="merchant_bought"))||
    (last.outcome==="merchant_bought"&&s.history.slice(0,-1).some(claim)))){
   candidates.push({reason:"interconnected-door",type:"rest",eventKind:null,requiredWorld:null});
  }
  if(s.pressure===3&&last?.id===current.id&&last.world==="reflection"){
   candidates.push({reason:"pressure-secret",type:"cache",eventKind:null,requiredWorld:"reflection"});
  }
  const remembered=readMemory(profile);
  if(current.id==="start"&&remembered&&Number(map.stage)===remembered.floor+1&&(!remembered.offeredSeed||remembered.offeredSeed===String(map.seed))){
   const [reason,kind]=MEMORY_CHOICES[remembered.outcome],type=kind==="elite"&&Number(map.stage)<5?"battle":kind;
   candidates.push({reason,type,eventKind:null,requiredWorld:null});
  }
  if(current.id==="start"&&profilePattern(profile)==="safe"){
   candidates.push({reason:"memory",type:Number(map.stage)>=5?"elite":"battle",eventKind:null,requiredWorld:null});
  }
  return candidates.find(r=>!opened.has(r.reason))||null;
 }
 function branchTarget(map,current){
  const next=(Array.isArray(current.next)?current.next:[]).map(id=>get(map,id)).filter(n=>n&&
   n.status==="locked"&&!n.secretFloor&&!n.livingWorld&&!n.livingVictory&&!n.livingEvolution&&
   n.type!=="boss"&&n.routeId!=="swift"&&TYPE[n.type]&&Number(n.layer)>Number(current.layer)&&
   Array.isArray(n.next)&&n.next.length>0&&n.next.every(id=>{const to=get(map,id);return !!to&&Number(to.layer)>Number(n.layer);}));
  if(current.id==="start")return next.find(n=>n.routeId==="danger")||next.find(n=>n.routeId==="standard")||null;
  return next.find(n=>n.routeId===current.routeId)||null;
 }
 function materializeBranch(map,current,s,rule){
  if(!rule||!TYPE[rule.type]||s.branches.length>=MAX_BRANCHES||
    (current.next||[]).some(id=>{const n=get(map,id);return n?.livingEvolution||n?.livingVictory||n?.livingAdventure;}))return null;
  const target=branchTarget(map,current);if(!target)return null;
  const id="evolution-"+rule.reason+"-"+current.id+"-"+target.id,def=TYPE[rule.type],meta=REASONS[rule.reason];
  if(get(map,id))return null;
  const branch={...target,id,type:rule.type,eventKind:rule.eventKind||null,
   label:meta.label+" · "+(rule.eventKind==="healing"?"Целебный источник":def.label),
   risk:Math.min(5,def.risk+(rule.type==="elite"&&Number(map.stage)>=100?1:0)),reward:{xp:def.xp,loot:def.loot},
   position:{...target.position},next:target.next.slice(),status:"locked",livingWorld:"both",livingOrigin:target.id,
   livingEvolution:true,livingEvolutionReason:rule.reason,livingEvolutionLabel:meta.label,livingEvolutionDescription:meta.description,
   livingEvolutionFrom:current.id,livingRequiredWorld:rule.requiredWorld};
  map.nodes.push(branch);current.next.push(id);
  s.branches.push({id,sourceId:current.id,targetId:target.id,reason:rule.reason,requiredWorld:rule.requiredWorld});
  s.opened.push(rule.reason);
  if(isAvailable(map,branch))map.discovered=Array.from(new Set([...(map.discovered||[]),id]));
  addNotice(s,meta.label+" · "+(rule.requiredWorld==="reflection"?"Открой отражение, чтобы увидеть путь.":rule.requiredWorld==="real"?"Вернись в явь, чтобы увидеть путь.":"Ответвление открыто."));
  return branch;
 }
 function updateFrontier(map,profile,s){
  const current=get(map,map.currentNodeId);
  if(map.completed||!current||current.status!=="cleared")return{changed:false,branch:null};
  let changed=applyPressure(map,current,s);
  const existing=(current.next||[]).map(id=>get(map,id)).find(n=>n?.livingEvolution&&n.status==="locked");
  if(existing)return{changed,branch:existing};
  const rule=inferRule(map,current,s,profile);
  const branch=materializeBranch(map,current,s,rule);
  // One remembered decision gets one materialized next-floor offer. It is
  // attached to the generated map seed, not to a repeat attempt, even if a
  // player subsequently takes a different route or replays the floor.
  if(branch?.livingEvolutionReason?.startsWith("memory-")&&readMemory(profile))profile.memory.offeredSeed=String(map.seed);
  return{changed:changed||!!branch,branch};
 }
 function result(s,changed,branch=null){return{changed:!!changed,branch,notices:s?s.notices.slice():[]};}
 function ensure(map,profile){
  const a=stateOf(map);if(!a.state)return result(null,false);
  const b=updateFrontier(map,profile,a.state);return result(a.state,a.changed||b.changed,b.branch);
 }
 function frontier(map,profile){return ensure(map,profile);}
 function complete(map,nodeOrId,profile,options={}){
  if(!validMap(map)||map.completed)return result(null,false);
  const id=typeof nodeOrId==="string"?nodeOrId:nodeOrId?.id,node=get(map,id);
  if(!node||node.id==="start"||node.id==="boss"||map.currentNodeId!==node.id||node.status!=="cleared"||map.living.path.at(-1)!==node.id)return result(map.living.evolution,false);
  const a=stateOf(map,node.id),s=a.state,key=seedKey(map,node.id);
  if(s.receipts.includes(key))return result(s,false);
  // Both-world branches inherit the reality in which they were actually selected;
  // normal/mirror node identity wins over an arbitrary supplied world.
  const world=node.livingWorld==="reflection"?"reflection":node.livingWorld==="both"&&map.living.world==="reflection"?"reflection":"real";
  const outcome=normalizeOutcome(node,options?.outcome);
  const entry={id:node.id,key,world,route:String(node.routeId||""),type:node.type,eventKind:node.eventKind||null,terrain:String(node.terrain||""),outcome};
  s.receipts.push(key);s.receipts=s.receipts.slice(-MAX_HISTORY);s.history.push(entry);s.history=s.history.slice(-MAX_HISTORY);
  recordProfile(profile,map,node,outcome);
  if(world==="reflection"){const before=s.pressure;s.reflectionVisits=Math.min(MAX_HISTORY,finite(s.reflectionVisits,MAX_HISTORY)+1);s.pressure=pressureTier(s.reflectionVisits);if(s.pressure>before)addNotice(s,"Давление отражения: "+s.pressure+"/3. Следующие отражённые испытания могут стать опаснее.");}
  if(!s.runes[world]&&eligibleRune(entry)){s.runes[world]=node.id;addNotice(s,world==="real"?"Руна яви найдена.":"Руна отражения найдена.");}
  const b=updateFrontier(map,profile,s);
  return result(s,true,b.branch);
 }
 function isAvailable(map,node){
  if(!node)return false;
  if(!node.livingEvolution)return true;
  const current=get(map,map?.currentNodeId),target=get(map,node.livingOrigin),state=map?.living?.evolution;
  return !!current&&current.status==="cleared"&&node.status==="locked"&&current.id===node.livingEvolutionFrom&&
   Array.isArray(current.next)&&current.next.includes(node.id)&&!!target&&!target.secretFloor&&!target.livingWorld&&target.type!=="boss"&&
   node.routeId===target.routeId&&node.layer===target.layer&&Array.isArray(node.next)&&Array.isArray(target.next)&&
   node.next.length===target.next.length&&node.next.every((id,i)=>id===target.next[i])&&
   state?.branches?.some?.(r=>r.id===node.id&&r.sourceId===current.id&&r.targetId===target.id&&r.reason===node.livingEvolutionReason&&r.requiredWorld===node.livingRequiredWorld)===true&&
   (!node.livingRequiredWorld||node.livingRequiredWorld===map?.living?.world);
 }
 function worldTarget(map,id,world){
  const n=get(map,id);if(!n||n.type==="boss"||n.secretFloor||n.livingEvolution||n.livingVictory)return n;
  return world==="reflection"?get(map,"mirror-"+id):n;
 }
 function choiceInfo(map,node){
  if(!node)return null;
  const risk=finite(node.risk,5),world=map?.living?.world==="reflection"?"reflection":"real",
   next=(Array.isArray(node.next)?node.next:[]).map(id=>worldTarget(map,id,world)).filter(n=>n&&n.status!=="cleared");
  const threat=next.filter(n=>["battle","elite","boss"].includes(n.type)).length;
  const clue=next.length?threat===next.length?"По текущим признакам, впереди боевая угроза.":threat>0?"По текущим признакам, впереди возможна схватка.":"Пока впереди нет обязательной схватки.":"Это конечная точка.";
  return{id:node.id,type:node.type,label:node.label||TYPE[node.type]?.label||"Путь",risk,routeId:node.routeId||null,
   riskLabel:risk>=4?"Высокая угроза":risk>=2?"Боевая угроза":risk===1?"Осторожно":"Безопаснее",
   prediction:clue,nextChoices:next.length,combatChoices:threat,branch:!!node.livingEvolution,reason:node.livingEvolutionReason||null,
   evolutionLabel:node.livingEvolutionLabel||null,evolutionDescription:node.livingEvolutionDescription||null,requiredWorld:node.livingRequiredWorld||null,
   pressureTier:finite(node.livingPressureTier,3)};
 }
 function describe(map,choices=[],profile){
  const s=map?.living?.evolution?.version===VERSION?map.living.evolution:null,
   details=(Array.isArray(choices)?choices:[]).filter(n=>n&&isAvailable(map,n)).map(n=>choiceInfo(map,n)),
   source=get(map,map?.currentNodeId),active=(source?.next||[]).map(id=>get(map,id)).find(n=>n?.livingEvolution&&n.status==="locked"),
   routes=profile?.version===VERSION?profile.routes:{},runes={real:!!s?.runes?.real,reflection:!!s?.runes?.reflection};
  return{enabled:!!s,world:map?.living?.world||"real",pressure:finite(s?.pressure,3),reflectionVisits:finite(s?.reflectionVisits,MAX_HISTORY),
   runes,runeCount:Number(runes.real)+Number(runes.reflection),profile:{swift:finite(routes?.swift),standard:finite(routes?.standard),danger:finite(routes?.danger),secret:finite(routes?.secret),style:profilePattern(profile),memory:readMemory(profile)?{floor:readMemory(profile).floor,outcome:readMemory(profile).outcome,label:REASONS[MEMORY_CHOICES[readMemory(profile).outcome][0]].label,description:REASONS[MEMORY_CHOICES[readMemory(profile).outcome][0]].description}:null},
   branch:active?{id:active.id,label:active.livingEvolutionLabel,description:active.livingEvolutionDescription,reason:active.livingEvolutionReason,requiredWorld:active.livingRequiredWorld,available:isAvailable(map,active)}:null,
   notices:s?s.notices.slice():[],choices:details,predictions:details.map(n=>({id:n.id,text:n.prediction}))};
 }
 return Object.freeze({VERSION,MAX_BRANCHES,MAX_HISTORY,createProfile,ensure,frontier,complete,isAvailable,choiceInfo,describe});
});
