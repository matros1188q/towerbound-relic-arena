'use strict';
const assert=require('node:assert/strict');
const {configs}=require('../configs/balance/bundle.json');
const engine=require('node:fs').readFileSync(require.resolve('../rpg-rework-v2.js'),'utf8');
const keys=JSON.parse(engine.match(/const names=(\["combat".*?\]);/)[1]);
for(const key of keys){
 assert.deepStrictEqual(configs[key],require('../configs/balance/'+key+'.json'),key+' differs between browser and fallback');
}
console.log(keys.length+' browser balance tables match standalone configs');
