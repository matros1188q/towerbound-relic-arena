#!/usr/bin/env python3
"""Validate Towerbound character source art and cutout-rig manifests (stdlib only)."""
from __future__ import annotations
import argparse, json, struct, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ("heroes", "enemies", "bosses")
REQUIRED_CLIPS = {"idle", "attack", "hit"}

def load_json(path):
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)

def png_info(path):
    with path.open("rb") as f:
        header = f.read(26)
    if len(header) < 26 or header[:8] != b"\x89PNG\r\n\x1a\n" or header[12:16] != b"IHDR":
        raise ValueError("not a valid PNG/IHDR")
    width, height, depth, color_type = struct.unpack(">IIBB", header[16:26])
    return width, height, depth, color_type

def jpeg_info(path):
    data = path.read_bytes()
    if len(data) < 4 or data[:2] != b"\xff\xd8":
        raise ValueError("not a valid JPEG/SOI")
    sof_markers = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}
    i = 2
    while i < len(data):
        if data[i] != 0xFF:
            i += 1
            continue
        while i < len(data) and data[i] == 0xFF:
            i += 1
        if i >= len(data):
            break
        marker = data[i]
        i += 1
        if marker in {0xD8, 0xD9, 0x01} or 0xD0 <= marker <= 0xD7:
            continue
        if i + 2 > len(data):
            break
        segment_length = struct.unpack(">H", data[i:i+2])[0]
        if segment_length < 2 or i + segment_length > len(data):
            break
        if marker in sof_markers and segment_length >= 7:
            height, width = struct.unpack(">HH", data[i+3:i+7])
            return width, height
        i += segment_length
    raise ValueError("JPEG has no supported start-of-frame marker")

