'use strict';
// Focused release gate, not a blanket audit. Run against an isolated checkout
// using the already installed Playwright and PGlite versions. No network calls.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const plan=[
 {id:'arena-logic',files:['arena-draft.test.cjs','arena-tournament.test.cjs','arena-draft-pglite.test.mjs']},
 {id:'market-sql',files:['player-market-pglite.test.mjs']},
 {id:'undo-sql',files:['inventory-undo-pglite.test.mjs']},
 {id:'cloud-logic',files:['cloud-choice-race.cjs','cloud-save-safety.test.cjs','cloud-save-conflicts.test.cjs','cloud-http409-guard.test.cjs','golden-save-pglite.test.mjs']},
 ...['chromium','webkit','firefox'].map(browser=>({id:'battle-'+browser,browser,files:['golden-battle-browser.cjs']})),
 {id:'arena-chromium',browser:'chromium',files:['arena-tournament-browser.cjs'],env:{TB_ARENA_ONE_VIEWPORT:'1',TB_DUELS:'10'},timeout:600000},
 {id:'market-chromium',browser:'chromium',files:['player-market-browser.cjs'],timeout:240000},
 {id:'undo-chromium',browser:'chromium',files:['inventory-undo-browser.cjs'],timeout:240000},
 {id:'undo-webkit',browser:'webkit',files:['inventory-undo-browser.cjs'],timeout:240000},
 {id:'cloud-firefox',browser:'firefox',files:['cloud-quota-browser.cjs'],env:{TB_QUOTA_BROWSERS:'firefox'},timeout:180000}
];
const args=process.argv.slice(2);
if(args.includes('--list')){console.log(plan.map(x=>x.id).join('\n'));process.exit(0);}
const selected=args.length?args:plan.map(x=>x.id);
assert.ok(selected.length&&selected.every(id=>plan.some(x=>x.id===id)),'unknown fixture; use --list');
const result={schema:1,commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),node:process.version,playwright:require('playwright/package.json').version,physicalDevice:false,scenarios:[]};
for(const id of selected){
 const x=plan.find(p=>p.id===id);
 for(const file of x.files){
  console.log('=== '+id+' / '+file);
  const started=Date.now(),env={...process.env,...x.env};
  if(x.browser)env.TB_GOLDEN_BROWSER=x.browser;else delete env.TB_GOLDEN_BROWSER;
  const r=spawnSync(process.execPath,[path.join(root,'tests',file)],{cwd:root,env,encoding:'utf8',timeout:x.timeout||180000,maxBuffer:4*1024*1024});
  const output=(r.stdout||'')+(r.stderr||'');process.stdout.write(output);
  const goldens=output.split('\n').filter(l=>l.startsWith('GOLDEN ')).map(l=>JSON.parse(l.slice(7)));
  const capturesUnavailable=output.split('\n').filter(l=>l.startsWith('GOLDEN_CAPTURE_UNAVAILABLE '));
  const status=r.status===0&&!r.error?'PASS':'FAIL';
  result.scenarios.push({id,file,browser:x.browser||null,status,seconds:Math.round((Date.now()-started)/1000),goldens,capturesUnavailable,...(status==='FAIL'?{exit:r.status,signal:r.signal,error:r.error?.code||null,tail:output.slice(-2000)}:{})});
 }
}
result.status=result.scenarios.every(x=>x.status==='PASS')?'PASS':'FAIL';
if(process.env.TB_GOLDEN_REPORT){const out=path.resolve(process.env.TB_GOLDEN_REPORT);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');}
console.log('FOCUSED_GOLDEN '+result.status+' '+result.scenarios.filter(x=>x.status==='PASS').length+'/'+result.scenarios.length+' fixtures');
process.exitCode=result.status==='PASS'?0:1;
