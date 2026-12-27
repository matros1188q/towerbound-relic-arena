# Run from a complete checkout: python tools/full-sequential-audit.py pass-N [focused-native.cjs ...]
# Requires Node, Playwright Chromium, postcss, PGlite. TB_AUDIT_DEPS may point to a dedicated node_modules.
# The caller must wait for one complete pass, review its summary, and apply/verify fixes before starting the next.
import os,sys,pathlib,subprocess,concurrent.futures,time,json,re
root=pathlib.Path(os.environ.get('TB_AUDIT_ROOT',str(pathlib.Path(__file__).resolve().parents[1])));tag=sys.argv[1];out=pathlib.Path(os.environ.get('TB_AUDIT_OUT','/tmp/towerbound-audit-results'))/tag;out.mkdir(parents=True,exist_ok=True)
env=os.environ.copy();dep=os.environ.get('TB_AUDIT_DEPS',str(root/'node_modules'));env.update(NODE_PATH=dep+':'+env.get('NODE_PATH',''),TB_PGLITE_MODULE=dep+'/@electric-sql/pglite/dist/index.js',PGLITE_PATH=dep+'/@electric-sql/pglite',TB_GUILD_RANK_DEPS=dep,TB_WEEKLY_DEPS=dep,TB_MEDIA_BROWSER='chromium',TB_QUOTA_BROWSERS='chromium',TB_BROWSER='chromium',TB_SMOKE_BROWSERS='chromium',TB_SMOKE_MOBILE_ONLY='1',TB_DUELS=os.environ.get('TB_DUELS','1'))
focus={root/'tests'/f for f in sys.argv[2:]}
files=sorted(focus|set(root.glob('tests/*.test.cjs'))|set(root.glob('tests/*.test.mjs'))|{root/'tests'/f for f in ['interactive-controls-audit.cjs','full-game-audit.cjs','card-system-audit.cjs','save-economy-audit.cjs','art-asset-manifest.cjs','balance-sim.cjs','economy-sim.cjs','card-driven-balance-sim.cjs','arena-tournament-browser.cjs','valuable-item-protection-browser.cjs','card-outcome-preview-browser.cjs']});native=[];local=[]
for f in files:
 s=f.read_text(errors='replace');(native if f.name.endswith(("-browser.cjs","-native.cjs","-browser.test.cjs","-native.test.cjs")) or re.search(r"require\(['\"]playwright|from ['\"]playwright|chromium\.launch|webkit\.launch",s) else local).append(f)
def run(f,extra=None,timeout=150):
 start=time.time();name=f.name;log=out/(name+'.log');status=None
 try:
  with log.open('wb') as l: r=subprocess.run(['node',str(f.relative_to(root))],cwd=root,env={**env,**({'NODE_OPTIONS':(env.get('NODE_OPTIONS','')+' --require '+env['TB_AUDIT_PRELOAD']).strip()} if env.get('TB_AUDIT_PRELOAD') and (f in native or f.name=='browser-smoke.cjs') else {}),**(extra or {})},stdout=l,stderr=subprocess.STDOUT,timeout=timeout);status=r.returncode
 except subprocess.TimeoutExpired:status='TIMEOUT'
 except Exception as e:status='ERROR:'+str(e)
 if status==0 and name=='browser-smoke.cjs' and 'RPG browser journeys passed:' not in log.read_text(errors='replace'):status='INCOMPLETE'
 return dict(test=name,status=status,seconds=round(time.time()-start,2))
start=time.time();results=[]
# Every pass is a complete frozen working tree. Independent tests inside it
# can use separate processes and isolated synthetic browser contexts.
native.insert(0,root/'tests/browser-smoke.cjs')
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as nonbrowser, concurrent.futures.ThreadPoolExecutor(max_workers=2) as browser:
 pending={nonbrowser.submit(run,f):f for f in local}
 pending.update({browser.submit(run,f,timeout=180):f for f in native})
 for future in concurrent.futures.as_completed(pending):
  f=pending[future];r=future.result();results.append(r)
  if r['status']!=0 or f in native: print('NATIVE' if f in native else 'FAIL',r['test'],r['status'],flush=True)
  if len(results)%50==0:print('CHECKED',len(results),'/',len(pending),flush=True)
summary={'tag':tag,'count':len(results),'pass':sum(x['status']==0 for x in results),'fail':sum(x['status']!=0 for x in results),'seconds':round(time.time()-start,1),'results':results,'commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),'working_diff_sha256':__import__('hashlib').sha256(subprocess.check_output(['git','diff','--binary','HEAD'],cwd=root)).hexdigest()};(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print('SUMMARY',json.dumps({k:v for k,v in summary.items() if k!='results'}),flush=True)
