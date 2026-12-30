# Dexhelper

Dexhelper is a React-based Pokédex and save-file assistant for Pokémon Gen 1–3 games (Red, Blue, Yellow, Gold, Silver, Crystal, Ruby, Sapphire, Emerald, FireRed, and LeafGreen). It parses binary `.sav` files, generates prioritized catching/evolution/breeding assistance, and tracks Pokédex and post-game completion.

## Prerequisites

- Node.js >=22.18.0 (Node 24 in `.nvmrc`)
- pnpm >=12.29.0

## Code Quality

This project uses [Biome](https://biomejs.dev/) for linting and formatting. A pre-commit hook is enforced via [Lefthook](https://github.com/evilmartians/lefthook) to ensure code quality before pushing.

## Getting Started

1. Install dependencies:
   ```bash
   pnpm install --frozen-lockfile
   ```

2. Start the development server:
   ```bash
   pnpm dev
   ```


## Deployment

Dexhelper supports both GitHub Pages (default `/dexhelper/` base path) and Cloudflare Pages (including per-PR preview deployments). Vite switches the base path to `/` whenever Cloudflare Pages injects `CF_PAGES=1` (or `CF_PAGES=true`).

Cloudflare Access JWT validation is scoped strictly to `/api/saves/*` (`functions/api/saves/_middleware.ts`) and requires explicit `CLOUDFLARE_ACCESS_DOMAIN` and `CLOUDFLARE_ACCESS_AUD` environment variables. When those variables are unset (e.g. on PR preview deployments), the static SPA loads publicly and `/api/saves/*` fails closed with `401 Unauthorized` while the app operates in local/offline mode.


## Development and Testing

- Run unit and browser component tests: `pnpm test`
- Run browser component tests only (`vitest-browser-react`): `pnpm test:ct`
- Run Playwright E2E tests: `pnpm test:e2e` (UI mode: `pnpm test:e2e:ui`)
- Generate PokeDB and map data: `pnpm data:gen` and `pnpm data:gen-maps`
- Format code using Biome: `pnpm format`
- Run full lint suite (`type-check`, Biome, Oxlint, Knip, circular deps, `pnpm lint:deps` dependency-cruiser, `package.json` sort, and `pnpm lint:adr` ADR 008): `pnpm lint`
- Check bundle size budgets: `pnpm test:bundle`
- Build the project: `pnpm build`

## Releases & Contributing

- **Releases & Changelog:** Release notes from `v2.0.0` onward are published on [GitHub Releases](https://github.com/szubster/dexhelper/releases). Earlier history (`0.2.0`–`2.0.0`) is archived in [`CHANGELOG.md`](./CHANGELOG.md).
- **Contributing:** See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for local setup, Conventional Commits, Semantic Versioning, and verification guidelines.
