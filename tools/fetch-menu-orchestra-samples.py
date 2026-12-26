"""Fetch only individual CC0 instrument notes used by the original score, with pinned SHA checks."""
import concurrent.futures,hashlib,json,urllib.request
from pathlib import Path
P=Path(__file__).resolve().parent
rows=json.loads((P/'menu-orchestra-samples.json').read_text())
def fetch(r):
 p=P/'.menu-orchestra'/r['path'];p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']:return
 b=urllib.request.urlopen(r['url'],timeout=60).read()
 assert hashlib.sha256(b).hexdigest()==r['sha256']
 p.write_bytes(b)
with concurrent.futures.ThreadPoolExecutor(8) as pool:list(pool.map(fetch,rows))
print('Verified',len(rows),'individual CC0 instrument samples')
