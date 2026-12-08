# TowerBound — Canva asset extraction inventory

- Created: 2026-12-08
- Source branch: `main` at `94ca455a5ff20e1a311b6d89a72512e5d8e2ef48`
- Inventory branch: `canva-assets-inventory-2026-12-08`
- Scope: metadata-only shortlist; **no original media files have been exported or added**
- Canva designs:
  - Art Atlas — `DAHdF-NNeTQ`
  - UI Concept — `DAHdFnAvki0`
  - mobile game UI — `DAHdFg934ZM`
  - Relic Arena mobile UI screen pack — `DAHdFjgg5BI`

## Findings

- 439 unique embedded media IDs found across the four designs.
- Metadata was successfully retrieved for 400 IDs in the inspection pass; 39 remain unresolved.
- Current repository tree contains 2,184 image files under `assets/` and `art-inbox/` (counted from the main tree at the source SHA).
- Existing `art-inbox` image counts include: equipment 142, consumables 29, materials 56, characters 33, synergies 15, skills 6, community 6.
- Existing equipment/material catalogs make Canva weapon, armor, shield and crystal images likely overlap candidates. Do not import those categories without visual/hash comparison.
- Canva connector exposes asset metadata and watermarked thumbnails, but no original-file export/download action. All candidates below therefore remain **requires export**.

## Priority A — frames and UI decoration

| Canva media ID | Original dimensions | Tags / observed role | Intended game use | Status |
|---|---:|---|---|---|
| `MAHdF9aorKc` | 777×922 | ornate filigree frame | Relic / item portrait frame | requires export + visual review |
| `MAHdF3rtXOU` | 758×922 | baroque decorative frame | Alternate rarity frame; compare with above | requires export + duplicate check |
| `MAHdF0x4Z3o` | 797×158 | rough textured frame | Wide inventory / shop panel trim | requires export + visual review |
| `MAHdFxv6kog` | 758×118 | geometric border | Thin panel or section divider | requires export + visual review |
| `MAHdF5ZbSvc` | 359×217 | antique wood board/frame | Shop category plaque / section header | requires export + visual review |
| `MAHdFxCDI10` | 339×178 | medieval border frame | Item card / equipment panel | requires export + visual review |
| `MAHdF7wZqh0` | 379×158 | antique blank decorative frame | Wide label / panel heading | requires export + visual review |
| `MAHdF0McyLI` | 200×80 | empty wooden sign | Button / tab background (no embedded text) | requires export + visual review |
| `MAHdF4jisQM` | 200×80 | empty blackboard / wooden sign | Alternate button / tab background | requires export + duplicate check |
| `MAHdF0kjgMQ` | 160×236 | medieval blank frame | Narrow item slot / vertical card | requires export + visual review |
| `MAHdFzo_Zic` | 160×236 | antique bordered frame | Compare against previous vertical frame | requires export + duplicate check |
| `MAHdF3RHJhU` | 140×236 | blank decorative vertical frame | Alternate portrait / relic frame | requires export + visual review |
| `MAHdF6svE4I` | 161×236 | blank antique frame | Alternate portrait / relic frame | requires export + duplicate check |
| `MAHdFsxX0HA` | 896×314 | wide empty wooden board | Inventory / shop section panel | requires export + visual review |
| `MAHdFr5yeJE` | 778×197 | gold/metal/wood blank board | Premium shop / reward panel | requires export + visual review |
| `MAHdFvBIPRk` | 100×99 | baroque ornamental flourish | Panel corner / decorative accent | requires export + alpha review |
| `MAHdFuvnT0U` | 100×138 | filigree corner ornament | Panel corner / frame detail | requires export + alpha review |
| `MAHdFr0VvZE` | 996×471 | blank antique book / parchment | Quest, lore, codex or item-description surface | requires export + visual review |

## Priority B — environments and backgrounds

| Canva media ID | Original dimensions | Tags / observed role | Intended game use | Status |
|---|---:|---|---|---|
| `MAHdFqi0iMc` | 1672×941 | dark medieval castle landscape | Tower / dungeon background candidate | requires export + visual comparison |
| `MAHdFqLXyPs` | 1672×941 | medieval door | Dungeon entrance / event background | requires export + visual comparison |
| `MAHdFzJC-lc` | 1672×941 | antique wooden/metal door texture | Tower door / location background | requires export + visual comparison |
| `MAHdFzoMLHk` | 1672×941 | dark abstract texture | Dark UI backdrop / modal background | requires export + visual comparison |
| `MAHdFq2m52o` | 118×101 | medieval castle / tower icon | Map node / location marker (only if style matches) | requires export + visual review |

## Priority C — conditional item-icon candidates

The repository already has 142 equipment images and 56 material images in art-inbox. These must not be added until the second window's existing-art sorting is complete and a visual/perceptual duplicate check is possible.

| Canva media ID | Original dimensions | Tags | Potential use | Status |
|---|---:|---|---|---|
| `MAHdFrTxgi0` | 180×158 | treasure chest, gold, jewelry | Chest / reward icon | requires export + duplicate check |
| `MAHdFkCN-3E` | 138×180 | crystal, gem, mineral | Upgrade material icon | likely overlap; hold |
| `MAHdFvVm6AE` | 119×200 | crystal, jewel, gold | Rare gem / material | likely overlap; hold |
| `MAHdFteRQ9U` | 178×180 | stone, treasure, mineral | Ore / crafting material | likely overlap; hold |
| `MAHdFsdWm-A` | 197×180 | gem, crystal, diamond | Rare gem / crafting material | likely overlap; hold |

## Explicitly excluded from first import

- Canva sword, shield and helmet badges: the repository already has a substantial equipment-art catalog. Revisit only if a specific missing slot or visual gap is confirmed.
- Whole-screen composites: do not use as individual UI sprites. Extract only their underlying reusable elements.
- Any thumbnail preview: Canva preview URLs are watermarked and low resolution; never ship them in the game.

## Export and validation procedure

1. Export the original asset from Canva as PNG (preserve transparency where present); do not use the thumbnail URL.
2. Record the exported filename, exact pixel dimensions, alpha-channel presence and source media ID.
3. Compare against current `assets/` and `art-inbox/` visually and with a perceptual hash. A different Canva media ID does not prove the image is unique.
4. Reject assets with baked-in text, visible watermarks, unwanted backgrounds, poor edge quality or incompatible art direction.
5. Keep accepted files in a separate staging directory, e.g. `art-inbox/11-canva-candidates/`, with a manifest. Do not merge into `main` until reviewed.
6. Do not change gameplay, balance, authentication, cloud saves or existing asset mappings as part of this extraction.

## Current status

**No Canva originals have been extracted. No production files have been changed. No changes have been made to main.** This branch contains only this inventory document so the Canva batch remains isolated from the parallel art-sorting work.
