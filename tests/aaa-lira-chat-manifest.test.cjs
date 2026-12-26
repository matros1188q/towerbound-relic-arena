'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),w={},S=require('../aaa-speech.js');
vm.runInNewContext(fs.readFileSync(path.join(root,'lira-chat-voice-manifest.js'),'utf8'),{window:w});
const manifest=w.TowerboundLiraChatVoiceManifest;
for(const [id,e] of Object.entries(manifest.lines)){
 assert.equal(id,'chat-'+crypto.createHash('sha256').update(e.text).digest('hex').slice(0,20));
 const bytes=fs.readFileSync(path.join(root,'assets/voice/lira',e.file));
 assert.equal(e.sha256,crypto.createHash('sha256').update(bytes).digest('hex'));
 assert(bytes.length>1000&&bytes.length<3_000_000);
 assert.equal(S.recordedPlan('test_branch',e.text,'ru',null,manifest).length,1);
}
for(const id of ['chat-69daf68f3b2fcea16a77','chat-882323e0af9423d23eb2','chat-1500acbb10cb2242b1a3','chat-556205d342c533ec8d56'])assert(manifest.lines[id]);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
assert.match(html,/lira-chat-voice-manifest\.js\?v=\d+[\s\S]*aaa-speech\.js\?v=\d+/);
assert.match(sw,/lira-chat-voice-manifest\.js\?v=\d+/);
console.log('PASS',Object.keys(manifest.lines).length,'exact ordinary Lira voice recordings and source bindings');
