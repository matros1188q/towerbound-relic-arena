# TowerBound — AAA Premium Dark Fantasy art

Status: active staging and partial runtime integration.

## Inventory
- 52 original Firefly source generations are preserved under `art/source/`.
- The original art drop contained 142 prepared asset files; the atlas pass adds 42 individually catalogued assets (36 transparent PNG sprites and 6 opaque JPG card illustrations).
- Original Firefly source files remain unchanged.

## Atlas pass
- UI frame atlas: 8 standalone transparent elements.
- Controls atlas: 21 standalone transparent panels, buttons, slot plates, orbs and crests.
- Map atlas: 7 standalone transparent nodes and panels.
- Card-art sheet: 6 separate opaque illustrations.
- Full per-file paths, dimensions and alpha/readiness flags: [ui-atlas-manifest.json](ui-atlas-manifest.json).

## Runtime integration
- New UI atlas stylesheet is loaded after the existing UI styles.
- Map node variants and class/specialization selection frames now use the new isolated art.
- Six card illustrations are mapped to six named base cards; the rest of the existing card-art mapping is unchanged.
- All 42 new files are included in the service-worker shell cache for offline use.
- Remaining control sprites are exposed through reusable atlas CSS classes and can be assigned to individual controls without using mixed atlas crops.

## Transparency and quality
- PNG UI/map sprites were cut out in Adobe and visually inspected on contrasting previews.
- Card illustrations remain opaque by design; no background removal was applied to pictorial scenes.
- Grouped or partial trial crops were excluded from the release manifest and runtime.
- Original Firefly files and previously shipped assets are not modified.

## Release note
Generated-art commercial/license status should be confirmed before commercial release.
