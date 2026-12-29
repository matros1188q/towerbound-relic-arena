import json, pathlib, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
import imagehash, trimesh, pyloudnorm, webrtcvad, pysubs2
from skimage import measure, morphology
results={}
def test(name,fn):
 try: fn(); results[name]='PASS'; print('PASS',name,flush=True)
 except Exception as e: results[name]=f'FAIL {type(e).__name__}: {e}'; print(results[name],name,flush=True)
def hashes():
 a=Image.new('RGB',(64,64),'black');ImageDraw.Draw(a).rectangle((4,4,24,24),fill='white'); b=a.copy();ImageDraw.Draw(b).rectangle((35,35,62,62),fill='white')
 assert imagehash.phash(a)==imagehash.phash(a.copy());assert imagehash.phash(a)!=imagehash.phash(b)
def meshes():
 a=trimesh.creation.box(extents=[1,2,3]);assert a.is_watertight and a.volume>0; assert len(a.faces)==12
 a.export('box.glb');x=trimesh.load('box.glb');assert len(x.geometry)==1
 assert np.allclose(x.extents,[1,2,3])
def loudness():
 # Nonmusical calibration tone only.
 x=0.05*np.sin(2*np.pi*1000*np.arange(48000)/48000);meter=pyloudnorm.Meter(48000);v=meter.integrated_loudness(x);y=pyloudnorm.normalize.loudness(x,v,-20.0);assert abs(meter.integrated_loudness(y)+20)<0.1
def vad():
 v=webrtcvad.Vad(2);assert not v.is_speech(b'\x00\x00'*320,16000)
def subs():
 s=pysubs2.SSAFile.from_string('1\n00:00:01,000 --> 00:00:02,000\nБашня\n\n',format_='srt');assert s[0].start==1000 and s[0].end==2000; s.shift(ms=250); assert s[0].start==1250 and 'Башня' in s.to_string('srt')
def masks():
 a=np.zeros((64,64),dtype=bool);a[5:25,5:25]=True;a[40:42,40:42]=True
 b=morphology.remove_small_objects(a,max_size=19);assert measure.label(b).max()==1
 assert b.sum()==400
def ruff():
 p=pathlib.Path('ruff-fixture.py');p.write_text('import os\nprint(1)\n');r=subprocess.run(['.venv/bin/ruff','check','--isolated',str(p)],capture_output=True,text=True);assert r.returncode==1 and 'F401' in r.stdout
def sql():
 r=subprocess.run(['.venv/bin/sqlfluff','parse','--dialect','postgres','-'],input='SELECT id FROM public.player_saves WHERE id = 1;',capture_output=True,text=True);assert r.returncode==0 and 'select_statement' in r.stdout
for n,f in [('ImageHash',hashes),('trimesh',meshes),('pyloudnorm',loudness),('webrtcvad-wheels',vad),('pysubs2',subs),('scikit-image',masks),('ruff',ruff),('sqlfluff',sql)]:test(n,f)
pathlib.Path('smoke-python-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));sys.exit(0 if all(v=='PASS' for v in results.values()) else 1)
