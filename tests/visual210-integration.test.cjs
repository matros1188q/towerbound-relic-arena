'use strict';
// Phase 1 integration gate: every new domain must be served and cached under
// the actual runtime, every new asset local/real, no declaration-only claims.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),exists=f=>fs.existsSync(path.join(root,f));
const html=read('index.html'),worker=read('service-worker.js'),postcss=require(require.resolve('postcss',{paths:[root,__dirname]}));
const domains=['foundation','creation','map','arena','cards'],manifest=worker.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\]\s*;/)?.[1];assert.ok(manifest,'PWA actual precache manifest');
const urls=[...html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="([^"]+)"/gi)].map(x=>x[1]);
let assets=0;
const assetPaths=new Set;
for(const domain of domains){
 for(const ext of ['css','js']){
  const f='visual210-'+domain+'.'+ext;
  assert.ok(exists(f),'missing integrated '+f);
  const matches=urls.filter(u=>u.replace(/^\.\//,'').split('?')[0]===f);
  assert.equal(matches.length,1,'linked exactly once '+f);
  assert.match(matches[0],/\?v=\d+/,'cache version '+f);
  const m=matches[0].replace(/^\.\//,'');
  assert.ok(manifest.includes("'./"+m+"'")||manifest.includes('"./'+m+'"')||manifest.includes("'./"+f+"'")||manifest.includes('"./'+f+'"'),'runtime shell includes '+m);
  if(ext==='js')execFileSync(process.execPath,['--check',path.join(root,f)],{stdio:'inherit'});
  else {
   const tree=postcss.parse(read(f),{from:f});
   assert.ok(tree.nodes.length>3,'meaningful styles '+f);
   tree.walkDecls(d=>{
    for(const match of d.value.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/g)){
      const raw=match[1];if(raw.startsWith('#')||raw.startsWith('data:'))continue;
      assert.ok(!/^(https?:|\/\/)/.test(raw),'no new external dependencies '+f+' '+raw);
      const local=raw.replace(/^\.\//,'').split(/[?#]/)[0];assert.ok(exists(local),'missing local css art '+f+' '+local);
      if(local.includes('/visual210/'))assetPaths.add(local);
    }
   });
  }
 }
}
for(const f of fs.readdirSync(path.join(root,'assets/ui/visual210'),{withFileTypes:true})){
 if(!f.isDirectory())continue;
 for(const name of fs.readdirSync(path.join(root,'assets/ui/visual210',f.name))){
   const local='assets/ui/visual210/'+f.name+'/'+name,p=path.join(root,local),stat=fs.statSync(p);if(!stat.isFile())continue;
   assert.ok(stat.size>100&&stat.size<1024*1024,'bounded original art '+local+' '+stat.size);
   if(name.endsWith('.svg')){const s=read(local);assert.match(s,/<svg\b/);assert.match(s,/<\/svg>/);assert.ok(!/<script\b|<foreignObject\b|href\s*=\s*['"]https?:|url\(https?:/i.test(s),'local inert SVG '+local);}
   assets++;
 }
}
assert.ok(assets>=20,'expected original art across domains '+assets);
for(const file of ['visual210-creation.test.cjs','visual210-card-hooks.test.cjs','visual210-foundation-runtime.test.cjs','visual210-arena-runtime.test.cjs','visual210-creation-browser.cjs','visual210-map-browser.cjs','visual210-foundation-browser.cjs','visual210-arena-browser.cjs','visual210-cards-browser.cjs']){
 const p='tests/'+file;assert.ok(exists(p),'required test missing '+p);execFileSync(process.execPath,['--check',path.join(root,p)],{stdio:'inherit'});
}
for(const test of ['visual210-creation.test.cjs','visual210-foundation-runtime.test.cjs','visual210-card-hooks.test.cjs','visual210-arena-runtime.test.cjs'])execFileSync(process.execPath,[path.join(root,'tests',test)],{cwd:root,stdio:'inherit',env:{...process.env,TB210_ROOT:root,TB_210_ROOT:root,TB_TEST_ROOT:root}});
console.log('Visual210 integration PASS',JSON.stringify({domains,assets,referencedCSS:assetPaths.size,cache:worker.match(/const CACHE\s*=\s*'([^']+)'/)?.[1]}));
