"use strict";
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const files=['collections','profile-social','final-polish'];
for(const name of files){
 const js=fs.readFileSync(path.join(root,'visual210-'+name+'.js'),'utf8'),css=fs.readFileSync(path.join(root,'visual210-'+name+'.css'),'utf8');new vm.Script(js);
 assert.doesNotMatch(js,/localStorage|indexedDB|\.rpc\(|\.fetch\(|\.click\(|preventDefault|stopPropagation|innerHTML|saveSettings\(/);
 assert.doesNotMatch(css,/tbGlobalBottomNav|\.tb-bottom-nav|\.tb-sheet-tabs|backdrop-filter|will-change/);
 for(const [,asset] of css.matchAll(/url\(["'](\.\/assets\/ui\/visual210\/[^"']+)["']\)/g))assert.ok(fs.statSync(path.join(root,asset)).size>40,asset);
}
const before={activeCharacterId:'a',characters:[{id:'a',level:100}],account:{settings:{disable_particles:false}}};const state=JSON.stringify(before);
const prestige={dataset:{},querySelector:()=>({textContent:'Престиж'})};
const unrelated={dataset:{},querySelector:()=>({textContent:'Прочее'})};
const card={dataset:{discoveryKind:'cards'},querySelector:()=>({getAttribute:()=>'/assets/cards/example.webp'})};
const gear={dataset:{discoveryKind:'equipment'},querySelector:()=>({getAttribute:()=>'/assets/item-art/test.webp'})};
const panel={hidden:false,querySelectorAll:s=>s.includes('feature')?[prestige,unrelated]:[card,gear],contains:()=>true};
function task(label,description){return {dataset:{},style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},querySelector(s){return s.includes('span')?{firstChild:{textContent:label}}:{textContent:description}}}}
const tasks=['Ассасин','Епископ','Драконорождённый','Разрушитель','Элементалист','Дуэлянт','Шаман'].map(n=>task(n,'Победи 12 противников'));const fake=task('Ассасин','Привет');const guild={dataset:{tab:'guild'},querySelectorAll:()=>[...tasks,fake],contains:()=>true};
const body={classList:{toggle(k,v){this[k]=v},contains(k){return this[k]}}};
const toast={dataset:{},textContent:'Не удалось сохранить'};
let queued=[],observer=[];
const doc={body,querySelector:s=>s==='#tbProgressionOverlay'?panel:s==='#socPanel'?guild:s.includes('toast')?toast:null,querySelectorAll:()=>[],addEventListener(){}};
const ctx={document:doc,TowerboundRework:{state:before,balance:{xp_curve:{max_level:100}}},window:null,addEventListener(){},requestAnimationFrame:cb=>(queued.push(cb),queued.length),MutationObserver:class{constructor(f){observer.push(f)}observe(){}}};ctx.window=ctx;vm.createContext(ctx);
for(const n of files)vm.runInContext(fs.readFileSync(path.join(root,'visual210-'+n+'.js'),'utf8'),ctx);
assert.equal(prestige.dataset.v210MaxLevel,'true');assert.equal(unrelated.dataset.v210MaxLevel,undefined);assert.equal(card.dataset.v210Kind,'cards');assert.equal(gear.dataset.v210Kind,undefined);
assert.deepEqual(tasks.map(t=>t.dataset.v210Task),['sword','heal','crest-dragonkin','crest-destroyer','element','crest-duelist','shaman']);assert.equal(fake.dataset.v210Task,undefined);
assert.equal(toast.dataset.v210Message,'error');assert.equal(body.classList.contains('tbv2199-low'),false);assert.equal(JSON.stringify(before),state);
before.characters[0].level=99;observer[0]([{target:panel,addedNodes:[]}]);assert.equal(prestige.dataset.v210MaxLevel,undefined);
console.log('P4 collections/social/polish isolated contracts pass: real class task match, level cap, discovery kind, actual toast, preserved state, no protected nav CSS, valid local assets.');
