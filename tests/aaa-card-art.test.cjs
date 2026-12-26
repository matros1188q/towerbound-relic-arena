const assert=require('node:assert/strict');
const S=require('../aaa-card-art.js');
assert.equal(Object.keys(S.ART).length,29);
assert.equal(new Set(Object.values(S.ART)).size,29);
assert.equal(S.imageFor('strike'),null);
for(const [id,p] of Object.entries(S.ART)){assert(p.startsWith('./assets/'));assert(!p.endsWith('/strike.png'),id);}
console.log('PASS 29 no longer use generic strike placeholder');
