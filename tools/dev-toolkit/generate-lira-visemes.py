#!/usr/bin/env python3
"""Generate original Lira phonetic timing with Rhubarb 1.14 and ffmpeg.
Run from repository root; staged JSON can be resumed in a fresh environment.
Each recording is verified against the recorded SHA256 manifest before analysis."""
import argparse, concurrent.futures, hashlib, json, os, subprocess, urllib.request
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--rhubarb',required=True);p.add_argument('--workers',type=int,default=2)
p.add_argument('--limit',type=int,default=0);p.add_argument('--ref',default='main');p.add_argument('--cache',default='/tmp/lira-cue-cache')
a=p.parse_args()
cache=Path(a.cache);cache.mkdir(exist_ok=True,parents=True)
root='https://raw.githubusercontent.com/matros1188q/towerbound-relic-arena/'+a.ref+'/'
def manifest(path):
 s=urllib.request.urlopen(root+path,timeout=30).read().decode()
 return json.loads(s[s.index('{'):s.rindex('}')+1])['lines']
entries={**manifest('lira-voice-manifest.js'),**manifest('lira-chat-voice-manifest.js')}
output=cache/'checkpoint.json'
results={}
# Reuse any shipped, hash-matched buckets and an optional private local checkpoint.
for key in '0123456789abcdef':
 bucket=Path('assets/voice/lira')/('visemes-'+key+'.json')
 if bucket.exists():results.update(json.loads(bucket.read_text()))
if output.exists():results.update(json.loads(output.read_text()))
results={i:v for i,v in results.items() if i in entries and v[0]==entries[i]['sha256'][:12]}
def run(item):
 i,v=item;f=cache/v['file'];wav=cache/(i+'.wav');out=cache/(i+'.json')
 try:
  if not f.exists() or hashlib.sha256(f.read_bytes()).hexdigest()!=v['sha256']:
   f.write_bytes(urllib.request.urlopen(root+'assets/voice/lira/'+v['file'],timeout=30).read())
  if hashlib.sha256(f.read_bytes()).hexdigest()!=v['sha256']:raise ValueError('SHA mismatch')
  subprocess.run(['ffmpeg','-v','error','-y','-i',str(f),'-ar','16000','-ac','1',str(wav)],check=True)
  subprocess.run([a.rhubarb,'--threads','1','-r','phonetic','-f','json','-o',str(out),str(wav)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  j=json.loads(out.read_text());wav.unlink()
  return i,[v['sha256'][:12],[[round(c['start']*100),c['value']] for c in j['mouthCues']],round(j['metadata']['duration']*100)]
 except Exception as exc:return i,str(exc)
first=['route_treasure_path','route_portal_destroyed','lowhp','route_portal_protect','welcome']
items=sorted([(i,v)for i,v in entries.items() if i not in results],key=lambda i:first.index(i[0]) if i[0] in first else 99)
if a.limit:items=items[:a.limit]
with concurrent.futures.ThreadPoolExecutor(max_workers=max(1,min(4,a.workers))) as ex:
 for i,r in ex.map(run,items):
  if isinstance(r,list):
   results[i]=r;output.write_text(json.dumps(results,separators=(',',':'))+'\n')
  else: print('FAIL',i,r,flush=True)
  print(len(results),'/',len(entries),flush=True)

# Build small lazy hash buckets; no full-corpus manifest is imported at startup.
for key in '0123456789abcdef':
 dest=Path('assets/voice/lira')/('visemes-'+key+'.json')
 dest.parent.mkdir(exist_ok=True,parents=True)
 dest.write_text(json.dumps({i:v for i,v in results.items() if v[0][0]==key},separators=(',',':'))+'\n')
