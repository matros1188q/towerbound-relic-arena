'use strict';
const assert=require('node:assert/strict'),{syncReleaseShell}=require('../scripts/sync-shell-versions.cjs');
const html='<link href="./app.css?v=1823"><script src="./app.js?v=1824"></script><script src="./app.js?v=1825"></script><script src="./dialog.js?v=1824"></script>';
const src="const CACHE = 'towerbound-v1817';\nconst MEDIA_CACHE = 'towerbound-media-hash-v1';\nconst SHELL = [ './', './app.css?v=1', './app.js', './app.js?v=1818', './manifest.json', './assets/123.png' ];\n";
const a=syncReleaseShell(html,src);assert.equal(a.version,1825);assert.deepEqual(a.removed,['./app.css?v=1','./app.js?v=1818']);assert.equal(a.added.length,4);
for(const value of ['./app.css?v=1823','./app.js?v=1824','./app.js?v=1825','./dialog.js?v=1824','./app.js','./manifest.json','./assets/123.png','towerbound-media-hash-v1'])assert.ok(a.worker.includes(value));
assert.ok(!a.worker.includes('./app.css?v=1"'));assert.equal(syncReleaseShell(html,a.worker).worker,a.worker);assert.throws(()=>syncReleaseShell(html,'no shell'));console.log('Pages shell reconciliation preserves persistent media, unversioned and multiple exact request identities; releases advance automatically.');
