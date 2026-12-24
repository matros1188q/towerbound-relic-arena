'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),src=fs.readFileSync(path.join(root,'visual210-chapter-cinema.js'),'utf8'),css=fs.readFileSync(path.join(root,'visual210-chapter-cinema.css'),'utf8');
function boot(){
 const RAF=[],observers=[],handlers={};
 function el(name='',text=''){return {name,className:name,textContent:text,dataset:{},attrs:{},children:[],lookup:new Map(),nodeType:1,id:'',disabled:false,querySelector(s){if(s.startsWith(':scope > .'))return this.children.find(e=>e.className===s.slice(10))||null;return this.lookup.get(s)||null},append(n){this.children.push(n)},setAttribute(k,v){this.attrs[k]=v},matches(s){return s.split(',').some(x=>x.trim()==='.'+name)},set(s,n){this.lookup.set(s,n);return n;}}}
 const body=el(),app=el(),host=el('tb-v2');app.id='tbRpg';host.dataset.screen='map';const scene=host.set('.tb-home-scene',el('tb-home-scene')),plate=scene.set('.tb-home-floor-card',el()),number=scene.set('.tb-home-floor-card strong',el('','1'));
 const doc={body,lookup:new Map([['#tbRpg',app],['#tbRpg .tb-v2',host]]),querySelector(s){return this.lookup.get(s)||null},createElement:()=>el(),addEventListener:(k,f)=>handlers[k]=f};
 class Observer{constructor(cb){this.cb=cb;observers.push(this)}observe(target){this.target=target}disconnect(){}}
 const win=new Proxy({},{get(t,k){if(k==='TowerboundRework'||k==='TowerboundBalanceQA')throw Error('production state read forbidden');return t[k]}});
 vm.runInNewContext(src,{window:win,document:doc,MutationObserver:Observer,WeakSet,Date,Math,Number,String,requestAnimationFrame:f=>RAF.push(f)});
 const flush=()=>{let lim=5;while(RAF.length&&lim--)RAF.splice(0).forEach(f=>f());};
 function mount(selector,n,old){doc.lookup.set(selector,n);observers.find(o=>o.target===body).cb([{addedNodes:[n],removedNodes:old?[old]:[]}]);flush();}
 function makeMap(f,biome='chapter-'+Math.ceil(f/50)){const o=el('tb-expedition-overlay'),g=o.set('.tb-expedition-graph',el()),h=o.set('.tb-expedition-heading',el()),title=h.set('h2',el('','Глава')),p=o.set('.tb-expedition-floor-badge',el());o.set('.tb-expedition-floor-badge b',el('',String(f)));g.dataset.biome=biome;return{o,g,h,title,p}}
 function screen(s){host.dataset.screen=s;observers.find(o=>o.target===app).cb([{addedNodes:[host]}]);flush();}
 const gate=()=>handlers.click({target:{closest:()=>({disabled:false})}});
 flush();return {doc,host,scene,plate,number,makeMap,mount,screen,gate,el,flush};
}
test('actual rendered floor selects only corresponding chapter, no game access',()=>{
 const f=boot();assert.equal(f.scene.children.find(e=>e.className==='tb210-cinema-silhouette').dataset.tb210CinemaChapter,'1');
 f.number.textContent='51';f.screen('map');assert.equal(f.scene.children.filter(e=>e.className==='tb210-cinema-silhouette').length,1);assert.equal(f.scene.children.find(e=>e.className==='tb210-cinema-silhouette').dataset.tb210CinemaChapter,'2');
 const a=f.makeMap(51),wrong=f.makeMap(51,'chapter-1');f.mount('.tb-expedition-overlay',wrong.o);assert.equal(wrong.h.dataset.tb210CinemaChapter,undefined);
 f.mount('.tb-expedition-overlay',a.o);assert.equal(a.h.dataset.tb210CinemaChapter,'2');assert.equal(a.title.dataset.tb210CinemaRoman,'II');assert.equal(a.h.dataset.tb210CinemaChapterEnter,'');
 const remount=f.makeMap(51);f.mount('.tb-expedition-overlay',remount.o,a.o);assert.equal(remount.h.dataset.tb210CinemaChapterEnter,'','actual entry marker survives same floor remount');
 const b=f.makeMap(52);f.mount('.tb-expedition-overlay',b.o,remount.o);assert.equal(b.h.dataset.tb210CinemaChapterEnter,undefined);
});
test('gate dust only after actual open trigger, not repeated map redraw',()=>{
 const f=boot(),a=f.makeMap(1);f.mount('.tb-expedition-overlay',a.o);assert.equal(a.o.dataset.tb210CinemaGate,undefined);f.gate();const b=f.makeMap(1);f.mount('.tb-expedition-overlay',b.o,a.o);assert.equal(b.o.dataset.tb210CinemaGate,'');assert.ok(b.g.children.some(e=>e.className==='tb210-cinema-dust'));const c=f.makeMap(1);f.mount('.tb-expedition-overlay',c.o,b.o);assert.equal(c.o.dataset.tb210CinemaGate,undefined);
});
test('ordinary event never becomes treasure or elite; battle entry only on new real screen',()=>{
 const f=boot(),a=f.el('tb-map-event-overlay');a.dataset.eventType='trial';const art=a.set('.tb-map-event-art',f.el());f.mount('.tb-map-event-overlay',a);assert.ok(art.children.some(e=>e.className==='tb210-cinema-scroll'));assert.equal(a.dataset.tb210CinemaEntry,undefined);
 const b=f.el('tb-map-event-overlay');b.dataset.expeditionNodeType='treasure';b.dataset.expeditionNodeState='offer';f.mount('.tb-map-event-overlay',b,a);assert.equal(b.dataset.tb210CinemaEntry,'treasure');const c=f.el('tb-rest-node-overlay');c.set(".tb-camp-modal[aria-label='Привал']",f.el());f.mount('.tb-rest-node-overlay',c);assert.equal(c.dataset.tb210CinemaEntry,'rest');
 f.screen('battle');assert.equal(f.host.dataset.tb210CinemaEntry,'battle');delete f.host.dataset.tb210CinemaEntry;f.screen('battle');assert.equal(f.host.dataset.tb210CinemaEntry,undefined);
});
test('all original assets exist and animations have explicit reduced-motion rule',()=>{
 for(const m of css.matchAll(/url\('\.\/([^']+)'\)/g))assert.ok(fs.statSync(path.join(root,m[1])).size>0);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);assert.match(css,/tb210-distant-lightning/);assert.match(css,/tb210-gate-dust/);
});
