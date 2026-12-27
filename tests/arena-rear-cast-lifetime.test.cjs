'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const players=[],frames=[],timers=new Map();let sequence=0,casts=0,supports=0,now=0;
const rect={left:10,top:15,width:100,height:140};
const img={matches:s=>s==='img',closest:()=>({}),getBoundingClientRect:()=>rect};
const reduce={matches:false,addEventListener(){}};
const d={hidden:false,body:{classList:{contains:()=>false},append(n){n.isConnected=true;players.push(n)}},querySelector:s=>s.includes('tb-rear-cast-effect')?players.find(n=>n.isConnected):img,querySelectorAll:s=>s.includes('tb-rear-cast-effect')?players.filter(n=>n.isConnected):[],createElement:()=>({style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},setAttribute(){},remove(){this.isConnected=false}}),addEventListener(){}};
const ctx={document:d,matchMedia:()=>reduce,addEventListener(){},TowerboundPveCinema:{noteCast(){casts++}},TowerboundAAASpriteMotion:{support(node){assert.equal(node,img);supports++;}},requestAnimationFrame:f=>{frames.push(f);return ++sequence},cancelAnimationFrame(){},setTimeout:(fn,delay)=>{const id=++sequence;timers.set(id,{fn,at:now+delay});return id},clearTimeout:id=>timers.delete(id)};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../arena-light.js'),'utf8'),ctx);
const advance=ms=>{now+=ms;for(const [id,t] of [...timers])if(t.at<=now){timers.delete(id);t.fn()}};
const frame=()=>{for(const f of frames.splice(0))f()};
assert.equal(ctx.TowerboundArena.cast(img,'assassin','physical',false,false),true);
assert.equal(casts,1);const first=players[0];assert.equal(first.style.animation,'none');assert.equal(first.style.opacity,'.8');
advance(1000);assert.ok(first.isConnected,'slow render must not consume trail time before the paint');
frame();frame();assert.equal(first.style.animation,undefined);assert.equal(first.style.opacity,undefined);
advance(620);assert.ok(first.isConnected);advance(100);assert.equal(first.isConnected,false);
ctx.TowerboundArena.cast(img,'assassin','physical',false,false);const second=players.at(-1);
ctx.TowerboundArena.cast(img,'assassin','physical',false,false);assert.equal(second.isConnected,false,'single trail cap');
advance(3000);assert.equal(players.at(-1).isConnected,false,'no frame: bounded disposal');
ctx.TowerboundArena.cast(img,'assassin','physical',false,false);ctx.TowerboundArena.clearFx();frame();frame();assert.equal(players.at(-1).isConnected,false,'scene reset does not replay a pending trail');
assert.equal(supports,0,'attack cast cannot trigger support pose');ctx.TowerboundArena.cast(img,'bishop','holy',false,true);assert.equal(supports,1,'accepted support receipt invokes one hero pose');ctx.TowerboundArena.clearFx();
reduce.matches=true;assert.equal(ctx.TowerboundArena.cast(img,'assassin','physical',false,false),false);assert.equal(ctx.TowerboundArena.cast(img,'bishop','holy',false,true),false);assert.equal(supports,1,'reduced motion cannot trigger support');
console.log('Rear cast: first repaint deadline, one trail, bounded disposal, reset and reduced motion PASS');
reduce.matches=false;
for(const [kind,color] of [['heal','#83e7b0'],['ward','#93d7ff'],['buff','#f5d28e']]){
 assert.equal(ctx.TowerboundArena.cast(img,'bishop','holy',false,true,kind),true);
 assert.ok(players.at(-1).className.includes('tb-rear-support-'+kind),kind+' visual cue');assert.equal(players.at(-1).style['--rear-cast-color'],color);
 ctx.TowerboundArena.clearFx();
}
