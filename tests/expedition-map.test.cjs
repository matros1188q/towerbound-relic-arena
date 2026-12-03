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

for (let stage = 1; stage <= 250; stage++) {
  const seed = 'towerbound-floor-' + stage;
  const map = api.createMap(stage, seed);
  assert.ok(map.eventCount >= 3 && map.eventCount <= 8, 'event count stays within 3..8');
  assert.equal(map.layers.length, map.eventCount);
  assert.equal(map.start.next.length, 1);
  assert.ok(map.boss && map.boss.type === 'boss');

  const repeat = api.createMap(stage, seed);
  const shape = value => value.layers.map(layer => layer.map(node => ({
    id: node.id, type: node.type, next: node.next
  })));
  assert.deepEqual(shape(map), shape(repeat), 'same seed creates the same map');

  let current = 'start';
  let visited = 0;
  while (current !== 'boss' && visited < 9) {
    const choices = api.availableNodes(map);
    assert.ok(choices.length, 'every generated route remains reachable');
    const node = api.selectNode(map, choices[0].id);
    current = node.id;
    if (node.type !== 'boss') {
      api.completeCurrentNode(map);
      visited++;
    }
  }
  assert.equal(current, 'boss', 'every route reaches the final battle');
  assert.equal(visited, map.eventCount, 'exactly 3..8 events precede the boss');
  assert.equal(map.completed, true);
}

const sample = api.createMap(37, 'locked-route', { eventCount: 5 });
const first = api.availableNodes(sample)[0];
assert.throws(() => api.selectNode(sample, 'boss'), /недоступна/i);
api.selectNode(sample, first.id);
assert.equal(api.getNode(sample, first.id).status, 'current');
console.log('EXPEDITION MAP PASS: 250 floors, deterministic seeds, 3–8 events, no dead ends.');
