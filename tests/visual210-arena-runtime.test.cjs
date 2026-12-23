'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const adjacent=path.join(__dirname,'visual210-arena.js');const source=fs.readFileSync(fs.existsSync(adjacent)?adjacent:path.resolve(__dirname,'..','visual210-arena.js'),'utf8');
function setup(ua=''){
 const rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
 const box=rect(10,20,400,380),artBox=rect(230,60,120,190),timers=new Map(),rafs=new Map();let seq=1,t=1000,changes,critical=false;
 class Node {
  constructor(cls='',r=box){this.className=cls;this.rect=r;this.children=[];this.dataset={};this.style={setProperty(n,v){this[n]=v},removeProperty(n){delete this[n]}};this.classList={contains:n=>this.className.split(' ').includes(n),add:n=>{this.className+=' '+n}};this.complete=true;this.naturalWidth=100;this.naturalHeight=180;this.alt='Настоящий страж';this.src='https://local.test/art/actual.webp';}
  get parentElement(){return this.parent||null}get isConnected(){return this===body||!!this.parent?.isConnected}
  append(...n){for(const c of n)this.appendChild(c)} appendChild(n){n.remove();this.children.push(n);n.parent=this;return n}
  prepend(n){n.remove();this.children.unshift(n);n.parent=this} remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}
  replaceChildren(){for(const n of [...this.children])n.remove()}setAttribute(){}matches(s){return s.split(',').some(x=>x.trim()==='img'?this.className.endsWith('-img'):this.classList.contains(x.trim().replace(/^\./,'')))}
  closest(s){if(this.matches(s))return this;return this.parent?.closest(s)||null}contains(n){return n===this||this.children.some(x=>x.contains(n))}
  querySelectorAll(s){if(s.startsWith(':scope > '))return this.children.filter(n=>n.matches(s.slice(9)));if(s.includes(' ')){const [a,b]=s.split(' ');return this.querySelectorAll(a).flatMap(x=>x.querySelectorAll(b));}return this.children.flatMap(x=>[...(x.matches(s)?[x]:[]),...x.querySelectorAll(s)]).filter((x,i,a)=>a.indexOf(x)===i)}
  querySelector(s){return this.querySelectorAll(s)[0]||null}getBoundingClientRect(){return this.rect}animate(){return {cancel(){}}}getAnimations(){return []}
  getContext(){return new Proxy({createRadialGradient(){return{addColorStop(){}}},getImageData:(x,y,w,h)=>({data:Uint8ClampedArray.from({length:w*h*4},(_,i)=>[180,70,120,255][i%4])})},{get:(obj,key)=>obj[key]||(()=>{})})}
 }
 const body=new Node('body'),wrap=new Node('new-battle-wrap'),field=new Node('new-battle-middle'),bg=new Node('tb-arena-bg-layer'),hero=new Node('new-hero-stage',rect(30,40,110,190)),foe=new Node('new-enemy-item tb-boss-enemy',artBox),hud=new Node('new-hero-side',rect(10,300,400,100)),art=new Node('new-enemy-img',artBox);
 hero.appendChild(new Node('new-hero-stage-img',hero.rect));foe.dataset.target='0';foe.appendChild(art);body.appendChild(wrap);wrap.append(bg,field);field.append(hero,foe,hud);bg.style.backgroundImage='url("https://local.test/arena/new-unrelated.webp")';
 const motion={matches:false,addEventListener(_,fn){changes=fn}},document={body,hidden:false,createdCanvas:0,createElement(tag){if(tag==='canvas')this.createdCanvas++;return new Node()},addEventListener(){}};
 const calls={mount:0,clear:0,ghost:0,cast:0,impact:0,death:0},window={document,navigator:{userAgent:ua},innerWidth:440,innerHeight:780,devicePixelRatio:1,location:{href:'https://local.test/',origin:'https://local.test'},performance:{now:()=>t},Image:class {set src(url){this.onload?.()}},MutationObserver:class{observe(){}disconnect(){}},matchMedia:()=>motion,setTimeout(fn){timers.set(seq,fn);return seq++},clearTimeout(i){timers.delete(i)},requestAnimationFrame(fn){rafs.set(seq,fn);return seq++},cancelAnimationFrame(i){rafs.delete(i)},addEventListener(){},TowerboundArena:{mount(){calls.mount++},clearFx(){calls.clear++},cast(){calls.cast++;return 9}},TowerboundAnim:Object.freeze({bossIntro(){},hitFx(){calls.impact++},deathBurst(){calls.death++},defeatGhost(){calls.ghost++}})};
 const battle={round:1,animCrit:false,enemies:[{index:0,hp:100,maxHp:100,alive:true,intent:{type:'attack'}}]};
 vm.runInNewContext(source,{window,URL,console,Date,Math});const api=window.TowerboundVisual210Arena;
 return {window,api,battle,field,foe,body,motion,calls,timers,rafs,change:()=>changes(),tick:(n=20)=>{t+=n;const a=[...rafs.values()];rafs.clear();a.forEach(fn=>fn(t));}};
}
test('real mounted actor effects: actual crit bit only, alpha disintegration, bounded cleanup and no battle mutation',()=>{
 const h=setup(),A=h.window.TowerboundArena,S=h.api;
 A.mount(h.field,h.battle);assert.equal(h.calls.mount,1);assert.equal(S.stats().shadows,2);assert.equal(S.stats().intros,1);assert.notDeepEqual([...S.palette()],['#d6c2a0','#8a8795']);assert.equal(h.body.querySelector('.v210-boss-intro').children[2].textContent,'Настоящий страж');
 const state=JSON.stringify(h.battle);A.burst(h.foe,90,'physical',false,false);assert.equal(S.stats().criticals,0);assert.equal(JSON.stringify(h.battle),state);assert.equal(h.body.querySelector('.v210-damage-value').dataset.v210Critical,'false');h.battle.animCrit=true;A.burst(h.foe,1,'fire',false,false);assert.equal(S.stats().criticals,1);assert.equal(h.body.querySelectorAll('.v210-damage-value').at(-1).dataset.v210Critical,'true');
 h.battle.animCrit=false;A.burst(h.foe,1,'physical',true,false);assert.equal(S.stats().disintegrations,1);assert.ok(S.stats().tiles>0&&S.stats().tiles<=54);
 h.window.TowerboundAnim.defeatGhost(h.foe);assert.equal(h.calls.ghost,0);h.window.TowerboundAnim.defeatGhost(h.foe);assert.equal(h.calls.ghost,1);
 for(let i=0;i<20;i++)A.burst(h.foe,1,'physical',false,false);assert.equal(S.stats().activeJobs,9);assert.ok(S.stats().peakJobs<=9);h.tick();assert.ok(S.stats().frames>0);
 A.mount(null,null);assert.equal(S.stats().depth,false);assert.equal(S.stats().activeJobs,0);assert.equal(S.stats().timers,0);assert.equal(h.rafs.size,0);assert.equal(h.timers.size,0);assert.equal(A.cast(),9);
});
test('reduced motion keeps static damage, no animated job; danger actual intent and no fake label',()=>{
 const h=setup(),A=h.window.TowerboundArena,S=h.api;h.motion.matches=true;h.battle.enemies[0].intent={type:'boss_heavy'};A.mount(h.field,h.battle);assert.equal(S.stats().threats,1);assert.equal(h.body.querySelector('.v210-arena-depth').dataset.v210Danger,'true');
 h.battle.animCrit=false;A.burst(h.foe,100,'physical',true,false);assert.equal(S.stats().criticals,0);assert.equal(S.stats().activeJobs,0);assert.equal(S.stats().activeRaf,false);assert.equal(h.body.querySelector('.v210-damage-value').classList.contains('v210-damage-static'),true);assert.equal(S.stats().disintegrations,0);A.clearFx();assert.equal(h.calls.clear,1);assert.equal(S.stats().timers,0);
});

