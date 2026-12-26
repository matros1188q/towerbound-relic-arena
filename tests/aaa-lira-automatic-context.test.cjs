'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),source=read('lira-companion.js'),w={};
vm.runInNewContext(read('lira-voice-manifest.js'),{window:w});vm.runInNewContext(read('lira-chat-voice-manifest.js'),{window:w});
const S=require('../aaa-speech.js'),c={data:{fbN:0,topicN:0},window:{TowerboundLiraName:{state:()=>c.state}}};vm.createContext(c);
vm.runInContext(source.slice(source.indexOf('const TAILS='),source.indexOf('function liraSpokenText'))+'\nglobalThis.exports={fallbackOptions,plainOptions,nameTopic,CONTEXT_AUTO_CHOICES,CONTEXT_INITIATIVE_CHOICES,contextualStoryOptions,NAME_FOLLOW_LABELS,NAMETOPICS,FILLTOPICS};',c);
let D=c.exports,input=[...Object.keys(D.CONTEXT_AUTO_CHOICES).map(id=>({id,event:'battle'})),...Object.keys(D.CONTEXT_INITIATIVE_CHOICES).map((text,i)=>({id:'idle_initiative_'+i,text,event:'idle'}))],scenarios=0,replies=0;
assert.equal(Object.keys(D.CONTEXT_AUTO_CHOICES).length,66);assert.equal(Object.keys(D.CONTEXT_INITIATIVE_CHOICES).length,20);assert.equal(Object.keys(D.NAME_FOLLOW_LABELS).length,27);
for(const line of input)for(const fbN of [0,3])for(const st of [{n:0,done:false,gated:false},{n:4,done:false,gated:true},{n:0,done:true,gated:false}]){
 c.state=st;c.data={fbN,topicN:2};const got=D.fallbackOptions(line),next={...c.data},menu=got[2];scenarios++;
 assert.equal(got.length,3);assert.equal(menu.trust,0);assert(menu.topicMenu&&menu.topicMenu.options.length===3);
 assert(!menu.reply&&!menu.promise&&!menu.bond&&!menu.letter);assert.equal(next.fbN,fbN+1);
 c.data={fbN:fbN+1,topicN:2};const expected=(fbN+1)%4===0?D.plainOptions(line):D.nameTopic(line.id,'Иди, бой сам себя не выиграет.');
 assert.deepEqual(JSON.parse(JSON.stringify(menu.topicMenu.options)),JSON.parse(JSON.stringify(expected)),'original submenu receipt, trust and letters changed for '+line.id);
 assert.deepEqual(next,{...c.data},'fallback counters changed');
 for(const o of got.slice(0,2)){replies++;assert(o.reply.end&&!o.reply.letter);assert(S.recordedPlan(o.reply.id,o.reply.text,'ru',w.TowerboundVoiceManifest,w.TowerboundLiraChatVoiceManifest).length>0,'unvoiced context '+line.id);}
 assert(S.recordedPlan(line.id+'_topic_prompt',menu.topicMenu.text,'ru',w.TowerboundVoiceManifest,w.TowerboundLiraChatVoiceManifest).length>0);
}
assert.equal(D.contextualStoryOptions({id:'__proto__'}),null);
for(const t of [...D.NAMETOPICS,...D.FILLTOPICS])for(const o of t.o){const a=D.NAME_FOLLOW_LABELS[o[0]];assert(a&&a.length===2&&a[0]!==a[1]);}
// In the actual click handler, the transition returns before the existing receipt or
// trust mutation; it reuses the same line object/id and only overrides display/audio.
const nav=source.indexOf('if(option.topicMenu){'),choice=source.indexOf('const choiceKey=',nav);assert(nav>0&&choice>nav);
const handler=source.slice(nav,source.indexOf('if(option.close)',nav));assert.match(handler,/show\(\{\.\.\.line,text:m\.text,mood:m\.mood,options:m\.options,voiceId:/);assert(!/data\.trust|choiceReceipts|\.grant\(/.test(handler));
assert.match(source,/line\.mood,line\.voiceId\|\|line\.id,window\.TowerboundLocale/);
assert.equal(scenarios,516);assert.equal(replies,1032);console.log('PASS 86 contextual automatic prompts, 516 selection and name-gate scenarios, 1,032 exact voiced answers, original receipts/counters/letter grants retained.');
