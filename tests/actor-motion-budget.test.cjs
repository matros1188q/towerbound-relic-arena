'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../aaa-perspective-motion.js');
test('the three controllers share at most two rigs, evict idle/intro first and ignore expired lease',()=>{
 const actors={hero:{},mob:{},boss:{},next:{}},evicted=[];
 const reserve=(name,priority)=>R.claimSlot(actors[name],priority,()=>evicted.push(name));
 const idle=reserve('mob',0),intro=reserve('boss',1);assert.deepEqual(R.slotStatus().priorities,[0,1]);
 const hero=reserve('hero',2);assert.deepEqual(evicted,['mob']);assert.equal(R.slotStatus().active,2);
 const heavy=reserve('next',2);assert.deepEqual(evicted,['mob','boss']);assert.equal(R.slotStatus().active,2);
 assert.equal(reserve('mob',0),null,'idle may not remove active battle movement');
 R.releaseSlot(idle);R.releaseSlot(intro);assert.equal(R.slotStatus().active,2,'stale cleanup may not free another rig');
 const newer=reserve('hero',2);assert.ok(newer);assert.equal(R.slotStatus().active,2);
 R.releaseSlot(hero);assert.equal(R.slotStatus().active,2,'replaced lease cannot evict current action');
 R.releaseSlot(newer);R.releaseSlot(heavy);assert.equal(R.slotStatus().active,0);
});
test('actor receipts reject duplicate and older serials while preserving other actors and current decode',()=>{
 const a={},b={};
 assert.equal(R.acceptActorReceipt(a,12),true);
 assert.equal(R.acceptActorReceipt(a,12),false);
 assert.equal(R.acceptActorReceipt(a,11),false);
 assert.equal(R.acceptActorReceipt(a,12,true),true);
 assert.equal(R.acceptActorReceipt(a,13),true);
 assert.equal(R.acceptActorReceipt(a,12,true),false);
 assert.equal(R.acceptActorReceipt(b,1),true,'other actor has its own receipt sequence');
 assert.equal(R.acceptActorReceipt(a,undefined),true,'one-shot accepted support without serial stays supported');
});
test('geometry measurement freezes animation and independent transforms and restores exact prior inline values',()=>{
 const values=new Map([['animation-name',['idle','important']],['rotate',['4deg','']],['scale',['1.05','important']]]);
 const img={style:{getPropertyValue:k=>values.get(k)?.[0]||'',getPropertyPriority:k=>values.get(k)?.[1]||'',setProperty:(k,v,p)=>values.set(k,[v,p]),removeProperty:k=>values.delete(k)}};
 const before=new Map(values),frozen=R.freezeSource(img);
 for(const key of ['animation-name','translate','scale','rotate'])assert.deepEqual(values.get(key),['none','important']);
 R.thawSource(img,frozen);assert.deepEqual(values,before);
});
test('motion interpolation gives anticipation, contact and recovery distinct easing without changing keyframe timing',()=>{
 const raw=R.poseFrames('destroyer','attack','greatsword').torso,before=JSON.stringify(raw),track=R.easeTrack(raw,'attack');
 assert.equal(JSON.stringify(raw),before);assert.deepEqual(track.map(k=>[k.offset,k.transform]),raw.map(k=>[k.offset,k.transform]));
 assert.ok(new Set(track.slice(0,-1).map(k=>k.easing)).size>=3,'wind-up, strike and settle cannot be uniformly linear');
 assert.notEqual(R.easeTrack(raw,'hit')[0].easing,track[0].easing);assert.equal(track.at(-1).easing,undefined);
});
