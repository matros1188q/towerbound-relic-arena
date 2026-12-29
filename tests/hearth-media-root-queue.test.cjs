const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const source=fs.readFileSync(process.env.TB_SW_FILE||path.join(__dirname,'..','service-worker.js'),'utf8');
const roots=['decor.webp','decor-1.webp','decor-2.webp','decor-3.webp','decor-4.webp','decor-5.webp','decor-6.webp','decor-7.webp','hearth-private.webp','hearth-rest.webp','hearth-walk.webp','hearth-wings.webp','rooms.webp'];
const sha=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function setup({failWrites=false}={}){
 const scope='https://qa.example/game/',manifest={},data=new Map(),storage=new Map();let writes=0,release;const barrier=new Promise(r=>release=r);
 const self={registration:{scope},location:{origin:'https://qa.example'},TB_MEDIA_HASHES:manifest,crypto:crypto.webcrypto,addEventListener(){}};
 const cache={async match(k){return storage.get(typeof k==='string'?k:k.url)?.clone()||null},async keys(){return [...storage.keys()].map(url=>({url}))},async put(k,r){writes++;if(failWrites)throw Error('controlled quota');storage.set(k,r.clone())},async delete(k){return storage.delete(k)}};
 const c={self,importScripts(){},Request,Response,Headers,URL,URLSearchParams,TextEncoder,Uint8Array,Promise,console,caches:{async open(){await barrier;return cache}}};
 vm.runInNewContext(source+'\n;globalThis.audit={mediaIdentity,canQueueMediaWrite,queueMediaWrite,boundedMediaBytes,counts:()=>[mediaPending,hearthMediaPending.size]};',c);
 const api=c.audit;
 function fixture(name,opts={}){const b=Buffer.from(opts.data||'original-'+name);manifest[name]=sha(b);data.set(name,b);const u=new URL(name,scope);if(opts.query)u.search=opts.query;
 const id=api.mediaIdentity(new Request(u),u);const headers={'Content-Type':'image/webp'};if(!opts.noLength)headers['Content-Length']=String(opts.length??b.length);const response=new Response(b,{status:opts.status||200,headers});return {id,response,b}}
 const enqueue=f=>api.canQueueMediaWrite(f.id,f.response)?api.queueMediaWrite(f.id,f.response):null;
 return{api,fixture,enqueue,release,get writes(){return writes},storage};
}
test('eight simultaneously requested root atlases queue once, exact hash dedup, existing content verified',async()=>{
 const e=setup();const work=[];for(const name of roots.slice(0,8)){const f=e.fixture(name);assert.equal(f.id.hearthAtlas,true);const job=e.enqueue(f);assert.ok(job,name);work.push(job);assert.equal(e.api.canQueueMediaWrite(f.id,f.response),false,'duplicate exact key '+name)}
 assert.deepEqual([...e.api.counts()],[8,8]);e.release();await Promise.all(work);assert.deepEqual([...e.api.counts()],[0,0]);assert.equal(e.writes,8);assert.equal(e.storage.size,8);
});
test('generic admission remains six; only fixed root paths with safe positive length can overflow up to hard bound19',async()=>{
 const e=setup(),work=[];for(let i=0;i<6;i++)work.push(e.enqueue(e.fixture('assets/regular-'+i+'.webp')));assert.deepEqual([...e.api.counts()],[6,0]);
 assert.equal(e.enqueue(e.fixture('assets/regular-extra.webp')),null);assert.equal(e.enqueue(e.fixture('decor-8.webp')),null);assert.equal(e.enqueue(e.fixture('assets/decor.webp')),null);
 assert.equal(e.enqueue(e.fixture('decor-1.webp',{noLength:true})),null);assert.equal(e.enqueue(e.fixture('decor-1.webp',{length:0})),null);assert.equal(e.enqueue(e.fixture('decor-1.webp',{length:524289})),null);assert.equal(e.enqueue(e.fixture('decor-1.webp',{status:503})),null);
 for(const name of roots){const j=e.enqueue(e.fixture(name));assert.ok(j,name);work.push(j)}
 assert.deepEqual([...e.api.counts()],[19,13]);assert.equal(e.enqueue(e.fixture('decor.webp',{query:'?other'})),null);assert.equal(e.enqueue(e.fixture('assets/overflow.webp')),null);
 e.release();await Promise.all(work);assert.deepEqual([...e.api.counts()],[0,0]);assert.equal(e.writes,19);
});
test('root stream hard limit and rejection release both counters even with deceptive length or storage failure',async()=>{
 const e=setup({failWrites:true}),f=e.fixture('decor.webp');const job=e.enqueue(f);assert.ok(job);e.release();await job;assert.deepEqual([...e.api.counts()],[0,0]);
 const e2=setup();const large=new Response(new Uint8Array(524289),{headers:{'Content-Length':'2'}});assert.equal(await e2.api.boundedMediaBytes(large,524288),null);
 const noStream={headers:new Headers({'Content-Length':'2'}),body:null,blob:()=>{throw Error('must not allocate root without stream')}};assert.equal(await e2.api.boundedMediaBytes(noStream,524288),null);
 const generic=new Response(new Uint8Array(524289));assert.equal((await e2.api.boundedMediaBytes(generic)).length,524289);
});
