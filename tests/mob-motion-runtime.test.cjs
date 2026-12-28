'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const chapters=require('../configs/balance/chapters.json').chapters;
const path=require('node:path');
const src=()=>fs.readFileSync(path.join(__dirname,'../mob-motion.js'),'utf8');
test('every real chapter enemy and twenty alternate sentries resolve exact source anatomy',()=>{
 const M=require('../mob-motion.js'),found=[];
 for(const id of chapters.flatMap(c=>c.mobs)){
  const file='assets/characters/enemies/'+(id==='ash-imp'?'image_11':id)+'.png',p=M.profileFor(file,id);
  assert.ok(p,id);assert.ok(fs.existsSync(path.resolve(__dirname,'..',file)),file);found.push(p);
 }
 for(let i=0;i<20;i++){const p=M.profileFor('assets/characters/wardens/'+String(i).padStart(2,'0')+'.webp','sentry-'+i);assert.ok(p,'sentry-'+i);found.push(p);}
 for(const p of found){
  assert.ok(p.pieces.length>=2&&p.pieces.length<=3,p.key);
  for(const a of p.pieces){assert.ok(a.points.length>=4&&a.points.flat().every(x=>Number.isFinite(x)&&x>=0&&x<=100),p.key);assert.equal(a.pivot.length,2);}
  for(const mode of ['attack','hit','idle']){
   const frames=M.poseFrames(p,mode,'normal');assert.equal(frames.length,p.pieces.length);
   for(const f of frames){assert.equal(f[0].transform,'none');assert.equal(f.at(-1).transform,'none');assert.ok(f.some(k=>k.transform!=='none'));}
   assert.notDeepEqual(frames[0],frames.at(-1));
  }
 }
 assert.equal(M.profileFor('assets/characters/wardens/01.webp','warden-1'),null);
 assert.equal(M.profileFor('assets/characters/enemies/wolf.png','unknown'),null);
 for(const name of ['image_4','image_8','image_10','image_17'])assert.ok(M.profileFor('assets/characters/enemies/'+name+'.png','tactic-add-4'));
 assert.equal(M.profileFor('assets/characters/enemies/image_11.png','shadow-goblin').key,'ash-imp','fused form follows actual art, not old identity');
 const styles=found.map(p=>JSON.stringify(M.poseFrames(p,'attack','normal')));
 assert.equal(new Set(styles).size,found.length,'each artwork has its own calibrated timing and local choreography');
 assert.ok(new Set(found.map(p=>M.deathStyle(p.key))).size>=6,'distinct families collapse differently');
});
function makeFixture(){
 let seq=0,now=0;const handlers={},timers=new Map(),animations=[],media={matches:false,addEventListener(_,fn){this.change=fn;}};
 function el(tag){
  const classes=new Set(),props={};const n={tag,isConnected:true,dataset:{},style:{setProperty(k,v){props[k]=v},getPropertyValue(k){return props[k]||''},getPropertyPriority(){return''},removeProperty(k){delete props[k]}},
   classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)},children:[],
   append(x){x.parentElement=this;this.children.push(x)},remove(){this.isConnected=false;if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(c=>c!==this)},
   matches:s=>classes.has('new-enemy-img')&&s.includes('new-enemy-img'),closest:()=>({}),setAttribute(){},addEventListener(){},removeEventListener(){},
   getBoundingClientRect:()=>({left:0,top:0,width:150,height:150}),animate(k,opt){const a={keys:k,options:opt,cancel(){a.cancelled=true}};animations.push(a);return a;}};
  return n;
 }
 const body=el('body');body.matches=()=>false;
 const d={body,hidden:false,createElement:el,addEventListener(k,f){handlers[k]=f;}};
 function actor(id,file){
  const parent=el('div'),img=el('img');parent.classList.add('new-enemy-item');parent.dataset.enemyId=id;img.classList.add('new-enemy-img');img.src=img.currentSrc=file;Object.assign(img,{naturalWidth:466,naturalHeight:600,complete:true});parent.append(img);return{parent,img};
 }
 const ctx={document:d,matchMedia:()=>media,Element:function(){},CSS:{supports:()=>true},performance:{now:()=>now},getComputedStyle:()=>({objectPosition:'50% 100%',zIndex:'2'}),setTimeout:(fn,delay)=>{timers.set(++seq,{fn,at:now+delay});return seq;},clearTimeout:id=>timers.delete(id),addEventListener(){}};
 ctx.Element.prototype.animate=()=>{};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src(),ctx);
 const advance=ms=>{now+=ms;for(const [id,t] of [...timers])if(t.at<=now){timers.delete(id);t.fn()}};
 const receipt=(img,eventId,elapsed=0)=>handlers['tb:combat-animation']({target:img,detail:{className:'tb-enemy-attack-beast',eventId,duration:600,elapsed}});
 return {M:ctx.TowerboundMobMotion,actor,receipt,advance,animations,media,handlers,d,timers,ctx};
}
test('real accepted event splits one mob, keeps original pixels hidden, and cleans every temporary part',()=>{
 const f=makeFixture(),a=f.actor('ash-wolf','assets/characters/enemies/ash-wolf.png'),b=f.actor('spider-matron','assets/characters/enemies/spider-matron.png');
 a.img.style.setProperty('animation-name','previous-idle');f.receipt(a.img,'1');assert.equal(a.img.style.getPropertyValue('animation-name'),'none','source pose must be frozen before geometry is read');assert.equal(f.M.status().active,1);assert.ok(a.img.classList.contains('tb-mob-segment-original'));assert.equal(a.parent.children.length,2);
 const rig=a.parent.children.at(-1);assert.ok(rig.children.length>=3);assert.ok(f.animations.length>=2);assert.ok(f.animations.every(a=>a.keys.some(k=>k.transform!=='none')));
 f.receipt(a.img,'1');assert.equal(f.M.status().painted,1,'same receipt cannot restart a pose');
 f.receipt(b.img,'2');assert.equal(f.M.status().active,1);assert.equal(a.parent.children.length,1);assert.equal(a.img.classList.contains('tb-mob-segment-original'),false);assert.equal(a.img.style.getPropertyValue('animation-name'),'previous-idle','cleanup restores exactly the original inline animation');
 f.advance(1000);assert.equal(f.M.status().active,0);assert.equal(b.parent.children.length,1);assert.equal(b.img.classList.contains('tb-mob-segment-original'),false);
 f.media.matches=true;f.receipt(a.img,'3');assert.equal(f.M.status().active,0);
 f.media.matches=false;f.receipt(a.img,'4',500);assert.equal(f.M.status().active,0,'stale receipt must not attach');
 f.receipt(b.img,'1');assert.equal(f.M.status().active,0,'a late older receipt cannot restart a completed pose');
 f.receipt(a.img,'5');f.d.hidden=true;f.handlers.visibilitychange();assert.equal(f.M.status().active,0);
});

