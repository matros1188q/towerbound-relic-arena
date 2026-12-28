const assert=require("node:assert/strict"),A=require("../deep-build-combos.js");
for(const r of Object.values(A.BUILDS)){
 const gear=Object.keys(A.slots).map(slot=>({type:"equipment",classId:r.classId,slot,refine:6}));
 const c={gear,classId:r.classId,branch:r.branch,relics:[r.relic],towerTrail:{familiar:r.familiar}};
 const ids=[r.first,r.second,...["1","2","3"].map(x=>r.branch+"_x_"+x)];
 assert(A.legend(c,r,null,ids).ready,r.branch);
 assert(!A.legend(c,r,null,ids.slice(0,4).concat(r.first)).ready);
 assert(!A.legend({...c,relics:[]},r,null,ids).ready);
 assert(!A.legend({...c,gear:gear.slice(0,2)},r,null,ids).ready);
}
console.log("PASS legendary requirements",Object.keys(A.BUILDS).length);
