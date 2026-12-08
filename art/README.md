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


## Production art pass (branch `art/production-pipeline-49388f6`)
- The live character selector resolves all seven hero portraits through transparent cutout filenames.
- All 21 specialization IDs from `configs/balance/classes.json` now have explicit image mappings and render thumbnails in the specialization selector.
- Four new boss cutouts are mapped by `enemyPortrait()` when the corresponding boss ID/name is encountered.
- Six separated equipment/consumable cutouts are mapped by the existing equipment and potion resolver.
- Eight grouped atlas source crops remain quarantined as grouped images; they are not mislabeled or connected as standalone sprites.
- See `production-catalog.json` for the consolidated asset inventory and readiness states.


## Production art pipeline — 2026-12-08

- `production-catalog.json` is the consolidated source of truth for current art readiness.
- Six new transparent UI frame sprites are isolated and alpha-verified; two are wired into character-path and class-creation cards.
- One new map panel sprite is isolated; the existing event compass node sprite was refreshed and remains wired.
- Three enemy cutouts and one additional caged-heart relic cutout are isolated, visually checked and alpha-verified; they remain prepared until assigned final game entity IDs.
- The 227 staged equipment, consumable and material PNGs are indexed in `item-library-manifest.json`. 161 have exact paths referenced by the runtime art resolver; 66 remain staging-only.
- All 33 UUID-named character/enemy JPG sources have working visual labels in `character-source-manifest.json`; source images are preserved and still need final game IDs and transparent cutouts.
- The 35 named relic PNGs are indexed in `relic-library-manifest.json`; 31 are referenced by the current relic/item art resolver and 4 are not.
- Prepared assets are deliberately not labelled runtime-ready unless a concrete runtime mapping and screen verification exist.
