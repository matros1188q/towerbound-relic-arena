# Towerbound Autonomous Development

## Operating mode

- Mode: full autonomy for discovery, implementation, and testing.
- Cost target: minimal. The runner uses GitHub Actions scheduled runs and the OpenAI API only when `OPENAI_API_KEY` is configured. ChatGPT subscriptions do not include API credits; API usage is billed separately.
- Release policy: automatic deployment to `main` only after repository checks pass. The agent must not bypass failed checks.

## Required repository secret

Add `OPENAI_API_KEY` in **Settings → Secrets and variables → Actions → New repository secret**. Use a project API key with a spending limit. Do not put keys in files, workflow YAML, issues, or chat logs. `GITHUB_TOKEN` is supplied by GitHub Actions and must not be copied elsewhere.

## Automation

`.github/workflows/towerbound-autonomous.yml` runs every six hours, can be started manually, and runs after a human update to this guide. It invokes the coding agent in the checked-out repository, performs JavaScript syntax checks, and only commits/pushes a non-empty change set when checks succeed. A failed or empty run leaves `main` unchanged. Bot-created commits do not retrigger the workflow.

## Agent rules

1. Read the current code and existing architecture before editing. Treat the live implementation as authoritative; do not recreate or replace systems based on stale notes.
2. Select one small, high-value task per run. Prefer broken player-facing behavior, runtime errors, save integrity, and mobile layout regressions over speculative features.
3. Make the smallest coherent, idempotent change. Preserve existing game data, player saves, Supabase schema/auth, economy, assets, and service-worker behavior unless the task specifically requires a safe fix.
4. Never expose secrets or introduce new paid services, analytics, tracking, ads, or external dependencies without necessity.
5. Never delete assets or legacy code without proving there are no live references.
6. Do not change authentication, Supabase migrations/policies, cloud-save formats, payments, player inventory/economy, or destructive progression logic as part of routine autonomous work.
7. Do not claim browser/device testing unless it actually ran. If the available checks are insufficient to validate a risky change, do not auto-publish it.
8. Keep changes focused, run all available relevant tests, and document the reason in the commit message.
9. If there is no safe, useful change to make, leave the repository untouched.

## Safety and rollback

The automation should be granted only the repository `contents: write` permission required to commit validated changes. Keep branch protection / required status checks enabled where available. Review the Actions run log and commit history after initial activation. A published commit can be reverted through GitHub if a regression is found.

## Current limitations

This automation is not a permanently thinking ChatGPT session. GitHub Actions starts a finite agent run on a schedule. It requires a separately billed OpenAI API key; without that secret, the workflow deliberately skips AI editing and reports the missing setup. The initial validation is static (JavaScript syntax); it is not equivalent to a full interactive iPhone/browser playthrough.
