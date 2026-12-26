"""Reproduce the exact original instrumental sample set from public CC0 source.
Safe to run in an empty combat-score directory; shared menu sample paths are
preserved for compatibility. No complete music or outside music score is fetched.
"""
from pathlib import Path
import hashlib,json,subprocess,concurrent.futures
W=Path(__file__).resolve().parent
def get(r):
 p=W/r['path'];p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']:return
 tmp=p.with_suffix('.wav.partial')
 subprocess.run(['curl','-fsSL','--retry','2','--max-time','90',r['url'],'-o',str(tmp)],check=True)
 assert hashlib.sha256(tmp.read_bytes()).hexdigest()==r['sha256'],r['path']
 tmp.replace(p)
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(get,json.loads((W/'samples.json').read_text())))
