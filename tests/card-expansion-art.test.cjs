'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const expansion = require(path.join(root, 'cards-expansion.js'));
const manifest = JSON.parse(fs.readFileSync(
  path.join(root, 'configs', 'cards', 'expansion_art_manifest.json'), 'utf8'
));

assert.equal(expansion.count, 462, 'Expansion generator must expose 462 cards');
const cards = Object.values(expansion.cards);
assert.equal(cards.length, 462, 'Expansion database must contain 462 cards');
assert.equal(cards.filter(card => card.expansion).length, 462, 'Every card must be marked as an expansion card');
assert.equal(manifest.total, 462, 'Expansion art manifest total must be 462');
assert.equal(manifest.cards.length, 462, 'Expansion art manifest must list all images');
assert.equal(manifest.branches, 21, 'There must be 21 specialization branches');
assert.equal(manifest.cardsPerBranch, 22, 'Each specialization must have 22 cards');
assert.deepEqual(manifest.dimensions, { width: 128, height: 192 });

const manifestById = new Map(manifest.cards.map(record => [record.id, record]));
assert.equal(manifestById.size, 462, 'Manifest card IDs must be unique');

const branchCounts = new Map();
for (const card of cards) {
  const expectedImage = './assets/cards/' + card.id + '.png';
  assert.equal(card.image, expectedImage, 'Wrong image path for ' + card.id);
  assert.equal(card.placeholderArt, false, 'Placeholder still active for ' + card.id);
  assert.equal(card.expansion, true, 'Expansion flag missing for ' + card.id);

  const record = manifestById.get(card.id);
  assert.ok(record, 'Missing manifest entry for ' + card.id);
  assert.equal(record.file, card.id + '.png');
  assert.equal(record.path, 'assets/cards/' + card.id + '.png');
  assert.equal(record.classId, card.classId);
  assert.equal(record.branchId, card.branchId);
  assert.equal(record.name, card.name);

  const imagePath = path.join(root, 'assets', 'cards', card.id + '.png');
  assert.ok(fs.existsSync(imagePath), 'Missing card artwork: ' + imagePath);
  const png = fs.readFileSync(imagePath);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 128, 'Unexpected width for ' + card.id);
  assert.equal(png.readUInt32BE(20), 192, 'Unexpected height for ' + card.id);
  branchCounts.set(card.branchId, (branchCounts.get(card.branchId) || 0) + 1);
}

assert.equal(branchCounts.size, 21);
for (const [branch, count] of branchCounts) {
  assert.equal(count, 22, 'Wrong image count for branch ' + branch);
}
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const expansionScript = index.match(/\.\/cards-expansion\.js\?v=\d+/);
assert.ok(expansionScript, 'Versioned expansion catalog must be loaded');
const serviceWorker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
assert.ok(serviceWorker.includes(expansionScript[0]), 'Offline shell must cache the exact versioned expansion catalog');
const cacheVersion = serviceWorker.match(/^const CACHE = 'towerbound-v(\d+)';$/m);
assert.ok(cacheVersion && Number(cacheVersion[1]) > 0, 'Service worker must declare a numeric Towerbound cache version');

const ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
assert.ok(ui.includes('function cardArtPath(card)'), 'battle renderer has a canonical card artwork resolver');
assert.ok(ui.includes('canonical=CARD_DATABASE[id]')&&ui.includes('placeholder.*\\.svg'), 'canonical card art wins over stale placeholder URLs in persisted cards');
assert.ok(ui.includes('return CARD_ART_ROOT+"strike.png"'), 'missing card artwork falls back to the safe Strike image');
assert.equal(ui.split('image=cardArtPath(card)').length-1,3, 'battle hand, merchant and codex share the canonical resolver');
console.log('CARD EXPANSION ART TEST PASS: 462/462 card images resolved, 21 branches, no placeholders.');
