/* Towerbound online services: leaderboard and asynchronous player ghosts.
 * All writes are constrained by Supabase RLS to the signed-in user's own auth UUID.
 */
(()=>{'use strict';
if(window.__TOWERBOUND_ONLINE_V1__)return;window.__TOWERBOUND_ONLINE_V1__=true;
const api=()=>window.TowerboundCloud;
const context=()=>{const a=api();return a&&a.client&&a.session?{client:a.client,user:a.session.user}:null;};
const clamp=window.TowerboundUtils.clamp;
let publishTimer=0,publishing=false,lastPublished='',scheduledPublishes=0;
function schedulePublish(delay){scheduledPublishes++;setTimeout(()=>{scheduledPublishes--;publishCurrent().catch(()=>console.warn('[Towerbound online] publish failed'));},delay);}
function activeCharacter(engine){return engine?.state?.characters?.find(c=>c.id===engine.state.activeCharacterId)||engine?.state?.characters?.[0]||null;}
function className(engine,c){return engine?.balance?.classes?.classes?.[c?.classId]?.name||c?.classId||'Герой';}
async function publishCurrent(){
 const ctx=context(),engine=window.TowerboundRework,c=activeCharacter(engine);
 if(!ctx||!engine||!c||publishing||api()?.savesReady!==true)return{skipped:true};
 const bp=Math.round(engine.combatPower(c)),maxStage=clamp(c.progress?.highestEver,0,250);
 const snapshot={
  user_id:ctx.user.id,nickname:String(c.name||'Герой').trim().slice(0,24)||'Герой',
  class:String(c.classId||'unknown').slice(0,40),battle_power:clamp(bp,0,2147483647),max_stage:maxStage,
  updated_at:new Date().toISOString()
 };
 const fingerprint=JSON.stringify({...snapshot,updated_at:undefined,expires_at:undefined});if(fingerprint===lastPublished)return{unchanged:true};
 publishing=true;
 try{
  // Leaderboard publishing must never implicitly publish a PvP build.
  const lb=await ctx.client.from('leaderboard').upsert(snapshot,{onConflict:'user_id'});
  if(lb.error)throw lb.error;
  if(!seasonStillCurrent(ctx))return{skipped:true};
  lastPublished=fingerprint;return{published:true,battlePower:snapshot.battle_power};
 }finally{publishing=false;}
}
function queuePublish(){clearTimeout(publishTimer);publishTimer=setTimeout(()=>{publishTimer=0;publishCurrent().catch(()=>console.warn('[Towerbound online] publish failed'));},5000);}
async function getLeaderboard(){
 const client=api()?.client;if(!client)throw new Error('Supabase не настроен');
 const {data,error}=await client.from('leaderboard').select('user_id,nickname,class,battle_power,max_stage,updated_at').order('battle_power',{ascending:false}).order('max_stage',{ascending:false}).limit(100);
 if(error)throw error;return data||[];
}
// Season ranking is a server-owned receipt of a cloud snapshot, not an anti-cheat result.
const seasonPublishRequests=new Set(),seasonClaimRequests=new Set();
let seasonScopeClient=null,seasonScopeOwner=null,seasonScopeGeneration=0;
function refreshSeasonScope(){const ctx=context(),client=ctx?.client||null,owner=ctx?.user?.id||null;if(client!==seasonScopeClient||owner!==seasonScopeOwner){seasonScopeClient=client;seasonScopeOwner=owner;seasonScopeGeneration++;}return ctx;}
window.addEventListener?.('towerbound-auth-change',refreshSeasonScope);
function seasonContext(){const ctx=refreshSeasonScope();if(!ctx?.user?.id)throw new Error('Войди в облачный аккаунт для сезонного рейтинга');return {...ctx,seasonGeneration:seasonScopeGeneration}}
function seasonStillCurrent(ctx){const current=context();return !!current&&current.client===ctx.client&&current.user.id===ctx.user.id}
function seasonOperationCurrent(ctx){refreshSeasonScope();return ctx.seasonGeneration===seasonScopeGeneration&&seasonStillCurrent(ctx);}
async function seasonRpc(ctx,name,args){
 if(!seasonOperationCurrent(ctx))throw new Error('Аккаунт изменился. Открой рейтинг заново.');
 const {data,error}=args===undefined?await ctx.client.rpc(name):await ctx.client.rpc(name,args);
 if(!seasonOperationCurrent(ctx))throw new Error('Аккаунт изменился. Открой рейтинг заново.');
 if(error){
  if(['PGRST202','42883'].includes(error.code))throw new Error('Сезонный рейтинг пока не подключён на сервере. Общий рейтинг доступен.');
  throw new Error(({AUTH_REQUIRED:'Войди в аккаунт',SAVE_NOT_FOUND:'Облачное сохранение пока отсутствует',INVALID_SAVE_PAYLOAD:'Не удалось проверить сохранение',NO_ELIGIBLE_HERO:'Нужен герой с пройденным этажом',SEASON_NOT_CLOSED:'Сезон ещё не завершён',NO_ELIGIBLE_AWARD:'Награда недоступна'})[error.message]||'Не удалось выполнить запрос сезонного рейтинга. Попробуй позже.');
 }
 return data;
}
// Read-only weekly open-guild standings: no client-supplied scores or writes.
async function getGuildRank(){
 const ctx=context();
 if(!ctx?.user?.id)throw new Error('Войди в облачный аккаунт для рейтинга гильдий.');
 const {data,error}=await ctx.client.rpc('tb_guild_rank_status');
 if(!seasonStillCurrent(ctx))throw new Error('Аккаунт изменился. Открой рейтинг заново.');
 if(error){
  if(['PGRST202','42883'].includes(error.code))throw new Error('Рейтинг гильдий пока недоступен на сервере. Попробуй позже.');
  throw new Error('Нет связи с сервером рейтинга гильдий. Попробуй ещё раз.');
 }
 const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const textField=(v,min,max)=>typeof v==='string'&&Array.from(v).length>=min&&Array.from(v).length<=max;
 const validRow=row=>!!row&&textField(row.name,3,24)&&textField(row.tag,2,5)&&integer(row.rank,1,data.total)&&integer(row.members,1)&&integer(row.progressBps,0,10000)&&integer(row.completedTasks,0)&&typeof row.isMine==='boolean';
 if(!data||data.verification!=='guild_week_receipts_not_anticheat'||!/^\d{4}-\d{2}-\d{2}$/.test(data.weekStart)||!integer(data.total,0)||!Array.isArray(data.rows)||data.rows.length!==Math.min(data.total,100)||!data.rows.every((row,i)=>validRow(row)&&row.rank===i+1)||(data.mine!==null&&(!validRow(data.mine)||!data.mine.isMine)))throw new Error('Сервер вернул неполный рейтинг гильдий.');
 const ownRows=data.rows.filter(row=>row.isMine);
 if(ownRows.length!==(data.mine&&data.mine.rank<=100?1:0)||ownRows.some(row=>row.rank!==data.mine.rank||row.name!==data.mine.name||row.tag!==data.mine.tag))throw new Error('Сервер вернул неполный рейтинг гильдий.');
 return data;
}
async function getSeasonRank(){
 const ctx=seasonContext(),data=await seasonRpc(ctx,'tb_season_rank_status');
 if(!data||data.verification!=='cloud_snapshot_not_anticheat'||!Number.isSafeInteger(data.seasonId)||!Array.isArray(data.rows)||!Array.isArray(data.awards))throw new Error('Сервер вернул неполный сезонный рейтинг');
 return data;
}
async function publishSeasonRank(){
 const ctx=seasonContext();
 if([...seasonPublishRequests].some(seasonOperationCurrent))throw new Error('Публикация уже выполняется');
 seasonPublishRequests.add(ctx);
 try{
  if(typeof api()?.syncNow!=='function')throw new Error('Облачная синхронизация пока недоступна');
  window.saveTowerboundRework?.();
  await api().syncNow();
  if(!seasonOperationCurrent(ctx))throw new Error('Аккаунт изменился. Открой рейтинг заново.');
  const result=await seasonRpc(ctx,'tb_season_rank_publish');
  if(result?.verification!=='cloud_snapshot_not_anticheat'||!result.record)throw new Error('Сервер не подтвердил рекорд');
  return result;
 }finally{seasonPublishRequests.delete(ctx);}
}
async function claimSeasonRank(seasonId){
 if(!Number.isSafeInteger(seasonId)||seasonId<0)throw new Error('Неизвестный сезон');
 const ctx=seasonContext();
 if([...seasonClaimRequests].some(seasonOperationCurrent))throw new Error('Запрос уже выполняется');
 seasonClaimRequests.add(ctx);
 try{
  const result=await seasonRpc(ctx,'tb_season_rank_claim',{p_season_id:seasonId});
  if(!result||result.seasonId!==seasonId||!['season_champion','season_podium','season_top10'].includes(result.awardKey))throw new Error('Сервер не подтвердил награду');
  return result;
 }finally{seasonClaimRequests.delete(ctx);}
}
let ghostWriteBusy=false;
function ghostContext(){const ctx=context();if(!ctx?.user?.id)throw new Error('Войди в аккаунт для асинхронных дуэлей');return ctx}
function assertGhostContext(ctx){if(!seasonStillCurrent(ctx))throw new Error('Аккаунт изменился. Открой арену заново.')}
async function publishGhost(myCharacter,engine){
 if(ghostWriteBusy)throw new Error('Обновление снимка уже выполняется');
 const ctx=ghostContext();if(api()?.savesReady!==true||engine!==window.TowerboundRework||activeCharacter(engine)!==myCharacter||myCharacter.run?.stage?.temporaryEncounterType||window.TowerboundReworkUI?.isTraining?.())throw new Error('Выбери персонажа вне тренировки');
 const safe=engine.createPvpGhostBuild(myCharacter.id),at=Date.now(),expiry=at+7*86400000;
 const snapshot={user_id:ctx.user.id,nickname:safe.name,class:safe.classId,level:safe.level,battle_power:safe.bp,max_stage:safe.maxStage,max_hp:safe.stats.maxHp,attack:safe.stats.attack,defense:safe.stats.defense,build:safe.build,updated_at:new Date(at).toISOString(),expires_at:new Date(expiry).toISOString()};
 ghostWriteBusy=true;
 try{
  assertGhostContext(ctx);
  const {error}=await ctx.client.from('pvp_ghosts').upsert(snapshot,{onConflict:'user_id'});
  if(error)throw error;
  assertGhostContext(ctx);
  const check=await ctx.client.from('pvp_ghosts').select('user_id,expires_at,build_version:build->>version,build_visibility:build->>visibility').eq('user_id',ctx.user.id).limit(1);
  if(check.error)throw check.error;
  assertGhostContext(ctx);const row=check.data?.[0];
  if(row?.user_id!==ctx.user.id||row.build_version!=='1'||row.build_visibility!=='public'||Date.parse(row.expires_at)!==expiry)throw new Error('Публикация снимка не подтверждена сервером');
  return{published:true,expiresAt:expiry,name:safe.name,classId:safe.classId};
 }finally{ghostWriteBusy=false;}
}
async function withdrawGhost(){
 if(ghostWriteBusy)throw new Error('Обновление снимка уже выполняется');
 const ctx=ghostContext(),at=new Date().toISOString();
 ghostWriteBusy=true;
 try{
  // Existing owner RLS; replace raw legacy build if it is still active as well as hiding the row.
  const {error}=await ctx.client.from('pvp_ghosts').update({build:{version:1,visibility:'hidden',branch:null,deckScore:0,skillScore:0},updated_at:at,expires_at:at}).eq('user_id',ctx.user.id);
  if(error)throw error;
  assertGhostContext(ctx);
  const check=await ctx.client.from('pvp_ghosts').select('user_id').eq('user_id',ctx.user.id).gt('expires_at',at).limit(1);
  if(check.error)throw check.error;
  assertGhostContext(ctx);if(check.data?.length)throw new Error('Скрытие снимка не подтверждено');
  return{withdrawn:true};
 }finally{ghostWriteBusy=false;}
}
async function findGhost(myCharacter,engine){
 const ctx=ghostContext();if(api()?.savesReady!==true||engine!==window.TowerboundRework||activeCharacter(engine)!==myCharacter||myCharacter.run?.stage?.temporaryEncounterType||window.TowerboundReworkUI?.isTraining?.())throw new Error("Сначала загрузи сохранение и выбери персонажа");
 const bp=Math.round(engine.combatPower(myCharacter)),min=Math.max(0,Math.ceil(bp*.85)),max=Math.floor(bp*1.15);
 // Project only canonical JSON keys, never fetch raw legacy build/gear/talent blobs.
 const {data,error}=await ctx.client.from('pvp_ghosts')
  .select('user_id,nickname,class,level,battle_power,max_stage,max_hp,attack,defense,build_version:build->>version,build_visibility:build->>visibility,branch_id:build->>branch,deck_score:build->deckScore,skill_score:build->skillScore,updated_at,expires_at')
  .eq('build->>version','1').eq('build->>visibility','public')
  .neq('user_id',ctx.user.id).gte('battle_power',min).lte('battle_power',max)
  .gt('expires_at',new Date().toISOString()).order('updated_at',{ascending:false}).limit(100);
 if(error)throw error;
 assertGhostContext(ctx);if(api()?.savesReady!==true||activeCharacter(engine)!==myCharacter)throw new Error('Персонаж изменился. Открой арену заново.');
 const moment=Date.now(),bounded=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const candidates=(data||[]).filter(g=>g.user_id&&g.user_id!==ctx.user.id&&g.build_version==='1'&&g.build_visibility==='public'&&engine.balance.classes.classes[g.class]&&Date.parse(g.expires_at)>moment&&bounded(g.battle_power,min,max)&&bounded(g.max_hp,1,2147483647)&&bounded(g.attack,0,2147483647)&&bounded(g.defense,0,2147483647)&&bounded(g.deck_score,0,10000)&&bounded(g.skill_score,0,1000)&&typeof g.nickname==='string'&&g.nickname.length>0&&g.nickname.length<=24&&Number.isInteger(g.level)&&g.level>=1&&g.level<=100&&Number.isInteger(g.max_stage)&&g.max_stage>=0&&g.max_stage<=250&&(g.branch_id===null||engine.balance.classes.classes[g.class].branches?.some(b=>(typeof b==='string'?b:b.id)===g.branch_id)));
 if(!candidates.length)throw new Error('Пока нет опубликованных сборок игроков в диапазоне ±15% боевой мощи.');
 const g=candidates[Math.floor(Math.random()*candidates.length)];
 return{
  id:g.user_id,online:true,bot:false,name:g.nickname,classId:g.class,level:g.level,bp:g.battle_power,maxStage:g.max_stage,
  build:{version:1,visibility:'public',branch:g.branch_id,deckScore:g.deck_score,skillScore:g.skill_score},
  stats:{attack:g.attack,defense:g.defense,maxHp:g.max_hp,normalized:false},
  updatedAt:Date.parse(g.updated_at),expiresAt:Date.parse(g.expires_at)
 };
}
if(api()?.client)api().client.auth.onAuthStateChange(()=>{lastPublished='';schedulePublish(1200);});
window.TowerboundOnline={recoveryStatus:()=>Object.freeze({known:true,pending:!!(publishTimer||publishing||scheduledPublishes||seasonPublishRequests.size||seasonClaimRequests.size||ghostWriteBusy)}),publishCurrent,queuePublish,getLeaderboard,findGhost,publishGhost,withdrawGhost,getGuildRank,getSeasonRank,publishSeasonRank,claimSeasonRank,get signedIn(){return !!context();}};
schedulePublish(1800);
})();