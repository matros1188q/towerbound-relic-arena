'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const groups={
 progression:['expedition-map.test.cjs','progression-interface.test.cjs','paragon-runtime.test.cjs','progression-balance.test.cjs','full-game-audit.cjs','polish-onboarding.test.cjs'],
 cards:['card-codex-redesign.test.cjs','card-system-audit.cjs','card-onboarding.test.cjs','aaa-card-locale.test.cjs','specialization-mastery.test.cjs','specialization-mastery-runtime.test.cjs'],
 combat:['combat-reliability.test.cjs','combat-deep-regression.test.cjs','combat-run1-coverage.test.cjs','combat-animation-integration.test.cjs','combat-runtime.test.cjs','adaptive-mob-tactics.test.cjs','adaptive-mob-runtime.test.cjs','adaptive-boss-personality.test.cjs','adaptive-boss-personality-runtime.test.cjs'],
 equipment:['save-economy-audit.cjs','loot-combat-update.test.cjs','item-modal-visual-viewport.test.cjs','roadmap22-refine-history-runtime.test.cjs','equipment-modal-viewport-regression.test.cjs','cleanup-boundaries.test.cjs'],
 social:['social-endgame.test.cjs','guild-social.test.cjs','community-guild-poll.test.cjs','lira-companion.test.cjs','roadmap28-lira-runtime.test.cjs','battle-reference-match.test.cjs'],
 interface:['interactive-controls-audit.cjs','header-layout.test.cjs','repo-integrity.test.cjs','design-system.test.cjs','motion-runtime.test.cjs','class-2d-rigs.test.cjs','art-asset-manifest.cjs','character-art.test.cjs','art-ui-atlas.test.cjs'],
 model:['balance-sim.cjs','card-driven-balance-sim.cjs','economy-sim.cjs']
};
const group=process.env.TB_GROUP;assert(groups[group]);const out='qa-artifacts/logic/'+group;fs.mkdirSync(out,{recursive:true});
let results=[];for(const f of groups[group]){
 const start=Date.now();
 if(!fs.existsSync('tests/'+f)){results.push({f,status:'missing'});continue;}
 const r=spawnSync(process.execPath,['tests/'+f],{encoding:'utf8',timeout:420000,maxBuffer:40*1024*1024,env:{...process.env}});
 const log=(r.stdout||'')+'\n'+(r.stderr||'');fs.writeFileSync(out+'/'+f+'.log',log);
 const lines=log.split('\n'),err=lines.filter(x=>/AssertionError|^Error:|^not ok|^# fail|SyntaxError|ReferenceError|TypeError/.test(x)).slice(0,12);
 const result={f,status:r.status===0?'pass':'fail',exit:r.status,signal:r.signal,ms:Date.now()-start,error:r.error?.message,summary:r.status===0?lines.filter(x=>/PASS|passed/i.test(x)).slice(-3):err};results.push(result);console.log('LOGIC_TEST '+JSON.stringify(result));}
fs.writeFileSync(out+'/report.json',JSON.stringify(results,null,2));if(results.some(x=>x.status!=='pass'))process.exitCode=1;