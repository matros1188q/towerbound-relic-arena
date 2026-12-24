'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const repo=process.env.TOWERBOUND_REPO||process.cwd(),source=fs.readFileSync(path.join(repo,'class-2d-rigs.js'),'utf8'),keys=['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'];
function env(){
 let heroes=[],images=[],frames=new Map(),seq=0,draws=[],time=0;const noop=()=>{},listeners={},media={matches:false,addEventListener(k,f){this[k]=f;}};
 function el(type='div'){const classes=new Set();return{type,dataset:{},style:{},children:[],isConnected:true,scrollLeft:0,scrollTop:0,classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},getContext:()=>({drawImage:noop,clearRect:noop}),appendChild(n){this.children.push(n);n.parent=this;},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.isConnected=false;},addEventListener:noop,removeEventListener:noop,getBoundingClientRect:()=>({left:0,top:0,width:150,height:267}),closest(){return null;}};}
 const document={readyState:'complete',hidden:false,head:el(),documentElement:el(),createElement:el,querySelectorAll:()=>heroes,addEventListener:(k,f)=>listeners[k]=f};
 class Img{constructor(){images.push(this);this.naturalWidth=1000;this.naturalHeight=1778;} }
 class MO{observe(){}disconnect(){}}
 const w={document,Image:Img,ResizeObserver:MO,MutationObserver:MO,matchMedia:()=>media,queueMicrotask:fn=>fn(),getComputedStyle:()=>({position:'relative',filter:'none'}),performance:{now:()=>time},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id),TowerboundArena:{mesh(_c,_t,v,tr,p){draws.push({v,tr,p});return true;}},console};
 w.window=w;vm.createContext(w);vm.runInContext(source.replace('})(window);','window.__rigQA={FP,validateFemaleProfile,femaleBones,femalePose,resolve};})(window);'),w);
 function hero(k,branch='',gender='female',src=null){const stage=el(),img=el('img');stage.dataset={heroClass:k,heroGender:gender,heroBranch:branch};img.src=src||('https://fixture/assets/characters/female/'+k+'.webp');img.naturalWidth=1000;img.naturalHeight=1778;img.closest=s=>s==='.new-hero-stage'?stage:null;img.parent=stage;heroes.push(img);return{img,stage};}
 function frame(t){time=t;const jobs=[...frames];frames.clear();for(const [,f]of jobs)f(t);}
 return{w,hero,images,frames,draws,media,listeners,frame,api:w.TowerBoundClassRigs,qa:w.__rigQA,remove(i){heroes[i].isConnected=false;heroes=heroes.filter((_,n)=>n!==i);}};
}
test('exact source dispatch: 7 base female images + bleed, foreign/unknown stays static, male preserved',()=>{const f=env();assert.equal(f.api.femaleProfiles().length,28);for(const k of keys){let {img}=f.hero(k,'any');assert.equal(f.api.inspect(img).female,true);assert.equal(f.api.inspect(img).k,k);}const a=f.hero('assassin','bleed','female','https://fixture/assets/characters/female/specializations/assassin-bleed.webp');assert.equal(f.api.inspect(a.img).female,true);a.stage.dataset.heroBranch='poison';assert.equal(f.api.inspect(a.img),null);const b=f.hero('bishop','','female','https://fixture/assets/characters/female/assassin.webp');assert.equal(f.api.inspect(b.img),null);const m=f.hero('bishop','healing','male','https://fixture/assets/characters/specializations/bishop-healing.png');assert.equal(f.api.inspect(m.img).female,false);f.w.__TB_ASSASSIN_RIG_V1__=true;assert.equal(f.api.inspect(f.hero('assassin','','male','https://fixture/assets/characters/base/assassin-base.png').img),null);});
test('all profiles valid and source files shipped; actual mount first successful frame and rigid grip geometry',()=>{const meshes={};
 for(const [key,p] of Object.entries(env().qa.FP)){assert.ok(fs.existsSync(path.join(repo,'assets/characters/female',key)),key);const f=env();const {img}=f.hero(p.classId,p.branch||'', 'female','https://fixture/assets/characters/female/'+key);f.api.scan();const rig=img.__tbRig;assert.ok(rig,key);assert.equal(img.classList.contains('tb-class-rig-source'),false);assert.equal(f.draws.length,0);f.images[0].onload();assert.equal(img.classList.contains('tb-class-rig-source'),true);assert.ok(f.draws.length);
  const a=f.draws.at(-1),v=a.v;assert.equal(v.length,25*31);assert.equal(a.tr.length,24*30*2);rig.play('attack');f.frame(195);const b=f.draws.at(-1);meshes[key]={src:a.v.map(v=>v.p),tri:a.tr,points:b.p};assert.ok(b.p.some((pt,i)=>Math.hypot(pt[0]-a.p[i][0],pt[1]-a.p[i][1])>.1),key+' nonstatic attack');
  const rigid=v.map((x,i)=>({x,i})).filter(o=>o.x.w.length===1&&o.x.w[0][1]===1&&/Hand$/.test(o.x.w[0][0]));assert.ok(rigid.length>=2,key+' grip vertices');
  const pair=rigid.find(x=>rigid.some(y=>x.i!==y.i&&x.x.w[0][0]===y.x.w[0][0]));const other=rigid.find(y=>y.i!==pair.i&&y.x.w[0][0]===pair.x.w[0][0]);const len=pts=>Math.hypot(pts[pair.i][0]-pts[other.i][0],pts[pair.i][1]-pts[other.i][1]);assert.ok(Math.abs(len(a.p)-len(b.p))<1e-5,key+' grip stays rigid');
  for(const [i,x] of v.entries())if(x.p[1]>412&&!x.w.length)assert.deepEqual(b.p[i],a.p[i],key+' grounded lower pixels');
  rig.play('hit');f.frame(275);rig.play('death');f.frame(1500);assert.equal(rig.mode,'dead');assert.equal(rig.cv.style.opacity,'1');f.remove(0);f.api.scan();assert.equal(f.api.activeCount(),0);assert.equal(img.classList.contains('tb-class-rig-source'),false);
 }
 if(process.env.TB_RIG_MESH_OUT)fs.writeFileSync(process.env.TB_RIG_MESH_OUT,JSON.stringify(meshes));
});
test('failure leaves original visible; stale source decode, motion toggle and detach cannot leak rigs',()=>{
 const f=env(),{img,stage}=f.hero('assassin','bleed');f.api.scan();let rig=img.__tbRig;let stale=f.images[0].onload;img.src='https://fixture/assets/characters/female/specializations/assassin-bleed.webp';f.api.scan();assert.ok(rig.dead);stale();assert.equal(img.classList.contains('tb-class-rig-source'),false);
 const newRig=img.__tbRig;f.images[1].onload();assert.equal(img.classList.contains('tb-class-rig-source'),true);f.media.matches=true;f.media.change();assert.ok(newRig.dead);assert.equal(f.api.activeCount(),0);assert.equal(img.classList.contains('tb-class-rig-source'),false);
 f.media.matches=false;f.media.change();assert.ok(img.__tbRig);img.src='https://fixture/assets/characters/female/assassin.webp?broken';f.api.scan();f.images.at(-1).onerror();assert.equal(f.api.activeCount(),0);assert.equal(img.classList.contains('tb-class-rig-source'),false);f.api.scan();assert.equal(f.api.activeCount(),0);
 img.src='https://fixture/assets/characters/female/assassin.webp?restored';f.api.scan();assert.equal(f.api.activeCount(),1);f.w.document.hidden=true;f.listeners.visibilitychange();assert.equal(f.api.activeCount(),0);assert.equal(img.classList.contains('tb-class-rig-source'),false);
});
test('actual art resolver uses shipped female branch, unsupported branch falls back female base; no male path change',()=>{
 const ui=fs.readFileSync(path.join(repo,'rpg-rework-ui.js'),'utf8');const a=ui.indexOf('const FEMALE_HERO_ART_CLASSES='),b=ui.indexOf('const creationDescriptions=',a);const ctx=vm.createContext({window:{},CHARACTER_ART_ROOT:'./assets/characters/',specializationArtPath:(k,b)=>'male/'+k+'-'+b,baseArt:k=>'base/'+k,portrait:k=>'portrait/'+k,esc:String});vm.runInContext(ui.slice(a,b),ctx);
 assert.equal(ctx.characterArt({gender:'female',classId:'assassin',branch:'bleed'}),'./assets/characters/female/specializations/assassin-bleed.webp');assert.equal(ctx.characterArt({gender:'female',classId:'assassin',branch:'poison'}),'./assets/characters/female/specializations/assassin-poison.webp');assert.equal(ctx.characterArt({gender:'female',classId:'assassin',branch:'unknown'}),'./assets/characters/female/assassin.webp');assert.equal(ctx.characterArt({gender:'male',classId:'assassin',branch:'bleed'}),'male/assassin-bleed');assert.match(ctx.heroArtFallbackAttrs({gender:'female',classId:'assassin',branch:'bleed'}),/female\/assassin.webp/);const hero={gender:'female',classId:'assassin',branch:'bleed'},shared=ctx.window.TowerboundCharacterArt;assert.equal(shared.fullBody(hero),ctx.characterArt(hero));assert.equal(shared.portrait(hero),'./assets/characters/female/portrait-assassin.webp');assert.equal(shared.fallback(hero),'./assets/characters/female/assassin.webp');
});
test('21 specialization clips differ and all branch images resolve through canonical branches',()=>{
 const f=env(),poses=new Set();let count=0;for(const [key,p] of Object.entries(f.qa.FP))if(p.branch){count++;const h=f.hero(p.classId,p.branch,'female','https://fixture/assets/characters/female/'+key);assert.equal(f.api.inspect(h.img).female,true);assert.ok(f.qa.validateFemaleProfile(p));poses.add(JSON.stringify(f.qa.femalePose(p,'attack',.46)));h.stage.dataset.heroBranch='foreign';assert.equal(f.api.inspect(h.img),null);}
 assert.equal(count,21);assert.equal(poses.size,21);
});
test('decode before actual DOM image layout never hides source; late source load/resize reveals positioned canvas',()=>{
 const f=env(),{img,stage}=f.hero('dragonkin','ice_dragon','female','https://fixture/assets/characters/female/specializations/dragonkin-ice_dragon.webp');img.naturalWidth=0;img.naturalHeight=0;img.getBoundingClientRect=()=>({left:0,top:0,width:0,height:0});
 f.api.scan();const rig=img.__tbRig;assert.ok(rig);assert.equal(img.classList.contains('tb-class-rig-source'),false);
 f.images[0].onload();assert.equal(rig.loaded,true);assert.equal(img.classList.contains('tb-class-rig-source'),false,'decoded but unpositioned canvas must not hide source');
 img.naturalWidth=1000;img.naturalHeight=1778;img.getBoundingClientRect=()=>({left:5,top:10,width:160,height:285});
 // Source layout arrives after separate texture decoder; load observer triggers retry.
 rig.onImageLoad();assert.equal(img.classList.contains('tb-class-rig-source'),true);assert.match(rig.wrap.style.cssText,/width:160px;height:285px/);assert.ok(Math.abs(parseFloat(rig.cv.style.cssText.match(/width:([^;]+)/)[1])-160)<.01);assert.ok(Math.abs(parseFloat(rig.cv.style.cssText.match(/height:([^;]+)/)[1])-284.48)<.01);
 // Temporary zero layout must again show source, resize later restores rig.
 stage.getBoundingClientRect=()=>({left:0,top:0,width:0,height:0});rig.resize();assert.equal(img.classList.contains('tb-class-rig-source'),false);
 stage.getBoundingClientRect=()=>({left:0,top:0,width:170,height:310});rig.resize();assert.equal(img.classList.contains('tb-class-rig-source'),true);rig.restore();assert.equal(img.classList.contains('tb-class-rig-source'),false);
});
test('female accepted attack renders meaningful pose immediately even if next rAF is after clip',()=>{
 const f=env(),{img}=f.hero('assassin','bleed','female','https://fixture/assets/characters/female/specializations/assassin-bleed.webp');f.api.scan();f.images[0].onload();
 const rig=img.__tbRig,first=f.draws.at(-1),count=f.draws.length;rig.from('tb-attack-assassin',true);
 assert.equal(rig.mode,'attack');assert.equal(f.draws.length,count+1,'attack must paint even if rAF is throttled');
 const attack=f.draws.at(-1);assert.ok(attack.p.some((pt,i)=>Math.hypot(pt[0]-first.p[i][0],pt[1]-first.p[i][1])>.1));
 f.frame(50);assert.deepEqual(f.draws.at(-1).p,attack.p,'first scheduled frame before wind-up must not jump backwards');
 f.frame(1000);assert.equal(rig.mode,'idle','existing real-time clip expiry remains');
});
test('P5 existing male mesh holds genuine windup and impact when RAF skips past duration',()=>{
 const f=env();f.w.TowerboundVisual210RigDirection=require(path.join(repo,'visual210-rig-direction.js'));
 const {img}=f.hero('bishop','exorcism','male','https://fixture/assets/characters/image_2-Photoroom(1).png');
 f.api.scan();f.images[0].onload();
 const rig=img.__tbRig;assert.ok(rig);const before=f.draws.length;
 rig.from('tb-attack-bishop',true);assert.equal(f.draws.length,before,'no new synchronous male mesh draw');
 f.frame(1000);assert.equal(rig.mode,'attack');assert.equal(rig.attackPainted,1);
 const first=f.draws.at(-1).p;
 f.frame(2200);assert.equal(rig.mode,'attack');assert.equal(rig.attackPainted,2);
 const second=f.draws.at(-1).p;
 assert.ok(second.some((pt,i)=>Math.hypot(pt[0]-first[i][0],pt[1]-first[i][1])>.1),'two actual destination vertex frames');
 f.frame(3400);assert.equal(rig.mode,'idle','ordinary recovery after required poses');
});
test('P5 established female immediate windup followed by actual impact under delayed RAF',()=>{
 const f=env();f.w.TowerboundVisual210RigDirection=require(path.join(repo,'visual210-rig-direction.js'));
 const {img}=f.hero('assassin','bleed','female','https://fixture/assets/characters/female/specializations/assassin-bleed.webp');
 f.api.scan();f.images[0].onload();const rig=img.__tbRig;
 rig.from('tb-attack-assassin',true);assert.equal(rig.attackPainted,1);const first=f.draws.at(-1).p;
 f.frame(1000);assert.equal(rig.mode,'attack');assert.equal(rig.attackPainted,2);
 const second=f.draws.at(-1).p;
 assert.ok(second.some((pt,i)=>Math.hypot(pt[0]-first[i][0],pt[1]-first[i][1])>.1));
 f.frame(2200);assert.equal(rig.mode,'idle');
});
