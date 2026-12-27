'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=require('../aaa-perspective-motion.js'),root=path.join(__dirname,'..','assets','characters','rear');
const branches={assassin:['bleed','execution','poison'],bishop:['buffs','exorcism','healing'],dragonkin:['black_dragon','fire_dragon','ice_dragon'],destroyer:['fists','greatsword','wand_shield'],duelist:['dual_swords','rapier','sword_shield'],elemental:['darkness','earth','water'],shaman:['dark_gods','nature','spirits']};
const neutral=f=>f[0].transform==='none'&&f.at(-1).transform==='none';
function checkPose(p){
 assert.ok(p.torso.length>=4&&p.head.length>=4&&p.arm.length>=4);
 for(const group of Object.values(p)){assert.ok(neutral(group));for(let i=1;i<group.length;i++)assert.ok(group[i].offset>group[i-1].offset&&group[i].offset<=1);}
}
test('all 56 approved rear images use authored head and waist geometry instead of weapon-biased alpha bounds',()=>{
 let count=0,arms=0,rigid=0;for(const [classId,bs] of Object.entries(branches))for(const gender of ['male','female'])for(const branch of ['',...bs]){
  const key=gender+'-'+classId+(branch?'-'+branch:''),file=path.join(root,branch?'specializations':'',key+'.webp');
  assert.ok(fs.existsSync(file),key);
  const p=R.profileFor(file,{hero:true,classId});assert.ok(p?.heroGeometry,key+' authored geometry');
  assert.ok(p.cx>=25&&p.cx<=80&&p.neck>=12&&p.hip>=33&&p.hip-p.neck>=10,key);
  assert.ok(p.headLeft<p.cx&&p.headRight>p.cx,key);
  assert.ok(!p.arm||!p.weapon,key+' bounded layer count');
  for(const mask of [p.arm,p.weapon].filter(Boolean)){assert.ok(mask.points.length>=4,key);assert.ok(mask.points.every(v=>v.length===2&&v.every(n=>n>=0&&n<=100)),key);}
  arms+=Number(!!p.arm);rigid+=Number(!!p.weapon);count++;
 }
 assert.equal(count,56);assert.ok(arms>=17,'expanded separately traced arm coverage');assert.ok(rigid>=12,'long weapon masks avoid chopping through shafts');
 assert.notEqual(R.profileFor('male-destroyer-greatsword.webp',{hero:true,classId:'destroyer'}).cx,50,'large sword biases image midpoint');
});
test('28 class/branch attacks have real distinct anticipation/contact/recovery and bounded support/block/evade poses',()=>{
 const seen=new Set();for(const [c,bs] of Object.entries(branches))for(const b of ['',...bs]){
  const attack=R.poseFrames(c,'attack',b),support=R.poseFrames(c,'support',b),block=R.poseFrames(c,'block',b),hit=R.poseFrames(c,'hit',b),evade=R.poseFrames(c,'evade',b);
  for(const p of [attack,support,block,hit,evade,R.poseFrames(c,'ultimate',b),R.poseFrames(c,'finisher',b)])checkPose(p);
  assert.equal(new Set([attack,support,block,hit,evade].map(JSON.stringify)).size,5,c+' '+b);
  seen.add(JSON.stringify(attack.torso));
 }
 assert.equal(seen.size,28,'every branch moves more than just its arm');
 assert.equal(typeof R.support,'function');
 assert.notDeepEqual(R.poseFrames('duelist','attack','rapier',false,{armSide:'left'}).arm,R.poseFrames('duelist','attack','rapier',false,{armSide:'right'}).arm);
});
test('actual rig attachment/WAAPI dispatch: arm and rigid staff, fixed legs, support, cap and stale receipts',()=>{
 const vm=require('node:vm'),listeners={},motionListeners={},timers=new Map();let seq=0;
 const motion={matches:false,addEventListener(k,f){motionListeners[k]=f;}};
 function style(){const vals={},priorities={};return {getPropertyValue:k=>vals[k]||'',getPropertyPriority:k=>priorities[k]||'',setProperty(k,v,p=''){vals[k]=v;priorities[k]=p;},removeProperty(k){delete vals[k];delete priorities[k];}};}
 class El{
  constructor(tag){this.tagName=tag;this.children=[];this.isConnected=true;this.dataset={};this.style=style();this.animations=[];this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),contains:k=>this.classes.has(k)};}
  matches(selector){return this.tagName==='img'&&selector.includes('.new-hero-stage-img');}
  append(el){el.parentElement=this;el.isConnected=true;this.children.push(el);}
  remove(){this.isConnected=false;if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
  setAttribute(){}
  getBoundingClientRect(){return {left:20,top:15,width:220,height:360};}
  animate(keys,options){const clip={keys,options,cancel(){this.cancelled=true;},currentTime:0};this.animations.push(clip);return clip;}
 }
 const document={hidden:false,body:{matches:()=>false},addEventListener(k,f){listeners[k]=f;},createElement:t=>new El(t)};
 const w={document,Element:El,matchMedia:()=>motion,addEventListener(){},getComputedStyle:()=>({objectPosition:'50% 50%',zIndex:'2'}),CSS:{supports:()=>true},performance:{now:()=>0},setTimeout:f=>{timers.set(++seq,f);return seq;},clearTimeout:id=>timers.delete(id)};w.window=w;vm.createContext(w);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','aaa-perspective-motion.js'),'utf8'),w);
 const api=w.TowerboundAAASpriteMotion;
 function hero(key,classId,branch){const parent=new El('span'),img=new El('img');parent.dataset.heroClass=classId;parent.dataset.heroBranch=branch;img.classList.add('new-hero-stage-img');img.src=key+'.webp';img.complete=true;img.naturalWidth=490;img.naturalHeight=872;parent.append(img);return{parent,img};}
 const a=hero('male-destroyer-greatsword','destroyer','greatsword');
 listeners['tb:combat-animation']({target:a.img,detail:{className:'tb-attack-destroyer',duration:760,elapsed:0}});
 const rig=a.parent.children[1],upper=rig.children.find(x=>x.className==='tb-aaa-motion-upper'),legs=rig.children.find(x=>x.className.includes('tb-aaa-motion-legs'));
 assert.equal(rig.dataset.rigMode,'articulated-arm');assert.equal(rig.dataset.rigPose,'attack');
 assert.ok(upper.animations.length===1&&upper.children.find(x=>x.className.includes('tb-aaa-motion-arm')).animations.length===1);
 assert.equal(legs.animations.length,0,'grounded legs have no moving clip');
 const b=hero('female-bishop-healing','bishop','healing');assert.equal(api.support(b.img),true);
 const staffRig=b.parent.children[1],su=staffRig.children.find(x=>x.className==='tb-aaa-motion-upper');
 assert.equal(staffRig.dataset.rigMode,'articulated-weapon');assert.equal(staffRig.dataset.rigPose,'support');
 const staff=su.children.find(x=>x.className.includes('tb-aaa-motion-rigid-weapon'));assert.ok(staff?.style.clipPath.includes('polygon'));assert.equal(staff.animations.length,0,'whole staff follows its connected torso, does not independently slide from the hand');
 const stale=hero('male-assassin','assassin','bleed');listeners['tb:combat-animation']({target:stale.img,detail:{className:'tb-attack-assassin',duration:600,elapsed:500}});assert.equal(stale.parent.children.length,1);
 assert.equal(api.status().active,2);
 const c=hero('male-duelist-rapier','duelist','rapier');c.img.dataset.tbTechnique='block';listeners['tb:combat-animation']({target:c.img,detail:{className:'tb-hero-hit-react',duration:460,elapsed:0}});
 assert.equal(c.parent.children[1].dataset.rigPose,'block');assert.equal(api.status().active,2,'cap evicts older actor');assert.equal(a.parent.children.length,1);
 const defeat=new El("span");assert.equal(api.decorateHeroDefeat(defeat,"male-destroyer-greatsword.webp","destroyer","greatsword"),true);assert.equal(defeat.dataset.heroDefeat,"articulated");const fallen=defeat.children.find(x=>x.className==="tb-aaa-motion-upper");assert.ok(fallen.animations.length&&fallen.children.find(x=>x.className.includes("tb-aaa-motion-head")).animations.length);assert.equal(defeat.animations.length,1);
 api.stopActor(c.img);assert.ok(!c.img.classList.contains("tb-aaa-segment-original"));
 motion.matches=true;motionListeners.change();assert.equal(api.status().active,0);
 assert.equal(b.img.style.getPropertyValue('opacity'),'');assert.equal(c.img.style.getPropertyValue('opacity'),'');
 motion.matches=false;
 const h=hero('male-assassin','assassin','bleed'),host={isConnected:true,querySelector:()=>h.img};
 const battle={round:1,actor:{type:'player'},busy:false,paused:false};
 api.sync(host,battle);for(const [id,fn] of [...timers]){timers.delete(id);fn();}
 assert.equal(h.parent.children[1]?.dataset.rigPose,'idle','a resting hero must breathe through local torso and head joints');
 const idle=h.parent.children[1];assert.equal(idle.children.find(x=>x.className.includes('tb-aaa-motion-legs')).animations.length,0);
 for(const [id,fn] of [...timers]){timers.delete(id);fn();}assert.equal(api.status().active,0);
 api.sync(host,battle);assert.equal(timers.size,0,'only one bounded idle ticket for a round');
 battle.round=2;api.sync(host,battle);for(const [id,fn] of [...timers]){timers.delete(id);fn();}assert.equal(api.status().active,1);
 h.img.src='male-assassin-poison.webp';api.sync(host,battle);assert.equal(api.status().active,0,'same live img changed requested asset: stale pose removed before decode');assert.equal(h.img.style.getPropertyValue('opacity'),'');
 battle.round=3;api.sync(host,battle);api.sync(null);for(const [id,fn] of [...timers]){timers.delete(id);fn();}assert.equal(api.status().active,0,'no idle after exit');
});
test('idle cycles and victory reveal are one bounded CSS path, with no floating Y translation',()=>{
 const css=fs.readFileSync(path.join(__dirname,'..','pve-perspective.css'),'utf8');
 assert.match(css,/@keyframes tbRearPerspectiveIdle\{0%,100%\{translate:0 0;scale:1 1\}/);
 assert.match(css,/animation:tbRearPerspectiveIdle 3\.6s ease-in-out 3!important;transform-origin:50% 97%/);
 assert.match(css,/prefers-reduced-motion:no-preference[^]*?\.tb-cine-victory \.tb-victory-hero-art[^]*?animation:tbGroundedHeroVictory 1\.05s ease-out both/);
});
test('a genuinely heavy hit uses a visibly stronger localized hero recoil without moving legs',()=>{
 for(const classId of Object.keys(branches)){const mild=R.poseFrames(classId,'hit','',false,{impact:'normal'}),hard=R.poseFrames(classId,'hit','',false,{impact:'heavy'});assert.notDeepEqual(hard.torso,mild.torso,classId);checkPose(hard);}
 const css=fs.readFileSync(path.join(__dirname,'..','pve-cinema.css'),'utf8');assert.match(css,/\.tb-aaa-motion-rig,\.tb-mob-motion-rig,\.tb-boss-rig\)\)>\.tb-cine-wound-mark\{display:none!important\}/);
});
test('accepted healing, ward and empowering cards have different articulated poses',()=>{
 for(const c of Object.keys(branches)){
  const poses=['support-heal','support-ward','support-buff'].map(k=>R.poseFrames(c,k,''));
  poses.forEach(checkPose);assert.equal(new Set(poses.map(JSON.stringify)).size,3,c);
  for(const p of poses)assert.notDeepEqual(p.torso,R.poseFrames(c,'attack','').torso,c+' support must not look like a strike');
 }
});