test('first mount before layout: shadows attach on next genuine layout and deferred work is cancelled',()=>{
 const h=setup(),A=h.window.TowerboundArena,arts=h.field.querySelectorAll('.new-hero-stage-img,.new-enemy-img'),rects=arts.map(x=>x.rect);
 arts.forEach(x=>{x.rect={left:0,top:0,right:0,bottom:0,width:0,height:0}});
 A.mount(h.field,h.battle);assert.equal(h.api.stats().shadows,0);assert.ok(h.rafs.size>0);
 arts.forEach((x,i)=>{x.rect=rects[i]});h.tick();assert.equal(h.api.stats().shadows,2);
 A.mount(null,null);assert.equal(h.rafs.size,0);assert.equal(h.timers.size,0);
});

test('WebKit normal motion uses DOM-only effects, real crit and fatal receipt, zero canvases or actor observer',()=>{
 const h=setup('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Safari/605.1.15'),A=h.window.TowerboundArena,S=h.api;A.mount(h.field,h.battle);
 assert.equal(S.stats().compact,true);assert.equal(h.body.querySelector('.v210-arena-depth').dataset.v210Compact,'true');assert.equal(h.body.querySelector('.v210-silhouette-light'),null);
 assert.equal(h.rafs.size,0);assert.equal(h.window.document.createdCanvas,0);assert.equal(S.stats().shadows,2);assert.ok(h.body.querySelector('.v210-shadow').style['--v210-halo-w']);
 h.battle.animCrit=true;A.burst(h.foe,9,'physical',false,false);assert.equal(S.stats().criticals,1);assert.equal(h.body.querySelector('.v210-damage-value').dataset.v210Critical,'true');
 h.battle.animCrit=false;A.burst(h.foe,1,'physical',true,false);assert.equal(S.stats().compactFatal,1);assert.ok(h.body.querySelector('.v210-compact-ash'));assert.equal(S.stats().disintegrations,0);assert.equal(S.stats().tiles,0);
 A.burst(h.foe,1,'physical',false,false);assert.equal(S.stats().activeJobs,0);assert.equal(S.stats().peakJobs,0);assert.equal(S.stats().peakCanvasPixels,0);assert.equal(h.window.document.createdCanvas,0);assert.equal(h.calls.clear,0);
 h.tick(33);assert.equal(S.stats().frames,0);assert.equal(h.rafs.size,0);assert.ok(h.body.querySelectorAll('.v210-compact-mark').length<=2);
 A.mount(null,null);assert.equal(h.rafs.size,0);assert.equal(h.timers.size,0);
});
test('compact support and attack casts never invoke legacy raster; impacts deduplicate exact landed hits only',()=>{
 const h=setup('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Safari/605.1.15'),A=h.window.TowerboundArena,S=h.api;A.mount(h.field,h.battle);
 A.cast(h.foe,'bishop','holy',false,true);assert.equal(h.calls.cast,0);assert.equal(S.stats().compactSupportCasts,1);assert.equal(S.stats().activeJobs,0);assert.ok(h.body.querySelector('.v210-compact-ring'));
 A.cast(h.foe,'assassin','bleed',false,false);assert.equal(h.calls.cast,0);assert.equal(S.stats().compactCasts,2);assert.equal(S.stats().activeJobs,0);assert.ok(h.body.querySelector('.v210-compact-trail').style['--v210-mark-angle']);
 const rect=h.foe.querySelector('.new-enemy-img').getBoundingClientRect();A.burst(h.foe,12,'physical',false,false);h.window.TowerboundAnim.hitFx(rect,null,{type:'physical'},false,false);
 assert.equal(S.stats().compactImpacts,1);assert.equal(h.calls.impact,0);
 h.window.TowerboundAnim.hitFx({...rect,left:12},null,{type:'fire'},false,false);assert.equal(S.stats().compactImpacts,2);assert.equal(h.calls.impact,0);assert.ok(h.body.querySelectorAll('.v210-compact-mark').length<=2);
 A.burst(h.foe,1,'physical',true,false);h.window.TowerboundAnim.deathBurst(rect);assert.equal(h.calls.death,0);assert.equal(S.stats().compactFatal,1);assert.equal(h.window.document.createdCanvas,0);
 A.mount(null,null);assert.equal(h.rafs.size,0);assert.equal(h.timers.size,0);assert.equal(S.stats().layer,false);
});
