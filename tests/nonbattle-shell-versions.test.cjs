'use strict';
// The exact current HTML request must be available offline for every
// versioned core script/style listed in the shell. A stale query is a
// distinct URL and cannot provide that fallback.
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('service-worker.js','utf8');
const shell=sw.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\]\s*;/)[1];
const shellUrls=new Set([...shell.matchAll(/['"](\.\/[^'"]+)['"]/g)].map(m=>m[1]));
const shellPaths=new Set([...shellUrls].map(url=>url.split('?')[0]));
const htmlUrls=[...html.matchAll(/(?:src|href)=['"](\.\/[^'"]+\?v=[^'"]+)['"]/g)].map(m=>m[1]);
const mismatches=htmlUrls.filter(u=>shellPaths.has(u.split('?')[0])&&!shellUrls.has(u));
assert.deepEqual(mismatches,[],'shell pre-cache must use exact HTML query for each known entry');
assert.match(sw,/const MEDIA_CACHE = 'towerbound-media-hash-v1'/,'do not purge the persistent exact-asset cache');
console.log('PASS published shell and HTML exact version URLs agree; persistent media namespace unchanged');