test('idle is one bounded local breath, never starts under another active rig and resets on departure',()=>{
 const f=makeFixture(),{img,parent}=f.actor('ash-wolf','assets/characters/enemies/ash-wolf.png');parent.classList.add('selected');
 const host={isConnected:true,querySelector:()=>img};
 f.ctx.TowerboundAAASpriteMotion={status:()=>({active:1})};f.M.sync(host);f.advance(1600);assert.equal(f.M.status().active,0);assert.equal(f.timers.size,0,'do not maintain an idle loop during another active pose');
 f.ctx.TowerboundAAASpriteMotion.status=()=>({active:0});f.M.sync(host);f.advance(1600);assert.equal(f.M.status().active,1);assert.equal(parent.children.at(-1).dataset.mobPose,'idle');
 f.advance(1750);assert.equal(f.M.status().active,0);assert.equal(f.timers.size,0,'idle breath retires without a continuous timer');
 f.M.sync(host);f.M.sync(null);f.advance(2000);assert.equal(f.M.status().active,0);
 const boss=f.actor('sentry-1','assets/characters/wardens/01.webp');boss.parent.classList.add('tb-boss-enemy');f.receipt(boss.img,9);assert.equal(f.M.status().active,0);
});
test('actual heavy, bleed, poison and feint actions use different local contact beats',()=>{
 const M=require('../mob-motion.js'),p=M.profileFor('assets/characters/enemies/ash-wolf.png','ash-wolf');
 const actions=['attack','boss_heavy','bleed','poison','adaptive_feint'];
 const variants=actions.map(a=>JSON.stringify(M.poseFrames(p,'attack','normal',a)));
 assert.equal(new Set(variants).size,actions.length);
 for(const a of actions)for(const track of M.poseFrames(p,'attack','normal',a))for(let i=1;i<track.length;i++)assert.ok(track[i].offset>track[i-1].offset);
 assert.deepEqual(M.poseFrames(p,'hit','block','boss_heavy'),M.poseFrames(p,'hit','block','attack'),'defensive response does not use attacker pose accent');
});
test('genuine enemy double strikes have two distinct contacts, ranged attacks hold aim and single attacks do not repeat',()=>{
 const M=require('../mob-motion.js'),p=M.profileFor('assets/characters/enemies/grave-archer.png','grave-archer');
 const single=M.poseFrames(p,'attack','normal','boss_single'),double=M.poseFrames(p,'attack','normal','boss_double');
 assert.equal(M.actionAccent('boss_double').id,'double');assert.ok(double[1].length>=7);assert.notDeepEqual(single,double);
 for(const a of double)for(let i=1;i<a.length;i++)assert.ok(a[i].offset>a[i-1].offset);
 const aimed=M.poseFrames(p,'attack','normal','attack');assert.ok(aimed[1].length>=6,'bow visibly pauses in aim before releasing');
});
test('mobile enemy hit response distinguishes poison shudder, bleed recoil, guarded brace and critical impact',()=>{
 const M=require('../mob-motion.js'),p=M.profileFor('assets/characters/enemies/rune-golem.png','rune-golem');
 const reactions=['normal','poison','bleed','block','critical'].map(r=>M.poseFrames(p,'hit',r));
 assert.equal(new Set(reactions.map(JSON.stringify)).size,5);
 for(const tracks of reactions)for(const track of tracks){assert.equal(track[0].transform,'none');assert.equal(track.at(-1).transform,'none');for(let i=1;i<track.length;i++)assert.ok(track[i].offset>track[i-1].offset);}
});
test('genuine ordinary mob collapse uses anchored source-art pieces with family-specific separate terminal motion',()=>{
 const f=makeFixture();
 for(const id of ['ash-imp','ash-wolf','rune-golem','grave-archer']){
  const file='assets/characters/enemies/'+(id==='ash-imp'?'image_11':id)+'.png',ghost=f.d.createElement('span');
  assert.ok(f.M.decorateDeath(ghost,file,id,false),id);
  assert.equal(ghost.dataset.mobPose,'death');assert.equal(ghost.dataset.mobIdentity,id);
  const parts=ghost.children.flatMap(n=>[n,...n.children]);assert.ok(parts.some(n=>n.className.includes('support')));
  assert.ok(parts.filter(n=>n.style.backgroundImage).every(n=>n.style.backgroundImage.includes(file)));
 }
 assert.equal(f.M.status().active,0,'a terminal ghost is not another live actor slot');
 f.media.matches=true;assert.equal(f.M.decorateDeath(f.d.createElement('span'),'ash-wolf.png','ash-wolf',false),false);
});

test('morphing the same mob image clears the old segmented source immediately, even while currentSrc still holds old pixels',()=>{
 const f=makeFixture(),{img}=f.actor('ash-wolf','ash-wolf.png');f.receipt(img,1);img.src='image_11.png';assert.equal(f.M.status().active,0);assert.equal(img.style.getPropertyValue('opacity'),'');
});
test('family choreography has ordered load/contact hold/recovery and returns to source rest',()=>{
 const M=require('../mob-motion.js'),ids=['shadow-goblin','rune-golem','ash-wolf','ash-imp','plague-witch','grave-archer'];
 const signatures=[];
 for(const id of ids){const p=M.profileFor(id==='ash-imp'?'image_11.png':id+'.png',id),frames=M.poseFrames(p,'attack','normal','attack');assert.ok(p);
  for(const f of frames){assert.ok(f.length>=6,id);assert.ok(f.every((v,i)=>!i||v.offset>f[i-1].offset),id+' strictly ordered');assert.equal(f.at(-1).transform,'none');}
  signatures.push(JSON.stringify(frames));
 }assert.equal(new Set(signatures).size,ids.length);
});
