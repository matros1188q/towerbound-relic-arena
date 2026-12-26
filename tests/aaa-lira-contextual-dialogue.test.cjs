'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'lira-companion.js'),'utf8'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const w={};vm.runInNewContext(read('lira-voice-manifest.js'),{window:w});vm.runInNewContext(read('lira-chat-voice-manifest.js'),{window:w});
const S=require('../aaa-speech.js'),c={data:{fbN:0,topicN:0},window:{}};vm.createContext(c);
vm.runInContext(source.slice(source.indexOf('const TAILS='),source.indexOf('function liraSpokenText'))+'\nglobalThis.exports={storyFollow,contextualStoryOptions,CONTEXT_STORY_CHOICES};',c);
const D=c.exports,ids=['chat_topic_me','chat_topic_lira','chat_topic_path','chat_topic_tower','chat_topic_casual','campfire_question'];let count=0;
for(const id of ids){
 const opts=D.storyFollow({id});assert.equal(opts.length,3);assert.equal(opts[0].reply.id,id+'_f1');assert.equal(opts[1].reply.id,id+'_g1');assert.equal(opts[2].reply.id,id+'_f4');assert.deepEqual(Array.from(opts,o=>o.trust),[1,1,0]);
 assert.notEqual(opts[0].label,'Я понимаю. Продолжай.');assert.notEqual(opts[1].label,'Расскажи ещё немного.');
 const visit=o=>{count++;assert(S.recordedPlan(o.reply.id,o.reply.text,'ru',w.TowerboundVoiceManifest,w.TowerboundLiraChatVoiceManifest).length>0,'unvoiced '+o.reply.id);if(o.reply.options)for(const child of o.reply.options)visit(child);else assert.equal(o.reply.end,true);};
 for(const o of opts)visit(o);
}
const screenshot=D.storyFollow({id:'chat_topic_lira'});assert.match(screenshot[0].label,/прошлого/);assert.match(screenshot[0].reply.text,/яблоками и мокрой землёй/);
assert.match(screenshot[1].label,/хочешь теперь/);assert.match(screenshot[1].reply.text,/после Башни/);
assert.equal(D.contextualStoryOptions({id:'lira_chapter_050'}),null,'preserve explicit story paths and legacy generic branches');
assert.equal(D.storyFollow({id:'other'}).length,3);assert.equal(count,42);console.log('PASS 6 contextual dialogue trees, 42 exact voiced reply nodes, receipt IDs, trust and terminal closure.');