'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
assert.ok(fs.existsSync(path.join(root,'lira-live-portrait.js')),'portrait runtime must exist');
const live=require('../lira-live-portrait.js'), speech=require('../aaa-speech.js');
assert.deepEqual(Object.keys(live.PROFILES).sort(),['annoyed','flirt','laugh','smirk']);
for(const mood of Object.keys(live.PROFILES)){
  const w=288,h=384,base=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;base[k]=x%256;base[k+1]=y%256;base[k+2]=(x+y)%256;base[k+3]=255;}
  const rig=live.makeRig(mood,w,h,base);
  assert.ok(rig&&rig.patches.length===4,'torso, each eye, mouth have independent patches');
  const idle={breath:0,sway:0,blink:0,mouth:0,spread:0,speaking:false};
  const basePatches=rig.patches.map(p=>Array.from(live.renderPatch(p,rig,idle)));
  const breath={...idle,breath:1,sway:.4};
  const blink={...idle,blink:1};
  const say={...idle,mouth:.9,spread:.35,speaking:true};
  assert.notDeepEqual(Array.from(live.renderPatch(rig.patches[0],rig,breath)),basePatches[0],mood+' torso moves');
  for(let i=1;i<4;i++)assert.deepEqual(Array.from(live.renderPatch(rig.patches[i],rig,breath)),basePatches[i],mood+' breath does not distort face');
  for(let i=1;i<=2;i++)assert.notDeepEqual(Array.from(live.renderPatch(rig.patches[i],rig,blink)),basePatches[i],mood+' eye eyelid closes');
  assert.deepEqual(Array.from(live.renderPatch(rig.patches[0],rig,blink)),basePatches[0]);
  assert.deepEqual(Array.from(live.renderPatch(rig.patches[3],rig,blink)),basePatches[3]);
  assert.notDeepEqual(Array.from(live.renderPatch(rig.patches[3],rig,say)),basePatches[3],mood+' mouth moves');
  assert.deepEqual(Array.from(live.renderPatch(rig.patches[1],rig,say)),basePatches[1]);
  for(const p of rig.patches){const before=Array.from(live.renderPatch(p,rig,idle));for(const state of [breath,blink,say]){
    const actual=live.renderPatch(p,rig,state);
    for(let x=0;x<p.w;x++){for(let k=0;k<4;k++){assert.equal(actual[x*4+k],before[x*4+k],'top edge is seamless');assert.equal(actual[((p.h-1)*p.w+x)*4+k],before[((p.h-1)*p.w+x)*4+k],'bottom edge seamless');}}
  }}
}
assert.equal(live.moodFromSource('./assets/lira/laugh.jpg?v=x'),'laugh');
assert.equal(live.moodFromSource('./assets/lira/whatever.png'),null);
assert.equal(live.blinkAmount(0),0); assert.ok(live.blinkAmount(95)>.8);assert.equal(live.blinkAmount(500),0);
assert.ok(live.idleMotion(500).breath!==live.idleMotion(1900).breath);
const spring={x:0,v:0};const first=live.stepSpring(spring,1,.04);assert(first>0&&first<.1,'clothing starts moving without a snap');
for(let i=0;i<50;i++)live.stepSpring(spring,1,.04);assert(Math.abs(spring.x-1)<.02&&Math.abs(spring.v)<.1,'damped motion settles');
for(let i=0;i<50;i++)live.stepSpring(spring,0,.04);assert(Math.abs(spring.x)<.02,'returns naturally to rest');
assert.equal(typeof speech.getLiraSpeechPose,'function');
assert.equal(speech.getLiraSpeechPose(null).speaking,false);
const rate=16000, silence={sampleRate:rate,duration:1,getChannelData:()=>new Float32Array(rate)};
const samples=Float32Array.from({length:rate},(_,i)=>.12*Math.sin(i*Math.PI/40));
const voiced={sampleRate:rate,duration:1,getChannelData:()=>samples};
assert.equal(speech.poseFromBuffer(silence,.4).level,0);
assert.ok(speech.poseFromBuffer(voiced,.4).level>.3);
assert.equal(speech.poseFromBuffer(voiced,-1).speaking,false);
assert.equal(speech.poseFromBuffer(voiced,1).speaking,false);
const media={paused:false,ended:false,seeking:false,readyState:3,currentTime:.7,duration:1};
assert.equal(speech.poseFromMedia(media).speaking,true);media.paused=true;assert.equal(speech.poseFromMedia(media).speaking,false);media.paused=false;media.currentTime=1;assert.equal(speech.poseFromMedia(media).speaking,false);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8'),comp=fs.readFileSync(path.join(root,'lira-companion.js'),'utf8');
const tag=html.match(/lira-live-portrait\.js\?v=([a-z0-9-]+)/)?.[0];assert.ok(tag,'native entry point loads rig');assert.ok(sw.includes(tag),'offline precache matches runtime exact version');
assert.match(comp,/TowerboundLiraLive\?\.mount\?\.\(overlay\)/);
assert.match(comp,/TowerboundLiraLive\?\.unmount\?\.\(\)/);
console.log('Lira live portrait: 4 independent calibrated rigs, continuous idle/blink/mouth, seamless patches, PCM/media guards and native entry verified.');
