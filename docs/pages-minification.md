# Pages-only minification

The checked-in JS/CSS remains the readable source of truth. The Pages workflow obtains exactly `@esbuild/linux-x64@0.28.2` from the official npm registry with lifecycle scripts disabled, checks its pinned SHA-512 tarball integrity and SHA-256 executable digest, and provides the verified binary through `TB_ESBUILD_BIN`.

`scripts/build-pages.mjs` then optimizes only `rpg-rework-v2.js`, `rpg-rework-ui.js`, and `battle-aaa-rebuild.css` after copying the runtime to a clean `dist`. It uses whitespace-only minification with `target=esnext`, UTF-8 and inline legal comments. It does not bundle, reorder or rename classic scripts, mangle identifiers/properties, lower the target, generate source maps, touch source files, add a browser dependency or change save data. No credential, account or paid service is necessary. A local build without `TB_ESBUILD_BIN` intentionally emits the source-byte diagnostic artifact. The CI path always enables the pinned transformation.

CI checks the three transformed files' JS syntax and raw/gzip budgets, verifies a miniature genuine classic-script dependency fixture, validates shell paths and actual media bytes, and compares the published index, critical assets, worker, manifest and media identity map to exact `dist` bytes. When the deployed output changes independently of source, release owners must advance the app's shell/cache version and relevant asset URLs normally. The browser test uses two built artifacts on the same local origin; it never touches production saves or calls cloud services.

## Reproduction

- Source diagnostic build: `node scripts/build-pages.mjs` (save the resulting `dist` as your baseline outside the checkout).
- Optimized build: `TB_ESBUILD_BIN=/absolute/path/to/verified/esbuild node scripts/build-pages.mjs` (binary pin details in `.github/workflows/pages.yml`).
- Isolated build test: `TB_ESBUILD_BIN=/absolute/path/to/verified/esbuild node tests/pages-minification.test.cjs`.
- Browser A/B: provide `TB_BASELINE_DIST` and `TB_OPTIMIZED_DIST` to `node tests/pages-minification-browser.cjs` with Playwright and browsers available. `TB_BROWSERS`, `TB_SIZES`, `TB_REVERSE=1` and `TB_TIMING_ONLY=1` select engines, viewports, reverse order or timing-only runs. `TB_CSSOM_ONLY=1` compares the actual browser-parsed stylesheet rules. Geometry samples wait for visible image decoding, local fonts and three identical consecutive observations. On a read-only Linux home, give Firefox a disposable writable `HOME` and `XDG_CACHE_HOME` for its font cache. `TB_SKIP_SAVE=1` skips the separate synthetic-save migration probe while repeating geometry runs.

A small compressed-byte reduction is a measured build/transfer-size improvement, not a proven real-world loading-speed or FPS improvement. The browser timings are lab samples under a local HTTP server; geometry checks are not a physical iPhone test.
