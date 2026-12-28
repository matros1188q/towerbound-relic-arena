'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../tower-expedition-map.js'), 'utf8');
const context = { globalThis: {}, Math, JSON, Object, String, Number };
context.window = context.globalThis;
vm.runInNewContext(source, context);
const api = context.globalThis.TowerboundExpeditionMap;
assert.ok(api, 'expedition map API is exported');

const shape = value => value.routes || value.layers.map(layer => layer.map(node => ({
  id: node.id, type: node.type, routeId: node.routeId, position: node.position, next: node.next
})));

for (let stage = 1; stage <= 250; stage++) {
  const seed = 'towerbound-floor-' + stage;
  const map = api.createMap(stage, seed);
  const repeat = api.createMap(stage, seed);
  assert.ok(map.routeLengths.swift === 3, 'quick route always has 3 events');
  assert.ok(map.routeLengths.standard >= 5 && map.routeLengths.standard <= 6, 'standard route has 5–6 events');
  assert.ok(map.routeLengths.danger >= 7 && map.routeLengths.danger <= 8, 'danger route has 7–8 events');
  assert.equal(map.eventCount, map.routeLengths.danger);
  assert.ok(map.biome && map.biome.id === api.getBiomeForStage(stage).id, 'biome remains tied to the floor');
  assert.equal(map.biome.chapterId, Math.ceil(stage / 50), 'floor stays in its existing 50-stage chapter');
  assert.ok(map.biome.background.startsWith('assets/chapters/'), 'chapter map reuses the existing chapter artwork');
  assert.ok(map.fogOfWar && map.discovered.includes('start'), 'fog-of-war starts with the entrance discovered');
  assert.equal(map.discovered.length, 4, 'the entrance and three first event choices are revealed');
  assert.ok(map.nodes.every(node => node.position && node.position.x > 0 && node.position.x < 1 && node.position.y > 0 && node.position.y < 1), 'procedural nodes receive normalized positions');
  assert.ok(map.nodes.filter(node => node.routeId === 'swift').every(node => node.position.x >= 0.09 && node.position.x <= 0.14), 'quick route stays in the left lane');
  assert.ok(map.nodes.filter(node => node.routeId === 'standard').every(node => node.position.x >= 0.46 && node.position.x <= 0.54), 'standard route stays centered');
  assert.ok(map.nodes.filter(node => node.routeId === 'danger').every(node => node.position.x >= 0.86 && node.position.x <= 0.91), 'danger route stays in the right lane');
  assert.ok(map.nodes.every(node => node.position.y >= 0.12 && node.position.y <= 0.88), 'event rows leave space for entrance and boss');
  const alternate = api.createMap(stage, seed + '-alternate');
  assert.notEqual(JSON.stringify(shape(map)), JSON.stringify(shape(alternate)), 'different seeds produce different route geometry');
  assert.equal(map.boss.type, 'boss');
  assert.ok(map.layers[1].some(node => node.routeId === 'standard' && node.next.some(id => api.getNode(map, id)?.routeId === 'danger')), 'standard route offers a deterministic fork into the dangerous route');

  assert.equal(JSON.stringify(shape(map)), JSON.stringify(shape(repeat)), 'same seed creates the same map');

  for (const routeId of ['swift', 'standard', 'danger']) {
    const route = map.nodes.filter(node => node.routeId === routeId).sort((x,y) => x.layer-y.layer);
    assert.equal(route.length, map.routeLengths[routeId], 'route length matches its metadata');
    assert.equal(route[route.length-1].next[0], 'boss', 'each route reaches the final battle');
    if (routeId === 'swift') assert.ok(route.every(node => ['passage','rest','merchant'].includes(node.type)), 'quick route avoids combat and loot nodes');
    assert.ok(route.every((node,index) => index === route.length-1 || node.next.includes(route[index+1].id)), 'route has no dead ends');
  }

  let current = 'start', visited = 0;
  const chosenRoute = map.routeLengths.danger;
  while (current !== 'boss' && visited < 9) {
    const choices = api.availableNodes(map);
    assert.ok(choices.length, 'every generated route remains reachable');
    const nextDanger = choices.find(choice => choice.routeId === 'danger') || choices.find(choice => choice.type === 'boss');
    const node = api.selectNode(map, nextDanger.id);
    current = node.id;
    if (node.type !== 'boss') { api.completeCurrentNode(map); visited++; }
  }
  assert.equal(current, 'boss', 'every route reaches the final battle');
  assert.equal(visited, chosenRoute, 'danger route visits all its events');
  assert.equal(map.completed, true);
}

