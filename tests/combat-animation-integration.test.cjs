const assert=require('node:assert/strict');const fs=require('node:fs');
const anim=fs.readFileSync('combat-animations.js','utf8');
const ui=fs.readFileSync('rpg-rework-ui.js','utf8');
for(const name of ['enemyAttack','heroHit','death','heroVictory'])assert.ok(anim.includes('function '+name+'('),name+' API exists');
for(const role of ['tank','ranged','healer','caster','poison','saboteur','boss'])assert.ok(anim.includes('tb-enemy-attack-'+role),'role animation '+role+' exists');
for(const hook of ['if(target==="player"){A.heroHit?.(el);if(Number(live()?.run?.playerHp)<=0)A.death?.(el);}','kind:"enemy-attack",role:attacker.role,type:attacker.type','A.enemyAttack?.(el,item.role,item.type)'])assert.ok(ui.includes(hook),'missing combat animation hook: '+hook);
console.log('Combat animation integration tests passed');
