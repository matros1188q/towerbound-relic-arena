'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const api=require('../boss-motion.js');
const native=['abyss-queen','ash-patriarch','bone-colossus','heart-of-tower','ice-abbot','mirror-executioner','root-titan','soul-devourer','void-hunter-boss','image_11'];
const premium=['boss-executioner-knight-cutout','boss-frostbound-sentinel-cutout','boss-plague-hierophant-cutout'];
const paths=['./art/assets/enemy-abyssal-wyrm.png',...native.map(n=>'./assets/characters/bosses/'+n+'.png'),...premium.map(n=>'./art/assets/'+n+'.png'),...Array.from({length:20},(_,i)=>'./assets/characters/wardens/'+(20+i)+'.webp')];
test('all 30 roster art identities and 4 valid premium silhouettes have authored moving regions, sparse wyrm is explicit fallback',()=>{
 assert.equal(api.profileIds.length,34);
 for(const src of paths){const p=api.profileFor(src);assert.ok(p,src);assert.ok(p.head.points.length>=4);assert.ok(p.torso.length>=4);assert.ok([...p.torso,...p.head.points,...(p.limb?.points||[])].every(([x,y])=>x>=0&&x<=100&&y>=0&&y<=100));}
 assert.equal(api.profileFor('./art/assets/boss-abyssal-wyrm-cutout.png'),null,'asset contains chains only, not a creature cutout');
 assert.equal(api.assetKey('/assets/characters/bosses/image_11.png?v=5'),'crimson-regent');
 assert.equal(api.assetKey('/assets/characters/wardens/39.webp?v=5'),'warden-39');
 assert.equal(api.profileFor('/assets/characters/wardens/19.webp'),null,'ordinary sentry excluded');
});
test('all profiles have distinct grounded heavy/double/cast/reaction/phase/fall choreography; frames are valid WAAPI offsets',()=>{
 const signatures=new Set();
 for(const src of paths){
  const p=api.profileFor(src);
  for(const [mode,action] of [['attack','boss_heavy'],['attack','boss_double'],['attack','boss_hex'],['attack','boss_guard'],['hit',''],['block',''],['intro',''],['phase',''],['death','']]){
   const pose=api.poseFrames(p,mode,action,3,true,false);
   for(const name of ['body','head','limb','ground']){
    const frames=pose[name];assert.ok(frames.length>=2,src+mode+name);assert.equal(frames[0].offset,0);assert.equal(frames.at(-1).offset,1);
    assert.ok(frames.every((f,i)=>!i||f.offset>=frames[i-1].offset),src+mode+action+name);
   }
   assert.ok(pose.body.some(f=>f.transform!=='none'));assert.ok(pose.head.some(f=>f.transform!=='none'));
   assert.ok(pose.ground.every(f=>f.transform==='none'),'feet / coil remain planted '+src);
   if(mode==='death')assert.equal(pose.body.at(-1).opacity,0);
   else assert.equal(pose.body.at(-1).transform,'none');
  }
  assert.notDeepEqual(api.poseFrames(p,'attack','boss_double').body,api.poseFrames(p,'attack','boss_heavy').body);
  signatures.add(JSON.stringify(api.poseFrames(p,'attack','boss_heavy').body));
 }
 assert.ok(signatures.size>=30,'different poses across actual boss art');
});
function harness(){
 const listeners=new Map(),wlisteners=new Map(),timers=new Map(),style=()=>{const values={};return {setProperty(k,v,p=''){values[k]=[v,p]},getPropertyValue:k=>values[k]?.[0]||'',getPropertyPriority:k=>values[k]?.[1]||'',removeProperty:k=>delete values[k]}};
 let id=0,now=0;
 class El{
  constructor(tag='span'){this.tag=tag;this.children=[];this.style=style();this.dataset={};this.attrs={};this.animations=[];this._connected=true;const classes=new Set();this.classList={add:(...a)=>a.forEach(k=>classes.add(k)),remove:(...a)=>a.forEach(k=>classes.delete(k)),contains:k=>classes.has(k)};}
  get isConnected(){return this._connected&&(this.parentElement?this.parentElement.isConnected:true)}
  setAttribute(k,v){this.attrs[k]=v}append(n){n.parentElement=this;n._connected=true;this.children.push(n)}
  remove(){this._connected=false;if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this)}
  replaceChildren(){for(const n of this.children)n.remove();this.children=[]}
  matches(s){return this.tag==='img'&&s.includes('.tb-boss-enemy')&&this.parentElement?.classList.contains('tb-boss-enemy')}
  closest(){return null}
  querySelector(sel){return sel==='.new-enemy-img'?this.children.find(n=>n.tag==='img')||null:null}
  addEventListener(){}
  getBoundingClientRect(){return {left:20,top:30,width:200,height:300}}
  animate(keys,opts){const clip={keys,opts,currentTime:0,cancelled:false,cancel(){this.cancelled=true}};this.animations.push(clip);return clip}
 }
 const reduce={matches:false,addEventListener(){}},body=new El('body');body.matches=()=>false;const doc={hidden:false,body,createElement:t=>new El(t),addEventListener:(k,fn)=>listeners.set(k,fn)};
 const w={document:doc,CSS:{supports:()=>true},matchMedia:()=>reduce,Element:El,getComputedStyle:()=>({objectPosition:'50% 100%',zIndex:'2'}),performance:{now:()=>now},addEventListener:(k,fn)=>wlisteners.set(k,fn),setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id},clearTimeout:k=>timers.delete(k)};
 w.window=w;vm.createContext(w);vm.runInContext(fs.readFileSync(require.resolve('../boss-motion.js'),'utf8'),w);
 const make=(src,boss=true)=>{const parent=new El('div');if(boss)parent.classList.add('tb-boss-enemy');parent.dataset.bossPhase='1';const img=new El('img');img.currentSrc=img.src=src;img.complete=true;img.naturalWidth=170;img.naturalHeight=240;parent.append(img);return img;};
 const advance=ms=>{now+=ms;for(const [k,t] of [...timers])if(t.at<=now){timers.delete(k);t.fn()}};
 return {w,doc,reduce,El,make,advance,listeners,wlisteners,api:w.TowerboundBossMotion,timers};
}
test('real DOM event dispatch creates masked art layers, one live pose cap, retains original source pointer and clears on expiry',()=>{
 const h=harness(),a=h.make(paths[2]),b=h.make(paths[3]),mob=h.make(paths[0],false);
 const emit=(img,action='boss_heavy',name='tb-enemy-attack-caster')=>h.listeners.get('tb:combat-animation')({target:img,detail:{className:name,bossAction:action,elapsed:0}});
 emit(mob);assert.equal(h.api.status().active,0);
 emit(a,'boss_hex');assert.equal(h.api.status().active,1);assert.equal(a.style.getPropertyValue('opacity'),'0');
 const rig=a.parentElement.children.find(n=>n.dataset.bossRigIdentity);assert.ok(rig);assert.equal(rig.dataset.bossRigAction,'boss_hex');
 const walk=n=>[n,...n.children.flatMap(walk)],nodes=walk(rig),painted=nodes.filter(n=>n.style.backgroundImage);
 assert.ok(painted.length>=3);assert.ok(painted.every(n=>n.style.backgroundImage.includes(paths[2])));
 const clips=nodes.flatMap(n=>n.animations);assert.equal(clips.length,3);assert.ok(clips.every(c=>c.keys.some(f=>f.transform!=='none')));
 emit(b,'boss_double');assert.equal(h.api.status().active,1);assert.equal(a.style.getPropertyValue('opacity'),'');assert.ok(clips.every(c=>c.cancelled));
 b.dataset.tbReaction='block';emit(b,'','tb-enemy-hit-react');assert.equal(h.api.status().lastMode,'block');
 h.advance(1400);assert.equal(h.api.status().active,0);assert.equal(b.style.getPropertyValue('opacity'),'');
});
test('accepted phase and intro fire once, old phase not replayed; death rig fits existing ghost and reduced motion clears',()=>{
 const h=harness(),img=h.make(paths[0]),boss={type:'boss',index:0,hp:100,alive:true,bossArchetype:'abyss-queen',phase:1},battle={enemies:[boss]},host={querySelector:()=>img};
 h.api.sync(host,battle);assert.equal(h.api.status().lastMode,'intro');const before=h.api.status().painted;
 h.api.sync(host,battle);assert.equal(h.api.status().painted,before);
 boss.phase=2;h.api.sync(host,battle);assert.equal(h.api.status().lastMode,'phase');assert.equal(h.api.status().painted,before+1);
 const ghost=new h.El('span');assert.ok(h.api.decorateDeath(ghost,paths[0],false));assert.equal(ghost.dataset.bossRigPose,'death');assert.equal(h.api.status().deaths,1);
 h.reduce.matches=true;h.api.sync(host,battle);assert.equal(h.api.status().active,0);assert.equal(img.style.getPropertyValue('opacity'),'');
 assert.equal(h.api.decorateDeath(new h.El('span'),paths[0],false),false);
 h.reduce.matches=false;h.api.sync(null,null);assert.equal(h.api.status().active,0);
});
test('decode tickets die with scene, slow/late accepted receipts do not replay',async()=>{
 const h=harness(),img=h.make(paths[0]);img.complete=false;img.naturalWidth=0;
 let resolve;img.decode=()=>new Promise(r=>resolve=r);
 h.api.play(img,{mode:'attack'});h.api.clear();img.complete=true;img.naturalWidth=170;resolve();await new Promise(setImmediate);assert.equal(h.api.status().painted,0);
 assert.equal(h.api.play(img,{mode:'attack',elapsed:5000}),false);
});
test('a real phase transition waits for active hit receipt and plays once, never after scene exit',()=>{
 const h=harness(),img=h.make(paths[0]),boss={type:'boss',index:0,hp:100,alive:true,bossArchetype:'abyss-queen',phase:1},battle={enemies:[boss]},host={querySelector:()=>img};
 h.api.sync(host,battle);h.advance(1000);
 assert.ok(h.api.play(img,{mode:'hit',critical:true,phase:1}));
 const before=h.api.status().painted;boss.phase=2;h.api.sync(host,battle);
 assert.equal(h.api.status().lastMode,'hit');assert.equal(h.api.status().painted,before);
 h.advance(900);assert.equal(h.api.status().lastMode,'phase');assert.equal(h.api.status().painted,before+1);
 h.api.sync(host,battle);assert.equal(h.api.status().painted,before+1);
 h.advance(1000);h.api.play(img,{mode:'hit',phase:2});boss.phase=3;h.api.sync(host,battle);
 const stopped=h.api.status().painted;h.api.sync(null,null);h.advance(2000);assert.equal(h.api.status().painted,stopped);assert.equal(h.api.status().active,0);
});

