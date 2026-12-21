import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

// Keeps the published preview under its 100 MB limit without renaming anything:
// PNGs are re-encoded (palette quantisation for small icons) and JPEGs are
// re-encoded at q82, then every sha256 recorded in the art manifests is rewritten.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIN_BYTES = 8 * 1024;
const MIN_SAVING = 0.03;

const images = [];
const walk = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(png|jpe?g)$/i.test(entry.name)) images.push(full);
  }
};
// Runtime art lives in assets/; art/ and art-inbox/ reference packs share the codecs.
for (const folder of ['assets', 'art', 'art-inbox']) walk(path.join(root, folder));

const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const replaced = new Map();
let savedBytes = 0;
let changed = 0;

for (const file of images) {
  const source = fs.readFileSync(file);
  if (source.length < MIN_BYTES) continue;
  let output;
  try {
    if (/\.png$/i.test(file)) {
      const meta = await sharp(source).metadata();
      const smallIcon = Math.max(meta.width || 0, meta.height || 0) <= 512;
      output = await sharp(source)
        .png(smallIcon
          ? {compressionLevel: 9, palette: true, quality: 80, colours: 255, dither: 0.8, effort: 10}
          : {compressionLevel: 9, effort: 10})
        .toBuffer();
    } else {
      output = await sharp(source).jpeg({quality: 82, mozjpeg: true}).toBuffer();
    }
  } catch (error) {
    console.warn('skip ' + path.relative(root, file) + ': ' + error.message);
    continue;
  }
  if (output.length >= source.length * (1 - MIN_SAVING)) continue;
  const before = sha(source);
  const after = sha(output);
  fs.writeFileSync(file, output);
  replaced.set(before, after);
  savedBytes += source.length - output.length;
  changed += 1;
  console.log(path.relative(root, file) + ': ' + Math.round(source.length / 1024) + ' -> ' + Math.round(output.length / 1024) + ' KB');
}

if (replaced.size) {
  const jsonFiles = [];
  const collect = (dir) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) collect(full);
      else if (entry.name.endsWith('.json')) jsonFiles.push(full);
    }
  };
  collect(root);
  for (const file of jsonFiles) {
    const text = fs.readFileSync(file, 'utf8');
    let next = text;
    for (const [before, after] of replaced) {
      if (next.includes(before)) next = next.split(before).join(after);
    }
    if (next !== text) {
      fs.writeFileSync(file, next);
      console.log('updated hashes in ' + path.relative(root, file));
    }
  }
}

console.log('Compressed ' + changed + ' files, saved ' + (savedBytes / 1048576).toFixed(1) + ' MB.');
