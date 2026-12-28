'use strict';
// Regression checks for the quality pass: combat timers/RNG, cloud lock safety and service-worker precache.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const ui = read('rpg-rework-ui.js');
const cloud = read('towerbound-cloud.js');
const sw = read('service-worker.js');
const html = read('index.html');

// --- Combat ---
assert.match(ui, /critical=attackCard&&\(guaranteedCrit\|\|gameRandom\(\)<cardCritChance\(stats,treeCache\)/, 'crit rolls use the seeded game RNG instead of Math.random');
assert.doesNotMatch(ui, /guaranteedCrit\|\|Math\.random\(\)<Math\.min\(\.8/, 'crit rolls never bypass the daily-challenge seed');
assert.match(ui,/pendingTimer=null,pendingCardTimer=null,pendingCardAction=null/,'scheduled card-play timer and accepted action are tracked together');
const clear=ui.slice(ui.indexOf('function clearPendingTurnTimer('),ui.indexOf('function ',ui.indexOf('function clearPendingTurnTimer(')+10));
const vm=require('node:vm'),cancelled=[],ctx=vm.createContext({pendingTimer:1,pendingCardTimer:2,pendingCardAction:{},enemyTurnTicket:{},clearTimeout:id=>cancelled.push(id),clearEnemyQueueWatchdog:()=>cancelled.push('watchdog')});vm.runInContext(clear+';clearPendingTurnTimer()',ctx);assert.deepEqual(cancelled,['watchdog',1,2]);for(const k of ['pendingTimer','pendingCardTimer','pendingCardAction','enemyTurnTicket'])assert.equal(ctx[k],null,k+' revoked');
assert.match(ui, /pendingCardTimer=setTimeout\(\(\)=>\{if\(pendingCardAction===action\)flushPendingCardAction\(\);\},delay\)/, 'playCard stores its delayed resolve timer');
assert.ok(ui.includes('applyEnemyHit(enemy,Math.max(1,Math.round(strike*.6)));if(!battle||c.run.playerHp<=0)return;'), 'boss double attack stops when the hit ends the battle');
assert.ok(ui.includes('if(el.scrollHeight<=el.clientHeight+4)return;\n   if(!/(auto|scroll)/.test(window.getComputedStyle(el).overflowY))return;'), 'scroll restore skips computed styles for non-overflowing nodes');

// --- Cloud ---
assert.ok(cloud.includes('let acquired=false,timedOut=false,lockTimer=0;'), 'cloud lock tracks acquisition and timeout state');
assert.ok(cloud.includes('Promise.race([lockRequest,timeoutRequest])'), 'cloud lock wait has a hard timeout even on mobile WebKit');
assert.ok(cloud.includes('timedOut=true;controller.abort();reject(timeoutError());'), 'lock timeout aborts only an unacquired request');
assert.ok(cloud.includes('if(timedOut)throw timeoutError();'), 'a late lock grant never runs a timed-out cloud task');
assert.ok(cloud.includes('acquired=true;clearTimeout(lockTimer);'), 'granted lock clears its wait timeout');
assert.ok(cloud.includes("window.addEventListener('online',()=>{if(session&&!conflict){retryAfter=0;clearTimeout(timer);queueSave();}});"), 'reconnect resets offline backoff before syncing');

// --- Service worker precache ---
const shellSrc = sw.match(/const SHELL\s*=\s*\[([\s\S]*?)\];/)[1];
const shell = [...shellSrc.matchAll(/'([^']+)'/g)].map(m => m[1]);
const shellPaths = new Set(shell.map(entry => entry.split('?')[0]));
for (const match of html.matchAll(/(?:src|href)="\.\/([^"?#]+\.(?:js|css))(?:\?v=(\d+))?"/g)) {
  const file = match[1], version = match[2];
  if (file.startsWith('lira-') || file === 'alert-badges.js' || file === 'sheet-assets-v4.css') continue;
  const entry = './' + file + (version ? '?v=' + version : '');
  assert.ok(shell.includes(entry), 'service worker precaches every HTML script/style ' + entry);
}
for (const entry of shell) {
  const [file, query] = entry.split('?');
  if (file === './' || file === './index.html') continue;
  const decoded = decodeURIComponent(file);
  assert.ok(fs.existsSync(path.join(root, decoded)), 'precache entry exists on disk: ' + entry);
  const version = query && query.match(/v=(\d+)/);
  if (!version) continue;
  const refs = [...html.matchAll(new RegExp(file.replace(/[.*+?^${}()|[\]]/g, '$&') + '?v=([^"\')]+)', 'g'))].map(m => m[1]);
  if (!refs.length) continue;
  assert.ok(refs.includes(version[1]), 'precache version matches index.html: ' + entry);
}
const cacheVersion = sw.match(/const CACHE = 'towerbound-v(\d+)'/)?.[1];
for (const asset of ['rpg-rework-ui.js', 'towerbound-cloud.js']) {
  const htmlVersion = html.includes('./' + asset + '?v=') ? html.split('./' + asset + '?v=')[1].match(/^[0-9]+/)?.[0] : undefined;
  assert.ok(htmlVersion && sw.includes("'./" + asset + "?v=" + htmlVersion + "'"), 'precache version matches HTML for ' + asset);
}
assert.ok(cacheVersion, 'service worker cache version is present');
console.log('Quality pass checks passed: combat timers/RNG, cloud lock, service worker precache.');
