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
