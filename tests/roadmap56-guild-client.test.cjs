'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../towerbound-guild.js'),'utf8');
const code=src.slice(src.indexOf('const identity='),src.indexOf('let owner='))+src.slice(src.indexOf('async function rpc('),src.indexOf('// Weekly missions'))+src.slice(src.indexOf('const classTasks='),src.indexOf('function syncShortcut()'));
const base={week_start:'2026-12-21',classes:{assassin:0},mine:null,verification:'cloud_snapshot_not_anticheat'};
function ENV({accept=true,failSync=false,switchAccount=false,switchHero=false,localOwner='a',battle=false,initial=base}={}){
 const calls=[],hero={name:'Synthetic',id:'hero-a',classId:'assassin',guildTaskV1:100},state={characters:[hero],activeCharacterId:hero.id},game={state};
 const cl={signedIn:true,savesReady:true,session:{user:{id:'a'}},async syncNow(){calls.push('sync');if(failSync)throw Error('SAVE_CONFLICT');if(switchAccount)this.session={user:{id:'b'}};if(switchHero)state.activeCharacterId='hero-other';return{revision:2};}};
 const snapshot={member:true,guild:{id:'g'},members:[{user_id:'a',character_id:'hero-a',joined_at:'2026-01-01T00:00:00.123456Z'}]};
 let response=initial;
 const sandbox={game,snapshot,inside:true,view:'tasks',busy:false,cloud:()=>cl,activeCharacter:()=>hero,localStorage:{getItem:k=>k==='tb-cloud-user-id'?localOwner:null},document:{hidden:false},navigator:{onLine:true},$:()=>({dataset:{tab:'guild'}}),window:{TowerboundDialog:{ask:async(_title,_action,message)=>{calls.push("confirm:"+message);return accept}},TowerboundReworkUI:{inspect:()=>({battle:battle?{}:null})},saveTowerboundRework(){calls.push('save')}},esc:x=>String(x),fmt:String,confirm:m=>{calls.push('confirm:'+m);return accept;},notify:m=>calls.push('notify:'+m),errorText:e=>e.message,renderSocial(){},client:()=>({rpc:async(name,args)=>{calls.push({name,args});if(name==='tb_hero_guild_class_task_status')return {data:response};if(name==='tb_hero_guild_class_task_action')return {data:{...response,mine:{class_id:'assassin',target:12,progress:args.p_action==='claim'?12:0,completed:args.p_action==='claim',active_match:true,locked:false}}};throw Error('unexpected RPC');}})};
 vm.createContext(sandbox);vm.runInContext(code,sandbox);
 return {calls,sandbox,async open(){await sandbox.loadTasks()},async action(k){await sandbox.classTaskAction(k)},render(){return sandbox.tasks()}};
}
(async()=>{
 let e=ENV({accept:false});await e.open();assert.ok(e.render().includes('Принять задание'));await e.action('task-enroll');assert.equal(e.calls.filter(c=>c.name==='tb_hero_guild_class_task_action').length,0);assert.ok(!e.calls.includes('save'),'cancel does not sync');
 e=ENV();await e.open();await e.action('task-enroll');assert.deepEqual(e.calls.slice(2,4),['save','sync']);let args=JSON.parse(JSON.stringify(e.calls.find(c=>c.name==='tb_hero_guild_class_task_action').args));assert.deepEqual(args,{p_character_id:'hero-a',p_expected_user:'a',p_expected_guild:'g',p_expected_joined_at:'2026-01-01T00:00:00.123456Z',p_expected_week:'2026-12-21',p_expected_hero:'hero-a',p_action:'enroll'});assert.ok(!JSON.stringify(args).includes('guildTaskV1'));
 for(const flags of [{failSync:true},{switchAccount:true},{switchHero:true},{localOwner:'b'},{battle:true}]){
  e=ENV(flags);await e.open();await assert.rejects(e.action('task-enroll'));assert.equal(e.calls.filter(c=>c.name==='tb_hero_guild_class_task_action').length,0,JSON.stringify(flags));
 }
 e=ENV({initial:{...base,mine:{class_id:'assassin',target:12,progress:12,completed:false,active_match:true,locked:false}}});await e.open();await e.action('task-claim');assert.ok(e.render().includes('Вклад зачислен'));await e.action('task-claim');assert.equal(e.calls.filter(c=>c.name==='tb_hero_guild_class_task_action').length,1,'acknowledged receipt prevents duplicate UI claim');
 e=ENV({initial:{...base,mine:{locked:true}}});await e.open();assert.ok(e.render().includes('другим составом'));await e.action('task-enroll');assert.equal(e.calls.filter(c=>c.name==='tb_hero_guild_class_task_action').length,0);
 console.log('roadmap56 guild client privacy / sync / idempotence: OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
