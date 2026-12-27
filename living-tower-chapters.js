/* Living Tower AAA: chapter identity, encounter rhythms, and opening terrain policy.
 * No currencies, save writes, timers or hidden bonuses. New maps opt in after
 * the first ten floors; active version-four maps are never regenerated.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.TowerboundLivingChapters=api;
})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const VERSION=1;
 const env=(id,label,terrain,terrainLabel,handDelta,energyDelta,blockFraction,strength,description)=>Object.freeze({id,label,terrain,terrainLabel,handDelta,energyDelta,blockFraction,strength,description,icon:'✦'});
 const motif=(id,label,description,focus,eventKind)=>Object.freeze({id,label,description,focus,eventKind});
 const CHAPTERS=Object.freeze([
  Object.freeze({id:1,label:'Порог семи печатей',accent:'#d8ba7c',environment:env('threshold_ward','Оберег печатей','ruins','руины',0,0,.04,0,'Начальная броня: 4% максимума ОЗ'),motifs:Object.freeze([
   motif('threshold-seals','Тропа печатей','Исследование печатей и древних залов.','event','seal_portal'),
   motif('threshold-provisions','Путь странника','Припасы, отдых и проверка новой колоды.','merchant',null),
   motif('threshold-relic','Потерянная реликвия','Следы сокровища чередуются с дозорами.','cache',null)])}),
  Object.freeze({id:2,label:'Пепельные владения',accent:'#dc966b',environment:env('ash_wind','Пепельный ветер','ash','пепел',1,-1,0,0,'+1 карта / −1 энергия на первом ходу'),motifs:Object.freeze([
   motif('ash-pursuit','След пепельных стражей','Охота: боевые дозоры перемежаются опасными следами.','event','trap'),
   motif('ash-respite','Оазис среди пепла','Короткие передышки между тяжёлыми схватками.','rest',null),
   motif('ash-embers','Скрытые угли','Забытые припасы старого гарнизона.','treasure',null)])}),
  Object.freeze({id:3,label:'Затонувший собор',accent:'#75c5ca',environment:env('flooded_hall','Затопленный зал','marsh','болото',-1,1,0,0,'−1 карта / +1 энергия на первом ходу'),motifs:Object.freeze([
   motif('drowned-shrine','Затопленные святилища','Источники и ключи к затопленным проходам.','event','healing'),
   motif('drowned-reliquary','Реликварий глубин','Осколки летописи и спрятанные клады.','cache',null),
   motif('drowned-docks','Путь под сводами','Торговцы укрываются среди древних арок.','merchant',null)])}),
  Object.freeze({id:4,label:'Кузни расколотого неба',accent:'#e9ae69',environment:env('forge_runes','Рунная закалка','ridge','хребет',-1,0,.07,1,'−1 карта / броня 7% максимума ОЗ / +1 сила'),motifs:Object.freeze([
   motif('forge-anvils','Испытание наковальни','Привалы позволяют подготовить карты к стражам.','rest',null),
   motif('forge-caravan','Путь караванов','Кузнецы обменивают припасы между засадами.','merchant',null),
   motif('forge-sigils','Осколки небесных рун','Рунные ловушки ведут к опасным схваткам.','event','trap')])}),
  Object.freeze({id:5,label:'Сердце бездны',accent:'#c095df',environment:env('void_surge','Импульс бездны','ruins','руины',-2,2,0,0,'−2 карты / +2 энергии на первом ходу'),motifs:Object.freeze([
   motif('void-gates','Сломанные врата','Порталы и стражи запечатаны в соседних залах.','event','seal_portal'),
   motif('void-vaults','Склепы бездны','Найди припасы среди опустевших хранилищ.','cache',null),
   motif('void-whispers','Шёпот бездны','Редкие привалы дают время обдумать следующий выбор.','rest',null)])})
 ]);
 // Location effects follow the real five-floor arena art ranges; only an
 // already eligible chapter terrain encounter can offer them. No new route,
 // resource, card, or extra combat action is created.
 const LOCATION_TACTICS=Object.freeze({
  forge_heat:Object.freeze({id:'forge_heat',label:'Жар кузницы',first:'attack',second:'defense',effect:'block',fraction:.03,description:'Платная атака → платная защита за один ход: +3% макс. ОЗ в виде брони. Раз за бой.'}),
  rime_crack:Object.freeze({id:'rime_crack',label:'Хрупкий лёд',first:'defense',second:'attack',effect:'weak',amount:1,description:'Платная защита → попадание платной атакой за один ход: +1 слабость живой цели. Раз за бой.'})
 });
 function locationTactic(floor){
  const n=Number(floor);if(!Number.isInteger(n))return null;
  if((n>=71&&n<=75)||(n>=156&&n<=165))return LOCATION_TACTICS.forge_heat;
  if((n>=126&&n<=130)||(n>=171&&n<=180))return LOCATION_TACTICS.rime_crack;
  return null;
 }
 function locationAction(record,action={}){
  const p=locationTactic(record?.floor);
  if(!p||record.locationTactic!==p.id||record.active!==true||record.locationUsed!==false||!['attack','defense','skill'].includes(action.kind)||!Number.isFinite(action.cost)||action.cost<=0||!Number.isInteger(action.round)||action.round<1)return null;
  const previous=record.locationLastRound===action.round?record.locationLastKind:null;
  const result={lastKind:action.kind,lastRound:action.round,effect:null};
  if(previous===p.first&&action.kind===p.second&&(!action.hasLivingEnemy||p.effect==='weak'&&(!action.targetAlive||!action.connected)))return result;
  if(previous===p.first&&action.kind===p.second){
   result.effect=p.effect;result.amount=p.effect==='block'?Math.max(1,Math.floor(Math.max(1,Number(action.maxHp)||1)*p.fraction)):p.amount;
  }
  return result;
 }
 function environmentBadge(e){
  if(!e)return '';
  const signed=v=>(v>0?'+':'−')+Math.abs(v);
  return [e.handDelta?signed(e.handDelta)+' К':'',e.energyDelta?signed(e.energyDelta)+' Э':'',e.blockFraction?'Щ '+Math.round(e.blockFraction*100)+'%':'',e.strength?'+'+e.strength+' С':''].filter(Boolean).join(' / ')||'Местность';
 }
 const choices=['passage','battle','elite','treasure','rest','event','merchant','cache'];
 function stage(v){return Math.max(1,Math.min(250,Math.floor(Number(v)||1)));}
 const chapter=floor=>CHAPTERS[Math.ceil(stage(floor)/50)-1];
 function hash(v){let h=2166136261;for(const c of String(v)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
 function rhythm(floor,seed){
  const n=stage(floor);if(n<=10)return null;
  const c=chapter(n),r=c.motifs[(n-1+hash(String(seed)+'|chapter-rhythm')%3)%c.motifs.length];
  return {version:VERSION,chapterId:c.id,id:r.id,label:r.label,description:r.description,focus:r.focus,eventKind:r.eventKind};
 }
 const hard=t=>t==='battle'||t==='elite';
 function pickNode(r,route,layer,length,prior,random,entryTypes=[]){
  if(!r||route==='swift')return null;
  const history=Array.isArray(prior)?prior:[],last=history.at(-1),lastTwoHard=hard(last)&&hard(history.at(-2));
  const hasCombat=history.some(hard),hasQuiet=history.some(t=>!hard(t));
  let allowed=choices.filter(t=>!(t==='elite'&&layer===0)&&!(t==='merchant'&&layer===0)&&t!==last&&!(lastTwoHard&&hard(t)));
  // At the entrance the three lanes must communicate a real choice, not
  // three copies of the same rest/shop card. The dangerous lane always
  // begins with a visibly risky combat and differs from the ordinary one.
  if(layer===0&&route==='danger')return entryTypes.includes('battle')?'elite':'battle';
  if(layer===0)allowed=allowed.filter(t=>!entryTypes.includes(t));
  // A guaranteed combat test and meaningful noncombat decision are both
  // mandatory on longer routes; the swift lane is unchanged.
  if(layer===1&&!hasCombat)return 'battle';
  if(route==='danger'&&layer===3&&!lastTwoHard&&last!=='elite')return 'elite';
  if(layer===2&&!hard(r.focus)&&allowed.includes(r.focus))return r.focus;
  if(layer===length-1&&!hasQuiet)allowed=allowed.filter(t=>!hard(t));
  if(!allowed.length)allowed=choices.filter(t=>!hard(t)&&t!==last);
  const weights=route==='danger'?{passage:1,battle:27,elite:24,treasure:12,rest:7,event:14,merchant:5,cache:12}:{passage:6,battle:26,elite:6,treasure:10,rest:13,event:17,merchant:8,cache:12};
  const weight=t=>weights[t]+(t===r.focus?24:0);
  let cursor=(typeof random==='function'?random():0)*allowed.reduce((sum,t)=>sum+weight(t),0);
  for(const t of allowed){cursor-=weight(t);if(cursor<=0)return t;}
  return allowed.at(-1)||'event';
 }
 function eventKind(r,seed,nodeId,layer){
  if(!r?.eventKind||!['healing','trap','seal_portal','destroy_portal'].includes(r.eventKind))return null;
  // Favor the chapter motif, while leaving a deterministic mix of the four
  // native event types instead of replacing all events with one.
  return (layer===2||hash(seed+'|'+nodeId+'|motif')%3===0)?r.eventKind:null;
 }
 function environment(map,node){
  const floor=Number(map?.stage);if(!Number.isInteger(floor)||floor<11||floor>250||!node||node.status==='cleared'||node.type!=='battle'||!['standard','danger'].includes(node.routeId))return null;
  const c=chapter(floor);if(Number(map.biome?.chapterId)!==c.id||node.terrain!==c.environment.terrain)return null;
  return {...c.environment,chapterId:c.id,floor,mapSeed:String(map.seed),nodeId:node.id};
 }
 function openingPlan(e,input={}){
  const before=Number(input.energy),hand=Number(input.hand),deck=Number(input.deck),relic=Number(input.relicDraw)||0,capacity=Number(input.capacity);
  const none={active:false,hand:Number.isFinite(hand)?hand:5,energy:Number.isFinite(before)?before:0,block:0,strength:0};
  if(!e||!Object.values(CHAPTERS).some(c=>c.environment.id===e.id))return none;
  const afterHand=hand+Number(e.handDelta),energy=before+Number(e.energyDelta);
  if(!Number.isFinite(before)||before<1||!Number.isInteger(hand)||!Number.isFinite(deck)||!Number.isFinite(capacity)||afterHand<1||energy<1||energy>Math.max(5,capacity)||deck<afterHand+relic||afterHand+relic>10)return none;
  const hp=Number(input.maxHp),fraction=Math.max(0,Math.min(.1,Number(e.blockFraction)||0));
  if(fraction&&(!Number.isFinite(hp)||hp<1))return none;
  return{active:true,hand:afterHand,energy,block:Math.round(Math.max(0,hp||0)*fraction),strength:Math.max(0,Number(e.strength)||0)};
 }
 return Object.freeze({VERSION,CHAPTERS,LOCATION_TACTICS,chapter,rhythm,pickNode,eventKind,environment,openingPlan,locationTactic,locationAction,environmentBadge});
});
