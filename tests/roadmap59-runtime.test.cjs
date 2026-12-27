'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd(),lira=fs.readFileSync(path.join(root,'lira-companion.js'),'utf8'),progression=fs.readFileSync(path.join(root,'progression-24.js'),'utf8');
const copy=x=>JSON.parse(JSON.stringify(x));
function harness(stage=1){
 let active={screen:'map',character:{id:'qa-a',classId:'shaman',branch:'nature',currentStage:stage,highestEver:stage,level:25,hp:100,maxHp:100,kills:0,bossKills:0},battle:null},storage=new Map(),writes=0,shown=null;
 const noop=()=>{},doc={readyState:'loading',body:{classList:{add:noop,remove:noop},appendChild:noop},head:{append:noop,appendChild:noop},createElement:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop};
 const ctx={document:doc,console,Date,setTimeout:noop,setInterval:noop,clearTimeout:noop,addEventListener:noop,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>{writes++;storage.set(k,v)}},TowerboundReworkUI:{inspect:()=>active,isTraining:()=>false}};
 ctx.window=ctx;vm.createContext(ctx);
 const marker="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();";assert.ok(lira.includes(marker));
 vm.runInContext(lira.replace(marker,'window.h={stateFor,state:()=>data,map:relationshipMap,finaleOptions,process,hide,lines:()=>allStoryLines().concat(relationshipScenes),setShow:f=>{show=f},setOverlay:o=>{overlay=o}};'),ctx);
 const h=ctx.h;h.stateFor(active);h.setShow(line=>{shown=line;h.setOverlay({isConnected:true,setAttribute:noop,classList:{add:noop},style:{setProperty:noop}})});
 return{ctx,h,active,storage,writes:()=>writes,get shown(){return shown}};
}
const map=f=>copy(f.h.map(f.active.character.id)),statuses=m=>m.endings.map(e=>[e.id,e.status]);
test('projection of actual counters, scene requirements and promises is detached and no save/history writes',()=>{
 const f=harness(100),s=f.h.state();s.trust=8;s.relationship={warmth:24,respect:11,honesty:3,shared:42};s.seen.push('lira_bond_035');s.promises={find_name:{made:true,fulfilled:true},recover_memory:{made:true,fulfilled:false},find_sister:{made:false,fulfilled:true}};
 const before=JSON.stringify(s),disk=JSON.stringify([...f.storage]),n=f.writes(),m=f.h.map('qa-a');assert.equal(m.trust,8);assert.equal(m.counts.warmth,24);assert.equal(m.counts.shared,42);assert.equal(m.scenes.length,7);assert.equal(m.scenes[0].status,'seen');assert.equal(m.scenes[1].status,'eligible');assert.equal(m.scenes[3].status,'locked');assert.deepEqual(copy(m.promises.map(p=>p.status)),['fulfilled','made','not_made']);
 m.counts.warmth=999;m.scenes[0].status='locked';assert.equal(map(f).counts.warmth,24);assert.equal(map(f).scenes[0].status,'seen');
 assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify([...f.storage]),disk);assert.equal(f.writes(),n);
});
test('all four exact finale paths use same live thresholds and actual current floor/seen gates',()=>{
 const f=harness(250),s=f.h.state();s.seen=['lira_chapter_175','lira_chapter_250'];for(const [trust,ids] of [[0,['guardian']],[3,['guardian']],[4,['free','guardian']],[7,['free','guardian']],[8,['together','free','guardian']],[11,['together','free','guardian']],[12,['rewrite','together','free','guardian']],[99,['rewrite','together','free','guardian']]]){
  s.trust=trust;const m=map(f);assert.equal(m.endings.length,4);assert.deepEqual(m.endings.filter(e=>e.status==='eligible').map(e=>e.id),ids);assert.deepEqual(copy(f.h.finaleOptions(s).map(e=>e.ending)),ids);
 }
 f.active.character.currentStage=249;assert.equal(map(f).storyReady,false);assert.ok(map(f).endings.every(e=>e.status==='story_locked'));f.active.character.currentStage=250;s.seen=['lira_chapter_250'];assert.equal(map(f).storyReady,false);
 s.seen=['lira_chapter_175','lira_chapter_250','lira_ending_rewrite'];assert.equal(map(f).chosenEnding,null,'seeing text is not a committed ending');s.ending='free';const m=map(f);assert.equal(m.chosenEnding,'free');assert.equal(m.endings.filter(e=>e.status==='chosen').length,1);assert.ok(m.endings.find(e=>e.id==='free').consequence.includes('свободна'));assert.ok(m.endings.filter(e=>e.id!=='free').every(e=>e.status==='not_chosen'&&!e.consequence));
 s.ending='unknown';assert.equal(map(f).unknownEnding,true);assert.ok(map(f).endings.every(e=>e.status==='unknown'));
});
test('canonical route receipts are bounded and deduplicated; initiated portal unrelated to victory, projection never processes or rewards',()=>{
 const f=harness(21),s=f.h.state();s.trust=5;s.routeReceiptSeq=1;s.seen=['route_portal_sealed'];s.choiceReceipts={route_portal_sealed:{label:'Не хочу, чтобы кто-то пострадал.'}};
 f.active.character.liraRouteReceipts=[{seq:1,stage:20,outcome:'portal_sealed'},{seq:1,stage:20,outcome:'portal_sealed'},{seq:2,stage:21,outcome:'portal_destroy_started'},{seq:3,stage:21,outcome:'treasure_claimed'},{seq:4,stage:21,outcome:'invalid'}];
 const before=JSON.stringify(s),n=f.writes(),m=map(f);assert.deepEqual(m.receipts.map(r=>r.outcome),['treasure_claimed','portal_destroy_started','portal_sealed']);assert.equal(m.receipts[0].status,'waiting');assert.equal(m.receipts[1].scene,null);assert.equal(m.receipts[1].status,'recorded');assert.equal(m.receipts[2].status,'answered');assert.equal(m.receipts[2].answer,'Не хочу, чтобы кто-то пострадал.');assert.equal(m.trust,5);assert.equal(JSON.stringify(s),before);assert.equal(f.writes(),n);
});
test('read-only projection scopes current hero/account and safe legacy state without writing',()=>{
 const f=harness(35),a=f.h.state();a.trust=78;a.ending='together';const n=f.writes();
 f.active.character.id='qa-b';assert.equal(f.h.map('qa-a'),null);assert.equal(map(f).hasState,false);assert.equal(map(f).chosenEnding,null);assert.equal(f.writes(),n);assert.equal(f.h.state().characterId,'qa-a','no stateFor side effect');
 f.storage.set('tb-lira-companion-v2-'+encodeURIComponent('local::qa-b'),JSON.stringify({id:'local::qa-b',characterId:'qa-b',accountId:'local',trust:3,seen:[],relationship:{warmth:2}}));
 assert.equal(map(f).trust,3);assert.equal(f.writes(),n);
 f.ctx.TowerboundCloud={session:{user:{id:'acct-other'}}};assert.equal(map(f).hasState,false);assert.equal(map(f).chosenEnding,null);
 f.storage.set('tb-cloud-user-id','acct-other');f.storage.set('tb-lira-companion-v1-qa-b',JSON.stringify({id:'qa-b',trust:4,seen:[],relationship:{warmth:1}}));assert.equal(map(f).trust,4);assert.equal(f.writes(),n);
});
test('actual lore render does not initialize progression/calendar/diary or write saves; visible raw values and exactly four outcomes',()=>{
 const f=harness(250),s=f.h.state();s.trust=12;s.relationship={warmth:24,respect:8,honesty:2,shared:36};s.seen=['lira_chapter_175','lira_chapter_250'];s.ending='rewrite';
 const hero={id:'qa-a',name:'QA',classId:'shaman',level:25,xp:100,silver:100,deck:[],bag:[],progress:{highestEver:250,currentStage:250}},engine={state:{activeCharacterId:'qa-a',characters:[hero],account:{diamonds:0}},requiredXp:()=>100,balance:{xp_curve:{max_level:100}}};
 const marker="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();";
 assert.ok(progression.includes(marker));const code=progression.replace(marker,'window.loreHarness={view:(e)=>{engine=e;overlay={innerHTML:""};mode="meta";currentTab="lore";lorePage="relationships";render();return overlay.innerHTML}};');
 f.ctx.TowerboundLira={getRelationshipMap:id=>f.h.map(id),getBond:()=>({seenIds:s.seen,choices:s.choices,promises:s.promises,ending:s.ending})};vm.runInContext(code,f.ctx);
 const before=JSON.stringify(engine.state),n=f.writes(),html=f.ctx.loreHarness.view(engine);
 assert.match(html,/data-lira-metric="Симпатия"><span>Симпатия<\/span><b>24<\/b>/);assert.equal((html.match(/data-lira-ending=/g)||[]).length,4);assert.match(html,/data-lira-ending="rewrite" data-ending-status="chosen"/);assert.match(html,/Переписать договор/);assert.equal((html.match(/data-ending-status="hidden"/g)||[]).length,3);assert.doesNotMatch(html,/Последняя хранительница|Свобода, оплаченная правдой|По ту сторону одиночества/);assert.equal(JSON.stringify(engine.state),before);assert.equal(f.writes(),n);
});
