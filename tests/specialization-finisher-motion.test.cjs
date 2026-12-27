'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const P=require('../pve-cinema.js'),config=require('../configs/balance/classes.json').classes,css=fs.readFileSync(path.join(__dirname,'../pve-cinema.css'),'utf8');
const ids=new Set(),shapes=new Set();for(const [classId,definition] of Object.entries(config))for(const {id:branch} of definition.branches){
 const profile=P.specializationFinisher(classId,branch);assert.ok(profile,`${classId}.${branch}`);assert.equal(profile.key,`${classId}.${branch}`);assert.ok(profile.color&&profile.glyph&&profile.motion);assert.match(css,new RegExp(`data-cine-finisher-shape="${profile.shape}"`));ids.add(profile.key);shapes.add(profile.shape);
}
assert.equal(ids.size,21);assert.equal(shapes.size,21,'Each branch has its own effect silhouette');assert.equal(P.specializationFinisher('assassin','healing'),null);assert.equal(P.specializationFinisher('assassin',null),null);
let id=0;const timers=new Map();const m={matches:false,addEventListener(){}};
function makeNode(tag='span'){const classes=new Set();return {tag,dataset:{},style:{setProperty(k,v){this[k]=v}},children:[],get className(){return [...classes].join(' ')},set className(s){classes.clear();for(const c of s.split(' '))classes.add(c)},classList:{add(...xs){xs.forEach(x=>classes.add(x))},contains(x){return classes.has(x)},remove(x){classes.delete(x)}},setAttribute(){},addEventListener(){},append(node){node.remove();this.children.push(node);node.parent=this},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null},querySelector(){return null},querySelectorAll(){return []}}}
const body=makeNode('body'),host=makeNode('main'),document={body,hidden:false,querySelector(q){return q==='#tbRpg .tb-perspective-pve'?host:null},createElement:makeNode,addEventListener(){}};
const ctx={document,matchMedia:()=>m,getComputedStyle:()=>({objectPosition:'50% 100%'}),setTimeout:(fn,delay)=>{timers.set(++id,{fn,delay});return id},clearTimeout:key=>timers.delete(key),addEventListener(){},requestAnimationFrame:()=>{},console};ctx.window=ctx;vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../pve-cinema.js'),'utf8'),ctx);const api=ctx.TowerboundPveCinema;
const img={naturalWidth:80,naturalHeight:140,src:'/assets/characters/enemies/actual.png',getBoundingClientRect:()=>({left:140,top:150,bottom:290,width:80,height:140})};
const actor={dataset:{target:0},classList:{contains:()=>false},matches:()=>false,querySelector:()=>img};
const finishers=()=>body.children.filter(x=>x.classList.contains('tb-cine-finisher'));
let receipt={execution:true,classId:'dragonkin',branch:'ice_dragon'};
api.hit(actor,1,'ice',false,false,false,100,receipt);assert.equal(finishers().length,0,'nonlethal cannot paint');api.clear();
api.hit(actor,5,'physical',true,false,false,100,{...receipt,execution:false});assert.equal(finishers().length,0,'normal fatal cannot paint');api.clear();
api.hit(actor,5,'poison',true,false,false,100);assert.equal(finishers().length,0,'DOT without qualifying receipt cannot paint');api.clear();
api.hit(actor,5,'ice',true,false,false,100,{...receipt,classId:'bishop'});assert.equal(finishers().length,0,'cross-class spoof cannot paint');api.clear();
m.matches=true;api.hit(actor,5,'ice',true,false,false,100,receipt);assert.equal(finishers().length,0,'reduced motion cannot paint extra layer');api.clear();m.matches=false;
api.sync(host,{enemies:[]},null,100,'/arena.jpg',0);api.hit(actor,5,'ice',true,false,false,100,receipt);let node=finishers()[0];assert.ok(node);assert.equal(node.dataset.cineFinisher,'dragonkin.ice_dragon');assert.equal(node.dataset.cineFinisherClass,'dragonkin');assert.equal(node.dataset.cineFinisherBranch,'ice_dragon');assert.ok(node.style['--cine-finisher-glyph'].includes('ice-bolt.webp'));assert.ok(node.style['--cine-ms']);assert.ok(api.status().active<=5);
const overlay=makeNode();api.victory(overlay);assert.ok(overlay.children.includes(node),'final genuine execution layer remains visible over victory');assert.equal(finishers().length,0);assert.ok(overlay.children.some(x=>x.classList.contains('tb-cine-ghost')));
api.clear();assert.equal(overlay.children.length,0);assert.equal(timers.size,0,'cleanup removes every timed visual node');
for(let i=0;i<8;i++)api.hit(actor,5,'ice',true,true,false,100,receipt);assert.ok(api.status().peak<=5&&api.status().active<=5);assert.ok([...timers.values()].every(t=>t.delay<=1000));api.clear();assert.equal(timers.size,0);
console.log('21 unique finisher profiles, real receipt-only bounded effects, victory transfer, reduced motion and cleanup PASS');
