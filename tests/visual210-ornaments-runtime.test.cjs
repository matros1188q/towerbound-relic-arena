'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'visual210-ornaments.js'),'utf8'),css=fs.readFileSync(path.join(root,'visual210-ornaments.css'),'utf8');
// Current art shares the same actual seven class crests across stats and combat.
const files=[...new Set([...css.matchAll(/url\(['"](\.\/assets\/[^'"]+)['"]\)/g)].map(m=>m[1]))];assert.equal(files.length,23);
for(const f of files)assert.ok(fs.statSync(path.join(root,f)).size>20,f);
for(const id of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){const crest='./assets/ui/visual210/creation/crest-'+id+'.webp';assert.ok(files.includes(crest),id+' crest exists');assert.equal(css.split(crest).length-1,2,id+' shared actual crest used on stats and resource');}
assert.doesNotMatch(css,/tbGlobalBottomNav|\.tb-bottom-nav|\.tb-sheet-tabs|backdrop-filter|@keyframes|will-change/);
assert.doesNotMatch(source,/localStorage|indexedDB|TowerboundCloud|\.rpc\(|\.fetch\(|\.click\(|preventDefault|stopPropagation|innerHTML|setTimeout|requestAnimationFrame|getBoundingClientRect/);
let observe;
const classes={assassin:'🩸 Комбо: 1/3',bishop:'✝️ Вера: 2/5',dragonkin:'🐉 Стихия: Лёд',destroyer:'🔥 Ярость: 1/10',elemental:'🔮 Магия: 1/10',duelist:'⚡ Заряды: 1/5',shaman:'🌿 Тотемы: 1/3'};
const selectorSet=new Set(['.tb-hs-block','#classResourceDisplay','.tb-energy-orb','.new-hero-resource-text']);
function node(kind,scope,text=''){
 return {dataset:{},nodeType:1,textContent:text,scope,kind,matches(s){return s.split(',').includes(kind)},closest(s){return s.includes('data-screen="'+scope+'"')?this:null},querySelector(s){return {textContent:text}},querySelectorAll(){return []}};
}
const fakeDoc={body:{},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};
const engine={state:{activeCharacterId:'a',characters:[{id:'a',classId:'assassin'},{id:'b',classId:'bishop'}]}};
const ctx={document:fakeDoc,TowerboundRework:engine,window:null,MutationObserver:class{constructor(cb){observe=cb}observe(t,opts){assert.equal(opts.childList,true);assert.equal(opts.attributes,undefined)}}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);
const update=(...nodes)=>observe([{addedNodes:nodes}]);
for(const [id,label] of Object.entries(classes)){
 engine.state.characters[0].classId=id;
 const w=node('.tb-hs-block','profile'),r=node('#classResourceDisplay','battle',label),visible=node('.new-hero-resource-text','battle',label);
 const before=JSON.stringify(engine.state);update(w,r,visible);
 assert.equal(w.dataset.v210Watermark,id);assert.equal(r.dataset.v210Resource,id);assert.equal(visible.dataset.v210Resource,id);
 assert.equal(r.textContent,label);assert.equal(JSON.stringify(engine.state),before,'no game state mutation');
}
const unknown=node('#classResourceDisplay','battle','???');update(unknown);assert.equal(unknown.dataset.v210Resource,undefined);
const energy=node('.tb-energy-orb','battle','ЭНЕРГИЯ'),raid=node('.tb-energy-orb','battle','КАРТЫ');update(energy,raid);
assert.equal(energy.dataset.v210Energy,'true');assert.equal(raid.dataset.v210Energy,undefined,'guild raid card count is not energy');
const wrong=node('.tb-hs-block','battle'),notBattle=node('#classResourceDisplay','profile','Комбо: 1/3'),unrelated=node('.tb-card','battle');update(wrong,notBattle,unrelated);
assert.equal(Object.keys(wrong.dataset).length,0);assert.equal(Object.keys(notBattle.dataset).length,0);assert.equal(Object.keys(unrelated.dataset).length,0);
engine.state.activeCharacterId='b';const bishop=node('.tb-hs-block','profile');update(bishop);assert.equal(bishop.dataset.v210Watermark,'bishop');
engine.state.activeCharacterId='unknown';const absent=node('.tb-hs-block','profile');update(absent);assert.equal(absent.dataset.v210Watermark,undefined);
console.log('Visual210 ornaments: 23 referenced local art files (shared real class crests), all seven actual class/resource mappings, no fake energy for raid, no layout reads, no protected navigation or state writes; all pass.');
