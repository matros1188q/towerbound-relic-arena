'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'visual210-community.js'),'utf8'),css=fs.readFileSync(path.join(root,'visual210-community.css'),'utf8');
const files=[...new Set([...css.matchAll(/url\('\.\/assets\/ui\/visual210\/community\/([^']+)'\)/g)].map(m=>m[1]))];
assert.equal(files.length,15);for(const f of files)assert.ok(fs.statSync(path.join(root,'assets/ui/visual210/community',f)).size>20,f);
assert.doesNotMatch(css,/tbGlobalBottomNav|soc-primary-nav|tb-sheet-tabs|backdrop-filter|will-change|canvas/);
assert.doesNotMatch(source,/localStorage|indexedDB|TowerboundCloud|\.rpc\(|\.fetch\(|\.click\(|preventDefault|stopPropagation|innerHTML/);
const events={},winEvents={},frames=new Map(),timers=new Map();let seq=0,mut,reduced=false,panel=null,claimedButton=null;
const heading={textContent:'Стражи [TWR]'},hero={dataset:{},querySelector:()=>heading};
const guildHead={dataset:{},querySelector:()=>heading},invalidHeader={dataset:{},querySelector:()=>({textContent:'Нужен игровой аккаунт'})};
const awards=['Чемпион сезона · сезон 4 · #1','Легенда сезона · сезон 3 · #3','Почётный герой сезона · сезон 2 · #7','Неизвестно #100'].map(textContent=>({dataset:{},textContent}));
const fakePanel={dataset:{tab:'guild'},contains:n=>n===fakePanel,querySelectorAll:s=>s.includes('tbg-head')?[hero,guildHead,invalidHeader]:s.includes('soc-season-awards')?awards:[],querySelector:s=>s.startsWith('button')?claimedButton:null};
const doc={body:{},querySelector:()=>panel,hidden:false,addEventListener(n,f,capture){events[n]=f;if(n==='click')assert.equal(capture,true)}};
const ctx={document:doc,window:null,MutationObserver:class{constructor(cb){mut=cb}observe(target,opts){assert.equal(opts.childList,true);assert.equal(opts.attributes,undefined)}},addEventListener(n,f){winEvents[n]=f},requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:id=>frames.delete(id),setTimeout:f=>{timers.set(++seq,f);return seq},clearTimeout:id=>timers.delete(id),matchMedia:()=>({matches:reduced})};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);
function update(){mut([{target:panel,addedNodes:[]}])}
function frame(){const callbacks=[...frames.values()];frames.clear();callbacks.forEach(f=>f())}
function timer(){const callbacks=[...timers.values()];timers.clear();callbacks.forEach(f=>f())}
panel=fakePanel;update();assert.match(hero.dataset.v210Heraldry,/^[0-3]$/);assert.equal(hero.dataset.v210Heraldry,guildHead.dataset.v210Heraldry);assert.equal(invalidHeader.dataset.v210Heraldry,undefined);
const first=hero.dataset.v210Heraldry;update();assert.equal(hero.dataset.v210Heraldry,first);heading.textContent='Другая гильдия [TWR]';update();assert.equal(hero.dataset.v210Heraldry,first);
panel.dataset.tab='leaderboard';update();assert.deepEqual(awards.map(a=>a.dataset.v210Medal),['1','3','honor',undefined]);
panel.dataset.tab='pass';
const oldCard={dataset:{},classList:{contains:()=>false}},newCard={dataset:{},isConnected:true,classList:{contains:s=>s==='is-claimed'}};
const oldButton={dataset:{eg:'claim-free',level:'5'},disabled:false,closest:()=>oldCard};
const newButton={dataset:{eg:'claim-free',level:'5'},disabled:true,closest:()=>newCard};
const click=()=>events.click({target:{closest:()=>oldButton}});
const inspect=()=>ctx.TowerboundVisual210Community.inspect();
claimedButton=oldButton;click();frame();assert.equal(inspect().played,0,'failed claim no visual effect');
claimedButton=newButton;oldButton.disabled=true;click();frame();assert.equal(inspect().played,0,'disabled button no effect');
oldButton.disabled=false;click();winEvents['towerbound-auth-change']();frame();assert.equal(inspect().played,0,'auth change cancels');
click();panel.dataset.tab='guild';frame();assert.equal(inspect().played,0,'leaving pass cancels');
panel.dataset.tab='pass';click();frame();assert.equal(inspect().played,1);assert.equal(newCard.dataset.v210SealOpen,'1');timer();assert.equal(newCard.dataset.v210SealOpen,undefined);
reduced=true;click();frame();assert.equal(inspect().played,2);assert.equal(newCard.dataset.v210SealOpen,undefined,'reduced-motion receipt no motion');
reduced=false;click();frame();assert.equal(newCard.dataset.v210SealOpen,'1');doc.hidden=true;events.visibilitychange();assert.equal(newCard.dataset.v210SealOpen,undefined);
assert.equal(timers.size,0);assert.equal(frames.size,0);
console.log('Visual210 community: 15 original SVGs, deterministic guild tag, claimed season rank only, real accepted pass receipt, disabled/failure/route/auth/reduced-motion controls, no save/cloud actions.');
