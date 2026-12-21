// Guards the published preview budget: a published site may hold at most
// 3200 files and 120 MB. Count the tracked runtime tree plus art/assets (which
// is intentionally ignored by Git's generic ignore rules but is copied to Pages).
// Source-only art folders and art inbox material are not part of the published site.
const assert = require('node:assert');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const FILE_LIMIT = 3200;
const BYTE_LIMIT = 120 * 1024 * 1024;

const list = (args) => execFileSync('git', [...args, '-z'], {cwd: root, encoding: 'utf8'})
  .split('\0')
  .filter(Boolean);

// git ls-files -ci needs an exclude pattern; the pattern from .gitignore does it.
const trackedFiles = list(['ls-files']);
const ignoredFiles = new Set(list(['ls-files', '-ci', '--exclude-from=.gitignore']));
const tracked = trackedFiles.filter(file => !ignoredFiles.has(file) || file.startsWith('art/assets/'));
const publishable = tracked
  .filter(file => fs.existsSync(path.join(root, file)) && !(file.startsWith('art/assets/') && /\.(zip|psd|xcf)$/i.test(file)))
  .map(file => ({file, size: fs.statSync(path.join(root, file)).size}));

const bytes = publishable.reduce((sum, entry) => sum + entry.size, 0);
const megabytes = (bytes / (1024 * 1024)).toFixed(1);

const biggest = publishable
  .sort((a, b) => b.size - a.size)
  .slice(0, 8)
  .map(entry => `  ${(entry.size / 1024).toFixed(0)} KB  ${entry.file}`)
  .join('\n');

// Keep a little headroom: the preview counts files this repo does not see, so
// warn instead of failing when the tracked set sits close to the limit.
if (publishable.length > FILE_LIMIT - 100) {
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
