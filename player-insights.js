/* Player insights: local/account-saved receipts only. No global analytics or background uploads. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 if(!root?.document||root.TowerboundPlayerInsights)return;
 root.TowerboundPlayerInsights=Object.freeze({...api,...api.install(root,api)});
})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const BRANCHES=Object.freeze({assassin:['bleed','poison','execution'],bishop:['exorcism','healing','buffs'],dragonkin:['fire_dragon','ice_dragon','black_dragon'],destroyer:['fists','greatsword','wand_shield'],elemental:['darkness','water','earth'],duelist:['dual_swords','sword_shield','rapier'],shaman:['spirits','dark_gods','nature']});
 const MAX_CARDS=128,MAX_COUNT=1000000000,MAX_DAMAGE=1000000000000;
 const ID=/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,99}$/;
 const safeId=x=>typeof x==='string'&&ID.test(x)&&!['constructor','prototype','__proto__'].includes(x);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const count=(x,max=MAX_COUNT)=>Number.isFinite(Number(x))?Math.max(0,Math.min(max,Math.floor(Number(x)))):0;
 const add=(a,b,max=MAX_COUNT)=>Math.min(max,count(a,max)+count(b,max));
 const own=(x,k)=>obj(x)&&Object.hasOwn(x,k)?x[k]:undefined;
 function buildKey(hero){const id=hero?.classId;if(!Object.hasOwn(BRANCHES,id))return '';const branch=BRANCHES[id].includes(hero.branch)?hero.branch:'base';return id+'.'+branch;}
 function validBuild(k){if(typeof k!=='string')return false;const [c,b,...rest]=k.split('.');return !rest.length&&Object.hasOwn(BRANCHES,c)&&(b==='base'||BRANCHES[c].includes(b));}
 function legalCard(db,id,hero){if(!safeId(id))return false;const card=own(db,id);if(!obj(card)||card.id!==id)return false;return [card.classId,card.class_id].every(c=>!c||c==='common'||c===hero?.classId);}
 function cleanRows(raw,withOutcome){const out=Object.create(null);if(!obj(raw))return out;for(const [id,v] of Object.entries(raw).slice(0,MAX_CARDS)){if(!safeId(id)||!Array.isArray(v))continue;const played=count(v[0]);if(!played)continue;const damage=count(v[1],MAX_DAMAGE);out[id]=withOutcome?[played,damage,Math.min(played,count(v[2])),Math.min(played,count(v[3]),count(v[2]))]:[played,damage];}return out;}
 function observe(battle,hero,receipt,database,accepted){
  if(!obj(battle)||battle.playerInsightsV1?.settled||accepted!==true||receipt?.side!=='hero'||!legalCard(database,receipt.cardId,hero))return false;
  const build=buildKey(hero),serial=receipt.id;if(!build||!Number.isSafeInteger(serial)||serial<1||serial>MAX_COUNT)return false;
  const prior=battle.playerInsightsV1;const data=prior?.build===build?prior:{build,rows:Object.create(null),last:0,settled:false};
  if(serial<=count(data.last))return false;
  const rows=cleanRows(data.rows,false),id=receipt.cardId,old=rows[id];
  if(!old&&Object.keys(rows).length>=MAX_CARDS)return false;
  rows[id]=[add(old?.[0],1),add(old?.[1],receipt.damage,MAX_DAMAGE)];
  battle.playerInsightsV1={build,rows,last:serial,settled:false};return true;
 }
 function cleanBuild(raw){const battles=count(raw?.battles),wins=Math.min(battles,count(raw?.wins));return {battles,wins,rows:cleanRows(raw?.rows,true)};}
 function settle(account,battle,hero,outcome,database){
  const b=battle?.playerInsightsV1,build=buildKey(hero);
  if(!obj(account)||!obj(b)||b.settled||!validBuild(build)||build!==b.build||(outcome!=='win'&&outcome!=='loss'))return false;
  const entries=Object.entries(cleanRows(b.rows,false)).filter(([id])=>legalCard(database,id,hero));if(!entries.length)return false;
  const source=account.playerInsightsV1,builds=Object.create(null);
  if(obj(source?.builds))for(const [k,v] of Object.entries(source.builds)){if(validBuild(k))builds[k]=cleanBuild(v);}
  const row=builds[build]||cleanBuild(null);row.battles=add(row.battles,1);if(outcome==='win')row.wins=add(row.wins,1);
  for(const [id,v] of entries){const old=row.rows[id];if(!old&&Object.keys(row.rows).length>=MAX_CARDS)continue;row.rows[id]=[add(old?.[0],v[0]),add(old?.[1],v[1],MAX_DAMAGE),add(old?.[2],1),add(old?.[3],outcome==='win'?1:0)];}
  builds[build]=row;account.playerInsightsV1={version:1,builds};b.settled=true;return true;
 }
 function stats(account,build='all'){
  const source=account?.playerInsightsV1?.builds,rows=Object.create(null),keys=obj(source)?Object.keys(source).filter(validBuild).sort():[];
  let battles=0,wins=0;
  for(const k of keys){if(build!=='all'&&k!==build)continue;const value=cleanBuild(source[k]);battles=add(battles,value.battles);wins=add(wins,value.wins);for(const [id,v] of Object.entries(value.rows)){const old=rows[id]||[0,0,0,0];rows[id]=[add(old[0],v[0]),add(old[1],v[1],MAX_DAMAGE),add(old[2],v[2]),add(old[3],v[3])];}}
  return {battles,wins,losses:Math.max(0,battles-wins),builds:keys,rows:Object.entries(rows).map(([id,v])=>({id,played:v[0],damage:v[1],fights:v[2],wins:v[3]})).sort((a,b)=>b.played-a.played||a.id.localeCompare(b.id))};
 }
 // Historical entries refer to verified released work, not simulated balance changes.
 // Future releases append immutable IDs and narrowly scoped class/branch/card/gear facts.
 const registry=Object.freeze([
  {id:'1880-accepted-impact',release:1880,title:'Композиция попадания',body:'Вспышка, частицы, число и реакция связаны с подтверждённым попаданием; уменьшены повторные эффекты и поправлено движение руки Убийцы со спины.',scope:{all:true}},
  {id:'1880-enemy-motion',release:1880,title:'Движения противников',body:'Добавлены реакции на блок, индивидуальные движения семейств и падение при добивающем ударе; улучшены переходы фаз боссов.',scope:{all:true}},
  {id:'1880-status-atlas',release:1880,title:'Иконки состояний',body:'Яд и кровотечение используют общий компактный атлас с сохранением исходных изображений.',scope:{cardEffects:['poison','bleed']}},
  {id:'1880-pages-compact',release:1880,title:'Компактная сборка',body:'Три основных файла интерфейса и боя уплотняются при публикации без изменения исходного кода.',scope:{all:true}},
  {id:'1879-combat-audio',release:1879,title:'Звуковая режиссура боя',body:'Разделены приоритеты обычного попадания, крита, блока и массовых эффектов; сохранены громкость, отключение звука и существующие звуки.',scope:{all:true}},
  {id:'1879-hero-motion',release:1879,title:'Движения героев',body:'Добавлены отдельные движения видимых частей силуэта и индивидуальные последовательности атак семи классов. Существующее искусство и расчёт урона сохранены.',scope:{all:true}},
  {id:'1878-combat-performance',release:1878,title:'Производительность боя',body:'Сокращены повторные пересчёты расположения противников и выделения графических буферов; добавлены проверки боя, арены, рынка и сохранений. Игровые правила не изменены.',scope:{all:true}},
  {id:'1877-code-cleanup',release:1877,title:'Чистота игрового кода',body:'Удалены четыре дублирующихся определения, включая повторные настройки звука и тестовые обработчики. Действующие игровые правила сохранены.',scope:{all:true}},
  {id:'1876-player-market',release:1876,title:'Рынок игроков',body:'В Магазине появился защищённый торговый склад: подтверждённая победа недели открывает отдельное торговое серебро, сертифицированные ядра и кольцо; обычный рюкзак и серебро не вносятся на рынок.',scope:{all:true}},
  {id:'1875-inventory-undo',release:1875,title:'Отмена ручного разбора',body:'В журнале вещей можно вернуть предмет, разобранный через облако не более 10 минут назад, если полученные материалы ещё доступны.',scope:{anyGear:true}},
  {id:'1874-guild-season',release:1874,title:'Лига гильдий и выбор сезона',body:'В Общении доступна недельная лига с подтверждёнными результатами турнира и голосование за модификатор следующего сезона.',scope:{all:true}},
  {id:'1873-player-insights',release:1873,title:'Статистика карт и отчёты',body:'В Колоде добавлена личная статистика фактически сыгранных карт и завершённых ручных боёв; из настроек можно отправить отчёт об ошибке с подтверждением.',scope:{all:true}},
  {id:'1872-refuge',release:1872,title:'Личное убежище',body:'Общее место аккаунта для героев, фамильяров и трофеев. Украшения открываются за достижения.',scope:{all:true}},
  {id:'1872-ngplus',release:1872,title:'Новая игра+',body:'После подтверждённой победы над боссом 250-го этажа доступно добровольное восхождение с усиленными противниками и отдельными целями.',scope:{all:true}},
  {id:'1871-arena-draft',release:1871,title:'Арена: драфт',body:'Обычная арена теперь предлагает выбор 20 карт по одной из трёх; максимум 10 боёв, третье поражение завершает попытку.',scope:{all:true}},
  {id:'1870-build-tools',release:1870,title:'Обмен и сравнение сборок',body:'Можно поделиться кодом сборки и сравнить две доступные колоды на одинаковых тренировочных условиях.',scope:{anyCard:true}},

  {id:'1869-social-desktop',release:1869,title:'Окна Общения на ПК',body:'Внутренние окна гильдии, друзей, пропуска и рейтинга сохраняют пропорции на больших экранах. Мобильное оформление не менялось.',scope:{platform:'desktop',all:true}},
  {id:'1868-desktop-layout',release:1868,title:'Интерфейс ПК',body:'Игра адаптирована к большим экранам; мобильная верстка сохранена.',scope:{platform:'desktop',all:true}},
  {id:'1867-familiar-ages',release:1867,title:'Возраст фамильяров',body:'В Зале героя и бою используются соответствующие возрасту иллюстрации пяти фамильяров.',scope:{familiars:true}},
  {id:'1866-cloud',release:1866,title:'Вход и облачное сохранение',body:'Сохранение не ждёт зависшую блокировку авторизации.',scope:{all:true}},
  {id:'1846-card-refinement-effect',release:1846,title:'Закалка карт',body:'Восстановлен визуальный эффект принятого улучшения карты на привале.',scope:{anyCard:true}},
  {id:'1844-poison-bleed',release:1844,title:'Яд и кровотечение',body:'Восстановлены статические эффекты состояний яда и кровотечения на арене.',scope:{cardEffects:['poison','bleed']}},
  {id:'1835-equipment-disassembly',release:1835,title:'Разбор снаряжения',body:'Проверено исправление массовой разборки обычного снаряжения, счетчика предметов и отмены подтверждения.',scope:{anyGear:true}}
 ]);
 function inventoryIds(hero){
  const gear=[...(Array.isArray(hero?.gear)?hero.gear.filter(obj):[]),...(Array.isArray(hero?.bag)?hero.bag.filter(x=>obj(x)&&(x.slot!==undefined||x.equipSlot!==undefined||x.type==='equipment'||x.kind==='equipment')):[])];
  return {gear,ids:new Set(gear.flatMap(x=>[x.id,x.itemId,x.baseId,x.templateId,x.gearId,x.slot,x.rarity]).filter(safeId))};
 }
 function matches(scope,ctx){
  if(!obj(scope))return false;
  const h=ctx?.hero;if(!h||!buildKey(h))return false;
  if(scope.platform&&scope.platform!==ctx.platform)return false;
  if(Array.isArray(scope.classes)&&!scope.classes.includes(h.classId))return false;
  if(Array.isArray(scope.branches)&&!scope.branches.includes(h.branch))return false;
  const cardIds=[...new Set([...(Array.isArray(ctx.cardIds)?ctx.cardIds:[]),...(Array.isArray(h.unlockedCards)?h.unlockedCards:[]),...(Array.isArray(h.deck)?h.deck.map(x=>typeof x==='string'?x:x?.id):[])])].filter(id=>legalCard(ctx.database,id,h));
  const inv=inventoryIds(h);
  if(Array.isArray(scope.cards)&&!scope.cards.some(id=>cardIds.includes(id)))return false;
  if(Array.isArray(scope.cardEffects)&&!cardIds.some(id=>scope.cardEffects.some(key=>Number(own(ctx.database,id)?.effects?.[key])>0)))return false;
  if(scope.anyCard&&!cardIds.length)return false;
  if(Array.isArray(scope.gear)&&!scope.gear.some(id=>inv.ids.has(id)))return false;
  if(scope.anyGear&&!inv.gear.length)return false;
  if(scope.familiars&&!(Array.isArray(ctx.account?.familiarChest?.owned)&&ctx.account.familiarChest.owned.length))return false;
  return !!(scope.all||scope.classes||scope.branches||scope.cards||scope.cardEffects||scope.gear||scope.anyGear||scope.anyCard||scope.familiars);
 }
 function notes(ctx,entries=registry){const seen=new Set(Array.isArray(ctx?.account?.playerPatchNotesSeenV1)?ctx.account.playerPatchNotesSeenV1.filter(safeId):[]);return entries.filter(x=>safeId(x?.id)&&Number.isSafeInteger(x?.release)&&matches(x.scope,ctx)).map(x=>({...x,seen:seen.has(x.id)})).sort((a,b)=>b.release-a.release||a.id.localeCompare(b.id));}
 function markSeen(account,ids,entries=registry){if(!obj(account)||!Array.isArray(ids))return false;const valid=new Set(entries.map(x=>x.id)),old=Array.isArray(account.playerPatchNotesSeenV1)?account.playerPatchNotesSeenV1.filter(id=>safeId(id)&&valid.has(id)):[];const next=[...new Set([...old,...ids.filter(id=>safeId(id)&&valid.has(id))])].slice(-256);if(JSON.stringify(next)===JSON.stringify(old))return false;account.playerPatchNotesSeenV1=next;return true;}
 const CODES=new Set(['BOOT_FAILED','LOCAL_READ_FAILED','LOCAL_WRITE_FAILED','CLOUD_LOAD_FAILED','CLOUD_SAVE_FAILED','CLOUD_BUSY','CLOUD_CONFLICT','UI_RENDER_FAILED','CARD_RECOVERY','ENEMY_RECOVERY','ENEMY_WATCHDOG','RESTORE_FAILED','GLOBAL_ERROR','GLOBAL_REJECTION','RECOVERY_BLOCKED','RECOVERY_RENDER_FAILED']);
 const SCREENS=new Set(['map','battle','profile','characters','death','boot','unknown']);
 const ERROR_CLASSES=new Set(['Error','TypeError','SyntaxError','RangeError','ReferenceError','QuotaExceededError','SecurityError','AbortError','NetworkError','NotAllowedError','InvalidStateError','TimeoutError','Other']);
 const CLOUD_CODES=new Set(['55P03','40001','PGRST002','PGRST003','23505','42501','57014','OTHER']);
 const enumVal=(set,x,fallback)=>set.has(x)?x:fallback;
 function diagnostic(data={}){
  const agent=typeof data.userAgent==='string'?data.userAgent:'';
  const browser=/Firefox\//i.test(agent)?'Firefox':/Edg\//i.test(agent)?'Edge':/Chrome\/|CriOS\//i.test(agent)?'Chromium':/Safari\//i.test(agent)?'Safari':'Other';
  return {schema:1,release:count(data.release,999999),screen:enumVal(SCREENS,data.screen,'unknown'),width:count(data.width,10000),height:count(data.height,10000),browser,online:data.online===true,events:(Array.isArray(data.events)?data.events:[]).filter(x=>CODES.has(x?.code)).slice(-16).map(x=>({code:x.code,count:Math.max(1,count(x.count,99)),screen:enumVal(SCREENS,x.screen,'unknown'),errorClass:enumVal(ERROR_CLASSES,x.errorClass,'Other'),cloudCode:enumVal(CLOUD_CODES,x.cloudCode,'OTHER')}))};
 }
 function redact(value){return String(value??'').slice(0,4000).replace(/https?:\/\/[^\s<>"']+/gi,'[ссылка скрыта]').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[адрес скрыт]').replace(/\bBearer\s+[^\s,;]+/gi,'[токен скрыт]').replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,'[токен скрыт]').replace(/(?:password|passwd|passphrase|access[_ -]?token|refresh[_ -]?token|token|session(?:[_ -]?id)?|api[_ -]?key|authorization|пароль|токен|сессия)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/giu,'[секрет скрыт]').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,600);}
 function install(root,api){
  const d=root.document,release=count(d.currentScript?.dataset?.release,999999)||Math.max(...registry.map(x=>x.release));
  let context=()=>null,current=null;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cloudUser=()=>root.TowerboundCloud?.session?.user?.id||null;
  const format=n=>Number(n||0).toLocaleString('ru-RU');
  const getContext=()=>{try{return context()||{};}catch(_){return {};}};
  const getNotes=()=>api.notes(getContext());
  function close(force=false){
   const state=current;if(!state||state.busy&&!force)return false;
   current=null;state.cancelled=true;state.stream?.getTracks?.().forEach(x=>x.stop());
   state.overlay.remove();d.body.classList.remove('tb-player-report-capture');
   if(state.focus?.isConnected)state.focus.focus({preventScroll:true});return true;
  }
  function shell(title){
   if(current&&!close())return null;
   const overlay=d.createElement('div');overlay.className='tb-player-insights-overlay';
   overlay.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="tbPlayerInsightsTitle" class="tb-player-insights-dialog"><header><h2 id="tbPlayerInsightsTitle">'+esc(title)+'</h2><button type="button" class="tb-insights-close" aria-label="Закрыть">×</button></header><div class="tb-insights-body"></div></section>';
   const state={overlay,body:overlay.querySelector('.tb-insights-body'),focus:d.activeElement,user:cloudUser(),cancelled:false,busy:false};current=state;
   overlay.querySelector('.tb-insights-close').addEventListener('click',()=>close());
   overlay.addEventListener('click',e=>{e.stopPropagation();if(e.target===overlay)close();});
   overlay.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const elements=[...overlay.querySelectorAll('button:not(:disabled),select:not(:disabled),textarea:not(:disabled),input:not(:disabled),[tabindex="0"]')].filter(e=>e.getClientRects().length);if(!elements.length){e.preventDefault();return;}const first=elements[0],last=elements.at(-1);if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus();}}});
   d.body.append(overlay);overlay.querySelector('.tb-insights-close').focus({preventScroll:true});return state;
  }
  const same=state=>current===state&&!state.cancelled&&cloudUser()===state.user;
  function showStats(){
   const ctx=getContext();if(!ctx.hero||!ctx.account||ctx.training)return;
   const state=shell('Статистика карт');if(!state)return;
   const active=buildKey(ctx.hero),all=api.stats(ctx.account,'all'),builds=[...new Set([active,...all.builds])].filter(validBuild),classLabel=key=>{const [cls,b]=key.split('.');const def=ctx.classes?.[cls];return (def?.name||cls)+' · '+(b==='base'?'Без специализации':def?.branches?.find(x=>x.id===b)?.name||b);};
   state.body.innerHTML='<p class="tb-insights-muted">Личные данные завершённых ручных боёв Башни. Тренировки, PvP, автобой и временные режимы не учитываются. Новая статистика не восстанавливает старые бои.</p><div class="tb-insights-filters"><label>Сборка<select data-insights-build><option value="all">Все мои классы и специализации</option>'+builds.map(k=>'<option value="'+esc(k)+'" '+(k===active?'selected':'')+'>'+esc(classLabel(k))+'</option>').join('')+'</select></label><label>Сортировка<select data-insights-order><option value="played">Разыгрывания</option><option value="damage">Прямой урон</option><option value="wins">Победы</option><option value="rate">Доля побед</option></select></label></div><div data-insights-results></div><small class="tb-insights-muted">Доля побед — победы среди схваток, где карта была сыграна, а не доказательство её эффективности. Прямой урон взят из квитанций резолвера; поздние тики состояний отдельно не приписываются карте. Данные других игроков не собираются.</small>';
   const result=state.body.querySelector('[data-insights-results]'),select=state.body.querySelector('[data-insights-build]'),order=state.body.querySelector('[data-insights-order]');
   const paint=()=>{if(!same(state))return;const model=api.stats(ctx.account,select.value),metric=order.value,rows=model.rows.slice().sort((a,b)=>(metric==='rate'?b.wins/Math.max(1,b.fights)-a.wins/Math.max(1,a.fights):b[metric]-a[metric])||b.fights-a.fights||a.id.localeCompare(b.id));result.innerHTML='<div class="tb-insights-counts"><b>'+format(model.battles)+'<small>Схватки</small></b><b>'+format(model.wins)+'<small>Победы</small></b><b>'+format(model.losses)+'<small>Поражения</small></b></div>'+(rows.length?'<div class="tb-insights-table-wrap" tabindex="0" aria-label="Прокрутка таблицы"><table class="tb-insights-table"><thead><tr><th>Карта</th><th>Сыграно</th><th>Урон</th><th>Бои</th><th>Победы</th></tr></thead><tbody>'+rows.map(r=>'<tr><th>'+esc(own(ctx.database,r.id)?.name||r.id)+'</th><td>'+format(r.played)+'</td><td>'+format(r.damage)+'</td><td>'+format(r.fights)+'</td><td>'+format(r.wins)+' · '+Math.round(r.wins*100/Math.max(1,r.fights))+'%</td></tr>').join('')+'</tbody></table></div>':'<p class="tb-insights-empty">Ещё нет записанных завершённых схваток с картами этой сборки. Статистика появится после настоящих боёв.</p>');};
   select.addEventListener('change',paint);order.addEventListener('change',paint);paint();
  }
  function showNotes(){
   const ctx=getContext();if(!ctx.hero||!ctx.account||ctx.training)return;
   const state=shell('Обновления моего героя');if(!state)return;const entries=api.notes(ctx);
   state.body.innerHTML='<p class="tb-insights-muted">Только выпущенные изменения, относящиеся к текущему герою, его картам, снаряжению или общим системам игры.</p>'+(entries.length?entries.map(x=>'<article class="tb-insights-note '+(!x.seen?'is-new':'')+'"><small>v'+x.release+(!x.seen?' · НОВОЕ':' · ПРОЧИТАНО')+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.body)+'</p></article>').join(''):'<p class="tb-insights-empty">Нет подходящих записей об обновлениях.</p>')+(entries.some(x=>!x.seen)?'<button type="button" class="tb-insights-primary" data-insights-read>Отметить показанные записи прочитанными</button>':'');
   const btn=state.body.querySelector('[data-insights-read]');if(btn)btn.addEventListener('click',()=>{if(!same(state))return;const fresh=getContext();if(fresh.account!==ctx.account||fresh.training)return;const visible=new Set(api.notes(fresh).map(x=>x.id));if(api.markSeen(ctx.account,entries.filter(x=>visible.has(x.id)).map(x=>x.id)))ctx.save?.();close();});
  }
  function buttons(){
   const ctx=getContext(),n=ctx.hero&&ctx.account?api.notes(ctx).filter(x=>!x.seen).length:0;
   return '<div class="tb-insights-entry"><button type="button" data-player-insights="stats">Статистика карт</button><button type="button" data-player-insights="notes">Обновления моего героя'+(n?' · '+n:'')+'</button><button type="button" data-player-insights="report">Сообщить об ошибке</button></div>';
  }
  // New notes are available via the unread counter, never by interrupting gameplay.
  function afterRender(){}
  function technical(){
   const ctx=getContext();return api.diagnostic({release,screen:ctx.screen||'unknown',width:root.innerWidth,height:root.innerHeight,userAgent:root.navigator?.userAgent,online:root.navigator?.onLine===true,events:root.TowerboundErrorJournal?.entries?.()||[]});
  }
  function jpeg(source,w,h){
   if(!w||!h||w>15000||h>15000)throw Error('Размер изображения недоступен');
   let scale=Math.min(1,900/Math.max(w,h)),canvas=d.createElement('canvas'),out='';
   for(let attempt=0;attempt<5;attempt++){
    canvas.width=Math.max(1,Math.floor(w*scale));canvas.height=Math.max(1,Math.floor(h*scale));
    const c=canvas.getContext('2d');if(!c)throw Error('Не удалось подготовить изображение');c.fillStyle='#111016';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(source,0,0,canvas.width,canvas.height);
    out=canvas.toDataURL('image/jpeg',.74);if(out.startsWith('data:image/jpeg;base64,')&&out.length<=220000)return out;scale*=.72;
   }throw Error('Снимок слишком большой');
  }
  const rasterTypes=new Set(['image/png','image/jpeg','image/webp','image/avif','image/heic','image/heif']);
  async function fileImage(file){if(!file||!rasterTypes.has(String(file.type).toLowerCase())||file.size>12*1024*1024)throw Error('Выберите PNG, JPEG, WebP или HEIC до 12 МБ');const url=root.URL.createObjectURL(file);try{const image=new root.Image();image.src=url;await image.decode();return jpeg(image,image.naturalWidth,image.naturalHeight);}finally{root.URL.revokeObjectURL(url);}}
  const captureHandle='towerbound-bug-report-current-tab';
  function screenCaptureSupported(){const m=root.navigator?.mediaDevices;return typeof m?.getDisplayMedia==='function'&&typeof m?.setCaptureHandleConfig==='function';}
  async function captureGame(state){
   const m=root.navigator.mediaDevices;
   if(!screenCaptureSupported())throw Error('Захват вкладки недоступен. Приложите снимок с устройства.');
   m.setCaptureHandleConfig({handle:captureHandle,exposeOrigin:true,permittedOrigins:[root.location.origin]});
   let stream,video;
   try{
    stream=await m.getDisplayMedia({video:{displaySurface:'browser',frameRate:2},audio:false,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'});
    state.stream=stream;const track=stream.getVideoTracks()[0],handle=track?.getCaptureHandle?.();if(!same(state)||handle?.handle!==captureHandle||handle?.origin!==root.location.origin||track.getSettings?.().displaySurface!=='browser')throw Error('Выберите именно вкладку игры. Другие окна не захватываются.');
    // Capturing only our own current tab. Hide the report form and credential fields
    // while drawing a fresh frame, so neither the description nor auth UI can leak.
    state.overlay.style.visibility='hidden';d.body.classList.add('tb-player-report-capture');
    video=d.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;await video.play();
    await new Promise(resolve=>root.setTimeout(resolve,750));
    if(!same(state)||track.readyState!=='live')throw Error('Захват отменён');
    return jpeg(video,video.videoWidth,video.videoHeight);
   }finally{stream?.getTracks().forEach(x=>x.stop());state.stream=null;if(video)video.srcObject=null;state.overlay.style.visibility='';d.body.classList.remove('tb-player-report-capture');}
  }
  function uuid(){if(typeof root.crypto?.randomUUID==='function')return root.crypto.randomUUID();if(!root.crypto?.getRandomValues)throw Error('Безопасный идентификатор недоступен');const b=root.crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
  function showReport(){
   const state=shell('Сообщить об ошибке');if(!state)return;
   const meta=technical();let attachment=null,request=null,capturing=false;
   state.body.innerHTML='<p class="tb-insights-muted">Отчёт не отправляется автоматически. Напишите, что произошло, и при желании приложите снимок. Проверьте его: не добавляйте пароли, переписку и другие личные данные.</p><label>Что произошло?<textarea data-insights-description maxlength="600" rows="4" placeholder="Например: после завершения хода карта осталась в руке"></textarea></label><div class="tb-insights-report-image"><button type="button" data-insights-capture '+(!screenCaptureSupported()?'disabled':'')+'>Снять текущую вкладку</button><label class="tb-insights-file">Приложить снимок с устройства<input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/heic,image/heif" data-insights-file></label><small class="tb-insights-muted">'+(!screenCaptureSupported()?'На этом устройстве используйте обычный скриншот и приложите его вручную.':'Браузер спросит разрешение. Захватывается только текущая вкладка игры.')+'</small><img data-insights-preview hidden alt="Предпросмотр снимка"><button type="button" data-insights-remove hidden>Удалить снимок</button></div><details><summary>Технические данные (посмотреть)</summary><pre data-insights-diagnostics></pre></details><label class="tb-insights-consent"><input type="checkbox" data-insights-consent><span>Я проверил описание и снимок, согласен отправить отчёт и показанные технические данные разработчику.</span></label><button type="button" class="tb-insights-primary" data-insights-send disabled>Отправить отчёт</button><p class="tb-insights-status" role="status" data-insights-status></p>';
   const find=key=>state.body.querySelector('[data-insights-'+key+']'),desc=find('description'),consent=find('consent'),send=find('send'),file=find('file'),cap=find('capture'),preview=find('preview'),remove=find('remove'),status=find('status'),say=x=>{status.textContent=x;};
   find('diagnostics').textContent=JSON.stringify(meta,null,2);
   const fields=()=>{const locked=state.busy||!!request;desc.disabled=locked;consent.disabled=locked;file.disabled=locked||capturing;cap.disabled=locked||capturing||!screenCaptureSupported();remove.disabled=locked||capturing;send.disabled=!same(state)||!state.user||capturing||state.busy||(!request&&(!consent.checked||!api.redact(desc.value)));state.overlay.querySelector('.tb-insights-close').disabled=state.busy||capturing;};
   const setAttachment=x=>{attachment=x;preview.hidden=!x;remove.hidden=!x;if(x)preview.src=x;else preview.removeAttribute('src');consent.checked=false;fields();};
   if(!state.user)say('Для отправки личного отчёта войдите в аккаунт. Можно скопировать показанные данные вручную.');
   desc.addEventListener('input',()=>{consent.checked=false;fields();});consent.addEventListener('change',fields);remove.addEventListener('click',()=>{if(!request)setAttachment(null);});
   file.addEventListener('change',async()=>{if(!file.files?.[0]||request)return;capturing=true;fields();try{const data=await fileImage(file.files[0]);if(same(state)){setAttachment(data);say('Снимок подготовлен. Проверьте его перед отправкой.');}}catch(e){if(same(state))say('Не удалось подготовить изображение. Выберите другой снимок.');}finally{capturing=false;if(same(state)){file.value='';fields();}}});
   cap.addEventListener('click',async()=>{if(request||capturing)return;capturing=true;state.busy=true;fields();try{const data=await captureGame(state);if(same(state)){setAttachment(data);say('Снимок подготовлен. Проверьте его перед отправкой.');}}catch(e){if(same(state))say('Захват не выполнен. Выберите вкладку игры или приложите снимок с устройства.');}finally{capturing=false;state.busy=false;if(same(state))fields();}});
   send.addEventListener('click',async()=>{
    if(!same(state)||send.disabled||state.busy||!state.user)return;
    if(!root.TowerboundCloud?.submitBugReport){say('Отправка отчётов пока недоступна на сервере.');return;}
    // Preview the exact redacted text; when text changed, require a second
    // deliberate consent/submit rather than silently accepting hidden redaction.
    if(!request){const description=api.redact(desc.value);if(description!==desc.value.trim()){desc.value=description;consent.checked=false;say('В описании скрыты чувствительные данные. Проверьте результат и снова подтвердите отправку.');fields();return;}try{request={requestId:uuid(),description,diagnostic:meta,screenshot:attachment};}catch(_){say('Не удалось подготовить безопасную отправку.');return;}}
    state.busy=true;fields();say('Отправляем отчёт…');
    try{
     const receipt=await root.TowerboundCloud.submitBugReport(request);if(!same(state))return;
     if(receipt?.reportId!==request.requestId||typeof receipt.createdAt!=='string')throw Error('INVALID_RECEIPT');
     attachment=null;state.body.innerHTML='<div class="tb-insights-confirmed" role="status"><h3>Отчёт принят</h3><p>Разработчик сможет найти его по номеру:</p><code>'+esc(receipt.reportId)+'</code><p>Спасибо! Сохранение и персонаж не менялись.</p><button type="button" data-insights-done>Закрыть</button></div>';state.body.querySelector('[data-insights-done]').addEventListener('click',()=>close());
    }catch(error){if(same(state)){say(String(error?.code||'')==='TOO_MANY_REPORTS'?'Лимит отчётов исчерпан. Попробуйте позже.':'Не удалось подтвердить отправку. Повтор отправит тот же отчёт без создания дубля.');send.textContent='Повторить отправку';}}
    finally{state.busy=false;if(same(state)){if(state.body.querySelector('[data-insights-done]'))state.overlay.querySelector('.tb-insights-close').disabled=false;else fields();}}
   });fields();
  }
  d.addEventListener('click',e=>{const t=e.target?.closest?.('[data-player-insights]');if(!t||t.disabled||e.isTrusted!==true)return;e.preventDefault();e.stopImmediatePropagation();if(t.dataset.playerInsights==='stats')showStats();else if(t.dataset.playerInsights==='notes')showNotes();else if(t.dataset.playerInsights==='report')showReport();},true);
  root.addEventListener('towerbound-auth-change',()=>{if(current&&!same(current))close(true);});
  return {bind(fn){if(typeof fn==='function')context=fn;},buttons,afterRender,release};
 }
 return Object.freeze({buildKey,observe,settle,stats,notes,markSeen,registry,diagnostic,redact,install});
});
