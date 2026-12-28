const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../aaa-perspective-motion.js');
test('all approved rear art profiles resolve with ordered joint geometry',()=>{
 const p=require('../pve-perspective.js');
 for(const src of [...Object.values(p.APPROVED),...Object.values(p.SPECIALIZED)]){
  const x=S.profileFor(src,{hero:true});assert.ok(x,src);
  assert.ok(x.neck<x.hip&&x.hip<x.bottom,src);
  assert.ok(x.headLeft<x.cx&&x.cx<x.headRight,src);
 }
});
test('attack has independent torso and head rotation, lower body stays fixed',()=>{
 for(const classId of ['assassin','destroyer','dragonkin','bishop','duelist','elemental','shaman']){
  const frames=S.poseFrames(classId,'attack','');
  assert.ok(frames.torso.length>=5);assert.ok(frames.head.length>=5);assert.ok(frames.torso.every((f,i)=>i===0||f.offset>frames.torso[i-1].offset));
  assert.ok(frames.torso.some(f=>f.transform!=='none'));
  assert.notDeepEqual(frames.torso,frames.head);assert.equal(frames.torso.at(-1).transform,'none');
 }
});
test('enemy unknown art stays readable via fallback, humanoid profile allows joints',()=>{
 assert.equal(S.profileFor('wolf.png',{hero:false,morphology:'beast'}),null);
 assert.ok(S.profileFor('rune-golem.png',{hero:false,morphology:'tank'}));
});
test('class and branch effects are distinct and never infer gameplay',()=>{
 const types=['assassin','destroyer','dragonkin','bishop','duelist','elemental','shaman'];
 assert.equal(new Set(types.map(k=>S.effectProfile(k,'').kind)).size,7);
 assert.notDeepEqual(S.effectProfile('assassin','poison'),S.effectProfile('assassin','execution'));
 assert.equal(S.effectProfile('x','arbitrary'),null);
});
test('visible source limbs use independent joint tracks for all base hero art',()=>{
 for(const gender of ['male','female'])for(const klass of ['assassin','destroyer','dragonkin','bishop','duelist','elemental','shaman']){
  const p=S.profileFor(gender+'-'+klass+'.webp',{hero:true,classId:klass});
  assert.ok(p.limbs.length>0,gender+'-'+klass);
  const frames=S.poseFrames(klass,'attack','');
  for(const limb of p.limbs){
   assert.ok(limb.points.length>=4&&limb.points.every(a=>a.every(n=>n>=0&&n<=100)));
   const keys=S.limbFrames(limb.id,'attack',frames,p.key);
   assert.equal(keys[0].transform,'none');assert.equal(keys.at(-1).transform,'none');
   assert.ok(keys.some(f=>f.transform!=='none'));
   assert.notDeepEqual(keys,frames.torso);
  }
  if(p.key==='male-assassin'){
   assert.deepEqual(p.limbs.map(l=>l.id),['offhand','right-boot','left-boot']);
   assert.notDeepEqual(S.limbFrames('offhand','attack',frames,p.key),frames.arm);
   assert.notDeepEqual(S.limbFrames('right-boot','attack',frames,p.key),S.limbFrames('left-boot','attack',frames,p.key));
  }
 }
});
test('GSAP direction preserves distinct authored class timing and local transform channels',()=>{
 const classes=['assassin','destroyer','dragonkin','bishop','duelist','elemental','shaman'];
 const directions=classes.map(c=>S.attackDirection(c,''));
 for(const d of directions)assert.ok(d.wind<d.contact&&d.contact<d.follow&&d.follow<1&&d.ease.length===4);
 assert.equal(new Set(directions.map(d=>JSON.stringify(d))).size,7);
 assert.deepEqual(S.trackTransform('translate(-1.3%, 2.4%) rotate(-38deg)'),{xPercent:-1.3,yPercent:2.4,rotation:-38,force3D:false});
 assert.deepEqual(S.trackTransform('none'),{xPercent:0,yPercent:0,rotation:0,force3D:false});
 assert.equal(S.attackDirection('unknown',''),null);
});
test('visual contact hold repeats the local pose but never extends total clip duration',()=>{
 const f=S.poseFrames('assassin','attack','').torso,k=S.holdContactTrack(f,.38,.055);
 assert.equal(k.at(-1).offset,1);assert.equal(k.at(-1).transform,'none');
 assert.equal(k.find(v=>v.offset===.38).transform,k.find(v=>Math.abs(v.offset-.435)<1e-8).transform);
 assert.ok(k.every((v,i)=>!i||v.offset>k[i-1].offset));
});
