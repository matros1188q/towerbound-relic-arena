'use strict';
// Integration contract for actual phase2 source, existing phase1 remains intact.
// No declaration-only claims: domain runtime tests must run and native jobs prove
// actual action paths. This gate checks every new module and local art.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),exists=f=>fs.existsSync(path.join(root,f));
const html=read('index.html'),worker=read('service-worker.js'),postcss=require(require.resolve('postcss',{paths:[root,__dirname]}));
const domains=['gear','progression','rewards','community','lira-polish'];
const manifest=worker.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\]\s*;/)?.[1];assert.ok(manifest,'actual PWA shell');
const urls=[...html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="([^"]+)"/gi)].map(x=>x[1]);
const unitNames={gear:'visual210-gear-runtime.test.cjs',progression:'visual210-progression-runtime.test.cjs',rewards:'visual210-rewards-runtime.test.cjs',community:'visual210-community-runtime.test.cjs','lira-polish':'visual210-lira-polish-runtime.test.cjs'};
const artifactNames={gear:'gear',progression:'progression',rewards:'rewards',community:'community','lira-polish':'lira'};
const result=[];
for(const domain of domains){
 for(const ext of ['css','js']){
  const f='visual210-'+domain+'.'+ext;assert.ok(exists(f),'missing phase2 '+f);const matches=urls.filter(u=>u.replace(/^\.\//,'').split('?')[0]===f);
  assert.equal(matches.length,1,'linked exactly once '+f);assert.match(matches[0],/\?v=\d+/,'versioned '+f);
  const m=matches[0].replace(/^\.\//,'');
  assert.ok(manifest.includes("'./"+m+"'")||manifest.includes('"./'+m+'"'),'actual versioned shell includes '+m);
  if(ext==='js')execFileSync(process.execPath,['--check',path.join(root,f)],{stdio:'inherit'});
  else{
   const tree=postcss.parse(read(f),{from:f});assert.ok(tree.nodes.length>3,'actual meaningful stylesheet '+f);
   tree.walkDecls(d=>{for(const match of d.value.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/g)){
    const raw=match[1];if(raw.startsWith('#')||raw.startsWith('data:'))continue;
    assert.ok(!/^(https?:|\/\/)/.test(raw),'no unapproved external art '+f+' '+raw);
    const local=raw.replace(/^\.\//,'').split(/[?#]/)[0];assert.ok(exists(local),'missing CSS art '+f+' '+local);
   }});
  }
 }
 const art='assets/ui/visual210/'+artifactNames[domain];
 let count=0;
 if(exists(art))for(const name of fs.readdirSync(path.join(root,art))){
   const local=art+'/'+name,p=path.join(root,local),stat=fs.statSync(p);if(!stat.isFile())continue;
   assert.ok(stat.size>50&&stat.size<=2*1024*1024,'bounded original asset '+local+' '+stat.size);
   if(name.endsWith('.svg')){const s=read(local);assert.match(s,/<svg\b/);assert.match(s,/<\/svg>/);assert.ok(!/<script\b|<foreignObject\b|href\s*=\s*['"]https?:|url\(https?:/i.test(s),'inert local SVG '+local);}
   count++;
 }
 assert.ok(count>0,domain+' original local assets nonempty');
 const unit='tests/'+unitNames[domain],native='tests/visual210-'+domain+'-browser.cjs';for(const f of [unit,native]){assert.ok(exists(f),'required real fixture '+f);execFileSync(process.execPath,['--check',path.join(root,f)],{stdio:'inherit'});}
 execFileSync(process.execPath,[path.join(root,unit)],{cwd:root,env:{...process.env,TB_ROOT:root,TB210_ROOT:root,TB_210_ROOT:root,TB_TEST_ROOT:root},stdio:'inherit'});
 result.push({domain,art,count});
}
for(const f of ['visual210-p2-native.cjs','visual210-p2-stage-evidence.cjs','visual210-native-capture.cjs'])assert.ok(exists('tests/'+f),'actual shared test helper '+f);
console.log('PHASE2_INTEGRATION_PASS',JSON.stringify(result));
