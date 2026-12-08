# TowerBound — AAA Premium Dark Fantasy art

## Inventory
- 201 prepared art files are indexed: 174 PNG and 27 JPG.
- The Adobe atlas pass contains 59 individually isolated elements: 53 transparent PNG sprites and 6 opaque card illustrations.
- Original Firefly sources and older gameplay art remain preserved and unchanged.

## Segmented sheets
- UI frame atlas: 14 isolated frames, medallions, panels, trims and flourishes.
- Controls atlas: 23 isolated panels, bars, slots, emblems, orbs and utility symbols.
- Map atlas: 10 isolated nodes, panels and road pieces.
- Card art sheet: 6 opaque illustrations mapped to six named base cards.
- Equipment sheet: 6 transparent items — greatsword, warhammer, chest armor, cloak and two potions.
- Three short blades overlap inside the equipment sheet crop boundaries; they remain a grouped source reference.
- Additional lower-row control details that could not be separated cleanly were excluded.

## Runtime
- Selection frames, map node plates and six card illustrations are wired into the active UI.
- Equipment artwork routes through the item/slot resolver; combat healing potion and six status effects use isolated assets.
- Every separated frame/control/map detail has a reusable CSS hook.
- All 59 atlas/equipment files are precached by the service worker.
- Map node image fallback uses an already packaged local emblem if a legacy SVG fails to load.

## Transparency
- UI, map and equipment PNGs were exported from Adobe with background removal and visually inspected.
- Card-scene illustrations remain opaque by design.
- Experimental partial/group crops were excluded rather than shipped as finished single elements.

See [ui-atlas-manifest.json](ui-atlas-manifest.json) for per-file path, dimensions, category, alpha flag and integration status.

Generated-art commercial/license status should be confirmed before commercial release.
