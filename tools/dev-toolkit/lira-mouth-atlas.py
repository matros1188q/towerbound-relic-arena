from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import map_coordinates
from pathlib import Path
import argparse,hashlib
parser=argparse.ArgumentParser();parser.add_argument('--out',default='assets/lira/mouth-rig-v2.webp');parser.add_argument('--preview');parser.add_argument('--transitions',action='store_true');parser.add_argument('--compact',action='store_true');args=parser.parse_args()
if args.compact:
    original=Image.open('assets/lira/mouth-rig-v2.webp').convert('RGBA');assert original.size==(960,304)
    compact=Image.new('RGBA',(480,152))
    for row in range(4):
        for col in range(10):
            tile=original.crop((col*96,row*76,(col+1)*96,(row+1)*76)).resize((48,38),Image.Resampling.LANCZOS)
            compact.paste(tile,(col*48,row*38))
    compact.save(args.out,lossless=True,method=6)
    print('compact atlas',compact.size,Path(args.out).stat().st_size,hashlib.sha256(Path(args.out).read_bytes()).hexdigest());raise SystemExit(0)
SOURCE_SHA={'smirk':'6b3b809be67712df3c20fbd06740d3bd382f0aefb86b3f95c73ff90cc60dada5','laugh':'a454a331eee464beaa895a2d013b33dc62f39a75001448b65a7d30d68c029185','annoyed':'193e78545853ae1880236b79b7bc7a6967c039f6cbded79119ac2515d0456121','flirt':'acd037e441c6984b5faee982c9eace6c664e08f2ec2bc6ff84f48124ec58988d'}
for mood,sha in SOURCE_SHA.items():assert hashlib.sha256(Path('assets/lira',mood+'.jpg').read_bytes()).hexdigest()==sha,'changed original portrait '+mood
# center coordinates align painted mouth seam (not lip center), angle of corners.
PROF={'smirk':(296,254,.30,27,23),'laugh':(286,258,.30,33,27),'annoyed':(314,288,-.06,22,22),'flirt':(323,209,.12,20,22)}
# The eight articulation families retain conservative upper/lower separations;
# O/U round; I/E spread slightly; M/B/P seal. Widths in authored pixels.
POSES={'X':(0,0),'A':(0,0),'B':(1.2,.02),'C':(3.1,.045),'D':(7.2,.055),'E':(4.1,-.15),'F':(2.2,-.22),'G':(.8,.01),'H':(2.4,.03),'I':(1.55,.11)}
if args.transitions:
    pairs=['B'+k for k in 'CDEFGHI']+['DG','GI','CG','CH','HI','DH','EG','EH']
    POSES={pair:tuple((x+y)*.5 for x,y in zip(POSES[pair[0]],POSES[pair[1]])) for pair in pairs}
