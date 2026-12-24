const test=require('node:test'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||require('path').join(__dirname,'..');
const {groups,direct}=require('../visual210-rig-direction.js'),cinema=require('../visual210-combat-cinema.js'),scene=require('../visual210-scenes.js'),cards=require(root+'/cards-expansion.js').cards;
test('all seven classes and 21 class branches, both genders, distinguish real joints and retain inputs',()=>{
 assert.equal(Object.keys(groups).length,7);assert.equal(Object.values(groups).flat().length,21);
 for(const [k,branches] of Object.entries(groups))for(const gender of [false,true]){
 const base={leftUpperArm:.4,leftForearm:.2,rightUpperArm:.1,rightForearm:-.2,torso:.1,head:0,leftHand:.03,rightHand:.1,weapon:.1,boot:.1};
 const results=branches.map(b=>direct(base,k,b,'attack',.35,gender));
 assert.equal(new Set(results.map(x=>JSON.stringify(x))).size,3);
 for(const result of results){assert.equal(result.weapon,base.weapon);assert.equal(result.boot,base.boot);assert.notEqual(result.leftUpperArm,base.leftUpperArm);}
 assert.equal(base.leftUpperArm,.4);assert.equal(direct(base,k,branches[0],'idle',.35,gender),base);
 }
});
test('all 21 super cards are genuine epic exhausting damageAll cards',()=>{for(const b of Object.values(groups).flat()){
 const c=cards[b+'_x_bigaoe'];assert.ok(c.effects.damageAll);assert.ok(cinema.receipt(c,10));assert.equal(cinema.receipt(c,0),null);assert.equal(cinema.receipt(c,-10),null);
 }assert.equal(cinema.receipt({id:'invalid',branchId:'bleed',rarity:'epic',exhaust:true},10),null);});
test('tower is bounded by actual 250-floor map',()=>{assert.deepEqual(scene.height(1,0),{current:1,record:0,level:1});assert.deepEqual(scene.height(250,248),{current:250,record:248,level:5});assert.equal(scene.height(251,10),null);assert.equal(scene.height(0,0),null);});
