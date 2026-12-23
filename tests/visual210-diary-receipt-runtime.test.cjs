'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const file=process.env.TB_DIARY_SOURCE||path.join(process.env.TB_ROOT||process.cwd(),'progression-24.js'),source=fs.readFileSync(file,'utf8');
function boot(){
 const hero={id:'qa',progress:{currentStage:1,highestEver:0},progression:{},silver:900,xp:30},diary=[{id:'first_whisper',stage:1,title:'Голос за спиной'},{id:'the_observer',stage:15,title:'Та, что наблюдает'}],notes=[];let saves=0,renders=0;
 const ctx=vm.createContext({active:()=>hero,prog:c=>c.progression,LIRA_DIARY:diary,save:()=>saves++,render:()=>renders++,toast:m=>notes.push(m)});
 const start=source.indexOf('async function act(a)'),end=source.indexOf('\nfunction inject()',start);assert.ok(start>=0&&end>start);
 vm.runInContext(source.slice(start,end),ctx);
 return {hero,act:ctx.act,notes,counts:()=>({saves,renders})};
}
test('real authored prefixed diary action records exactly one read, with no currency or XP mutation',async()=>{
 const f=boot();await f.act('read-lira-diary:first_whisper');assert.deepEqual(Array.from(f.hero.progression.liraDiaryRead||[]),['first_whisper']);assert.equal(f.hero.silver,900);assert.equal(f.hero.xp,30);
 await f.act('read-lira-diary:first_whisper');assert.deepEqual(Array.from(f.hero.progression.liraDiaryRead),['first_whisper']);assert.match(f.notes.at(-1),/уже прочитана/);
});
test('locked and unknown actual diary entries cannot be read or saved',async()=>{
 const f=boot();await f.act('read-lira-diary:the_observer');assert.equal(f.hero.progression.liraDiaryRead,undefined);assert.deepEqual(f.counts(),{saves:0,renders:0});assert.match(f.notes.at(-1),/пока не открыта/);
 await f.act('read-lira-diary:not-a-real-id');assert.equal(f.hero.progression.liraDiaryRead,undefined);assert.deepEqual(f.counts(),{saves:0,renders:0});
});
