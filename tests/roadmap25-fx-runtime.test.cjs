'use strict';
// Runtime fixtures for actual effect code; no real audio, account, gameplay or save.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),fx=fs.readFileSync(path.join(root,'combat-animations.js'),'utf8');
const failures=[];
function check(name,callback){try{callback();console.log('PASS',name);}catch(e){failures.push(name);console.error('FAIL',name,e.message)}}
function dom(){
 let reduced=false,hidden=false,low=false,children=[],timers=[],handlers={},counter=0;
 const nodes=[];
 function el(){const e={style:{},className:'',isConnected:true,children:[],querySelectorAll:()=>[],classList:{contains:cls=>cls==='tbp-low-effects'?low:cls==='tb-battle-lock',add(){},remove(){}},setAttribute(){},appendChild(n){n.isConnected=true;this.children.push(n);},remove(){this.isConnected=false;},animate(frames,opts){this.frames=frames;this.options=opts;const a={cancel:()=>a.oncancel?.()};return a;},getBoundingClientRect:()=>({left:20,top:30,width:90,height:120})};nodes.push(e);return e}
 const body=el(),doc={readyState:'complete',body,head:el(),createElement:el,querySelector:()=>null,getElementById:()=>null,addEventListener:(event,fn)=>(handlers[event]??=[]).push(fn),get hidden(){return hidden}};
 const ctx={document:doc,console,matchMedia:()=>({get matches(){return reduced},addEventListener:(name,fn)=>(handlers.media??=[]).push(fn)}),setTimeout:(fn)=>{timers.push(fn);return ++counter},clearTimeout(){},addEventListener:(event,fn)=>(handlers[event]??=[]).push(fn),innerWidth:440,innerHeight:956};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fx,ctx);
 const active=()=>nodes.filter(n=>n.isConnected&&n.className.startsWith('fx '));
 return{A:ctx.TowerboundAnim,active,low:()=>{low=true},reduce:()=>{reduced=true;for(const f of handlers.media||[])f({matches:true});},hide:()=>{hidden=true;for(const f of handlers.visibilitychange||[])f();},drain:()=>{for(const t of timers.splice(0))t()},rect:{left:100,top:200,width:80,height:130}};
}
check('water and earth use true distinct elemental styles, not physical fallback',()=>{
 const f=dom();assert.ok(f.A.PALETTE.water&&f.A.PALETTE.earth,'missing actual elemental palettes');
 const signatures={};for(const kind of ['fire','ice','water','earth','poison','dark','light','lightning','arcane','bleed','physical']){const before=new Set(f.active());f.A.hitFx(f.rect,null,{type:kind,style:kind},false,false);signatures[kind]=f.active().filter(x=>!before.has(x)).map(x=>x.className).join('|');f.drain();}
 assert.notEqual(signatures.water,signatures.physical);assert.notEqual(signatures.earth,signatures.physical);assert.notEqual(signatures.water,signatures.earth,'water and earth must differ in shape/motion, not just color');
});
check('real elemental water/earth cards retain mechanical damage type and visual distinction',()=>{
 const cards=require(path.join(root,'cards-expansion.js')).cards;
 const water=Object.values(cards).find(c=>c.branchId==='water'&&Number(c.effects.damage)>0);
 const earth=Object.values(cards).find(c=>c.branchId==='earth'&&Number(c.effects.damage)>0);
 assert.equal(water.effects.damageType,'ice');assert.equal(earth.effects.damageType??'physical','physical');
 const functionLine=ui.split('\n').find(x=>x.trimStart().startsWith('function cardVisualElement('));
 assert.ok(functionLine,'need a pure visual-only selector, never alter card/damage metadata');
 const context=vm.createContext({});vm.runInContext(functionLine+';this.select=cardVisualElement;',context);
 const before=JSON.stringify([water,earth]);assert.equal(context.select(water,water.effects),'water');assert.equal(context.select(earth,earth.effects),'earth');assert.equal(JSON.stringify([water,earth]),before);
});
check('bounded simultaneous particle workload',()=>{
 const f=dom();for(let i=0;i<30;i++)f.A.hitFx(f.rect,null,{type:'fire',style:'fire'},true,false);
 assert.ok(f.active().length<=72,'active DOM FX nodes exceed cap: '+f.active().length);
});
check('low-effects preference prevents ornamental particle creation',()=>{
 const f=dom();f.low();f.A.hitFx(f.rect,null,{type:'fire',style:'fire'},false,false);assert.equal(f.active().length,0);
});
check('background and live reduced-motion change clear active and delayed FX',()=>{
 const f=dom();f.A.hitFx(f.rect,f.rect,{type:'ice',style:'ice'},true,false);assert.ok(f.active().length>0);f.hide();assert.equal(f.active().length,0);f.drain();assert.equal(f.active().length,0,'delayed projectile cannot reappear while hidden');
 const g=dom();g.A.hitFx(g.rect,null,{type:'earth',style:'earth'},false,false);g.reduce();assert.equal(g.active().length,0);g.drain();assert.equal(g.active().length,0);
});
function sound(){
 const p={sound_enabled:true,music_enabled:true,volume_master:1,volume_effects:.8,volume_music:.7};let made=0,labels=[],stops=0,active=0;
 const param=(value=0)=>({value,setValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}});
 const makeNode=()=>({gain:param(),frequency:param(),connect(){},disconnect(){},start(){active++},stop(){stops++},set onended(fn){this._ended=fn}});
 class AudioContext{constructor(){made++;this.state='running';this.currentTime=1;this.sampleRate=8000;this.destination={}}createOscillator(){let n=makeNode();labels.push(n);return n}createGain(){return makeNode()}createBuffer(){return{getChannelData:()=>new Float32Array(3000)}}createBufferSource(){return makeNode()}createBiquadFilter(){return makeNode()}resume(){return Promise.resolve()}}
 const start=ui.indexOf(' function playSfx('),end=ui.indexOf(' function elementIcon(',start);
 assert(start>=0&&end>start,'missing production audio functions');
 const ctx={window:{AudioContext},live:()=>({run:{playerHp:100}}),battle:null,engine:{maxHp:()=>100},settings:()=>p,audioContext:null,musicNodes:null,screen:'battle',console,document:{hidden:false},Math,Date,performance:{now:()=>1},setTimeout(){},clearTimeout(){}};
 vm.createContext(ctx);vm.runInContext(ui.slice(start,end)+';this.play=playSfx;this.music=syncMusic;',ctx);
 return {p,ctx,play:ctx.play,signature:kind=>{const before=labels.length;ctx.play(kind);return labels.slice(before).map(n=>n.type+':'+n.frequency.value).join('|')},counts:()=>({made,stops,active})};
}
check('zero master/effects and sound disable do not allocate audio',()=>{
 const s=sound();s.p.volume_master=0;s.play('fire');assert.equal(s.counts().made,0);s.p.volume_master=1;s.p.volume_effects=0;s.play('ice');assert.equal(s.counts().made,0);s.p.volume_effects=1;s.p.sound_enabled=false;s.play('hit');assert.equal(s.counts().made,0);
});
check('each supported element has acoustically distinct preset',()=>{
 const s=sound(),kinds=['physical','fire','ice','water','earth','poison','dark','light','lightning','arcane','bleed','block','heal'];const signatures=kinds.map(k=>s.signature(k));assert.equal(new Set(signatures).size,kinds.length,'all unknown sound kinds currently fall back to click');assert.ok(signatures.every(Boolean),'audible presets created');
});
check('voice bank bounds polyphony, coalesces same hit, and hard-mutes active sound',()=>{
 const s=sound();
 const kinds=['physical','fire','ice','water','earth','poison','dark','light','lightning','arcane','bleed','block','heal','crit','hurt'];
 for(const k of kinds)s.play(k);
 const bank=s.ctx.play.bank;assert.ok(bank&&bank.voices.size<=12,'active voices do not exceed cap');
 const before=s.counts().active;for(let i=0;i<30;i++)s.play('fire');assert.equal(s.counts().active,before,'same-element repeated hits coalesce');
 s.p.volume_master=0;s.ctx.music();assert.equal(bank.gain.gain.value,0,'master mute stops existing sounds immediately');assert.equal(bank.voices.size,0,'mute clears active effect sources');
});
check('accepted hit audio routed independently of visuals',()=>{
 const a=ui.slice(ui.indexOf(' function applyTargetDamage('),ui.indexOf(' function showEchoOfPastScreen('));
 assert.match(a,/playSfx\(/,'real resolved damage lacks SFX; must not attach only to visual fx because reduced motion or disabled particles must not mute audio');
});
check('volume controls include separate effect/music sliders',()=>{
 const a=ui.slice(ui.indexOf('function accountSettingsMarkup('),ui.indexOf('function openProfileTab(',ui.indexOf('function accountSettingsMarkup(')));
 assert.match(a,/data-setting="volume_effects"/);assert.match(a,/data-setting="volume_music"/);
});
if(failures.length){console.error(failures.length+' failed acceptance cases');process.exitCode=1}
