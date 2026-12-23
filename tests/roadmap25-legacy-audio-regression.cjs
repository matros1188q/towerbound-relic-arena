'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),legacy=fs.readFileSync(path.join(root,'juice-pwa.js'),'utf8'),polish=fs.readFileSync(path.join(root,'towerbound-polish.js'),'utf8');
function fixture(modern){
 const log=[];let contexts=0;
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}});
 class AudioContext{constructor(){contexts++;this.currentTime=1;this.state='running';this.destination={}}createGain(){return{gain:param(),connect(){},disconnect(){}}}createOscillator(){let o={frequency:param(),connect(){},disconnect(){},type:'sine',start(){log.push(o.frequency.value)},stop(){}};return o}resume(){return Promise.resolve()}}
 const c=vm.createContext({window:{AudioContext,...(modern?{TowerboundReworkReady:Promise.resolve()}:{})},document:{hidden:false,body:{classList:{contains:()=>modern}}},ctx:null,prefs:{music:.24,sfx:.55},nodes:[],timer:0,track:'',clearInterval(){},setInterval(){return 1},Math,$:()=>null,game:()=>null});
 const start=legacy.indexOf('const modernAudioOwner=')>=0?legacy.indexOf('const modernAudioOwner='):legacy.indexOf('function audio()');
 const end=legacy.indexOf('function openSettings()',start);assert.ok(start>=0&&end>start);
 vm.runInContext(legacy.slice(start,end)+';this.play=sfx;this.music=music;this.update=updateMusic;this.audio=audio;',c);
 return {c,log,counts:()=>contexts};
}
const m=fixture(true);m.c.play('click');m.c.music('battle');m.c.update();m.c.audio();assert.deepEqual(m.log,[],'modern renderer must not execute independent legacy click/music oscillators');assert.equal(m.counts(),0,'no duplicate legacy AudioContext allocation');
const old=fixture(false);old.c.play('click');assert.deepEqual(old.log,[520],'legacy-only fallback still plays its original cue');
const lootStart=polish.indexOf('  function lootTone('),lootEnd=polish.indexOf('  function checkState(',lootStart),seen=[];
const env=vm.createContext({window:{TowerboundGameAudio:{play:k=>seen.push(k)}},read:()=>({account:{settings:{sound_enabled:true,volume_master:0}}})});
vm.runInContext(polish.slice(lootStart,lootEnd)+';this.loot=lootTone;',env);env.loot('level');env.loot('loot');
assert.deepEqual(seen,['level','loot'],'loot and level routed through shared volume/voice owner');assert.doesNotMatch(polish.slice(lootStart,lootEnd),/createOscillator|AudioContext/);
console.log('Modern audio ownership: no legacy click/music, legacy fallback preserved, loot/level share managed bank.');