assert.equal(api.getBiomeForStage(1).id, 'chapter-1');
assert.equal(api.getBiomeForStage(50).id, 'chapter-1');
assert.equal(api.getBiomeForStage(51).id, 'chapter-2');
assert.equal(api.getBiomeForStage(100).id, 'chapter-2');
assert.equal(api.getBiomeForStage(101).id, 'chapter-3');
assert.equal(api.getBiomeForStage(150).id, 'chapter-3');
assert.equal(api.getBiomeForStage(151).id, 'chapter-4');
assert.equal(api.getBiomeForStage(200).id, 'chapter-4');
assert.equal(api.getBiomeForStage(201).id, 'chapter-5');
assert.equal(api.getBiomeForStage(250).id, 'chapter-5');

const sample = api.createMap(37, 'locked-route', { eventCount: 5 });
const first = api.availableNodes(sample)[0];
assert.throws(() => api.selectNode(sample, 'boss'), /недоступна/i);
api.selectNode(sample, first.id);
assert.equal(api.getNode(sample, first.id).status, 'current');

const forkMap = api.createMap(37, 'branch-choice');
const standardEntry = api.availableNodes(forkMap).find(node => node.routeId === 'standard');
api.selectNode(forkMap, standardEntry.id);
api.completeCurrentNode(forkMap);
const standardSecond = api.availableNodes(forkMap).find(node => node.routeId === 'standard');
api.selectNode(forkMap, standardSecond.id);
api.completeCurrentNode(forkMap);
assert.ok(api.availableNodes(forkMap).some(node => node.routeId === 'danger'), 'player can leave the standard path and choose a dangerous branch');

// Verify real engine progression: intermediate battles pay rewards but do not clear the floor.
const balanceDir = require('node:path').join(__dirname, '../configs/balance');
const balance = Object.fromEntries(require('node:fs').readdirSync(balanceDir)
  .filter(file => file.endsWith('.json'))
  .map(file => [file.slice(0, -5), JSON.parse(require('node:fs').readFileSync(require('node:path').join(balanceDir, file), 'utf8'))]));
const { createEngine } = require('../rpg-rework-v2.js');
const engine = createEngine(balance, { random: () => 0.4, now: () => 1700000000000 });
engine.createCharacter('Expedition QA', 'assassin');
const character = engine.state.characters[0];
const initial = engine.beginStage(character.id, 1);
assert.ok(initial && character.run.stage, 'floor initializes before route events');
character.run.stage.expeditionRoute = 'swift';
let encounter = engine.setExpeditionEncounter(character.id, 'normal', false, false);
let result = engine.finishEnemy(character.id, { targetIndex: 0 });
assert.equal(result.xp, 0, 'quick-route intermediate fights award no experience');
assert.equal(result.loot.length, 0, 'quick-route intermediate fights drop no gear');
assert.equal(result.encounterComplete, true, 'intermediate combat node completes');
assert.equal(result.stageComplete, false, 'intermediate node does not clear the floor');
assert.ok(character.run.stage, 'floor remains active between route events');
encounter = engine.setExpeditionEncounter(character.id, 'elite', true, false);
result = engine.finishEnemy(character.id, { targetIndex: 0 });
assert.equal(result.stageComplete, true, 'final encounter completes the floor');
assert.ok(result.xp > 0, 'quick route final grants reduced but meaningful experience');
assert.equal(result.loot.length, 0, 'quick route suppresses final gear drops');
assert.equal(character.run.stage, null, 'floor state closes only after final encounter');
assert.equal(character.progress.currentStage, 2, 'floor progression advances exactly once');
const ui = require('node:fs').readFileSync(require('node:path').join(__dirname, '../rpg-rework-ui.js'), 'utf8');
assert.ok(ui.includes('function showExpeditionMap()') && ui.includes('function renderExpeditionMap()'), 'floor start opens the parchment route map');
assert.ok(ui.includes('data-expedition-node') && ui.includes('selectExpeditionNode(t.dataset.expeditionNode)'), 'route nodes are interactive');
assert.ok(ui.includes('selectedStage=stage;towerMapOpen=false;save();showExpeditionMap();return;'), 'selecting an accessible floor opens its expedition route map immediately');
assert.ok(ui.includes('[data-action=\\"expedition-back\\"],[data-action=\\"map-floor-event\\"]') && ui.includes('if(t.dataset.action==="expedition-back")'), 'expedition overlay navigation is delegated from document-level overlays');
assert.ok(ui.includes('if(last?.encounterComplete&&!last.stageComplete)'), 'intermediate fights return to the route without clearing the floor');
assert.ok(ui.includes('const isFinalEncounter=node.type==="boss"') && ui.includes('setExpeditionEncounter(c.id,encounterKind,isFinalEncounter,isBossFloor)'), 'only the dedicated boss node marks an expedition encounter as floor-final');
assert.ok(ui.includes('node.type==="elite"?"elite":"normal"'), 'ordinary combat nodes use normal encounters and elite nodes retain elite encounters');
assert.ok(ui.includes('c.run.stage.expeditionRoute=node.routeId'), 'chosen route persists with combat save data');
assert.ok(ui.includes('run.expeditionMapAttempts') && ui.includes(':attempt:'), 'replaying a cleared floor advances its map seed');
assert.ok(ui.includes('previousAttempts') && ui.includes('run.expeditionMapAttempts||previousAttempts'), 'replay attempts survive a fresh run object');
assert.ok(ui.includes('tb-expedition-fog') && ui.includes('map.discovered'), 'the active atlas renders persisted fog of war');
const atlasCss = fs.readFileSync(require.resolve('../rpg-rework-ui.css.js'), 'utf8');
assert.ok(atlasCss.includes('align-items:stretch;justify-content:stretch;padding:0') && atlasCss.includes('width:100%;height:100dvh') && atlasCss.includes('max-height:100dvh'), 'expedition atlas fills the viewport instead of rendering as a constrained modal');
assert.ok(atlasCss.includes('env(safe-area-inset-top,0px)') && atlasCss.includes('env(safe-area-inset-bottom,0px)'), 'full-screen expedition atlas respects iPhone safe areas');
assert.ok(ui.includes('node.id==="start"?0.055:node.id==="boss"?0.91')&&ui.includes('Math.max(0.14,Math.min(0.86,p.x))'), 'entrance, boss and outer route nodes remain inside narrow mobile viewports');

