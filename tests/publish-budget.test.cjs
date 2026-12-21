// Guards the published preview budget: a published site may hold at most
// 2000 files and 100 MB. Both lists below mirror what the preview uploads:
// tracked files plus untracked files that are not ignored.
const assert = require('node:assert');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
// The published preview carries an extra file of its own, so keep one slot free.
const FILE_LIMIT = 1999;
const BYTE_LIMIT = 100 * 1024 * 1024;

const list = (args) => execFileSync('git', [...args, '-z'], {cwd: root, encoding: 'utf8'})
  .split('\0')
  .filter(Boolean);

const tracked = list(['ls-files']);
const extra = list(['ls-files', '--others', '--exclude-standard']);
const publishable = [...new Set([...tracked, ...extra])]
  .map(file => ({file, size: fs.existsSync(path.join(root, file)) ? fs.statSync(path.join(root, file)).size : 0}));

const bytes = publishable.reduce((sum, entry) => sum + entry.size, 0);
const megabytes = (bytes / (1024 * 1024)).toFixed(1);

const biggest = publishable
  .sort((a, b) => b.size - a.size)
  .slice(0, 8)
  .map(entry => `  ${(entry.size / 1024).toFixed(0)} KB  ${entry.file}`)
  .join('\n');

// Folders whose files the preview only needs a few of: the budget check keeps
// them small enough to leave a margin under the limit, and names the heaviest
// non-runtime entries so they can be moved out of the preview.
const SLACK = 2000 - FILE_LIMIT;

// Keep a little headroom: the preview counts files this repo does not see, so
// warn instead of failing when the tracked set sits close to the limit.
if (publishable.length > FILE_LIMIT - SLACK) {
  console.log(`Publish budget headroom is only ${FILE_LIMIT - publishable.length} files.`);
}
const heaviest = publishable.filter(entry => /\.(png|jpe?g)$/i.test(entry.file) === false)
  .sort((a, b) => b.size - a.size)
  .slice(0, 5);
if (heaviest.length) console.log('Largest non-image entries:\n' + heaviest.map(entry => `  ${(entry.size / 1024).toFixed(0)} KB  ${entry.file}`).join('\n'));

assert.ok(
  publishable.length <= FILE_LIMIT,
  `Publishable files: ${publishable.length} (limit ${FILE_LIMIT}).\nBiggest files:\n${biggest}\nMove non-runtime art into the ignored source folders before publishing.`,
);
assert.ok(
  bytes <= BYTE_LIMIT,
  `Publishable size: ${megabytes} MB (limit 100 MB).\nBiggest files:\n${biggest}\nTrim or recompress the largest entries before publishing.`,
);

console.log(`Publish budget ok: ${publishable.length} files, ${megabytes} MB.`);