W,H=96,76
IM={m:np.asarray(Image.open('assets/lira/'+m+'.jpg').convert('RGB')).astype(np.float32) for m in PROF}
def smooth(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def sample(img,x,y):
 return np.stack([map_coordinates(img[:,:,i],[y,x],order=1,mode='nearest',prefilter=False) for i in range(3)],axis=-1)
def rot(x,y,cx,cy,a):
 return cx+np.cos(a)*x-np.sin(a)*y,cy+np.sin(a)*x+np.cos(a)*y
def local(x,y,cx,cy,a):
 return np.cos(a)*(x-cx)+np.sin(a)*(y-cy),-np.sin(a)*(x-cx)+np.cos(a)*(y-cy)
def neutral_donor(m):
 # Closed mouth from the approved, same-character smirk. Retarget exact
 # mouth corners/angle; replace the full old mouth then feather into skin.
 orig=IM[m];cy,cx=np.mgrid[:768,:576];lx,ly=local(cx,cy,*PROF[m][:3])
 sx,sy=(.92,.92) if m=='laugh' else (1.30,1.10)
 dx,dy=rot(lx*sx,ly*sy,*PROF['smirk'][:3]);donor=sample(IM['smirk'],dx,dy)
 rx,ry=(42,33) if m=='laugh' else (31,25)
 d=(lx/rx)**2+(ly/ry)**2;alpha=1-smooth((d-.88)/.30)
 ann=(d>1.04)&(d<1.30);shift=np.median((orig-donor)[ann],axis=0);shift=np.clip(shift,-15,15)
 donor=np.clip(donor+shift,0,255)
 return orig*(1-alpha[...,None])+donor*alpha[...,None]
NEUTRAL=dict(IM)
NEUTRAL['laugh']=neutral_donor('laugh')
def close_flirt():
 # This original portrait already contains a narrow authored tooth opening
 # at local y=-4..-2. Close that opening with its *own* upper/lower texture,
 # retaining its distinct pouting shape rather than importing a smile.
 orig=IM['flirt'];cy,cx=np.mgrid[:768,:576];lx,ly=local(cx,cy,*PROF['flirt'][:3])
 t=smooth(1-((lx-4)/22)**2)
 seam=-2.0
 upper=3.6*t*(1-smooth(np.maximum(seam-ly,0)/18))
 lower=3.0*t*(1-smooth(np.maximum(ly-seam,0)/18))
 ly2=np.where(ly<=seam,ly-upper,ly+lower)
 dx,dy=rot(lx,ly2,*PROF['flirt'][:3])
 return sample(orig,dx,dy)
NEUTRAL['flirt']=close_flirt()
def cavity(x,y,ap):
 # Only authentic dark oral-cavity texture from the original painted laugh.
 # Choose the central deep region, excluding bright teeth and lipstick.
 xx=289+np.clip(x/25,-1,1)*5.5
 yy=259+np.clip(y,-1,1)*2.3
 oral=sample(IM['laugh'],xx,yy)
 # Defensive rejection of any tooth/highlight pixel: scale bright samples
 # toward their own original hue instead of introducing a white strip.
 lum=oral.mean(axis=-1)
 return oral*np.minimum(1,30/np.maximum(lum,1))[...,None]
def frame(m,shape):
 cx,cy,a,rw,rh=PROF[m]; xx,yy=np.meshgrid(np.arange(W)+round(cx-W/2),np.arange(H)+round(cy-H/2))
 X,Y=local(xx,yy,cx,cy,a); orig=IM[m]; base=NEUTRAL[m]
 ap,width=POSES[shape]
 # open mouth shape around a slightly curved actual seam; corner taper.
 # Laugh donor closed texture already has a narrower authored smile.
 if m=='laugh':rw=29
 # Slight expression differences, but conservative visible articulation.
 if m=='annoyed':ap*=.9
 if m=='flirt':ap*=.78
 if m=='laugh':ap*=1.1
 # Roundness/width moves mapped mouth corners and tapers into skin.
 warp=smooth(1-(X/(rw+11))**2)*smooth(1-(Y/(rh+5))**2)
 X2=X/(1+width*warp)
 taper=np.clip(1-(X2/rw)**2,0,1)**1.55
 # manually calibrated seam curve, measured from each original painted mouth.
 seam={'smirk':-.6,'laugh':-.5,'annoyed':.1,'flirt':-2.0}[m]
 seam=seam+0.9*(np.clip(X2/rw,-1,1)**2)
 gap=ap*taper
 upper=seam-gap*.34;lower=seam+gap*.66
 # Fixed thickness lips move almost rigidly near seam, decaying smoothly at
 # patch boundary. Lower jaw/nearby skin follows more softly than lipstick.
 upperFall=1-smooth(np.maximum(upper-Y,0)/(rh*.8))
 lowerFall=1-smooth(np.maximum(Y-lower,0)/(rh*.85))
 Y2=np.where(Y<=upper,Y+(gap*.34)*upperFall,Y-(gap*.66)*lowerFall)
 Xout,Yout=rot(X2,Y2,cx,cy,a)
 warped=sample(base,Xout,Yout)
 if ap>0:
  # Opening is bounded by actual upper/lower lip seams. Keep authentic dark
  # texture and allow original small teeth only in flirt's original lip line,
  # never synthesize or stretch a white band.
  inside=(Y>upper)&(Y<lower)&(gap>.35)
  blend=np.where(inside,smooth(np.minimum(Y-upper,lower-Y)/.85),0)
  interior=cavity(X2,(Y-seam)/np.maximum(gap,.1),gap)
  warped=warped*(1-blend[...,None])+interior*blend[...,None]
 # transparent feather around patch; full alpha over actual lips and corners.
 d=(X/(rw+14))**2+(Y/(rh+9))**2
 alpha=1-smooth((d-.53)/.47)
 if m=='laugh':
  # Neutral donor fully covers the old cavity; keep the feather outside it.
  rr,hh=(42,33)
  d0=(X/rr)**2+(Y/hh)**2;alpha=np.maximum(alpha,1-smooth((d0-.88)/.30))
 out=np.dstack([np.rint(np.clip(warped,0,255)).astype('uint8'),np.rint(alpha*255).astype('uint8')])
 return Image.fromarray(out,'RGBA'),(round(cx-W/2),round(cy-H/2))
# 4 moods x 9 actual mouth poses. No new character art; only sampled textures.
moods=list(PROF);shapes=list(POSES)
atlas=Image.new('RGBA',(W*len(shapes),H*len(moods)),(0,0,0,0))
preview=Image.new('RGB',(len(shapes)*240,len(moods)*188),'#111111');label=ImageDraw.Draw(preview)
for row,m in enumerate(moods):
 for col,sh in enumerate(shapes):
  fr,xy=frame(m,sh);atlas.paste(fr,(col*W,row*H))
  ori=Image.open('assets/lira/'+m+'.jpg').convert('RGBA');ori.alpha_composite(fr,xy)
  crop=ori.crop((xy[0],xy[1],xy[0]+W,xy[1]+H)).convert('RGB').resize((240,188),Image.Resampling.NEAREST)
  preview.paste(crop,(col*240,row*188));label.text((col*240+5,row*188+5),m+' '+sh,fill='white')
Path(args.out).parent.mkdir(parents=True,exist_ok=True);atlas.save(args.out,lossless=True,method=6)
if args.preview:preview.save(args.preview)
print('atlas',atlas.size,Path(args.out).stat().st_size,hashlib.sha256(Path(args.out).read_bytes()).hexdigest())
