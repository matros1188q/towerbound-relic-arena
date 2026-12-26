'use strict';
const assert=require('node:assert/strict');
const {clipFor,createPlayer,volume}=require('../aaa-character-voice.js');
const manifest={version:'v-test',lines:{}};
function line(id,name){manifest.lines[id]={eventId:id,language:'ru',text:'Approved line',file:id.replace(/:/g,'-')+'.mp3',...(name?{actorName:name}:{})}}
for(const cl of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'])for(const g of ['male','female'])line('hero:'+cl+':'+g+':intro');
line('npc:merchant:intro');line('npc:smith:intro');line('boss:b-1:intro','Аурея');line('boss:b-1:phase-2','Аурея');line('tower:floor-10','Башня');
const c={id:'hero',classId:'assassin',gender:'female',run:{stage:{}},progress:{highestEver:10}};
const b=floor=>({characterId:c.id,stage:floor,round:1,enemies:[{alive:true,hp:100}]});
let hero=c,time=0,speech=false,language='ru',onScreen=true,scoreCalls=0,preferences={sound_enabled:true,volume_master:.5,volume_effects:.8};
const instances=[],ticks=new Map();let iid=0;
class MockAudio{
 constructor(){instances.push(this);this.paused=true;this.volume=1;}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
 removeAttribute(){delete this.src}
 load(){}
}
const win={Audio:MockAudio,document:{hidden:false},setInterval(fn){const id=++iid;ticks.set(id,fn);return id;},clearInterval(id){ticks.delete(id)}};
const p=createPlayer({win,manifest:()=>manifest,now:()=>time,language:()=>language,prefs:()=>preferences,speechBusy:()=>speech,activeHero:()=>hero,scoreSync:()=>{scoreCalls++}});
const scope=()=>onScreen;
const gesture=()=>p.gesture({isTrusted:true});
const advance=()=>{time+=15000;gesture()};
const done=()=>instances.at(-1).onended();
assert.equal(volume(preferences),.288);
assert.equal(clipFor(manifest,'boss:b-1:intro','ru','Другой'),null);
assert.equal(clipFor(manifest,'hero:assassin:female:intro','en'),null);
manifest.lines.bad={eventId:'bad',language:'ru',text:'x',file:'../../wrong.mp3'};
assert.equal(clipFor(manifest,'bad','ru'),null);
assert.equal(p.battleStarted(c,b(1),{scope}),false,'autoplay blocked before real gesture');
assert.equal(instances.length,0);
p.gesture({isTrusted:false});assert.equal(p.battleStarted(c,b(1),{scope}),false);
gesture();const firstBattle=b(1);assert.equal(p.battleStarted(c,firstBattle,{scope}),true);
assert.match(instances.at(-1).src,/hero-assassin-female-intro\.mp3/);
assert.equal(p.getMusicFactor(),.18);assert.equal(instances.at(-1).volume,.288);
assert.equal(p.npcEntered(c,'merchant',1,scope),false,'no speech overlap');
done();assert.equal(p.getMusicFactor(),1);assert.equal(ticks.size,0);
advance();assert.equal(p.battleStarted(c,firstBattle,{scope}),false,'no duplicate greeting for the same battle');assert.equal(p.battleStarted(c,b(1),{scope}),true,'a second real encounter on the same floor gets its own greeting');done();
assert.equal(p.battleStarted(c,{...b(2),training:true},{scope}),false);
assert.equal(p.battleStarted(c,{...b(2),guildRaid:true},{scope}),false);
c.run.stage.autoReplay=true;assert.equal(p.battleStarted(c,b(2),{scope}),false);delete c.run.stage.autoReplay;
c.gender='missing';assert.equal(p.battleStarted(c,b(2),{scope}),false);c.gender='female';
delete manifest.lines['hero:assassin:female:intro'];assert.equal(p.battleStarted(c,b(2),{scope}),false,'missing female never plays male fallback');line('hero:assassin:female:intro');
speech=true;assert.equal(p.battleStarted(c,b(2),{scope}),false,'Lira priority');speech=false;
preferences.sound_enabled=false;assert.equal(p.battleStarted(c,b(2),{scope}),false);preferences.sound_enabled=true;
language='en';assert.equal(p.battleStarted(c,b(2),{scope}),false,'reject mismatched language rather than speech substitution');language='ru';
const activeBattle=b(2);
assert.equal(p.battleStarted(c,activeBattle,{scope,boss:{id:'b-1',name:'Аурея'}}),true);
assert.match(instances.at(-1).src,/boss-b-1-intro/);done();
advance();assert.equal(p.phaseChanged(c,b(2),{id:'b-1',name:'Аурея'},{previous:1,phase:2,scope}),false,'restored/unregistered battle never speaks');
assert.equal(p.phaseChanged(c,activeBattle,{id:'b-1',name:'Аурея'},{previous:2,phase:2,scope}),false,'no repeat on state unchanged');
assert.equal(p.phaseChanged(c,activeBattle,{id:'b-1',name:'Другой'},{previous:1,phase:2,scope}),false,'wrong actor never used');
assert.equal(p.phaseChanged(c,activeBattle,{id:'b-1',name:'Аурея'},{previous:1,phase:2,scope}),true);
onScreen=false;p.sync();assert.equal(p.isPlaying(),false);assert.equal(ticks.size,0);assert.equal(p.getMusicFactor(),1);onScreen=true;
advance();assert.equal(p.npcEntered(c,'merchant',2,scope),true);done();
advance();assert.equal(p.npcEntered(c,'merchant',2,scope),false);assert.equal(p.npcEntered(c,'smith',2,scope),true);
speech=true;p.sync();assert.equal(p.isPlaying(),false);speech=false;
advance();assert.equal(p.towerMilestone(c,20,scope),false);assert.equal(p.towerMilestone(c,10,scope),true);
win.document.hidden=true;p.sync();assert.equal(p.isPlaying(),false);win.document.hidden=false;
advance();hero=null;assert.equal(p.battleStarted(c,b(3),{scope}),false);hero=c;
advance();assert.equal(p.battleStarted(c,b(3),{scope}),true);preferences.volume_master=0;p.sync();assert.equal(p.isPlaying(),false);preferences.volume_master=.5;
advance();assert.equal(p.battleStarted(c,b(4),{scope}),true);instances.at(-1).onerror();assert.equal(p.isPlaying(),false);
advance();for(const cl of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'])for(const gender of ['male','female']){c.classId=cl;c.gender=gender;assert.equal(p.battleStarted(c,b(100+instances.length),{scope}),true);assert.match(instances.at(-1).src,new RegExp('hero-'+cl+'-'+gender+'-intro'));done();advance();}
assert.equal(ticks.size,0);assert(scoreCalls>=2);
console.log('PASS approved 7×2 role selection, autoplay/trusted input, no restore/repeat or cross-role fallback, per-encounter deduplication, NPC/phase/milestone receipts, mute/leave/Lira/error cleanup and music restoration');
