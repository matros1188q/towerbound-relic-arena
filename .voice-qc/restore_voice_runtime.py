"""Restore only voice runtime, manifests, tests and exact published recordings from a pinned TowerBound commit."""
import concurrent.futures,hashlib,json,re,shutil,subprocess,sys
from pathlib import Path
w=Path(__file__).resolve().parent.parent;root=w/'root';root.mkdir(exist_ok=True)
commit=sys.argv[1];assert re.fullmatch('[a-f0-9]{40}',commit)
repo='matros1188q/towerbound-relic-arena'
def get(f,d):
 d.parent.mkdir(parents=True,exist_ok=True);p=d.with_suffix(d.suffix+'.tmp')
 subprocess.run(['curl','-fsSL','--retry','2','--max-time','45',f'https://raw.githubusercontent.com/{repo}/{commit}/{f}','-o',str(p)],check=True);p.replace(d)
code=['index.html','service-worker.js','lira-voice-manifest.js','character-voice-manifest.js','aaa-speech.js','aaa-character-voice.js','rpg-rework-ui.js','lira-companion.js','tests/aaa-voice-manifest.test.cjs','tests/aaa-recorded-speech.test.cjs','tests/aaa-character-voice-manifest.test.cjs','tests/aaa-character-voice-events.test.cjs']
with concurrent.futures.ThreadPoolExecutor(8) as pool:list(pool.map(lambda f:get(f,root/f),code))
cache={}
for p in (w/'voice-release').rglob('*.mp3'):
 if p.is_file():cache[hashlib.sha256(p.read_bytes()).hexdigest()]=p
for p in (root/'assets/voice').rglob('*.mp3'):
 if p.is_file():cache[hashlib.sha256(p.read_bytes()).hexdigest()]=p
items=[]
for name,folder in [('lira-voice-manifest.js','lira'),('character-voice-manifest.js','characters')]:
 raw=(root/name).read_text();data=json.loads(raw.split('Object.freeze(',1)[1].rsplit(');',1)[0])['lines']
 for x in data.values():items.append((folder,x))
def go(it):
 folder,x=it;rel='assets/voice/'+folder+'/'+x['file'];p=root/rel;p.parent.mkdir(parents=True,exist_ok=True)
 if x['sha256'] in cache:
  if p.resolve()!=cache[x['sha256']].resolve():shutil.copyfile(cache[x['sha256']],p)
 else:get(rel,p)
 assert hashlib.sha256(p.read_bytes()).hexdigest()==x['sha256']
 return folder
with concurrent.futures.ThreadPoolExecutor(12) as pool:a=list(pool.map(go,items))
print('RESTORED',commit,len(a),a.count('lira'),a.count('characters'))
