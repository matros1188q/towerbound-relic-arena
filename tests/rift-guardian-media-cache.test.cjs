'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const test = require('node:test');
const root = process.env.TB_TEST_ROOT || process.cwd();
const portrait = 'assets/characters/enemies/rift-guardian.webp';
const expected = '29639a11238f34ef11d10fdf10394171a279d301';
const href = 'https://example.test/towerbound/';
const gitBlob = data => crypto.createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex');
const mapContext = {self:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'media-hashes.js'),'utf8'),mapContext);
const map = mapContext.self.TB_MEDIA_HASHES;
test('approved guardian exact identity admitted lazily and available offline', async () => {
  assert.equal(map[portrait], expected, 'approved guardian mapped to exact optimized image');
  const bytes = fs.readFileSync(path.join(root,portrait));
  assert.equal(gitBlob(bytes),expected);
  assert.equal(bytes.length,485648);
  const stores = new Map(), listeners = {}, hits = [];
  const keyOf = k => typeof k === 'string' ? new URL(k,href).href : k.url;
  const caches = {
    async open(name) { if (!stores.has(name)) {
      const entries = new Map(); stores.set(name,{entries,async match(k){return entries.get(keyOf(k))?.clone()},async put(k,r){entries.set(keyOf(k),r.clone())},async keys(){return [...entries.keys()].map(x=>new Request(x))},async delete(k){return entries.delete(keyOf(k))},async addAll(ks){for(const k of ks)await this.put(k,new Response('fixture'))}});
    } return stores.get(name); },
    async keys(){return [...stores.keys()]}, async delete(k){return stores.delete(k)}, async match(k){for(const c of stores.values()){const a=await c.match(k);if(a)return a}}
  };
  let offline=false;
  const Req=class extends Request{constructor(input,init){super(typeof input==='string'?new URL(input,href):input,init)}};
  const context={URL,Request:Req,Response,Headers,TextEncoder,Uint8Array,Number,console,Promise,crypto:crypto.webcrypto,
    self:{crypto:crypto.webcrypto,location:{origin:new URL(href).origin},registration:{scope:href},TB_MEDIA_HASHES:map,addEventListener:(k,cb)=>listeners[k]=cb,clients:{claim:async()=>{}},skipWaiting:async()=>{}},
    caches,importScripts:()=>{},fetch:async r=>{hits.push(r.url);if(offline)throw Error('offline');return new Response(bytes,{headers:{'content-type':'image/webp','content-length':String(bytes.length)}})}};
  vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'service-worker.js'),'utf8'),context);
  let install;listeners.install({waitUntil:p=>install=p});await install;
  const media='towerbound-media-hash-v1';assert(!stores.has(media),'install must not preload images');
  const request=async()=>{let value;const waits=[];listeners.fetch({request:new Request(new URL(portrait,href)),respondWith:p=>value=p,waitUntil:p=>waits.push(p)});assert(value);const res=await value;await Promise.all(waits);return Buffer.from(await res.arrayBuffer())};
  assert.equal(gitBlob(await request()),expected);assert.equal(hits.length,1);
  const durable=await caches.open(media); assert.equal((await durable.keys()).length,1);
  offline=true;assert.equal(gitBlob(await request()),expected);assert.equal(hits.length,1,'no network request for exact cached art');
});
