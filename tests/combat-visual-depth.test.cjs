'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../pve-cinema.js'),R=require('../aaa-perspective-motion.js');
test('critical strikes read distinct accepted elemental families',()=>{
 const groups=['physical','fire','ice','poison','earth','holy','dark','lightning','water'];
 assert.equal(new Set(groups.map(t=>C.criticalProfile(t).shape)).size,groups.length);
 assert.equal(C.criticalProfile('burn').shape,C.criticalProfile('fire').shape);
 assert.deepEqual(C.criticalProfile('unknown'),C.criticalProfile('physical'));
});
test('armor fracture is an accepted break, not a mere reduction, expiry or fresh state',()=>{
 const intact=C.armorState({shield:50,armorPartMax:30,armorPartHp:30});
 const weakened=C.armorState({shield:10,armorPartMax:30,armorPartHp:20});
 const broken=C.armorState({shield:0,armorPartMax:30,armorPartHp:0,armorPartBroken:true});
 assert.equal(C.armorTransition(null,broken,true),null);
 assert.equal(C.armorTransition(intact,weakened,true),null);
 assert.equal(C.armorTransition(intact,broken,false),null);
 assert.equal(C.armorTransition(weakened,broken,true),'plate');
 assert.equal(C.armorTransition(intact,C.armorState({shield:0}),true),'guard');
 assert.equal(C.armorTransition(broken,broken,true),null);
 assert.equal(C.armorTransition(broken,intact,true),null);
});
test('execution effect is strictly a fatal explicit receipt, not all low health or crits',()=>{
 assert.equal(C.finishProfile(true,false,{execution:true}),'execution');
 assert.equal(C.finishProfile(true,true,{}),'boss');
 assert.equal(C.finishProfile(true,false,{}),'normal');
 assert.equal(C.finishProfile(false,true,{execution:true}),null);
 assert.equal(C.finishProfile(true,false,{execution:1}),'normal');
});
test('evade is an independent grounded rig pose in all seven classes',()=>{
 for(const c of ['assassin','destroyer','dragonkin','bishop','duelist','elemental','shaman']){
  const pose=R.poseFrames(c,'evade',''),hit=R.poseFrames(c,'hit',''),attack=R.poseFrames(c,'attack','');
  assert.notDeepEqual(pose,hit);assert.notDeepEqual(pose,attack);
  assert.ok(pose.torso.some(f=>f.transform!=='none'));
  assert.notDeepEqual(pose.torso,pose.head);
  for(const keys of Object.values(pose))assert.equal(keys.at(-1).transform,'none');
 }
 assert.equal(typeof R.evade,'function');
});
test('calibrated weapon arm choreography distinguishes thrust, double cut and heavy strike',()=>{
 const styles=[['assassin','bleed'],['assassin','poison'],['assassin','execution'],['duelist','dual_swords'],['duelist','rapier'],['destroyer','greatsword'],['destroyer','fists']];
 const armPoses=styles.map(([c,b])=>R.poseFrames(c,'attack',b).arm);
 assert.equal(new Set(armPoses.map(JSON.stringify)).size,styles.length);
 assert.ok(armPoses.every(keys=>keys[0].transform==='none'&&keys.at(-1).transform==='none'));
});
