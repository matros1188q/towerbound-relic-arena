from pathlib import Path
import subprocess,json,time,re
root=Path(__file__).resolve().parent
repo='matros1188q/towerbound-relic-arena'
sources=[('voice/lira-gameplay-events-results-20261226-',8,'b1bcaae879576c413ba93326bd6aa4c8355dacf6'),('voice/lira-gameplay-extras-results-20261226-',2,'e96208672959cfa9bc57b6d6e347528eb12020ff')]
wanted={p+str(i):sha for p,n,sha in sources for i in range(n)}
pending=set(wanted);rows=[];deadline=time.monotonic()+15*60
def download(branch_sha,path):
 return json.loads(subprocess.check_output(['curl','-fLsS','--retry','2','--max-time','60',f'https://raw.githubusercontent.com/{repo}/{branch_sha}/{path}']))
while pending and time.monotonic()<deadline:
 heads={r.split()[1].removeprefix('refs/heads/'):r.split()[0] for r in subprocess.check_output(['git','ls-remote','--heads',f'https://github.com/{repo}.git','refs/heads/voice/lira-gameplay-*-results-20261226-*'],text=True).splitlines() if len(r.split())==2}
 for branch in sorted(pending & heads.keys()):
  result_commit=heads[branch]; assert re.fullmatch('[a-f0-9]{40}',result_commit)
  try:
   meta=download(result_commit,'result.json')
   assert meta['source_commit']==wanted[branch]
   shard=download(result_commit,'accepted-manifest.json')
   assert len(shard)==meta['accepted']
   rows.extend([{**r,'kind':'lira-event','target_id':r['eventId'],'source_branch':branch,'source_commit':meta['source_commit'],'result_commit':result_commit} for r in shard])
   pending.remove(branch);print(f'COLLECTED {branch} {len(shard)}/{meta["expected"]}',flush=True)
  except subprocess.CalledProcessError:
   continue
 if pending:print('Waiting for',pending,flush=True);time.sleep(30)
print('RESULT',len(rows),'unavailable branches',pending,flush=True)
assert rows and len(set(r['sha256'] for r in rows))==len(rows)
(root/'candidate-index.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
