'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','pve-cinema.js'),'utf8');
function fixture(){
 let host,clock=1000,reduced=false,hidden=false;
 const timers=new Map(),frames=[],listeners={},body=node('body');
 function node(tag='span',cls=''){
  const n={tagName:tag.toUpperCase(),className:cls,dataset:{},style:{setProperty(k,v){this[k]=v}},children:[],isConnected:true,append(...parts){for(const p of parts){p.parentElement=this;p.isConnected=true;this.children.push(p)}},prepend(p){this.children.unshift(p)},remove(){this.isConnected=false;if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this)},setAttribute(){},addEventListener(k,v){this.handlers??={};this.handlers[k]=v},getBoundingClientRect(){return this.rect||{left:220,top:150,width:80,height:130,bottom:280}},matches(selector){return selector==='img'&&tag==='img'},querySelectorAll(selector){return selector==='.new-enemy-item[data-target]'?this.children.filter(x=>x.dataset.target!=null):[]},querySelector(selector){const i=selector.match(/data-target="(\d+)"/);if(i)return this.children.find(x=>x.dataset.target===i[1]);if(selector.includes('new-enemy-img'))return this.children.find(x=>x.tagName==='IMG');return null;}};
  n.classList={contains:c=>n.className.split(' ').includes(c),add(c){n.className+=' '+c},remove(c){n.className=n.className.split(' ').filter(x=>x!==c).join(' ')}};
  return n;
 }
 function actor(index,src,left){const a=node('div','new-enemy-item');a.dataset.target=String(index);const img=node('img');Object.assign(img,{src,currentSrc:src,complete:true,naturalWidth:80,naturalHeight:130,rect:{left,top:120,width:80,height:130,bottom:250}});a.append(img);return a;}
 const doc={body,querySelector:s=>s==='#tbRpg .tb-perspective-pve'?host:null,createElement:node,addEventListener(k,v){listeners[k]=v},get hidden(){return hidden}};
 class DateMock extends Date{static now(){return clock}}
 const ctx={document:doc,Date:DateMock,console,matchMedia:()=>({get matches(){return reduced},addEventListener(){}}),getComputedStyle:()=>({objectPosition:'50% 100%'}),requestAnimationFrame:cb=>frames.push(cb),setTimeout:(cb,ms)=>{const ticket={};timers.set(ticket,{cb,ms});return ticket},clearTimeout:id=>timers.delete(id),TowerboundMobMotion:{clear(){},sync(){},stopActor(){},ghostBounds(a){const r=a.querySelector('.new-enemy-img').getBoundingClientRect();return {...r,x:0,y:0}}},addEventListener(k,v){listeners[k]=v}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 const api=ctx.TowerboundPveCinema,hero={run:{playerHp:40}};
 function sync(state,actors){if(!state){host=null;api.sync(null);return;}host=node('div');host.append(...actors);api.sync(host,state,hero,100,'ash',0);}
 function live(){return body.children.filter(n=>n.className.includes('tb-cine-transformation'))}
 return {api,actor,sync,live,timers,frames,body,listeners,time(ms){clock+=ms},reduce(v){reduced=v},hide(){hidden=true;listeners.visibilitychange()}};
}
const f=fixture(),A={index:0,id:'a',hp:50,maxHp:100,alive:true},B={index:1,id:'b',hp:40,maxHp:100,alive:true},state={enemies:[A,B]};
const actors=[f.actor(0,'goblin.webp',210),f.actor(1,'imp.webp',290)];
f.sync(state,actors);
const ticket=f.api.captureTransformation(state,'fusion',A,B);assert.ok(ticket);
assert.equal(f.api.commitTransformation(ticket,A),false,'unaccepted state does not emit');
A.fusedEnemy=true;B.fusionDormant=true;B.alive=false;assert.equal(f.api.commitTransformation(ticket,A),true);assert.equal(f.api.commitTransformation(ticket,A),false,'duplicate accepted receipt rejected');
const fusedActor=f.actor(0,'imp.webp',260);f.sync(state,[fusedActor]);
const [effect]=f.live();assert.ok(effect);assert.equal(effect.dataset.transformKind,'fusion');assert.equal(effect.dataset.transformSource,'0');assert.equal(effect.dataset.transformTarget,'1');assert.equal(effect.dataset.transformForm,'0');
assert.deepEqual(effect.children.map(n=>[n.className,n.src]),[['tb-transform-origin','goblin.webp'],['tb-transform-origin','imp.webp'],['tb-transform-form','imp.webp'],['tb-transform-seal',undefined]]);
assert.equal(f.api.status().fusion,1);assert.equal(f.api.status().summon,0);assert.notEqual(effect.children[0].style['--transform-dx'],effect.children[1].style['--transform-dx'],'two actual origins converge from different positions');
assert.ok(fusedActor.querySelector('.new-enemy-img').classList.contains('tb-transform-concealed'));f.sync(state,[f.actor(0,'imp.webp',260)]);assert.equal(f.live().length,0);assert.ok(!fusedActor.querySelector('.new-enemy-img').classList.contains('tb-transform-concealed'));assert.equal(f.api.status().fusion,1);
for(const {cb} of [...f.timers.values()])cb();assert.equal(f.live().length,0);
f.sync(null);f.sync(state,[f.actor(0,'imp.webp',260)]);assert.equal(f.live().length,0,'restored fused form must not replay');
const n=fixture(),caster={index:0,id:'witch',hp:80,maxHp:80,alive:true},corpse={index:1,id:'wolf',hp:0,maxHp:100,alive:false},fight={enemies:[caster,corpse]};
n.sync(fight,[n.actor(0,'witch.webp',240)]);
const revive=n.api.captureTransformation(fight,'revive',caster,corpse);assert.ok(revive);
const echo={index:2,id:'revived-2',hp:40,maxHp:40,alive:true,revivedFromIndex:1};fight.enemies.push(echo);
assert.equal(n.api.commitTransformation(revive,echo),true);const raisedActor=n.actor(2,'wolf.webp',300);n.sync(fight,[n.actor(0,'witch.webp',220),raisedActor]);
assert.equal(n.live().length,1);assert.equal(n.live()[0].dataset.transformKind,'revive');assert.deepEqual(n.live()[0].children.map(x=>x.src),['witch.webp','wolf.webp',undefined]);assert.equal(n.api.status().summon,0);
assert.ok(raisedActor.querySelector('.new-enemy-img').classList.contains('tb-transform-concealed'));n.hide();assert.ok(!raisedActor.querySelector('.new-enemy-img').classList.contains('tb-transform-concealed'));assert.equal(n.live().length,0);assert.equal(n.api.status().active,0);
const k=fixture(),a={index:0,id:'g',hp:20,maxHp:20,alive:true},b={index:1,id:'i',hp:20,maxHp:20,alive:true},fight2={enemies:[a,b]};
k.sync(fight2,[k.actor(0,'g.webp',210),k.actor(1,'i.webp',290)]);
const old=k.api.captureTransformation(fight2,'fusion',a,b);k.time(801);a.fusedEnemy=true;b.alive=false;b.fusionDormant=true;assert.equal(k.api.commitTransformation(old,a),false,'expired receipt must not commit');a.fusedEnemy=false;b.alive=true;b.fusionDormant=false;const expired=k.api.captureTransformation(fight2,'fusion',a,b);k.sync(null);k.sync(fight2,[k.actor(0,'g.webp',210),k.actor(1,'i.webp',290)]);
a.fusedEnemy=true;b.alive=false;b.fusionDormant=true;
assert.equal(k.api.commitTransformation(expired,a),false,'old scene receipt must not commit after returning');
k.reduce(true);assert.equal(k.api.captureTransformation(fight2,'fusion',a,b),null);assert.equal(k.live().length,0);
const L=fixture(),witch={index:0,id:'w',hp:50,maxHp:50,alive:true},dead={index:1,id:'d',hp:0,maxHp:20,alive:false},room={enemies:[witch,dead]};
L.sync(room,[L.actor(0,'witch.webp',220)]);const liveTicket=L.api.captureTransformation(room,'revive',witch,dead),raised={index:2,id:'revived-2',hp:8,maxHp:8,alive:true,revivedFromIndex:1};room.enemies.push(raised);assert.ok(L.api.commitTransformation(liveTicket,raised));
const late=L.actor(2,'dead.webp',300),art=late.querySelector('.new-enemy-img');art.complete=false;art.naturalWidth=0;L.sync(room,[L.actor(0,'witch.webp',220),late]);assert.equal(L.live().length,0);assert.ok(!art.classList.contains('tb-transform-concealed'));assert.equal(L.api.status().summon,0);
art.complete=true;art.naturalWidth=80;art.handlers.load();assert.equal(L.live().length,1);assert.ok(art.classList.contains('tb-transform-concealed'));
for(const {cb} of [...L.timers.values()])cb();assert.equal(L.live().length,0);assert.ok(!art.classList.contains('tb-transform-concealed'));
console.log('Production transformation cinema lifecycle: real source geometry, two origins vs caster, accepted form, duplicate/reload/hidden/expiry/reduced motion guards PASS');
