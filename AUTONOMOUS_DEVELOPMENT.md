# Towerbound Autonomous Development (free setup)

## Current free automation

`.github/workflows/towerbound-autonomous.yml` runs free static JavaScript syntax checks on pushes to `main`, manually, and twice daily. It uses a standard GitHub-hosted Linux runner and read-only repository permissions. It does not call a paid AI API, modify game files, or publish code changes. No `OPENAI_API_KEY` secret is required for these checks.

## Autonomous coding without API charges

A fully autonomous coding agent still needs a model to reason and generate code. GitHub Actions does not include unlimited free model inference, and a ChatGPT subscription does not provide free OpenAI API credits.

The no-API-cost route is to run an open-weight coding model locally with a local model runner (for example, Ollama) and connect a coding agent to the local model. This requires a computer with sufficient RAM/VRAM that stays powered on while the agent works. Model quality and speed depend on the hardware. A local agent can create branches and commits and run tests; publishing should happen only after checks pass.

Do not add API keys or enable paid model providers if the goal is zero spending. Never place secrets in repository files or logs.

## Safety rules for any future coding agent

1. Read the current code and existing architecture before editing. Treat the live implementation as authoritative; do not recreate or replace systems based on stale notes.
2. Select one small, high-value task per run. Prefer confirmed player-facing bugs, runtime errors, save integrity, and mobile layout regressions over speculative features.
3. Make the smallest coherent, idempotent change. Preserve player saves, Supabase schema/auth, economy, assets, and service-worker behavior.
4. Never expose secrets or introduce paid services, analytics, tracking, ads, or external dependencies without explicit approval.
5. Never delete assets or legacy code without proving there are no live references.
6. Do not change authentication, Supabase migrations/policies, cloud-save formats, payments, player inventory/economy, or destructive progression logic as routine autonomous work.
7. Do not claim browser/device testing unless it actually ran. If checks are insufficient to validate a risky change, do not publish it.
8. If no safe, useful change is verified, leave the repository untouched.

## Limitations

The GitHub workflow currently provides free static checks only. It is not a permanently thinking agent and does not autonomously write game code. A local model-based runner is the next step for zero API spend; it runs only while the host computer is available. The static syntax check is not equivalent to a full interactive iPhone/browser playthrough.
