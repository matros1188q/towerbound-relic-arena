'use strict';
// Disposable Pages fixture: pinned minifier only, no source changes or network.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),fixture=fs.mkdtempSync(path.join(os.tmpdir(),'tb-pages-minify-'));
const write=(name,body)=>{const file=path.join(fixture,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body)};
const read=name=>fs.readFileSync(path.join(fixture,name),'utf8');
try{
 const binary=process.env.TB_ESBUILD_BIN;assert(binary,'TB_ESBUILD_BIN must be the verified esbuild binary');
 for(const name of ['build-pages.mjs','sync-shell-versions.cjs','build-media-manifest.cjs','bundle-page-styles.cjs'])write('scripts/'+name,fs.readFileSync(path.join(root,'scripts',name)));
 // No wrapping or globals renamed: classic script #2 relies on #1 lexical binding.
 const samples={'rpg-rework-v2.js':'/*! sample license */\nconst classicEngine = { title: "Башня", speed: 1 };\n','rpg-rework-ui.js':'/*! sample license */\nconst liveGame = classicEngine;\nself.gameTitle = liveGame.title;\nself.speed = liveGame.speed;\n','battle-aaa-rebuild.css':'/*! sample CSS license */\n.foo { color: red; content: "Башня"; margin: 0; }\n'};
 const scriptTags='<script src="./rpg-rework-v2.js?v=3"></script><script src="./rpg-rework-ui.js?v=3"></script><link href="./battle-aaa-rebuild.css?v=3" rel="stylesheet">';
 const index='<!doctype html>'+scriptTags+'<link rel="manifest" href="./manifest.json"><link rel="stylesheet" href="./pack-a.css?v=3"> <link rel="stylesheet" href="./pack-b.css?v=4">';
 write('pack-a.css','.pack{color:red}');write('pack-b.css','.pack{color:blue}');
 for(const [name,source] of Object.entries(samples))write(name,source);
 write('index.html',index);write('manifest.json','{}');write('assets/icon.png','fixture');write('configs/settings.json','{}');write('art/assets/hero-assassin-cutout.png','fixture');write('service-worker.js',"const CACHE = 'towerbound-v3'; const SHELL = ['./index.html','./pack-a.css?v=3','./pack-b.css?v=4'];");
 // The Pages build now requires all original-audio cue buckets. Exercise
 // that invariant in the disposable fixture using the actual shipped bytes.
 const visemes='0123456789abcdef'.split('').map(key=>'assets/voice/lira/visemes-'+key+'.json');
 const mouthAtlases=['assets/lira/mouth-rig-v2.webp','assets/lira/mouth-transitions-v2.webp','assets/lira/mouth-rig-preview-v1.webp'];
 for(const name of [...visemes,...mouthAtlases])write(name,fs.readFileSync(path.join(root,name)));
 const assertVisemes=()=>{for(const name of [...visemes,...mouthAtlases])assert(fs.readFileSync(path.join(fixture,'dist',name)).equals(fs.readFileSync(path.join(fixture,name))),'lazy Lira asset survives deploy byte-for-byte');assert(!fs.existsSync(path.join(fixture,'dist','lira-visemes.js')),'development checkpoint stays out of dist');};
 const build=env=>execFileSync(process.execPath,['scripts/build-pages.mjs'],{cwd:fixture,env,encoding:'utf8'});
 const clean={...process.env};delete clean.TB_ESBUILD_BIN;build(clean);assertVisemes();for(const [name,source] of Object.entries(samples))assert.equal(read('dist/'+name),source,'unminified build preserves bytes');
 const pinned={...clean,TB_ESBUILD_BIN:path.resolve(binary)};build(pinned);assertVisemes();const first={};
 for(const [name,source] of Object.entries(samples)){const deployed=read('dist/'+name);first[name]=deployed;assert.equal(read(name),source,'source not overwritten');assert.notEqual(deployed,source,'dist-only transformation must run');assert(deployed.includes('license'), 'legal notice retained');if(name!=='rpg-rework-ui.js')assert(deployed.includes('Башня'),'utf8 not escaped');assert(!deployed.includes('sourceMappingURL'));}
 const deployedIndex=read('dist/index.html'),packedRef=deployedIndex.match(/(tb-shell-style-[a-f0-9]{20}\.css)\?v=4/)?.[1];assert(packedRef);assert(deployedIndex.includes(scriptTags),'classic script order and versions unchanged');assert.equal(read('dist/'+packedRef),'.pack{color:red}\n.pack{color:blue}\n');assert.equal(read('dist/pack-a.css'),'.pack{color:red}');assert.equal(read('dist/pack-b.css'),'.pack{color:blue}');assert(!deployedIndex.includes('pack-a.css'));const worker=read('dist/service-worker.js');assert(worker.includes('./'+packedRef+'?v=4'));assert(!worker.includes('./pack-a.css?v=3'));assert(!worker.includes('./pack-b.css?v=4'));assert(worker.includes("const CACHE = 'towerbound-v4'"));for(const name of Object.keys(samples))assert(worker.includes('./'+name+'?v=3'));
 const context=vm.createContext({self:{}});vm.runInContext(first['rpg-rework-v2.js'],context);vm.runInContext(first['rpg-rework-ui.js'],context);assert.equal(context.self.gameTitle,'Башня');assert.equal(context.self.speed,1);
 build(pinned);assertVisemes();assert.equal(read('dist/index.html'),deployedIndex);assert.equal(read('dist/service-worker.js'),worker);for(const [name,output] of Object.entries(first))assert.equal(read('dist/'+name),output,'same inputs produce identical build bytes');
 // A substituted/incorrect executable must be rejected before invocation.
 assert.throws(()=>build({...clean,TB_ESBUILD_BIN:process.execPath}),/verified esbuild|SHA-256/);
 console.log('Pages minification: 3 allowlisted assets, exact classic-script linkage/UTF8/license, repeatable bytes, source intact, packed stylesheet order/SHELL exact, substituted binary rejected');
}finally{fs.rmSync(fixture,{recursive:true,force:true})}

