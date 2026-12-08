# TowerBound — AAA Premium Dark Fantasy art staging

Status: staging only; no runtime/game code changed.

## Inventory
- 52 original Firefly source generations preserved under `art/source/`.
- 142 files in `art/assets/`: 121 PNG and 21 JPG.
- The authoritative per-file inventory and readiness labels are in [catalog.json](catalog.json).

## Prepared content
- Seven class hero portraits and four boss cutouts.
- Eighteen specialization illustrations across six classes (Dragonkin remains a separate source/branch-art set and is not counted among the eighteen).
- Status icons, class emblems, one relic, selected equipment and potion cutouts.
- UI panels, slot frames, map panels and map component references extracted from three atlases.

## Important readiness rules
- `prepared-art-needs-game-slot-mapping-and-responsive-qa`: image has been isolated or prepared, but is not yet connected to the game.
- `reference-only-needs-segmentation`: crop still contains adjacent pieces or grouped elements; do not use as a standalone sprite.
- Cropped card illustrations are references only until borders and neighboring art are removed cleanly.

## Integration and release
No runtime files have been changed. Next work is to map assets to existing game slots, verify dimensions/alpha at target UI sizes, then integrate behind a reversible asset mapping. Confirm generated-art commercial/license status before release.
