'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
require(path.resolve(process.env.TB_HEARTH_ROOT||path.join(__dirname,'..'),'hearth.js'));const H=globalThis.TBHearth;
const values=[5,12,25,50,100],floors=[0,20,60,120,200],levels=[0,30,100,260,650],caps=[8,14,22,32,45],roomCaps=[[8],[8,6],[8,7,7],[8,8,8,8],[9,9,9,9,9]];
const groups=[[0,5,11,12],[3,9,15,16],[8,10,13,14],[1,4,6,18],[2,7,17,19]];
const coords=[[24,65],[76,65],[50,84],[50,60],[35,76],[65,76],[15,72],[85,72],[50,72]];
const basicNeed=id=>floors[Math.floor(id/20)]+Math.max(0,id%20-4)*2;
const state=(rank,floor,items=[])=>({activeCharacterId:'qa',account:{hearth1:{rank,items:items.map(x=>x.slice()),residents:[]},refugeDecor1:[]},characters:[{id:'qa',classId:'assassin',progress:{highestEver:floor}}]});
function choices(floor,t){
 const ids=Array.from({length:20},(_,i)=>i+t*20).filter(id=>basicNeed(id)<=floor);
 const complete=groups.map(g=>g.map(i=>i+t*20)).filter(g=>g.every(id=>ids.includes(id)));
 const options=[];for(let bundles=0;bundles<=complete.length;bundles++)for(let singles=0;singles<=ids.length-4*bundles;singles++)options.push({bundles,singles,count:4*bundles+singles,score:(5*bundles+singles)*values[t]});
 return {ids,complete,options};
}
const memo=new Map();
function optimize(floor,rank){
 const key=floor+':'+rank;if(memo.has(key))return memo.get(key);
 const room=roomCaps[rank],cap=Math.min(caps[rank],room.reduce((a,b)=>a+b)),bundleCap=room.reduce((n,r)=>n+Math.floor(r/4),0);
 const tiers=values.map((_,t)=>choices(floor,t));let dp=new Map([['0:0',{count:0,bundles:0,score:0,plan:[]}]]);
 // Every completed set is four unique same-tier items in one room, worth five item points.
 // Groups partition the tier. Any combination of disjoint 4-bundles and remaining singles
 // packs iff their total count fits and bundles fit the sum of floor(room capacity / 4).
 for(const tier of tiers){
  const next=new Map();for(const prev of dp.values())for(const option of tier.options){
   const count=prev.count+option.count,bundles=prev.bundles+option.bundles;if(count>cap||bundles>bundleCap)continue;
   const k=count+':'+bundles,score=prev.score+option.score;const old=next.get(k);
   if(!old||score>old.score)next.set(k,{count,bundles,score,plan:[...prev.plan,option]});
  }
  dp=next;
 }
 const best=[...dp.values()].sort((a,b)=>b.score-a.score||a.count-b.count||a.bundles-b.bundles)[0];
 // Construct an actual unique placement for the DP solution.
 const packs=[],singles=[];
 for(let t=0;t<5;t++){const o=best.plan[t],q=tiers[t],bs=q.complete.slice(0,o.bundles);packs.push(...bs);const used=new Set(bs.flat());singles.push(...q.ids.filter(id=>!used.has(id)).slice(0,o.singles));}
 const placed=room.map(()=>[]);for(const pack of packs){const r=placed.findIndex((a,i)=>a.length+4<=room[i]);assert(r>=0);placed[r].push(...pack);}
 for(const id of singles){const r=placed.findIndex((a,i)=>a.length<room[i]);assert(r>=0);placed[r].push(id)}
 const items=placed.flatMap((ids,r)=>ids.map((id,i)=>[id,r,...coords[i]]));
 const s=state(rank,floor,items),actual=H.model(s);
 assert.equal(actual.items.length,items.length,'model rejected witness');assert.equal(new Set(items.map(x=>x[0])).size,items.length);
 assert(items.every(x=>actual.unlocked(x[0])),'locked item');assert.equal(actual.score,best.score,'oracle/model diverged');assert.equal(actual.sets.extra,best.score-items.reduce((n,x)=>n+values[Math.floor(x[0]/20)],0));
 const result={floor,rank,max:best.score,count:best.count,bundles:best.bundles,items,rooms:placed,modelRank:actual.rank,bonus:actual.bonus,available:tiers.map(q=>q.ids.length)};memo.set(key,result);return result;
}
const threshold=[];let prior=0;for(let rank=0;rank<4;rank++){let found;for(let f=prior;f<=250;f++){const a=optimize(f,rank);if(a.max>=levels[rank+1]){found=a;break}}assert(found);const prev=found.floor>prior?optimize(found.floor-1,rank):null;threshold.push({target:rank+1,threshold:levels[rank+1],floor:found.floor,cap:rank,score:found.max,previousFloorMax:prev?.max,witness:found.rooms,count:found.count,bundles:found.bundles});prior=found.floor;}
const samples=[0,1,2,10,19,20,40,42,43,44,60,78,79,80,100,120,150,200,250];
function reachableAt(floor){let rank=0;while(rank<4&&optimize(floor,rank).max>=levels[rank+1])rank++;return optimize(floor,rank)}
const rows=samples.map(f=>{const a=reachableAt(f);return{floor:f,available:a.available,rank:a.rank,max:a.max,placed:a.count,bundles:a.bundles,bonus:a.bonus}})
console.log('thresholds',JSON.stringify(threshold,null,2));console.log('rows',JSON.stringify(rows,null,2));
// Confirm actual legal sequential commit witness under exact current nextHomeRecord.
// Prior furniture may be removed and re-arranged, grade persists. No granted special items.
let s=state(0,0),commitCount=0;const receipts=[];
for(const t of threshold){s.characters[0].progress.highestEver=t.floor;assert.equal(H.model(s).rank,t.target-1);
 while(s.account.hearth1.items.length){const a=s.account.hearth1.items.slice(1);s.account.hearth1=H.nextHomeRecord(s,a,[]);commitCount++;assert.equal(H.model(s).rank,t.target-1);}
 const witness=optimize(t.floor,t.cap);
 let crossed=null;for(const item of witness.items){const prior=H.model(s);assert(prior.unlocked(item[0]));assert(!prior.items.some(x=>x[0]===item[0]));s.account.hearth1=H.nextHomeRecord(s,[...prior.items,item],[]);commitCount++;const m=H.model(s);if(!crossed&&m.rank===t.target)crossed={score:m.score,items:m.items.length};}
 assert(crossed&&H.model(s).rank===t.target);receipts.push({floor:t.floor,rank:t.target,crossed,final:H.model(s).score,commitCount});
}
console.log('sequential valid receipts',JSON.stringify(receipts,null,2));
console.log('PASS exact bounded DP + model witness validation, no special owned grants',memo.size,'states of floor/rank optimization');
