'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const S=require('../aaa-score-v2.js');
assert.equal(S.chooseScene({screen:'characters',authenticated:false}), 'arrival');
assert.equal(S.chooseScene({screen:'characters',authenticated:true}), 'hero');
assert.equal(S.chooseScene({screen:'map'}), 'map');
assert.equal(S.chooseScene({screen:'profile',nav:'profile'}),'hero');
assert.equal(S.chooseScene({screen:'profile',nav:'account'}),'progress');
assert.equal(S.chooseScene({screen:'map',overlay:'shop'}),'shop');
assert.equal(S.chooseScene({screen:'map',overlay:'community'}),'community');
assert.equal(S.chooseScene({screen:'map',overlay:'progress'}),'progress');
assert.equal(S.chooseScene({screen:'battle',types:['normal'],variant:0}),'mob-a');
assert.equal(S.chooseScene({screen:'battle',types:['normal'],variant:1}),'mob-b');
assert.equal(S.chooseScene({screen:'battle',types:['normal','elite']}),'elite');
assert.equal(S.chooseScene({screen:'battle',types:['normal','elite','boss']}),'boss');
const tracks=Object.values(S.TRACKS);assert.equal(tracks.length,10); assert.equal(new Set(tracks.map(x=>x.sha256)).size,10);
for(const t of tracks){const b=fs.readFileSync(path.join(__dirname,'..','assets','music',t.file));assert(b.length>10000);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),t.sha256);assert(t.duration>20 && t.duration<50);}
assert(S.TRACKS['mob-a'].bpm>S.TRACKS.map.bpm);assert(S.TRACKS.elite.bpm>S.TRACKS['mob-a'].bpm);assert(S.TRACKS.boss.bpm>S.TRACKS.elite.bpm);
function param(){return {value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v}};}
let started=[],stopped=[],requests=[];
const ctx={currentTime:0,state:'running',destination:{},createGain(){return {gain:param(),connect(){},disconnect(){}}},createBufferSource(){let s={connect(){},disconnect(){},start(){started.push(s)},stop(){stopped.push(s);s.onended?.()}};return s;},decodeAudioData(a){return Promise.resolve({duration:45})}};
let resolvers=[];
const fetcher=async url=>{requests.push(url);return new Promise(resolve=>resolvers.push(()=>resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)})))};
const p=S.createPlayer(ctx,{fetcher});
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
 p.sync({mode:'map',prefs:{music_enabled:false}});assert.equal(requests.length,0);
 p.sync({mode:'map',prefs:{music_enabled:true}});await flush();assert.equal(requests.length,1);
 p.sync({mode:'map',prefs:{music_enabled:true}});assert.equal(requests.length,1,'no repeated fetch on same screen');
 p.sync({mode:'boss',prefs:{music_enabled:true}});await flush();assert.equal(requests.length,2);
 resolvers.shift()();await flush();await flush();assert.equal(started.length,0,'old async request cannot play wrong screen');
 resolvers.shift()();await flush();await flush();assert.equal(started.length,1);assert.equal(p.status().mode,'boss');assert(started[0].loop);
 p.sync({mode:'elite',prefs:{music_enabled:true}});await flush();assert.equal(requests.length,3);resolvers.shift()();await flush();await flush();assert.equal(started.length,2);assert.equal(p.status().mode,'elite');assert.equal(stopped.length,1,'crossfade old source');
 p.sync({mode:'elite',prefs:{music_enabled:true},hidden:true});assert.equal(p.status().playing,false);assert.equal(stopped.length,2);
 ctx.state='suspended';p.sync({mode:'map',prefs:{music_enabled:true}});assert.equal(requests.length,3,'no fetch/autoplay until context running');
 ctx.state='running';p.sync({mode:'boss',prefs:{music_enabled:true}});await flush();await flush();assert.equal(requests.length,3,'recent track buffer cached');assert.equal(started.length,3);
 p.close();assert.equal(p.status().playing,false);
 console.log('PASS distinct screen tracks, normal mob variation, elite/boss priority, exact audio hashes, mute, no stale playback and crossfade/cache');
})().catch(err=>{console.error(err);process.exitCode=1;});
