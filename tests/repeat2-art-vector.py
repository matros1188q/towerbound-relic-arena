from pathlib import Path
import subprocess,json,xml.etree.ElementTree as ET,struct,hashlib,collections
files=[Path(p) for p in subprocess.check_output(['git','ls-files','-z']).decode().split('\0') if p]
ext=collections.Counter(); bad=[]; svgs=[]; models=[]
for p in files:
 if not str(p).startswith(('assets/','art/assets/')):continue
 ext[p.suffix.lower()]+=1
 try:
  if p.suffix.lower()=='.svg':
   r=ET.fromstring(p.read_bytes());assert r.tag.endswith('svg')
   dimensions=[r.attrib.get(k) for k in ('width','height','viewBox')];svgs.append((str(p),dimensions))
  if p.suffix.lower()=='.glb':
   b=p.read_bytes(); magic,v,n=struct.unpack('<4sII',b[:12]);assert magic==b'glTF' and v==2 and n==len(b)
   size,typ=struct.unpack('<II',b[12:20]);assert typ==0x4e4f534a
   doc=json.loads(b[20:20+size]);assert doc['asset']['version']=='2.0';models.append((str(p),len(b),len(doc.get('meshes',[]))))
  if p.suffix.lower()=='.gltf':
   doc=json.loads(p.read_bytes());assert doc['asset']['version']=='2.0';models.append((str(p),p.stat().st_size,len(doc.get('meshes',[]))))
 except Exception as e:bad.append([str(p),str(e)])
print('ART2_VECTOR_MODEL',json.dumps({'svgCount':len(svgs),'models':models,'errors':bad,'extensions':ext}))
Path('artifacts/repeat2-art').mkdir(parents=True,exist_ok=True)
Path('artifacts/repeat2-art/vector-model.json').write_text(json.dumps({'svg':svgs,'models':models,'errors':bad},indent=1))
if bad:raise SystemExit(1)
