import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createRequire} from 'node:module';const require=createRequire(import.meta.url),root=path.resolve(import.meta.dirname,'..');const Core=require('../rpg-rework-v2.js'),config=require('../configs/balance/bundle.json').configs;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'arena-server-qa-'));for(const [a,b] of [['arena-tournament.js','arena-tournament.js'],['arena-tournament-profile.js','arena-tournament-profile.js'],['rpg-rework-v2.js','rpg-rework-v2.js'],['refuge-ngplus.js','refuge-ngplus.js'],['configs/balance/bundle.json','balance.json'],['configs/talents_tree.json','talents.json'],['supabase/functions/towerbound-arena-v1/catalog.json','catalog.json'],['supabase/functions/towerbound-arena-v1/index.ts','index.ts']])fs.copyFileSync(path.join(root,a),path.join(dir,b));
const users={};for(const uid of ['a','b','c','d','e','f']){const e=Core.createEngine(structuredClone(config));e.createCharacter('Hero '+uid,'assassin');if(['d','e','f'].includes(uid))e.state.characters[0].level=uid==='f'?30:10;if(uid==='b'){e.state.characters[0].level=250;e.state.characters[0].unlockedCards=['precise_shot'];e.state.account.unlockedCards=['precise_shot'];}users[uid]={id:e.state.characters[0].id,save_data:{keys:{'tb-rpg-v2':JSON.stringify(e.state)}}};}const run=new Map(),match=new Map(),ratings=new Map(),rankReceipts=new Map();let handle,pauseNextSettlement=null;globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://arena.test':'testkey'},serve:f=>handle=f};const clone=x=>JSON.parse(JSON.stringify(x)),res=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json'}});
globalThis.fetch=async (input,opts={})=>{const u=new URL(String(input)),table=u.pathname.split('/').at(-1),method=opts.method||'GET',body=opts.body?JSON.parse(opts.body):null,q=u.searchParams;if(u.pathname==='/auth/v1/user'){const id=opts.headers.Authorization?.slice(7);return users[id]?res({id}):res({},401);}if(table==='player_saves'){const uid=q.get('user_id').slice(3);return res(users[uid]?[users[uid]]:[]);}if(table==='arena_ranked_ratings_v1'){let rows=[...ratings.values()];for(const [k,v] of q)if(v.startsWith('eq.'))rows=rows.filter(x=>String(x[k])===v.slice(3));return res(rows);}
if(table==='arena_ranked_settle_v1'){let result=rankReceipts.get(body.p_id);if(result)return res(result);const m=match.get(body.p_id);assert(m.payload.battle.finished&&!m.payload.bot&&m.payload.mode==='ranked');const s=m.payload.season,a=ratings.get(s+':'+m.owner_a)||{season:s,owner:m.owner_a,rating:1000,wins:0,losses:0,draws:0},b=ratings.get(s+':'+m.owner_b)||{season:s,owner:m.owner_b,rating:1000,wins:0,losses:0,draws:0};const w=m.payload.battle.winner,x=w===0?1:w===1?0:.5,delta=Math.round(24*(x-1/(1+Math.pow(10,(b.rating-a.rating)/400))));a.rating+=delta;b.rating-=delta;a.wins+=Number(w===0);b.wins+=Number(w===1);a.losses+=Number(w===1);b.losses+=Number(w===0);a.draws+=Number(w===null);b.draws+=Number(w===null);ratings.set(s+':'+m.owner_a,a);ratings.set(s+':'+m.owner_b,b);result={a:{rating:a.rating,delta},b:{rating:b.rating,delta:-delta},season:s};rankReceipts.set(body.p_id,result);return res(result);}
if(table==='arena_tournament_pair_v1'){const a=run.get(body.p_a),b=body.p_b&&run.get(body.p_b);if(!a||a.status!=='queue'||a.revision!==body.p_a_rev||b&&(b.status!=='queue'||b.revision!==body.p_b_rev))return res(false);match.set(body.p_id,{id:body.p_id,owner_a:body.p_a,owner_b:body.p_b,revision:0,payload:body.p_payload});for(const x of [a,b].filter(Boolean)){x.status='match';x.match_id=body.p_id;x.revision++;}return res(true);}const map=table.includes('runs')?run:match,key=map===run?'owner':'id';if(map===run&&method==='PATCH'&&body?.status==='between'&&pauseNextSettlement){const pause=pauseNextSettlement;pauseNextSettlement=null;await pause();}if(method==='POST'){const row={revision:0,...body};map.set(row[key],row);return res([clone(row)]);}let rows=[...map.values()];for(const [k,v] of q){if(v.startsWith('eq.'))rows=rows.filter(x=>String(x[k])===v.slice(3));if(v.startsWith('neq.'))rows=rows.filter(x=>String(x[k])!==v.slice(4));if(v==='is.null')rows=rows.filter(x=>x[k]==null);if(v.startsWith('gte.')&&k==='bp')rows=rows.filter(x=>x[k]>=Number(v.slice(4)));if(v.startsWith('lte.')&&k==='bp')rows=rows.filter(x=>x[k]<=Number(v.slice(4)));}if(method==='PATCH'){for(const x of rows)Object.assign(x,body);return res(clone(rows));}return res(clone(rows));};
await import(pathToFileURL(path.join(dir,'index.ts')).href);assert(handle);const call=async(uid,body)=>{const r=await handle(new Request('https://arena.test',{method:'POST',headers:{Authorization:'Bearer '+uid,'Content-Type':'application/json'},body:JSON.stringify({draftProtocol:1,...body})})),v=await r.json();if(!r.ok)throw Error(v.error);return v;};const deck=[...Array(7).fill('strike'),...Array(7).fill('defend'),...Array(6).fill('dash')];
const fresh=await call('a',{action:'status'});assert.equal(fresh.league.rating,1000);assert.equal(fresh.league.mode,'ranked');let a=await call('a',{action:'start',characterId:users.a.id,deck});assert.equal(a.status,'queue');assert.equal(a.league.rating,1000);let b=await call('b',{action:'start',characterId:users.b.id,deck});assert.equal(b.status,'match');a=await call('a',{action:'status'});assert.equal(a.match.id,b.match.id);assert.equal(a.match.bot,false);assert.equal(a.match.rated,true);assert.equal(a.match.own.maxHp,b.match.own.maxHp);assert.equal(a.match.own.attack,b.match.own.attack);assert.equal(a.match.opponent.familiar,null);assert.equal(a.match.own.familiar,null);assert.equal(a.match.opponent.owned,undefined);a=await call('a',{action:'ready',matchId:a.match.id});assert.equal(a.match.phase,'preview');b=await call('b',{action:'ready',matchId:b.match.id});assert.equal(b.match.phase,'battle');assert(b.match.battle.deadline-b.serverNow>=29500&&b.match.battle.deadline-b.serverNow<=30000);a=await call('a',{action:'status'});const chosen=a.match.battle.own.hand.find(c=>c.id!=='dash').uid;const keep=a.match.battle.own.hand.filter(c=>c.uid!==chosen).map(c=>c.uid),otherKeep=b.match.battle.own.hand.map(c=>c.uid);a=await call('a',{action:'lock',matchId:a.match.id,round:1,cards:[chosen]});assert.equal(a.match.battle.round,1);b=await call('b',{action:'status'});assert.equal(b.match.battle.opponent.locked,true);assert.equal(b.match.battle.opponent.hand,undefined);assert.equal(b.match.battle.opponent.plan,undefined);b=await call('b',{action:'lock',matchId:b.match.id,round:1,cards:[]});assert.equal(b.match.battle.round,2);a=await call('a',{action:'status'});assert.equal(a.match.battle.round,2);assert.equal(a.match.battle.history[0].cards[0].length,1);assert(a.match.battle.deadline-a.serverNow>=29500);assert(keep.every(uid=>a.match.battle.own.hand.some(c=>c.uid===uid)));assert(!a.match.battle.own.hand.some(c=>c.uid===chosen));assert(otherKeep.every(uid=>b.match.battle.own.hand.some(c=>c.uid===uid)));assert.equal(a.match.battle.own.hand.length,5);assert.equal(b.match.battle.own.hand.length,5);let loops=0;while(a.status==='match'&&loops++<50){const round=a.match.battle.round;a=await call('a',{action:'lock',matchId:a.match.id,round,cards:[]});b=await call('b',{action:'lock',matchId:b.match.id,round,cards:[]});a=await call('a',{action:'status'});}assert.equal(a.status,'between');assert.equal(a.results.length,1);assert.equal((await call('a',{action:'status'})).results.length,1);assert.equal((await call('b',{action:'status'})).results.length,1);assert.equal(rankReceipts.size,1);assert.equal(a.results[0].points,0);assert.equal(a.results[0].rated,true);assert.equal(typeof a.results[0].ratingDelta,'number');
// Third player must get their own queue, then a bot, not see the other match.
let c=await call('c',{action:'start',characterId:users.c.id,deck});assert.equal(c.status,'queue');run.get('c').queue_since=new Date(Date.now()-6000).toISOString();c=await call('c',{action:'status'});assert.equal(c.match.bot,true);assert.equal(c.match.rated,false);const spec=await call('c',{action:'ready',matchId:c.match.id});assert.equal(spec.match.battle.opponent.locked,true);assert.notEqual(spec.match.id,a.match.id);const cs=await call('c',{action:'abandon',matchId:spec.match.id});assert.equal(cs.results[0].points,0);assert.equal(cs.results[0].rated,false);assert.equal(rankReceipts.size,1);console.log('Edge coordinator: real pairing, both ready, hidden plans, 30-second deadlines, retained hands, simultaneous resolve, round limit, idempotent result, bot fallback PASS');

