'use strict';
const assert=require('node:assert/strict'),P=require('../pve-cinema.js');
assert.equal(P.wound(100,100),'healthy');assert.equal(P.wound(55,100),'wounded');assert.equal(P.wound(25,100),'critical');
assert.deepEqual(P.lossSegment(50,100,{damage:12,critical:20}),{left:30,width:20,lethal:false});
assert.deepEqual(P.lossSegment(10,100,{damage:25,critical:40}),{left:0,width:10,lethal:true});
assert.equal(P.lossSegment(50,100,{damage:0}),null);assert.equal(P.lossSegment(0,100,{damage:5}),null);
for(const [src,kind] of [['snow-vault.webp','frost'],['swamp.webp','mist'],['forge.webp','ember'],['crypt.webp','dust']])assert.equal(P.atmosphere(src,0),kind);
assert.equal(P.status().maxNodes,5);assert.equal(P.status().canvas,0);assert.equal(P.isActive(),false);
console.log('Cinema wound thresholds, bounded loss segment, atmospheric mapping and FX budget PASS');
