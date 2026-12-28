const assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../living-tower-adventures.js');
const ui=fs.readFileSync(require.resolve('../rpg-rework-ui.js'),'utf8');
const bind=new Function('battle','window','logCombatEvent','trackStatusValue','campaignBarrierGain','esc',ui.slice(ui.indexOf(' function guardHint('),ui.indexOf(' function applyBossSeal('))+';return {resolveGuard,guardGuideMarkup}');
for(const [cls,sequence] of Object.entries({assassin:'HH',bishop:'DD',dragonkin:'HHS',destroyer:'DH',elemental:'HS',duelist:'HD',shaman:'DSH'})){
 const make=()=>({round:1,targetIndex:1,cardBlock:0,lyraGuard:{cls,index:1,count:0},enemies:[{index:1,alive:true,hp:90,maxHp:100,shield:2}]});
 const api=b=>bind(b,{TowerboundLivingAdventures:A},()=>{},(x,k,v)=>x[k]=v,(_,n)=>n,String);
 let b=make();
 const play=(ch,cost=1)=>api(b).resolveGuard({kind:({H:'attack',D:'defense',S:'skill'})[ch],cost},new Set(ch==='H'?b.enemies:[]));
 assert(api(b).guardGuideMarkup().includes(A.guardView(cls).name));
 play(sequence[0],0);assert.equal(b.lyraGuard.count,0);
 play(sequence[0]);assert(!api(b).resolveGuard(null));b=JSON.parse(JSON.stringify(b));b.round=2;
 for(const ch of sequence.slice(1))play(ch);
 assert.equal(b.lyraGuard.done,A.guardView(cls).reward);
 assert(b.cardBlock===6||b.enemies[0].weak===1);
 const before=JSON.stringify(b);play('H');api(b).resolveGuard(null);assert.equal(JSON.stringify(b),before);
 b=make();b.round=2;api(b).resolveGuard(null);api(b).resolveGuard(null);
 assert.equal(b.shield,7);assert.equal(b.enemies[0].shield,7);
 b=make();delete b.lyraGuard;assert(!play('H'));assert.equal(api(b).guardGuideMarkup(),'');
}
console.log('OK seven guardian openings, reload, no repeat, timeout, regular combat');
