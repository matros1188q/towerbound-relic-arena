(()=>{'use strict';
if(window.__TB_GUILD_SYSTEM_V1__)return;window.__TB_GUILD_SYSTEM_V1__=true;
const $=s=>document.querySelector(s),esc=window.TowerboundUtils.escapeHTML;const L=s=>window.TowerboundLocaleSocial?.text(s)??window.TowerboundLocale?.text(s)??s,localMarkup=h=>window.TowerboundLocaleSocial?.markup(h)??h,lang=()=>window.TowerboundLocale?.getLanguage()==='en'?'en-US':'ru-RU';
const guildStyle=document.createElement('style');guildStyle.id='tbGuildStyles';guildStyle.textContent="\n#socPanel .tbg-shell{display:grid;gap:10px;color:#f2ead7;min-width:0}\n#socPanel .tbg-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:14px;border:1px solid #d8b66b55;border-radius:16px;background:radial-gradient(circle at 10% 0%,#a27a3c30,transparent 55%),linear-gradient(145deg,#252b43,#141a2b)}\n#socPanel .tbg-head small,#socPanel .tbg-card>small{font-size:8px;letter-spacing:.16em;color:#d8bc82;font-weight:900}\n#socPanel .tbg-head h3{margin:5px 0;color:#ffe6b1;font-size:20px;line-height:1.2}\n#socPanel .tbg-head h3 span{font-size:13px;color:#c7b58e}\n#socPanel .tbg-head p{margin:4px 0 0;color:#aeb8cb;font-size:10px}\n#socPanel .tbg-head button,#socPanel .tbg-card-title button{flex:0 0 auto;padding:8px 10px;border:1px solid #ffffff26;border-radius:9px;background:#ffffff0b;color:#e8d8b8;font-size:10px}\n#socPanel .tbg-shell main{display:grid;gap:9px;min-width:0}\n#socPanel .tbg-card{min-width:0;padding:13px;border:1px solid #ffffff1b;border-radius:14px;background:linear-gradient(145deg,#252c42,#171d2e);box-shadow:inset 0 1px #ffffff08}\n#socPanel .tbg-card h3,#socPanel .tbg-card h4{margin:4px 0 9px;color:#f5dfb0}\n#socPanel .tbg-card p,#socPanel .tbg-card small{color:#aeb8cc;font-size:10px;line-height:1.5}\n#socPanel .tbg-card label{display:block;margin:9px 0 5px;color:#cbbd9f;font-size:10px}\n#socPanel .tbg-card input{box-sizing:border-box;width:100%;min-width:0;min-height:42px;padding:10px;border:1px solid #ffffff24;border-radius:10px;background:#0d1322;color:#fff1d2;font-size:14px}\n#socPanel .tbg-card button{border-radius:10px}\n#socPanel .tbg-primary{display:block;width:100%;min-height:44px;margin-top:10px;border:1px solid #e3c47d;background:linear-gradient(135deg,#856039,#49334a);color:#fff0ca;font-weight:900}\n#socPanel .tbg-danger{width:100%;min-height:40px;border:1px solid #d76e7066;background:#812f3a22;color:#f4a6a7}\n#socPanel .tbg-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}\n#socPanel .tbg-nav button{min-width:0;min-height:39px;padding:7px 4px;border:1px solid #ffffff1d;border-radius:10px;background:#ffffff08;color:#bfc8d8;font-size:10px;font-weight:800}\n#socPanel .tbg-nav button.is-active{border-color:#d8b66b99;background:linear-gradient(135deg,#72522e55,#30283e);color:#ffe3a6}\n#socPanel .tbg-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:12px 0}\n#socPanel .tbg-metrics>div{min-width:0;padding:9px 5px;border:1px solid #ffffff19;border-radius:10px;background:#ffffff08}\n#socPanel .tbg-metrics small{display:block;font-size:7px!important;letter-spacing:.1em;color:#aeb7ca!important}\n#socPanel .tbg-metrics b{display:block;margin-top:5px;color:#f5d995;font-size:13px;overflow-wrap:anywhere}\n#socPanel .tbg-daily{display:flex;flex-wrap:wrap;gap:7px;justify-content:space-between;padding:10px;border:1px solid #d8b66b33;border-radius:10px;background:#d8b66b0b;color:#c7cde0;font-size:10px}\n#socPanel .tbg-daily b{color:#f2d58e}\n#socPanel .tbg-shortcuts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}\n#socPanel .tbg-shortcuts button{min-height:54px;padding:10px;border:1px solid #d8b66b3d;border-radius:12px;background:linear-gradient(145deg,#2a3048,#171d2d);color:#f0d9a5;font-size:11px;font-weight:800}\n#socPanel .tbg-card-title{display:flex;align-items:center;justify-content:space-between;gap:8px}\n#socPanel .tbg-card-title h4{margin:0}\n#socPanel .tbg-rank{display:grid;grid-template-columns:32px minmax(0,1fr) auto;align-items:center;gap:8px;padding:9px 2px;border-bottom:1px solid #ffffff12}\n#socPanel .tbg-rank:last-child{border-bottom:0}\n#socPanel .tbg-rank>b{color:#e6c477}\n#socPanel .tbg-rank>span{min-width:0;color:#e8eaf1;font-size:11px;overflow-wrap:anywhere}\n#socPanel .tbg-rank>strong{color:#f3d68f;font-size:11px;font-variant-numeric:tabular-nums}\n#socPanel .tbg-wallet{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}\n#socPanel .tbg-wallet>div{display:grid;justify-items:center;gap:4px;padding:12px 6px;border:1px solid #ffffff1b;border-radius:12px;background:#ffffff07}\n#socPanel .tbg-wallet>div>span{font-size:22px;color:#edcf8a}\n#socPanel .tbg-wallet small{font-size:7px!important;letter-spacing:.1em}\n#socPanel .tbg-wallet b{color:#f6dfae;font-size:17px;font-variant-numeric:tabular-nums}\n#socPanel .tbg-input-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px}\n#socPanel .tbg-input-row button{min-width:92px;padding:8px 12px;border:1px solid #d8b66b88;background:#6b4b2f;color:#fff0c7;font-size:11px;font-weight:900}\n#socPanel .tbg-wallet-mini{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;color:#bfc8d9;font-size:10px}\n#socPanel .tbg-wallet-mini b{color:#f1d28e}\n#socPanel .tbg-member{display:grid;grid-template-columns:10px minmax(0,1fr) auto;align-items:center;gap:9px;padding:10px 0;border-bottom:1px solid #ffffff12}\n#socPanel .tbg-member:last-child{border-bottom:0}\n#socPanel .tbg-member>div{display:grid;gap:3px;min-width:0}\n#socPanel .tbg-member b{font-size:11px;color:#e9e8e1}\n#socPanel .tbg-member b i{font-size:7px;color:#e6c47d;font-style:normal}\n#socPanel .tbg-member small{font-size:9px!important}\n#socPanel .tbg-online{width:8px;height:8px;border-radius:50%;background:#697286}\n#socPanel .tbg-online.is-online{background:#65d99a;box-shadow:0 0 8px #65d99a99}\n#socPanel .tbg-pill{padding:4px 7px;border:1px solid #ffffff20;border-radius:20px;color:#aeb8cc;font-size:8px;white-space:nowrap}\n#socPanel .tbg-pill.is-live{border-color:#65d99a55;color:#8ce1ad}\n#socPanel .tbg-chat-log{display:grid;gap:8px;max-height:42dvh;overflow:auto;padding:5px 2px 12px}\n#socPanel .tbg-message{padding:9px;border:1px solid #ffffff13;border-radius:10px;background:#ffffff06}\n#socPanel .tbg-message>div{display:flex;justify-content:space-between;gap:8px}\n#socPanel .tbg-message b{color:#e8cf99;font-size:10px}\n#socPanel .tbg-message time{color:#7f8aa2;font-size:8px}\n#socPanel .tbg-message p{margin:5px 0 0;color:#e3e5ec;font-size:11px;overflow-wrap:anywhere}\n#socPanel .tbg-chat-form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;margin-top:10px}\n#socPanel .tbg-chat-form button{padding:8px 12px;border:1px solid #d8b66b88;background:#6b4b2f;color:#fff0c7;font-size:10px;font-weight:900}\n#socPanel .tbg-boss{background:radial-gradient(ellipse at 50% 0%,#7b394833,transparent 65%),linear-gradient(145deg,#2b253c,#171b2d)}\n#socPanel .tbg-boss h4{font-size:19px;color:#f5d8b6}\n#socPanel .tbg-hp{height:14px;margin:14px 0 5px;border-radius:20px;overflow:hidden;background:#080d18}\n#socPanel .tbg-hp i{display:block;height:100%;background:linear-gradient(90deg,#9e3045,#ed8266);transition:width .3s}\n#socPanel .tbg-hp-label{display:flex;justify-content:space-between;color:#f3d5a5;font-size:10px}\n#socPanel .tbg-success{padding:12px;border:1px solid #72d69b55;border-radius:10px;background:#72d69b10;color:#9de6b9;font-size:11px}\n#socPanel .tbg-buff{display:grid;gap:8px;padding:12px;border:1px solid #ffffff19;border-radius:12px;background:linear-gradient(145deg,#252c42,#171d2e)}\n#socPanel .tbg-buff-top{display:flex;justify-content:space-between;gap:8px}\n#socPanel .tbg-buff-top>div{display:grid;gap:3px}\n#socPanel .tbg-buff-top b{color:#f0dfbd;font-size:11px}\n#socPanel .tbg-buff-top small{font-size:9px!important}\n#socPanel .tbg-buff-top>span{color:#e9cc8a;font-size:9px;font-weight:900;white-space:nowrap}\n#socPanel .tbg-levels{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}\n#socPanel .tbg-levels i{height:6px;border-radius:6px;background:#ffffff19}\n#socPanel .tbg-levels i.is-on{background:linear-gradient(90deg,#6fdbb0,#e7c77a);box-shadow:0 0 8px #d8b66b33}\n#socPanel .tbg-buff button{min-height:36px;border:1px solid #d8b66b55;background:#6b4b2f;color:#fff0c7;font-size:10px;font-weight:900}\n#socPanel .tbg-buff button:disabled{opacity:.55}\n#socPanel .tbg-guild-list-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid #ffffff13}\n#socPanel .tbg-guild-list-row>div{display:grid;gap:3px;min-width:0}\n#socPanel .tbg-guild-list-row b{color:#f1dfbd;font-size:11px;overflow-wrap:anywhere}\n#socPanel .tbg-guild-list-row small{font-size:9px!important}\n#socPanel .tbg-guild-list-row button{padding:8px 11px;border:1px solid #d8b66b66;background:#6b4b2f;color:#fff0c7;font-size:10px}\n#socPanel .tbg-muted{color:#7f8ba4!important;font-size:10px!important}\n@media(max-width:380px){#socPanel .tbg-head{padding:11px}#socPanel .tbg-head h3{font-size:17px}#socPanel .tbg-nav{gap:4px}#socPanel .tbg-nav button{font-size:9px;padding:6px 2px}#socPanel .tbg-card{padding:10px}#socPanel .tbg-metrics{gap:4px}#socPanel .tbg-metrics b{font-size:11px}#socPanel .tbg-input-row button{min-width:78px;padding:6px}#socPanel .tbg-member{grid-template-columns:8px minmax(0,1fr) auto;gap:6px}}\n";document.head.append(guildStyle);const names={attack:'Усиление атаки',magic_attack:'Усиление магической атаки',crit_damage:'Урон от критического удара',crit_chance:'Шанс критического удара',hp:'Увеличение здоровья',defense:'Усиление защиты',drop:'Шанс выпадения добычи',experience:'Получаемый опыт',poison_resist:'Сопротивление ядам',bleed_resist:'Сопротивление кровотечению'};
const desc={attack:'+2% атаки за уровень',magic_attack:'+2% магической атаки за уровень',crit_damage:'+5% критического урона за уровень',crit_chance:'+1% шанса крита за уровень',hp:'+3% максимального здоровья за уровень',defense:'+2% защиты за уровень',drop:'+2% шанса добычи за уровень',experience:'+2% опыта за уровень',poison_resist:'+5% сопротивления яду за уровень',bleed_resist:'+5% сопротивления кровотечению за уровень'};
const order=Object.keys(names);
let snapshot=null,view='directory',inside=false,searchText='',busy=false,pollTimer=0,game=null,lastError='',lastPresence=0,lastRevisionCheck=0,loadTask=null,revisionCheckTask=null,loadFailureCount=0,nextLoadAt=0,lastLoadError=null,renderLoadPending=false;
const cloud=()=>window.TowerboundCloud,client=()=>cloud()?.client;
function notify(m){window.TowerboundDialog.toast(L(m))}
function errorText(e){
 const s=String(e?.message||e||'');
 const map={GUILD_HERO_SYNC:'Дождись сохранения героя в облаке и обнови гильдию.',AUTH_REQUIRED:'Войди в игровой аккаунт.',ALREADY_IN_GUILD:'Ты уже состоишь в гильдии.',GUILD_NAME_LENGTH:'Название должно содержать от 3 до 24 символов.',GUILD_TAG_LENGTH:'Тег должен содержать от 2 до 5 символов.',GUILD_NOT_FOUND:'Гильдия не найдена или закрыта.',LEADER_CANNOT_LEAVE:'Глава не может покинуть гильдию. Передай руководство или распусти её.',LEADER_ONLY:'Это действие доступно только главе гильдии.',NOT_IN_GUILD:'Ты не состоишь в гильдии.',SILVER_RANGE:'За один раз можно внести от 1 000 до 100 000 серебра.',DIAMOND_RANGE:'За один раз можно внести от 5 до 100 алмазов.',DAILY_DEPOSIT_LIMIT:'Лимит 5 взносов этой валютой на сегодня исчерпан.',NOT_ENOUGH_SILVER:'Недостаточно серебра у персонажа.',NOT_ENOUGH_DIAMONDS:'Недостаточно алмазов на аккаунте.',TREASURY_NOT_ENOUGH:'В казне недостаточно средств для улучшения.',BUFF_MAX_LEVEL:'Этот баф уже достиг 5 уровня.',INVALID_BUFF:'Неизвестный баф.',MESSAGE_LENGTH:'Сообщение должно содержать от 1 до 500 символов.',CHAT_COOLDOWN:'Писать в чат можно раз в 5 секунд.',RAID_COOLDOWN:'Ты уже участвовал в рейде. Следующая попытка будет доступна через 60 минут.',BOSS_DEFEATED:'Гильдия уже победила босса на этой неделе.',RAID_WEEK_CLOSED:'Недельный рейд закрыт. Награды распределены, новый босс появится после сброса.',EXACTLY_THREE_CARDS_REQUIRED:'Для попытки нужно сыграть ровно 3 карты.',PLAYER_SAVE_NOT_FOUND:'Облачное сохранение игрока не найдено. Перезайди в игру.'};
 for(const [k,v] of Object.entries(map))if(s.includes(k))return v;
 return s||'Не удалось выполнить действие.';
}
function activeCharacter(){const e=game||window.TowerboundRework;return e?.state?.characters?.find(c=>c.id===e.state.activeCharacterId)||null;}
const identity=()=>[cloud()?.session?.user?.id,activeCharacter()?.id].join('|');
let owner='',generation=0;
function selectOwner(){
 const key=identity();
 if(key===owner)return false;
 jointCache=null;jointRequest++;campaign=null;frontVersion++;owner=key;generation++;clearTasks();snapshot=null;inside=false;view='directory';searchText='';
 lastError='';nextLoadAt=0;loadFailureCount=0;loadTask=null;lastPresence=0;setRuntimeBuffs();
 return true;
}
async function rpc(name,args={}){
 const c=client(),id=activeCharacter()?.id,key=identity();
 if(!cloud()?.signedIn||!c)throw new Error('AUTH_REQUIRED');
 if(!id||!cloud()?.savesReady)throw Error('GUILD_HERO_SYNC');
 const search=name==='tb_guild_search';
 const send=()=>search?c.rpc(name,args):c.rpc(name.replace('tb_guild_','tb_hero_guild_'),{...args,p_character_id:id});
 let response=await send();
 if(key!==identity())throw Error('GUILD_HERO_SYNC');
 if(response.error?.message?.includes('GUILD_HERO_SYNC')&&name==='tb_guild_snapshot'&&cloud()?.syncNow&&!window.TowerboundReworkUI?.inspect?.()?.battle){
  await cloud().syncNow();
  if(key!==identity())throw Error('GUILD_HERO_SYNC');
  response=await send();
 }
 if(key!==identity())throw Error('GUILD_HERO_SYNC');
 if(response.error)throw response.error;
 return response.data;
}
// Weekly missions are opt-in and separate from raid damage, treasury and rewards.
const classTasks={assassin:['Убийца','Победи 12 противников',12],bishop:['Епископ','Заверши 3 этажа',3],dragonkin:['Драконит','Победи 1 босса',1],destroyer:['Разрушитель','Победи 2 элитных противников',2],elemental:['Владыка стихий','Победи 10 обычных противников',10],duelist:['Дуэлянт','Заверши 3 столкновения без лечебного зелья',3],shaman:['Шаман','Победи 3 элитных противников или боссов',3]};
const taskState={nonce:0,key:null,data:null,error:'',loading:false};
// Guild growth uses the permanent, server-returned levels only. Fort boosts never count.
const studies=[
 ['Клинки дозора',['attack','crit_damage'],'bleed','Кровотечение'],
 ['Пламенные руны',['magic_attack','crit_chance'],'burn','Горение'],
 ['Каменный круг',['hp','defense'],'block','Блок'],
 ['Алхимия следопытов',['poison_resist','bleed_resist'],'poison','Яд'],
 ['Походная библиотека',['drop','experience'],'draw','Добор']
];
function academy(base){
 const level=k=>{const n=Number(base?.[k]);return Number.isInteger(n)&&n>=0&&n<=5?n:0;};
 const points=order.reduce((sum,k)=>sum+level(k),0);
 const branches=studies.map(([name,keys,kind,label])=>{
  const min=Math.min(...keys.map(level)),rank=[1,3,5].filter(x=>min>=x).length;
  const amount=kind==='draw'?Number(rank>=2):rank;
  const text=kind==='draw'?['','Блок 1% ОЗ','Добор 1 карты и блок 1% ОЗ','Добор 1 карты и блок 2% ОЗ'][rank]:label+' +'+amount+(kind==='block'?'% ОЗ':'');
  return {name,keys,kind,amount,rank,text,levels:keys.map(level),next:[1,3,5][rank]};
 });
 return {points,level:1+Math.floor(points/5),branches};
}
function academyPanel(full){
 const a=academy(snapshot.buffs);
 const rows=a.branches.map(b=>'<div class="tbg-study"><b>'+b.name+' · '+b.rank+'/3</b><small>'+b.keys.map((k,i)=>names[k]+' '+b.levels[i]+'/5').join(' · ')+'</small>'+
  (b.rank?'<strong>'+b.text+'</strong>':'')+(b.next?'<small>Следующая ступень · оба умения от ур. '+b.next+'</small>':'<small>Завершено</small>')+'</div>').join('');
 return '<article class="tbg-card tbg-academy"><small>АКАДЕМИЯ ГИЛЬДИИ</small><h4>Уровень '+a.level+' из 11</h4><progress max="50" value="'+a.points+'"></progress><p>'+a.points+'/50 улучшений · '+(a.points===50?'Достигнут высший уровень':'До следующего уровня ещё '+(5-a.points%5))+'</p>'+
 (full?'<p>Исследования открываются автоматически на 1, 3 и 5 уровнях обоих умений. Бонусы действуют при старте обычных боёв экспедиции. Статусы получает первая цель. Временные усиления крепостей не учитываются.</p>'+rows:
 '<p>Исследовано ступеней · '+a.branches.reduce((n,b)=>n+b.rank,0)+'/15</p><button type="button" data-guild="tab" data-tab="buffs">Исследования и умения</button>')+'</article>';
}
function jointGoals(classes){
 const counts=Object.keys(classTasks).map(id=>classes?.[id]||0),total=counts.reduce((a,b)=>a+b,0),unique=counts.filter(Boolean).length;
 return [['Первый дозор',total,1,'Вклады'],['Союз школ',unique,3,'Разные классы'],['Общий поход',total,5,'Вклады']].map(([title,n,target,label])=>({title,n,target,label,done:n>=target}));
}
function jointPanel(data){
 const goals=jointGoals(data.classes);
 return '<article class="tbg-card tbg-academy"><h4>Общий поход недели</h4><p>Каждая выполненная цель даёт всем героям гильдии стартовый блок 1% макс. ОЗ в экспедиции до сброса недели. Сейчас +'+goals.filter(g=>g.done).length+'%.</p>'+
 goals.map(g=>'<div class="tbg-study"><b>'+(g.done?'✓ ':'')+g.title+' · '+g.label+' '+Math.min(g.n,g.target)+'/'+g.target+'</b><progress max="'+g.target+'" value="'+Math.min(g.n,g.target)+'"></progress></div>').join('')+'</article>';
}
function berlinWeek(time){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(time);
 const val=k=>+parts.find(x=>x.type===k).value;
 const d=new Date(Date.UTC(val('year'),val('month')-1,val('day')));
 d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
 return d.toISOString().slice(0,10);
}
let jointCache=null,jointRequest=0;
function jointKey(ctx){return ctx?JSON.stringify([identity(),ctx.key]):'';}
function acceptJoint(ctx,data){
 if(!ctx||jointKey(ctx)!==jointKey(taskContext())||data.week_start!==berlinWeek(Date.now()))return;
 ++jointRequest;
 jointCache={key:jointKey(ctx),time:Date.now(),week:data.week_start,bonus:jointGoals(data.classes).filter(g=>g.done).length};
}
async function refreshJoint(){
 const ctx=taskContext(),key=jointKey(ctx);
 if(!ctx||navigator.onLine===false||taskVisible()||!ownTaskHero(ctx))return;
 if(jointCache?.key===key&&jointCache.week===berlinWeek(Date.now())&&Date.now()-jointCache.time<300000)return;
 const seq=++jointRequest;
 const result=validTaskData(await rpc('tb_guild_class_task_status',{p_expected_user:ctx.uid,p_expected_guild:ctx.gid}));
 if(seq===jointRequest&&key===jointKey(taskContext()))acceptJoint(ctx,result);
}
function expeditionResearch(heroId){
 if(!heroId||owner!==identity()||!cloud()?.signedIn||!cloud()?.savesReady||!snapshot?.member||activeCharacter()?.id!==heroId)return null;
 const ctx=taskContext();
 if(!ctx||!ownTaskHero(ctx))return null;
 const effects={block:0,bleed:0,burn:0,poison:0,draw:0};
 for(const b of academy(snapshot.buffs).branches){
  effects[b.kind]+=b.amount;
  if(b.kind==='draw'&&b.rank)effects.block+=b.rank===3?2:1;
 }
 if(jointCache?.key===jointKey(ctx)&&jointCache.week===berlinWeek(Date.now()))effects.block+=jointCache.bonus;
 return effects;
}
function clearTasks(){taskState.nonce++;Object.assign(taskState,{key:null,data:null,error:'',loading:false});}
function taskContext(){const uid=cloud()?.session?.user?.id,gid=snapshot?.member&&snapshot?.guild?.id,member=snapshot?.members?.find(m=>m.user_id===uid&&m.character_id===activeCharacter()?.id);return uid&&gid&&member?.joined_at?{uid,gid,since:member.joined_at,key:uid+'|'+gid+'|'+member.joined_at}:null;}
function taskVisible(){return inside&&view==='tasks'&&$('#socPanel')?.dataset.tab==='guild'&&!document.hidden;}
function ownTaskHero(ctx){try{if(!ctx||!cloud()?.savesReady||localStorage.getItem('tb-cloud-user-id')!==ctx.uid)return null;const c=activeCharacter(),e=game||window.TowerboundRework;return c?.id===e?.state?.activeCharacterId&&Object.hasOwn(classTasks,c.classId)?c:null;}catch(_){return null;}}
function validTaskData(value){if(value?.verification!=='cloud_snapshot_not_anticheat'||typeof value.week_start!=='string')throw Error('TASK_STATUS_INVALID');const classes={};for(const id of Object.keys(classTasks)){const n=value.classes?.[id];classes[id]=Number.isSafeInteger(n)&&n>=0?n:0;}const r=value.mine;
 let mine=null;if(r?.locked===true)mine={locked:true};else if(r){const cfg=classTasks[r.class_id];if(!Object.hasOwn(classTasks,r.class_id)||r.target!==cfg[2]||!Number.isInteger(r.progress)||r.progress<0||r.progress>r.target||typeof r.completed!=='boolean'||typeof r.active_match!=='boolean')throw Error('TASK_STATUS_INVALID');mine={class_id:r.class_id,target:r.target,progress:r.progress,completed:r.completed,active_match:r.active_match,locked:false};}return{week_start:value.week_start,classes,mine};}
async function loadTasks(){const ctx=taskContext();if(!ctx||!taskVisible()){clearTasks();return;}const nonce=++taskState.nonce;Object.assign(taskState,{key:ctx.key,data:null,error:'',loading:true});renderSocial();try{if(navigator.onLine===false)throw Error('Нет подключения.');const data=validTaskData(await rpc('tb_guild_class_task_status',{p_expected_user:ctx.uid,p_expected_guild:ctx.gid}));if(taskState.nonce===nonce&&taskContext()?.key===ctx.key&&taskVisible()){taskState.data=data;acceptJoint(ctx,data);}}catch(e){if(taskState.nonce===nonce&&taskContext()?.key===ctx.key)taskState.error='Не удалось загрузить задания. '+errorText(e);}finally{if(taskState.nonce===nonce&&taskContext()?.key===ctx.key){taskState.loading=false;if(taskVisible())renderSocial();}}}
function tasks(){
 const ctx=taskContext(),data=ctx?.key===taskState.key?taskState.data:null,c=ownTaskHero(ctx),mine=data?.mine;
 let personal='';
 if(data){if(mine?.locked)personal='<p>На этой неделе задание уже закреплено за другим составом гильдии. Следующее доступно в понедельник.</p>';
 else if(mine?.completed)personal='<div class="tbg-success">Вклад зачислен: '+esc(classTasks[mine.class_id][0])+' · '+mine.target+'/'+mine.target+'.</div>';
 else if(mine){personal='<h4>'+esc(classTasks[mine.class_id][0])+'</h4><p>'+esc(classTasks[mine.class_id][1])+' · '+mine.progress+'/'+mine.target+' по облаку.</p>'+(!mine.active_match?'<p>Вернись к герою, который принял задание.</p>':'')+'<button class="tbg-primary" data-guild="task-claim" '+(!c||busy?'disabled':'')+'>Синхронизировать и зачислить вклад</button>';}
 else if(c){personal='<h4>'+esc(classTasks[c.classId][0])+'</h4><p>'+esc(classTasks[c.classId][1])+'. Считаются действия после принятия.</p><button class="tbg-primary" data-guild="task-enroll" '+(busy?'disabled':'')+'>Принять задание на неделю</button>';}
 else personal='<p>Дождись загрузки своего облачного сохранения и выбери героя.</p>';}
 const rows=data?Object.entries(classTasks).map(([id,cfg])=>'<div class="tbg-rank" data-class-task="'+esc(id)+'"><b>◆</b><span>'+esc(cfg[0])+'<br><small>'+esc(cfg[1])+'</small></span><strong>'+fmt(data.classes[id])+'</strong></div>').join(''):'';
 return '<article class="tbg-card"><div class="tbg-card-title"><h4>Классовые задания</h4><button data-guild="task-refresh" '+(taskState.loading||busy?'disabled':'')+'>Обновить</button></div><p>Один добровольный вклад от аккаунта в неделю. Проверка по облачному сохранению, не античит; без затрат и личных выплат.</p>'+(data?'<small>Неделя с '+esc(data.week_start)+' · сброс в понедельник по Берлину</small>':'')+(taskState.error&&ctx?.key===taskState.key?'<p>'+esc(taskState.error)+'</p>':'')+(!data&&!taskState.error?'<p>Загружаем задания…</p>':'')+personal+'</article>'+(data?jointPanel(data)+'<article class="tbg-card"><h4>Выполнено заданий по классам</h4>'+rows+'</article>':'');
}
async function classTaskAction(kind){
 const ctx=taskContext(),c=ownTaskHero(ctx),cl=cloud(),data=taskState.data;
 if(!ctx||!c||taskState.key!==ctx.key||!data||!taskVisible()||!cl?.syncNow)throw Error('Дождись своего облачного сохранения и обнови задания.');
 if(window.TowerboundReworkUI?.inspect?.()?.battle)throw Error('Сначала заверши бой');
 const enroll=kind==='task-enroll',mine=data.mine;
 if(enroll&&mine||!enroll&&(!mine||mine.locked||mine.completed))return;
 const heroId=c.id,classId=c.classId;
 if(!await window.TowerboundDialog.ask("Задание гильдии",enroll?"Принять":"Зачислить",enroll?'Принять задание для героя '+c.name+' ('+classTasks[classId][0]+')? '+classTasks[classId][1]+'. Один герой и одна гильдия до понедельника.':'Синхронизировать результат и зачислить вклад за неделю?'))return;
 const same=()=>taskContext()?.key===ctx.key&&ownTaskHero(ctx)?.id===heroId&&ownTaskHero(ctx)?.classId===classId&&taskVisible()&&taskState.key===ctx.key&&taskState.data?.week_start===data.week_start;
 if(!same())throw Error('Сессия или герой изменились.');
 window.saveTowerboundRework?.();await cl.syncNow();
 if(!same()||!cl.savesReady)throw Error('Сессия или герой изменились.');
 const result=validTaskData(await rpc('tb_guild_class_task_action',{p_expected_user:ctx.uid,p_expected_guild:ctx.gid,p_expected_joined_at:ctx.since,p_expected_week:data.week_start,p_expected_hero:heroId,p_action:enroll?'enroll':'claim'}));
 if(!same())return;
 taskState.data=result;acceptJoint(ctx,result);taskState.error='';notify(enroll?'Классовое задание принято.':'Вклад зачислен.');renderSocial();
}
function syncShortcut(){const button=$("#tbMyGuildShortcut");if(button)button.remove();}
async function syncServerRevision(){
 const cl=cloud();if(!cl?.signedIn||!cl.loadGame)return;
 if(revisionCheckTask)return revisionCheckTask;
 revisionCheckTask=(async()=>{try{const knownRevision=Number(cl.revision||0);const remote=await cl.loadGame();if(remote?.revision&&Number(remote.revision)>knownRevision&&cl.refreshFromServer)await cl.refreshFromServer();}catch(e){console.warn('[guild] save revision check failed',e)}finally{lastRevisionCheck=Date.now();revisionCheckTask=null;}})();
 return revisionCheckTask;
}
async function load(checkRevision=true,force=false){
 selectOwner();const epoch=generation;
 if(!activeCharacter()||!cloud()?.savesReady)return null;
 if(!cloud()?.signedIn){snapshot=null;syncShortcut();setRuntimeBuffs();return null;}
 if(loadTask)return loadTask;
 if(!force&&Date.now()<nextLoadAt){if(snapshot)return snapshot;throw lastLoadError||new Error('Повторная загрузка гильдии временно отложена');}
 loadTask=(async()=>{try{
  const next=await rpc('tb_guild_snapshot');if(epoch!==generation)return null;const prev=snapshot?.guild?.id;snapshot=next;if(prev!==next?.guild?.id){jointCache=null;jointRequest++;}if(prev!==next?.guild?.id&&typeof window.dispatchEvent==='function')window.dispatchEvent(new Event('towerbound-guild-membership'));
  syncShortcut();
  if(snapshot?.member&&checkRevision)await syncServerRevision();if(epoch!==generation)return null;
  if(next?.member&&!busy){try{await refreshFront();}catch{}if(epoch!==generation)return null;}
  setRuntimeBuffs();if(next?.member)refreshJoint().catch(()=>{});loadFailureCount=0;nextLoadAt=0;lastLoadError=null;lastError='';lastPresence=Date.now();
  return snapshot;
 }catch(error){if(epoch!==generation)return null;loadFailureCount++;const delay=Math.min(120000,5000*Math.pow(2,Math.min(loadFailureCount-1,4)));nextLoadAt=Date.now()+delay;lastLoadError=error;lastPresence=Date.now();throw error;
 }finally{if(epoch===generation)loadTask=null;}})();
 return loadTask;
}
function fmt(n){return Math.max(0,Number(n)||0).toLocaleString(lang())}
function dateTime(value){if(!value)return '—';const d=new Date(value);return d.toLocaleString(lang(),{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}
function pill(text,live=false){return '<span class="tbg-pill '+(live?'is-live':'')+'">'+text+'</span>'}
const tbctGuildClasses={assassin:'Убийца',bishop:'Епископ',dragonkin:'Драконит',destroyer:'Разрушитель',elemental:'Владыка стихий',duelist:'Дуэлянт',shaman:'Шаман'};
function guildClassId(m){const id=String(m?.class_id||m?.class||'').trim().toLowerCase();return Object.hasOwn(tbctGuildClasses,id)?id:''}
function guildPortrait(m){const id=guildClassId(m);return id?'<img class="tbct-guild-portrait-art" src="./assets/characters/portraits/portrait-'+id+'.webp" alt="" decoding="async">':'<span class="tbct-guild-initial" aria-hidden="true">'+esc(String(m?.nickname||'И').slice(0,1).toUpperCase())+'</span>'}
// Fixed image-only regions of the approved reference; never use its fake data.
const TBG_REF='./assets/ui/citadel-reference/guild-art-sheet.jpg';
function tbgSprite(box,cls){return '<svg class="tbct-ref-sprite '+cls+'" viewBox="'+box+'" preserveAspectRatio="none" aria-hidden="true" focusable="false"><image href="'+TBG_REF+'" width="1254" height="1254"/></svg>'}
function tbgPlate(){const cells=[[0,0,22,114,'646 1000 22 114'],[166,0,24,114,'810 1000 24 114'],[22,0,144,15,'668 1000 142 15'],[22,99,144,15,'668 1099 142 15'],[22,15,144,84,'675 1029 22 38']];return '<svg class="tbct-ref-sprite tbct-guild-secondary-plate" viewBox="0 0 190 114" preserveAspectRatio="none" aria-hidden="true" focusable="false">'+cells.map(([x,y,w,h,box])=>'<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+box+'" preserveAspectRatio="none"><image href="'+TBG_REF+'" width="1254" height="1254"/></svg>').join('')+'</svg>'}
function guildShield(){return tbgSprite('791 145 68 69','tbct-guild-shield')}
function guildHall(){return '<figure class="tbct-guild-hall"><img class="tbct-scene-art" src="./assets/ui/citadel-redesign/guild-hall.webp" alt="" decoding="async"><figcaption>Зал гильдий</figcaption></figure>'}
function header(g){return '<div class="tbg-head tbct-guild-name'+(view==='boss'?' tbct-boss-banner':'')+'">'+guildShield()+'<div><h3 title="'+esc(g.name)+'"><span data-locale-raw>'+esc(g.name)+'</span> <small data-locale-raw>['+esc(g.tag)+']</small></h3><p>Глава · <span data-locale-raw>'+esc(snapshot.members?.find(m=>m.role==='leader')?.nickname||'—')+'</span></p></div></div>'}
let campaign=null,frontVersion=0;
const strongholds=[['Кузня Багровой Луны','attack','к атаке'],['Архив Затмения','experience','к опыту'],['Врата искателей','drop','к добыче']];
function currentFront(){
 return campaign&&campaign.owner===identity()&&campaign.guild===snapshot?.guild?.id&&campaign.until>Date.now()?campaign:null;
}
async function refreshFront(args={}){
 const owner=identity(),v=++frontVersion,result=await rpc('tb_guild_front',args);
 if(v!==frontVersion||owner!==identity()||!snapshot?.member||snapshot.guild.id!==result?.guild)return;
 campaign={...result,owner};
 setRuntimeBuffs();
}
function warBuffs(base){
 const front=currentFront(),buffs={...base};
 if(front)for(const [i,[,key]] of strongholds.entries()){
  const extra=Number(front.forts[i].held)+Number(front.boon===key);
  if(extra)buffs[key]=(Number(buffs[key])||0)+extra;
 }
 return buffs;
}
function campaignPanel(){
 const f=currentFront(),refresh='<button data-guild="front">Обновить</button>';
 if(!f)return '<section class="tb-front"><b>Война крепостей</b><button data-guild="front">Открыть карту</button></section>';
 const tiles=f.forts.map((fort,i)=>'<article><b>'+strongholds[i][0]+'</b><small>'+esc(fort.owner||'Свободна')+' · '+fort.leading+' ⚑</small><span>Наши знамёна · '+fort.mine+'</span><span>'+(fort.held?'Удерживаем · ':'')+'+2% '+strongholds[i][2]+'</span><button data-guild="front" data-order="'+fort.id+'" '+(f.free?'':'disabled')+'>Поднять знамя</button></article>').join('');
 return '<section class="tb-front"><h3>Война крепостей</h3><p>Знамёна · '+f.free+' в запасе, '+f.spent+' выставлено</p><p>Рейд с уроном даёт одно знамя. Размести его до понедельника. Переносить нельзя. При равенстве побеждает гильдия, первой занявшая позицию.</p><div>'+tiles+'</div><h4>Недельная лавка</h4><p>За два выставленных знамени выбери один личный бонус до понедельника. Бонусы крепостей действуют на всю гильдию, пока она лидирует.</p>'+
 strongholds.map(([,key,label])=>'<button data-guild="front" data-boon="'+key+'" '+(f.spent<2||f.boon?'disabled':'')+'>'+(f.boon===key?'✓ ':'')+'+2% '+label+'</button>').join('')+refresh+'</section>';
}
function setRuntimeBuffs(){
 const e=game||window.TowerboundRework,characters=Array.isArray(e?.state?.characters)?e.state.characters:[activeCharacter()].filter(Boolean);
 const memberId=snapshot?.member&&owner===identity()?activeCharacter()?.id:null;
 for(const c of characters){if(!c)continue;const buffs=c.id===memberId?warBuffs(snapshot.buffs||{}):{},daily=c.id===memberId?snapshot.daily_bonus||{}:{};try{Object.defineProperty(c,'guildBuffs',{value:{...buffs},writable:true,configurable:true,enumerable:false});Object.defineProperty(c,'guildDailyBonus',{value:{exp_bonus_percent:Number(daily.exp_bonus_percent)||0,drop_bonus_percent:Number(daily.drop_bonus_percent)||0},writable:true,configurable:true,enumerable:false});}catch(_){c.guildBuffs={...buffs};c.guildDailyBonus={...daily};}}
}
function nav(){const items=[['members','Состав','members'],['chat','Чат','chat'],['treasury','Казна','treasury'],['overview','Обзор','overview'],['boss','Рейд','boss'],['buffs','Баффы','buffs'],['tasks','Задания','tasks']];const paths={members:'<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M1 21v-4c0-4 12-4 12 0v4m-1-8c4-3 11-1 11 4v4"/>',chat:'<path d="M3 3h18v14h-9l-5 5v-5H3zM7 8h10M7 12h7"/>',treasury:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v5c0 4 16 4 16 0V5M4 10v5c0 4 16 4 16 0v-5M4 15v4c0 4 16 4 16 0v-4"/>',overview:'<path d="M3 22h18M5 22V10l7-7 7 7v12M9 22v-6h6v6"/>',boss:'<path d="m3 2 2 5 14 14 2-2L7 5zM21 2l-5 3L2 19l2 2L19 7zM14 16l6-6"/>',buffs:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',tasks:'<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h6"/>'};return '<nav class="tbg-nav tbct-guild-nav" aria-label="Разделы гильдии">'+items.map(([id,label,icon])=>'<button type="button" data-guild="tab" data-tab="'+id+'" class="'+(view===id?'is-active':'')+(['members','chat','treasury'].includes(id)&&lang()==='ru-RU'?' tbct-art-ru':'')+'" aria-pressed="'+(view===id)+'">'+(id==='members'?tbgSprite('646 1000 190 114','tbct-guild-nav-art'):id==='chat'?tbgSprite('845 1000 190 114','tbct-guild-nav-art'):id==='treasury'?tbgSprite('1045 1000 195 114','tbct-guild-nav-art'):tbgPlate()+tbgSprite(({overview:'249 541 132 132',boss:'902 220 132 132',buffs:'260 174 130 130',tasks:'367 742 130 130'})[id],'tbct-guild-small-icon'))+'<span>'+label+'</span></button>').join('')+'</nav>'}
function overview(){
 const g=snapshot.guild,t=snapshot.treasury||{},b=snapshot.boss||{},d=snapshot.daily_bonus||{},leader=snapshot.leaderboard||[];
 return '<article class="tbg-card tbg-hero"><small>МОЯ ГИЛЬДИЯ</small><h3>'+esc(g.name)+' <span>['+esc(g.tag)+']</span></h3><div class="tbg-metrics"><div><small>УЧАСТНИКИ</small><b>'+snapshot.members.length+'</b></div><div><small>СЕРЕБРО</small><b>'+fmt(t.silver)+'</b></div><div><small>АЛМАЗЫ</small><b>'+fmt(t.diamonds)+' <span data-tb-art-token="gem" aria-hidden="true"></span></b></div></div><div class="tbg-daily"><span>Опыт сегодня <b>+'+(Number(d.exp_bonus_percent)||0)+'%</b></span><span>Шанс дропа <b>+'+(Number(d.drop_bonus_percent)||0)+'%</b></span></div><p>Твой вклад помогает всей гильдии. Босс, рейтинг и казна общие для всех участников.</p></article><div class="tbg-shortcuts"><button data-guild="tab" data-tab="treasury"><span data-tb-art-token="chest" aria-hidden="true"></span> Казна гильдии</button><button data-guild="tab" data-tab="members"><span data-tb-art-token="friends" aria-hidden="true"></span> Участники</button><button data-guild="tab" data-tab="chat"><span data-tb-art-token="letter" aria-hidden="true"></span> Чат гильдии</button><button data-guild="tab" data-tab="boss"><span data-tb-art-token="ghost" aria-hidden="true"></span> Рейдовый босс</button><button data-guild="tab" data-tab="buffs"><span data-tb-art-token="star" aria-hidden="true"></span> Гильдейские бафы</button></div><article class="tbg-card"><div class="tbg-card-title"><h4>Топ 5 урона гильдии</h4><button data-guild="tab" data-tab="boss">Весь рейтинг</button></div>'+leader.slice(0,5).map((m,i)=>'<div class="tbg-rank"><b>#'+(i+1)+'</b><span data-locale-raw>'+esc(m.nickname)+'</span><strong>'+fmt(m.damage)+'</strong></div>').join('')+(leader.length?'':'<p class="tbg-muted">На этой неделе пока нет попыток.</p>')+'</article>'+(g.is_leader?'<article class="tbg-card"><button class="tbg-danger" data-guild="disband">Распустить гильдию</button></article>':'<article class="tbg-card"><button class="tbg-danger" data-guild="leave">Покинуть гильдию</button></article>');
}
function treasury(){
 const t=snapshot.treasury||{},d=snapshot.daily_bonus||{},counts=snapshot.contributions_today||{};
 return '<article class="tbg-card"><small>ОБЩИЕ РЕСУРСЫ</small><div class="tbg-wallet"><div><span data-tb-art-token="silver-pile" aria-hidden="true"></span><small>СЕРЕБРО В КАЗНЕ</small><b>'+fmt(t.silver)+'</b></div><div><span data-tb-art-token="gem" aria-hidden="true"></span><small>АЛМАЗЫ В КАЗНЕ</small><b>'+fmt(t.diamonds)+'</b></div></div><p>Каждый участник может сделать до 5 взносов каждого типа за день. Введи сумму самостоятельно.</p></article><article class="tbg-card"><h4>Внести серебро</h4><label>Сумма · от 1 000 до 100 000</label><div class="tbg-input-row"><input id="tbgSilverAmount" type="number" inputmode="numeric" min="1000" max="100000" step="1" value="1000"><button data-guild="deposit" data-currency="silver">Внести</button></div><small>Использовано сегодня: '+(Number(counts.silver)||0)+'/5 · каждый взнос даёт +2% опыта гильдии на сегодня</small></article><article class="tbg-card"><h4>Внести алмазы</h4><label>Сумма · от 5 до 100</label><div class="tbg-input-row"><input id="tbgDiamondAmount" type="number" inputmode="numeric" min="5" max="100" step="1" value="5"><button data-guild="deposit" data-currency="diamonds">Внести</button></div><small>Использовано сегодня: '+(Number(counts.diamonds)||0)+'/5 · каждый взнос даёт +5% шанса добычи на сегодня</small></article><article class="tbg-card tbg-daily"><span>Бонус опыта сегодня <b>+'+(Number(d.exp_bonus_percent)||0)+'%</b></span><span>Бонус шанса добычи сегодня <b>+'+(Number(d.drop_bonus_percent)||0)+'%</b></span></article>';
}
function members(){
 const members=Array.isArray(snapshot.members)?snapshot.members:[];
 return '<article class="tbg-card tbct-roster"><div class="tbg-card-title"><h4>Участники гильдии</h4><b>'+members.length+'</b></div><p>Зелёная отметка означает, что игрок был активен в последние 90 секунд.</p>'+members.map(m=>'<div class="tbg-member"><div class="tbct-guild-member-portrait">'+guildPortrait(m)+'</div><div><b><span data-locale-raw>'+esc(m.nickname)+'</span>'+(m.role==='leader'?' <i>ГЛАВА</i>':'')+'</b><small>'+esc(tbctGuildClasses[guildClassId(m)]||m.class_id||'Класс не указан')+' · уровень '+Number(m.level||1)+'</small></div><span class="tbct-presence"><i class="tbg-online '+(m.online?'is-online':'')+'"></i>'+pill(m.online?'В сети':'Не в сети',!!m.online)+'</span></div>').join('')+'</article>';
}
function chat(){
 const messages=snapshot.chat||[];
 return '<article class="tbg-card tbg-chat-card"><div class="tbg-card-title"><h4>Чат гильдии</h4><button data-guild="refresh">Обновить</button></div><div class="tbg-chat-log" id="tbgChatLog">'+messages.map(m=>'<div class="tbg-message"><div><b>'+esc(m.nickname)+'</b><time>'+dateTime(m.created_at)+'</time></div><p>'+esc(m.body)+'</p></div>').join('')+(messages.length?'':'<p class="tbg-muted">Начни общение с согильдейцами.</p>')+'</div><form data-guild-form="chat" class="tbg-chat-form"><input id="tbgChatInput" maxlength="500" autocomplete="off" placeholder="Написать сообщение…"><button type="submit">Отправить</button></form><small>Ограничение отправки — одно сообщение раз в 5 секунд.</small></article>';
}
function buffs(){
 const levels=snapshot.buffs||{},leader=!!snapshot.guild?.is_leader,t=snapshot.treasury||{};
 return '<article class="tbg-card"><small>РАЗВИТИЕ ГИЛЬДИИ</small><h4>Гильдейские умения</h4><p>Первые два уровня каждого бафа оплачиваются серебром казны. Третий, четвёртый и пятый — алмазами. Покупать улучшения может только глава.</p><div class="tbg-wallet-mini"><span>Серебро: <b>'+fmt(t.silver)+'</b></span><span>Алмазы: <b>'+fmt(t.diamonds)+'</b> 💎</span></div></article>'+order.map(key=>{const lv=Math.max(0,Number(levels[key])||0),cost=lv<2?'500 000 серебра':lv===2?'1 000 алмазов':lv===3?'2 000 алмазов':'4 000 алмазов';return '<article class="tbg-buff"><div class="tbg-buff-top"><div><b>'+esc(names[key])+'</b><small>'+esc(desc[key])+'</small></div><span>УР. '+lv+'/5</span></div><div class="tbg-levels">'+[1,2,3,4,5].map(n=>'<i class="'+(n<=lv?'is-on':'')+'"></i>').join('')+'</div>'+(leader?'<button data-guild="buy-buff" data-buff="'+key+'" '+(lv>=5?'disabled':'')+'>'+(lv>=5?'Максимальный уровень':'Улучшить · '+cost)+'</button>':'<small class="tbg-muted">Покупать может только глава гильдии</small>')+'</article>'}).join('');
}
function boss(){
 const b=snapshot.boss||{},hp=Math.max(0,Number(b.hp)||0),max=Math.max(1,Number(b.max_hp)||50000000),pct=Math.max(0,Math.min(100,hp/max*100)),rows=snapshot.leaderboard||[],last=snapshot.my_last_attempt?new Date(snapshot.my_last_attempt).getTime():0,left=Math.max(0,3600000-(Date.now()-last)),mins=Math.ceil(left/60000),killed=!!b.killed,closed=!!b.rewards_distributed,name=b.boss_name||'Древний Пожиратель';
 const rankRows=rows.slice(0,5).map((m,i)=>{const member=(snapshot.members||[]).find(x=>(m.user_id&&m.user_id===x.user_id&&m.character_id===x.character_id)||(!m.user_id&&m.nickname===x.nickname));return '<div class="tbg-rank tbct-raid-rank"><b class="tbct-rank-medal" data-place="'+(i+1)+'">'+(i<3?tbgSprite('669 '+(803+i*60)+' 58 51','tbct-rank-laurel'):'')+'<span>'+(i+1)+'</span></b><div class="tbct-guild-rank-portrait">'+guildPortrait(member||m)+'</div><span data-locale-raw>'+esc(m.nickname)+'</span><strong>'+fmt(m.damage)+'</strong>'+tbgSprite('1179 809 35 40','tbct-rank-damage-icon')+'</div>'}).join('');
 return '<article class="tbg-card tbg-boss tbct-raid-card"><figure class="tbct-raid-scene tbct-ref-boss">'+tbgSprite('630 144 621 355','tbct-ref-boss-art')+header(snapshot.guild)+'<figcaption><h4>'+esc(name)+'</h4></figcaption></figure><div class="tbct-boss-status"><div class="tbg-hp" role="progressbar" aria-label="Здоровье босса" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct.toFixed(2)+'">'+tbgSprite('675 548 530 39','tbct-hp-frame')+'<span class="tbct-hp-track"><i style="width:'+pct+'%"></i></span><strong>'+Math.round(pct)+'%</strong></div><div class="tbg-hp-label"><b>'+fmt(hp)+' HP</b><span>из '+fmt(max)+'</span></div>'+(killed?'<div class="tbg-success">Босс повержен. Награды за победу начислены участникам гильдии.</div>':closed?'<div class="tbg-success">Награды за неделю начислены. Следующий босс появится после недельного сброса.</div>':'<button class="tbg-primary tbct-attack-cta'+(left===0&&lang()==='ru-RU'?' tbct-art-ru':'')+'" data-guild="start-raid" '+(left>0?'disabled':'')+'>'+tbgSprite('690 587 507 164','tbct-attack-ornament')+'<span>'+(left>0?'Следующая попытка через ~'+mins+' мин.':'Атаковать')+'</span></button><small class="tbct-raid-note">Рейд · ровно 3 карты · 1 попытка в час</small>')+'</div></article><article class="tbg-card tbct-raid-leaders"><div class="tbg-card-title"><h4>Топ 5 урона гильдии</h4><span>Эта неделя</span></div>'+(rows.length?rankRows:'<p class="tbg-muted">Рейтинг появится после первых рейдов.</p>')+'</article>'+nav()+'<article class="tbg-card tbct-raid-rules"><details><summary>Правила рейда</summary><p>'+(killed?'Босс повержен! Гильдия победила на этой неделе.':closed?'Недельный рейд завершён. Рейтинг закрыт, награды распределены.':'У каждого участника одна попытка в час. За попытку можно сыграть ровно три карты без затрат энергии. Босс не атакует.')+'</p><p>Нанесённый урон сохраняется в общем рейтинге этой гильдии. Босс полностью восстанавливается каждый понедельник.</p></details><details><summary>Награды за неделю</summary>'+(killed?'<p>Глава: 100 💎 · последний удар: 500 💎 · топ-5 урона: по 50 💎 · остальные участники: по 10 💎.</p>':closed?'<p>Недельные награды уже начислены: 1-е место — 50 💎, 2-е место — 40 💎, 3-е место — 30 💎, 4-е место — 20 💎, 5-е место — 10 💎.</p>':'<p>Если босс останется жив к воскресенью 23:59 (время Берлина): 1-е место — 50 💎, 2-е место — 40 💎, 3-е место — 30 💎, 4-е место — 20 💎, 5-е место — 10 💎.</p>')+'</details></article>';
}
function myGuild(){
 const g=snapshot.guild;
 const content=view==='treasury'?treasury():view==='members'?members():view==='chat'?chat():view==='buffs'?academyPanel(true)+buffs():view==='boss'?boss()+campaignPanel():view==='tasks'?tasks():overview()+academyPanel(false)+campaignPanel();
 return '<section class="tbg-shell tbct-social-pane" data-guild-view="'+esc(view)+'">'+(view==='boss'?'':header(g))+(view==='boss'?'':nav())+'<div class="tbg-content"><button type="button" class="tblv-entry" data-league-open="league">'+(lang()==='en-US'?'GUILD LEAGUE':'ЛИГА ГИЛЬДИЙ')+'</button>'+content+'</div></section>';
}
function directory(){
 const gs=snapshot?.guilds||[];
 return '<section class="tbg-shell tbct-social-pane" data-guild-view="directory">'+guildHall()+'<article class="tbg-card tbg-join-hero"><small>ГИЛЬДИЯ · БРАТСТВО</small><h3>Гильдии Башни</h3><p>Герой '+esc(activeCharacter()?.name)+' пока без гильдии. Создай свою или вступи в существующую.</p><div class="tbg-metrics"><div><small>ГИЛЬДИЙ В СПИСКЕ</small><b>'+gs.length+'</b></div><div><small>ТВОЙ СТАТУС</small><b>Не в гильдии</b></div></div><button type="button" class="tbg-primary tbg-join-btn" data-guild="search">Вступить в гильдию</button></article><article class="tbg-card"><h4>Создать гильдию</h4><form data-guild-form="create"><label>Название · 3–24 символа</label><input id="tbgCreateName" maxlength="24" minlength="3" placeholder="Например, Стражи Башни" required><label>Тег · 2–5 символов</label><input id="tbgCreateTag" maxlength="5" minlength="2" placeholder="TWR" required><button type="submit" class="tbg-primary">Создать бесплатно</button></form><small>У каждого героя своя гильдия. Можно вступить в одну гильдию разными героями.</small></article><article class="tbg-card"><div class="tbg-card-title"><h4>Найти гильдию</h4><button data-guild="search">Найти</button></div><input id="tbgGuildSearch" maxlength="24" placeholder="Название или тег" value="'+esc(searchText)+'">'+(gs.length?gs.map(g=>'<div class="tbg-guild-list-row"><div><b>'+esc(g.name)+' ['+esc(g.tag)+']</b><small>Участников: '+Number(g.members||0)+'</small></div><button data-guild="join" data-id="'+esc(g.id)+'">Вступить</button></div>').join(''):'<p class="tbg-muted">Пока нет открытых гильдий. Создай первую.</p>')+'</article></section>';
}
function render(){
 selectOwner();
 let output='';
 if(!cloud()?.signedIn){output='<section class="tbg-shell tbct-social-pane">'+guildHall()+'<article class="tbg-card"><h3>Нужен игровой аккаунт</h3><p>Для создания гильдии, казны, чата и рейдов войди в облачный аккаунт.</p><button class="tbg-primary" data-guild="login">Войти в аккаунт</button></article></section>';}
 else if(!activeCharacter()||!cloud()?.savesReady)output='<section class="tbg-shell"><article class="tbg-card">Выбери героя и дождись облачного сохранения.<button data-guild="refresh">Обновить</button></article></section>';
 else if(lastError)output='<section class="tbg-shell tbct-social-pane">'+guildHall()+'<article class="tbg-card"><h3>Не удалось загрузить гильдии</h3><p>'+esc(lastError)+'</p><button data-guild="refresh">Повторить</button></article></section>';
 else if(!snapshot){
  // One render-owned fetch. A failed initial fetch keeps snapshot null, so
  // the error branch must win over the loading branch on the next render.
  if(!renderLoadPending){renderLoadPending=true;load().then(()=>{lastError='';},e=>{lastError=errorText(e);}).finally(()=>{renderLoadPending=false;if($('#socPanel')?.dataset?.tab==='guild')renderSocial();});}
  output='<section class="tbg-shell tbct-social-pane">'+guildHall()+'<article class="tbg-card"><h3>Загружаем гильдии…</h3></article></section>';
 }
 else if(snapshot.member){if(!inside){inside=true;view='boss';}output=myGuild();}
 else output=directory();
 Promise.resolve().then(()=>{const label=$('#socPanel .soc-primary-nav [data-soc="open-guild"] span');if(label)label.textContent=L(snapshot?.member?'Моя Гильдия':'Гильдия');});
 return localMarkup(output);
}
function renderSocial(){const panel=$('#socPanel');if(panel&&window.TowerboundSocial?.refresh){window.TowerboundSocial.refresh();return;}if(panel){const main=panel.querySelector('main');if(main)main.innerHTML=render();}}
async function refresh(){lastError='';try{await load(true,true);}catch(e){lastError=errorText(e);}if($('#socPanel')?.dataset?.tab==='guild')renderSocial();return render();}
async function createGuild(){
 const name=$('#tbgCreateName')?.value?.trim()||'',tag=$('#tbgCreateTag')?.value?.trim()||'';
 await rpc('tb_guild_create',{p_name:name,p_tag:tag});inside=true;view='boss';searchText='';await load();notify('Гильдия создана бесплатно');renderSocial();
}
async function joinGuild(id){await rpc('tb_guild_join',{p_guild:id});inside=true;view='boss';await load();notify('Ты вступил в гильдию');renderSocial();}
async function deposit(currency){
 const stillCurrent=pendingGuildAction();
 const id=currency==='silver'?'#tbgSilverAmount':'#tbgDiamondAmount',amount=Math.floor(Number($(id)?.value)||0),cl=cloud(),userId=cl?.session?.user?.id;
 if(!cl?.signedIn||!cl.syncNow)throw new Error('Сначала дождись подключения облачного аккаунта');
 if(window.TowerboundReworkUI?.inspect?.()?.battle)throw new Error('Сначала заверши бой');
 // Persist the current wallet and inventory before the server-side debit. The
 // delegated click handler holds its busy flag through this entire operation.
 window.saveTowerboundRework?.();await cl.syncNow();
 if(!cl.signedIn||!cl.savesReady||cl.session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');
 stillCurrent();await rpc('tb_guild_deposit',{p_currency:currency,p_amount:amount});
 notify('Взнос принят. Обновляем облачный баланс…');
 if(cloud()?.refreshFromServer)await cloud().refreshFromServer();
 await load();renderSocial();
}
async function buyBuff(key){await rpc('tb_guild_buy_buff',{p_buff_key:key});await load();notify('Гильдейский баф улучшен');renderSocial();}
async function sendMessage(){
 const field=$('#tbgChatInput'),body=String(field?.value||'').trim();if(!body)return;
 await rpc('tb_guild_send_message',{p_body:body});field.value='';await load();renderSocial();
}
async function startRaid(){
 if(!window.TowerboundReworkUI?.startGuildRaid)throw new Error('Карточная арена ещё загружается. Попробуй через несколько секунд.');
 if(window.TowerboundReworkUI?.canStartGuildRaid&&!window.TowerboundReworkUI.canStartGuildRaid())throw new Error("Сначала заверши текущий бой или вернись с активной арены.");
 const info=await rpc('tb_guild_begin_raid');
 window.TowerboundSocial?.close?.();
 window.TowerboundReworkUI.startGuildRaid({...info,boss:snapshot?.boss||{}},async result=>{
  try{
   const outcome=await rpc('tb_guild_finish_raid',{p_attempt_id:info.attempt_id,p_damage:result.damage,p_card_ids:result.cardIds});
   if(outcome?.killed){notify('Ваша попытка засчитана. Вы нанесли '+fmt(outcome?.damage||result.damage)+' урона. Босс гильдии повержен! Награды начислены.');if(cloud()?.refreshFromServer)await cloud().refreshFromServer();}
   else notify('Ваша попытка засчитана. Вы нанесли '+fmt(outcome?.damage||result.damage)+' урона. Следующая попытка через 60 минут.');
   inside=true;view='boss';await load();window.TowerboundSocial?.openTab?.('guild');
  }catch(e){notify(errorText(e));inside=true;view='boss';await load().catch(()=>{});window.TowerboundSocial?.openTab?.('guild');}
 });
}
function pendingGuildAction(){
 const key=identity(),epoch=generation,gid=snapshot?.guild?.id;
 return ()=>{
  if(!gid||key!==identity()||epoch!==generation||gid!==snapshot?.guild?.id)throw Error('Герой или гильдия изменились. Действие отменено.');
 };
}
async function action(name,b){
 const stillCurrent=pendingGuildAction();
 if(name==='login'){cloud()?.requireLogin?.();return;}
 if(name==='enter'){inside=true;view='boss';renderSocial();return;}
 if(name==='back'){clearTasks();inside=false;view='directory';renderSocial();return;}
 if(name==='tab'){view=b.dataset.tab;if(view!=='tasks')clearTasks();renderSocial();if(view==='tasks')await loadTasks();return;}
 if(name==='task-refresh'){await loadTasks();return;}
 if(name==='task-enroll'||name==='task-claim'){await classTaskAction(name);return;}
 if(name==='refresh'){await refresh();return;}
 if(name==='search'){searchText=$('#tbgGuildSearch')?.value?.trim()||'';snapshot={member:false,guilds:await rpc('tb_guild_search',{p_query:searchText})};renderSocial();return;}
 if(name==='join'){await joinGuild(b.dataset.id);return;}
 if(name==='deposit'){await deposit(b.dataset.currency);return;}
 if(name==='buy-buff'){await buyBuff(b.dataset.buff);return;}
 if(name==='send'){await sendMessage();return;}
 if(name==='front'){
  const f=currentFront(),order=Number(b.dataset.order)||0,boon=b.dataset.boon||null;
  if(order||boon){
   if(!f)throw Error('Обнови карту крепостей');
   if(!await window.TowerboundDialog.ask('Война крепостей',order?'Поднять знамя':'Получить',order?'Отдать одно знамя за крепость «'+strongholds[order-1][0]+'»?':'Выбрать +2% '+strongholds.find(row=>row[1]===boon)[2]+' до конца недели? Изменить выбор нельзя.'))return;
  }
  stillCurrent();await refreshFront({p_order:order,p_boon:boon,p_week:f?.week||null});stillCurrent();renderSocial();return;
 }
 if(name==='start-raid'){await startRaid();return;}
 if(name==='leave'){if(!await window.TowerboundDialog.ask("Выход из гильдии","Покинуть",window.TowerboundLocaleSocial?.text('Покинуть гильдию?')??'Покинуть гильдию?'))return;stillCurrent();await rpc('tb_guild_leave');clearTasks();inside=false;view='directory';await load();notify('Ты покинул гильдию');renderSocial();return;}
 if(name==='disband'){if(!await window.TowerboundDialog.ask("Роспуск гильдии","Распустить",window.TowerboundLocaleSocial?.text('Распустить гильдию? Все данные, казна и рейтинг этой гильдии будут удалены.')??'Распустить гильдию? Все данные, казна и рейтинг этой гильдии будут удалены.'))return;stillCurrent();await rpc('tb_guild_disband');clearTasks();inside=false;view='directory';await load();notify('Гильдия распущена');renderSocial();return;}
}
document.addEventListener('click',e=>{const b=e.target.closest('#socPanel [data-soc="open-guild"],#socPanel [data-eg="open-guild"]');if(b&&snapshot?.member){clearTasks();inside=true;view='boss';}},true);
document.addEventListener('click',async e=>{
 const b=e.target.closest('#socPanel [data-guild]');if(!b)return;e.preventDefault();e.stopPropagation();if(b.dataset.guild==='tab')b.dataset.tab=b.dataset.tab||'overview';
 if(selectOwner()){renderSocial();return;}if(busy)return;busy=true;try{await action(b.dataset.guild,b);}catch(err){notify(errorText(err));}finally{busy=false;if(view==='tasks'&&taskVisible())renderSocial();}
},true);
document.addEventListener('submit',async e=>{
 const f=e.target.closest('#socPanel [data-guild-form]');if(!f)return;e.preventDefault();if(selectOwner()){renderSocial();return;}if(busy)return;busy=true;
 try{if(f.dataset.guildForm==='create')await createGuild();if(f.dataset.guildForm==='chat')await sendMessage();}catch(err){notify(errorText(err));}finally{busy=false;}
},true);
// A background snapshot refresh must update live values without collapsing the
// rules, losing the reader's scroll position or replacing a pending action.
function refreshPollingPane(panel,main){
 const oldView=main.querySelector('[data-guild-view]')?.dataset.guildView;
 const details=[...main.querySelectorAll('details')].map((el,index)=>({index,title:el.querySelector('summary')?.textContent?.trim()||'',open:el.open,focused:document.activeElement===el.querySelector('summary')}));
 const scroll=[];for(let el=main;el;el=el.parentElement){if(el.scrollHeight>el.clientHeight||el.scrollWidth>el.clientWidth||el===main||el===panel)scroll.push([el,el.scrollTop,el.scrollLeft]);if(el===panel)break;}
 main.innerHTML=render();
 if(oldView&&oldView===main.querySelector('[data-guild-view]')?.dataset.guildView){
  const next=[...main.querySelectorAll('details')];for(const row of details){const el=next[row.index],summary=el?.querySelector('summary');if(!el||(summary?.textContent?.trim()||'')!==row.title)continue;el.open=row.open;if(row.focused)summary?.focus({preventScroll:true});}
  for(const [el,top,left] of scroll){el.scrollTop=top;el.scrollLeft=left;}
 }
}
function startPolling(){clearInterval(pollTimer);pollTimer=setInterval(async()=>{if(!cloud()?.signedIn)return;const panel=$('#socPanel');if(!panel||panel.dataset.tab!=='guild'||panel.hidden||!panel.getClientRects().length)return;const now=Date.now(),due=view==='chat'?5000:(view==='members'||view==='boss')?15000:30000;if(now-lastPresence<due||loadTask||busy||now<nextLoadAt)return;try{await load(false);if(taskVisible()&&!busy)await loadTasks();if(now-lastRevisionCheck>60000)await syncServerRevision();if($('#socPanel')!==panel||panel.dataset.tab!=='guild'||panel.hidden||!panel.getClientRects().length)return;const main=panel.querySelector('main');if(main&&!busy&&!main.querySelector('input:focus,textarea:focus'))refreshPollingPane(panel,main);}catch(e){console.warn('[guild] refresh failed; backing off',e)}},5000);}
window.addEventListener('towerbound-auth-change',()=>{jointCache=null;jointRequest++;clearTasks();snapshot=null;inside=false;load().then(()=>renderSocial()).catch(()=>syncShortcut());});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTasks();if(view==='tasks')renderSocial();}else if(cloud()?.signedIn&&snapshot?.member)load().then(()=>{if(taskVisible())loadTasks();}).catch(()=>{});});
window.addEventListener('offline',()=>{clearTasks();if(taskVisible()){taskState.key=taskContext()?.key;taskState.error='Нет подключения. Задания скрыты до обновления.';renderSocial();}});
window.addEventListener('online',()=>{if(taskVisible())loadTasks();});
window.TowerboundGuild={render,refresh,load,expeditionResearch,get snapshot(){return owner===identity()?snapshot:null;}};
let readyOwner='';
setInterval(()=>{
 selectOwner();
 const key=cloud()?.signedIn&&cloud()?.savesReady&&activeCharacter()?identity():'';
 if(key===readyOwner)return;
 readyOwner=key;
 if(key)load().then(()=>{if($('#socPanel')?.dataset.tab==='guild')renderSocial()}).catch(()=>{});
},500);
const old=window.TowerboundEndgame?.renderCommunity;
if(window.TowerboundEndgame&&typeof old==='function')window.TowerboundEndgame.renderCommunity=(tab='home')=>tab==='guild'?render():old(tab);
if(window.TowerboundReworkReady&&typeof window.TowerboundReworkReady.then==='function')window.TowerboundReworkReady.then(e=>{game=e;setRuntimeBuffs();if(cloud()?.signedIn)load().then(()=>renderSocial()).catch(()=>{});}).catch(()=>{});
startPolling();
})();
