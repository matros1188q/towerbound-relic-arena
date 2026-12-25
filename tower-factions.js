/* TowerBound: permanent character alliances, bounded first-clear receipts. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TowerboundFactions=api;})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION=1,MAX_JOIN_FLOOR=241;
 const faction=(id,name,art,description,rank,missions)=>Object.freeze({id,name,art,description,rank,missions:Object.freeze(missions.map(Object.freeze))});
 const task=(id,title,goal,target,rep,silver,type,quantity)=>({id,title,goal,target,rep,silver,type,quantity});
 const FACTIONS=Object.freeze({
  wardens:faction('wardens','Орден Железной Печати','assets/ui/sections/profile-armored-knight.jpg','Хранители проходов, кузнецы и верные стражи. Вознаграждают дисциплину и победы над хранителями.','Страж Железной Печати',[
   task('watch','На страже','Пройди 2 новых этажа по обычному маршруту',2,30,80,'refine_stone',1),
   task('duty','Железная служба','Пройди в бою 3 новых этажа',3,30,120,'refine_stone',2),
   task('gate','Клятва хранителя','Победи босса на новом этаже, кратном 10',1,40,180,'refine_stone',3)]),
  archivists:faction('archivists','Братство Зеркального Архива','assets/ui/sections/talents-archivist.jpg','Хранители забытых имён и тайн Отражения. Разведывают башню и награждают исследователей.','Летописец Отражения',[
   task('reflection','По ту сторону','Пройди 2 новых этажа, посетив хотя бы одну комнату Отражения',2,30,80,'craft_material',6),
   task('chronicle','Книга открытий','Пройди в бою 3 новых этажа',3,30,120,'craft_material',8),
   task('rune','Запись хранителя','Победи босса на новом этаже, кратном 10',1,40,180,'chisel',1)]),
  hunters:faction('hunters','Коготь Багровой Луны','assets/ui/asset-polish/community-blood-moon.webp','Охотники за истинной силой. Им нужны опасные маршруты, а не безопасные трофеи.','Охотник Багровой Луны',[
   task('danger','По кровавому следу','Пройди 2 новых этажа по опасному маршруту',2,30,80,'healing_potion',1),
   task('hunt','Жатва Башни','Пройди в бою 3 новых этажа',3,30,120,'healing_potion',2),
   task('bloodgate','Кровавый хранитель','Победи босса на новом этаже, кратном 10, после опасного маршрута',1,40,180,'safe_refine',1)])
 });
 const names={refine_stone:'Камень заточки',craft_material:'Ядро монстра',chisel:'Долото',safe_refine:'Защита заточки',healing_potion:'Зелье исцеления 50%'};
 const own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
 const integer=n=>Number.isSafeInteger(n);
 const stage=m=>Number(m?.stage);
 const rewardText=t=>t.silver+' серебра + '+names[t.type]+' ×'+t.quantity;
 function validState(c){
  const s=c?.progression?.towerFaction,f=own(FACTIONS,s?.id)?FACTIONS[s.id]:null;
  if(!f||s.version!==VERSION||!integer(s.joinedFloor)||s.joinedFloor<1||s.joinedFloor>MAX_JOIN_FLOOR||!integer(s.lastFloor)||s.lastFloor<s.joinedFloor-1||s.lastFloor>250||!s.counts||!Array.isArray(s.claimed)||s.claimed.length>3||new Set(s.claimed).size!==s.claimed.length)return null;
  if(Object.keys(s.counts).length!==3||!f.missions.every(t=>integer(s.counts[t.id])&&s.counts[t.id]>=0&&s.counts[t.id]<=t.target&&s.claimed.includes(t.id)===(s.counts[t.id]===t.target))||s.claimed.some(id=>!f.missions.some(t=>t.id===id)))return null;
  return s;
 }
 function eligible(c,m){const floor=stage(m);return !!c&&c.run?.expeditionMap===m&&m?.living?.version===1&&m.currentNodeId==='start'&&m.living.path?.length===1&&!m.completed&&(!c.run?.stage||(Number(c.run.stage.stage)===floor&&!c.run.stage.temporaryEncounterType&&!c.run.stage.autoReplay&&!c.run.stage.expedition&&!c.run.stage.uiBattleSnapshot&&!(c.run.stage.killedIndices||[]).length))&&!c.run?.dailyChallengeActive&&integer(floor)&&floor>=1&&floor<=MAX_JOIN_FLOOR&&Number(c.progress?.currentStage)===floor&&Number(c.progress?.highestEver)<floor;}
 function join(c,m,id){if(!eligible(c,m)||!own(FACTIONS,id)||own(c.progression,'towerFaction')||(c.progression!=null&&(typeof c.progression!=='object'||Array.isArray(c.progression))))return false;
  const f=FACTIONS[id];c.progression=c.progression||{};c.progression.towerFaction={version:VERSION,id,joinedFloor:stage(m),lastFloor:stage(m)-1,counts:Object.fromEntries(f.missions.map(t=>[t.id,0])),claimed:[]};return true;
 }
 function view(c,m){
  const s=validState(c);if(!s){if(own(c?.progression,'towerFaction'))return {invalid:true};return {canJoin:eligible(c,m),factions:Object.values(FACTIONS).map(f=>({...f,missions:f.missions.map(t=>({...t,reward:rewardText(t)}))}))};}
  const f=FACTIONS[s.id];return {alliance:{...f,rep:f.missions.filter(t=>s.claimed.includes(t.id)).reduce((n,t)=>n+t.rep,0),joinedFloor:s.joinedFloor,missions:f.missions.map(t=>({...t,progress:s.counts[t.id],done:s.claimed.includes(t.id),reward:rewardText(t)}))}};
 }
 // An ordinary living final battle produces two independent pieces of evidence:
 // the engine advanced the real character, and the map rules accepted its final receipt.
 // Preview, replay, training, ritual-only finish and duplicate floor callbacks cannot award.
 function finalEvidence(c,m){
  const floor=stage(m),combat=m?.living?.combat;
  return !!c&&c.run?.expeditionMap===m&&!c.run?.stage&&!c.run?.dailyChallengeActive&&m?.completed===true&&m.currentNodeId==='boss'&&m.boss?.status==='cleared'&&integer(floor)&&floor>=1&&floor<=250&&Number(c.progress?.highestEver)===floor&&combat?.final?.firstClear===true&&combat.final.nodeId==='boss'&&Array.isArray(combat.receipts)&&combat.receipts.some(r=>r?.nodeId==='boss'&&r.final===true&&r.won===true&&Number(r.floor)===floor&&r.mapSeed===m.seed);
 }
 function settle(c,m){
  const s=validState(c),floor=stage(m);if(!s||!finalEvidence(c,m)||floor<s.joinedFloor||floor<=s.lastFloor||s.claimed.length===3)return null;
  const path=Array.isArray(m.living?.path)?m.living.path:[],nodes=(m.nodes||[]).filter(n=>path.includes(n.id)&&n.status==='cleared');
  const route=nodes.find(n=>['standard','danger','swift'].includes(n.routeId))?.routeId||m.selectedRouteId;
  const reflection=nodes.some(n=>n.livingWorld==='reflection'||String(n.id).startsWith('mirror-'));
  const boss=floor%10===0,quals={watch:route==='standard',duty:true,gate:boss,reflection,chronicle:true,rune:boss,danger:route==='danger',hunt:true,bloodgate:boss&&route==='danger'};
  const f=FACTIONS[s.id],counts={...s.counts},claimed=[...s.claimed],newly=[];
  for(const t of f.missions){if(claimed.includes(t.id)||!quals[t.id])continue;counts[t.id]++;if(counts[t.id]===t.target){claimed.push(t.id);newly.push(t);}}
  const silver=newly.reduce((n,t)=>n+t.silver,0),wallet=Number(c.silver);
  if(!Number.isSafeInteger(wallet)||wallet<0||!Number.isSafeInteger(wallet+silver)||!Array.isArray(c.bag))return null;
  // Prepare rewards without touching the old bag, gear, equipment or account.
  const bag=c.bag.slice(),occupied=new Set([...bag,...(c.gear||[])].filter(Boolean).map(item=>item.id)),loot=[];
  for(const t of newly){const id='tb-faction-'+c.id+'-'+f.id+'-'+t.id;
   if(occupied.has(id))return null;occupied.add(id);
   const item={id,type:t.type,quantity:t.quantity};if(t.type==='healing_potion')item.healFraction=.5;
   bag.push(item);loot.push({...item,name:names[t.type]});
  }
  c.progression.towerFaction={...s,lastFloor:floor,counts,claimed};if(newly.length){c.silver=wallet+silver;c.bag=bag;}
  const notices=[];for(const t of f.missions)if(counts[t.id]>s.counts[t.id])notices.push(f.name+' · '+t.title+' '+counts[t.id]+'/'+t.target+(claimed.includes(t.id)?' · +'+t.rep+' репутации · '+rewardText(t):''));
  if(newly.length&&claimed.length===3)notices.push('Почётное звание: '+f.rank+' · 100 / 100 репутации');
  return {silver,loot,notices};
 }
 const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 function render(v){
  if(!v)return '';if(v.invalid)return '<p class="tb-lt-adventure-notice">Союз фракции повреждён; награды недоступны до восстановления сохранения.</p>';
  const card=(f,joined)=>'<article class="tb-faction-card" data-faction="'+esc(f.id)+'"><div class="tb-faction-art"><img src="'+esc(f.art)+'" alt="" decoding="async"><div><small>'+ (joined?'ТВОЙ СОЮЗ':'ФРАКЦИЯ БАШНИ')+'</small><b>'+esc(f.name)+'</b></div></div><div class="tb-faction-copy"><p>'+esc(f.description)+'</p>'+(joined?'<div class="tb-faction-reputation"><b>Репутация '+f.rep+' / 100</b><progress value="'+f.rep+'" max="100" aria-label="Репутация фракции"></progress><small>'+esc(f.rep===100?f.rank:'Звание при 100: '+f.rank)+'</small></div>':'')+'<ul>'+f.missions.map(t=>'<li class="'+(t.done?'is-done':'')+'"><b>'+esc(t.title)+(joined?' · '+t.progress+'/'+t.target:'')+'</b><small>'+esc(t.goal)+'</small><span>'+esc(t.done?'Награда получена':t.reward+' · +'+t.rep+' реп.')+'</span></li>').join('')+'</ul>'+(joined?'<small>Союз постоянный. Другие фракции недоступны.</small>':v.canJoin?'<button type="button" class="tb-event-choice" data-faction-join="'+esc(f.id)+'">ВСТУПИТЬ НАВСЕГДА</button>':'')+'</div></article>';
  return '<details class="tb-lt-factions"><summary>СОЮЗЫ БАШНИ'+(v.alliance?' · '+v.alliance.rep+' / 100':'')+'</summary><p>'+ (v.alliance?'Задания засчитываются только за новые этажи, завершённые в настоящем бою.':'Выбери один постоянный союз. Другие будут закрыты для этого героя. Задания и награды однократные.'+(v.canJoin?'':' Вступление доступно на входе в новый этаж до 241-го включительно.'))+'</p>'+(v.alliance?card(v.alliance,true):v.factions.map(f=>card(f,false)).join(''))+'</details>';
 }
 return Object.freeze({VERSION,FACTIONS,join,view,settle,render});
});
