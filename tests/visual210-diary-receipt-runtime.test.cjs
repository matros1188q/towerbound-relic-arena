'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const file=process.env.TB_DIARY_SOURCE||path.join(process.env.TB_ROOT||process.cwd(),'progression-24.js'),source=fs.readFileSync(file,'utf8');
function boot(){
 const hero={id:'qa',progress:{currentStage:1,highestEver:0},progression:{},silver:900,xp:30,level:10,classId:'assassin',name:'QA',deck:[],bag:[]},other={id:'other',progress:{currentStage:250,highestEver:250},progression:{},silver:400,xp:14},notes=[],writes=[];
 const engine={state:{activeCharacterId:hero.id,characters:[hero,other],account:{diamonds:0}},requiredXp:()=>100,balance:{xp_curve:{max_level:100}}};
 const ctx=vm.createContext({window:{TowerboundDialog:{toast:m=>notes.push(m)}},document:{querySelector:()=>null},localStorage:{setItem:(k,v)=>writes.push({key:k,value:JSON.parse(v)})},__engine:engine});
 // Keep actual production lexical scopes, including the entire render() body
 // and the actual act() handler. Do NOT inject or extract the catalog. The
 // catalog used to be render-local, which made act() throw ReferenceError.
 // No mounted overlay is required: production render() returns with overlay=null.
 const end=source.indexOf('\nfunction inject()');assert.ok(end>0);const prefix=source.slice(0,end);
 // Invoke the complete native lore renderer, not its old render-local closure.
 vm.runInContext(prefix+'\nengine=__engine;window.__qa={act,markup:()=>{overlay={innerHTML:"",querySelector:()=>null};mode="meta";currentTab="lore";lorePage="diary";loreList=true;render();const html=overlay.innerHTML;overlay=null;return html;},catalog:()=>typeof LIRA_DIARY==="undefined"?null:LIRA_DIARY.map(x=>({id:x.id,stage:x.stage,title:x.title}))};})();',ctx);
 return {hero,other,engine,act:ctx.window.__qa.act,markup:ctx.window.__qa.markup,catalog:ctx.window.__qa.catalog,notes,writes};
}
test('actual production shared catalog is in the action lexical scope, and matches the native renderer',()=>{
 const f=boot(),catalog=f.catalog();assert.ok(catalog,'catalog is not in the production action scope');assert.equal(catalog.length,11);assert.equal(new Set(catalog.map(x=>x.id)).size,11);assert.equal(catalog[0].id,'first_whisper');assert.equal(catalog.at(-1).stage,250);
 const dto=f.markup(f.hero);assert.match(dto,/read-lira-diary:first_whisper/);assert.match(dto,/Голос за спиной/);assert.doesNotMatch(dto,/read-lira-diary:the_observer/);
});
test('real prefixed diary action saves exactly one authored read, no currency/XP or other hero mutation',async()=>{
 const f=boot(),otherBefore=JSON.stringify(f.other);await f.act('read-lira-diary:first_whisper');assert.deepEqual(Array.from(f.hero.progression.liraDiaryRead||[]),['first_whisper']);assert.equal(f.hero.silver,900);assert.equal(f.hero.xp,30);assert.equal(JSON.stringify(f.other),otherBefore);
 assert.equal(f.writes.length,1);assert.deepEqual(f.writes[0].value.characters[0].progression.liraDiaryRead,['first_whisper']);assert.match(f.markup(f.hero),/Запись сохранена/);assert.doesNotMatch(f.markup(f.hero),/read-lira-diary:first_whisper/);
 await f.act('read-lira-diary:first_whisper');assert.deepEqual(Array.from(f.hero.progression.liraDiaryRead),['first_whisper']);assert.match(f.notes.at(-1),/уже прочитана/);assert.equal(f.writes.length,1,'already-read request is a no-op, not an extra cloud save');
});
test('locked/unknown entry rejected without save; real floor unlock then correct next ordering',async()=>{
 const f=boot();await f.act('read-lira-diary:the_observer');assert.equal(f.hero.progression.liraDiaryRead,undefined);assert.equal(f.writes.length,0);assert.match(f.notes.at(-1),/пока не открыта/);
 await f.act('read-lira-diary:not-a-real-id');assert.equal(f.hero.progression.liraDiaryRead,undefined);assert.equal(f.writes.length,0);
 await f.act('read-lira-diary:first_whisper');f.hero.progress.currentStage=15;const dto=f.markup(f.hero);assert.ok(dto.indexOf('Та, что наблюдает')<dto.indexOf('Голос за спиной'),'actual unread entry ordered first');await f.act('read-lira-diary:the_observer');assert.deepEqual(Array.from(f.hero.progression.liraDiaryRead),['first_whisper','the_observer']);
});

test('locked diary read does not initialize progression for a hero without it',async()=>{const f=boot();delete f.hero.progression;await f.act('read-lira-diary:the_observer');assert.equal(f.hero.progression,undefined);assert.equal(f.writes.length,0);});
