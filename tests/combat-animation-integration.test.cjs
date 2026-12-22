const assert=require('node:assert/strict');const fs=require('node:fs');
const anim=fs.readFileSync('combat-animations.js','utf8');
const ui=fs.readFileSync('rpg-rework-ui.js','utf8');
for(const name of ['enemyAttack','heroHit','death','heroVictory'])assert.ok(anim.includes('function '+name+'('),name+' API exists');
for(const role of ['tank','ranged','healer','caster','poison','saboteur','boss'])assert.ok(anim.includes('tb-enemy-attack-'+role),'role animation '+role+' exists');
for(const hook of ['if(target==="player"&&!defeated)A.heroHit?.(el);','kind:defeated?"death":crit?"crit":"flinch"','if(item.kind==="death")A.death?.(el)','A.enemyAttack?.(el,item.role,item.type)','kind:"class-attack",classId:live()?.classId','if(item.kind==="class-attack")A.classAttack?.(el,item.classId)'])assert.ok(ui.includes(hook),'missing combat animation hook: '+hook);\nassert.ok(!ui.includes('if(isPlayer)window.TowerboundAnim.classAttack?.('),'class attack must not be applied to the pre-render actor node');\nfor(const cls of ['assassin','bishop','dragonkin','destroyer','duelist','elemental','shaman'])assert.ok(anim.includes('#tbRpg .tb-attack-'+cls),'class-specific attack animation '+cls+' exists');
console.log('Combat animation integration tests passed');
