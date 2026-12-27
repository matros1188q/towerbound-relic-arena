'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.env.TB_210_ROOT||path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'visual210-foundation.js'),'utf8');
const css=fs.readFileSync(path.join(root,'visual210-foundation.css'),'utf8');
const urls=[...css.matchAll(/url\("([^"]+)"\)/g)].map(m=>m[1]);
assert.equal(new Set(urls).size,27,'all original foundation art used');
for(const u of new Set(urls))assert.ok(fs.existsSync(path.join(root,u)),u);
assert.ok(!/#[^\n{]*tbGlobalBottomNav[^\n{]*\{/.test(css),'no bottom dock selector');
assert.ok(!/\.tb-sheet-tabs[^\n{]*\{/.test(css),'no upper hero tabs selector');
assert.ok(/pointer-events:none!important/.test(css)&&/prefers-reduced-motion:reduce/.test(css));
assert.ok(!/@keyframes[^}]+\{[^}]*\b(?:height|width|top|left|filter):/.test(css),'only compositor transitions');
function makeNode(name,excluded=false){
 const attrs=new Map(),ev={};return {name,nodeType:1,isConnected:true,dataset:{},hidden:false,attrs,ev,
 setAttribute(k,v){attrs.set(k,String(v));},getAttribute(k){return attrs.get(k)||null;},hasAttribute(k){return attrs.has(k);},
 closest(s){return excluded&&s.includes('#tbGlobalBottomNav')?this:null;},
 matches(s){return s===' .unused'?false:(s.includes('data-v210-light')&&attrs.has('data-v210-light'))||(s.includes('data-v210-veiling')&&attrs.has('data-v210-veiling'));},
 querySelector(){return null;},querySelectorAll(){return[]},addEventListener(n,f){ev[n]=f;},remove(){this.isConnected=false},textContent:'Пока нет предметов'};
}
const gear=makeNode('gear'),heading=makeNode('heading'),btn=makeNode('equip-best'),empty=makeNode('empty'),nav=makeNode('excluded',true);
let routeTab='gear',screen='profile',soc=null,observer,rafQueue=new Map(),timerQueue=new Map(),seq=0,now=0,docEvents={},winEvents={},mediaEvent;
const rootNode=makeNode('root');rootNode.dataset.screen=screen;
rootNode.querySelector=s=>{
 if(s.includes('.tb-forge-dialog')||s.includes('.tb-activity-screen'))return null;
 if(s.includes('.tb-sheet-subnav'))return{dataset:{tab:routeTab}};
 return null;
};
rootNode.querySelectorAll=s=>{
 if(s.includes('.tb-equipment-heading h2'))return [heading,nav];
 if(s.includes('.tb-equipment-heading,'))return [gear,nav];
 if(s.includes('data-action="equip-best"'))return [btn,nav];
 if(s.includes('.tb-inv-empty'))return [empty,nav];
 return[];
};
const activeNodes=[],body=makeNode('body');body.appendChild=n=>{activeNodes.push(n);n.isConnected=true;};
const h=makeNode('html');h.classList={add(s){this.added=s}};
const doc={body,documentElement:h,readyState:'complete',hidden:false,querySelector:s=>{
 if(s==='#tbRpg .tb-v2')return rootNode;
 if(s==='#socPanel[data-tab]')return soc;
 return null;
},createElement:()=>makeNode('layer'),addEventListener(n,f){docEvents[n]=f;}};
const media={matches:false,addEventListener(n,f){mediaEvent=f;}};
const ctx={window:null,document:doc,MutationObserver:class{constructor(cb){observer=cb;}observe(){}},requestAnimationFrame:f=>{rafQueue.set(++seq,f);return seq;},cancelAnimationFrame:id=>rafQueue.delete(id),setTimeout:(f,ms)=>{timerQueue.set(++seq,{f,ms});return seq;},clearTimeout:id=>timerQueue.delete(id),matchMedia:()=>media,addEventListener:(n,f)=>{winEvents[n]=f},console};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);
function frame(){const f=[...rafQueue.values()];rafQueue.clear();for(const cb of f)cb(now++);}
function update(){ctx.TowerboundVisual210Foundation.refresh();frame();}
function inspect(){return JSON.parse(JSON.stringify(ctx.TowerboundVisual210Foundation.inspect()));}
frame();
assert.equal(h.classList.added,'v210-foundation');
assert.deepEqual(inspect(),{route:'profile:gear',decorated:true,transitions:0,veil:false,light:true});
assert.equal(gear.getAttribute('data-v210-material'),'bronze');
assert.equal(heading.getAttribute('data-v210-icon'),'sword');assert.equal(heading.getAttribute('data-v210-divider'),'blade');
assert.equal(btn.getAttribute('data-v210-engraved'),'primary');assert.equal(empty.getAttribute('data-v210-empty'),'true');
assert.equal(nav.attrs.size,0,'excluded navigation remains untouched');
update();update();assert.equal(inspect().transitions,0,'rerender same screen no fog');
routeTab='bag';update();assert.equal(inspect().transitions,1);assert.equal(inspect().veil,true);
assert.equal(activeNodes.filter(x=>x.isConnected&&x.hasAttribute('data-v210-veiling')).length,1);
routeTab='relics';update();assert.equal(inspect().transitions,2);assert.equal(activeNodes.filter(x=>x.isConnected&&x.hasAttribute('data-v210-veiling')).length,1,'rapid navigation still singleton');
const timer=[...timerQueue.values()].at(-1);assert.ok(timer.ms<=560);timer.f();assert.equal(inspect().veil,false);
const light=activeNodes.find(x=>x.isConnected&&x.hasAttribute('data-v210-light'));assert.equal(light.inert,true);assert.equal(light.getAttribute('aria-hidden'),'true');
// Reduced motion change clears existing layers and never recreates them.
media.matches=true;mediaEvent();frame();routeTab='gear';update();assert.equal(inspect().veil,false);assert.equal(inspect().light,false);assert.equal(inspect().transitions,2);
media.matches=false;mediaEvent();frame();assert.equal(inspect().light,true);
rootNode.dataset.screen='battle';update();assert.deepEqual(inspect(),{route:'owned:battle',decorated:false,transitions:2,veil:false,light:false});
rootNode.dataset.screen='profile';update();assert.equal(inspect().veil,false,'no fog injected into inherited combat transition');
doc.hidden=true;docEvents.visibilitychange();assert.equal(inspect().light,false);assert.equal(inspect().veil,false);
doc.hidden=false;docEvents.visibilitychange();frame();assert.equal(inspect().light,true);winEvents.pagehide();assert.equal(inspect().light,false);
// No DOM writes to gameplay storage and no network auth even exist in this VM.
console.log('visual210 foundation: 27 local original assets, actual annotated allowlist, route-only singleton fog, inert light, reduced-motion/hidden/battle cleanup pass.');
