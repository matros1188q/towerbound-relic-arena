import json,sys
from pathlib import Path
W=Path(__file__).parent.resolve();O=W/'results';kind=sys.argv[1];assert kind in ['bishop','destroyer']
if kind=='bishop':primary=O/'bishop-stress';backup=O/'bishop-fast'
else:primary=O/'redesign-picked';backup=O/'destroyer-fast'
a=json.loads((primary/'verified.json').read_text());b=json.loads((backup/'verified.json').read_text())
if kind=='destroyer':
 for x in b:x['ref']=x['ref'].split(':shard-')[0]
z={ (x['id'],x['sha256']):x for x in a+b };(primary/'verified.json').write_text(json.dumps(list(z.values()),ensure_ascii=False,indent=2));print(kind,len(a),'+',len(b),'=',len(z))