const P=require('../arena-tournament-profile.js'),A=require('../arena-tournament.js'),C=require('../supabase/functions/towerbound-arena-v1/catalog.json'),talents=require('../configs/talents_tree.json');
const canonical=uid=>{const state=JSON.parse(users[uid].save_data.keys['tb-rpg-v2']),e=Core.createEngine(structuredClone(config),{state});return P.profile(e,e.state.characters[0],C,talents.nodes);};
const dExpected=canonical('d');assert.ok(dExpected.maxHp>100);
const prepared=await call('d',{action:'status',mode:'legacy'});assert.equal(prepared.mode,'legacy');assert.equal(prepared.status,'none');
await assert.rejects(call('d',{action:'start',mode:'legacy',characterId:users.d.id,deck,draftProtocol:undefined}),/Обнови игру/);assert.equal(run.get('d'),undefined);
const snapshots=Object.fromEntries(['d','e','f'].map(uid=>[uid,JSON.stringify(users[uid].save_data)]));
async function buildDraft(uid,extra={}){
 let state=await call(uid,{action:'start',mode:'legacy',characterId:users[uid].id,deck,maxHp:1,attack:99999999,seed:'client-override',...extra});
 assert.equal(state.status,'draft');assert.equal(state.mode,'legacy');assert.equal(state.draftRules,true);assert.equal(state.lossLimit,3);
 assert.equal(state.draft.step,0);assert.equal(state.draft.options.length,3);assert.equal(state.draft.seed,undefined);
 assert.notEqual(run.get(uid).payload.draft.seed,'client-override');
 const id=state.runId;
 assert.deepEqual((await call(uid,{action:'status'})).draft,state.draft);
 await assert.rejects(call(uid,{action:'status',draftProtocol:undefined}),/Обнови игру/);
 assert.deepEqual((await call(uid,{action:'start',mode:'legacy',characterId:users[uid].id,deck,seed:'reroll'})).draft,state.draft);
 assert.deepEqual((await call(uid,{action:'abandon'})).draft,state.draft);
 await assert.rejects(call(uid,{action:'draft_finish',runId:id}),/двадцать/);
 await assert.rejects(call(uid,{action:'draft_pick',runId:'forged',step:0,card:state.draft.options[0]}),/обновился/);
 await assert.rejects(call(uid,{action:'draft_pick',runId:id,step:0,card:'forged-card'}),/предложенных/);
 assert.equal((await call(uid,{action:'next'})).status,'draft');
 for(let i=0;i<20;i++){
  const offer=state.draft.options;assert.equal(new Set(offer).size,3);
  assert(offer.every(id=>A.allowed(C[id])));
  state=await call(uid,{action:'draft_pick',runId:id,step:i,card:offer[0]});
  assert.equal(state.draft.step,i+1);assert.equal(state.draft.picks.at(-1),offer[0]);
  if(i===0){await assert.rejects(call(uid,{action:'draft_pick',runId:id,step:0,card:offer[0]}),/обновился/);assert.deepEqual((await call(uid,{action:'status'})).draft,state.draft);}
 }
 assert.equal(state.draft.options.length,0);assert.equal(state.draft.picks.length,20);
 const completed=state.draft;
 state=await call(uid,{action:'draft_finish',runId:id});
 assert.deepEqual(state.deck,completed.picks);assert.equal(state.draft,undefined);
 return state;
}
let d=await buildDraft('d');assert.equal(d.status,'queue');assert.equal(run.get('d').ranked_season,null);assert.equal(run.get('d').bp,dExpected.bp);
const dDraft=clone(run.get('d').payload.draft);
d=await call('d',{action:'abandon',runId:d.runId,controlRevision:d.controlRevision});assert.equal(d.status,'draft');assert.deepEqual(run.get('d').payload.draft,dDraft);
d=await call('d',{action:'draft_finish',runId:d.runId});assert.equal(d.status,'queue');
let e=await buildDraft('e');assert.equal(e.status,'match');d=await call('d',{action:'status',mode:'legacy'});assert.equal(d.match.id,e.match.id);assert.equal(d.match.own.maxHp,dExpected.maxHp);assert.equal(d.match.own.attack,dExpected.attack);assert.equal(d.match.opponent.maxHp,canonical('e').maxHp);assert.equal(d.match.rated,false);assert.equal(d.match.opponent.owned,undefined);
let f=await buildDraft('f');assert.equal(f.status,'queue');run.get('f').queue_since=new Date(Date.now()-6000).toISOString();f=await call('f',{action:'status',mode:'legacy'});assert.equal(f.match.bot,true);assert.equal(f.match.own.maxHp,canonical('f').maxHp);assert.ok(f.match.opponent.maxHp>100);assert.ok(f.match.opponent.bp>=f.match.own.bp*.85&&f.match.opponent.bp<=f.match.own.bp*1.15);assert.equal(f.match.rated,false);assert.equal(rankReceipts.size,1);
for(const uid of ['d','e','f'])assert.equal(JSON.stringify(users[uid].save_data),snapshots[uid],'draft never writes to cloud save');
// Finish real authoritative match records in the disposable fixture, never from a client winner field.
async function settleBot(uid,state,winner,reason='knockout'){
 const row=match.get(state.match.id);assert.equal(row.payload.bot,true);
 row.payload.battle.finished=true;row.payload.battle.winner=winner;row.payload.battle.reason=reason;
 const next=await call(uid,{action:'status',winner:0,points:99999999});
 assert.deepEqual((await call(uid,{action:'status'})).results,next.results,'settlement idempotent');
 return next;
}
async function nextBot(uid){
 const prior=await call(uid,{action:'status'});let state=await call(uid,{action:'next',runId:prior.runId,controlRevision:prior.controlRevision,matchId:prior.match.id});assert.equal(state.status,'queue');run.get(uid).queue_since=new Date(Date.now()-6000).toISOString();state=await call(uid,{action:'status'});assert.equal(state.match.bot,true);return state;
}
for(const [i,winner] of [1,null,1,1].entries()){
 f=await settleBot('f',f,winner);
 assert.equal(f.results.length,i+1);
 assert.equal(f.status,i===3?'done':'between');
 assert.equal(f.results.at(-1).points,winner===1?5*(i+1):0);
 if(i<3)f=await nextBot('f');
}
assert.equal((await call('f',{action:'next'})).status,'done','third defeat is terminal');
let ten=await buildDraft('f');run.get('f').queue_since=new Date(Date.now()-6000).toISOString();ten=await call('f',{action:'status'});
for(let i=0;i<10;i++){
 ten=await settleBot('f',ten,0);
 assert.equal(ten.status,i===9?'done':'between');
 assert.equal(ten.results.at(-1).points,20*(i+1));
 if(i<9)ten=await nextBot('f');
}
assert.equal((await call('f',{action:'next'})).status,'done');
console.log('Real-stat draft: 20 server-authoritative choices, resume/no reroll, power pairing, full legal temporary catalog, distinct from ranked, three losses & ten rounds points PASS');
// A deliberate exit from an unrated league fallback never touches Elo; a new
// real-stat run can then start without making the player finish ten AI duels.
const switched=await call('c',{action:'switch_to_legacy',mode:'legacy',runId:cs.runId,controlRevision:cs.controlRevision,matchId:cs.match.id});assert.equal(switched.status,'none');assert.equal(switched.mode,'legacy');assert.equal(run.get('c').status,'abandoned');assert.equal(rankReceipts.size,1);

