'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const archivePath = path.join(root, 'art-inbox', 'towerbound_462_separate_cards.zip');
const cardsDir = path.join(root, 'assets', 'cards');
const manifestPath = path.join(root, 'configs', 'cards', 'expansion_art_manifest.json');
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'towerbound-expansion-art-'));

function updateToken(filePath, oldToken, newToken) {
  const source = fs.readFileSync(filePath, 'utf8');
  const oldCount = source.split(oldToken).length - 1;
  const newCount = source.split(newToken).length - 1;
  if (oldCount === 1) {
    fs.writeFileSync(filePath, source.replace(oldToken, newToken));
    return;
  }
  if (oldCount === 0 && newCount >= 1) return;
  throw new Error('Expected exactly one version token in ' + path.relative(root, filePath) +
    '; old=' + oldCount + ', new=' + newCount);
}

function inspectPng(buffer, label) {
  if (buffer.length < 1024 || !buffer.subarray(0, 8).equals(pngSignature)) {
    throw new Error('Invalid or too-small PNG: ' + label);
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width !== 128 || height !== 192) {
    throw new Error('Unexpected image dimensions for ' + label + ': ' + width + 'x' + height);
  }
  return { width, height };
}

try {
  if (!fs.existsSync(archivePath)) throw new Error('Source archive not found: ' + archivePath);

  const current = require(path.join(root, 'cards-expansion.js'));
  if (!current || !current.cards) throw new Error('cards-expansion.js does not export its card database');
  const expectedIds = Object.keys(current.cards);
  if (expectedIds.length !== 462) {
    throw new Error('Expected exactly 462 expansion cards; found ' + expectedIds.length);
  }

  const entries = execFileSync('unzip', ['-Z1', archivePath], { encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);

  if (entries.length !== 462) {
    throw new Error('Expected 462 PNG files in archive; found ' + entries.length);
  }

  const archiveNames = new Set();
  for (const entry of entries) {
    if (path.basename(entry) !== entry || !/^[a-z0-9_]+\.png$/.test(entry)) {
      throw new Error('Unexpected archive entry name: ' + entry);
    }
    if (archiveNames.has(entry)) throw new Error('Duplicate archive entry: ' + entry);
    archiveNames.add(entry);
  }

  for (const id of expectedIds) {
    if (!archiveNames.has(id + '.png')) {
      throw new Error('Artwork missing for card ID: ' + id);
    }
  }
  for (const name of archiveNames) {
    if (!current.cards[name.slice(0, -4)]) {
      throw new Error('Archive contains an unknown card image: ' + name);
    }
  }

  execFileSync('unzip', ['-q', archivePath, '-d', tempDir], { stdio: 'inherit' });
  fs.mkdirSync(cardsDir, { recursive: true });

  const imageHashes = new Map();
  for (const id of expectedIds) {
    const fileName = id + '.png';
    const sourcePath = path.join(tempDir, fileName);
    const targetPath = path.join(cardsDir, fileName);
    const buffer = fs.readFileSync(sourcePath);
    const dimensions = inspectPng(buffer, fileName);
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');

    if (fs.existsSync(targetPath)) {
      const existing = fs.readFileSync(targetPath);
      const existingHash = crypto.createHash('sha256').update(existing).digest('hex');
      if (existingHash !== hash) {
        throw new Error('Refusing to overwrite different existing artwork: ' + targetPath);
      }
    } else {
      fs.copyFileSync(sourcePath, targetPath);
    }
    imageHashes.set(id, { sha256: hash, width: dimensions.width, height: dimensions.height });
  }

  execFileSync(process.execPath, [path.join(root, 'tools', 'generate-card-expansion.cjs')], {
    cwd: root,
    stdio: 'inherit'
  });

  const generatedPath = path.join(root, 'cards-expansion.js');
  delete require.cache[require.resolve(generatedPath)];
  const generated = require(generatedPath);
  const records = [];

  for (const id of expectedIds) {
    const card = generated.cards[id];
    const image = './assets/cards/' + id + '.png';
    if (!card || card.image !== image || card.placeholderArt !== false) {
      throw new Error('Generator did not attach the real PNG to card ' + id);
    }
    const meta = imageHashes.get(id);
    records.push({
      id,
      name: card.name,
      classId: card.classId,
      branchId: card.branchId,
      type: card.type,
      rarity: card.rarity,
      file: id + '.png',
      path: 'assets/cards/' + id + '.png',
      image,
      width: meta.width,
      height: meta.height,
      sha256: meta.sha256
    });
  }

  const branchCounts = new Map();
  for (const record of records) branchCounts.set(record.branchId, (branchCounts.get(record.branchId) || 0) + 1);
  if (branchCounts.size !== 21 || [...branchCounts.values()].some(count => count !== 22)) {
    throw new Error('Expected 21 branches with 22 images each');
  }

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify({
    version: 1,
    sourceArchive: 'art-inbox/towerbound_462_separate_cards.zip',
    total: records.length,
    branches: branchCounts.size,
    cardsPerBranch: 22,
    imageDirectory: 'assets/cards',
    filenameConvention: '<card_id>.png',
    dimensions: { width: 128, height: 192 },
    cards: records
  }, null, 2) + '\n');

  updateToken(path.join(root, 'index.html'), './cards-expansion.js?v=1', './cards-expansion.js?v=2');
  updateToken(path.join(root, 'service-worker.js'), './cards-expansion.js?v=1', './cards-expansion.js?v=2');

  // The main branch advances the PWA cache independently as features ship.
  // Bump the actual current cache token instead of assuming an obsolete baseline.
  const serviceWorkerPath = path.join(root, 'service-worker.js');
  const serviceWorker = fs.readFileSync(serviceWorkerPath, 'utf8');
  const cacheMatch = serviceWorker.match(/^const CACHE = 'towerbound-v(\\d+)';$/m);
  if (!cacheMatch) throw new Error('Could not find the Towerbound service-worker cache version');
  const nextCacheVersion = Number(cacheMatch[1]) + 1;
  fs.writeFileSync(serviceWorkerPath, serviceWorker.replace(
    cacheMatch[0],
    "const CACHE = 'towerbound-v" + nextCacheVersion + "';"
  ));

  console.log('CARD ART INSTALL PASS: ' + records.length + ' cards, ' + branchCounts.size +
    ' branches, all PNGs 128x192, zero placeholders.');
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
