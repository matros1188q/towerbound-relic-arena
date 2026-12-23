'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const src=fs.readFileSync(process.env.TB_VISUAL_CARDS_JS||path.join(__dirname,'../visual210-cards.js'),'utf8');
function make(ua=""){
 const timers=new Map(),listeners={},mediaListeners={};let serial=0,reduced=false,stageVisible=true;
 class Node{
  constructor(){this.children=[];this.parent=null;this.listeners={};this.style={setProperty:(k,v)=>{this.style[k]=v}};this.dataset={};this.className='';this.isConnected=true;}
  appendChild(n){n.parent=this;n.isConnected=true;this.children.push(n);return n;}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}this.isConnected=false;}
  setAttribute(){}
  addEventListener(k,fn){this.listeners[k]=fn;}
  emit(k){this.listeners[k]?.({target:this});}
  getBoundingClientRect(){return{left:10,top:20,width:80,height:100};}
  querySelector(){return null;}
  querySelectorAll(selector){return selector.includes('data-card-play')?[card,card2,card3,card4]:[];}
 }
 const body=new Node(),wrap=new Node(),card=new Node(),card2=new Node(),card3=new Node(),card4=new Node(),target=new Node(),button=new Node(),discard=new Node();
 const document={body,hidden:false,createElement:()=>new Node(),addEventListener:(k,f)=>{listeners[k]=f},querySelector:s=>s.includes('new-battle-wrap')?(stageVisible?wrap:null):s.includes('new-enemy-item')||s.includes('new-hero-stage')?target:s.includes('endturn')?button:s.includes('discard-count')?discard:null,querySelectorAll:s=>wrap.querySelectorAll(s)};
 const matchMedia=()=>({matches:reduced,addEventListener:(k,f)=>mediaListeners[k]=f});
 const ctx={navigator:{userAgent:ua},document,matchMedia,setTimeout:f=>{const n=++serial;timers.set(n,f);return n},clearTimeout:n=>timers.delete(n),addEventListener:(k,f)=>listeners[k]=f};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 const all=()=>body.children.flatMap(x=>x.children),count=kind=>all().filter(e=>e.className.includes('tb210-'+kind)).length,flush=()=>{for(const f of [...timers.values()])f();};
 return {api:ctx.TowerboundVisual210Cards,card,body,all,count,timers,flush,reduce:v=>{reduced=v;mediaListeners.change?.();},stage:v=>{stageVisible=v;},event:k=>listeners[k]?.()};
}
test('accepted uses one elongated real trail and one exact pile effect; animationend and timer release all',()=>{
 const t=make(),r=t.api.capture(t.card,'assassin',0,false);
 t.api.accepted(null,'discard');assert.equal(t.all().length,0);
 t.api.accepted(r,'discard');assert.equal(t.count('card-trail'),1);assert.equal(t.count('card-discard'),1);assert.equal(t.count('card-exhaust'),0);
 assert.match(t.all().find(x=>x.className.includes('card-trail')).style['--angle'],/rad$/);
 const trail=t.all().find(x=>x.className.includes('card-trail'));trail.emit('animationend');assert.equal(t.all().length,1);assert.equal(t.timers.size,1);
 t.flush();assert.equal(t.all().length,0);assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
 t.api.accepted(r,'exhaust');assert.equal(t.count('card-exhaust'),1);assert.equal(t.count('card-discard'),0);t.all()[0].emit('animationcancel');t.flush();assert.equal(t.body.children.length,0);
});
test('turn emits one seal and representatives of actual discard/exhaust only, retained excluded',()=>{
 const t=make(),r=t.api.captureTurn();t.api.endTurn(r,[{index:0,pile:'discard'},{index:1,pile:'discard'},{index:2,pile:'exhaust'},{index:3,pile:'retain'}]);
 assert.equal(t.count('turn-seal'),1);assert.equal(t.count('card-discard'),1);assert.equal(t.count('card-exhaust'),1);assert.equal(t.all().length,3);t.flush();assert.equal(t.body.children.length,0);
});
test('max six sprites, no stale timer revival; reduced and battle-generation cleanup',()=>{
 const t=make(),b={};t.api.sync(b,0);const r=t.api.capture(t.card,'bishop',0,true);
 for(let n=0;n<20;n++)t.api.accepted(r,n%2?'exhaust':'discard');
 assert.equal(t.all().length,6);assert.equal(t.timers.size,6);
 const old=[...t.timers.values()];t.api.sync({},0);assert.equal(t.body.children.length,0);for(const fn of old)fn();assert.equal(t.body.children.length,0);
 t.api.accepted(r,'discard');assert.equal(t.all().length,2);t.reduce(true);assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
 t.api.accepted(r,'exhaust');assert.equal(t.body.children.length,0);assert.equal(t.api.capture(t.card,'bishop',0,true),null);
 t.reduce(false);t.api.accepted(r,'discard');t.stage(false);t.api.sync(null,0);assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
});
test('held real card claims legacy deal marker and cancels only known WAAPI deal; pointer transform stays exact',()=>{
 const t=make(),node=t.card,other=make().card;
 node.style.transform='translate3d(14px,-28px,0) scale(1.06)';
 let known=0,foreign=0,unrelated=0,broken=0;
 const curve=[{translate:'0px 70px',opacity:'0'},{translate:'0px -10px',opacity:'1'},{translate:'0px',opacity:'1'}];
 const effect=(target,frames,cancel)=>({effect:{target,getKeyframes:()=>frames},cancel});
 node.getAnimations=()=>[effect(node,curve,()=>known++),effect(other,curve,()=>foreign++),effect(node,[curve[0],{translate:'0px 20px',opacity:'1'},curve[2]],()=>unrelated++),{effect:{getKeyframes:()=>{throw Error('unsupported animation')}},cancel:()=>broken++}];
 t.api.beginDrag(node);
 assert.equal(node.dataset.tbxDeal,'1');assert.equal(known,1);assert.equal(foreign,0);assert.equal(unrelated,0);assert.equal(broken,0);
 assert.equal(node.style.transform,'translate3d(14px,-28px,0) scale(1.06)');
 // Exact existing legacy hand() uses this marker before scheduling any new deal.
 // Test its real source, not a substitute algorithm.
 const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),old=fs.readFileSync(path.join(root,'animations-v1.js'),'utf8'),a=old.indexOf('let handN=0;'),b=old.indexOf('/* ---- 2.',a);
 assert.ok(a>=0&&b>a);
 let scheduled=0;node.animate=()=>scheduled++;other.animate=()=>scheduled++;
 const context={reduce:false,$:()=>({querySelectorAll:()=>[node,other]})};
 vm.createContext(context);vm.runInContext(old.slice(a,b)+'\nhand();',context);
 assert.equal(scheduled,1,'only untouched sibling gets legacy deal');assert.equal(other.dataset.tbxDeal,'1');
});

test('WebKit rapid accepted turn clears previous card sprites, retains real pile representatives and cap',()=>{
 const t=make('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Safari/605.1.15'),r=t.api.capture(t.card,'assassin',0,false);
 for(let n=0;n<20;n++)t.api.accepted(r,n%2?'exhaust':'discard');
 assert.equal(t.all().length,3);const old=t.body.children[0];const turn=t.api.captureTurn();
 t.api.endTurn(turn,[{index:0,pile:'discard'},{index:1,pile:'exhaust'},{index:2,pile:'retain'}]);
 assert.equal(old.isConnected,false);assert.equal(t.all().length,3);
 assert.equal(t.count('turn-seal'),1);assert.equal(t.count('card-discard'),1);assert.equal(t.count('card-exhaust'),1);
 t.flush();assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
});
