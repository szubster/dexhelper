---
trigger: always_on
---

# DexHelper Development & Testing Rules

## 1. Testing Strategy
- **Unit tests (`vitest`):** Pure engine logic, save parsers, utilities, and store/hook behavior (`pnpm test`).
- **Component tests (`vitest-browser-react`):** Isolated UI components (`pnpm test:ct`).
- **E2E tests (`@playwright/test`):** User journeys, dashboards, and full save hydration (`pnpm test:e2e` or targeted `pnpm test:e2e tests/e2e/<spec>.spec.ts`).
- **Banned libraries:** Never import `@testing-library/react` or `@testing-library/*`.

## 2. Bug & Regression Workflow
- Reproduce reported bugs with a failing unit or E2E test first, then apply the fix and keep the regression test in the suite.
- Prefer real or binary-patched `.sav` fixtures from `tests/fixtures/` via `initializeWithSave(page)` or `tests/e2e/fixtures/` over synthetic `window.useStore` injection.
- Every full-app E2E test must handle the uninitialized state cleanly.

## 3. UI & ADR 008 Compliance
- Keep the tactical hardware aesthetic: `rounded-none` sharp edges, `border-dashed` frames, `font-mono` telemetry, dark surfaces, and crisp utilitarian transitions.
- Never use rounded corner classes (`rounded`, `rounded-sm`–`rounded-3xl`, directional `rounded-*`) — only `rounded-full` for LEDs, reticles, and screws (`pnpm lint:adr` enforces this).
- Use Tailwind v4 tokens (`cn`) and never ship placeholder images.

## 4. Verification & Memory
- Always run `pnpm lint` and `pnpm test` (plus `pnpm build` / targeted `pnpm test:e2e` when relevant) before concluding work.
- Track tasks and patrols in `roadmap-kanban` (`dexhelper`) and persist durable architectural decisions, parser offsets, and lessons learned in Hindsight (`proj-dexhelper` / `kb-dexhelper`).
