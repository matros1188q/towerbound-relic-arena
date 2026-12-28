'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_TEST_ROOT||path.resolve(__dirname,'..'),V=require(process.env.TB_TEST_CHARACTER||path.join(root,'aaa-character-voice.js')),G=require(process.env.TB_TEST_GAMEPLAY||path.join(root,'aaa-lira-gameplay-voice.js'));
class Node{constructor(doc){this.ownerDocument=doc;this.children=[];this.dataset={};this.isConnected=true;this.attrs={};this.className='';this.classList={contains:()=>false};}append(...ch){this.children.push(...ch)}querySelector(){return this.children.find(x=>Object.hasOwn(x.dataset,'aaaSpeechControls'))||null}remove(){this.isConnected=false;}setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k];}addEventListener(k,v){this[k]=v;}}
test('real Lira mute click stops all Lira playback/queue even if a full localStorage rejects persistence',async()=>{
 const doc={hidden:false,body:{},createElement(){return new Node(doc)},addEventListener(){}};let stored='1',full=true,played=0,stops=0,queued=0;
 class Audio{play(){played++;return Promise.resolve()};pause(){stops++};load(){};removeAttribute(){}}
 const w={document:doc,Audio,localStorage:{getItem:()=>stored,setItem:(k,v)=>{if(full)throw Error('QuotaExceededError');stored=v;}},addEventListener(){},setInterval:()=>1,clearInterval(){}};
 vm.runInNewContext(fs.readFileSync(process.env.TB_TEST_SPEECH||path.join(root,'aaa-speech.js'),'utf8'),{window:w});const S=w.TowerboundSpeech;
 const manifest={version:'v-test',lines:{'lira:event:win:01':{eventId:'lira:event:win:01',language:'ru',text:'Проверка',file:'lira-win-01.mp3',actorName:'Лира'}}};
 const p=V.createPlayer({win:w,manifest:()=>manifest,authState:()=>true,prefs:()=>({sound_enabled:true}),speechBusy:()=>false});w.TowerboundCharacterVoice=p;p.gesture({isTrusted:true});
 const g=G.create({win:w,manifest:()=>manifest,play:()=>{queued++;return true},busy:()=>false,dialogue:()=>false,timer:()=>1,clear:()=>{}});
 const panel=new Node(doc);S.mountLira(panel,'Нет записи для этой тестовой реплики.','normal','fixture','ru');const button=panel.children[0].children[0];assert.match(button.textContent,/ОТКЛЮЧИТЬ ГОЛОС/);
 button.click({stopPropagation(){}});assert.equal(stored,'1','test faithfully represents failed storage write');assert.match(button.textContent,/ВКЛЮЧИТЬ ГОЛОС/);assert.equal(p.playEvent('lira:event:win:01','muted',()=>true),false);assert.equal(g.emit('win',{hero:{id:'h'},token:{},scope:()=>true}),false);assert.equal(played,0);assert.equal(queued,0);
 button.click({stopPropagation(){}});assert.match(button.textContent,/ОТКЛЮЧИТЬ ГОЛОС/);assert.equal(p.playEvent('lira:event:win:01','allowed',()=>true),true);await Promise.resolve();assert.equal(played,1);
 full=false;button.click({stopPropagation(){}});assert.equal(stored,'0');assert.equal(p.isPlaying(),false);assert.equal(stops,1);assert.equal(g.emit('win',{hero:{id:'h'},token:{},scope:()=>true}),false);
});
