from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from scipy.ndimage import label,find_objects
import numpy as np,json,hashlib
p=Path(__file__).parent;a=p/'assets';im=Image.open(a/'decor.webp').convert('RGBA');raw=np.array(im);mask=raw[:,:,3]>0;labels,n=label(mask,structure=np.ones((3,3)));assert n==20
by_id={}
for l,(ys,xs) in enumerate(find_objects(labels),1):
 yy,xx=np.where(labels==l);ids=(yy//160)*5+xx//160;cnt=np.bincount(ids,minlength=20);i=int(cnt.argmax());assert i not in by_id and cnt[i]/cnt.sum()>.85;by_id[i]=(l,ys,xs,int(cnt[i]),len(xx))
assert len(by_id)==20
result=Image.new('RGBA',(800,640));audit=[]
for i in range(20):
 l,ys,xs,inside,pixels=by_id[i];cell_x=i%5*160;cell_y=i//5*160
 crop=np.array(raw[ys,xs],copy=True);crop[labels[ys,xs]!=l]=0;src=Image.fromarray(crop,'RGBA');w,h=src.size
 ratio=min(1.,150/w,150/h);nw,nh=round(w*ratio),round(h*ratio);restored=src if (nw,nh)==(w,h) else src.resize((nw,nh),Image.Resampling.LANCZOS)
 local_x=xs.start-cell_x;local_y=ys.start-cell_y
 # Keep the original center and ground edge as closely as possible.
 x=max(5,min(155-nw,round(local_x+(w-nw)/2)))
 y=max(5,min(155-nh,local_y+h-nh))
 result.paste(restored,(cell_x+x,cell_y+y))
 audit.append(dict(id=i,source_bbox=[xs.start,ys.start,xs.stop,ys.stop],source_visible_pixels=pixels,in_original_cell=inside,restored_outside=pixels-inside,output_bbox=[x,y,x+nw,y+nh],uniform_scale=ratio,unaltered_rgba=(nw,nh)==(w,h)))
out=p/'candidate';out.mkdir(exist_ok=True)
result.save(out/'decor.webp',format='WEBP',lossless=True,quality=100,method=6,exact=True)
after=np.array(Image.open(out/'decor.webp').convert('RGBA'));assert np.array_equal(after,np.array(result))
for i,rec in enumerate(audit):
 x=i%5*160;y=i//5*160;t=after[y:y+160,x:x+160,3];ys,xs=np.where(t>0)
 assert xs.min()>=5 and ys.min()>=5 and xs.max()<155 and ys.max()<155 
 src=raw[rec['source_bbox'][1]:rec['source_bbox'][3],rec['source_bbox'][0]:rec['source_bbox'][2]].copy()
 if rec['unaltered_rgba']:
  s=labels[rec['source_bbox'][1]:rec['source_bbox'][3],rec['source_bbox'][0]:rec['source_bbox'][2]]
  src[s!=by_id[i][0]]=0
  l,top,r,b=rec['output_bbox'];assert np.array_equal(src,after[y+top:y+b,x+l:x+r])
bytes_=(out/'decor.webp').read_bytes();report=dict(source_sha=hashlib.sha256((a/'decor.webp').read_bytes()).hexdigest(),output_sha=hashlib.sha256(bytes_).hexdigest(),source_components=n,cells=audit,exact_lossless_decode=True)
(out/'report.json').write_text(json.dumps(report,indent=2));print('restored outside',sum(i['restored_outside'] for i in audit),'scaled',[(i['id'],round(i['uniform_scale'],3)) for i in audit if i['uniform_scale']<1], 'exact',sum(i['unaltered_rgba'] for i in audit),'size',len(bytes_))
names=['Кресло','Кровать','Стол','Шкаф','Сундук','Камин','Зеркало','Свечи','Статуя','Часы','Растение','Ковёр','Фонарь','Ваза','Фонтан','Глобус','Кристалл','Арфа','Трон','Котёл']
atlas=Image.open(out/'decor.webp');sheet=Image.new('RGB',(960,802),(20,18,16));d=ImageDraw.Draw(sheet);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
for i in range(20):
 x=i%5*192;y=i//5*200;patch=atlas.crop((i%5*160,i//5*160,i%5*160+160,i//5*160+160));bg=Image.new('RGBA',(160,160),(70,55,45,255));bg.alpha_composite(patch);sheet.paste(bg.convert('RGB'),(x+16,y+10));d.rectangle((x+15,y+9,x+176,y+170),outline=(150,125,94));d.text((x+16,y+174),f'{i} · {names[i]}',font=font,fill='white')
sheet.save(out/'ordinary-tile-clean.jpg',quality=93)
