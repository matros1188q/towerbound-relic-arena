# TowerBound — AAA Premium Dark Fantasy Art Overhaul

Status: production specification / isolated branch
Base: main @ b00efe78decd8dc06cb1de712fc320e5e02d6a60
Scope: replace the complete visual layer; preserve gameplay and persistence.

## Art direction

A grounded, high-end dark-fantasy RPG presentation: monumental gothic architecture, weathered black iron, carved obsidian, aged parchment, deep charcoal stone, restrained antique gold, ember red and cold spectral teal. Cinematic chiaroscuro, volumetric light, tactile materials, intricate but legible silhouettes, painterly realism with consistent rendering and camera language.

Avoid: mobile-game neon gradients, generic purple glass panels, flat vector icons, emoji, pixel art, cartoon proportions, random mixed art styles, noisy micro-detail behind text, baked-in lettering, watermarks, logos, UI text inside generated artwork.

## Non-negotiable compatibility contract

- Do not change combat formulas, card effects, statuses, turn order, enemy AI, rewards, class/build rules, floor generation, economy, inventory semantics, equipment rules, quests, social actions or progression.
- Do not change Supabase, auth, local/cloud save schemas, sync triggers, account identifiers or data migrations.
- Preserve DOM IDs, data-action/data-tab/data-* attributes, event delegation, form names, public JS APIs and all existing action handlers.
- Do not remove old files until repository-wide references and runtime usage are proven absent.
- All new visual resources must be registered in explicit manifests with stable IDs, intended screen/slot, dimensions, format, transparency, source/provenance and license.
- Keep item art on transparent backgrounds and render with contain; use cover only for scene backgrounds.
- Every screen must retain readable Russian text, safe-area behavior and narrow-iPhone layout.

## Global visual system

Palette:
- void: #090A0C
- obsidian: #111316
- raised stone: #1A1D20
- iron edge: #34383A
- aged parchment: #D7C8A6
- antique gold: #B99558
- ember: #9B463B
- spectral teal: #5D9290
- muted text: #9B9A91
Typography:
- display: Cinzel / equivalent high-contrast engraved serif
- body: readable neutral sans, no condensed body copy
- numeric combat values: tabular numerals
Materials: hammered iron, worn brass, dark leather, cracked stone, smoked glass used sparingly, parchment, wax seals, subtle engraved filigree.
Motion: restrained 120–220ms transitions, no perpetual glow or distracting particle loops.
Hierarchy: illustration first, title second, actionable controls third, metadata last.

## Complete art production inventory

### Character art
- 7 class identity key arts: Assassin, Bishop, Dragonkin, Destroyer, Elemental Lord, Duelist, Shaman.
- 21 specialization portraits / branch emblems.
- Character-select full-body portraits, profile busts, equipment mannequin base, class silhouettes.
- Enemy families, elite variants, boss portraits and boss arena presence; map every source image to a stable enemy ID.

### World and encounter art
- Tower exterior / interior, 250-floor environment variation via reusable biome kits.
- Biome backgrounds, battle arenas, event scenes, map node illustrations, boss arenas, treasure and rest scenes.
- Reusable modular environment pieces rather than 250 individually painted floor images.

### Item and reward art
- Weapons, shields, headwear, armor/robes, jewelry, boots, cloaks, belts, gloves, shoulders.
- Relics, potions, scrolls, gems, keys, crafting materials, chests, currencies and reward objects.
- All item icons isolated, centered, consistent perspective, transparent PNG/WebP and no embedded labels.

### Cards, talents and effects
- 126 card illustrations mapped to existing card IDs.
- 210 talent nodes / 21 specialization branches.
- 15 synergy emblems, 6 skill-element symbols, status icons, resource icons, combat markers and card rarity frames.
- Preserve current gameplay metadata and effect mappings; only replace art and presentation.

### Interface art
- Main menu, character selection, profile, stats, equipment, inventory, relics, card library, deck builder, battle HUD, tower map, event screens, shop, forge, quests, achievements, social hub, guild, friends, leaderboard, season pass, account, settings, confirmations, tooltips, empty/loading/error states.
- Panels, separators, corner ornaments, button states, tabs, frames, slot frames, modal backplates, progress bars, badges, currency marks and navigation icons.

## Production sequence (single coordinated overhaul, internally staged)

1. Asset audit: enumerate every live asset, manifest, screen and runtime reference; classify existing art as replace / retain temporarily / unknown. Never overwrite source assets.
2. Lock style bible: create master references and visual QA rules for character, environment, object, icon and UI asset families.
3. Generate complete asset families in batches with shared prompts, camera, lighting, palette and negative constraints. Prefer modular atlases only where every cell can be sliced and mapped deterministically.
4. Create manifests: stable IDs, exact file paths, dimensions, transparency, usage slots, provenance and license.
5. Integrate behind a dedicated visual-theme layer and asset resolver; do not rewrite game logic or handlers.
6. Replace every screen and state, including mobile/desktop, loading/empty/error/disabled/selected states.
7. Validate mappings, missing files, duplicate IDs, image dimensions, contrast, overflow, safe areas and touch targets.
8. Run existing gameplay/save/economy/progression/social/browser regression suites; compare pre/post data and behavior.
9. Publish only after preflight and all required checks pass; merge to main only after reviewable diff and successful checks.

## Acceptance gates

- No missing art references or broken image requests.
- No placeholder, emoji or legacy-style art remains in a screen marked complete.
- Every screen is visually coherent with the same material, typography, palette and lighting system.
- Russian UI labels remain legible at 320px viewport width and with iOS safe areas.
- No gameplay, account, sync, save or economy behavior changes.
- All existing relevant automated checks pass; failures are fixed before merge.
- No destructive asset deletion in this overhaul.

## Current repository inputs to audit before generating replacements

- Existing art inbox: `art-inbox/` (contains staged art and a CC0 UI kit; verify each license and mapping before use).
- Card art manifest: `assets/cards/art_manifest.json`.
- Hero art manifest: `assets/characters/heroes/manifest.json`.
- Equipment manifest: `assets/equipment/equipment-art-manifest.json`.
- Item manifest: `assets/items/item-art-manifest.json`.
- Existing UI refactor plan: `UI-REFORGE-PLAN.md`.

This document is a production contract, not evidence that the assets have already been generated or integrated.
