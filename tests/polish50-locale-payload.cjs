'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const BASE='1bc43bc3db0b21b11c24ee5218944c4ad6e49f6b',old=p=>execFileSync('git',['show',BASE+':'+p],{encoding:'utf8',maxBuffer:4*1024*1024}),current=p=>fs.readFileSync(p,'utf8');
const readPairs=p=>[JSON.parse(old(p)),JSON.parse(current(p))];
const leaves=[];function compare(a,b,path,file){if(a===b)return;if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){assert.deepEqual(Object.keys(a),Object.keys(b),file+' structure '+path);for(const k of Object.keys(a))compare(a[k],b[k],path+'.'+k,file);return;}assert.equal(typeof a,'string',file+' nontext old '+path);assert.equal(typeof b,'string',file+' nontext new '+path);assert(/\.(description|text)$/.test(path),file+' unauthorized leaf '+path);leaves.push([file,path]);}
for(const file of ['configs/balance/bundle.json','configs/balance/equipment.json','configs/balance/lore.json','configs/talents_tree.json']){const [a,b]=readPairs(file);compare(a,b,'',file);}
const bundle=JSON.parse(current('configs/balance/bundle.json')).configs;
assert.deepEqual(bundle.equipment,JSON.parse(current('configs/balance/equipment.json')));
assert.deepEqual(bundle.lore,JSON.parse(current('configs/balance/lore.json')));
const dictionary={};const w={TowerboundLocale:{register:(keys,map)=>Object.assign(dictionary,map),registerPatterns:()=>{}}};
vm.runInNewContext(current('locale-canon.js'),{window:w});
const talents=JSON.parse(current('configs/talents_tree.json')).nodes,names=new Set(talents.map(n=>n.name));
assert.equal(names.size,447);assert.equal(talents.length,490);
for(const n of talents){assert(dictionary[n.name]&&!/[А-Яа-яЁё]/.test(dictionary[n.name]),n.id+' English display title');assert(dictionary[n.description],n.id+' English description');}
const cards=require('../aaa-card-locale-en.js'),beforeCards=JSON.parse(old('aaa-card-locale-en.js').split('const cards = ')[1].split('};')[0]+'}');
assert.deepEqual(Object.keys(cards),Object.keys(beforeCards));assert.equal(Object.keys(cards).length,623);
let changed=0;for(const id of Object.keys(cards)){assert.equal(cards[id].name,beforeCards[id].name);if(JSON.stringify(cards[id])!==JSON.stringify(beforeCards[id]))changed++;}
assert.equal(changed,24);
const unchanged=['aaa-character-voice.js','aaa-lira-gameplay-voice.js','aaa-speech.js','character-voice-manifest.js','lira-chat-voice-manifest.js','lira-companion.js','lira-live-portrait.js','lira-voice-manifest.js'];
for(const p of unchanged)assert.equal(current(p),old(p),p+' exact byte equality');
const assetsTree=ref=>execFileSync('git',['rev-parse',ref+':assets'],{encoding:'utf8'}).trim();assert.equal(assetsTree('HEAD'),assetsTree(BASE),'all assets incl recorded voice unchanged');
const scenario=(source,lang,n,progress,tower)=>{let stored={n,gold:false,paid:n*50},writes=0;const win={TowerboundLocale:{getLanguage:()=>lang,text:s=>lang==='en'?dictionary[s]||s:s},TowerboundReworkUI:{liraNameHero:()=> 'synthetic',liraNameGet:()=>({...stored}),liraNameSet:v=>{stored={...v};writes++;return true},progress:()=>progress},TowerboundEndgame:{getTowerRecord:()=>tower}};const document={documentElement:{classList:{toggle(){}}},querySelectorAll:()=>[],addEventListener(){}};vm.runInNewContext(source,{window:win,document,setInterval(){}});const api=win.TowerboundLiraName,state=JSON.parse(JSON.stringify(api.state())),panel=api.panel(),conceal=api.conceal('Мирель and Mirel'),goals=JSON.parse(JSON.stringify(api.goals().map(({v,m})=>({v,m})))),before=writes;const grant=JSON.parse(JSON.stringify(api.grant()));return{state,panel,conceal,goals,grant,writes,before,stored};};
const original=old('lira-name.js'),updated=current('lira-name.js');
for(const n of [0,3,5,6])for(const scenarioState of [{p:{level:1,highest:1},tower:0},{p:{level:70,highest:250},tower:100},{p:{level:69,highest:250},tower:100},{p:{level:70,highest:249},tower:100},{p:{level:70,highest:250},tower:99}])for(const lang of ['ru','en']){
 const a=scenario(original,lang,n,scenarioState.p,scenarioState.tower),b=scenario(updated,lang,n,scenarioState.p,scenarioState.tower);
 for(const key of ['state','conceal','goals','grant','writes','before','stored'])assert.deepEqual(a[key],b[key],key+' exact reveal/grant/condition');
 if(n<6){assert(!/МИРЕЛЬ|Mirel/i.test(b.panel),'hidden true name');assert(!/мирель|mirel/i.test(b.conceal));}
 else assert(/МИРЕЛЬ/.test(b.panel));
 if(lang==='en')assert(b.panel.includes('LIRA’S TRUE NAME'));
}

