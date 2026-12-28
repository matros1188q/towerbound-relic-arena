'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {createPlayer}=require(process.env.TB_TEST_VOICE||'../aaa-character-voice.js');
const manifest={version:'v-test',lines:{}};
for(const [id,actor] of [['lira:login-welcome','Лира'],['lira:event:victory:01','Лира'],['hero:assassin:male:selection:base','Ассасин']])manifest.lines[id]={eventId:id,language:'ru',text:'Проверочная реплика',file:id.replaceAll(':','-')+'.mp3',actorName:actor};
function fixture(){let muted=false,authenticated=false,played=[],stopped=0,now=1000;class Audio{play(){played.push(this.src);return Promise.resolve()};pause(){stopped++};load(){};removeAttribute(){}}
 const win={Audio,document:{hidden:false},localStorage:{getItem:key=>key==='tb_lira_voice_enabled'?(muted?'0':'1'):null},setInterval:()=>1,clearInterval(){}};
 const p=createPlayer({win,manifest:()=>manifest,now:()=>now,prefs:()=>({sound_enabled:true,volume_master:1,volume_effects:.8}),authState:()=>authenticated,speechBusy:()=>false});
 return{p,played,stops:()=>stopped,mute:v=>{muted=v},auth:v=>{authenticated=v},advance:()=>{now+=500}};
}
test('Lira voice preference prevents login greeting before fetching or constructing media, then re-enable accepts trusted interaction',async()=>{const f=fixture();f.mute(true);assert.equal(f.p.loginGreeting({isTrusted:true},()=>true),false);assert.equal(f.played.length,0);f.mute(false);assert.equal(f.p.loginGreeting({isTrusted:true},()=>true),true);await Promise.resolve();assert.equal(f.played.length,1);assert.equal(f.p.isPlaying(),true);f.mute(true);f.p.sync();assert.equal(f.p.isPlaying(),false);assert.equal(f.stops(),1);});
test('Lira preference survives auth changes and does not mute other recorded heroes',async()=>{const f=fixture();f.mute(true);f.auth(true);const ok=f.p.heroSelection({id:'hero1',classId:'assassin',gender:'male',branch:'base'},{event:{isTrusted:true},scope:()=>true});assert.equal(ok,true);await Promise.resolve();assert.equal(f.p.isPlaying(),true);assert.equal(f.played.length,1);assert.match(f.played[0],/hero-assassin-male-selection-base/);f.auth(false);f.p.sync();assert.equal(f.p.isPlaying(),false);assert.equal(f.p.loginGreeting({isTrusted:true},()=>true),false);assert.equal(f.played.length,1);});
