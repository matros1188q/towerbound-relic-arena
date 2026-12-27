'use strict';
// Actual arena ZIP is extracted into a disposable Pages fixture. No source
// modifications, no deployment, no git index required for the dist build.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=process.cwd();
const buildSource=process.env.TB_PAGES_BUILD_SOURCE||root;
const fixture=fs.mkdtempSync(path.join(os.tmpdir(),'tb26-pages-'));
const write=(relative,bytes)=>{const file=path.join(fixture,relative);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);};
const hash=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const isImage=p=>/\.(?:png|jpe?g|jfif|webp|gif|svg|avif|ico)$/i.test(p);
const zip=path.join(root,'art/assets/TowerBound_Arena_UI_Assets.zip');
try{
 assert(fs.existsSync(zip),'real runtime arena archive required');
 for(const name of ['build-pages.mjs','build-media-manifest.cjs','sync-shell-versions.cjs'])write('scripts/'+name,fs.readFileSync(path.join(buildSource,'scripts',name)));
 const zipPaths=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).split(/\r?\n/).filter(isImage);
 assert(zipPaths.length>20,'the actual arena archive contains many image assets');
 write('art/assets/TowerBound_Arena_UI_Assets.zip',fs.readFileSync(zip));
 execFileSync('unzip',['-q','-o',path.join(fixture,'art/assets/TowerBound_Arena_UI_Assets.zip'),'-d',path.join(fixture,'art/assets')]);
 const first='art/assets/'+zipPaths[0],image=fs.readFileSync(path.join(fixture,first));
 // Simulate optional first-sheet archive extraction (actual bytes copied to
 // exactly the runtime path; production workflow already unzips that pack).
 const equipment='assets/ui/equipment-sheet/badges/badge_small.png';
 write(equipment,image);write('art/assets/hero-assassin-cutout.png',image);
 write('assets/icon.png',image);write('configs/settings.json','{}');
 write('index.html','<!doctype html><link rel="manifest" href="./manifest.json"><img src="./assets/icon.png">');
 write('manifest.json','{}');
 write('service-worker.js',"const CACHE = 'towerbound-v1'; importScripts('./media-hashes.js'); const SHELL = ['./index.html','./"+first+"','./"+equipment+"'];");
 // A deliberately stale tracked-source-style manifest may miss ZIP files or
 // advertise old bytes. It must remain unchanged, not be copied as truth.
 const stale="self.TB_MEDIA_HASHES = {'"+first+"':'"+'0'.repeat(40)+"','assets/deleted-fiction.png':'"+'1'.repeat(40)+"'};\n";
 write('media-hashes.js',stale);
 write('docs/private.png',image);write('art/source/dev.png',image);write('tests/private.png',image);
 const env={...process.env,TB_MEDIA_MANIFEST_OUT:path.join(fixture,'media-hashes.js'),TB_MEDIA_OVERLAY:path.join(fixture,'docs')};
 const build=()=>execFileSync(process.execPath,['scripts/build-pages.mjs'],{cwd:fixture,env,encoding:'utf8'});
 const built=build();assert.match(built,/Pages dist built and validated/);
 assert.equal(fs.readFileSync(path.join(fixture,'media-hashes.js'),'utf8'),stale,'tracked source manifest untouched, even with environment output override');
 const dist=path.join(fixture,'dist'),ctx={self:{}};
 vm.runInNewContext(fs.readFileSync(path.join(dist,'media-hashes.js'),'utf8'),ctx);
 const entries=ctx.self.TB_MEDIA_HASHES;
 for(const file of zipPaths){
  const key='art/assets/'+file,raw=execFileSync('unzip',['-p',zip,file]);
  assert(fs.existsSync(path.join(dist,key)),key+' shipped');
  assert.equal(entries[key],hash(raw),key+' exact extracted bytes');
  assert.equal(entries[key],hash(fs.readFileSync(path.join(dist,key))),key+' exact dist bytes');
 }
 for(const key of [equipment,'assets/icon.png','art/assets/hero-assassin-cutout.png'])assert.equal(entries[key],hash(fs.readFileSync(path.join(dist,key))));
 for(const denied of ['assets/deleted-fiction.png','docs/private.png','art/source/dev.png','tests/private.png','art/assets/TowerBound_Arena_UI_Assets.zip'])assert(!Object.hasOwn(entries,denied),denied+' excluded from manifest');
 for(const denied of ['scripts','docs','tests','art/source','art/assets/TowerBound_Arena_UI_Assets.zip'])assert(!fs.existsSync(path.join(dist,denied)),denied+' excluded from dist');
 // Same --check used on final CI artifact; deliberate corruption must fail.
 execFileSync(process.execPath,['scripts/build-media-manifest.cjs','--runtime-root','dist','--check'],{cwd:fixture,env});
 fs.appendFileSync(path.join(dist,equipment),'different');
 assert.throws(()=>execFileSync(process.execPath,['scripts/build-media-manifest.cjs','--runtime-root','dist','--check'],{cwd:fixture,env,stdio:'pipe'}),'post-generation media mutation detected');
 // Existing SHELL validation still hard-fails when a declared asset is missing.
 fs.unlinkSync(path.join(fixture,first));
 assert.throws(build,/Pages dist validation failed|missing:/);
 console.log('Roadmap 26 Pages: '+zipPaths.length+' real archive images + equipment path hashed from exact dist bytes; source manifest unchanged; no dev/archive leak; stale artifact/SHELL missing checks pass');
}finally{fs.rmSync(fixture,{recursive:true,force:true})}
