// Server-authoritative simultaneous tournament. No client can read private rows or opponent plans.
import './arena-tournament.js';
import './arena-tournament-profile.js';
import './rpg-rework-v2.js';
import catalog from './catalog.json' with {type:'json'};
import balance from './balance.json' with {type:'json'};
import talents from './talents.json' with {type:'json'};
const A=(globalThis as any).TowerboundArenaTournament,P=(globalThis as any).TowerboundArenaProfile,Core=(globalThis as any).TowerboundReworkCore,C=catalog,config=(balance as any).configs;
const URL_=Deno.env.get('SUPABASE_URL')!,KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,ANON=Deno.env.get('SUPABASE_ANON_KEY')!;
const runs='arena_tournament_runs_v1',matches='arena_tournament_matches_v1',cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const json=(x:any,status=200)=>new Response(JSON.stringify(x),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
const db=async(path:string,method='GET',body?:unknown)=>{const res=await fetch(`${URL_}/rest/v1/${path}`,{method,headers:{apikey:KEY,Authorization:`Bearer ${KEY}`,'Content-Type':'application/json',Prefer:'return=representation'},...(body===undefined?{}:{body:JSON.stringify(body)})});if(!res.ok)throw Error('Сервис арены временно недоступен');const raw=await res.text();return raw?JSON.parse(raw):null;};
const eq=(s:string)=>encodeURIComponent(s),getRun=async(uid:string)=>(await db(`${runs}?owner=eq.${eq(uid)}&limit=1`))[0],getMatch=async(id:string)=>(await db(`${matches}?id=eq.${eq(id)}&limit=1`))[0];
// Real-stat Arena uses the authenticated canonical save, never parameters supplied
// by the client. The fair League remains separate and uses identity only.
async function savedHero(uid:string,cid:string,mode:string,draft=false){const row=(await db(`player_saves?user_id=eq.${eq(uid)}&select=save_data&limit=1`))[0];const raw=row?.save_data?.keys?.['tb-rpg-v2'];if(!raw)throw Error('Сначала сохрани героя в облако');const state=typeof raw==='string'?JSON.parse(raw):raw;const c=Array.isArray(state?.characters)&&state.characters.find((x:any)=>x?.id===cid);if(!c||!config.classes.classes[c.classId])throw Error('Персонаж не найден в облачном сохранении');if(mode==='ranked')return P.rankedProfile(c,C,A);const engine=Core.createEngine(structuredClone(config),{state:structuredClone(state)}),hero=engine.state.characters.find((x:any)=>x.id===cid);return P.profile(engine,hero,C,(talents as any).nodes,{draft});}
const modeOf=(body:any)=>body?.mode==='legacy'?'legacy':'ranked';
const ratings='arena_ranked_ratings_v1';
async function rating(uid:string,season:string){const rr=(await db(`${ratings}?season=eq.${eq(season)}&owner=eq.${eq(uid)}&select=rating,wins,losses,draws&limit=1`))[0];return rr||{rating:1000,wins:0,losses:0,draws:0};}
async function league(uid:string,season:any,top=false){const mine=await rating(uid,season.id);const leaders=top?await db(`${ratings}?season=eq.${eq(season.id)}&select=display_name,rating,wins,losses,draws&order=rating.desc,wins.desc,owner.asc&limit=10`):undefined;return {mode:'ranked',season,...mine,...(leaders?{leaders}:{}),ratedOnlyHumans:true};}
const pub=(p:any)=>{const {nativeBonuses,nativePercent,costReduction,owned,...x}=p;return x};
async function patchRun(r:any,changes:any){return(await db(`${runs}?owner=eq.${eq(r.owner)}&revision=eq.${r.revision}`,'PATCH',{...changes,revision:r.revision+1,updated_at:new Date().toISOString()}))[0]||null;}
async function patchMatch(m:any,payload:any){return(await db(`${matches}?id=eq.${eq(m.id)}&revision=eq.${m.revision}`,'PATCH',{payload,revision:m.revision+1,updated_at:new Date().toISOString()}))[0]||null;}
const drafted=(r:any)=>r?.payload?.draft?.version===A.DRAFT_VERSION;
// Bind destructive/advancing controls to the exact run revision shown to the
// player. An older queued click/retry must not change a newer result or queue.
function requireRunControl(r:any,body:any,match=false){
 if(!r||body.runId!==r.run_id||!Number.isSafeInteger(body.controlRevision)||body.controlRevision!==Number(r.revision)||match&&body.matchId!==r.match_id)
  throw Error('Турнир уже обновился · обнови игру или повтори действие');
}

async function start(uid:string,body:any){
 const current=await getRun(uid);if(current&&!['done','abandoned'].includes(current.status))return current;
 const mode=modeOf(body),ranked=mode==='ranked';if(!ranked&&body.draftProtocol!==A.DRAFT_VERSION)throw Error('Обнови игру, чтобы начать драфт арены');const p=await savedHero(uid,String(body.characterId||''),mode,!ranked);
 const now=new Date().toISOString(),season=ranked?P.season():null,rr=season?await rating(uid,season.id):null;
 // Ordinary arena ignores any client-supplied deck/seed. A second start is an
 // idempotent resume, never an opportunity to reroll three draft choices.
 const draft=ranked?null:A.createDraft(p,C,crypto.randomUUID());
 const deck=ranked?A.validateDeck(body.deck,p.owned,C):[];
 const payload={profile:p,deck,results:[],mode,season,...(draft?{draft}:{})};
 const fields={run_id:crypto.randomUUID(),character_id:p.id,status:ranked?'queue':'draft',bp:rr?rr.rating:p.bp,payload,ranked_season:season?.id??null,queue_since:now,match_id:null};
 if(current){return await patchRun(current,fields)||await getRun(uid);}
 // Insert-only. A racing request for the same account receives the winner row.
 try{return(await db(runs,'POST',{owner:uid,...fields}))[0];}catch(_){const next=await getRun(uid);if(next)return next;throw Error('Не удалось начать турнир');}
}
async function draftAction(uid:string,r:any,body:any){
 if(!r||!drafted(r)||r.run_id!==body.runId)throw Error('Этот заход уже обновился');
 if(r.status!=='draft')return r; // finished draft may already have entered queue
 const draft=r.payload.draft;
 if(body.action==='draft_pick'){
  const next=A.pickDraft(draft,body.step,body.card,C);
  return await patchRun(r,{payload:{...r.payload,draft:next}})||await getRun(uid);
 }
 if(body.action==='draft_finish'){
  if(draft.picks.length!==A.DECK_SIZE)throw Error('Сначала выбери двадцать карт');
  if(A.runComplete(r.payload.results,true))throw Error('Турнир уже завершён');
  const deck=A.validateDeck(draft.picks,r.payload.profile.owned,C);
  return await patchRun(r,{payload:{...r.payload,deck},status:'queue',match_id:null,queue_since:new Date().toISOString()})||await getRun(uid);
 }
 return r;
}
async function matchQueue(r:any){if(r.status!=='queue')return r;const now=Date.now(),since=Date.parse(r.queue_since),p=r.payload.profile,ranked=r.payload.mode==='ranked'&&!!r.ranked_season,seasonFilter=ranked?'ranked_season=eq.'+eq(r.ranked_season):'ranked_season=is.null',candidates=await db(`${runs}?status=eq.queue&owner=neq.${eq(r.owner)}&${seasonFilter}&bp=gte.${Math.ceil(r.bp*.85)}&bp=lte.${Math.floor(r.bp*1.15)}&queue_since=gte.${eq(new Date(now-30000).toISOString())}&order=queue_since.asc&limit=20`);let enemy=candidates.find((x:any)=>x.bp*.85<=r.bp&&x.bp*1.15>=r.bp&&drafted(x)===drafted(r));if(!enemy&&now-since<5500)return r;const id=crypto.randomUUID(),bot=!enemy,other=enemy?enemy.payload.profile:ranked?P.rankedBot(p,C,A,id,config.classes.classes):P.bot(p,C,A,id,config.classes.classes),otherDeck=enemy?enemy.payload.deck:drafted(r)?A.draftBotDeck(other,C,id):A.botDeck(p.owned,C,other,id),battle=A.begin(p,other,r.payload.deck,otherDeck,C,ranked?crypto.randomUUID():id,now);battle.deadline=0;const payload={battle,phase:'preview',ready:[false,bot],previewDeadline:now+30000,bot,mode:ranked?'ranked':'legacy',season:ranked?r.ranked_season:null,ratings:[r.bp,enemy?.bp??null]};await db('rpc/arena_tournament_pair_v1','POST',{p_a:r.owner,p_b:enemy?.owner||null,p_a_rev:r.revision,p_b_rev:enemy?.revision??null,p_id:id,p_payload:payload});return await getRun(r.owner);}
async function settle(uid:string,r:any,m:any,index:number){const b=m.payload.battle;if(!b.finished)return r;const already=r.payload.results.some((x:any)=>x.id===m.id);if(already)return r;const ranked=m.payload.mode==='ranked',rated=ranked&&!m.payload.bot&&!!m.owner_b;let rank:any=null;if(rated){const rr=await db('rpc/arena_ranked_settle_v1','POST',{p_id:m.id});rank=rr?.[index===0?'a':'b'];if(!rank||!Number.isFinite(rank.rating)||!Number.isFinite(rank.delta))throw Error('Рейтинг ещё рассчитывается · повтори');}
const result={id:m.id,won:b.winner===null?null:b.winner===index,opponent:b.sides[1-index].profile.name,bot:m.payload.bot,rounds:b.round,reason:b.reason,points:ranked?0:A.resultPoints(config.pvp.win_points,config.pvp.loss_points,r.payload.results.length,b.winner===null?null:b.winner===index,drafted(r),b.reason),...(ranked?{rated,rating:rank?.rating??r.bp,ratingDelta:rank?.delta??0}:{} )};const payload={...r.payload,results:[...r.payload.results,result]};return await patchRun(r,{payload,status:A.runComplete(payload.results,drafted(r))?'done':'between',...(rank?{bp:rank.rating}:{})})||await getRun(uid);}
async function actMatch(uid:string,r:any,body:any){for(let attempt=0;attempt<5;attempt++){let m=await getMatch(r.match_id);if(!m||m.owner_a!==uid&&m.owner_b!==uid)throw Error('Дуэль недоступна');const index=m.owner_a===uid?0:1,pl=m.payload,b=pl.battle,now=Date.now();if(['ready','lock','abandon','switch_to_legacy'].includes(body.action)&&body.matchId!==m.id)throw Error('Это уже другой бой');let changed=false;
if(pl.phase==='preview'){if(body.action==='ready'&&!pl.ready[index]){pl.ready[index]=true;changed=true;}if(pl.ready.every(Boolean)||now>=pl.previewDeadline){pl.phase='battle';b.deadline=now+A.ROUND_MS;changed=true;}}
if(pl.phase==='battle'&&!b.finished){if(now>=b.deadline){A.advance(b,C,now);changed=true;}if(!b.finished&&pl.bot&&b.sides[1].plan===null){A.lock(b,1,A.botPlan(b,1,C),C,now);changed=true;}
if(!b.finished&&body.action==='lock'&&Number(body.round)===b.round&&b.sides[index].plan===null&&now<=b.deadline){A.lock(b,index,body.cards,C,now);changed=true;}if(!b.finished&&b.sides.every((x:any)=>x.plan!==null)){A.advance(b,C,now);changed=true;if(!b.finished&&pl.bot){A.lock(b,1,A.botPlan(b,1,C),C,now);}}}
if(body.action==='abandon'&&!b.finished){b.finished=true;b.winner=1-index;b.reason='forfeit';pl.phase='battle';changed=true;}
if(changed){const next=await patchMatch(m,pl);if(!next)continue;m=next;}
if(m.payload.battle.finished)r=await settle(uid,r,m,index);return{r,m,index};}throw Error('Ход уже обновился, повтори');}
async function envelope(uid:string,r:any,m?:any,index?:number,requestedMode='ranked'){if(!r)return{status:'none',mode:requestedMode,serverNow:Date.now(),league:await league(uid,P.season(),true)};const ranked=r.payload.mode==='ranked'&&!!r.ranked_season;const out:any={status:r.status,runId:r.run_id,controlRevision:Number(r.revision),characterId:r.character_id,results:r.payload.results,total:A.MATCHES,deck:r.payload.deck,serverNow:Date.now(),mode:ranked?'ranked':'legacy'};
 if(drafted(r)){out.draftRules=true;out.lossLimit=A.LOSS_LIMIT;if(r.status==='draft'){const d=r.payload.draft;out.draft={step:d.picks.length,picks:d.picks,options:A.draftOffer(d,C)};}}
 if(ranked){const s=r.payload.season;out.league=['done','between'].includes(r.status)?await league(uid,s,r.status==='done'):{mode:'ranked',season:s,rating:r.bp,ratedOnlyHumans:true};}else if(['done','abandoned'].includes(r.status))out.league=await league(uid,P.season(),true);
 // A losing revision CAS can return a newer run while this request still
 // holds the previous finished match. Never blend two different snapshots.
 if(m&&r.match_id!==m.id){m=undefined;index=undefined;}
 if(!m&&r.match_id&&['match','between','done'].includes(r.status)){
  const current=await getMatch(r.match_id);
  if(current&&(current.owner_a===uid||current.owner_b===uid)){m=current;index=current.owner_a===uid?0:1;}
 }
 if(m&&index!==undefined&&r.match_id===m.id&&(m.owner_a===uid||m.owner_b===uid)){const pl=m.payload,b=pl.battle;out.match={id:m.id,phase:pl.phase,ready:pl.ready[index],opponentReady:pl.ready[1-index],previewDeadline:pl.previewDeadline,bot:pl.bot,rated:pl.mode==='ranked'&&!pl.bot,ratings:pl.ratings?[pl.ratings[index],pl.ratings[1-index]]:null,opponent:pub(b.sides[1-index].profile),own:pub(b.sides[index].profile),...(pl.phase==='battle'?{battle:A.view(b,index)}:{})};}return out;}
// A consciously abandoned AI-only league run gives no Elo. Never abandon a
// rated human match on a mode-switch click; preserve its original tournament.
async function switchToLegacy(uid:string,r:any){if(!r||['done','abandoned'].includes(r.status))return envelope(uid,null,undefined,undefined,'legacy');if(!r.ranked_season)throw Error('Обычная арена уже начата');if(r.status==='match'){
 const m=await getMatch(r.match_id);if(!m||m.owner_a!==uid||!m.payload.bot||m.owner_b)throw Error('Сначала завершите рейтинговый бой с игроком');
 const originalRun=r.run_id,originalMatch=m.id;
 const result=await actMatch(uid,r,{action:'abandon',matchId:originalMatch});r=result.r;
 // Settlement may have lost its run CAS to another tab which already
 // continued. Only abandon the exact AI result this request authorized.
 if(!r||r.run_id!==originalRun||r.match_id!==originalMatch)throw Error('Турнир обновился · повторите');
 }if(!['queue','between','done','abandoned'].includes(r.status))throw Error('Турнир обновился · повторите');
 if(!['done','abandoned'].includes(r.status)&&!await patchRun(r,{status:'abandoned'}))throw Error('Турнир обновился · повторите');return envelope(uid,null,undefined,undefined,'legacy');}
Deno.serve(async req=>{if(req.method==='OPTIONS')return new Response(null,{headers:cors});if(req.method!=='POST')return json({error:'POST required'},405);try{const auth=req.headers.get('Authorization');if(!auth?.startsWith('Bearer '))return json({error:'Войди в аккаунт'},401);const verify=await fetch(URL_+'/auth/v1/user',{headers:{apikey:ANON,Authorization:auth}});if(!verify.ok)return json({error:'Сессия истекла'},401);const uid=(await verify.json()).id;if(typeof uid!=='string')return json({error:'Войди в аккаунт'},401);const body=await req.json();if(!body||!['status','prepare','start','draft_pick','draft_finish','next','ready','lock','abandon','switch_to_legacy'].includes(body.action))return json({error:'Неизвестное действие'},400);let r=body.action==='start'?await start(uid,body):await getRun(uid);if(drafted(r)&&!['done','abandoned'].includes(r.status)&&body.draftProtocol!==A.DRAFT_VERSION)throw Error('Обнови игру, чтобы продолжить драфт арены');if(body.action==='switch_to_legacy'){if(r&&!['done','abandoned'].includes(r.status))requireRunControl(r,body,r.status==='match');return json(await switchToLegacy(uid,r));}if(['draft_pick','draft_finish'].includes(body.action))r=await draftAction(uid,r,body);if(!r)return json(await envelope(uid,r,undefined,undefined,modeOf(body)));if(['done','abandoned'].includes(r.status)&&(body.action==='prepare'||body.action==='status'&&body.mode&&modeOf(body)!==(r.ranked_season?'ranked':'legacy')))return json(await envelope(uid,null,undefined,undefined,modeOf(body)));if(body.action==='next'&&r.status==='between'&&!A.runComplete(r.payload.results,drafted(r))){requireRunControl(r,body,true);if(r.payload.results.at(-1)?.id!==r.match_id)throw Error('Турнир уже обновился · повторите');const rr=r.ranked_season?await rating(uid,r.ranked_season):null;r=await patchRun(r,{status:'queue',match_id:null,queue_since:new Date().toISOString(),...(rr?{bp:rr.rating}:{})})||await getRun(uid);}if(body.action==='abandon'&&r.status==='queue'){requireRunControl(r,body);r=await patchRun(r,{status:drafted(r)?'draft':'abandoned'})||await getRun(uid);}if(r.status==='queue')r=await matchQueue(r);if(r.status==='match'&&r.match_id){const x=await actMatch(uid,r,body);return json(await envelope(uid,x.r,x.m,x.index));}if(['between','done'].includes(r.status)&&r.match_id){const m=await getMatch(r.match_id);if(m&&(m.owner_a===uid||m.owner_b===uid))return json(await envelope(uid,r,m,m.owner_a===uid?0:1));}return json(await envelope(uid,r));}catch(e){return json({error:e instanceof Error?e.message:'Арена недоступна'},400);}});
