"""Exact atlas source reconstruction and native screenshot comparison."""
from pathlib import Path
from PIL import Image
import hashlib,json,sys
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/"assets/atlases/combat-status.json").read_text())
texture=Image.open(root/"assets/atlases"/manifest["meta"]["image"]).convert("RGBA")
assert texture.size==(manifest["meta"]["size"]["w"],manifest["meta"]["size"]["h"])
for name,item in manifest["frames"].items():
 source=root/item["source"]
 assert hashlib.sha256(source.read_bytes()).hexdigest()==item["sha256"]
 image=Image.open(source).convert("RGBA")
 r=item["frame"];x,y,w,h=[r[k] for k in ("x","y","w","h")]
 assert not item["rotated"] and not item["trimmed"]
 assert texture.crop((x,y,x+w,y+h)).tobytes()==image.tobytes(),name
 # All 2px extrusion strips and corners replicate the original edge RGBA.
 for dy in range(-2,h+2):
  for dx in range(-2,w+2):
   if 0<=dx<w and 0<=dy<h:continue
   assert texture.getpixel((x+dx,y+dy))==image.getpixel((min(w-1,max(0,dx)),min(h-1,max(0,dy)))),name
print("PASS exact source RGBA + extrude for both combat sprites")
if len(sys.argv)>1:
 atlas_path,original_path=map(Path,sys.argv[1:]);a=Image.open(atlas_path).convert("RGB");b=Image.open(original_path).convert("RGB")
 assert a.size==b.size
 diffs=[abs(x-y) for x,y in zip(a.tobytes(),b.tobytes())]
 mae=sum(diffs)/len(diffs);maximum=max(diffs);p95=sorted(diffs)[int(len(diffs)*.95)]
 print(json.dumps({"screenshot":atlas_path.name,"size":a.size,"meanAbsoluteChannelDifference":mae,"maxChannelDifference":maximum,"p95ChannelDifference":p95}))
 # Rasterization varies between native background/crop sampling and img,
 # so do not claim RGB screenshot identity. Reject missing or misaligned art.
 assert mae<=2.5 and p95<=16,"native rendered pixel difference too large"
