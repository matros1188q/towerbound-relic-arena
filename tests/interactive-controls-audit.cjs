'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');

assert.ok(ui.includes('async function handleModernClick(event){'),'the active RPG renderer owns one delegated click handler');
const declaredActions=[...ui.matchAll(/data-action=["']([^"']+)["']/g)].map(match=>match[1]);
// The production handler also handles a few modal and workshop controls
// before the switch. Accept literal guard comparisons in that handler, not
// arbitrary action strings in markup.
const handlerStart=ui.indexOf("async function handleModernClick(event){"),handlerEnd=ui.indexOf("function showCardRewardScreen(",handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart);
const handler=ui.slice(handlerStart,handlerEnd);
const guards=new Set([...handler.matchAll(/t\.dataset\.action\s*===\s*["']([^"']+)["']/g)].map(m=>m[1]));
const cases=new Set([...handler.matchAll(/case\s+["']([^"']+)["']\s*:/g)].map(m=>m[1]));
const missingActions=[...new Set(declaredActions)].filter(action=>!cases.has(action)&&!guards.has(action));
assert.deepEqual(missingActions,[],'every literal data-action button must map to a real delegated branch');

assert.ok(!ui.includes('async async function handleModernClick(event){'),'delegated handler has exactly one async modifier');
assert.match(ui,/root\.addEventListener\("click",event=>\{const p=handleModernClick\(event\)/,'the active renderer mounts its delegated click handler');
const delegatedClosest=[...ui.matchAll(/event\.target\?\.closest\?\.\("([^"]+)"\)/g)].map(m=>m[1]).find(x=>x.includes("[data-action]"))||"";assert.ok(["[data-action]","[data-relic-buy]","[data-stash-deposit]","[data-stash-withdraw]"].every(sel=>delegatedClosest.includes(sel)),'the delegated handler resolves map, relic and shared-stash actions from the closest actionable control');
for(const action of ['bottom-map','bottom-profile','bottom-shop','bottom-account','skip-floors','daily-chest','stats-close','confirm-branch','cancel-branch','tree-close','tree-center','equip-best','end-turn','account-sync']){
 assert.ok(ui.includes('case "'+action+'"'), 'active RPG handler supports '+action);
}
assert.ok(ui.includes('case "daily-chest":')&&ui.includes('engine.claimDailyChest(c.id)'),'daily chest claims rewards through the current game engine');
assert.ok(ui.includes('case "skip-floors":showSkipFloorsModal();'),'skip floors opens its current confirmation flow');
const resetFlow=ui.slice(ui.indexOf('function resetTowerFloors(){'),ui.indexOf('function showLevelUpModal('));
assert.ok(resetFlow.includes('engine.voluntaryRestart(c.id)')&&resetFlow.includes('c.progress.currentStage=1')&&resetFlow.includes('c.deck=[]')&&resetFlow.includes('c.run.playerHp=engine.maxHp(c)')&&!resetFlow.includes('showStarterDeckModal()')&&resetFlow.includes('screen="map"'), 'tower reset returns to floor one, restores full health and keeps saved decks until the player selects a combat deck');
const mapNavigation=ui.slice(ui.indexOf('case "bottom-map":'),ui.indexOf('case "open-discoveries":'));
assert.ok(mapNavigation.includes('if(towerFloorSession?.challengeOriginalEngine){finishChallengeTowerFloor(false,{abort:true,silent:true});')&&mapNavigation.includes('activeNavSection="map";if(battle){clearPendingTurnTimer();battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle.paused=true;}screen="map";')&&mapNavigation.includes('render();save();break;'),'regular bottom-map freezes enemy queue, pauses and saves the same battle; challenge branch aborts through its explicit handler');
assert.ok(ui.includes('if(battle&&battle.characterId===c.id){battle.paused=false;screen="battle";render();'),'Continue resumes the same battle instead of creating a fresh stage');
assert.ok(ui.includes('battle.handRecoveryTurn!==Number(battle.playerTurnCount||0)')&&ui.includes('drawCards(5);save();'),'empty player hands recover a draw once per player turn');
assert.ok(ui.includes('tb-empty-hand-note'),'an empty exhausted hand has a visible explanation instead of a blank card row');
const shopArt=ui.slice(ui.indexOf('SHOP_PRODUCT_ART='),ui.indexOf('function cosmeticStoreMarkup'));
const shopArtIds=['xp_10','xp_20','xp_50','xp_100','heal_10','heal_25','heal_35','heal_50','drop_20','drop_50','drop_75','drop_100','repair_kit','silver_charm','potion_case','refine_10','refine_20','refine_guard','stone_cache','extra_socket','pity_token'];
const itemArtMap=ui.slice(ui.indexOf('const ITEM_ART_BY_ID='),ui.indexOf('const NEW_ITEM_ART='));
for(const id of shopArtIds){
 assert.ok(shopArt.includes('"'+id+'":ITEM_ART_BY_ID.'+id),'shop product uses its semantic art mapping: '+id);
 const directApproved={repair_kit:"./assets/ui/visual210/rewards/category-forge.webp",potion_case:"./assets/gothic/slots/belt.webp",refine_guard:"./assets/ui/visual210/hero/material-guard.webp",extra_socket:"./assets/ui/visual210/hero/material-chisel.webp",pity_token:"./assets/ui/equipment-sheet/badges/star_badge.png"};
 if(directApproved[id]){
  assert.ok(itemArtMap.includes(id+':"'+directApproved[id]+'"'),'approved semantic source mapping: '+id);
  assert.ok(fs.existsSync(path.join(root,directApproved[id])),'approved source illustration exists: '+id);
 }else{
  const match=itemArtMap.match(new RegExp('^\\s*'+id+':NEW_ITEM_ART_ROOT\\+"([^"]+)"','m'));
  assert.ok(match,'shop product has a packaged source illustration: '+id);
  assert.ok(fs.existsSync(path.join(root,'assets/item-art',match[1])),'shop illustration exists in the repository deployment bundle: '+id);
 }
}
assert.ok(css.includes('Character menu thumbnail sizing fix')&&css.includes('.tb-profile-hub-emoji img{display:block!important;'),'character menu thumbnails render at their own image dimensions');
assert.ok(css.includes('.tb-skip-floors-overlay{position:fixed!important;inset:0!important;z-index:1000002!important;'),'skip confirmation stacks above the fixed game root');
assert.ok(ui.includes('root.addEventListener("change",event=>{const input=event.target?.closest?.("[data-setting]")'),'account preference checkboxes persist on change');
assert.ok(ui.includes('case "bottom-profile":activeNavSection="profile";pendingBranchId=null;profileTab="stats";statsOverlayOpen=true;screen="profile";render();break;'),'profile navigation clears stale branch preview and opens the current full-screen stats view');
assert.ok(/if\(t\.dataset\.branch\)\{pendingBranchId=t\.dataset\.branch===live\(\)\?\.branch\?null:t\.dataset\.branch;render\(\);[^]*?return;\}/.test(ui)&&!ui.includes('engine.chooseBranch(live().id,t.dataset.branch,0)'), 'specialization buttons preview first and cannot bypass the respec price');
assert.ok(ui.includes('case "confirm-branch":')&&ui.includes('case "cancel-branch":'), 'specialization preview has explicit confirm and cancel actions');
assert.ok(ui.includes('case "reset-tree":resetTalentTree();break;')&&ui.includes('function resetTalentTree(){'), 'talent tree reset button invokes the paid reset workflow');
assert.ok(['[data-relic-buy]','[data-stash-deposit]','[data-stash-withdraw]'].every(s=>delegatedClosest.includes(s))&&ui.includes('engine.purchaseRelic(c.id,t.dataset.relicBuy)')&&ui.includes('engine.stashDeposit(c.id,t.dataset.stashDeposit)')&&ui.includes('engine.stashWithdraw(c.id,t.dataset.stashWithdraw)'), 'relic shop and shared stash controls invoke their engine transactions');
assert.ok(['[data-run-modifier]','[data-eg-launch]'].every(s=>delegatedClosest.includes(s))&&ui.includes('engine.setRunModifier(c.id,t.dataset.runModifier)')&&ui.includes('endgame.open(t.dataset.egLaunch||"tower")'), 'run modifier choices and infinite tower launch are wired');
assert.ok(ui.includes('[data-shaman-free-mode]')&&ui.includes('battle.shamanFreeMode=!battle.shamanFreeMode')&&ui.includes('Number(c.totem)<3'), 'Shaman free-card toggle is restricted to the player turn with three totems');
assert.ok(ui.includes('case "open-season-modifiers":showSeasonModifiersOverlay();break;')&&ui.includes('function showSeasonModifiersOverlay(){'), 'season modifier control opens the active and available modifier details');
assert.ok(ui.includes('function arenaBackgroundForStage(stage)')&&ui.includes('assets/arenas/vault-01.webp'),'arena backgrounds resolve from the current chapter map');
assert.ok(ui.includes('if(nextIndex<0){runEnemyTurnQueue(queue,queue.length,token);return;}'),'the final living mob completes round-end effects before player input returns');
const social=fs.readFileSync(path.join(root,'social-endgame.js'),'utf8');
assert.ok(social.includes("e.target.closest('#socPanel [data-soc],#socPanel [data-tab],#socPanel [data-eg]')"),"social click delegation is scoped to the social panel");
const progression=fs.readFileSync(path.join(root,'progression-24.js'),'utf8');
assert.ok(progression.includes("closest('[data-progress-tab]')")&&progression.includes('t.dataset.progressTab'),'progression tabs use their own delegated attribute');
assert.equal((progression.match(/data-tab=/g)||[]).length,0,'progression markup does not publish generic data-tab controls into the RPG root');
assert.ok(progression.includes('document.body.append(overlay)')&&progression.includes('if(!overlay?.isConnected)inject();'),'progression overlay is mounted outside the replaceable RPG render root and recreated after removal');
console.log('Towerbound active renderer interaction audit passed.');
