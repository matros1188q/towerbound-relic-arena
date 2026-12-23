'use strict';
// Mock-only Supabase API fixture. Executes actual online script; no network or user session.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'towerbound-online.js'),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x)),now=Date.now(),e=createEngine(clone(config),{now:()=>now,random:()=>.5}),made=e.createCharacter('Артур','assassin'),c=e.state.characters.find(x=>x.id===made.id);e.state.activeCharacterId=c.id;c.talents={secretTalent:1};c.deck=[{id:'secret-card',instanceId:'raw-card-id',rarity:'rare'}];c.gear[0]={id:'secret-item',type:'equipment',slot:'weapon',itemLevel:20,rarity:'Редкая',stats:{attack:5}};
const writes=[],queries=[],rows=[],timers=[];let hold=null,authCallback;
const auth={session:{user:{id:'me-auth'}},savesReady:true};
const projection=(row,columns)=>{const out={};for(const col of columns.split(',')){if(col.includes(':build->')){const [key,expr]=col.split(':'),text=expr.includes('->>'),field=expr.split(text?'->>':'->')[1],value=row.build?.[field];out[key]=text&&value!==null&&value!==undefined?String(value):value??null;}else if(col==='build')out.build=clone(row.build);else out[col]=row[col];}return out;};
function from(table){const state={table,columns:'',filters:[],update:null};const q={
 upsert(row){writes.push({table,row:clone(row)});if(table==='pvp_ghosts'){const i=rows.findIndex(x=>x.user_id===row.user_id);if(i>=0)rows[i]=clone(row);else rows.push(clone(row));}return Promise.resolve({error:null});},
 update(patch){state.update=clone(patch);return q;},select(columns){state.columns=columns;return q;},
 eq(key,val){state.filters.push(['eq',key,val]);return q;},neq(key,val){state.filters.push(['neq',key,val]);return q;},gte(key,val){state.filters.push(['gte',key,val]);return q;},lte(key,val){state.filters.push(['lte',key,val]);return q;},gt(key,val){state.filters.push(['gt',key,val]);return q;},order(){return q;},limit(n){state.limit=n;return q;},
 then(resolve,reject){try{queries.push(clone(state));const get=(r,k)=>k.includes('->>')?String(r.build?.[k.split('->>')[1]]):r[k];const hit=r=>state.filters.every(([op,k,v])=>({eq:()=>get(r,k)===v,neq:()=>get(r,k)!==v,gte:()=>get(r,k)>=v,lte:()=>get(r,k)<=v,gt:()=>get(r,k)>v})[op]());
 if(state.update){writes.push({table,patch:state.update});for(const r of rows.filter(hit))Object.assign(r,state.update);return resolve({error:null});}
 const result={data:rows.filter(hit).slice(0,state.limit??100).map(row=>projection(row,state.columns)),error:null};if(hold){hold(()=>resolve(result));hold=null;return;}return resolve(result);
 }catch(e){return reject(e);}}
 };return q;}
auth.client={from,auth:{onAuthStateChange:fn=>{authCallback=fn}}};
const window={TowerboundCloud:auth,TowerboundRework:e,TowerboundUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0))},TowerboundReworkUI:{isTraining:()=>false}};
const context=vm.createContext({window,console,Date,Math,setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout(){}});
vm.runInContext(source,context);const online=window.TowerboundOnline;
(async()=>{
 await online.publishCurrent();assert.equal(writes.length,1);assert.equal(writes[0].table,'leaderboard');assert(!('build'in writes[0].row));await online.publishCurrent();assert.equal(writes.length,1);auth.savesReady=false;await online.publishCurrent();assert.equal(writes.length,1);await assert.rejects(online.publishGhost(c,e));auth.savesReady=true;
 const published=await online.publishGhost(c,e);assert(published.published);assert.equal(writes.at(-1).table,'pvp_ghosts');const own=rows.find(x=>x.user_id==='me-auth'),raw=JSON.stringify(own);assert(!/secretTalent|secret-item|raw-card-id|secret-card/.test(raw));assert.deepEqual(Object.keys(own.build).sort(),['branch','deckScore','skillScore','version','visibility']);assert.equal(Date.parse(own.expires_at)-Date.parse(own.updated_at),7*86400000);
 const other={...clone(own),user_id:'other-auth',nickname:'Соперник'};rows.push(other,{...clone(own),user_id:'raw-legacy',build:{gear:[{id:'never-read'}],talents:{raw:1}}},{...clone(own),user_id:'hidden',build:{...own.build,visibility:'hidden'}});
 const rival=await online.findGhost(c,e);assert.equal(rival.id,'other-auth');assert.equal(rival.build.deckScore,own.build.deckScore);assert(!('gear'in rival));assert(!('talents'in rival));assert(!('deck'in rival));const search=queries.at(-1);assert.match(search.columns,/deck_score:build->deckScore/);assert(!search.columns.split(',').includes('build'));assert(search.filters.some(x=>x[1]==='build->>visibility'&&x[2]==='public'));
 await online.withdrawGhost();assert.equal(rows.find(x=>x.user_id==='me-auth').build.visibility,'hidden');assert.equal(other.build.visibility,'public');assert(!rows.find(x=>x.user_id==='me-auth').build.gear);
 let resume;hold=fn=>{resume=fn};const searchPromise=online.findGhost(c,e);await new Promise(setImmediate);auth.session={user:{id:'switched'}};resume();await assert.rejects(searchPromise,/Аккаунт изменился/);assert.equal(e.state.account.pvpPoints,0);
 console.log('PASS actual online API auto leaderboard only, explicit canonical share and verify, minimized projected fields, own withdrawal and auth race');
})().catch(err=>{console.error(err);process.exitCode=1});
