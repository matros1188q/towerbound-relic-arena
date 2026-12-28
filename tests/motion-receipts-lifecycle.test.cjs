'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('rpg-rework-ui.js','utf8'),combat=fs.readFileSync('combat-animations.js','utf8'),arena=fs.readFileSync('arena-light.js','utf8');
function playCardFixture(){
 const hero={id:'h',classId:'assassin',hand:[{id:'strike'}],discard:[]};
 const enemy={index:1,alive:true,hp:10},battle={actor:{type:'player'},enemies:[enemy],enemy,targetIndex:1,cardsPlayedThisTurn:0,fastBattle:false};
 const calls=[],node={classList:{add(){}}};let accept=true;
 const c={CARD_DATABASE:{strike:{id:'strike',classId:'common'},foreign:{id:'foreign',classId:'shaman'}},battle,screen:'battle',selectedStage:1,routeChoice:null,postBattleSummary:null,trainingSession:true,towerFloorSession:null,engine:{state:{}},pendingCardTimer:0,pendingCardAction:null,root:{querySelector:()=>node},live:()=>hero,cardChoiceOptions:()=>[],cardChoiceView:card=>card,previewCardOutcome:()=>({}),cardEffects:()=>({damage:1}),isAttackCard:()=>true,cardVisualElement:()=> 'physical',combatActorElement:x=>x,
  window:{TowerboundArena:{cast:(target,...rest)=>calls.push({kind:'cast',target,accepted:battle.cardsPlayedThisTurn,...rest})},TowerboundVisual210Cards:{capture:()=>({}),accepted:()=>calls.push({kind:'accepted'})},TowerboundVisual210CombatCinema:{reset(){},commit(){}}},
  setTimeout:()=>1,clearTimeout(){},playSfx(){},save(){},render(){},notify(){},recoverBattleControl(){},console:{warn(){},error(){}},endPlayerTurn(){},resolveCardPlay(){if(accept){battle.cardsPlayedThisTurn++;hero.discard.push(hero.hand.shift());calls.push({kind:'resolved'});}}};
 vm.createContext(c);const a=ui.indexOf('function playCard(cardIndex)'),b=ui.indexOf('function triggerAncientRelicProc(',a);assert.ok(a>0&&b>a);const scope=ui.split('\n').find(x=>x.trimStart().startsWith('function deckClassScope('));assert.ok(scope);vm.runInContext(scope+'\n'+ui.slice(a,b),c);
 return{c,hero,battle,calls,fire(){const cb=c.pendingCardAction;c.pendingCardAction=null;cb();},reject(){accept=false;}};
}
test('foreign class card cannot schedule or cast even if present in legacy hand',()=>{const f=playCardFixture();f.hero.hand[0]={id:'foreign'};assert.equal(f.c.playCard(0),false);assert.equal(f.calls.length,0);assert.equal(f.hero.hand[0].id,'foreign');});
test('no class cast before accepted resolution or if scheduled target changed',()=>{
 const f=playCardFixture();assert.equal(f.c.playCard(0),true);assert.equal(f.calls.length,0,'preview cannot cast');f.battle.targetIndex=2;f.fire();assert.equal(f.calls.length,0,'cancelled target cannot cast');
});
test('accepted cast follows actual receipt once; rejected resolver emits nothing',()=>{
 const f=playCardFixture();f.c.playCard(0);assert.equal(f.calls.length,0);f.fire();assert.deepEqual(f.calls.map(x=>x.kind),['resolved','cast','accepted']);assert.equal(f.calls[1].accepted,1);
 const g=playCardFixture();g.reject();g.c.playCard(0);g.fire();assert.equal(g.calls.length,0,'unchanged resolver receipt cannot cast');
});
function fixture(src){
 let media={matches:false,addEventListener(_,fn){media.change=fn;}},time=0,seq=0;const frames=new Map(),timers=new Map(),handlers={},observers=[],animations=[];
 const el=(tag='div')=>{let classes=new Set();const elements=[];const n={tag,isConnected:true,dataset:{},style:{setProperty(){},removeProperty(){}},classList:{add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)}},children:elements,appendChild(x){x.parent=this;elements.push(x);return x},prepend(x){x.parent=this;if(elements.includes(x))elements.splice(elements.indexOf(x),1);elements.unshift(x)},remove(){this.isConnected=false;if(this.parent){let i=this.parent.children.indexOf(this);if(i>=0)this.parent.children.splice(i,1)}},setAttribute(){},addEventListener(){},removeEventListener(){},dispatchEvent(){},getBoundingClientRect:()=>({left:0,top:0,width:150,height:267}),querySelector(){return null;},querySelectorAll(){return[]},closest(){return null;},getContext:()=>({drawImage(){},clearRect(){}}),animate(_k,opt){const a={id:opt?.id,canceled:false,cancel(){a.canceled=true;}};animations.push(a);return a},getAnimations(){return animations.filter(a=>!a.canceled)}};return n;};
 const document={body:el('body'),head:el('head'),documentElement:el('html'),readyState:'complete',hidden:false,createElement:el,querySelector(){return null},querySelectorAll(){return[]},addEventListener(k,fn){(handlers[k]??=[]).push(fn)}};
 class MO{constructor(fn){this.fn=fn;observers.push(this)}observe(){}disconnect(){}};
 const w={document,matchMedia:()=>media,MutationObserver:MO,ResizeObserver:MO,Image:function(){},performance:{now:()=>time},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq},cancelAnimationFrame:id=>frames.delete(id),setTimeout:fn=>{timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id),queueMicrotask:fn=>fn(),getComputedStyle:()=>({position:'relative',filter:'none'}),Element:function(){},addEventListener(){},CustomEvent:function(){},console};w.Element.prototype.animate=()=>{};w.window=w;vm.createContext(w);vm.runInContext(src,w);
 return{w,document,media,frames,timers,observers,animations,el,emit(k){for(const fn of handlers[k]||[])fn()},changed(){observers.forEach(o=>o.fn([]));}};
}
test('low graphics suppresses CSS actor poses and decorative banners via both real settings classes',()=>{
 for(const klass of ['tbp-low-effects','tbv2199-low']){const f=fixture(combat),hero=f.el('img'),actor=f.el();actor.querySelector=()=>hero;f.document.body.classList.add(klass);f.w.TowerboundAnim.classAttack(actor,'assassin','bleed',1,0);assert.equal(hero.classList.contains('tb-attack-assassin'),false,klass+' must not start pose');f.w.TowerboundAnim.banner('test','boss');assert.equal(f.document.body.children[0]?.children.length,0,klass+' must not mount banner');}
});
test('mount does not stack a perpetual WAAPI breath on existing CSS idle motion',()=>{
 const f=fixture(arena),field=f.el(),img=f.el('img');img.parentElement={dataset:{enemyRole:'tank'}};field.querySelectorAll=()=>[img];const scene={};f.document.querySelectorAll=()=>[img];
 f.w.TowerboundArena.mount(field,scene);f.w.TowerboundArena.mount(field,scene);assert.equal(f.animations.filter(a=>a.id==='tbBreath'&&!a.canceled).length,0,'CSS idle is the sole animator; mount must not create redundant WAAPI breath');f.document.body.classList.add('tbv2199-low');f.changed();assert.equal(f.animations.filter(a=>a.id==='tbBreath'&&!a.canceled).length,0,'low graphics removes running breath');
});
test('both actual mesh engines tear down and remount when compact graphics or OS motion preference changes',()=>{
 for(const klass of ['tbp-low-effects','tbv2199-low'])for(const [file,klassId] of [['assassin-2d-rig.js','assassin'],['class-2d-rigs.js','bishop']]){
  const f=fixture(fs.readFileSync(file,'utf8')),img=f.el('img'),stage=f.el();stage.dataset={heroClass:klassId,heroGender:'male',heroBranch:''};img.src='https://fixture/assets/characters/base/'+klassId+'-base.png';img.naturalWidth=512;img.naturalHeight=512;img.closest=s=>s==='.new-hero-stage'?stage:null;img.getAttribute=()=>img.src;f.document.querySelectorAll=()=>[img];const api=klassId==='assassin'?f.w.TowerBoundAssassinRig:f.w.TowerBoundClassRigs;const mounted=()=>klassId==='assassin'?img.__tbAssassinRig:img.__tbRig;
  api.scan();const first=mounted();assert.ok(first&&!first.dead,file+' mounted');assert.ok(f.frames.size>0);f.document.body.classList.add(klass);api.scan();assert.equal(first.dead,true,file+' tears down loop for '+klass);assert.equal(f.frames.size,0);assert.equal(mounted(),null);f.document.body.classList.remove(klass);api.scan();const second=mounted();assert.ok(second&&second!==first&&!second.dead,file+' remount');f.media.matches=true;api.scan();assert.equal(second.dead,true,file+' honors reduce changes');assert.equal(f.frames.size,0);
 }
});
test('native low effects still shows the real damage value with no moving particles',()=>{
 const f=fixture(arena),img=f.el('img'),actor=f.el();actor.matches=()=>false;actor.querySelector=()=>img;f.document.body.classList.add('tbv2199-low');f.w.TowerboundArena.burst(actor,13,'physical',false,false);const n=f.document.body.children.find(n=>n.className==='tb-strike-value');assert.equal(n?.textContent,'−13','preserve true damage feedback');assert.equal(f.animations.length,0);assert.equal(f.frames.size,0);
});
test('enhanced arena uses the same setting as native arena; ambient particles stop in compact graphics',()=>{
 const s=fs.readFileSync('visual210-arena.js','utf8'),m=s.match(/const motion=[^;]+,reduced=\(\)=>.+?,visible=/);assert.ok(m);const expression=m[0].slice(0,-9)+';result=!!reduced();';
 for(const klass of ['tbp-low-effects','tbv2199-low']){const c={w:{matchMedia:()=>({matches:false})},d:{body:{classList:{contains:x=>x===klass}}},result:false};vm.runInNewContext(expression,c);assert.equal(c.result,true,klass);}
 const css=fs.readFileSync('towerbound-combat-atmosphere.css','utf8');assert.match(css,/body:is\(\.tbp-low-effects,\.tbv2199-low\)[\s\S]*?\.tb-vault-light i\{display:none/);
});
