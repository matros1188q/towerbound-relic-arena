"""Use packer geometry but preserve every original RGBA byte with 2px extrusion.

Packer output may alter transparent RGB: verify and rebuild the emitted texture
from the exact originals. The committed atlas must reconstruct full source RGBA
including hidden color under zero alpha. Original art stays in place.
"""
from pathlib import Path
import hashlib, json, sys
from PIL import Image

temp, root = map(Path,sys.argv[1:]); raw=json.loads((temp/"combat-status.json").read_text())
size=raw["meta"]["size"]; aw,ah=size["w"],size["h"]
assert aw<=256 and ah<=131
texture=Image.new("RGBA",(aw,ah)); frames={}
packed=Image.open(temp/"combat-status.png").convert("RGBA"); mismatch=[]
for filename,item in sorted(raw["frames"].items()):
    srcpath=root/"art/assets"/filename
    src=Image.open(srcpath).convert("RGBA")
    rect=item["frame"]; x,y,w,h=[rect[k] for k in ("x","y","w","h")]
    assert not item["rotated"] and not item["trimmed"] and src.size==(w,h)
    assert x>=2 and y>=2 and x+w+2<=aw and y+h+2<=ah
    if packed.crop((x,y,x+w,y+h)).tobytes()!=src.tobytes(): mismatch.append(filename)
    # No alpha-composition: straight RGBA including invisible RGB.
    texture.paste(src,(x,y))
    for j in (1,2):
        texture.paste(src.crop((0,0,1,h)),(x-j,y))
        texture.paste(src.crop((w-1,0,w,h)),(x+w+j-1,y))
    for j in (1,2):
        texture.paste(texture.crop((x-2,y,x+w+2,y+1)),(x-2,y-j))
        texture.paste(texture.crop((x-2,y+h-1,x+w+2,y+h)),(x-2,y+h+j-1))
    frames[filename]={**item,"source":"art/assets/"+filename,"sha256":hashlib.sha256(srcpath.read_bytes()).hexdigest()}
    for other in frames.values():
        if other["source"]=="art/assets/"+filename: continue
        r=other["frame"]; a,b,c,d=r["x"],r["y"],r["w"],r["h"]
        assert x+w+4<=a or a+c+4<=x or y+h+4<=b or b+d+4<=y, "extruded rect overlap"
out=root/"assets/atlases"; out.mkdir(parents=True,exist_ok=True)
path=out/"combat-status.webp"
candidate=temp/"exact.webp"
texture.save(candidate,lossless=True,exact=True,method=6,quality=100)
verified=Image.open(candidate).convert("RGBA")
assert verified.tobytes()==texture.tobytes(), "WebP encoder did not preserve exact RGBA"
for name,item in frames.items():
    source=Image.open(root/item["source"]).convert("RGBA")
    r=item["frame"]; x,y,w,h=[r[k] for k in ("x","y","w","h")]
    assert verified.crop((x,y,x+w,y+h)).tobytes()==source.tobytes(),name
old=sum((root/i["source"]).stat().st_size for i in frames.values())
new=candidate.stat().st_size
assert new<old, f"Packing lost byte benefit: {new} >= {old}"
manifest={"frames":frames,"meta":{**raw["meta"],"image":path.name,"padding":2,"extrude":2,"rotation":False,"trim":False,"encoder":"Pillow lossless WebP exact RGBA","sourceBytes":old,"textureBytes":new}}
# CSS positions the native image inside the original object-fit:contain
# aperture; no transformed compositor surface or SVG resampler difference.
css=["/* GENERATED: scripts/build-combat-status-atlas.cjs; exact RGBA source rects. */",
"#tbRpg span.new-enemy-status-icon.tb-status-atlas{position:relative;display:inline-block;vertical-align:middle;flex:none;pointer-events:none}",
"#tbRpg .tb-status-atlas-crop{position:absolute;overflow:hidden;pointer-events:none}",
"#tbRpg .tb-status-atlas-crop>img{position:absolute!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;display:block!important;object-fit:fill!important;pointer-events:none!important;margin:0!important;padding:0!important;border:0!important}"]
for name,item in frames.items():
    r=item["frame"];x,y,w,h=[r[k] for k in ("x","y","w","h")];key=name.removeprefix("status-").removesuffix(".png")
    width=100*min(1,w/h);height=100*min(1,h/w)
    css.append(f"#tbRpg .tb-status-atlas-{key} .tb-status-atlas-crop{{width:{width:.10f}%;height:{height:.10f}%;left:{(100-width)/2:.10f}%;top:{(100-height)/2:.10f}%}}")
    css.append(f"#tbRpg .tb-status-atlas-{key} .tb-status-atlas-crop>img{{width:{aw/w*100:.10f}%!important;height:{ah/h*100:.10f}%!important;left:{-x/w*100:.10f}%;top:{-y/h*100:.10f}%}}")
# Runtime uses only the explicitly measured compatible two sprites in this group.
ui=(root/"rpg-rework-ui.js").read_text()
assert 'const atlasIcon=({poison:"poison",bleed:"bleed"})[key];' in ui
path.write_bytes(candidate.read_bytes())
(out/"combat-status.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
(root/"combat-status-atlas.css").write_text("\n".join(css)+"\n")
print(json.dumps({"sprites":len(frames),"sourceBytes":old,"textureBytes":new,"textureRGBA":aw*ah*4,"sourceRGBA":sum(i["sourceSize"]["w"]*i["sourceSize"]["h"]*4 for i in frames.values()),"packerPixelMismatch":mismatch,"exactOutput":True}))
