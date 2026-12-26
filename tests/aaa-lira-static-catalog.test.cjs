'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),w={},S=require('../aaa-speech.js');vm.runInNewContext(fs.readFileSync(path.join(root,'lira-chat-voice-manifest.js'),'utf8'),{window:w});const manifest=w.TowerboundLiraChatVoiceManifest;
const catalog=JSON.parse(fs.readFileSync(path.join(root,'assets/voice/lira/runtime-templates.json'),'utf8'));assert.equal(catalog.templates.length,148);assert.equal(catalog.replacements.length,7);assert.equal(Object.keys(manifest.lines).length,179);
const fileText=new Map(Object.values(manifest.lines).map(x=>[x.file,x.text]));for(const e of Object.values(manifest.lines)){const bytes=fs.readFileSync(path.join(root,'assets/voice/lira',e.file));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),e.sha256);}
const ids=new Set();for(const t of catalog.templates){assert(!ids.has(t.id));ids.add(t.id);assert.equal(t.plan.map(id=>manifest.lines[id]?.text).join(' '),t.text,t.id);const actual=S.recordedPlan('static',t.text,'ru',null,manifest);assert.equal(actual.map(p=>fileText.get(p.split('/').at(-1).split('?')[0])).join(' '),t.text,t.id);}
assert(catalog.dynamicExcluded.length===8);
console.log('PASS 148/148 static ordinary Lira templates, 179 verified recording SHA256s, seven exact equivalent wording changes; dynamic player-specific text excluded.');
