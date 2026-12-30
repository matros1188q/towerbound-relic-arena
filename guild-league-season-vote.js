/* Weekly guild league and account-scoped next-season voting.
 * This module renders server receipts; it cannot edit the save or assign points.
 */
(()=>{'use strict';if(window.__TB_LEAGUE_VOTE__)return;window.__TB_LEAGUE_VOTE__=true;
const en=()=>window.TowerboundLocale?.getLanguage()==='en',t=(ru,enText)=>en()?enText:ru,
 e=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),
 n=v=>Number(v).toLocaleString(en()?'en-US':'ru-RU'), date=v=>new Date(v).toLocaleString(en()?'en-GB':'ru-RU',{timeZone:'UTC',dateStyle:'medium',timeStyle:'short'})+' UTC',
 cloud=()=>window.TowerboundCloud, hero=()=>{const s=window.TowerboundRework?.state;return s?.characters?.find(c=>c.id===s.activeCharacterId)?.id||null},
 owner=()=>cloud()?.session?.user?.id||null,key=()=>JSON.stringify([owner(),hero()]);
const choices={
 swift_enemies:['Натиск врагов +20%','Enemy assault +20%','Скорость атак и урон врагов +20%; серебро +10%.','Enemy attack speed and damage +20%; silver +10%.'],
 double_elites:['Элитки ×2','Elites ×2','Шанс встречи с элитой ×2; опыт +15%.','Elite encounter chance ×2; XP +15%.'],
 boss_no_heal:['Боссы без зелий','Bosses without potions','Во время боёв с боссами зелья запрещены; серебро +20%.','No potions in boss battles; silver +20%.'],
 cursed_levels:['Проклятых уровней ×2','Cursed floors ×2','Множитель проклятых этажей ×2; опыт +10%.','Cursed floor multiplier ×2; XP +10%.']
};
const optionName=id=>choices[id]?t(choices[id][0],choices[id][1]):'—';
const int=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const dateValid=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
function boardValid(rows,own){return Array.isArray(rows)&&rows.length<=100&&rows.every(r=>int(r.rank,1)&&typeof r.name==='string'&&r.name.length<=100&&typeof r.tag==='string'&&r.tag.length<=30&&int(r.points,500,11000)&&int(r.players,1,10)&&(!own||typeof r.isMine==='boolean'));}
function tallyValid(v){return v&&int(v.seasonId,0)&&int(v.total)&&Array.isArray(v.rows)&&v.rows.length===4&&new Set(v.rows.map(x=>x.choice)).size===4&&v.rows.every(x=>Object.hasOwn(choices,x.choice)&&int(x.votes))&&v.rows.reduce((sum,r)=>sum+r.votes,0)===v.total&&Array.isArray(v.leaders)&&v.leaders.every(x=>Object.hasOwn(choices,x));}
function validate(kind,s){
 if(kind==='league'){if(!s||s.verification!=='server_replayed_weekly_ranked'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s.weekStart)||!dateValid(s.endAt)||!dateValid(s.serverNow)||!boardValid(s.rows,true)||!boardValid(s.previous,false)||s.maxPlayers!==10||!(s.myScore===null||int(s.myScore,500,1100))||!['canEnroll','enrolled','lockedElsewhere'].every(k=>typeof s[k]==='boolean'))throw Error('INVALID_RECEIPT');}
 else if(!s||s.application!=='next_season'||!int(s.seasonId,1)||!dateValid(s.closeAt)||!dateValid(s.serverNow)||typeof s.eligible!=='boolean'||!(s.myVote===null||Object.hasOwn(choices,s.myVote))||!tallyValid(s.current)||!tallyValid(s.previous)||!(s.previous.selectedChoice===null||Object.hasOwn(choices,s.previous.selectedChoice))||s.current.seasonId!==s.seasonId||s.previous.seasonId!==s.seasonId-1)throw Error('INVALID_RECEIPT');
 return s;
}
function errorText(err){
 const message=String(err?.message||err?.code||err);
 const map={GUILD_HERO_SYNC:t('Герой ещё не сохранён в облаке. Обнови данные после синхронизации.','Hero has not synced yet. Refresh once sync completes.'),
 LEAGUE_ALREADY_BOUND:t('На этой неделе аккаунт уже представляет другого героя.','This week the account already represents another hero.'),LEAGUE_WEEK_CHANGED:t('Началась новая неделя. Обнови данные.','A new week started. Refresh.'),
 NOT_IN_GUILD:t('Нужен герой гильдии.','A guild hero is required.'),LEAGUE_GUILD_UNAVAILABLE:t('Гильдия недоступна.','Guild unavailable.'),
 POLL_CLOSED:t('Голосование закончилось. Обнови период.','Poll closed. Refresh the period.'),ALREADY_VOTED:t('Голос уже зарегистрирован. Обнови результат.','A vote is already registered. Refresh.'),
 POLL_NOT_ELIGIBLE:t('Дойди до 10-го этажа и синхронизируй героя.','Reach floor 10 and sync your hero.'),AUTH_REQUIRED:t('Войди в облачный аккаунт.','Sign in to your cloud account.'),PGRST202:t('Новый раздел ещё не развёрнут на сервере.','The new service is not deployed yet.'),
 INVALID_RECEIPT:t('Сервер вернул неполные данные.','Server returned incomplete data.'),TIMEOUT:t('Ответ не пришёл. Сначала обнови статус операции.','Request timed out. Refresh its status first.')};
 for(const k of Object.keys(map))if(message.includes(k)||err?.code===k)return map[k];
 return t('Сервис временно недоступен. Попробуй обновить.','Service temporarily unavailable. Try refreshing.');
}
let active=null,serial=0;
function close(){if(!active)return;const a=active;active=null;serial++;try{a.dialog.close?.();}catch(_){}a.dialog.remove();if(a.opener?.isConnected)a.opener.focus?.({preventScroll:true});}
const row=r=>'<li class="tblv-row'+(r.isMine?' is-mine':'')+'"><b>#'+n(r.rank)+'</b><span><strong>'+e(r.name)+' ['+e(r.tag)+']</strong><small>'+n(r.players)+' / 10 '+t('участников','players')+(r.isMine?' · '+t('Твоя гильдия','Your guild'):'')+'</small></span><b>'+n(r.points)+'</b></li>';
const list=rows=>rows.length?'<ol class="tblv-board">'+rows.map(row).join('')+'</ol>':'<p class="tblv-empty">'+t('Пока нет подтверждённых побед.','No verified wins yet.')+'</p>';
function raceMarkup(rows){
 const own=rows.find(r=>r.isMine);
 if(!own)return '';
 const above=rows.filter(r=>r.points>own.points).sort((a,b)=>a.points-b.points)[0];
 const tied=rows.filter(r=>!r.isMine&&r.points===own.points);
 const below=rows.filter(r=>r.points<own.points).sort((a,b)=>b.points-a.points)[0];
 const opponent=above||tied[0]||below;
 const gap=above?above.points-own.points:0;
 const free=10-own.players,limit=11000-own.points;
 const caption=above?t('Чтобы опередить ','To pass ')+e(above.name)+(gap+1>limit?t(' нужно превысить лимит. Можно сравнять счёт.',' would require exceeding the cap. A tie is possible.'):t(' нужно ещё ',' you need ')+n(gap+1)+t(' очк.',' more points.')):
 tied.length?t('Делите первое место.','Tied for first place.'):below?t('Отрыв от ближайшего соперника · ','Lead over nearest rival · ')+n(own.points-below.points):t('Пока вы единственные в таблице.','Only team on the board so far.');
 return '<section class="tblv-personal"><h4>'+t('Гонка недели','Weekly race')+'</h4><p>№'+own.rank+' · '+e(own.name)+' · '+n(own.points)+'</p>'+
 (opponent?'<p>№'+opponent.rank+' · '+e(opponent.name)+' · '+n(opponent.points)+'</p>':'')+
 '<p>'+caption+'</p><small>'+t('Результатов в зачёте · ','Scoring results · ')+own.players+'/10 · '+
 (free?t('Свободных мест · ','Open places · ')+free:t('Новый результат должен улучшить лучшую десятку.','New results must improve the top ten.'))+'</small></section>';
}
function leagueMarkup(s){
 return '<section class="tblv-hero"><small>'+t('СЕТЕВАЯ КОМАНДНАЯ ЛИГА','ONLINE TEAM LEAGUE')+'</small><h3>'+t('Неделя с ','Week from ')+e(s.weekStart)+'</h3><span>'+t('До ','Until ')+e(date(s.endAt))+'</span></section>'+
 '<p>'+t('Сражайся в недельном тактическом турнире: сервер засчитывает лучшую подтверждённую победу после вступления в лигу. Очки десяти лучших аккаунтов складываются. При равном счёте — одинаковое место. Новая неделя начинается в понедельник (UTC). Снаряжение и покупки не дают преимущества.','Play the weekly tactical tournament: the server counts your best verified win after enrollment. The ten best account scores per guild are summed. Equal scores share a place. A new week starts Monday (UTC). Gear and purchases confer no advantage.')+'</p>'+
 '<section class="tblv-personal"><h4>'+t('Мой вклад','My contribution')+'</h4>'+
 (s.lockedElsewhere?'<p>'+t('Аккаунт уже закреплён за другим участием этой недели.','Account is already bound to another entry this week.')+'</p>':s.enrolled?'<p>'+t('Лучший результат: ','Best result: ')+(s.myScore===null?t('пока без побед','no win yet'):n(s.myScore))+'</p><button class="tblv-action" data-tblv="play">'+t('К недельному турниру','Go to weekly tournament')+'</button><small>'+t('Если бой начался до регистрации, начни новую попытку.','If the battle began before enrollment, start a new attempt.')+'</small>':s.canEnroll?'<button class="tblv-action" data-tblv="enroll">'+t('Представлять эту гильдию','Represent this guild')+'</button><small>'+t('Один герой и одна гильдия на аккаунт в неделю; сменить нельзя.','One hero and one guild per account each week; cannot switch.')+'</small>':'<p>'+t('Для участия выбери героя гильдии и синхронизируй его.','To enter, select a guild hero and sync it.')+'</p>')+'</section>'+
 raceMarkup(s.rows)+'<h4>'+t('Таблица лиги · ТОП 100','League standings · TOP 100')+'</h4>'+list(s.rows)+'<details><summary>'+t('Прошлая неделя · ТОП 10','Previous week · TOP 10')+'</summary>'+list(s.previous)+'</details>';
}
function tally(s){return '<ul class="tblv-tally">'+s.rows.map(r=>'<li><span>'+e(optionName(r.choice))+'</span><b>'+n(r.votes)+(s.total?' · '+Math.round(r.votes*100/s.total)+'%':'')+'</b></li>').join('')+'</ul>';}
function voteMarkup(s){
 const result=s.previous.selectedChoice===null?t('Голосов не было.','No votes were cast.'):t('Выбрано сообществом: ','Community choice: ')+optionName(s.previous.selectedChoice)+(s.previous.leaders.length>1?t(' (при равенстве голосов)',' (tie-break)'):'');
 return '<section class="tblv-hero"><small>'+t('ВЫБОР СООБЩЕСТВА','COMMUNITY CHOICE')+'</small><h3>'+t('Следующий сезон ','Next season ')+n(s.seasonId)+'</h3><span>'+t('Голосование до ','Poll closes ')+e(date(s.closeAt))+'</span></section>'+
 '<p>'+t('Один голос на аккаунт, без покупки голосов. Доступно после 10-го этажа и облачной синхронизации. Голос нельзя изменить. Победивший модификатор действует в новых забегах следующего сезона; начатые забеги сохраняют свои правила. При равенстве побеждает первый вариант в этом списке.','One vote per account, no paid votes. Available after floor 10 and cloud sync. Votes cannot be changed. The winning modifier applies to new runs next season; existing runs keep their rules. Ties go to the first option in this list.')+'</p>'+
 (s.myVote?'<p class="tblv-personal">'+t('Твой голос: ','Your vote: ')+e(optionName(s.myVote))+'</p>':!s.eligible?'<p class="tblv-empty">'+t('Ты пока не можешь участвовать: дойди до 10-го этажа.','You are not eligible yet: reach floor 10.')+'</p>':'')+
 '<section class="tblv-options">'+Object.entries(choices).map(([id,c])=>'<article><h4>'+e(t(c[0],c[1]))+'</h4><p>'+e(t(c[2],c[3]))+'</p><button class="tblv-action" data-tblv="vote" data-choice="'+id+'" '+(s.myVote||!s.eligible?'disabled':'')+'>'+t('Голосовать','Vote')+'</button></article>').join('')+'</section>'+
 '<h4>'+t('Результаты · ','Results · ')+n(s.current.total)+'</h4>'+tally(s.current)+'<details><summary>'+t('Предыдущий завершённый опрос','Previous closed poll')+'</summary><p>'+e(result)+'</p>'+tally(s.previous)+'</details>';
}
function paint(a){
 if(active!==a)return;
 const title=a.kind==='league'?t('Лига гильдий','Guild League'):t('Голосование сезона','Season voting');
 const offset=a.dialog.querySelector('.tblv-scroll')?.scrollTop||0;
 a.dialog.innerHTML='<header class="tblv-head"><h2 id="tblv-title">'+e(title)+'</h2><button class="tblv-close" data-tblv="close" aria-label="'+t('Закрыть','Close')+'">×</button></header><main class="tblv-scroll" aria-live="polite">'+(a.error?'<p role="alert" class="tblv-error">'+e(a.error)+'</p>':a.busy?'<p role="status">'+t('Запрашиваем сервер…','Loading server data…')+'</p>':a.data?(a.kind==='league'?leagueMarkup(a.data):voteMarkup(a.data)):'<p>'+t('Войди в игровой аккаунт.','Sign in to your game account.')+'</p>')+
 (a.confirm?'<section class="tblv-confirm"><p>'+e(a.confirm==='enroll'?t('Закрепить участие за текущим героем на эту неделю?','Bind this week’s entry to the current hero?'):t('Подтвердить голос: ','Confirm vote: ')+optionName(a.confirm))+'</p><button class="tblv-action" data-tblv="confirm">'+t('Подтвердить','Confirm')+'</button><button class="tblv-action secondary" data-tblv="cancel">'+t('Отмена','Cancel')+'</button></section>':'')+'</main><footer><button class="tblv-action secondary" data-tblv="refresh" '+(a.busy?'disabled':'')+'>'+t('Обновить','Refresh')+'</button></footer>';
 a.dialog.setAttribute('aria-busy',String(a.busy));a.dialog.querySelector('.tblv-scroll').scrollTop=offset;if(a.confirm){a.dialog.querySelector('.tblv-confirm')?.scrollIntoView?.({block:'nearest'});a.dialog.querySelector('[data-tblv=cancel]')?.focus?.({preventScroll:true});}
}
async function request(a,operation='read'){
 if(active!==a||a.busy)return;
 const before=key();if(before!==a.key){close();return;}
 if(!owner()||!cloud()?.client?.rpc){a.error=errorText('AUTH_REQUIRED');paint(a);return;}
 const rpc=a.kind==='league'?(operation==='write'?'tb_guild_league_enroll':'tb_guild_league_status'):(operation==='write'?'tb_season_vote':'tb_season_vote_status');
 const args=a.kind==='league'?(operation==='write'?{p_character_id:hero(),p_week:a.data.weekStart}:{p_character_id:hero()}):(operation==='write'?{p_season_id:a.data.seasonId,p_choice:a.confirm}:undefined);
 a.confirm=null;a.busy=true;a.error='';paint(a);
 const marker=++serial;let timer;
 try{
  const c=cloud().client,call=args===undefined?c.rpc(rpc):c.rpc(rpc,args);
  const response=await Promise.race([call,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('TIMEOUT')),15000);})]);
  if(active!==a||serial!==marker||key()!==before)return;
  if(response.error)throw response.error;
  a.data=validate(a.kind,response.data);
 }catch(err){if(active===a&&serial===marker&&key()===before){a.error=errorText(err);a.data=null;}}
 finally{clearTimeout(timer);if(active===a&&serial===marker){if(key()!==before){close();return;}a.busy=false;paint(a);}}
}
function open(kind,opener){
 if(!['league','vote'].includes(kind))return;
 close();const dialog=document.createElement('dialog');dialog.id='tbLeagueVote';dialog.className='tblv-dialog';dialog.setAttribute('aria-labelledby','tblv-title');
 document.body.append(dialog);const a=active={dialog,kind,opener,key:key(),busy:false,error:'',data:null,confirm:null};
 dialog.addEventListener('cancel',ev=>{ev.preventDefault();close();});dialog.addEventListener('click',ev=>{
  const button=ev.target.closest?.('[data-tblv]');if(!button||!dialog.contains(button))return;ev.preventDefault();ev.stopPropagation();
  if(button.dataset.tblv==='close'){close();return;}
  if(a.busy||button.disabled)return;if(key()!==a.key){close();return;}
  if(a.confirm&&!['cancel','confirm'].includes(button.dataset.tblv))return;
  const arm=choice=>{a.confirmOffset=a.dialog.querySelector('.tblv-scroll')?.scrollTop||0;a.confirm=choice;paint(a);};
  switch(button.dataset.tblv){
   case 'refresh':request(a);break;
   case 'enroll':if(a.data?.canEnroll)arm('enroll');break;
   case 'vote':if(a.data?.eligible&&!a.data.myVote&&Object.hasOwn(choices,button.dataset.choice))arm(button.dataset.choice);break;
   case 'cancel':{const choice=a.confirm,offset=a.confirmOffset||0;a.confirm=null;a.confirmOffset=0;paint(a);const sc=a.dialog.querySelector('.tblv-scroll');if(sc)sc.scrollTop=offset;const source=choice==='enroll'?'[data-tblv=enroll]':Object.hasOwn(choices,choice)?'[data-tblv=vote][data-choice="'+choice+'"]':null;if(source)a.dialog.querySelector(source)?.focus?.({preventScroll:true});break;}
   case 'confirm':if(a.confirm)request(a,'write');break;
   case 'play':if(a.data?.enrolled&&!a.data.lockedElsewhere&&window.TowerboundReworkUI?.openGuildLeaguePractice){close();window.TowerboundReworkUI.openGuildLeaguePractice();}break;
  }
 });
 paint(a);try{dialog.showModal();}catch(_){dialog.setAttribute('open','');}request(a);
}
document.addEventListener('click',ev=>{const b=ev.target.closest?.('[data-league-open]');if(b){ev.preventDefault();open(b.dataset.leagueOpen,b);}});
window.addEventListener('towerbound-auth-change',close);
window.addEventListener('offline',()=>{if(active){serial++;active.busy=false;active.confirm=null;active.data=null;active.error=t('Нет подключения. Обнови после восстановления сети.','Offline. Refresh when reconnected.');paint(active);}});
// Refresh the authoritative closed election at each season boundary. The
// readiness gate only controls fresh runs; already locked runs never wait.
let receipt=null, pending=null, electionGeneration=0;
const seasonEpoch=()=>Math.floor(Date.now()/2592000000);
const canFetch=()=>!window.__TB_BALANCE_TEST_MODE&&navigator.onLine!==false&&!!owner()&&cloud()?.savesReady===true&&!!cloud()?.client?.rpc;
const currentReceipt=()=>receipt?.owner===owner()&&receipt?.epoch===seasonEpoch()&&receipt?.engine===window.TowerboundRework&&(!receipt.fallback||receipt.until>Date.now());
async function refreshElection(){
 if(!canFetch())return false;
 const engine=window.TowerboundRework,uid=owner(),epoch=seasonEpoch(),generation=electionGeneration;
 if(!engine?.applySeasonElection)return false;
 if(currentReceipt())return receipt.fallback||engine.applySeasonElection(receipt.data);
 if(pending?.owner===uid&&pending.epoch===epoch&&pending.generation===generation)return pending.promise;
 const ticket={owner:uid,epoch,generation};pending=ticket;
 ticket.promise=(async()=>{
  let timeout;
  try{
   const response=await Promise.race([(cloud().getSeasonElection?cloud().getSeasonElection():cloud().client.rpc('tb_season_modifier_status')),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('TIMEOUT')),6000);})]);
   if(generation!==electionGeneration||uid!==owner()||epoch!==seasonEpoch()||engine!==window.TowerboundRework||!canFetch())return false;
   if(response.error){
    // During migration rollout, retain the legacy season only if the
    // authoritative endpoint is explicitly absent, not for network failures.
    if(['PGRST202','42883'].includes(response.error.code)){receipt={owner:uid,epoch,engine,fallback:true,until:Date.now()+30000};return true;}
    return false;
   }
   const data=response.data;
   if(!data||data.source!=='closed_season_poll'||data.seasonId!==epoch||!dateValid(data.serverNow)||!(data.selectedChoice===null||Object.hasOwn(choices,data.selectedChoice))||!engine.applySeasonElection(data))return false;
   receipt={owner:uid,epoch,engine,data};return true;
  }catch(_){return false;}finally{clearTimeout(timeout);if(pending===ticket)pending=null;}
 })();
 return ticket.promise;
}
function readyForFreshRun(){
 if(!canFetch())return true; // Offline/local play remains available.
 if(currentReceipt())return receipt.fallback||window.TowerboundRework.applySeasonElection(receipt.data);
 refreshElection();return false;
}
function installElection(){
 window.TowerboundRework?.setSeasonElectionGate?.(readyForFreshRun);
 refreshElection();
}
function resetElection(){electionGeneration++;receipt=null;pending=null;setTimeout(installElection,0);}
window.TowerboundReworkReady?.then(installElection,()=>{});
for(const event of ['towerbound-auth-change','towerbound-cloud-restore','towerbound-cloud-ready'])window.addEventListener(event,resetElection);
window.addEventListener('online',installElection);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)installElection();});
window.TowerboundLeagueVote={open,close};
})();
