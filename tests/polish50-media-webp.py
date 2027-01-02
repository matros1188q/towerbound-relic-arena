import json, pathlib, hashlib, subprocess
from PIL import Image
root=pathlib.Path('.')
out=root/'qa-artifacts'/'media-webp';out.mkdir(parents=True,exist_ok=True)
manifest=json.loads((root/'media-hashes.js').read_text().split('self.TB_MEDIA_HASHES = ',1)[1].rstrip().rstrip(';'))
# Existing original game assets only. Preserve decoded RGBA including hidden transparent RGB and ICC.
files=sorted([(pathlib.Path(p).stat().st_size,p) for p in manifest if p.lower().endswith('.png') and pathlib.Path(p).is_file() and p.startswith(('assets/characters/bosses/','assets/characters/enemies/'))],reverse=True)[:16]
report=[]
for original,p in files:
 a=Image.open(p);b=a.convert('RGBA');info={'path':p,'bytes':original,'size':a.size,'mode':a.mode,'frames':getattr(a,'n_frames',1)}
 if info['frames']!=1:continue
 dst=out/(pathlib.Path(p).stem+'.webp')
 subprocess.run(['cwebp','-quiet','-lossless','-exact','-z','9','-metadata','all',p,'-o',str(dst)],check=True)
 z=Image.open(dst);rgba=z.convert('RGBA');same=b.size==rgba.size and b.tobytes()==rgba.tobytes();icc=a.info.get('icc_profile')==z.info.get('icc_profile')
 info.update(afterBytes=dst.stat().st_size,saved=original-dst.stat().st_size,exactRgba=same,sameIcc=icc,rgbaSha256=hashlib.sha256(b.tobytes()).hexdigest(),afterSha256=hashlib.sha256(dst.read_bytes()).hexdigest())
 report.append(info)
 if not same or not icc or info['saved']<max(32768,original*.1):dst.unlink()
 print('WEBP_EXACT '+json.dumps(info))
(out/'report.json').write_text(json.dumps(report,indent=2))
