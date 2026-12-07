# ChatGPT + Claude team workflow

## What this setup does
GitHub is the shared mailbox and source of truth:
- ChatGPT (coordinator) inspects the repository, defines work, creates/reviews PRs, and inspects Actions through its connected GitHub integration.
- Claude (implementer/reviewer) works through the official Claude GitHub integration after the repository owner authorizes it.
- Issues define tasks; separate branches isolate work; PRs carry implementation and review; Actions provide reproducible evidence.

This does not create private live chat between the ChatGPT and Claude apps. They exchange information through GitHub artifacts and comments. Each assistant operates under its own account, permissions, and product limits.

## Branch protocol
- `main`: published production branch; agents never push here directly.
- `ai/claude/<task>`: Claude implementation branch.
- `ai/chatgpt/<task>`: ChatGPT implementation branch when direct repository edits are needed.
- `fix/<task>`, `feature/<task>`, `chore/<task>`: human-led changes.
- One active implementation owner per task. The other assistant reviews the PR rather than editing the same files.
- All work is delivered as a PR targeting `main`.

## Task lifecycle
1. Create a GitHub Issue with scope, acceptance criteria, systems/files likely affected, and tests.
2. Assign one assistant as implementation owner. The other assistant is reviewer/coordinator.
3. The owner creates a branch from latest `main`, records the base SHA, and commits focused changes.
4. The owner opens a PR and posts an `## AI handoff` comment with head SHA, summary, test results, risks, and review request.
5. The second assistant reviews independently and requests changes or approves.
6. GitHub Actions run on the PR. Cancelled, skipped, queued, or running checks are not passes.
7. A human maintainer merges only after applicable required checks pass and review is complete.
8. Verify merge commit, Pages deployment, and published critical assets.

## Connect Claude to this repository
This is a one-time owner action; ChatGPT cannot authorize a third-party Claude account or install an app into that account.

1. Open Anthropic's official Claude Code GitHub integration documentation and follow its GitHub App installation flow.
2. Select only `matros1188q/towerbound-relic-arena`, not all repositories.
3. Grant the minimum repository permissions requested by the official integration for reading code and creating/updating task branches and PRs. Do not grant organization administration or unrelated repository access.
4. Complete Anthropic account authorization and any usage/billing confirmation shown by Claude.
5. In Claude, start a repository task and ask it to read `AGENTS.md` and `CLAUDE.md`, create an `ai/claude/...` branch, and open a PR. Do not paste GitHub tokens or API keys into chat.
6. Verify the first PR appears and Actions checks start.

The Claude GitHub integration is separate from the Claude Pro chat subscription. Authentication and usage options depend on Anthropic's current integration flow. Do not create an Anthropic API key unless the selected official workflow explicitly requires one and the owner chooses API billing.

## Protect `main`
The current ChatGPT GitHub connection can read repository settings but cannot change branch protection because it lacks that API permission. The owner must configure this in GitHub:

1. Repository → Settings → Rules → Rulesets (or Branches → Branch protection rules, depending on UI).
2. Add a rule targeting exact branch `main`.
3. Require a pull request before merging.
4. Require applicable Actions checks from a successful PR run. Select actual check names shown by GitHub; do not guess.
5. Require conversation resolution and block force pushes and branch deletion.
6. Do not enable auto-merge until the complete required-check set is confirmed.
7. Keep bypass permissions restricted. If a publishing/artwork workflow currently writes directly to `main`, migrate it to PR-based handoff before enforcing a rule that would block it; do not add a broad bot bypass.

Until this owner-side rule is enabled, the written policy and PR workflow are conventions, not a technical lock on `main`.

## Security and credentials
- Never put PATs, Anthropic API keys, Supabase service-role keys, or other secrets in Git files, Issues, PR comments, or chat messages.
- Use official GitHub App authorization and least-privilege repository selection.
- Keep Actions permissions read-only by default; grant write permissions only to the specific workflow/job that needs them.
- Never allow untrusted PR code to access secrets through `pull_request_target`.
- Do not expose private player data or cloud-save contents in CI artifacts.

## Current limitations / setup status
- ChatGPT's GitHub connection is available in this working session.
- Claude has already authored a signed commit on `main`; the owner should confirm the official integration/account connection and stop using direct-to-main writes.
- `main` branch protection is currently not enabled, and this ChatGPT GitHub connection cannot enable it.
- Existing Actions include automated asset workflows. Audit workflows that write directly to `main` and convert them to PR-based handoff before enforcing strict branch protection.