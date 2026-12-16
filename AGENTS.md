# Repository Agent Guidelines: DexHelper

DexHelper is a React + Vite + TanStack Router/Query + Zustand + Tailwind v4 Pokédex and save-file assistant for Pokémon Gen 1–3.

## Planning & Knowledge
- **Roadmap & Patrols:** Track tasks, priorities, dependencies, and recurring patrols via the `roadmap-kanban` MCP (`project_name="dexhelper"`).
- **Project & Domain Memory (Hindsight):**
  - Use `kb-dexhelper` (`search_knowledge_bank`) for Gen 1–3 binary save offsets, memory maps, and game mechanics reference docs.
  - Use `proj-dexhelper` (`get_page_tree` / `recall` / `retain`) for architectural decisions, stack conventions, and durable fixes.
  - Persist new architectural decisions, non-obvious parser/save findings, and recurring bug patterns in Hindsight rather than adding markdown knowledge bases to the repo.

## UI & Design Standards (ADR 008)
- Maintain the **tactical hardware aesthetic**: sharp corners (`rounded-none`), dashed borders (`border-dashed`), dark surfaces, and monospaced telemetry (`font-mono`).
- Rounded utility classes (`rounded`, `rounded-sm`–`rounded-3xl`, `rounded-t`/`b`/`l`/`r`) are forbidden except `rounded-full` for reticles, screws, and LED dots (enforced by `pnpm lint:adr`).
- Prefer Tailwind v4 standard tokens via `cn(...)` and crisp, utilitarian state changes over soft glassmorphism.

## Testing Standards
- **Unit & logic tests:** `vitest` (`pnpm test`).
- **Component tests:** `vitest-browser-react` (`pnpm test:ct`).
- **E2E tests:** `@playwright/test` (`pnpm test:e2e`), using real `.sav` fixtures from `tests/fixtures/`.
- **Prohibited libraries:** `@testing-library/react` and `@testing-library/*` are banned (enforced by `oxlint`).
- Every feature or bug fix requires appropriate tests; reproduce bugs with a failing test before fixing.

## Verification
Before finishing a task, run:
- `pnpm lint` (`type-check`, Biome, `oxlint`, `knip`, circular deps, `depcruise`, sorted `package.json`, ADR 008 compliance)
- `pnpm test`
- `pnpm build` when touching routing, Vite config, or bundles
- Targeted `pnpm test:e2e <spec>` for UI or E2E changes

## Commits, PRs & Releases
- **Conventional Commits** (enforced on PR titles by `.github/workflows/semantic-pr.yml`): `feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert`, optional scope (e.g. `parser`, `assistant`, `ui`, `pokedb`, `sync`, `deploy`, `ci`), and `!` or a `BREAKING CHANGE:` footer in the PR body for breaking changes. Fill in `.github/PULL_REQUEST_TEMPLATE.md`.
- **Merge policy:** `main` accepts only squash or rebase merges (`mergeCommitAllowed: false`, `deleteBranchOnMerge: false`). To land multiple PRs in sequence, use `.agents/skills/merge-pr-queue/`.
- **Post-1.0 Semantic Versioning:** Breaking (`!` / `BREAKING CHANGE:`) → MAJOR, `feat` → MINOR, `fix`/`perf` → PATCH. Root and workspace `package.json` files stay at `"version": "0.0.0"`; git tags (`vX.Y.Z`) are the single source of truth with zero version-bump commits.
- **Changelog & Releases:** Release notes are generated automatically from labeled PRs via `.github/release.yml` (labels synced by `.github/workflows/semantic-pr.yml`; release assets & provenance attestation built by `.github/workflows/release.yml`). `CHANGELOG.md` is a frozen historical archive through `2.0.0`.
- **Release hygiene:** Prefer cutting a clean release tag on a stable baseline before starting multi-PR structural refactors or breaking changes. Evaluate and suggest Releases per `.agents/rules/release_cadence.md` (never cut/push a tag or GitHub Release without explicit user approval), and execute approved releases via `.agents/skills/cut-release/`.