assert.ok(ui.includes('function showExpeditionNodeOverlay(node,voiceFresh=false)') && ui.includes('function resolveExpeditionNodeAction(action,sourceButton)'), 'treasure, cache and merchant nodes open a dedicated interaction flow');
assert.ok(ui.includes('if(["treasure","cache","merchant","event"].includes(node.type)){showExpeditionNodeOverlay(node,true);return;}'), 'reward, merchant and event nodes do not auto-resolve when selected');
assert.ok(ui.includes('engine.grantExpeditionReward(c.id,node.type==="cache"&&(node.livingVictory||node.livingAdventure)?"hidden-cache":node.type)'), 'treasure and cache rewards use the expedition reward engine');
assert.ok(ui.includes('Получено опыта: +') && ui.includes('Получено серебра: +') && ui.includes('Снаряжение: в этот раз ничего не найдено.'), 'the reward receipt reports XP, silver and missing or found equipment');
assert.ok(ui.includes('data-expedition-node-action="merchant-small"') && ui.includes('data-expedition-node-action="merchant-large"'), 'merchant offers distinct small and large healing purchases');
assert.ok(ui.includes('if(wallet<price){notify(') && ui.includes('if(before>=maximum){notify('), 'merchant validates currency and health before charging the player');
assert.ok(ui.includes('[data-expedition-node-action]') && ui.includes('if(t.dataset.expeditionNodeAction!==undefined){resolveExpeditionNodeAction(t.dataset.expeditionNodeAction,t);return;}'), 'expedition interaction buttons are connected to the delegated click handler');
assert.ok(ui.includes('pendingNode?.status==="current"&&["treasure","cache","merchant"].includes(pendingNode.type)'), 'unfinished node interactions reopen after map restoration');
assert.ok(ui.includes('data-expedition-node-action="seal-portal"') && ui.includes('data-expedition-node-action="destroy-portal"'), 'portal events have distinct actions');
assert.ok(ui.includes('document.querySelector(".tb-map-event-overlay")?.remove();') && ui.includes('document.querySelector(".tb-expedition-overlay")?.remove();'), 'event-triggered combat closes both stacked event and map overlays before rendering the battle');
assert.ok(ui.includes('document.body.classList.remove("tb-expedition-map-open");'), 'event combat clears the map-open body state before showing the arena');
assert.ok(ui.includes('Клад Башни'), 'treasure uses the neutral current lore label');
console.log('EXPEDITION MAP PASS: 250 deterministic maps, modular route forks, short/standard/danger routes, intermediate combat, final progression.');
