'use strict';
// Presentation-only regression test. Use synthetic DOM, clock and effects, never a player's save.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const art=require(path.join(root,'pve-world-art.js'));
const source=fs.readFileSync(path.join(root,'pve-cinema.js'),'utf8');
let now=200,reduced=false,field,stacks=[],frames=[];
const noop=()=>{};
function node(){
 const el={className:'',dataset:{},isConnected:true,children:[],style:{setProperty(k,v){this[k]=v}},
  setAttribute:noop,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],
  getBoundingClientRect:()=>({left:0,top:0,width:360,height:290,bottom:290}),
  append(...items){for(const i of items){this.children.push(i);i.parent=this}},
  prepend(i){this.children.unshift(i);i.parent=this},
  get firstElementChild(){return this.children[0]},
  remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(i=>i!==this)},
  animate(keys,options){const entry={keys,options,cancel(){this.cancelled=true}};frames.push(entry);return entry}
 };
 el.classList={contains:x=>el.className.split(' ').includes(x),add:noop,remove:noop};
 return el;
}
const host=node(),body=node(),events={};
function mount(){
 field=node();
 field.querySelector=s=>s==='.tb-cine-atmosphere'?field.children.find(n=>n.className==='tb-cine-atmosphere'):null;
}
host.querySelector=s=>s==='.new-battle-middle'?field:null;
host.querySelectorAll=s=>s==='[data-combat-status]'?stacks:[];
const document={body,querySelector:s=>s.includes('tb-perspective-pve')?host:null,createElement:node,addEventListener:(k,fn)=>events[k]=fn};
const window={document,performance:{now:()=>now},matchMedia:()=>({matches:reduced,addEventListener:noop}),setTimeout:()=>1,clearTimeout:noop,addEventListener:noop};
vm.runInNewContext(source,{window,clearTimeout:noop,setTimeout:()=>1,getComputedStyle:()=>({objectPosition:'center'})});
const api=window.TowerboundPveCinema;
const scenes=[...fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8').matchAll(/src:"(assets\/arenas\/vault-\d+\.webp)"/g)].map(m=>m[1]);
const locations=[...new Set(scenes)];
assert.equal(locations.length,50);
let battle={enemies:[]},hero={run:{playerHp:60},hand:[]};
function sync(src=locations[10]){
 const {id,biome}=art.profile(src);
 host.dataset.worldArena=String(id);host.dataset.worldBiome=biome;
 api.sync(host,battle,hero,100,src,Math.floor((id-1)/10));
}
const types=new Set();
for(const src of locations){
 mount();sync(src);sync(src);
 assert.equal(field.children.length,1);
 types.add(host.dataset.cineWeather);
}
assert.equal(types.size,7);
for(const [i,type] of [[0,'mist'],[1,'dust'],[14,'ember'],[20,'rain'],[26,'tide'],[34,'frost'],[49,'violet']]){
 sync(locations[i]);assert.equal(host.dataset.cineWeather,type);
}
const lamp=()=>field.firstElementChild.firstElementChild;
const cast=serial=>api.accepted({serial,owner:'elemental'},null,'water');
cast(1);assert.equal(lamp().dataset.kind,'spell');
cast(1);assert.equal(frames.length,1);
now+=120;mount();sync();assert.equal(frames.at(-1).options.delay,-120);
assert.ok(frames[0].cancelled);
const target=node();target.matches=()=>true;
assert.equal(api.hit(target,0,'fire',false,false,true,80,{impactId:23}),false);
assert.equal(api.hit(target,14,'fire',false,false,true,80,{impactId:23}),true);
assert.equal(lamp().dataset.kind,'critical');
assert.equal(api.hit(target,14,'fire',false,false,true,80,{impactId:23}),false);
cast(2);assert.equal(lamp().dataset.kind,'critical');
now+=500;mount();sync();assert.equal(lamp().dataset.kind,undefined);
let value=1;
stacks=['burn','poison','bleed','stunned','weak','vulnerable'].map(combatStatus=>({
 dataset:{statusSide:'enemy',statusIndex:'1',combatStatus},
 querySelector:s=>s.includes('count')?{textContent:String(value)}:node()
}));
const before=frames.length;sync();sync();assert.equal(frames.length,before+6);
value=2;sync();value=1;sync();assert.equal(frames.length,before+12);
battle.paused=true;sync();assert.equal(field.children.length,0);
battle.paused=false;sync();assert.equal(frames.length,before+12);
reduced=true;sync();assert.equal(field.children.length,0);assert.equal(cast(3),false);
reduced=false;window.TowerboundRework={state:{account:{settings:{disable_particles:true}}}};
sync();assert.equal(field.children.length,0);
window.TowerboundRework=null;
const boss={type:'boss',alive:true,hp:900,phase:1,index:0,name:'Test'};
battle={enemies:[boss]};sync();assert.equal(lamp().dataset.kind,'gate');
const count=frames.length;sync();assert.equal(frames.length,count);
boss.phase=2;now+=2000;sync();assert.equal(frames.length,count+1);assert.equal(field.firstElementChild.dataset.pressure,'high');
for(let i=4;i<=60;i++){now+=200;cast(i);sync();assert.equal(field.children.length,1);assert.equal(field.firstElementChild.children.length,1)}
assert.ok(api.status().active<=5);
document.hidden=true;events.visibilitychange();assert.equal(field.children.length,0);
document.hidden=false;events.visibilitychange();assert.equal(field.children.length,1);
api.sync(null);assert.equal(field.children.length,0);assert.equal(api.status().active,0);
assert.equal(hero.run.playerHp,60);assert.equal(boss.hp,900);
console.log('OK: 50 locations, 7 climates, spell/critical/phase receipts, stacks, pause, visibility, cleanup');
