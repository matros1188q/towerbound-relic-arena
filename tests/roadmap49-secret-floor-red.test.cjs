'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'tower-expedition-map.js'),'utf8'),ctx);const api=ctx.window.TowerboundExpeditionMap,copy=x=>JSON.parse(JSON.stringify(x));
const make=(floor=17,eligible=true)=>api.createMap(floor,'qa-secret-'+floor,{bossEvery:10,secretFloorAvailable:eligible});
function pathToFork(map){const secret=map.nodes.find(x=>x.secretFloor===true);assert.ok(secret,'secret optional room exists');const source=api.getNode(map,secret.secretFrom);assert.ok(source);for(const node of map.nodes.filter(x=>x.routeId==='standard'&&x.layer<=source.layer).sort((a,b)=>a.layer-b.layer)){assert.ok(api.availableNodes(map).some(x=>x.id===node.id));api.selectNode(map,node.id);api.completeCurrentNode(map);}return{secret,source};}
test('RED rare deterministic side room is hidden at creation, equal-length choice, opt-out and boss floors unchanged',()=>{
 const map=make(),other=make(),normal=make(17,false);const {secret,source}=pathToFork(map);assert.equal(other.nodes.filter(x=>x.secretFloor).length,1);assert.equal(normal.nodes.length,other.nodes.length-1);assert.ok(!other.discovered.includes(secret.id));
 assert.ok(api.availableNodes(map).some(x=>x.id===secret.id));const ordinary=source.next.map(id=>api.getNode(map,id)).find(x=>x.routeId==='standard');assert.ok(ordinary);assert.equal(secret.layer,ordinary.layer);assert.deepEqual(copy(secret.next),copy(ordinary.next.filter(id=>api.getNode(map,id)?.routeId==='standard'||id==='boss')));
 assert.equal(secret.type,'elite');assert.equal(secret.routeId,'secret');assert.equal(map.routeLengths.standard,normal.routeLengths.standard);
 for(const floor of [1,10,16,18,20,250])assert.ok(!make(floor).nodes.some(x=>x.secretFloor),floor);
 const snapshot=api.snapshot(map);assert.deepEqual(copy(snapshot),copy(map));
});
test('RED both choices reach original boss exactly once, same number of standard route nodes, no dead ends',()=>{
 const count=chooseSecret=>{const map=make(),{secret,source}=pathToFork(map);let traversed=source.layer+1;while(!map.completed){const candidates=api.availableNodes(map),pick=candidates.find(x=>chooseSecret&&x.id===secret.id)||candidates.find(x=>x.routeId==='standard'||x.id==='boss');assert.ok(pick);api.selectNode(map,pick.id);if(pick.id!=='boss'){traversed++;api.completeCurrentNode(map)}}assert.equal(map.currentNodeId,'boss');return traversed};
 assert.equal(count(true),count(false));
});
function fixture(){const e=createEngine(copy(config),{random:()=>.25,now:()=>1700000000000});e.createCharacter('QA','assassin');const c=e.state.characters[0];c.level=25;c.branch='poison';c.progress.currentStage=17;c.progress.highestEver=16;c.run.active=true;e.beginStage(c.id,17);c.run.expeditionMap=make();return{e,c,map:c.run.expeditionMap};}
test('RED real secret victory uses nonfinal elite and exactly one receipt, preserves actual floor/checkpoint/main route and blocks repeat',()=>{
 const f=fixture(),{e,c,map}=f,{secret}=pathToFork(map);const before=copy(c.progress);const checkpoint=copy(c.run.snapshot);api.selectNode(map,secret.id);
 assert.equal(e.canUseSecretFloor(c.id,17),true);const stage=e.setExpeditionEncounter(c.id,'elite',false,false);assert.equal(stage.secretFloorNodeId,secret.id);assert.equal(stage.boss,false);assert.equal(stage.expeditionFinal,false);
 const result=e.finishEnemy(c.id,{targetIndex:0});assert.equal(result.stageComplete,false);assert.equal(result.encounterComplete,true);assert.equal(c.progress.highestEver,before.highestEver);assert.equal(c.progress.currentStage,before.currentStage);assert.equal(c.run.snapshot?.stage,checkpoint?.stage);
 assert.equal(e.canUseSecretFloor(c.id,17),false);const earned=copy(c);assert.throws(()=>e.finishEnemy(c.id,{targetIndex:0}));assert.deepEqual(copy(c),earned);assert.throws(()=>e.setExpeditionEncounter(c.id,'elite',false,false));assert.deepEqual(copy(c),earned);
 api.completeCurrentNode(map);assert.ok(api.availableNodes(map).some(x=>x.routeId==='standard'));const resumed=createEngine(copy(config),{state:copy(e.state),random:()=>.25,now:()=>1700000000000});assert.equal(resumed.canUseSecretFloor(c.id,17),false);
});
test('baseline ordinary existing routes remain unchanged when feature absent or opted out',()=>{const a=make(17,false),b=api.createMap(17,'qa-secret-17',{bossEvery:10});assert.deepEqual(copy(a),copy(b));assert.equal(a.routeLengths.swift,3);});
test('all 250 maps retain ordinary shape and unchanged RNG/IDs; exactly twelve opt-in opportunities',()=>{
 let count=0;for(let floor=1;floor<=250;floor++){const normal=make(floor,false),map=make(floor,true),secret=map.nodes.find(x=>x.secretFloor);assert.equal(map.version,normal.version);if(secret){count++;const strip=copy(map);strip.nodes=strip.nodes.filter(x=>x.id!==secret.id);strip.layers=strip.layers.map(rows=>rows.filter(x=>x.id!==secret.id));for(const n of [...strip.nodes,...strip.layers.flat()])n.next=n.next.filter(id=>id!==secret.id);assert.deepEqual(strip,copy(normal));}else assert.deepEqual(copy(map),copy(normal));}
 assert.equal(count,12);
});
test('secret forged topology, wrong boss/final mode, daily challenge and previous duplicate cannot award',()=>{
 const f=fixture(),{e,c,map}=f,{secret}=pathToFork(map);
 secret.next=['boss'];assert.ok(!api.availableNodes(map).some(x=>x.id===secret.id));secret.next=[secret.secretRejoin];
 api.selectNode(map,secret.id);const before=copy(c);assert.throws(()=>e.setExpeditionEncounter(c.id,'elite',true,true));assert.deepEqual(copy(c),before);
 c.run.dailyChallengeActive=true;assert.equal(e.canUseSecretFloor(c.id,17),false);c.run.dailyChallengeActive=false;e.setExpeditionEncounter(c.id,'elite',false,false);const initial=copy(c);c.run.stage.secretFloorMapSeed='bad';const corrupt=copy(c);assert.throws(()=>e.finishEnemy(c.id,{targetIndex:0}));assert.deepEqual(copy(c),corrupt);
 c.run.stage.secretFloorMapSeed=initial.run.stage.secretFloorMapSeed;e.finishEnemy(c.id,{targetIndex:0});api.completeCurrentNode(map);
 const rejoin=api.availableNodes(map).find(x=>x.id===secret.secretRejoin);assert.ok(rejoin);api.selectNode(map,rejoin.id);const ordinary=e.setExpeditionEncounter(c.id,rejoin.type==='elite'?'elite':'normal',false,false);assert.equal(ordinary.secretFloorNodeId,undefined);assert.equal(ordinary.secretFloorMapSeed,undefined);
});
test('real death before secret kill leaves receipt absent; death after victory never enables another secret',()=>{
 for(const win of [false,true]){const f=fixture(),{e,c,map}=f,{secret}=pathToFork(map); c.run.snapshot={stage:11,hp:e.maxHp(c),silver:c.silver,deck:copy(c.deck),relics:[],gear:copy(c.gear)};api.selectNode(map,secret.id);e.setExpeditionEncounter(c.id,'elite',false,false);if(win)e.finishEnemy(c.id,{targetIndex:0});c.run.playerHp=0;e.confirmDeath(c.id);assert.equal(e.hasSecretFloorReceipt(c.id,17),win);assert.equal(e.canUseSecretFloor(c.id,17),!win);assert.equal(c.progress.currentStage,11);}
});
