## Summary of Changes

Describe what this PR changes and why.

## Related Issues

Closes #

## Type of Change

- [ ] `feat`: New feature (minor bump)
- [ ] `fix`: Bug fix (patch bump)
- [ ] `perf`: Performance improvement (patch bump)
- [ ] `docs`: Documentation updates
- [ ] `refactor`: Code refactoring without behavior changes
- [ ] `test`: Test additions or updates
- [ ] `ci`: CI/CD, workflows, or build configuration
- [ ] `chore`: Maintenance or dependency updates
- [ ] Breaking change (`!` in PR title or `BREAKING CHANGE:` in body — major bump)

## Checklist

- [ ] `pnpm lint` passes (`type-check`, Biome, `oxlint`, `knip`, circular deps, `depcruise`, `package.json` sort, ADR 008 compliance).
- [ ] `pnpm test` passes (unit and browser component tests).
- [ ] `pnpm build` passes (when touching routing, Vite config, assets, or workspace packages).
- [ ] Targeted `pnpm test:e2e <spec>` passes (when changing UI flows or save hydration).
- [ ] UI changes follow ADR 008 tactical hardware styling (`rounded-none`, `border-dashed`, `font-mono`).
