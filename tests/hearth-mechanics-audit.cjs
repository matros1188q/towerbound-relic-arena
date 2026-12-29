const assert=require('node:assert/strict'),path=require('node:path');
const src=path.resolve(process.env.TB_HEARTH_ROOT||path.join(__dirname,'..'));
require(src+'/hearth.js');require(src+'/hearth-layout-presets.js');const H=globalThis.TBHearth,L=globalThis.TBHearthLayouts;
const clone=x=>JSON.parse(JSON.stringify(x));
const state=(rank=0,items=[],floor=250)=>({activeCharacterId:'a',account:{hearth1:{rank,items:clone(items),residents:[],qa:'preserve'},refugeDecor1:Array.from({length:60},(_,i)=>100+i)},characters:[{id:'a',name:'QA',classId:'assassin',progress:{highestEver:floor},bag:[]},{id:'b',name:'QB',classId:'bishop',progress:{highestEver:20},bag:[]}]});
const R=[0,30,100,260,650],caps=[8,14,22,32,45],slots=[[8],[8,6],[8,7,7],[8,8,8,8],[9,9,9,9,9]],values=[5,12,25,50,100],goals=[40,120,300,700,1500],bonuses=[[0,0,0],[0,0,0],[3,0,0],[5,3,0],[8,5,5]];
const q=id=>id<100?Math.floor(id/20):Math.floor(id%20/4),pt=id=>values[q(id)];
for(let rank=0;rank<5;rank++){assert.equal(H.comfortRank(R[rank]),rank);if(rank>0)assert.equal(H.comfortRank(R[rank]-1),rank-1);}
const fixtures=[
 [[0,0,10,75],[1,0,20,75],[2,0,30,75],[3,0,40,75],[4,0,50,75],[8,0,60,75]],
 [[80,0,10,75]],
 [[80,0,20,75],[81,0,35,75],[60,0,50,75],[0,0,60,75],[1,0,70,75]],
 [[80,0,10,75],[81,0,20,75],[82,0,30,75],[83,0,40,75],[84,0,50,75],[85,0,60,75],[60,0,70,75]]
];
for(let r=1;r<5;r++){
 let s=state(r-1,fixtures[r-1]);const m=H.model(s),old=clone(s),rec=H.nextHomeRecord(s,[],[]);
 assert.equal(m.score,R[r]);assert.equal(m.rank,r);assert.equal(rec.rank,r);assert.deepEqual(s,old);s.account.hearth1=rec;
 assert.equal(H.model(s).rank,r);assert.equal(H.model(s).score,0);assert.deepEqual(H.model(s).bonus,[0,0,0]);
}
let s=state(0,[[0,0,10,70],[5,0,30,70],[11,0,50,70],[12,0,70,70]]);let m=H.model(s);assert.equal(m.score,25);assert.equal(m.sets.extra,5);const before=clone(s);assert.equal(H.nextHomeRecord(s,m.items.slice(1),[]).rank,0);assert.deepEqual(s,before);
s=state(4,[[0,0,10,70],[5,1,30,70],[11,0,50,70],[12,0,70,70],[80,0,80,70]],0);assert.equal(H.model(s).sets.extra,0);assert.equal(H.model(s).items.length,5);assert.equal(H.model(s).unlocked(80),false);assert.equal(H.model(s).rank,4);
s.account.refugeDecor1=[];s.account.hearth1.items.push([101,0,80,70],[0,1,30,70],[999,0,1,1],[9,5,1,1],[6,0,-1,50],[8,0,40,101],[7,0,40.5,50]);
assert.deepEqual(H.model(s).items.map(a=>a[0]),[0,5,11,12,80]);assert.throws(()=>H.nextHomeRecord(s,[[101,0,40,60]],[]),/INVALID/);
const g={rank:4,items:[[101,0,80,70]]};assert.equal(H.model(s,g).items.length,1);assert.deepEqual(H.bonus(s),H.model(s).bonus);assert.notDeepEqual(H.bonus(s),H.model(s,g).bonus);
// Independent randomized oracle of canonical valid layouts: every row, slot, cap, set and rank handled.
let seed=2479;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};const setGroups=[[0,5,11,12],[3,9,15,16],[8,10,13,14],[1,4,6,18],[2,7,17,19]];
for(let t=0;t<1500;t++){
 const rank=rand(5),raw=Array.from({length:rand(65)},()=>[rand(166),rand(7),rand(108),rand(108)]);const s=state(rank,raw,rand(251));
 s.account.refugeDecor1=s.account.refugeDecor1.filter(()=>rand(3)!==0);
 const old=clone(s),picked=[],seen=new Set(),counts=[0,0,0,0,0],owned=new Set(s.account.refugeDecor1);
 for(const a of raw){const [id,r,x,y]=a;if(id>159||r>rank||x>100||y>100||seen.has(id)||picked.length>=caps[rank]||counts[r]>=slots[rank][r]||id>=100&&!owned.has(id))continue;seen.add(id);counts[r]++;picked.push(a);}
 let extra=0;for(let room=0;room<=rank;room++)for(let tier=0;tier<5;tier++)for(const g of setGroups){if(g.every(id=>picked.some(a=>a[0]===id+tier*20&&a[1]===room)))extra+=values[tier]}
 const score=picked.reduce((n,a)=>n+pt(a[0]),extra),effective=Math.max(rank,R.reduce((n,threshold,i)=>score>=threshold?i:n,0));
 const m=H.model(s);assert.deepEqual(m.items,picked);assert.equal(m.score,score);assert.equal(m.rank,effective);assert.equal(m.sets.extra,extra);assert.deepEqual(m.bonus,bonuses[effective].map(v=>Math.floor(v*Math.min(1,score/goals[effective])*100)/100));assert.deepEqual(s,old);
 const chosen=picked.slice(0,Math.floor(picked.length/2)),record=H.nextHomeRecord(s,chosen,[]);assert.ok(record.rank>=effective);assert.equal(record.qa,'preserve');assert.deepEqual(s,old);
 const token=L.read(s).slots[0].token,capture=L.capture(s,0,'QA',H.model,token);assert.equal(capture.ok,true);s.account.hearth1.layoutPresets=capture.value;
 const prev=L.preview(s,0,H.model);assert.equal(prev.ok,true);assert.equal(prev.same,true);assert.equal(L.apply(s,0,H.model,prev.token).reason,'UNCHANGED');
}
console.log('model threshold 0..4, legacy rank retention, invalid furniture, guest bonus and 1500 independent canonical random layouts PASS');
// Restricted crafting, full stack consumption, partial, immutable on save rejection, one-time ownership.
s=state(0,[],250);s.account.refugeDecor1=[];s.characters[0].bag=[{id:'core1',type:'craft_material',quantity:2},{id:'core2',type:'craft_material',quantity:8},{id:'locked',type:'craft_material',quantity:999,locked:true},{id:'pot',type:'healing_potion',quantity:999}];s.characters[0].run={id:'a-run',foundItemIds:['core1','core2','pot']};
let count=0;const starting=clone(s);assert.equal(H.craft(s,120,'a',()=>{count++;return false}),false);assert.deepEqual(s,starting);assert.equal(count,1);assert.equal(H.craft(s,120,'b',()=>{throw Error('wrong actor')}),false);assert.equal(H.craft(s,120,'a',()=>{count++;return true}),true);assert.deepEqual(s.account.refugeDecor1,[120]);assert.deepEqual(s.characters[0].bag.map(a=>[a.id,a.quantity]),[['core2',5],['locked',999],['pot',999]]);assert.deepEqual(s.characters[0].run.foundItemIds,['core2','pot']);assert.equal(H.craft(s,120,'a',()=>{throw Error('duplicate')}),false);assert.equal(count,2);assert.equal(H.craft(s,124,'a',()=>{throw Error('cost')}),false);
const craftSnapshot=clone(s);assert.equal(H.craft(s,121,'a',()=>{throw Error('save rejection')}),false);assert.deepEqual(s,craftSnapshot);
console.log('craft ownership, active actor, stack and found IDs, insufficient/special/duplicate/reject PASS');
// Real engine calls once at final kill and clears run.stage; imitate that actual boundary exactly.
s=state(0,[],250);s.account.refugeDecor1=[];const c=s.characters[0],make=(patch={},runPatch={})=>{const stage={stage:250,boss:true,mobs:[{type:'boss'}],killedIndices:[0],...patch};c.run={id:'qa-run',active:true,playerHp:1,stage,...runPatch};return stage;};
for(const [patch,rp] of [[{autoReplay:true},{}],[{temporaryEncounterType:'echo'},{}],[{encounterResolution:'x'},{}],[{secretFloorNodeId:'secret'},{}],[{expeditionRoute:'swift'},{}],[{expedition:true,expeditionFinal:false},{}],[{killedIndices:[]},{}],[{mobs:[]},{}],[{}, {dailyChallengeActive:true}],[{}, {id:'training'}],[{}, {playerHp:0}],[{stage:251},{}],[{}, {active:false}]]){
 const st=make(patch,rp),old=clone(s);assert.deepEqual(H.awardDecor(s,c,st,()=>0),[]);assert.deepEqual(s,old);
}
for(let t=0;t<40;t++){const st=make();H.awardDecor(s,c,st,()=>0);c.run.stage=null;const old=clone(s);assert.deepEqual(H.awardDecor(s,c,st,()=>0),[]);assert.deepEqual(s,old);}
assert.equal(new Set(s.account.refugeDecor1).size,21);assert.equal(s.account.refugeDecor1.length,21);assert.equal(s.account.hearthVictories.length,30);
console.log('award guard 13 modes, finite 20 souvenir + one trophy, actual stage invalidation duplicate no write PASS');
// Favorite rooms stable and at most two nonactive visitors, no forced writes.
s=state(4);s.characters=['assassin','destroyer','dragonkin','duelist','shaman','elemental','bishop'].map((classId,i)=>({id:String(i),classId}));const favorites={assassin:3,destroyer:3,dragonkin:3,duelist:4,shaman:4,elemental:2,bishop:2};
for(let rank=0;rank<5;rank++)for(let active=0;active<7;active++)for(let r=0;r<=rank;r++)for(let t=0;t<40;t++){
 s.activeCharacterId=String(active);const old=clone(s),p=H.roomPopulation(s,rank,r,t);assert.equal(p[active],r);assert.ok(Object.entries(p).filter(([id,room])=>id!==String(active)&&room===0).length<=2);for(const h of s.characters)if(h.id!==String(active)&&p[h.id]!==0)assert.equal(p[h.id],favorites[h.classId]<=rank?favorites[h.classId]:null);assert.deepEqual(s,old);
}
console.log('4200 room population permutations pure active follow, favorites, max visitors PASS');
s=state(4,[[80,0,20,60],[0,0,40,60]],0);s.account.hearth1.layoutPresets={version:1,slots:[{name:'Exact legacy',items:[[80,0,20,60],[0,0,50,60]]},{name:'Remove legacy',items:[[0,0,40,60]]},{name:'Move legacy',items:[[80,0,21,60],[0,0,40,60]]}]};
let prior=clone(s),res=L.preview(s,0,H.model);assert.equal(res.ok,true);assert.equal(res.proposed.rank,4);assert.deepEqual(s,prior);assert.equal(L.preview(s,1,H.model).reason,'LEGACY_PROTECTED');assert.equal(L.preview(s,2,H.model).reason,'LEGACY_PROTECTED');assert.equal(L.apply(s,0,H.model,'stale').reason,'STALE');assert.equal(L.apply(s,0,H.model,res.token).ok,true);assert.deepEqual(s,prior);
s.account.hearth1.layoutPresets.slots[2]={name:'Add locked ordinary',items:[[80,0,20,60],[81,0,60,60]]};assert.equal(L.preview(s,2,H.model).reason,'LOCKED_ITEMS');
s.account.hearth1.layoutPresets.slots[2]={name:'Too many in one room',items:[[80,0,20,60],...Array.from({length:9},(_,i)=>[i+20,0,i*10,60])]};s.characters[0].progress.highestEver=250;assert.equal(L.preview(s,2,H.model).reason,'CAPACITY');
s.account.hearth1.layoutPresets.slots[2]={name:'Duplicate',items:[[0,0,20,60],[0,1,30,60]]};assert.equal(L.preview(s,2,H.model).reason,'INVALID_LAYOUT');
s.account.hearth1.layoutPresets.version=2;prior=clone(s);assert.equal(L.read(s).writable,false);assert.equal(L.capture(s,0,'QA',H.model,'empty').reason,'UNSUPPORTED');assert.equal(L.remove(s,0,'empty',true).reason,'UNSUPPORTED');assert.deepEqual(s,prior);
console.log('additional preset invalid/cap/stale/version, protected legacy and exact immutable preview PASS');
