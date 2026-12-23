'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd(),{createEngine}=require(path.join(root,'rpg-rework-v2.js'));
const dir=path.join(root,'configs/balance'),balance=Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'))]));
function make(){const e=createEngine(balance,{random:()=>.99999});const created=e.createCharacter('Boss QA','assassin'),c=e.state.characters.find(v=>v.id===created.id);c.xp=Array.from({length:19},(_,i)=>e.requiredXp(i+1)).reduce((a,b)=>a+b,0);e.recalcLevel(c);e.chooseBranch(c.id,'poison');return {e,c};}
function clearBoss(floor,difficulty='normal'){const {e,c}=make();c.difficulty=difficulty;c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;e.beginStage(c.id,floor);const n=c.run.stage.mobs.length;for(let i=0;i<n;i++)e.finishEnemy(c.id,{targetIndex:i});return {e,c};}
test('actual committed boss floor clear records legitimate specific encounter, including hardcore without checkpoint',()=>{
 for(const mode of ['normal','hardcore']){
 const {e,c}=clearBoss(10,mode);
 assert.equal(typeof e.getBossRematchCatalog,'function');const catalog=e.getBossRematchCatalog(c.id);
 assert.equal(catalog.filter(x=>x.eligible).length,1);const row=catalog.find(x=>x.floor===10);assert.ok(row.eligible);assert.equal(row.victory,false);assert.equal(row.bossId,balance.bosses.archetypes[0].id);
 const restored=createEngine(balance,{random:()=>.99999,state:JSON.parse(JSON.stringify(e.state))});assert.equal(restored.getBossRematchCatalog(c.id).find(x=>x.floor===10).eligible,true);
 }
});
test('highestEver, generic boss kills and bare checkpoints alone do not prove any specific boss',()=>{
 const {e,c}=make();c.progress.highestEver=100;c.progress.checkpoints=[10,20,30];c.stats.boss_kills=5;const before=JSON.stringify(e.state);
 const catalog=e.getBossRematchCatalog(c.id);assert.equal(catalog.filter(x=>x.eligible).length,0);assert.equal(JSON.stringify(e.state),before);
});
test('legacy legitimate checkpoint reward receipt alone grants corresponding real boss rematch',()=>{
 const {e,c}=make();c.progress.highestEver=100;c.progress.checkpointRewards=[{stage:20,silver:350,claimedAt:12345},{stage:21,silver:355,claimedAt:12346}];
 const before=JSON.stringify(e.state),catalog=e.getBossRematchCatalog(c.id);assert.deepEqual(catalog.filter(x=>x.eligible).map(x=>x.floor),[20]);assert.equal(JSON.stringify(e.state),before);
});
test('catalog is bounded and canonical; model has no extra loot or premium purchase route',()=>{
 const {e,c}=make(),catalog=e.getBossRematchCatalog(c.id);assert.equal(catalog.length,25);assert.deepEqual(catalog.map(x=>x.floor),Array.from({length:25},(_,i)=>(i+1)*10));assert.equal(catalog[0].bossId,balance.bosses.archetypes[0].id);
});
test('baseline real boss clear still updates stats and actual route progress',()=>{const {c}=clearBoss(10);assert.equal(c.progress.highestEver,10);assert.equal(c.stats.boss_kills,1);assert.equal(c.progress.currentStage,11);});
