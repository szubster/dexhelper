# Contributing to DexHelper

AI coding agents working in this repository should read [`AGENTS.md`](AGENTS.md) first.

## Development Setup

DexHelper uses Node 24 (see `.nvmrc`) and `pnpm` (`>= 12.29.0`).

```bash
git clone https://github.com/szubster/dexhelper.git
cd dexhelper

pnpm install --frozen-lockfile
pnpm dev
```

`postinstall` automatically registers `lefthook` pre-commit hooks (`biome`, `oxlint`, `knip`, `type-check`, `sort-package-json`, and ADR 008 compliance).

## Verification & Quality Checks

Run these before opening or merging a pull request:

```bash
pnpm lint                       # type-check, Biome, oxlint, knip, circular deps, depcruise, sort-package-json, ADR 008
pnpm test                       # Vitest unit (node) and browser component tests
pnpm test:ct                    # Browser component tests only (vitest-browser-react)
pnpm build                      # Production Vite build (set CF_PAGES=1 for root '/' base)
pnpm test:e2e tests/e2e/<spec>  # Targeted Playwright E2E tests (or pnpm test:e2e for full suite)
```

UI changes must follow the ADR 008 tactical hardware aesthetic (`rounded-none`, `border-dashed`, `font-mono`, dark surfaces — enforced by `pnpm lint:adr`).

## Conventional Commits & Pull Requests

Every pull request title must follow [Conventional Commits](https://www.conventionalcommits.org/) (enforced by `.github/workflows/semantic-pr.yml`, which also auto-syncs PR labels for release notes):

```text
<type>(<optional-scope>): <short description>
```

### Allowed Types

- `feat`: New feature
- `fix`: Bug fix
- `perf`: Performance improvement
- `docs`: Documentation updates
- `refactor`: Code refactoring without behavior changes
- `test`: Adding or updating tests
- `style`: Formatting or non-functional style adjustments
- `build`: Build system or dependency changes
- `ci`: GitHub Actions or CI configuration
- `chore`: Maintenance and internal tasks
- `revert`: Reverting a previous change

Common scopes: `parser`, `assistant`, `ui`, `pokedb`, `sync`, `deploy`, `ci`, `deps`.

### Breaking Changes

Mark breaking changes with `!` after the type/scope (e.g., `feat(sync)!: change cloud save envelope schema`) or a `BREAKING CHANGE:` footer in the PR body.

### Examples

- `feat(parser): add Gen 3 Mystery Gift Wonder Card decoder`
- `fix(deploy): fix Cloudflare Pages per-PR preview deployments`
- `perf(ui): virtualize Pokedex grid for 386+ National Dex entries`
- `chore(ci): add automated GitHub Release workflow`

`main` uses squash or rebase merges (no merge commits). Fill in `.github/PULL_REQUEST_TEMPLATE.md` when opening a PR.

## Versioning & Releases

DexHelper follows **post-1.0 Semantic Versioning (SemVer 2.0.0)**:

- **MAJOR (`X.0.0`)**: Breaking changes (`!` or `BREAKING CHANGE:`)
- **MINOR (`x.Y.0`)**: Backwards-compatible features (`feat`)
- **PATCH (`x.y.Z`)**: Bug fixes and performance improvements (`fix`, `perf`)

Git tags (`vX.Y.Z`) are the single source of truth for release versions; `package.json` stays at `0.0.0` (no version-bump commits).

- **Changelog & Release Notes:** Releases from `v2.0.0` onward are published on [GitHub Releases](https://github.com/szubster/dexhelper/releases) using auto-generated notes categorized from PR labels via `.github/release.yml`. Historical entries through `2.0.0` are archived in [`CHANGELOG.md`](CHANGELOG.md).
- **Release Automation:** Publishing a GitHub Release triggers `.github/workflows/release.yml`, which runs `pnpm lint`, `pnpm test`, builds the root-base production bundle (`CF_PAGES=1 pnpm build`), packages `dexhelper-<tag>-dist.tar.gz` + `SHA256SUMS.txt`, generates build provenance attestations, and attaches the assets to the release.
