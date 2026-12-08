import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const runtimeDirs = ['assets', 'configs', 'art'];
const excludedArtInboxDirs = new Set(['04-skills', '06-other', '07-unclassified']);
const excludedArtInboxExtensions = new Set(['.zip']);
const runtimeExtensions = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.png', '.svg', '.jpg', '.jpeg', '.webp', '.ico', '.woff', '.woff2', '.ttf']);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

function copyRuntimeArtInbox(sourceDir, destinationDir, relative = '') {
  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const source = path.join(sourceDir, entry.name);
    const nextRelative = relative ? path.join(relative, entry.name) : entry.name;
    if (!relative && entry.isDirectory() && excludedArtInboxDirs.has(entry.name)) continue;
    if (entry.isFile() && excludedArtInboxExtensions.has(path.extname(entry.name).toLowerCase())) continue;
    const destination = path.join(destinationDir, entry.name);
    if (entry.isDirectory()) {
      copyRuntimeArtInbox(source, destination, nextRelative);
    } else if (entry.isFile()) {
      fs.mkdirSync(destinationDir, { recursive: true });
      fs.copyFileSync(source, destination);
    }
  }
}

for (const name of fs.readdirSync(root)) {
  if (name === 'dist' || name === 'node_modules') continue;
  const source = path.join(root, name);
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    if (name === 'art-inbox') {
      copyRuntimeArtInbox(source, path.join(out, name));
    } else if (runtimeDirs.includes(name)) {
      fs.cpSync(source, path.join(out, name), { recursive: true });
    }
    continue;
  }
  if (name === 'package.json') continue;
  if (runtimeExtensions.has(path.extname(name).toLowerCase())) {
    fs.copyFileSync(source, path.join(out, name));
  }
}

fs.writeFileSync(path.join(out, '.nojekyll'), '');

const missing = new Set();
const checkLocalPath = (raw, origin) => {
  if (!raw || /^(?:[a-z]+:|\/\/|#|data:|blob:)/i.test(raw)) return;
  const clean = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
  if (!clean || clean === './' || clean === '/') return;
  const relative = clean.replace(/^\.\//, '').replace(/^\//, '');
  const target = path.resolve(out, relative);
  if (!target.startsWith(out + path.sep) && target !== out) {
    missing.add(origin + ' -> unsafe path: ' + raw);
  } else if (!fs.existsSync(target)) {
    missing.add(origin + ' -> missing: ' + raw);
  }
};

const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
for (const match of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)) {
  checkLocalPath(match[1], 'index.html');
}

const workerPath = path.join(out, 'service-worker.js');
if (!fs.existsSync(workerPath)) throw new Error('service-worker.js missing from dist');
const worker = fs.readFileSync(workerPath, 'utf8');
const shellMatch = worker.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\]\s*;/);
if (!shellMatch) throw new Error('Could not locate service-worker SHELL manifest');
for (const match of shellMatch[1].matchAll(/["']([^"']+)["']/g)) {
  checkLocalPath(match[1], 'service-worker.js SHELL');
}

for (const required of ['index.html', 'manifest.json', 'service-worker.js', 'assets', 'art', 'art/assets/hero-assassin-cutout.png', 'art-inbox', 'art-inbox/08-equipment', 'configs']) {
  if (!fs.existsSync(path.join(out, required))) missing.add('required runtime entry missing: ' + required);
}
for (const forbidden of ['tests', 'docs', 'tools', 'scripts', '.github', 'package.json', 'README.md', 'art-inbox/04-skills', 'art-inbox/06-other', 'art-inbox/07-unclassified']) {
  if (fs.existsSync(path.join(out, forbidden))) missing.add('development-only entry leaked into dist: ' + forbidden);
}

const findForbiddenArtFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const file = path.join(dir, entry.name);
  if (entry.isDirectory()) return findForbiddenArtFiles(file);
  return excludedArtInboxExtensions.has(path.extname(entry.name).toLowerCase()) ? [file] : [];
});
for (const file of findForbiddenArtFiles(path.join(out, 'art-inbox'))) missing.add('development archive leaked into dist: ' + path.relative(out, file));

if (missing.size) {
  console.error('Pages dist validation failed:');
  for (const item of missing) console.error(' - ' + item);
  process.exit(1);
}

const countFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce(
  (sum, entry) => sum + (entry.isDirectory() ? countFiles(path.join(dir, entry.name)) : 1), 0
);
console.log('Pages dist built and validated.');
console.log('Runtime files:', countFiles(out));
console.log('Included runtime directories:', [...runtimeDirs, 'art-inbox (runtime folders only)'].join(', '));
console.log('Excluded art inbox material: 04-skills, 06-other, 07-unclassified and ZIP archives');
console.log('Excluded development directories: tests, docs, tools, scripts, .github');
