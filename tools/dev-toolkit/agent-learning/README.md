# Tool review: agent learning
29.12.2026
- AutoSkill (licensed Samurai412 variant, pinned e4ac291e30c52fa31d432c1c6ed5f0a860e01b29): official SKILL.md, SKILL-FORMAT.md and MIT LICENSE copied and verified by Git blob hashes. Kept as a manual development reference; not globally activated; no hooks, auto-scan or automatic rewriting of instruction files. https://github.com/Samurai412/autoskill
- Academic AutoSkill ECNU-ICALK: source inspected; no license detected in repository root or README. Not installed or redistributed. https://github.com/ECNU-ICALK/AutoSkill
- OMEGA 1.5.20: isolated install, SQLite phrase-search persisted across two processes with synthetic text only; semantic model not loaded. pip-audit found eight advisory records in orjson 3.13.0, four IDs (PYSEC-2026-4403/4404/4405/4406), no fixes listed. Omega and orjson removed, audit retained; no global integration or automatic capture. https://github.com/omega-memory/omega-memory
- EvoSkill: useful methodology (learn skills from failure and check on held-out tasks); complete framework needs external agent/model orchestration and quotas, duplicates current pipeline. v2 also needs macOS/Daytona/Claude. Not installed. https://github.com/sentient-agi/EvoSkill
- CoEvoSkills: independent verifier + iterative skill refinement, research benchmark pipeline. Adopt review method, not runtime. https://github.com/Zhang-Henry/CoEvoSkills
- SkillClaw: collective learning based on intercepted agent traffic, proxy and auto-evolution; not enabled, avoids capturing private interactions or changing agent network routes. https://github.com/AMAP-ML/SkillClaw
- PenguinHarness: separate full multi-model agent runtime, token/key management, unnecessary duplicate at present. https://github.com/Prism-Shadow/penguin-harness
- Rattle: experimental verified language, not a drop-in JS quality check, upstream warns against deployment of untrusted code; no install. https://github.com/anthropics/rattle
- Real-app: not uniquely identified. Request exact repository URL.
