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
 if(!ctx||!engine||!c||publishing)return{skipped:true};
 const bp=Math.round(engine.combatPower(c)),maxStage=clamp(c.progress?.highestEver,0,250);
 const stats=engine.getCombatStats(c),snapshot={
  user_id:ctx.user.id,nickname:String(c.name||'Герой').trim().slice(0,24)||'Герой',
  class:String(c.classId||'unknown').slice(0,40),level:clamp(c.level,1,100),
  battle_power:clamp(bp,0,2147483647),max_stage:maxStage,
  max_hp:clamp(stats.maxHp||engine.maxHp(c),1,2147483647),
  attack:clamp(stats.attack,0,2147483647),defense:clamp(stats.defense,0,2147483647),
  build:{
   skillLoadout:Array.isArray(c.skillLoadout)?c.skillLoadout.slice(0,4):[],
   talents:c.talents&&typeof c.talents==='object'?c.talents:{},
   branch:c.branch||null,gear:Array.isArray(c.gear)?c.gear.slice(0,8):[],
   updatedAt:new Date().toISOString()
  },updated_at:new Date().toISOString(),
  expires_at:new Date(Date.now()+7*86400000).toISOString()
 };
 const fingerprint=JSON.stringify({...snapshot,updated_at:undefined,expires_at:undefined});if(fingerprint===lastPublished)return{unchanged:true};
 publishing=true;
 try{
  const [lb,ghost]=await Promise.all([
   ctx.client.from('leaderboard').upsert({
    user_id:snapshot.user_id,nickname:snapshot.nickname,class:snapshot.class,
    battle_power:snapshot.battle_power,max_stage:snapshot.max_stage,updated_at:snapshot.updated_at
   },{onConflict:'user_id'}),
   ctx.client.from('pvp_ghosts').upsert(snapshot,{onConflict:'user_id'})
  ]);
  if(lb.error)throw lb.error;if(ghost.error)throw ghost.error;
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
let seasonPublishBusy=false,seasonClaimBusy=false;
function seasonContext(){const ctx=context();if(!ctx?.user?.id)throw new Error('Войди в облачный аккаунт для сезонного рейтинга');return ctx}
function seasonStillCurrent(ctx){const current=context();return !!current&&current.client===ctx.client&&current.user.id===ctx.user.id}
async function seasonRpc(ctx,name,args){
 if(!seasonStillCurrent(ctx))throw new Error('Аккаунт изменился. Открой рейтинг заново.');
 const {data,error}=args===undefined?await ctx.client.rpc(name):await ctx.client.rpc(name,args);
 if(!seasonStillCurrent(ctx))throw new Error('Аккаунт изменился. Открой рейтинг заново.');
 if(error){
  if(['PGRST202','42883'].includes(error.code))throw new Error('Сезонный рейтинг пока не подключён на сервере. Общий рейтинг доступен.');
  throw new Error(({AUTH_REQUIRED:'Войди в аккаунт',SAVE_NOT_FOUND:'Облачное сохранение пока отсутствует',INVALID_SAVE_PAYLOAD:'Не удалось проверить сохранение',NO_ELIGIBLE_HERO:'Нужен герой с пройденным этажом',SEASON_NOT_CLOSED:'Сезон ещё не завершён',NO_ELIGIBLE_AWARD:'Награда недоступна'})[error.message]||'Не удалось выполнить запрос сезонного рейтинга. Попробуй позже.');
 }
 return data;
}
async function getSeasonRank(){
 const ctx=seasonContext(),data=await seasonRpc(ctx,'tb_season_rank_status');
 if(!data||data.verification!=='cloud_snapshot_not_anticheat'||!Number.isSafeInteger(data.seasonId)||!Array.isArray(data.rows)||!Array.isArray(data.awards))throw new Error('Сервер вернул неполный сезонный рейтинг');
 return data;
}
async function publishSeasonRank(){
 if(seasonPublishBusy)throw new Error('Публикация уже выполняется');
 const ctx=seasonContext();seasonPublishBusy=true;
 try{
  if(typeof api()?.syncNow!=='function')throw new Error('Облачная синхронизация пока недоступна');
  window.saveTowerboundRework?.();
  await api().syncNow();
  if(!seasonStillCurrent(ctx))throw new Error('Аккаунт изменился. Открой рейтинг заново.');
  const result=await seasonRpc(ctx,'tb_season_rank_publish');
  if(result?.verification!=='cloud_snapshot_not_anticheat'||!result.record)throw new Error('Сервер не подтвердил рекорд');
  return result;
 }finally{seasonPublishBusy=false;}
}
async function claimSeasonRank(seasonId){
 if(seasonClaimBusy)throw new Error('Запрос уже выполняется');
 if(!Number.isSafeInteger(seasonId)||seasonId<0)throw new Error('Неизвестный сезон');
 const ctx=seasonContext();seasonClaimBusy=true;
 try{
  const result=await seasonRpc(ctx,'tb_season_rank_claim',{p_season_id:seasonId});
  if(!result||result.seasonId!==seasonId||!['season_champion','season_podium','season_top10'].includes(result.awardKey))throw new Error('Сервер не подтвердил награду');
  return result;
 }finally{seasonClaimBusy=false;}
}
async function findGhost(myCharacter,engine){
 const ctx=context();if(!ctx)throw new Error('Для поиска реального соперника войди в аккаунт Towerbound');
 const bp=Math.round(engine.combatPower(myCharacter)),min=Math.max(0,bp*.85),max=bp*1.15;
 const {data,error}=await ctx.client.from('pvp_ghosts')
  .select('user_id,nickname,class,level,battle_power,max_stage,max_hp,attack,defense,build,updated_at,expires_at')
  .neq('user_id',ctx.user.id).gte('battle_power',min).lte('battle_power',max)
  .gt('expires_at',new Date().toISOString()).order('updated_at',{ascending:false}).limit(100);
 if(error)throw error;
 // Exact ±15% range and self-exclusion are enforced by the Supabase query above.
 const candidates=data||[];
 if(!candidates.length)throw new Error('Пока нет реальных игроков в диапазоне ±15% боевой мощи. Попробуй позже.');
 const g=candidates[Math.floor(Math.random()*candidates.length)];
 const tier=(engine.balance.bp.tiers||[]).find(t=>g.battle_power>=t.min&&(t.max===null||g.battle_power<=t.max))||(engine.balance.bp.tiers||[])[0];
 return{
  id:g.user_id,characterId:g.user_id,online:true,bot:false,name:g.nickname,classId:g.class,
  level:g.level,bp:g.battle_power,maxStage:g.max_stage,tier:tier?.id||'rookie',
  skillLoadout:Array.isArray(g.build?.skillLoadout)?g.build.skillLoadout:[],
  talents:g.build?.talents||{},branch:g.build?.branch||null,
  gear:Array.isArray(g.build?.gear)?g.build.gear:[],
  stats:{attack:g.attack,defense:g.defense,maxHp:g.max_hp,normalized:false},
  updatedAt:g.updated_at,expiresAt:g.expires_at
 };
}
if(api()?.client)api().client.auth.onAuthStateChange(()=>{lastPublished='';schedulePublish(1200);});
window.TowerboundOnline={recoveryStatus:()=>Object.freeze({known:true,pending:!!(publishTimer||publishing||scheduledPublishes||seasonPublishBusy||seasonClaimBusy)}),publishCurrent,queuePublish,getLeaderboard,findGhost,getSeasonRank,publishSeasonRank,claimSeasonRank,get signedIn(){return !!context();}};
schedulePublish(1800);
})();