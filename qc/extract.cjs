const fs=require('node:fs');const vm=require('node:vm');const crypto=require('node:crypto');
const src=fs.readFileSync('../tb-voice-fix/lira-companion.js','utf8');
const c={};vm.createContext(c);const data={lastStage:12,deathCount:2,topicN:0,history:[],chat:[],seen:[],pendingStory:[],chatMemory:{notes:[],facts:{}},relationship:{}};
Object.assign(c,{data,console,window:{TowerboundLiraName:{state:()=>({n:0,done:false,gated:false})}},document:{querySelector:()=>null},inspect:()=>({character:{currentStage:1}}),clearDetachedOverlay(){},stateFor(){},syncRouteReceipts(){},overlay:null,lines:[],allStoryLines:()=>[],show(line){c.manual=line},markShown(){},save(){},updateBadge(){}});
let chunks=[src.slice(src.indexOf('function journalLine()'),src.indexOf('function canShow()')),src.slice(src.indexOf('const TAILS='),src.indexOf('function show(line)')),src.slice(src.indexOf('function showManual()'),src.indexOf('function process()'))];
vm.runInContext(chunks.join('\n')+'\nglobalThis.exported={journalLine,campfireLine,conflictLine,plainOptions,storyFollow,nameTopic,tailOf,TAILS,NAMETOPICS,FILLTOPICS,FOL,showManual};',c);const x=c.exported;
const words=new Map();const key=t=>'chat-'+crypto.createHash('sha256').update(t).digest('hex').slice(0,20);
function add(t,group,source){if(!t||!t.trim())return;const old=words.get(t);if(old){old.groups.push(group);return;}words.set(t,{id:key(t),text:t,groups:[group],source});}
function visit(line,group,removeTail=''){if(!line)return;if(line.text){let t=line.text;if(removeTail&&t.endsWith(' '+removeTail))t=t.slice(0,-removeTail.length-1);add(t,group,line.id||'');}for(const o of line.options||[])visit(o.reply,group,removeTail)}
x.showManual();for(const o of c.manual.options||[])if(!o.reply.id.startsWith('shared_memory'))visit(o.reply,'manual');add(c.manual.text,'manual','manual-greeting');visit(x.campfireLine(),'campfire');visit(x.conflictLine(),'reconcile');const journal=x.journalLine();for(const o of journal.options)visit(o.reply,'journal-static');
// Add the alternate journal's most-important response using a dummy history row (not spoken).
data.history=[{type:'choice',detail:'dummy',stage:1}];for(const o of x.journalLine().options)visit(o.reply,'journal-static');data.history=[];
const tail='Вперёд — Башня ждёт.';for(const o of x.storyFollow({id:'branch'}))visit(o.reply,'story-follow-full');
for(const o of x.plainOptions({id:'branch',event:'story'}))visit(o.reply,'plain-segment',tail);for(const v of Object.values(x.TAILS))add(v,'tail','TAILS');add('Иди дальше, я рядом.','tail','TAILS-default');
for(const t of [...x.NAMETOPICS,...x.FILLTOPICS]){for(const o of t.o)add(o[1],'name-topic','NAMETOPICS/FILLTOPICS');add(t.h,'name-hint','NAMETOPICS/FILLTOPICS')};for(const g of x.FOL)for(const f of g)add(f[1],'name-follow','FOL');add('Кстати, оставшиеся буквы — только после 250 этажей, 70 уровня и 100 этажа Бесконечной башни.','name-gate','nameTopic');
add('Сначала создай героя и выбери его. Я буду рядом, когда ты войдёшь в Башню.','manual','no-hero');
const catalog=[...words.values()];fs.writeFileSync('catalog.json',JSON.stringify(catalog,null,2));console.log('catalogue',catalog.length,Object.fromEntries([...new Set(catalog.flatMap(x=>x.groups))].map(g=>[g,catalog.filter(x=>x.groups.includes(g)).length])));