test('terminal actor departure removes live motion and pending decode before death ghost is painted',async()=>{
 const h=harness(),img=h.make(paths[0]);assert.ok(h.api.play(img,{mode:'attack'}));h.api.stopActor(img);assert.equal(h.api.status().active,0);assert.equal(img.style.getPropertyValue('opacity'),'');
 img.complete=false;img.naturalWidth=0;let finish;img.decode=()=>new Promise(r=>finish=r);h.api.play(img,{mode:'attack'});h.api.stopActor(img);img.complete=true;img.naturalWidth=170;finish();await new Promise(setImmediate);assert.equal(h.api.status().active,0);
});
test('boss rests with a phase-sensitive grounded breath once per player round, never replacing an attack',()=>{
 const h=harness(),img=h.make(paths[0]),boss={type:'boss',index:0,hp:100,alive:true,bossArchetype:'abyss-queen',phase:1},battle={enemies:[boss],round:1,actor:{type:'player'},busy:false,paused:false},host={isConnected:true,querySelector:()=>img};
 h.api.sync(host,battle);h.advance(1500);h.advance(3000);assert.equal(h.api.status().lastMode,'idle');assert.equal(h.api.status().active,1);
 const p=api.profileFor(paths[0]);assert.notDeepEqual(api.poseFrames(p,'idle','',1).body,api.poseFrames(p,'idle','',4).body);assert.ok(api.poseFrames(p,'idle').ground.every(f=>f.transform==='none'));
 h.api.play(img,{mode:'attack',action:'boss_heavy'});assert.equal(h.api.status().lastMode,'attack');h.advance(2000);h.api.sync(host,battle);assert.equal(h.timers.size,0);
 battle.round=2;h.api.sync(host,battle);h.api.sync(null,null);h.advance(6000);assert.equal(h.api.status().active,0);
});

