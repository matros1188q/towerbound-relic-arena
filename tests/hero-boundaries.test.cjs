'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'..',name+'.js'),'utf8');
const ui=read('rpg-rework-ui'),guild=read('towerbound-guild');
function extract(src,start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i+1);
 assert(i>=0&&j>i,start);
 return src.slice(i,j);
}
const hero={id:'a',classId:'shaman'},account={diamonds:100,tomeCopies:{totem:2}};
let saved=0,broken=false,heroKey='a';
const w={window:null,engine:{state:{account}},live:()=>hero,temporaryDisplayRender:false,trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,battle:null,
 render(){},notify(){},screen:'map',setInterval(){},document:{addEventListener(){},documentElement:{classList:{toggle(){}}},querySelectorAll:()=>[]},
 TowerboundSaveManager:{save(){if(broken)throw Error('quota');saved++;return true}},
 TowerboundReworkUI:{liraNameHero:()=>hero.id,liraNameGet:()=>hero.liraName,progress:()=>({highest:250,level:70})},
 TowerboundEndgame:{getTowerRecord:()=>100},
 generation:0,identity:()=>heroKey,snapshot:{guild:{id:'g'}},
 cardDefinition:id=>({id,classId:'shaman'}),deckClassScope:c=>c.classId==='shaman',deckOwnedIds:()=>new Set(['totem','other']),cardIsOpen:()=>false,TowerboundRunDeck:{playable:()=>true}};
w.window=w;
const run=s=>vm.runInNewContext(s,w);
run(extract(ui,'function commitLiraName','function guideContext'));
w.TowerboundReworkUI.liraNameSet=w.commitLiraName;
run(read('lira-name'));
broken=true;
assert.equal(w.TowerboundLiraName.grant(),null);
assert.equal(hero.liraName,undefined);
assert.equal(account.diamonds,100);
broken=false;
for(const ch of 'МИРЕЛЬ')assert.equal(w.TowerboundLiraName.grant().letter,ch);
assert.equal(saved,6);
assert.equal(w.TowerboundLiraName.grant(),null);
assert(w.commitLiraName({n:6,gold:true}));
assert.equal(account.diamonds,400);
run(extract(ui,'function reserveCardValid','function runVisualCard'));
assert(w.reserveCardValid(hero,'totem'));
assert(!w.reserveCardValid({classId:'duelist'},'totem'));
assert(!w.reserveCardValid(hero,'other'));
run(extract(guild,'function pendingGuildAction','async function action'));
const confirm=w.pendingGuildAction();confirm();
heroKey='b';assert.throws(confirm);
heroKey='a';w.snapshot.guild.id='another';assert.throws(confirm);
run(extract(ui,'async function guildDeletionBlock','async function handleModernClick'));
(async()=>{
 const cloud=w.TowerboundCloud={session:{user:{id:'owner'}},signedIn:true,savesReady:true,client:{}};
 for(const role of ['leader','member','none',null]){
  cloud.client.rpc=async(name,args)=>{assert.equal(name,'tb_hero_guild_deletion_check');assert.equal(args.p_character_id,'b');return {data:role}};
  const result=await w.guildDeletionBlock('b');
  assert.equal(!result,role==='none');
  if(role==='leader')assert.match(result,/возглавляет/);
  if(role==='member')assert.match(result,/выйди/);
 }
 cloud.client.rpc=async()=>{throw Error('offline')};
 assert(await w.guildDeletionBlock('b'));
 cloud.client.rpc=async()=>{cloud.session.user.id='changed';return {data:'none'}};
 assert(await w.guildDeletionBlock('b'));
 console.log('PASS membership deletion, async ownership, atomic letter and reward, reserve class restrictions');
})().catch(err=>{console.error(err);process.exitCode=1});
