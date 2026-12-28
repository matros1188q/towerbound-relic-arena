'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(process.env.TB_PROGRESS_UI||path.join(__dirname,'..','progression-24.js'),'utf8'),a=src.indexOf('let playClock=null,playPersistAt=0;'),b=src.indexOf('function playTick()',a);assert.ok(a>=0&&b>a);
function fixture({training,hidden,initial=0}){
 let time=10000,practice=training,hero={id:'a',progression:{playSeconds:initial}};const ctx=vm.createContext({window:{TowerboundReworkUI:{isTraining:()=>practice}},document:{hidden},$:()=>({dataset:{screen:'battle'}}),active:()=>hero,state:()=>({activeCharacterId:hero.id}),now:()=>time,prog:c=>c.progression});vm.runInContext(src.slice(a,b)+';globalThis.clock={track:trackPlay,start(c,t){playClock={c,t,eligible:true}},clock:()=>playClock}',ctx);
 ctx.clock.start(hero,1000);return {hero,track:()=>ctx.clock.track(hero),clock:()=>ctx.clock.clock(),setPractice:v=>practice=v};
}
{
 const a=fixture({training:true,hidden:true,initial:50});assert.equal(a.track(),50,'hidden practice must not accrue the stale eligible real clock');assert.equal(a.hero.progression.playSeconds,50);assert.equal(a.clock(),null);
}
{
 const a=fixture({training:false,hidden:true,initial:50});assert.equal(a.track(),59,'normal visibility transition still counts only previous actual foreground time');assert.equal(a.clock(),null);
}
{
 const a=fixture({training:true,hidden:false,initial:50});assert.equal(a.track(),50,'visible practice never changes play time');assert.equal(a.clock(),null);
}
console.log('Play clock practice isolation: hidden and visible practice, normal foreground receipt PASS');
