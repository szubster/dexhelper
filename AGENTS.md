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
