'use strict';
// Integration contract for actual phase3 source, existing phase1 remains intact.
// No declaration-only claims: domain runtime tests must run and native jobs prove
// actual action paths. This gate checks every new module and local art.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),exists=f=>fs.existsSync(path.join(root,f));
const html=read('index.html'),worker=read('service-worker.js'),postcss=require(require.resolve('postcss',{paths:[root,__dirname]}));
const domains=['chapter-cinema','ornaments','world-atmosphere','hero-relic','combat-status'];
const manifest=worker.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\]\s*;/)?.[1];assert.ok(manifest,'actual PWA shell');
const urls=[...html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="([^"]+)"/gi)].map(x=>x[1]);
const unitNames=Object.fromEntries(domains.map(d=>[d,'visual210-'+d+'-runtime.test.cjs']));
const artifactNames={'chapter-cinema':'cinema',ornaments:'ornaments','world-atmosphere':'world','hero-relic':'hero','combat-status':'combat'};
const result=[];
for(const domain of domains){
 for(const ext of ['css','js']){
  const f='visual210-'+domain+'.'+ext;assert.ok(exists(f),'missing phase3 '+f);const matches=urls.filter(u=>u.replace(/^\.\//,'').split('?')[0]===f);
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
for(const f of ['visual210-p2-native.cjs','visual210-p3-stage-evidence.cjs','visual210-native-capture.cjs','visual210-webkit-three.cjs','visual210-webkit-five.cjs'])assert.ok(exists('tests/'+f),'actual shared test helper '+f);
console.log('PHASE3_INTEGRATION_PASS',JSON.stringify(result));
