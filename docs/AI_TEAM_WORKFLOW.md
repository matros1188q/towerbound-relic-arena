# ChatGPT + Claude team workflow

## What this setup does

GitHub is the shared mailbox and source of truth for the two assistants:

- ChatGPT (coordinator) can inspect the repository, define work, create/review PRs, and inspect Actions through its connected GitHub integration.
- Claude (implementer/reviewer) can work through the official Claude GitHub integration after the repository owner installs and authorizes it.
- Issues define tasks; separate branches isolate work; PRs carry implementation and review; Actions provide reproducible evidence.

This does not create a private live chat between the ChatGPT and Claude apps. They exchange information through GitHub artifacts and comments. Each assistant still operates under its own account, permissions, and product limits.

## Branch protocol

- `main`: published production branch; agents never push here directly.
- `ai/claude/<task>`: Claude implementation branch.
- `ai/chatgpt/<task>`: ChatGPT implementation branch when direct repository edits are needed.
- `fix/<task>`, `feature/<task>`, `chore/<task>`: human-led changes.
- One active implementation owner per task. The other assistant reviews the PR rather than editing the same files.
- All work is delivered as a PR targeting `main`.

## Task lifecycle

1. Create a GitHub Issue with scope, acceptance criteria, files/systems likely affected, and tests.
2. Assign one assistant as implementation owner. The other assistant is reviewer/coordinator.
3. The owner creates a branch from the latest `main`, records the base SHA, and commits focused changes.
4. The owner opens a PR and posts an `## AI handoff` comment with the head SHA, summary, test results, risks, and review request.
5. The second assistant reviews the diff independently, checks test evidence, and requests changes or approves.
6. GitHub Actions run on the PR. A cancelled, skipped, queued, or running check is not a pass.
7. A human maintainer merges only after applicable required checks pass and review is complete.
8. Verify the merge commit, Pages deployment, and published critical assets.

## Connect Claude to this repository

This is a one-time owner action; ChatGPT cannot authorize a third-party Claude account or install an app into that account.

1. Open Anthropic's official Claude Code GitHub integration documentation and follow its GitHub App installation flow.
2. Select only `matros1188q/towerbound-relic-arena` (not all repositories).
3. Grant the minimum repository permissions requested by the official integration for reading code and creating/updating its task branches and PRs. Do not grant organization administration or unrelated repository access.
4. Complete any Anthropic account authorization and billing/usage confirmation shown by Claude.
5. In Claude, start a repository task and ask it to read `AGENTS.md` and `CLAUDE.md`, create an `ai/claude/...` branch, and open a PR. Do not paste GitHub tokens or API keys into chat.
6. Verify the first PR appears in this repository and that its Actions checks start.

The Claude GitHub App / Claude Code integration is separate from a Claude Pro chat subscription. The exact available authentication and usage options depend on the current Anthropic integration flow. Do not create an Anthropic API key unless the selected official workflow explicitly requires one and the owner chooses to use API billing.

## Protect `main`

The current GitHub connection can read repository settings but does not have permission to change branch protection. The owner must configure this in GitHub:

1. Repository → Settings → Rules → Rulesets (or Branches → Branch protection rules, depending on the GitHub UI).
2. Add a rule targeting the exact branch `main`.
3. Require a pull request before merging.
4. Require the applicable Actions checks from a successful PR run. Select actual check names shown by GitHub; do not guess names.
5. Require conversation resolution and block force pushes and branch deletion.
6. Do not enable automatic merging until the complete required-check set is confirmed.
7. Keep bypass permissions restricted. If a publishing/artwork workflow currently writes directly to `main`, migrate it to a PR before enforcing a rule that would block it; do not add a broad bot bypass just to make the workflow green.

Until this owner-side rule is enabled, the written policy and PR workflow are conventions, not a technical lock on `main`.

## Security and credentials

- Never put PATs, Anthropic API keys, Supabase service-role keys, or other secrets in Git files, Issues, PR comments, or chat messages.
- Use the official GitHub App authorization and least-privilege repository selection.
- Keep Actions permissions read-only by default; grant write permissions only to the specific workflow/job that needs them.
- Never allow untrusted PR code to access secrets through `pull_request_target`.
- Do not expose private player data or cloud-save contents in CI artifacts.

## Current limitations / setup status

- ChatGPT's GitHub connection is available in this working session.
- Claude still needs the repository owner to install and authorize the official Claude GitHub integration.
- `main` branch protection is currently not enabled, and this ChatGPT GitHub connection cannot enable it because its GitHub API permission is insufficient.
- Existing Actions include automated asset workflows. Audit any workflow that writes directly to `main` and convert it to a PR-based handoff before enforcing strict branch protection.
