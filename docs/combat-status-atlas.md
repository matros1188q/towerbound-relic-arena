# Combat-status atlas (offline generated)

The live combat-status renderer uses a shared texture only for poison and
bleed. The other status sprites are intentionally unchanged. Two small approved
images fit a single 256 × 131 texture: no rotation or trim, center pivot
0.5/0.5, 2px padding and 2px replicated border. Native clipped HTML image
viewports use the same manifest crop rect and existing CSS size of the status
icon; the button, label, tooltip, status receipt, target, card and animation
rules are unchanged. No canvas, animation timer, observer or extra game state.

## Rebuild and verify

- Make Free Texture Packer Core 0.5.0 available in a separate local Node tool
  environment (NODE_PATH can point at its node_modules). It is a build-only
  dependency, not loaded by the browser. The existing pinned package/probe was
  used offline. Python and Pillow with lossless WebP and exact=True are required.
- Run node scripts/build-combat-status-atlas.cjs. Packer chooses geometry;
  its raw output did not preserve the hidden RGB under completely transparent
  pixels (13174 bleed, 12604 poison); visible RGB and all alpha matched.
  The builder reconstructs its reported rects from original straight RGBA
  pixels and verifies every decoded output byte plus the 2px extrusion.
  It also checks native UI references agree with the resulting manifest.
- Run python3 tests/combat-status-atlas-pixels.py.
- node tests/combat-status-atlas-browser.cjs uses actual game entrypoint,
  real engine card actions, real status tooltip input, and native element
  screenshots. It substitutes the original isolated sprite in the same live
  icon only for the baseline screenshot. Set TB_NATIVE_WIDTH,
  TB_NATIVE_HEIGHT, TB_DESKTOP=1 for desktop; TB_BROWSER=webkit optionally.
  TB_ATLAS_FALLBACK=1 deliberately aborts the texture request and verifies
  actual original PNG fallback on the two live chips.
- Browser comparison checks identical CSS element geometry and captures mean,
  maximum and 95th-percentile RGB differences. Native interpolation of a
  cropped texture and isolated image can differ slightly at 18px; this is
  not a claim that the browser screenshot is bit-identical. Full-resolution
  decoded texture reconstruction is bit-identical including hidden color.

## Tradeoff

Measured texture bytes: 9,805 source PNG total → 8,682 lossless WebP;
1,123 bytes / 11.45% lower. A battle exercising both made one image request
instead of two (one-request saving on cold image resources). A first individual
status may load more image bytes than its original alone. Full decoded RGBA:
118,080 bytes → 134,144 bytes, +16,064 bytes (13.6%). This is a bounded small
atlas, and does not imply a whole-game frame-rate, memory or speed gain.
All-six status packing and large character sprite layers were rejected as
oversized or worse in byte/decoded-memory tradeoffs. The three-sprite candidate
also included armor; its native WebKit crop had greater pixel differences,
so the original armor is kept untouched. Percentage background position
cropping and SVG image crops were rejected after cross-engine tests; native
clipped HTML image avoids a browser-specific renderer branch. These are
genuine status sprites, not character animation-frame atlas claims.

Original source files remain available. The runtime switches to these exact
PNG images if the atlas request or decoding fails. When integrating release caches,
replace the two old PNG precache entries with the shared WebP (verify
other live usage first); do not eagerly cache both. JSON is offline build
metadata, not a runtime request. Keep the CSS stylesheet linked/versioned and
the WebP in the verified media manifest. This avoids defeating the atlas
with duplicate preloads on PWA installation.
