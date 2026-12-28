/* TowerBound portable build descriptions. These are untrusted recommendations,
 * NOT saves, unlocks, gear instances or commands. Every import is validated by
 * the ordinary saved-deck engine before a new, unselected deck is created. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.TowerboundBuildTools=api;})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const PREFIX="TB1.",MAX_CODE=24000,FULL_DECK=15,MAX_DECKS=5;
 const CLASSES=new Set(["assassin","bishop","dragonkin","destroyer","elemental","duelist","shaman"]);
 const SLOT=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"],RARITY=["Обычная","Редкая","Эпическая","Легендарная","Богоподобная"];
 const branchOf=c=>typeof c?.branch==="object"?(c.branch?.id||c.branch?.branchId||null):(c?.branch||null);
 const own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
 const validId=x=>typeof x==="string"&&x.length>=1&&x.length<=100&&/^[a-zA-Z0-9._:-]+$/.test(x);
 const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 const textError=()=>new Error("Код сборки повреждён или имеет неподдерживаемый формат.");
 const safeRankRows=obj=>Object.entries(obj&&typeof obj==="object"&&!Array.isArray(obj)?obj:{}).filter(([id,n])=>validId(id)&&int(n,1,100)).sort(([a],[b])=>a.localeCompare(b)).slice(0,100);
 function equipmentDescriptor(item,index){
  if(!item||item.type!=="equipment"||item.legacyEquipment||!RARITY.includes(item.rarity))return null;
  const itemSlot=Number.isInteger(item.slot)?item.slot:SLOT.indexOf(item.slot==="legs"?"boots":item.slot==="accessory"?"amulet":item.slot);
  if(itemSlot!==index)return null;
  const descriptor={slot:index,rarity:item.rarity,level:Math.max(1,Math.min(10000,Math.floor(Number(item.itemLevel)||1))),refine:Math.max(0,Math.min(100,Math.floor(Number(item.refine)||0))),card:validId(item.cardId)?item.cardId:null,unique:validId(item.uniqueId)?item.uniqueId:null,branch:validId(item.branchId||item.branch)?(item.branchId||item.branch):null};
  return descriptor;
 }
 function snapshot(c,deck){
  if(!c||!CLASSES.has(c.classId)||!Array.isArray(deck?.cards)||deck.cards.length!==FULL_DECK||!deck.cards.every(validId))throw new Error("Сохрани полную колоду из 15 карт перед обменом.");
  return normalize({v:1,class:c.classId,branch:branchOf(c),cards:deck.cards.slice(),nodes:safeRankRows(c.talentTree?.ranks),talents:safeRankRows(c.talents),gear:Array.from({length:9},(_,i)=>equipmentDescriptor(c.gear?.[i],i))});
 }
 function rankRows(rows){
  if(!Array.isArray(rows)||rows.length>100)throw textError();
  const ids=new Set();
  return rows.map(row=>{if(!Array.isArray(row)||row.length!==2||!validId(row[0])||!int(row[1],1,100)||ids.has(row[0]))throw textError();ids.add(row[0]);return[row[0],row[1]];});
 }
 function normalize(x){
  if(!x||typeof x!=="object"||Array.isArray(x)||x.v!==1||!CLASSES.has(x.class)||!(x.branch===null||validId(x.branch))||!Array.isArray(x.cards)||x.cards.length!==FULL_DECK||!x.cards.every(validId)||!Array.isArray(x.gear)||x.gear.length!==9)throw textError();
  const nullable=id=>id===null||validId(id);
  const gear=x.gear.map((g,i)=>{if(g===null)return null;if(!g||typeof g!=="object"||g.slot!==i||!RARITY.includes(g.rarity)||!int(g.level,1,10000)||!int(g.refine,0,100)||!nullable(g.card)||!nullable(g.unique)||!nullable(g.branch))throw textError();
   return{slot:i,rarity:g.rarity,level:g.level,refine:g.refine,card:g.card,unique:g.unique,branch:g.branch};});
  // Rebuild only allow-listed fields: arbitrary extra keys and serialized
  // instance IDs, player IDs, account state, stats and mutations are discarded.
  return {v:1,class:x.class,branch:x.branch,cards:x.cards.slice(),nodes:rankRows(x.nodes),talents:rankRows(x.talents),gear};
 }
 function encode(value){
  const bytes=new TextEncoder().encode(JSON.stringify(normalize(value)));
  const binary=Array.from(bytes,b=>String.fromCharCode(b)).join("");
  const out=PREFIX+btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");if(out.length>MAX_CODE)throw textError();return out;
 }
 function decode(value){
  const code=String(value??"").trim();
  if(code.length>MAX_CODE||!code.startsWith(PREFIX)||!/^TB1\.[A-Za-z0-9_-]+$/.test(code))throw textError();
  try{const b64=code.slice(PREFIX.length).replace(/-/g,"+").replace(/_/g,"/");const binary=atob(b64+"=".repeat((4-b64.length%4)%4));const parsed=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(binary,ch=>ch.charCodeAt(0))));return normalize(parsed);}catch(_){throw textError();}
 }
 function cardLimit(card,id){return ["strike","defend","dash"].includes(id)?5:card?.rarity==="legendary"||card?.eliteTrophy?1:2;}
 function legalClass(card,classId){return !!card&&![card.classId,card.class_id].some(x=>x&&x!=="common"&&x!==classId)&&!["curse","status"].includes(card.type)&&!card.effects?.unplayable;}
 function sameGearType(g,local){return !!local&&g.rarity===local.rarity&&g.card===local.card&&g.unique===local.unique&&g.branch===local.branch;}
 function preview(value,c,{catalog,owned,treeNodes,branchTalents}){
  const x=normalize(value),same=c?.classId===x.class,branchMatch=same&&branchOf(c)===x.branch,ownedSet=new Set(owned||[]),counts=new Map();
  const cards=x.cards.map(id=>{const card=own(catalog,id)?catalog[id]:null,n=(counts.get(id)||0)+1;counts.set(id,n);
   const state=!card?"unknown":!same||!legalClass(card,c.classId)?"class":!ownedSet.has(id)?"locked":n>cardLimit(card,id)?"limit":"ready";return {id,name:String(card?.name||id),state};});
  const map=(defs)=>new Map((defs||[]).map(d=>[d.id,d]));
  const trees=map(treeNodes),old=map(branchTalents);
  const row=(entry,defs,ranks,branchOnly)=>{const [id,rank]=entry,d=defs.get(id),actual=Math.max(0,Math.floor(Number(own(ranks,id)?ranks[id]:0)||0));
   return{id,name:String(d?.name||id),rank,actual,state:!same||branchOnly&&!branchMatch?"class":!d||rank>Math.max(1,Number(d.maxRank||d.max_rank)||3)?"unknown":actual>=rank?"ready":"missing"};};
  const nodes=x.nodes.map(entry=>row(entry,trees,c?.talentTree?.ranks,false)),talents=x.talents.map(entry=>row(entry,old,c?.talents,true));
  const items=[...(c?.gear||[]),...(c?.bag||[])].filter(item=>item&&(!item.classId||item.classId===c.classId)&&(!item.class_id||item.class_id===c.classId));
  const gear=x.gear.flatMap((g,index)=>{
   if(!g)return [];
   if(!same)return [{...g,state:"class",match:null}];
   const options=items.map(item=>({item,descriptor:equipmentDescriptor(item,index)})).filter(({descriptor})=>sameGearType(g,descriptor));
   const matched=options.find(({descriptor})=>descriptor.level===g.level&&descriptor.refine===g.refine),similar=matched||options[0];
   return[{...g,state:matched?"ready":similar?"similar":"missing",match:similar?String(similar.item.name||"Предмет своего героя"):null}];
  });
  return {same,branchMatch,cards,nodes,talents,gear,canImport:same&&cards.length===15&&cards.every(x=>x.state==="ready")};
 }
 function importDeck(c,value,{validation,now=Date.now,maxDecks=MAX_DECKS}={}){
  const x=normalize(value);
  if(c?.classId!==x.class)throw new Error("Сборка другого класса.");
  const d=c.cardDecks;if(!d||!Array.isArray(d.list)||d.list.length>=maxDecks)throw new Error("Все места колод заняты.");
  if(typeof validation!=="function")throw new Error("Проверка колоды не загружена.");
  const base="shared-"+String(now()).replace(/[^0-9]/g,"").slice(-16);
  let id=base,suffix=1;while(d.list.some(row=>row?.id===id))id=base+"-"+suffix++;
  let n=1,name="Обменная "+n;while(d.list.some(row=>String(row?.name||"").normalize("NFC").trim().toLocaleLowerCase("ru")===name.toLocaleLowerCase("ru")))name="Обменная "+(++n);
  const deck={id,name,icon:d.list.length%4,cards:x.cards.slice()};
  const verdict=validation(deck);if(!verdict?.valid)throw new Error(verdict?.reason||"Колода не прошла проверку.");
  // deliberately append only. The active/equipped selection and combat piles
  // must not change; the normal deck manager can subsequently select it.
  d.list.push(deck);return deck;
 }
 function comparisonOptions(c,validate){
  const decks=Array.isArray(c?.cardDecks?.list)?c.cardDecks.list:[],legal=decks.filter(d=>d&&typeof d.id==="string"&&decks.filter(x=>x?.id===d.id).length===1&&validate(d)?.valid);
  const result=legal.map(d=>({key:"deck:"+d.id,name:String(d.name)+" · текущее снаряжение",deckId:d.id,cards:d.cards.slice(),presetId:null,slots:Array.from({length:9},(_,i)=>c.gear?.[i]?.id??null)}));
  const presets=Array.isArray(c?.equipmentPresets)?c.equipmentPresets:[];
  for(const p of presets){
   if(!p||typeof p.id!=="string"||presets.filter(x=>x?.id===p.id).length!==1||c.level<10||p.classId&&p.classId!==c.classId||(p.branchId||null)!==branchOf(c)||!Array.isArray(p.slots)||p.slots.length!==9)continue;
   const d=legal.find(d=>d.id===p.deckId);if(!d)continue;
   const all=[...(c.gear||[]),...(c.bag||[])].filter(Boolean),ids=new Set(),slots=p.slots.slice();let okay=true;
   for(let i=0;i<9;i++){const id=slots[i];if(id==null||id==="")continue;const rows=all.filter(x=>String(x.id)===String(id));if(ids.has(String(id))||rows.length!==1||!equipmentDescriptor(rows[0],i)||(rows[0].classId||rows[0].class_id)&&String(rows[0].classId||rows[0].class_id)!==c.classId){okay=false;break;}ids.add(String(id));}
   if(okay&&slots[0]&&slots[6]&&all.find(x=>String(x.id)===String(slots[0]))?.twoHanded)okay=false;
   if(okay)result.push({key:"preset:"+p.id,name:String(p.name)+" · "+String(d.name),deckId:d.id,cards:d.cards.slice(),presetId:p.id,slots});
  }
  return result;
 }
 const rng=seed=>{let n=seed>>>0||1;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296;};};
 function metrics(input){
  const clean=x=>Math.max(0,Math.round(Number(x)||0));
  const hp=clean(input.hp),maxHp=clean(input.maxHp),rounds=Math.max(1,clean(input.rounds)),damage=clean(input.damage),taken=clean(input.taken),cards=clean(input.cards);
  return{result:input.result,damage,taken,hp,maxHp,rounds,cards,hpPercent:maxHp?Math.round(Math.min(1,hp/maxHp)*100):0,damagePerRound:Math.round(damage/rounds),damagePerCard:cards?Math.round(damage/cards):0};
 }
 return Object.freeze({PREFIX,FULL_DECK,SLOT,MAX_CODE,snapshot,encode,decode,preview,importDeck,comparisonOptions,rng,metrics});
});