test('changing a boss source on the same live image retires the old rig before replacement decode',()=>{
 const h=harness(),img=h.make(paths[0]);assert.ok(h.api.play(img,{mode:'attack'}));img.src=paths[1];assert.equal(h.api.status().active,0);assert.equal(img.style.getPropertyValue('opacity'),'');
});

test('confirmed part fragment falls once; exact mask persists on static art, articulated pose and fatal ghost; replacing or restoring never replays',()=>{
 const h=harness(),cases=[['ash-patriarch','staff'],['ice-abbot','crystal'],['void-hunter-boss','blade'],['bone-colossus','bone-plate']];
 for(const [id,part] of cases){
  const src='./assets/characters/bosses/'+id+'.png',img=h.make(src),actor=img.parentElement,cut=h.api.damageCutFor(src,part);
  assert.ok(cut);assert.equal(h.api.damageCutFor(src,'bogus'),null);
  assert.ok(h.api.partBreak(actor,part));assert.equal(img.dataset.bossDamagedPart,part);
  assert.match(img.style.getPropertyValue('clip-path'),/^polygon\(evenodd,/);
  const piece=h.doc.body.children.find(n=>n.dataset.bossPartFragment===part);assert.ok(piece);assert.ok(piece.style.backgroundImage.includes(src));assert.equal(piece.animations.length,1);assert.equal(piece.animations[0].keys.at(-1).opacity,0);
  assert.equal(h.api.partBreak(actor,part),false);assert.equal(h.api.status().fragmentActive,1);
  assert.ok(h.api.play(img,{mode:'attack'}));const rig=actor.children.find(n=>n.dataset.bossRigIdentity);assert.equal(rig.dataset.bossDamagedPart,part);
  const all=n=>[n,...n.children.flatMap(all)],layers=all(rig).filter(n=>n.style.backgroundImage);assert.ok(layers.every(n=>n.style.clipPath?.startsWith('polygon(evenodd,')));
  const death=new h.El('span');assert.ok(h.api.decorateDeath(death,src,false,part));assert.equal(death.dataset.bossDamagedPart,part);
  h.advance(2000);assert.equal(h.api.status().fragmentActive,0);assert.equal(img.dataset.bossDamagedPart,part);
  const restored=h.make(src);restored.dataset.bossPartState=part;assert.ok(h.api.syncDamage(restored));assert.equal(restored.dataset.bossDamagedPart,part);assert.equal(h.api.status().fragmentActive,0);
  delete restored.dataset.bossPartState;assert.equal(h.api.syncDamage(restored),false);assert.equal(restored.dataset.bossDamagedPart,undefined);
 }
 assert.equal(h.api.status().brokenReceipts,4);
});
test('reduced motion applies real damage but never spawns a fragment, mismatched source does not invent damage',()=>{
 const h=harness(),img=h.make('./assets/characters/bosses/ash-patriarch.png');h.reduce.matches=true;
 assert.equal(h.api.partBreak(img.parentElement,'blade'),false);assert.equal(img.dataset.bossDamagedPart,undefined);
 assert.equal(h.api.partBreak(img.parentElement,'staff'),false);assert.equal(img.dataset.bossDamagedPart,'staff');assert.equal(h.api.status().fragmentActive,0);
 h.reduce.matches=false;assert.equal(h.api.partBreak(img.parentElement,'staff'),false);assert.equal(h.api.status().brokenReceipts,0);
});
