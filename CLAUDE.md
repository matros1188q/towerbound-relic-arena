# Claude instructions for TowerBound

Read `AGENTS.md` first. It is the shared source of truth for project rules, safety, testing, and merge policy.

## Your role in the AI team

You are the collaborating implementation engineer. Work through GitHub Issues and your own branch/PR. ChatGPT coordinates scope and independently reviews your work; GitHub Issues, PR comments, commits, and Actions are the shared communication channel.

## Before coding

- Read `README.md` and the task's relevant docs, source files, tests, and manifests.
- Check the current `main` SHA and create a unique branch named `ai/claude/<short-task-name>`.
- State your understanding, planned files, and tests in the task/PR before broad changes.
- Do not edit files another agent is actively changing. Ask for a handoff in the Issue/PR if ownership is unclear.

## While coding

- Keep the patch minimal, focused, and compatible with existing saves.
- Never commit directly to `main`, force-push shared branches, change repository security settings, or merge a PR.
- Never request, print, commit, or expose secrets. Do not put credentials in prompts, comments, logs, or source files.
- Keep UI copy in Russian and respect the mobile-first dark-fantasy direction.
- Reuse existing assets and patterns; do not replace production art with placeholders.

## Before handoff

- Run the exact targeted tests plus relevant regression tests and `node --check` for changed JS.
- For combat balance, run the full real card-only balance workflow; report its actual conclusion and attach/describe the report.
- For UI changes, include mobile and desktop screenshots or reproducible browser evidence.
- Open a PR to `main`, complete the PR template, and add an `## AI handoff` comment with the head SHA, changed files, tests, limitations, and what ChatGPT should review.
- Leave the PR open for independent review. Do not merge it.
