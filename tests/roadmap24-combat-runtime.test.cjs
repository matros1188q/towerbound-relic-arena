'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync('rpg-rework-ui.js','utf8'),anim=fs.readFileSync('combat-animations.js','utf8');
const read=(a,b)=>{const first=src.indexOf(a),last=src.indexOf(b,first);assert.ok(first>=0&&last>first);return src.slice(first,last)};
function setup(){
 let now=1000,calls=[],nodes=new Map(),events=[],reduced=false;
 const hero={classId:'assassin',branch:'poison',run:{playerHp:100}},e={index:0,hp:30,mobId:'ash-wolf',role:'normal',type:'normal'},state={enemies:[e],stage:3};
 const ctx={console,document:{hidden:false},Date:{now:()=>now},window:{__TB_BALANCE_TEST_MODE:true,TowerboundAnim:{reduced:()=>reduced,clearDefeatGhosts:()=>calls.push(['clear']),hitFx:()=>{},deathBurst:()=>{},defeatGhost:(...a)=>calls.push(['ghost',...a]),heroHit:(...a)=>calls.push(['hero',...a]),classAttack:(...a)=>calls.push(['attack',...a]),enemyAttack:(...a)=>calls.push(['enemy',...a]),enemyHit:(...a)=>calls.push(['hit',...a]),death:(...a)=>calls.push(['death',...a])}},screen:'battle',battle:state,live:()=>hero,bossProfile:()=>({id:'warden'}),combatActorElement:x=>nodes.get(x==='player'?'player':x.index),settings:()=>({}),root:{querySelector:()=>null}};
 const newNode=()=>({querySelector:()=>null,getBoundingClientRect:()=>({left:0,top:0,width:40,height:60})});
 nodes.set('player',newNode());nodes.set(0,newNode());
 vm.createContext(ctx);vm.runInContext(read(' const pendingAnims=[];',' function pulseCombatActor')+'\nthis.API={queueHitAnimation,queueLunge,flushCombatAnimations,enqueueCombatPose,pendingAnims,syncCombatAnimationGeneration};',ctx);
 return {ctx,api:ctx.API,hero,e,state,calls,nodes,newNode,advance:n=>now+=n,reduced:v=>reduced=v};
}
test('real nonlethal hero damage queues before replacement and dispatches once on rendered node',()=>{
 const t=setup(),old=t.nodes.get('player');t.api.queueHitAnimation('player','physical');assert.equal(t.calls.filter(c=>c[0]==='hero').length,0);
 const next=t.newNode();t.nodes.set('player',next);t.api.flushCombatAnimations();t.api.flushCombatAnimations();assert.deepEqual(t.calls.find(c=>c[0]==='hero').slice(1),[next,1,0,'normal']);assert.notEqual(old,next);
 t.advance(1000);t.nodes.set('player',t.newNode());t.api.flushCombatAnimations();assert.equal(t.calls.filter(c=>c[0]==='hero').length,1);
});
test('battle/actor identity prevents stale events when identical slot reused',()=>{
 const t=setup();t.api.queueLunge(t.e,'down');t.ctx.battle={enemies:[{...t.e}]};t.api.flushCombatAnimations();assert.equal(t.calls.filter(c=>c[0]==='enemy').length,0);
 const old=t.ctx.battle.enemies[0];t.api.queueLunge(old,'down');t.ctx.battle.enemies[0]={...old};t.api.flushCombatAnimations();assert.equal(t.calls.filter(c=>c[0]==='enemy').length,0);
});
test('real branch identity, mob identity, death priority and no duplicate ghosts',()=>{
 const t=setup();t.api.queueLunge('player','right');t.api.flushCombatAnimations();assert.deepEqual(t.calls.find(c=>c[0]==='attack').slice(2),['assassin','poison',1,0,'normal']);
 t.api.queueLunge(t.e,'down');t.api.flushCombatAnimations();assert.deepEqual(t.calls.find(c=>c[0]==='enemy').slice(2),['normal','normal','ash-wolf',2,0,undefined,'attack']);
 t.e.hp=0;t.api.queueHitAnimation(t.e,'physical');t.api.queueHitAnimation(t.e,'physical');t.api.queueLunge(t.e,'down');t.nodes.delete(0);t.api.flushCombatAnimations();assert.equal(t.calls.filter(c=>c[0]==='ghost').length,1);assert.equal(t.calls.filter(c=>c[0]==='enemy').length,1);
 t.ctx.screen='map';t.api.flushCombatAnimations();assert.equal(t.api.pendingAnims.length,0);
});
test('reduced motion drops queued events and no stale attack upon return',()=>{
 const t=setup();t.api.queueLunge('player','right');t.reduced(true);t.api.flushCombatAnimations();t.reduced(false);t.api.flushCombatAnimations();assert.equal(t.calls.filter(c=>c[0]==='attack').length,0);
});
test('actual morphology resolver, exact 21 branch profiles and class rig bridge',()=>{
 const match=anim.slice(anim.indexOf(' const BRANCH_MOTIONS='),anim.indexOf(' function classAttack(actor,classId'));
 const c={};vm.createContext(c);vm.runInContext(match+'\nthis.api={BRANCH_MOTIONS,enemyMotion};',c);
 const {BRANCH_MOTIONS,enemyMotion}=c.api;assert.equal(Object.keys(BRANCH_MOTIONS).length,21);assert.equal(new Set(Object.values(BRANCH_MOTIONS).map(JSON.stringify)).size,21);
 for(const [id,motion] of [['ash-wolf','beast'],['cursed-knight','melee'],['grave-archer','ranged'],['rune-golem','tank'],['ash-patriarch','caster'],['void-hunter-boss','saboteur']])assert.equal(enemyMotion({},'normal','normal',id),motion);
 assert.equal(enemyMotion({},'normal','normal','unknown'),'melee');assert.match(anim,/classPlay\(art,"tb-attack-"\+key,760,\{pose:true,eventId,branch,elapsed\}\)/);
});

test('background tab discards even fresh unpainted combat receipts and never replays them on return',()=>{const t=setup();t.api.queueLunge('player','right');t.ctx.document.hidden=true;t.api.flushCombatAnimations();assert.equal(t.calls.filter(c=>c[0]==='attack').length,0);assert.equal(t.api.pendingAnims.length,0);t.api.queueLunge('player','right');assert.equal(t.api.pendingAnims.length,0);t.ctx.document.hidden=false;t.api.flushCombatAnimations();assert.equal(t.calls.filter(c=>c[0]==='attack').length,0);});
