"""Generate labeled contact sheets from actual successful screenshots; no image alteration to original captures."""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/tb-post60-audit')
rows=json.loads((root/'manifest.json').read_text())
for viewport in sorted({r['viewport'] for r in rows if r.get('kind')=='screen'}):
    items=[r for r in rows if r.get('viewport')==viewport and r.get('kind')=='screen' and (root/r['file']).is_file()]
    w,h=map(int,viewport.split('x')); bw=220; bh=round(bw*h/w); cols=4; cap=12
    for start in range(0,len(items),cap):
        group=items[start:start+cap]
        canvas=Image.new('RGB',(cols*(bw+12)+12,((len(group)+cols-1)//cols)*(bh+43)+12),'#171519')
        d=ImageDraw.Draw(canvas)
        for i,x in enumerate(group):
            a=12+(i%cols)*(bw+12); b=12+(i//cols)*(bh+43)
            im=Image.open(root/x['file']).convert('RGB');im.thumbnail((bw,bh),Image.Resampling.LANCZOS)
            canvas.paste(im,(a,b+22))
            d.text((a,b),x['label'][:32],fill='#efd7a7')
        canvas.save(root/f'contact-{viewport}-{start//cap+1:02}.jpg',quality=92,optimize=True)
