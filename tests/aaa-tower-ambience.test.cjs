'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const A=require('../aaa-tower-ambience.js');
for(const [floor,id] of [[1,1],[50,1],[51,2],[100,2],[101,3],[150,3],[151,4],[200,4],[201,5],[250,5],[301,5]])assert.equal(A.trackFor(floor,'map').id,id);
for(const screen of ['','characters','profile','death','pvp','shop','login'])assert.equal(A.trackFor(1,screen),null);
assert.equal(A.trackFor(0,'map'),null);assert.equal(A.trackFor('x','battle'),null);
assert.equal(A.targetVolume({sound_enabled:false},'map',1),0);
assert(A.targetVolume({},'battle',1)<A.targetVolume({},'map',1));
assert(A.targetVolume({},'map',.18)<A.targetVolume({},'map',1)*.19);
const root=path.join(__dirname,'..','assets/audio/ambience');
const metrics=JSON.parse(fs.readFileSync(path.join(root,'render-metrics.json'),'utf8'));
assert.equal(metrics.length,5);const hashes=new Set();
for(const [i,t] of A.TRACKS.entries()){
 const m=metrics[i],bytes=fs.readFileSync(path.join(root,t.file));
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),t.sha256);assert.equal(m.sha256,t.sha256);
 assert(bytes.length>80000&&bytes.length<200000);assert(m.rms>.06&&m.rms<.12);assert(m.peak<.65);assert(m.segmentFloor>.03);assert(m.stereoCorrelation>.25&&m.stereoCorrelation<.96);
 assert.equal(m.loopStart,.5);assert.equal(m.loopEnd,18.5);hashes.add(t.sha256);
}
assert.equal(hashes.size,5);
const rate=1000,channels=[new Float32Array(19000),new Float32Array(19000)];
for(const a of channels){a[499]=.125;a[18499]=-.5;}
const b={numberOfChannels:2,duration:19,sampleRate:rate,getChannelData:i=>channels[i]};
assert.equal(A.prepareBuffer(b),b);for(const a of channels)assert.equal(a[18499],a[499]);
assert.throws(()=>A.prepareBuffer({...b,duration:18}));
console.log('PASS 5 actual chapter boundaries and hashes; mastered PCM metrics; exact decoder guard blend; effects/master/voice gates.');
