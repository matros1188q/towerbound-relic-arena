const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=p=>fs.readFileSync(require.resolve('../'+p),'utf8');
const guild=read('towerbound-guild.js'),vote=read('guild-league-season-vote.js'),ui=read('rpg-rework-ui.js');
const noop=()=>{},hero={id:'h',classId:'bishop'},second={id:'other',classId:'assassin'};
const state={characters:[hero,second],activeCharacterId:'h'};
const snapshot={member:true,guild:{id:'g'},members:[{user_id:'u',character_id:'h',joined_at:'today'}],buffs:{}};
let time=Date.parse('2026-12-27T22:59:00Z');
class Clock extends Date {static now(){return time;}}
const task={verification:'cloud_snapshot_not_anticheat',week_start:'2026-12-21',classes:{bishop:3,assassin:1,dragonkin:1}};
const cloud={signedIn:true,savesReady:true,session:{user:{id:'u'}},client:{async rpc(name,args){
 assert.equal(args.p_character_id,state.activeCharacterId);
 if(name==='tb_hero_guild_snapshot')return {data:snapshot};
 if(name==='tb_hero_guild_class_task_status')return {data:task};
 return {data:null};
}}};
const context={Date:Clock,Intl,document:{createElement:()=>({}),head:{appendChild:noop,append:noop},querySelector:()=>null,addEventListener:noop},localStorage:{getItem:()=> 'u'},navigator:{onLine:true},window:{addEventListener:noop,TowerboundRework:{state},TowerboundCloud:cloud,TowerboundUtils:{escapeHTML:String}},setInterval:noop,clearInterval:noop,console};
vm.runInNewContext(guild.replace('window.TowerboundGuild={render,','window.TowerboundGuild={academy,jointGoals,berlinWeek,academyPanel,render,'),context);
const api=context.window.TowerboundGuild;
(async()=>{
 await api.load(false);await new Promise(r=>setImmediate(r));
 assert.equal(api.berlinWeek(time),'2026-12-21');
 assert.equal(api.berlinWeek(Date.parse('2026-06-07T22:01Z')),'2026-06-08');
 assert.equal(api.expeditionResearch('h').block,3);
 assert.equal(api.expeditionResearch('other'),null);
 assert.equal(api.academy({}).level,1);
 const keys=['attack','magic_attack','crit_damage','crit_chance','hp','defense','drop','experience','poison_resist','bleed_resist'];
 const all=n=>Object.fromEntries(keys.map(k=>[k,n]));
 for(let i=0;i<=5;i++){
  const a=api.academy(all(i));assert.equal(a.level,1+2*i);
  assert(a.branches.every(x=>x.rank===Math.ceil(i/2)));
 }
 assert.equal(api.academy({attack:5,crit_damage:0}).branches[0].rank,0);
 assert.equal(api.academy(all(999)).level,1);
 snapshot.buffs=all(5);
 assert(api.academyPanel(true).includes('Уровень 11'));
 const r=api.expeditionResearch('h');
 assert.deepEqual({...r},{bleed:3,poison:3,burn:3,block:8,draw:1});
 time+=60000;
 assert.equal(api.expeditionResearch('h').block,5);
 state.activeCharacterId='other';assert.equal(api.expeditionResearch('h'),null);
 assert.equal(api.expeditionResearch('other'),null);state.activeCharacterId='h';
 const battle={enemy:{alive:true,hp:50},guildRaid:true,cardBlock:0};
 const c={id:'h',hand:[],run:{stage:{expedition:true}}};
 const code=ui.slice(ui.indexOf('function applyGuildResearch('),ui.indexOf('function applySetOpening('));
 const guard=ui.slice(ui.indexOf('function bossReactionEnabled('),ui.indexOf('function bossReactionGuide('));
 const apply=new Function('battle','trainingSession','engine','window','trackStatusValue','drawCards','logCombatEvent',guard+code+';return applyGuildResearch')(battle,null,{maxHp:()=>100},context.window,(t,k,v)=>t[k]=v,()=>c.hand.push(1),noop);
 apply(c);assert.equal(battle.cardBlock,0);
 battle.guildRaid=false;c.run.stage.autoReplay=true;apply(c);assert.equal(battle.cardBlock,0);
 c.run.stage.autoReplay=false;apply(c);apply(c);
 assert.equal(battle.cardBlock,5);assert.equal(c.hand.length,1);assert.equal(battle.enemy.burn,3);
 const race=new Function('t','e','n',vote.slice(vote.indexOf('function raceMarkup('),vote.indexOf('function leagueMarkup('))+';return raceMarkup')(x=>x,x=>x.replaceAll('<','&lt;'),String);
 const me={points:1200,rank:2,name:'Guild',players:2,isMine:true};
 const other={points:1450,rank:1,name:'<Enemy>',players:3};
 assert(race([me,other]).includes('251'));assert(!race([me,other]).includes('<Enemy>'));
 assert(race([me,{...other,points:1200}]).includes('Делите первое'));
 assert.equal(race([other]),'');
 assert(race([me,{...other,points:11000}]).includes('лимит'));
 console.log('OK: guild snapshot, academy, team objectives, weekly reset, identity, PvE opening and standings');
})().catch(e=>{console.error(e);process.exitCode=1});
