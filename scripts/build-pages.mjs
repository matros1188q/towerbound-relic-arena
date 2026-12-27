import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const runtimeDirs = ['assets', 'configs', 'art'];
const runtimeExtensions = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.png', '.svg', '.jpg', '.jpeg', '.webp', '.ico', '.woff', '.woff2', '.ttf']);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

function copyRuntimeArt(sourceDir, destinationDir) {
  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const source = path.join(sourceDir, entry.name);
    const destination = path.join(destinationDir, entry.name);
    if (entry.isDirectory()) {
      copyRuntimeArt(source, destination);
    } else if (entry.isFile() && !['.zip', '.psd', '.xcf'].includes(path.extname(entry.name).toLowerCase())) {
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
    if (name === 'art') {
      const runtimeArt = path.join(source, 'assets');
      if (fs.existsSync(runtimeArt)) copyRuntimeArt(runtimeArt, path.join(out, 'art', 'assets'));
    } else if (runtimeDirs.includes(name)) {
      fs.cpSync(source, path.join(out, name), { recursive: true });
    }
    continue;
  }
  // The checked-in source identity map is not the final deployment map:
  // Pages extracts runtime art archives before invoking this build.
  if (name === 'package.json' || name === 'media-hashes.js') continue;
  if (runtimeExtensions.has(path.extname(name).toLowerCase())) {
    fs.copyFileSync(source, path.join(out, name));
  }
}

fs.writeFileSync(path.join(out, '.nojekyll'), '');
// The copied HTML is the authority for exact versioned code/style requests.
// Keep the deploy artifact's offline shell in sync even when a concurrent
// commit did not explicitly update the source worker.
execFileSync(process.execPath, [path.join(root, 'scripts', 'sync-shell-versions.cjs'), out], { cwd: root, stdio: 'inherit' });


// Hash the final deploy bytes after all runtime directories and extracted art
// are copied. Do not copy the generator, Git metadata or development files.
execFileSync(process.execPath, [
  path.join(root, 'scripts', 'build-media-manifest.cjs'), '--runtime-root', out
], { cwd: root, stdio: 'inherit' });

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

for (const required of ['index.html', 'manifest.json', 'service-worker.js', 'media-hashes.js', 'assets', 'art', 'art/assets/hero-assassin-cutout.png', 'configs']) {
  if (!fs.existsSync(path.join(out, required))) missing.add('required runtime entry missing: ' + required);
}
for (const forbidden of ['tests', 'docs', 'tools', 'scripts', '.github', 'package.json', 'README.md', 'art-inbox']) {
  if (fs.existsSync(path.join(out, forbidden))) missing.add('development-only entry leaked into dist: ' + forbidden);
}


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
console.log('Included runtime directories:', runtimeDirs.join(', '));
console.log('Excluded source-only art inbox material and design archives from runtime.');
console.log('Excluded development directories: tests, docs, tools, scripts, .github');
