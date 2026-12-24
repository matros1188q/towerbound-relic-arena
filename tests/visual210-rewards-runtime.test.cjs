'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),src=fs.readFileSync(process.env.TB_VISUAL_REWARDS_JS||path.join(root,'visual210-rewards.js'),'utf8');
function context(){
 let n=0,reduced=false;const timers=new Map(),events={},media={};
 class Node{constructor(){this.children=[];this.parent=null;this.dataset={};this.style={setProperty:(k,v)=>{this.style[k]=v;}};this.isConnected=true;this.listeners={};}
  appendChild(x){x.parent=this;this.children.push(x);return x;}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;this.isConnected=false;}
  setAttribute(){}addEventListener(k,f){this.listeners[k]=f;}emit(k,target=this){this.listeners[k]?.({target});}getBoundingClientRect(){return{x:20,y:40,width:44,height:44};}}
 const body=new Node(),button=new Node(),doc={body,hidden:false,createElement:()=>new Node(),addEventListener:(k,f)=>events[k]=f};
 const win={document:doc,innerWidth:440,innerHeight:956,matchMedia:()=>({matches:reduced,addEventListener:(k,f)=>media[k]=f}),addEventListener:(k,f)=>events[k]=f,setTimeout:f=>{timers.set(++n,f);return n},clearTimeout:n=>timers.delete(n)};win.window=win;vm.createContext(win);vm.runInContext(src,win);
 return {api:win.TowerboundVisual210Rewards,button,body,doc,timers,flush:()=>{for(const f of [...timers.values()])f();},reduce:v=>{reduced=v;media.change?.()},event:k=>events[k]?.()};
}
test('14 actual potion product mappings use distinct premium local WebP images, unknown IDs unchanged',()=>{
 const t=context(),ids=['heal_10','heal_25','heal_35','heal_50','xp_10','xp_20','xp_50','xp_100','drop_20','drop_50','drop_75','drop_100','antidote','pvp_xp_potion'];
 const paths=ids.map(id=>t.api.potionArt(id));assert.equal(new Set(paths).size,14);assert.ok(paths.every(x=>x.startsWith('./assets/ui/visual210/rewards/potion-')&&x.endsWith('.webp')));assert.equal(t.api.potionArt('toString'),null);assert.equal(t.api.potionArt('unknown'),null);assert.match(t.api.potionItemArt({type:'healing_potion',healFraction:.35}),/potion-heal-35/);assert.match(t.api.potionItemArt({type:'antidote'}),/potion-antidote/);assert.equal(t.api.potionItemArt({type:'equipment',itemId:'heal_10',stats:{attack:3}}),null);assert.equal(t.api.potionItemArt({type:'healing_potion',healFraction:.12}),null);
 const artRoot=process.env.TB_REWARDS_ASSET_ROOT||root;for(const f of paths)assert.ok(fs.existsSync(path.join(artRoot,f)),f);
});
test('only actual positive chest receipt, exact forge kind and accepted purchase emit bounded decorations',()=>{
 const t=context(),r=t.api.capture(t.button);t.api.chest(r,{type:'silver',amount:0});t.api.chest(r,{type:'unknown',amount:1});assert.equal(t.body.children.length,0);
 t.api.chest(r,{type:'silver',amount:50});assert.equal(t.body.children.length,1);assert.match(t.body.children[0].className,/tb210-rewards-chest/);
 assert.equal(t.body.children[0].children.length,2);assert.match(t.body.children[0].children[1].src,/chest-open\.webp/);
 t.api.forge(r,'preview');assert.equal(t.body.children.length,1);
 t.api.forge(r,'merge');assert.equal(t.body.children.length,2);t.api.forge(r,'insert');assert.equal(t.body.children.length,2);assert.ok(t.body.children.some(x=>x.className.includes('insert')));
 t.api.purchased(r);assert.equal(t.body.children.length,2);assert.ok(t.body.children.some(x=>x.className.includes('purchase')));
});
test('animation end/cancel and fallback remove sprites; ancestors never intercept, reduced emits none',()=>{
 const t=context(),r=t.api.capture(t.button);t.api.forge(r,'merge');const node=t.body.children[0];node.emit('animationend',node.children[0]);assert.equal(t.body.children.length,1,'child animation does not prematurely remove parent');
 node.emit('animationend');assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
 t.api.purchased(r);t.flush();assert.equal(t.body.children.length,0);assert.equal(t.timers.size,0);
 t.api.chest(r,{type:'cosmetic',amount:1});t.reduce(true);assert.equal(t.body.children.length,0);assert.equal(t.api.capture(t.button),null);t.api.forge(r,'insert');assert.equal(t.body.children.length,0);
});
