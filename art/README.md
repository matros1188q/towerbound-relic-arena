# TowerBound — AAA Premium Dark Fantasy art

Status: active atlas preparation and runtime integration.

## Inventory
- 52 original Firefly source generations remain preserved under `art/source/`.
- The art inventory contains 190 prepared asset files (163 PNG and 27 JPG).
- The atlas pass contains 48 individually catalogued files: 42 transparent PNG sprites and 6 opaque card illustrations.
- Original source images in Adobe and `art/source/` are unchanged.

## Segmented sheets
- UI frame atlas: 8 isolated frames, medallions and panels.
- Controls atlas: 21 isolated panels, bars, slots, emblems and orbs.
- Map atlas: 7 isolated nodes and panels.
- Card-art sheet: 6 separate opaque illustrations, mapped to six specific base cards.
- Equipment sheet: 6 isolated transparent items — greatsword, warhammer, chest armor, cloak and two potions.
- Three short blades overlap within the equipment sheet crop bounds; they remain a source reference rather than being presented as three clean standalone cutouts.

## Runtime integration
- Isolated frames are used by class and specialization selection cards.
- Map node plates and the expedition-book panel use the new isolated map artwork.
- Six card illustrations are mapped to six named base cards; all other card mappings are unchanged.
- Equipment armor, cloak, warhammer and greatsword paths use the new equipment cutouts.
- The battle healing potion and healing-potion item art use the new red flask; the green flask is included as a reusable asset.
- Six status effects use the prepared status icon PNGs.
- All 48 atlas/equipment files are included in the service-worker shell cache for offline use.
- Reusable CSS classes expose the remaining standalone control, map and equipment sprites.

## Transparency and quality
- PNG UI, map and equipment sprites were exported from Adobe with background removal and visually inspected.
- The six card illustrations remain opaque by design; no destructive background removal was applied.
- Grouped or partial crops were excluded from the release manifest and runtime.
- See [ui-atlas-manifest.json](ui-atlas-manifest.json) for source, dimensions, category, alpha and runtime status.

Generated-art commercial/license status should be confirmed before commercial release.
