import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import stylePacking from './bundle-page-styles.cjs';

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

// Only the tested deployment subset is transformed. Keep classic script order,
// top-level names, properties, UTF-8, license comments, source and URL versions.
// Local builds without TB_ESBUILD_BIN remain the source-byte diagnostic mode.
// Pages CI always supplies the exact verified Linux x64 executable.
if (process.env.TB_ESBUILD_BIN) {
  const binary = path.resolve(process.env.TB_ESBUILD_BIN);
  const sha256 = createHash('sha256').update(fs.readFileSync(binary)).digest('hex');
  if (sha256 !== 'e1698a3d5c6c0798fee4fd3b5cc816651f460c63d390a7a26ea4beb0b1884100') {
    throw new Error('TB_ESBUILD_BIN SHA-256 does not match verified esbuild 0.28.2 Linux x64');
  }
  if (execFileSync(binary, ['--version'], { encoding: 'utf8' }).trim() !== '0.28.2') throw new Error('Unexpected verified esbuild version');
  const files = ['rpg-rework-v2.js', 'rpg-rework-ui.js', 'battle-aaa-rebuild.css'];
  const metrics = [];
  for (const name of files) {
    const file = path.join(out, name), source = fs.readFileSync(file);
    // No bundle, syntax/identifier/property minification, target lowering, sourcemap or global IIFE.
    const optimized = execFileSync(binary, [file, '--target=esnext', '--charset=utf8', '--legal-comments=inline', '--minify-whitespace', '--log-level=warning', '--log-override:duplicate-case=error', '--log-override:duplicate-object-key=error'], { maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'] });
    if (!optimized.length || optimized.includes(Buffer.from('sourceMappingURL='))) throw new Error('Invalid minified output for ' + name);
    const raw = source.length, compact = optimized.length, gzip = gzipSync(source).length, compactGzip = gzipSync(optimized).length;
    if (compact > raw || compactGzip > gzip) throw new Error('Minification grew ' + name + ': review the explicit Pages allowlist');
    fs.writeFileSync(file, optimized);
    if (name.endsWith('.js')) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
    metrics.push({ name, raw, compact, gzip, compactGzip, sha256: createHash('sha256').update(optimized).digest('hex') });
  }
  console.log('Verified esbuild 0.28.2 whitespace-only deploy metrics:', JSON.stringify(metrics));
  const htmlFile = path.join(out, 'index.html'), workerFile = path.join(out, 'service-worker.js');
  const before = fs.readFileSync(htmlFile, 'utf8'), worker = fs.readFileSync(workerFile, 'utf8');
  const current = Number(worker.match(/const CACHE = 'towerbound-v(\d+)'/)?.[1]);
  const version = Math.max(current, ...[...before.matchAll(/(?:src|href)=["']\.\/[^"'?#]+\.(?:js|css|json)\?v=(\d+)["']/gi)].map(m=>Number(m[1])));
  const packed = stylePacking.bundlePageStyles(before, name => fs.readFileSync(path.join(out, name), 'utf8'), version);
  for (const [name, contents] of packed.outputs) {
    const file = path.join(out, name);
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') !== contents) throw Error('Packed stylesheet collision: ' + name);
    fs.writeFileSync(file, contents);
  }
  if (packed.outputs.size) {
    fs.writeFileSync(htmlFile, packed.html);
    fs.writeFileSync(workerFile, stylePacking.stripBundledShell(worker, packed.removed, packed.html));
  }
  console.log('Pages adjacent root styles:', packed.removed.length, 'links packed into', packed.outputs.size, 'files');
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
// Dialogue viseme data is lazy-loaded, but all 16 small buckets must be
// shipped byte-for-byte with their matching recordings, never as eager code.
for (const key of '0123456789abcdef') {
  const name = 'assets/voice/lira/visemes-' + key + '.json';
  const source = path.join(root, name), target = path.join(out, name);
  if (!fs.existsSync(source) || !fs.existsSync(target)) missing.add('Lira viseme bucket missing: ' + name);
  else if (!fs.readFileSync(source).equals(fs.readFileSync(target))) missing.add('Lira viseme bucket changed: ' + name);
}
for(const mouthAtlas of ['assets/lira/mouth-rig-v2.webp','assets/lira/mouth-transitions-v2.webp','assets/lira/mouth-rig-preview-v1.webp']){
 if(!fs.existsSync(path.join(root,mouthAtlas))||!fs.existsSync(path.join(out,mouthAtlas)))missing.add('Lira mouth atlas missing: '+mouthAtlas);
 else if(!fs.readFileSync(path.join(root,mouthAtlas)).equals(fs.readFileSync(path.join(out,mouthAtlas))))missing.add('Lira mouth atlas changed: '+mouthAtlas);
}
if (fs.existsSync(path.join(out, 'lira-visemes.js'))) missing.add('eager Lira development checkpoint leaked into dist');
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