// A real delayed duplicate settlement: the second tab settles and enters a
// new match while the first PATCH is waiting. The old response must not mix a
// fresh run row with the finished match from before its failed revision CAS.
let raced=await buildDraft('f');run.get('f').queue_since=new Date(Date.now()-6000).toISOString();raced=await call('f',{action:'status'});const racedOldId=raced.match.id;
const old=match.get(racedOldId);old.payload.battle.finished=true;old.payload.battle.winner=0;old.payload.battle.reason='knockout';
let entered,release;const enteredPromise=new Promise(r=>entered=r),releasePromise=new Promise(r=>release=r);
pauseNextSettlement=async()=>{entered();await releasePromise;};
const slow=call('f',{action:'status'});await enteredPromise;
const winner=await call('f',{action:'status'});assert.equal(winner.status,'between');assert.equal(winner.results.length,1);
const freshMatch=await nextBot('f');assert.equal(freshMatch.status,'match');assert.notEqual(freshMatch.match.id,racedOldId);
release();const slowResult=await slow;assert.equal(slowResult.runId,freshMatch.runId);assert.equal(slowResult.status,'match');
assert.ok(!slowResult.match||slowResult.match.id===freshMatch.match.id,'a delayed settlement response must never attach an obsolete match to the current run');
console.log('Concurrent settlement/next response snapshot identity PASS');
// A delayed control from a previous result cannot act on a newer result;
// a cancelled queue resumed within the same draft is a different revision.
const priorFinishRevision=run.get('f').revision;
let latest=await settleBot('f',freshMatch,0);assert.equal(latest.status,'between');
const latestRevision=run.get('f').revision;assert.equal(latest.controlRevision,latestRevision);
await assert.rejects(call('f',{action:'next'}),/обновился/i);
await assert.rejects(call('f',{action:'next',runId:latest.runId,controlRevision:priorFinishRevision,matchId:racedOldId}),/обновился/i);
assert.equal(run.get('f').status,'between');
await assert.rejects(call('f',{action:'next',runId:'other-user-run',controlRevision:latestRevision,matchId:latest.match.id}),/обновился/i);
assert.equal(run.get('f').status,'between');
let queue=await call('f',{action:'next',runId:latest.runId,controlRevision:latestRevision,matchId:latest.match.id});assert.equal(queue.status,'queue');
const oldQueueRevision=run.get('f').revision;assert.equal(queue.controlRevision,oldQueueRevision);
await assert.rejects(call('f',{action:'abandon'}),/обновился/i);
queue=await call('f',{action:'abandon',runId:queue.runId,controlRevision:oldQueueRevision});assert.equal(queue.status,'draft');
queue=await call('f',{action:'draft_finish',runId:queue.runId});assert.equal(queue.status,'queue');assert.notEqual(run.get('f').revision,oldQueueRevision);
await assert.rejects(call('f',{action:'abandon',runId:queue.runId,controlRevision:oldQueueRevision}),/обновился/i);assert.equal(run.get('f').status,'queue');
await assert.rejects(call('f',{action:'abandon',runId:'forged',controlRevision:run.get('f').revision}),/обновился/i);assert.equal(run.get('f').status,'queue');
console.log('Scoped stale next/cancel cannot mutate a newer result, queue or run PASS');
// The mode switch itself is an asynchronous forfeit + settlement. If another
// tab deliberately progresses after that exact forfeit, the first request
// must not abandon the subsequently created queue.
let sw=await call('c',{action:'start',mode:'ranked',characterId:users.c.id,deck});assert.equal(sw.status,'queue');run.get('c').queue_since=new Date(Date.now()-6000).toISOString();sw=await call('c',{action:'status'});assert.equal(sw.match.bot,true);
let swEntered,swRelease;const swEnteredPromise=new Promise(r=>swEntered=r),swReleasePromise=new Promise(r=>swRelease=r);
pauseNextSettlement=async()=>{swEntered();await swReleasePromise;};
const slowSwitch=call('c',{action:'switch_to_legacy',mode:'legacy',runId:sw.runId,controlRevision:sw.controlRevision,matchId:sw.match.id});
await swEnteredPromise;const settledSwitch=await call('c',{action:'status'});assert.equal(settledSwitch.status,'between');assert.equal(settledSwitch.results.length,1);assert.equal(settledSwitch.results[0].reason,'forfeit');
const newQueue=await call('c',{action:'next',runId:settledSwitch.runId,controlRevision:settledSwitch.controlRevision,matchId:settledSwitch.match.id});assert.equal(newQueue.status,'queue');swRelease();
await assert.rejects(slowSwitch,/обновился/i);assert.equal(run.get('c').status,'queue');assert.equal(rankReceipts.size,1,'AI switch cannot mutate Elo');
console.log('Concurrent AI-only mode switch cannot abandon a newer queue PASS');
// Forged/stale match IDs, opponent-only physical UIDs, duplicate card UIDs,
// and a simultaneous duplicate lock must never consume another round/plan.
run.get('c').queue_since=new Date(Date.now()-6000).toISOString();let locked=await call('c',{action:'status'});assert.equal(locked.match.phase,'preview');const currentId=locked.match.id;
await assert.rejects(call('c',{action:'ready',matchId:'previous-match'}),/другой бой/);
assert.equal(match.get(currentId).payload.phase,'preview');
locked=await call('c',{action:'ready',matchId:currentId});assert.equal(locked.match.phase,'battle');const ownUid=locked.match.battle.own.hand[0].uid,opponentUid=match.get(currentId).payload.battle.sides[1].hand[0].uid;
assert.equal(locked.match.battle.opponent.plan,undefined);assert.equal(locked.match.battle.opponent.hand,undefined);
await assert.rejects(call('c',{action:'lock',matchId:'previous-match',round:1,cards:[]}),/другой бой/);
await assert.rejects(call('c',{action:'lock',matchId:currentId,round:1,cards:[opponentUid]}),/руке/);
await assert.rejects(call('c',{action:'lock',matchId:currentId,round:1,cards:[ownUid,ownUid]}),/набор/);
assert.equal(match.get(currentId).payload.battle.sides[0].plan,null);assert.equal(match.get(currentId).payload.battle.history.length,0);
const bothLocks=await Promise.all([0,1].map(()=>call('c',{action:'lock',matchId:currentId,round:1,cards:[]})));
assert(bothLocks.every(r=>r.match.battle.round===2));assert.equal(match.get(currentId).payload.battle.history.length,1);
const dup=await call('c',{action:'lock',matchId:currentId,round:1,cards:[]});assert.equal(dup.match.battle.round,2);assert.equal(dup.match.battle.own.plan,null);assert.equal(match.get(currentId).payload.battle.history.length,1);
console.log('Forgery, stale ready/lock, opponent UID privacy, concurrent duplicate match lock PASS');
