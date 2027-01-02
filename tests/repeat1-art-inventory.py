from PIL import Image,ImageStat
import hashlib, json, pathlib, collections, re, subprocess
P=pathlib.Path
files=[P(f) for f in subprocess.check_output(['git','ls-files','-z']).decode().split('\0') if re.match(r'^(\./)?(assets/|art/assets/)',f) and P(f).suffix.lower() in ('.png','.jpg','.jpeg','.webp','.gif','.avif')]
stats=collections.Counter(); dup=collections.defaultdict(list); records=[]; errors=[]; transpar=[]
for p in files:
 try:
  with Image.open(p) as im:
   im.load()
   w,h=im.size
   assert w>0 and h>0
   data=p.read_bytes()
   key=hashlib.sha256(data).hexdigest()
   dup[key].append(str(p))
   folder='/'.join(p.parts[:2])
   stats[folder]+=1
   r={'path':str(p),'size':[w,h],'bytes':len(data),'mode':im.mode,'sha':key}
   if any(x in str(p) for x in ('characters/','familiars/','hero-')) and ('A' in im.getbands() or 'transparency' in im.info):
    rgba=im.convert('RGBA'); a=rgba.getchannel('A'); bbox=a.point(lambda x:255 if x>=128 else 0).getbbox()
    r['alphaBounds']=bbox
    if bbox:
     sample=rgba.copy();sample.thumbnail((128,128))
     rgb=sample.convert('RGB'); m=sample.getchannel('A').point(lambda x:255 if x>=128 else 0)
     r['luminance']=round(ImageStat.Stat(rgb.convert('L'),m).mean[0],2)
     r['cornerAlpha']=[a.getpixel(pos) for pos in [(0,0),(w-1,0),(0,h-1),(w-1,h-1)]]
    transpar.append(r)
   records.append(r)
 except Exception as e: errors.append([str(p),str(e)])
cards=[x for x in records if x['path'].startswith('assets/cards/')]
carddups=[paths for paths in dup.values() if len([p for p in paths if p.startswith('assets/cards/')])>1]
equip=[x for x in records if x['path'].startswith('assets/equipment-art/') and x['path'].endswith('.png')]
fam=[x for x in records if re.search(r'assets/familiars/ages/[^/]+-[1-5]\.webp$',x['path'])]
print('ART_DECODE',json.dumps({'count':len(records),'bytes':sum(x['bytes'] for x in records),'folders':stats,'errors':errors,'largest':sorted(records,key=lambda x:-x['bytes'])[:8]}))
print('CARD_IMAGES:',len(cards),'unique byte hashes:',len(set(x['sha'] for x in cards)),'same-byte card groups:',json.dumps(carddups))
print('EQUIPMENT:',len(equip),'unique byte hashes:',len(set(x['sha'] for x in equip)),'not 80px:',[x['path'] for x in equip if x['size']!=[80,80]])
print('FAMILIAR_AGES:',len(fam),'unique byte hashes:',len(set(x['sha'] for x in fam)))
print('TRANSPARENCY:',len(transpar),'empty:',[x['path'] for x in transpar if not x['alphaBounds']],'corner/nonzero flags:',len([x for x in transpar if any(x.get('cornerAlpha',[]))]),'dark candidates:',sorted([x for x in transpar if 'luminance'in x],key=lambda x:x['luminance'])[:10])
# Raster count is broader than active references; collisions/flags alone are not defects.
P('artifacts/repeat1-art').mkdir(parents=True,exist_ok=True)
P('artifacts/repeat1-art/inventory.json').write_text(json.dumps({'records':records,'errors':errors,'duplicates':[v for v in dup.values() if len(v)>1]},indent=1))
if errors: raise SystemExit(1)
