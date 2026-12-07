# TowerBound AI Team Rules

These rules apply to every coding agent and human contributor. Read this file before changing code.

## Roles and coordination

- ChatGPT is the technical coordinator: clarify scope, inspect architecture, split work, independently review changes, and verify integration.
- Claude is a collaborating engineer: inspect the repository, implement assigned work, run relevant tests, and submit a reviewable pull request.
- GitHub is the shared source of truth. Use Issues for task definitions, branches for work, PRs for handoffs, and Actions for evidence.
- The agents do not have a private direct-chat channel. Communicate through issue/PR comments and committed handoff notes.
- One task has one implementation owner at a time. The other agent reviews; do not have both agents edit the same files concurrently.

## Branch and commit safety

- Never commit directly to `main`, force-push `main`, or rewrite shared history.
- Create one branch per task from the latest `main`:
  - `ai/claude/<short-task-name>`
  - `ai/chatgpt/<short-task-name>`
  - `feature/<short-task-name>`, `fix/<short-task-name>`, or `chore/<short-task-name>` for human-led work.
- Before editing, record the base SHA and confirm the branch is up to date.
- Keep changes focused and idempotent. Do not mix unrelated refactors with a bug fix.
- Do not overwrite another agent's branch. If the base moved, rebase/refresh by creating a new branch or carefully merging latest `main`; never force-push without explicit human authorization.
- Do not merge your own PR. A human maintainer or designated coordinator merges only after review and required checks pass.

## Required preflight and validation

1. Inspect the relevant implementation, tests, assets, manifests, and existing conventions before editing.
2. Check the current `main` SHA and the target branch diff. Stop if the task's assumptions are false.
3. Run `node --check` on changed JavaScript files.
4. Run all directly affected tests and the repository's relevant regression suites.
5. For combat/card/balance changes, run the real card-combat balance workflow and inspect its report; do not substitute a generic engine simulation for card-only results.
6. For UI/PWA changes, run browser/mobile checks, verify cache-busting versions and service-worker behavior, and verify critical published assets when deployment is in scope.
7. Report exact commands, pass/fail results, skipped tests, and any unverified behavior. Never call a test passed while it is queued, running, cancelled, or skipped.

## TowerBound invariants

- Preserve existing player saves and backward compatibility. Never delete or reset user data as part of unrelated work.
- Changes to save shape require explicit migration/version handling and tests for old saves.
- Keep player-facing UI text in Russian, except the game title and proper names already intentionally in English.
- The game is mobile-first. Check narrow iPhone-sized layouts as well as desktop.
- Reuse existing art/assets before creating replacements. Do not introduce emoji or placeholder art as a substitute for production assets.
- Do not change the adventure map's visual direction unless the task explicitly asks for it.
- Do not add secrets, tokens, private keys, service-role credentials, or personal data to source, logs, Issues, or PRs.

## Pull request handoff

Every PR must include:
- task/issue reference and a concise problem statement;
- base SHA and implementation summary;
- changed files and any data/save compatibility impact;
- exact tests run with outcomes (including cancelled/skipped/running tests);
- screenshots or browser evidence for visual changes;
- known risks, rollback notes, and the next requested action.

Use the repository PR template. For an agent-to-agent handoff, add a comment headed `## AI handoff` containing the branch, head SHA, completed work, test evidence, open questions, and the specific review requested.

## Merge policy

- PRs target `main`; no agent pushes directly to it.
- Require successful applicable CI checks and a second-agent review for material changes.
- A failed, cancelled, timed-out, or missing required check blocks merge unless the human explicitly accepts that risk.
- After merge, verify the resulting `main` SHA and the GitHub Pages deployment. Do not claim production deployment from a successful PR-only workflow.
