from pathlib import Path
import re,urllib.request,concurrent.futures,urllib.parse,time
base='https://raw.githubusercontent.com/matros1188q/towerbound-relic-arena/e1bf8c8859e7d60c56d427fd8e34e52f7c016947/'
root=Path(__file__).parent/'site'
def fetch(name):
 dest=root/name
 if dest.is_file() and dest.stat().st_size:return True
 dest.parent.mkdir(parents=True,exist_ok=True)
 for i in range(3):
  try:
   with urllib.request.urlopen(base+urllib.parse.quote(name,safe='/'),timeout=25) as r:data=r.read()
   if not data:raise Exception('empty')
   dest.write_bytes(data);return True
  except Exception as e:
   if i==2:print('FAIL',name,e,flush=True)
   else:time.sleep(.4)
 return False
assert fetch('index.html')
html=(root/'index.html').read_text()
names=set()
for url in re.findall(r'(?:src|href)=["\']([^"\']+)["\']',html):
 name=url.split('?')[0].removeprefix('./')
 if not name.startswith(('http','//','#','data:','/')) and name.endswith(('.js','.css','.json')): names.add(name)
names.update(['configs/balance/bundle.json','configs/talents/bundle.json','service-worker.js','hearth-rest.webp','hearth-walk.webp'])
# configs talent file paths derived from actual runtime later if necessary.
print(len(names),'paths',flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as e:
 results=list(e.map(fetch,sorted(names,key=lambda p:(not p.endswith('.js'),p))))
print('COMPLETE',sum(results),'/',len(results),flush=True)
