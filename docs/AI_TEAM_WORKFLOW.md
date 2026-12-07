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

## Enable Claude's GitHub Actions workflow
The signed Claude-authored commit currently visible on `main` proves that Claude has had a GitHub write path, but it does not by itself prove that the `@claude` GitHub Actions workflow is installed or that main is protected.

For the full `@claude` workflow, Anthropic's current setup guide requires:
1. Install the official Claude GitHub App for this repository only: https://github.com/apps/claude
2. Add one repository Actions secret:
   - `CLAUDE_CODE_OAUTH_TOKEN` for a Claude Code subscription token (Pro/Max users can generate it with `claude setup-token` in Claude Code CLI), or
   - `ANTHROPIC_API_KEY` if choosing API billing.
3. Add the official `anthropics/claude-code-action@v1` workflow. Its `@claude` trigger should respond to authorized comments on Issues/PRs. Give the job only the required permissions: `contents: write`, `pull-requests: write`, `issues: write`, `id-token: write`, and optionally `actions: read` to inspect CI results.
4. Test by commenting `@claude review` on a PR or assigning Claude a scoped Issue. Verify it works on a task branch and opens/updates a PR; do not allow direct pushes to `main`.

Anthropic documents a quick setup command, `/install-github-app`, in Claude Code. It requires repository admin access and performs app installation, credential setup, and workflow creation through a PR. The OAuth token or API key must be saved only as a GitHub Actions secret; never paste it into ChatGPT, an Issue, a PR comment, or a source file. The exact authentication choice and usage charges are shown during Anthropic's setup flow. See the official setup guide: https://github.com/anthropics/claude-code-action/blob/main/docs/setup.md

ChatGPT cannot authorize a third-party Claude account, install the Claude App, or create Anthropic credentials on the owner's behalf.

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
- Claude has authored a signed commit on `main`; confirm the specific integration and use task branches/PRs rather than direct-to-main writes.
- `main` branch protection is currently not enabled, and this ChatGPT GitHub connection cannot enable it.
- The card-art and relic-art automation workflows currently write generated assets directly to `main`. They must be migrated to PR-based publishing before strict branch protection is enabled.