def validate_rig(path, expected_id, expected_image, errors):
    rig = load_json(path)
    if rig.get("schema_version") != 1: errors.append(f"{path}: schema_version must be 1")
    if rig.get("character_id") != expected_id: errors.append(f"{path}: character_id mismatch")
    if rig.get("source_image") != expected_image: errors.append(f"{path}: source_image mismatch")
    canvas = rig.get("canvas", {})
    if not all(isinstance(canvas.get(k), int) and canvas[k] > 0 for k in ("width", "height")):
        errors.append(f"{path}: canvas width/height must be positive integers")
    parts = rig.get("parts", [])
    if not isinstance(parts, list) or not parts: errors.append(f"{path}: parts must be a non-empty array"); parts=[]
    part_ids=set()
    for part in parts:
        pid=part.get("id")
        if not isinstance(pid,str) or not pid: errors.append(f"{path}: part with missing id"); continue
        if pid in part_ids: errors.append(f"{path}: duplicate part id {pid}")
        part_ids.add(pid)
        pivot=part.get("pivot")
        if not isinstance(pivot,list) or len(pivot)!=2 or any(not isinstance(v,(int,float)) or not 0<=v<=1 for v in pivot):
            errors.append(f"{path}: part {pid} pivot must be normalized [x,y]")
        parent=part.get("parent")
        if parent is not None and parent not in {p.get("id") for p in parts}:
            errors.append(f"{path}: part {pid} references missing parent {parent}")
        image=part.get("image")
        if not isinstance(image,str) or not image.startswith("assets/characters/rigs/") or not image.endswith(".png"):
            errors.append(f"{path}: part {pid} image must be under assets/characters/rigs/")
        elif not (ROOT/image).is_file(): errors.append(f"{path}: missing part image {image}")
        if not isinstance(part.get("z_index"),int): errors.append(f"{path}: part {pid} z_index must be integer")
    if rig.get("root") not in part_ids: errors.append(f"{path}: root must reference an existing part")
    # Parent graph must be acyclic.
    parents={p.get("id"):p.get("parent") for p in parts if isinstance(p,dict)}
    for start in parents:
        seen=set(); node=start
        while node is not None and node in parents:
            if node in seen: errors.append(f"{path}: parent cycle involving {node}"); break
            seen.add(node); node=parents[node]
    clips=rig.get("clips", [])
    clip_ids=set()
    if not isinstance(clips,list): errors.append(f"{path}: clips must be an array"); clips=[]
    for clip in clips:
        cid=clip.get("id")
        if cid in clip_ids: errors.append(f"{path}: duplicate clip id {cid}")
        clip_ids.add(cid)
        duration=clip.get("duration_ms",0)
        for track in clip.get("tracks",[]):
            if track.get("part") not in part_ids: errors.append(f"{path}: clip {cid} targets unknown part {track.get('part')}")
            frames=track.get("keyframes",[])
            if len(frames)<2: errors.append(f"{path}: clip {cid} track {track.get('part')} needs >=2 keyframes")
            last=-1
            for frame in frames:
                at=frame.get("at_ms",-1)
                if not isinstance(at,int) or at<0 or at>duration or at<last: errors.append(f"{path}: clip {cid} has invalid keyframe time {at}")
                last=at
        for event in clip.get("events",[]):
            at=event.get("at_ms",-1)
            if not isinstance(at,int) or at<0 or at>duration: errors.append(f"{path}: clip {cid} event {event.get('id')} outside duration")
    if clips and not REQUIRED_CLIPS.issubset(clip_ids):
        errors.append(f"{path}: missing required clips {sorted(REQUIRED_CLIPS-clip_ids)}")
    return {"parts":len(parts),"clips":len(clips),"clip_ids":sorted(clip_ids)}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--strict",action="store_true",help="fail if any roster character has no rig manifest yet")
    parser.add_argument("--report",default="artifacts/character-rig-qa.json")
    args=parser.parse_args()
    errors=[]; roster=[]; pending=[]; completed=[]
    for category in CATEGORIES:
        manifest_path=ROOT/"assets"/"characters"/category/"manifest.json"
        if not manifest_path.is_file(): errors.append(f"missing manifest: {manifest_path}"); continue
        manifest=load_json(manifest_path)
        for asset in manifest.get("assets",[]):
            aid=asset.get("exact_asset_id"); rel=asset.get("relative_path")
            if not aid or not rel: errors.append(f"{manifest_path}: asset missing exact_asset_id/relative_path"); continue
            image=ROOT/rel
            if not image.is_file(): errors.append(f"{aid}: missing source image {rel}")
            else:
                try:
                    image_format = str(asset.get("image_format") or image.suffix.lstrip(".")).lower()
                    if image_format in ("jpg", "jpeg"):
                        w, h = jpeg_info(image)
                        if asset.get("width") is not None and w != asset.get("width"):
                            errors.append(f"{aid}: manifest width mismatch, actual {w}")
                        if asset.get("height") is not None and h != asset.get("height"):
                            errors.append(f"{aid}: manifest height mismatch, actual {h}")
                    else:
                        w, h, depth, color = png_info(image)
                        if w != asset.get("width") or h != asset.get("height"):
                            errors.append(f"{aid}: manifest size mismatch, actual {w}x{h}")
                        if color not in (4, 6):
                            errors.append(f"{aid}: source PNG has no alpha channel (color type {color})")
                except Exception as exc:
                    errors.append(f"{aid}: {exc}")
            rig_path=ROOT/"assets"/"characters"/"rigs"/category/(aid.split(".",1)[1]+".rig.json")
            row={"id":aid,"category":category,"source_image":rel,"rig_manifest":str(rig_path.relative_to(ROOT))}
            roster.append(row)
            if rig_path.is_file():
                try: row["rig"]=validate_rig(rig_path,aid,rel,errors); completed.append(aid)
                except Exception as exc: errors.append(f"{rig_path}: {exc}")
            else: pending.append(aid)
    # Class blueprints are authoring specifications, not approved animation rigs.
    class_manifest_path=ROOT/"assets/characters/heroes/manifest.json"
    blueprint_path=ROOT/"assets/characters/rigs/class-rig-blueprints.json"
    if class_manifest_path.is_file() and blueprint_path.is_file():
        class_manifest=load_json(class_manifest_path)
        blueprints=load_json(blueprint_path)
        playable={a.get("id"):a for a in class_manifest.get("assets",[]) if a.get("id")}
        defined=blueprints.get("heroes",{})
        if set(playable) != set(defined):
            errors.append(f"class rig blueprints must cover exactly the playable roster: missing={sorted(set(playable)-set(defined))}, extra={sorted(set(defined)-set(playable))}")
        for class_id, asset in playable.items():
            blueprint=defined.get(class_id)
            if not isinstance(blueprint,dict):
                continue
            if blueprint.get("character_id") != asset.get("exact_asset_id"):
                errors.append(f"class blueprint {class_id}: character_id does not match hero manifest")
            if blueprint.get("source_image") != asset.get("relative_path"):
                errors.append(f"class blueprint {class_id}: source_image does not match hero manifest")
            elif not (ROOT/blueprint["source_image"]).is_file():
                errors.append(f"class blueprint {class_id}: source image is missing")
            parts=blueprint.get("parts",[])
            if not isinstance(parts,list) or not parts:
                errors.append(f"class blueprint {class_id}: parts must be a non-empty array")
                parts=[]
            part_ids={p.get("id") for p in parts if isinstance(p,dict) and p.get("id")}
            for part in parts:
                if not isinstance(part,dict) or not part.get("id"):
                    errors.append(f"class blueprint {class_id}: part entry is missing id")
                    continue
                parent=part.get("parent")
                if parent is not None and parent not in part_ids:
                    errors.append(f"class blueprint {class_id}: part {part['id']} references missing parent {parent}")
                pivot=part.get("pivot")
                if pivot != "measure-from-source" and not (
                    isinstance(pivot,list) and len(pivot)==2
                    and all(isinstance(v,(int,float)) and 0<=v<=1 for v in pivot)
                ):
                    errors.append(f"class blueprint {class_id}: part {part['id']} pivot must be measured later or normalized [x,y]")
                if not isinstance(part.get("z_index"),int):
                    errors.append(f"class blueprint {class_id}: part {part['id']} z_index must be integer")
            required_blueprint_clips={"idle","attack","hit","death","victory"}
            clips=blueprint.get("clips",{})
            if not isinstance(clips,dict) or not required_blueprint_clips.issubset(clips):
                available=set(clips) if isinstance(clips,dict) else set()
                errors.append(f"class blueprint {class_id}: missing motion specs {sorted(required_blueprint_clips-available)}")
            else:
                for clip_id,spec in clips.items():
                    if not isinstance(spec,dict) or not isinstance(spec.get("duration_ms"),int) or spec["duration_ms"]<=0:
                        errors.append(f"class blueprint {class_id}: clip {clip_id} needs positive duration_ms")
                    events=spec.get("events",[])
                    if not isinstance(events,list):
                        errors.append(f"class blueprint {class_id}: clip {clip_id} events must be an array")
                    else:
                        for event in events:
                            if not isinstance(event,list) or len(event)!=2 or not isinstance(event[1],int) or event[1]<0 or event[1]>spec.get("duration_ms",0):
                                errors.append(f"class blueprint {class_id}: clip {clip_id} has invalid event {event}")
            if not isinstance(blueprint.get("visual_identity"),str) or not blueprint.get("visual_identity","").strip():
                errors.append(f"class blueprint {class_id}: visual_identity description is required")
        if blueprints.get("status") != "not-animation-ready-until-reviewed-transparent-layers-and-occlusion-patches-exist":
            errors.append("class rig blueprints must remain explicitly unapproved until visual layer QA passes")
    else:
        errors.append("missing playable hero manifest or class rig blueprints")

    report={"schema_version":1,"roster_count":len(roster),"source_art_valid":len(roster)-len(errors),"rigged_count":len(completed),"pending_rigs":pending,"errors":errors,"roster":roster}
    out=ROOT/args.report
    out.parent.mkdir(parents=True,exist_ok=True); out.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:report[k] for k in ("roster_count","rigged_count","pending_rigs","errors")},indent=2))
    if errors or (args.strict and pending): return 1
    return 0

if __name__=="__main__": sys.exit(main())
