'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),test=require('node:test');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const src=fs.readFileSync(path.join(root,'visual210-rewards.js'),'utf8');
function context(){
 let count=0,reduced=false,hidden=false;const timers=new Map(),events={},listeners={},observers=new Set();
 class Node{constructor(){this.children=[];this.isConnected=true;this.style={setProperty:()=>{}};} appendChild(el){el.parent=this;this.children.push(el);return el;}remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}setAttribute(){}addEventListener(k,f){(this.events??={})[k]=f}getBoundingClientRect(){return{x:74,y:140,width:80,height:44}}}
 const body=new Node(),button=new Node(),doc={body,get hidden(){return hidden},createElement:()=>new Node(),addEventListener:(k,f)=>events[k]=f};
 class Observer{constructor(f){this.f=f;}observe(){observers.add(this);}disconnect(){observers.delete(this);}}
 const settings={disable_particles:false},win={MutationObserver:Observer,document:doc,TowerboundRework:{state:{account:{settings}}},innerWidth:375,innerHeight:812,matchMedia:()=>({get matches(){return reduced},addEventListener:(k,f)=>listeners[k]=f}),addEventListener:(k,f)=>events[k]=f,setTimeout:(f)=>{timers.set(++count,f);return count},clearTimeout:k=>timers.delete(k)};
 win.window=win;vm.createContext(win);vm.runInContext(src,win);
 return{api:win.TowerboundVisual210Rewards,body,button,timers,settings,observers,mutation:()=>{for(const observer of [...observers])observer.f()},off:()=>{settings.disable_particles=true;events.change?.()},reduce:()=>{reduced=true;listeners.change?.()},hide:()=>{hidden=true;events.visibilitychange?.()},flush:()=>{for(const f of [...timers.values()])f()}};
}
test('real settled altar, portal and forge use distinct bounded effects; unknown/preview are inert',()=>{
 const t=context(),r=t.api.capture(t.button);assert.ok(r);
 t.api.settled(r,'preview');assert.equal(t.body.children.length,0);
 for(const kind of ['altar-pray','altar-defile','portal','forge-card','reforge']){t.api.settled(r,kind);assert.ok(t.body.children.some(e=>e.className.includes('tb210-rewards-'+kind)));assert.ok(t.body.children.length<=2);}
 t.flush();assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
});
test('expedition chest requires actual nonempty reward; relic receipt uses real chest art',()=>{
 const t=context(),r=t.api.capture(t.button);
 t.api.expeditionChest(r,{xp:0,silver:0,loot:[]});t.api.expeditionChest(r,null);assert.equal(t.body.children.length,0);
 t.api.expeditionChest(r,{xp:0,silver:10,loot:[]});assert.match(t.body.children[0].className,/tb210-rewards-chest/);
 t.api.chest(r,{type:'relic',amount:1});assert.equal(t.body.children.length,2);
});
test('disabled particles, reduced motion and hidden tabs suppress and clear decoration',()=>{
 const t=context(),r=t.api.capture(t.button);t.api.settled(r,'portal');t.off();assert.equal(t.body.children.length,0);assert.equal(t.api.capture(t.button),null);
 t.api.settled(r,'altar-pray');assert.equal(t.body.children.length,0);
 for(const stop of ['hide','reduce']){const x=context(),v=x.api.capture(x.button);x.api.settled(v,'forge-card');x[stop]();assert.equal(x.body.children.length,0);assert.equal(x.api.capture(x.button),null);}
});

test('anchored reward ends when its genuine result overlay is removed, observers also dispose',()=>{
 const t=context(),anchor={isConnected:true};t.button.closest=()=>anchor;const r=t.api.capture(t.button);t.api.settled(r,'portal');assert.equal(t.body.children.length,1);assert.equal(t.observers.size,1);anchor.isConnected=false;t.mutation();assert.equal(t.body.children.length,0);assert.equal(t.observers.size,0);assert.equal(t.timers.size,0);
});
