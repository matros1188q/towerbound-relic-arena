'use strict';const fs=require('node:fs'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');const groups={
 "progression": [
  "early-progression-audit.test.cjs",
  "progression-math.test.cjs",
  "progression-24.test.cjs",
  "day-chain.cjs",
  "season-election-engine.test.cjs",
  "expedition-reward-conservation.test.cjs",
  "camp-mutation-receipt.test.cjs",
  "visual210-rewards-engine.test.cjs",
  "visual210-rewards-runtime.test.cjs",
  "visual210-rewards-xp.test.cjs",
  "audit-reward-flow.test.cjs",
  "polish50-reward-policy.test.cjs",
  "polish50-reward-production.test.cjs",
  "roadmap20-reward-choice-runtime.test.cjs"
 ],
 "cards": [
  "card-unlocks.test.cjs",
  "card-evolution.test.cjs",
  "card-meta-progression.test.cjs",
  "card-fusion-runtime.test.cjs",
  "card-theft-runtime.test.cjs",
  "battle-card-mods.test.cjs",
  "equipment-relic-card-synergy.test.cjs",
  "auto-card-gear-parity.test.cjs",
  "auto-battle-card-synergy.test.cjs",
  "enemy-cards-runtime.test.cjs",
  "enemy-mirror-cards-runtime.test.cjs",
  "regroup-card-runtime.test.cjs",
  "card-outcome-preview.test.cjs",
  "talent-card-specialization.test.cjs",
  "tome-shop-runtime.test.cjs",
  "roadmap32-reactive-cards-runtime.test.cjs",
  "roadmap38-card-search.test.cjs",
  "roadmap37-card-appearance-red.test.cjs"
 ],
 "pvp": [
  "arena-draft.test.cjs",
  "arena-tournament.test.cjs",
  "pvp-arena-tactics.test.cjs",
  "roadmap57-pvp-runtime.test.cjs",
  "roadmap57-pvp-ui.test.cjs",
  "arena-ui-scope.test.cjs",
  "arena-real-stats-ui.test.cjs",
  "build-tools.test.cjs"
 ],
 "guild": [
  "guild-ranking-runtime.test.cjs",
  "guild-academy.cjs",
  "guild-deposit-safety.test.cjs",
  "guild-raid-isolation.test.cjs",
  "roadmap56-guild-client.test.cjs",
  "roadmap56-guild-task-runtime.test.cjs",
  "roadmap29-season-client.test.cjs",
  "community-guild-poll.test.cjs"
 ],
 "home": [
  "familiar-bond.test.cjs",
  "familiar-chest.test.cjs",
  "familiar-location-depth-runtime.test.cjs",
  "hearth-dialogue.test.cjs",
  "hearth-layout-presets.test.cjs",
  "hearth-resident-activity.test.cjs",
  "hearth-root-media-manifest.test.cjs",
  "hearth-media-root-queue.test.cjs",
  "refuge-ngplus-runtime.test.cjs"
 ],
 "inventory": [
  "aaa-chronicle-shops.test.cjs",
  "aaa-shop-touch.test.cjs",
  "inventory-chest-opening.test.cjs",
  "marked-shop-fix-runtime.test.cjs",
  "equipment-forge-reference.test.cjs",
  "roadmap16-equipment-preview.test.cjs",
  "development-workshop-ref.test.cjs",
  "lyra-workshop.cjs",
  "roadmap22-refine-history-runtime.test.cjs"
 ],
 "cloud": [
  "aaa-save-durability.test.cjs",
  "cloud-http409-guard.test.cjs",
  "cloud-save-safety.test.cjs",
  "cloud-save-conflicts.test.cjs",
  "polish50-stale-version-modern-gear.cjs",
  "save-economy-audit.cjs",
  "loot-combat-update.test.cjs"
 ]
};
const group=process.env.TB_GROUP;assert(groups[group]);const out='qa-artifacts/logic-expanded/'+group;fs.mkdirSync(out,{recursive:true});
let results=[];for(const f of groups[group]){const start=Date.now();if(!fs.existsSync('tests/'+f)){results.push({f,status:'missing'});continue;}
const r=spawnSync(process.execPath,['tests/'+f],{encoding:'utf8',timeout:240000,maxBuffer:40*1024*1024,env:{...process.env}});
const log=(r.stdout||'')+'\n'+(r.stderr||'');fs.writeFileSync(out+'/'+f+'.log',log);
const lines=log.split('\n'),err=lines.filter(x=>/AssertionError|^Error:|^not ok|^# fail|SyntaxError|ReferenceError|TypeError/.test(x)).slice(0,12);
const result={f,status:r.status===0?'pass':'fail',exit:r.status,signal:r.signal,ms:Date.now()-start,error:r.error?.message,summary:r.status===0?lines.filter(x=>/PASS|passed/i.test(x)).slice(-3):err};results.push(result);console.log('LOGIC_TEST '+JSON.stringify(result));}
fs.writeFileSync(out+'/report.json',JSON.stringify(results,null,2));if(results.some(x=>x.status!=='pass'))process.exitCode=1;