function deckModule(source,lang){const win={localStorage:{getItem:k=>k==='tb-language-v1'?lang:null}};const context=vm.createContext({window:win});for(const path of ['locale-core.js','locale-flow.js','locale-canon.js','locale-social.js'])vm.runInContext(current(path),context);vm.runInContext(source,context);return win.TowerboundDeckSynergy;}
const oldDeck=deckModule(old('deck-synergy.js'),'ru'),newRU=deckModule(current('deck-synergy.js'),'ru'),newEN=deckModule(current('deck-synergy.js'),'en'),effects={bleed:{bleed:1},poison:{poison:1},burn:{burn:1},block:{block:1},draw:{draw:1},energy:{energy:1},combo:{nextAttackDamage:1},weak:{weak:1},vulnerable:{vulnerable:1},heal:{heal:1}};
for(const tag of newRU.TAGS){for(const [count,tier] of [[1,0],[tag.thresholds[0],1],[tag.thresholds[1],2]]){const cards=Array.from({length:count},(_,i)=>({id:tag.id+'-'+i,type:'skill',effects:{...effects[tag.id]}})),character={deck:cards};const a=oldDeck.evaluateDeck(character).tags[tag.id],b=newRU.evaluateDeck(character).tags[tag.id];for(const k of ['count','tier','thresholds','icon'])assert.equal(JSON.stringify(a[k]),JSON.stringify(b[k]));assert.equal(b.tier,tier);assert.equal(b.hint,tag.hint(tier===0?1:tier));const summary=newRU.summary(character).find(x=>x.id===tag.id),ruHtml=newRU.summaryHtml(character),enHtml=newEN.summaryHtml(character);assert.equal(summary.tier,tier);assert(ruHtml.includes(b.hint));assert.equal(ruHtml.includes('Следующий бонус: '),tier===0);assert.equal(enHtml.includes('Upcoming bonus: '),tier===0);assert(!/[А-Яа-яЁё]/.test(enHtml),'English tier label '+tag.id+' '+tier+' '+enHtml);const effectA={...effects[tag.id],damage:5},effectB={...effectA};const resultA=oldDeck.applyCardBonuses(character,{type:'attack'},effectA),resultB=newRU.applyCardBonuses(character,{type:'attack'},effectB);assert.equal(JSON.stringify(effectA),JSON.stringify(effectB),'No mechanic effect change '+tag.id);assert.equal(resultA.length,resultB.length);}}
assert.equal(newRU.TAGS.length,10);
console.log('PASS 10 tags × 3 tiers: actual count/threshold/effects frozen, upcoming tier1 copy in RU/EN');
console.log('PASS locale text payloads: '+leaves.length+' string-only leaves, 490 talents/447 titles, 623 cards/24 descriptions, same assets/spoken manifests and 40 name-gate scenarios');
