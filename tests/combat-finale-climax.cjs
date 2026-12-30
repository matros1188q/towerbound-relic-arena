const assert=require('node:assert/strict');
const api=require('../pve-cinema.js');
const R={impactId:7}; const E=[{index:0,hp:0,alive:true,type:'normal'},{index:1,hp:7,alive:true,type:'normal'}];
assert.equal(typeof api.climaxProfile,'function','new accepted fatal climax classifier missing');
assert.equal(api.climaxProfile(E,0,'fire',true,false,R),null,'ordinary intermediate kill does not get dramatic final effect');
assert.equal(api.climaxProfile(E,0,'fire',false,false,R),null,'nonfatal contact');
assert.equal(api.climaxProfile(E,0,'fire',true,true,R),null,'fast battle remains inexpensive');
assert.equal(api.climaxProfile(E,0,'fire',true,false,{impactId:7,player:true}),null,'hero damage');
assert.equal(api.climaxProfile(E,0,'fire',true,false,{}),null,'unverified damage');
assert.equal(api.climaxProfile(E,0,'fire',true,false,{impactId:7,execution:true}),null,'intermediate execution uses only existing choreography');
const last=[{...E[0]},{...E[1],hp:0}];
assert.equal(api.climaxProfile(last,0,'fire',true,false,{impactId:7,execution:true}).kind,'final','terminal executions receive environment response; preserve specialized art if available');
assert.deepEqual(api.climaxProfile(last,0,'fire',true,false,R),{kind:'final',glyph:'fireball',color:'#ff9d54'});
assert.equal(api.climaxProfile([{...E[0],type:'boss'},E[1]],0,'physical',true,false,R).kind,'boss');
assert.equal(api.climaxProfile(last,99,'fire',true,false,R),null,'cannot label missing target');
assert.equal(api.climaxProfile([{...E[0],hp:1}],0,'fire',true,false,R),null,'cannot label a living target');
for(const type of ['physical','bleed','poison','fire','burn','ice','frost','water','earth','dark','arcane','magic','holy','light','lightning','bad']){const p=api.climaxProfile(last,0,type,true,false,R);assert.ok(/^(skull|blood|poison|fireball|ice-bolt|arcane|nature|lightning)$/.test(p.glyph));assert.match(p.color,/^#[0-9a-f]{6}$/i);}
console.log('PASS accepted fatal climax classification and asset mappings');
