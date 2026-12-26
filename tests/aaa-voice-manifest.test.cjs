'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const source=read('lira-companion.js'),block=source.slice(source.indexOf('const lines='),source.indexOf('const $='));
const a=vm.runInNewContext(block+'\n({lines,classStories,branchStories,chapterLines,relationshipScenes})',{}, {timeout:2000});const canon=new Map();function visit(x){if(!x||typeof x!=='object')return;if(typeof x.id==='string'&&typeof x.text==='string')canon.set(x.id,x.text.trim());for(const v of Object.values(x))visit(v)}
for(const group of [a.lines,a.chapterLines,a.relationshipScenes])visit(group);
for(const [id,v] of Object.entries(a.classStories))canon.set('lira_class_'+id,v.text.trim());for(const [cl,bs] of Object.entries(a.branchStories))for(const [branch,t] of Object.entries(bs))canon.set('lira_branch_'+cl+'_'+branch,t.trim());
const window={};vm.runInNewContext(read('lira-voice-manifest.js'),{window});const manifest=window.TowerboundVoiceManifest,voice=require('../aaa-speech.js');
assert(manifest.version);assert(Object.keys(manifest.lines).length>0,'never publish an empty manifest');
assert.equal(Object.keys(manifest.lines).length,canon.size,'all authored canonical Lira lines have exact recordings');
for(const [id,e] of Object.entries(manifest.lines)){assert.equal(e.text,canon.get(id),'exact canonical line: '+id);assert.equal(e.file,id+'.mp3');assert.match(e.sha256,/^[a-f0-9]{64}$/);const clip=fs.readFileSync(path.join(root,'assets/voice/lira',e.file));assert(clip.length>1000&&clip.length<3_000_000);assert(clip.slice(0,3).toString()==='ID3'||clip[0]===0xff,'real MP3 header');assert.equal(crypto.createHash('sha256').update(clip).digest('hex'),e.sha256);assert(voice.recordedEntry(id,e.text,'ru',manifest));assert.equal(voice.recordedEntry(id,e.text,'en',manifest),null);assert.equal(voice.recordedEntry(id,e.text+' Wrong.','ru',manifest),null);}
assert.match(read('index.html'),/lira-voice-manifest\.js\?v=\d+[\s\S]*aaa-speech\.js\?v=\d+/);assert.match(read('service-worker.js'),/lira-voice-manifest\.js\?v=\d+/);assert(!read('service-worker.js').includes('/assets/voice/lira/welcome.mp3'),'no preloading audio corpus');
console.log('PASS',Object.keys(manifest.lines).length,'exact verified canon MP3s, hashes, local-only lazy playback');
