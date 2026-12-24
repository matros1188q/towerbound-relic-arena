'use strict';
// Regression contract for v1646 playthrough issues, reconfirmed against v1648.
// Real rendered geometry is checked separately in the isolated native browser journey.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const viewer=source.slice(source.indexOf(' function showDeckViewer(){'),source.indexOf('  function hasBattleMod('));
assert.match(viewer,/tb-card-art-frame.+cardArtPath\(card\)/,'the real current card illustration must exist in the combat library');
assert.match(source,/tb-paper-slot-refine[^\n]+Number\(item\.refine\|\|0\)/,'numeric sharpening label must not share baked rarity art');
assert.doesNotMatch(source,/parts\.setPieces\+' \/ 6/,'bag must report the nine-piece set value');
assert.match(source,/tb-inv-toolbar[^\n]+visibleBag\.length[^\n]+bagDisplayTotal/,'bag denominator must match its actual displayable records');
assert.match(source,/tb-item-detail-sheet '\+\(isEquipment\(selected\)\?'':'tb-item-detail-compact'\)/,'simple item sheet has a content-sized layout');
const css=fs.readFileSync(path.join(root,'mobile-audit-polish.css'),'utf8');
assert.match(css,/\.tb-deck-viewer-modal\s*\{/);
assert.match(css,/\.tb-deck-viewer-modal>header\s*\{/);
assert.match(css,/\.tb-paper-slot-refine\s*\{/);
assert.match(css,/\.tb-item-detail-sheet\.tb-item-detail-compact\s*\{/);
console.log('mobile audit markup/stylesheet contract passed');
