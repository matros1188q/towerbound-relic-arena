const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),S=require(path.join(root,'aaa-speech.js'));
const w={};vm.runInNewContext(fs.readFileSync(path.join(root,'lira-chat-voice-manifest.js'),'utf8'),{window:w});const manifest=w.TowerboundLiraChatVoiceManifest;
const src=fs.readFileSync(path.join(root,'lira-companion.js'),'utf8');
const data={topicN:0};let state={n:0,done:false,gated:false};
const c={data,window:{TowerboundLiraName:{state:()=>state}}};vm.createContext(c);
vm.runInContext(src.slice(src.indexOf('const TAILS='),src.indexOf('function liraSpokenText'))+'\nglobalThis.exports={TAILS,plainOptions,nameTopic,storyFollow};',c);
const x=c.exports,variants=new Set();
function visit(l){if(l.text)variants.add(l.text);for(const o of l.options||[])visit(o.reply)}
for(const event of [...Object.keys(x.TAILS),'unknown']){let line={id:'branch',event};for(const o of x.plainOptions(line))visit(o.reply);const t=x.TAILS[event]||'Иди дальше, я рядом.';for(let n=0;n<6;n++){state={n,done:false,gated:false};for(const o of x.nameTopic('branch',t))visit(o.reply)}for(let i=0;i<3;i++){data.topicN=i;state={n:0,done:true,gated:false};for(const o of x.nameTopic('branch',t))visit(o.reply);data.topicN=i;state={n:0,done:false,gated:true};for(const o of x.nameTopic('branch',t))visit(o.reply)}}
for(const o of x.storyFollow({id:'branch'}))visit(o.reply);
let covered=0,missing=[],maxParts=0;
for(const text of variants){const plan=S.recordedPlan('branch',text,'ru',null,manifest);if(!plan.length){missing.push(text);continue}const parts=plan.map(p=>{const key=p.split('/').at(-1).split('?')[0];return Object.values(manifest.lines).find(e=>e.file===key)?.text});if(parts.join(' ')!==text)throw new Error('inexact: '+text);covered++;maxParts=Math.max(maxParts,plan.length);}
console.log(JSON.stringify({total:variants.size,covered,missing:missing.length,maxParts,examples:missing.slice(0,5)},null,2));
if(variants.size!==1454||covered!==1454)throw new Error('ordinary Lira dialogue coverage regressed');
if(process.env.REQUIRE_FULL==='1'&&missing.length)process.exit(1);
