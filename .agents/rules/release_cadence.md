---
trigger: always_on
---

# DexHelper Release Cadence & Recommendation Rule

Proactively evaluate whether to cut a new GitHub Release (`vX.Y.Z` on `main`) at natural ship points — never wait for the user to remember to ask.

## When to Evaluate & Suggest a Release
1. **After merging a PR or PR queue into `main`**, once `origin/main` CI (`ci.yml`) and deployment (`deploy.yml`) runs are green.
2. **Before starting a multi-PR structural refactor**, breaking data/storage/save-format change, or major tooling/dependency overhaul (prefer cutting a clean baseline release tag first).
3. **After completing a user-facing feature batch** or a `roadmap-kanban` (`dexhelper`) milestone.

## How to Evaluate (Quick Read-Only Check)
1. Check recent releases and unreleased commits on `origin/main`:
   - `gh release list --limit 5`
   - `git log <last-tag>..origin/main --oneline` (if no release tag exists yet, note that the initial `v2.0.0` baseline release is still pending).
2. Assess **post-1.0 SemVer** impact across unreleased PRs:
   - `!` / `BREAKING CHANGE:` (`breaking-change`) → **MAJOR**
   - `feat` (`feature`) → **MINOR**
   - `fix` / `perf` (`bug` / `performance`) → **PATCH**
   - Do **not** recommend a release for `chore`, `docs`, `ci`, or `test`-only churn unless there is a concrete reason.
3. Weigh user-facing value (visible changes live on Cloudflare Pages / GitHub Pages) against upcoming `roadmap-kanban` (`dexhelper`) `Ready` tasks (ship now as a clean baseline vs. wait to bundle an imminent companion PR).

## How to Report & Safety Gate
- Explicitly state **whether a new Release is recommended right now: Yes/No + proposed `vX.Y.Z` tag** (when Yes), followed by 1–2 concise sentences explaining why.
- **Never cut or push a git tag or create a GitHub Release without explicit user approval.** Once the user confirms, load and follow `.agents/skills/cut-release/SKILL.md`.
