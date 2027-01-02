'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=(file)=>fs.readFileSync(path.join(root,file),'utf8');
const animation=read('combat-animations.js');
const ui=read('rpg-rework-ui.js');
const classes=JSON.parse(read('configs/balance/classes.json')).classes;
const combos=JSON.parse(read('configs/balance/combos.json')).combos;
const skillCombos=JSON.parse(read('configs/balance/skill_combos.json'));
const expected=['assassin','bishop','dragonkin','destroyer','duelist','elemental','shaman'];
const statuses=['poison','bleed','burn','weak','vulnerable'];
const enemyRoles=['tank','ranged','healer','caster','poison','saboteur','boss'];
assert.deepEqual(Object.keys(classes).sort(),expected.slice().sort(),'all seven playable classes are present');
const branches=expected.flatMap(id=>(classes[id].branches||[]).map(branch=>id+'.'+branch.id));
assert.equal(branches.length,21,'the balance matrix must cover all 21 class specializations');
for(const id of expected){
 assert.match(animation,new RegExp('tbAttack'+id[0].toUpperCase()+id.slice(1)+'\\{'),'class attack choreography exists for '+id);
 assert.ok(animation.includes('tb-attack-'+id),'class attack CSS selector exists for '+id);
 assert.ok(ui.includes('enqueueCombatPose(attacker,isPlayer?"class-attack":"enemy-attack",isPlayer?{classId:live()?.classId,branch:live()?.branch,technique}'),'class attack is queued with the current specialization after the combat action');
 assert.ok(ui.includes('else if(item.kind==="class-attack"){A.classAttack?.(el,item.classId,item.branch,item.eventId,elapsed,item.technique,item.impactId,item.impactHoldMs)'),'queued class attack is applied to the rendered hero actor');
 const entries=combos.filter(item=>item.class===id);
 assert.ok(entries.length>=2,'at least two authored combo patterns exist for '+id);
 for(const combo of entries){
  assert.ok(Array.isArray(combo.chain)&&combo.chain.length>=2,'combo chain is defined for '+id);
  assert.ok(combo.chain.every(slot=>/^slot[1-4]$/.test(slot)),'combo chain uses valid attack slots for '+id);
  assert.ok(Number(combo.bonus?.damage_mult)>=1,'combo damage multiplier is valid for '+id);
 }
}
assert.deepEqual(skillCombos.classes.map(item=>item.classId).sort(),expected.slice().sort(),'primer/detonator/area/utility definitions cover all seven classes');
for(const status of statuses){
 assert.ok(animation.includes('tb-status-'+status),'visual status layer exists: '+status);
 assert.ok(ui.includes('tb-status-'+status),'live battle renderer applies status class: '+status);
}
for(const role of enemyRoles)assert.ok(animation.includes('tb-enemy-attack-'+role),'enemy attack choreography exists: '+role);
for(const fn of ['function enemyAttack(','function heroHit(','function death(','function heroVictory(','function victory(','function impact(','function splash('])assert.ok(animation.includes(fn),'combat animation API exists: '+fn);
assert.ok(ui.includes('A.hitFx(focus.getBoundingClientRect()'),'card/enemy hit resolves visual impact');
assert.ok(ui.includes('if(!cinema&&!isPlayer&&defeated&&event&&!event.ghostShown){event.ghostShown=true;A.deathBurst?.(focus.getBoundingClientRect())'),'legacy arenas retain lethal defeat burst');
assert.ok(ui.includes('newVisualImpact({execution:options.execution===true&&hpBefore>0&&target.hp<=0,classId:c.classId,branch:c.branch,absorbed:Math.max(0,shieldBefore-Number(result.shield||0))})')&&ui.includes('const cinema=window.TowerboundPveCinema,critical=!!battle.animCrit,fatal=target.hp<=0,scope=battle,visualType=options.visualType||damageType||"physical";')&&ui.includes('impact.presented=cinema.hit(el,dealt,options.visualType||damageType,fatal,scope.fastBattle,critical,target.maxHp,impact,defer)'),'perspective arena routes actual lethal damage and accepted impact receipt to bounded presenter using the exact current battle aliases');
assert.ok(ui.includes('const deferEligible=!!(swing&&dealt>0&&!fatal&&cinema?.isActive()&&!cinema.blocked?.()&&!scope.fastBattle')&&ui.includes('if(swing&&!deferEligible){swing.contactImmediate=true;finishSwingContact(swing.eventId);}')&&ui.includes('const defer=deferEligible&&!swing.contactImmediate?paint=>{queued=queueSwingContact(swing,impact,target,paint,sound);return queued;}:null;')&&ui.includes('if(!defer)sound();'),'fatal and unsupported/fast paths retain immediate original presentation; only accepted nonfatal manual motion may defer');
assert.ok(ui.includes('if(swingContactBatches.has(item.eventId)){const rig=root.querySelector(')&&ui.includes("!['gsap','atlas-30fps'].includes(rig.dataset.rigDirector)")&&ui.includes('finishSwingContact(item.eventId);'),'unavailable authored rig contact falls back to the original accepted presentation');
assert.ok(ui.includes('swingContactBatches.delete(eventId);clearTimeout(batch.timer);')&&ui.includes('if(batch.battle!==current||batch.receipts.has(id))return false;')&&ui.includes('batch.receipts.set(id,{target,paint,sound});')&&ui.includes('for(const entry of entries)safely(entry.sound);')&&ui.includes('for(const entry of entries)safely(entry.paint);'),'each accepted deferred receipt is unique, its batch consumed once, original sound and paint delivered once');
const cinema=fs.readFileSync(path.join(root,'pve-cinema.js'),'utf8');
assert.ok(cinema.includes("if(fatal&&!blocked()&&b.src)")&&cinema.includes("add('ghost'"),'perspective lethal receipt preserves actual enemy art for the fade');
assert.ok(cinema.includes('if(painted)return false;painted=true;prepare();')&&cinema.includes("if(!fatal&&typeof deferPaint==='function'){paint.prepare=prepare;deferred=deferPaint(paint);if(deferred)return true;}")&&cinema.includes('return paint();'),'cinema itself accepts deferred paint only for nonfatal and guards its once-only callback');
assert.ok(ui.includes('enqueueCombatPose(target,defeated?"death":isPlayer?"hero-hit":crit?"crit":"flinch"'),'lethal actor pose is queued for the post-render DOM node');
assert.ok(ui.includes('else if(item.kind==="death"){if(!item.ghostShown)A.death?.(el);}'),'deferred death pose is played after render');
assert.ok(ui.includes('else A.enemyHit?.(el,item.role,item.type,item.identity,item.eventId,item.kind==="crit",elapsed,item.kind==="block"?"block":item.reaction,item.contact,item.impactId)'),'non-lethal actor hit forwards the contact delay for recoil');
console.log('Combat run 1 coverage passed: 7 classes, 21 specializations, combo definitions, enemy roles, hit/death/victory and 5 status layers.');
