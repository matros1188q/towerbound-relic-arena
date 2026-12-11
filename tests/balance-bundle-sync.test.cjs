// The game loads configs/balance/bundle.json first and only falls back to the individual files.
// If the two drift apart, live play uses stale balance while the simulators read the files.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '../configs/balance');
const bundle = JSON.parse(fs.readFileSync(path.join(dir, 'bundle.json'), 'utf8'));
const files = fs.readdirSync(dir).filter(name => name.endsWith('.json') && name !== 'bundle.json');
const drift = [];
for (const file of files) {
  const name = file.slice(0, -5);
  const source = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  if (!Object.prototype.hasOwnProperty.call(bundle.configs, name)) drift.push(name + ': missing from bundle');
  else if (JSON.stringify(bundle.configs[name]) !== JSON.stringify(source)) drift.push(name + ': differs from file');
}
assert.deepEqual(drift, [], 'bundle.json is out of sync with configs/balance/*.json; regenerate the bundle from the files.');
console.log('balance bundle sync OK: ' + files.length + ' configs');
