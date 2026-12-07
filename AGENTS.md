# TowerBound AI Team Rules

These rules apply to every coding agent and human contributor. Read this file before changing code.

## Roles and coordination
- ChatGPT is the technical coordinator: clarify scope, inspect architecture, split work, independently review changes, and verify integration.
- Claude is a collaborating engineer: inspect the repository, implement assigned work, run relevant tests, and submit a reviewable pull request.
- GitHub is the shared source of truth. Use Issues for task definitions, branches for work, PRs for handoffs, and Actions for evidence.
- The agents have no private direct-chat channel. Communicate through Issue/PR comments and committed handoff notes.
- One task has one implementation owner at a time. The other agent reviews; do not have both edit the same files concurrently.

## Branch and commit safety
- Never commit directly to `main`, force-push `main`, or rewrite shared history.
- Create one branch per task from the latest `main`: `ai/claude/<task>`, `ai/chatgpt/<task>`, or `fix/`, `feature/`, `chore/` for human-led work.
- Before editing, record the base SHA and confirm the branch is current.
- Keep changes focused and idempotent. Do not mix unrelated refactors with a bug fix.
- Do not overwrite another agent's branch. If the base moved, refresh safely; never force-push without explicit human authorization.
- Do not merge your own PR. A human maintainer or designated coordinator merges only after review and required checks pass.

## Required preflight and validation
1. Inspect relevant implementation, tests, assets, manifests, and conventions before editing.
2. Check current `main` SHA and target branch diff. Stop if task assumptions are false.
3. Run `node --check` on changed JavaScript files.
4. Run directly affected tests and relevant regression suites.
5. For combat/card/balance changes, run the real card-combat balance workflow and inspect its report; a generic engine simulation is not a substitute.
6. For UI/PWA changes, run browser/mobile checks, verify cache-busting and service-worker behavior, and verify critical published assets when deployment is in scope.
7. Report exact commands and pass/fail results. Queued, running, cancelled, skipped, or timed-out tests are not passes.

## TowerBound invariants
- Preserve player saves and backward compatibility. Never delete or reset user data during unrelated work.
- Changes to save shape require explicit migration/version handling and tests for old saves.
- Keep player-facing UI text in Russian, except the game title and proper names intentionally in English.
- The game is mobile-first. Check narrow iPhone-sized layouts as well as desktop.
- Reuse existing art/assets before creating replacements. Do not introduce emoji or placeholder art as production assets.
- Do not change the adventure map's visual direction unless explicitly requested.
- Never add secrets, tokens, private keys, service-role credentials, or personal data to source, logs, Issues, or PRs.

## Pull request handoff
Every PR must include task/Issue, problem statement, base SHA, changed files, save compatibility impact, exact test results (including cancelled/skipped/running checks), visual evidence where relevant, risks, and rollback notes.
For an agent-to-agent handoff, add a comment headed `## AI handoff` with branch, head SHA, completed work, test evidence, open questions, and the specific review requested.

## Merge policy
- PRs target `main`; no agent pushes directly to it.
- Require successful applicable CI checks and a second-agent review for material changes.
- A failed, cancelled, timed-out, or missing required check blocks merge unless the human explicitly accepts that risk.
- After merge, verify resulting `main` SHA and GitHub Pages deployment. A successful PR-only workflow is not a production deployment.