---
name: cut-release
description: Cut and verify a DexHelper GitHub Release (vX.Y.Z) on main once the user explicitly approves — verifies green CI/deploy, audits PR release labels, picks the post-1.0 SemVer tag, creates the GitHub Release, and watches release.yml asset + provenance publishing.
---

# Cut a DexHelper GitHub Release

> **Safety gate:** Run this skill **only after explicit user approval** to cut a release. Never push a git tag or publish a GitHub Release unprompted.

DexHelper uses **post-1.0 Semantic Versioning** driven solely by `vX.Y.Z` git tags on `main`:
- Root and workspace `package.json` stay at `"version": "0.0.0"` (no version-bump commits).
- `CHANGELOG.md` is a frozen historical archive through `2.0.0` (do not edit it for new releases).
- GitHub Releases generate notes from PR labels defined in `.github/release.yml` (synced automatically by `.github/workflows/semantic-pr.yml`).
- Publishing a release triggers `.github/workflows/release.yml`, which validates (`pnpm lint`, `pnpm test`), builds `./dist` (`CF_PAGES=1`), packages `dexhelper-vX.Y.Z-dist.tar.gz` + `SHA256SUMS.txt`, signs provenance via `actions/attest-build-provenance`, and attaches the assets to the release.

## Steps

### 1. Confirm `origin/main` is clean and green
Fetch latest refs and verify that the latest `CI` (`ci.yml`) and `Deploy static content to Pages` (`deploy.yml`) runs on `main` succeeded for the current `origin/main` head:
```bash
git fetch origin
git rev-parse --short origin/main
gh run list --branch main --limit 5
```
If `CI` or `deploy.yml` is still in progress or failed on `origin/main`, stop and resolve it before cutting a release.

### 2. Inspect merged PRs since last tag & audit `.github/release.yml` labels
Check existing releases and unreleased commits on `origin/main`:
```bash
gh release list --limit 5
git log <last-tag>..origin/main --oneline
gh pr list --state merged --base main --limit 30 --json number,title,labels,mergedAt
```
*(For the initial `v2.0.0` baseline release when no tag exists yet, inspect PRs merged since the `2.0.0` `CHANGELOG.md` backfill commit.)*

Verify every notable PR carries its matching `.github/release.yml` label so GitHub Release Notes categorize it accurately:
- `breaking-change` → **Breaking Changes**
- `feature` → **Features**
- `bug` → **Bug Fixes**
- `performance` → **Performance**
- `documentation` → **Documentation**
- `dependencies` → **Dependencies**
- `chore`, `refactor`, `ci`, `tests` → **Maintenance & Internal**
- Exclude noise with `ignore-for-release` (also excluded: `duplicate`, `invalid`, `wontfix`).

Backfill any missing or wrong label before creating the release:
```bash
gh pr edit <number> --add-label <label>
```

### 3. Pick the post-1.0 SemVer tag (`vX.Y.Z`)
- **First tag after the `CHANGELOG.md` backfill:** `v2.0.0`.
- **Subsequent releases:**
  - Any `breaking-change` (`!` / `BREAKING CHANGE:`) → bump **MAJOR** (`v(X+1).0.0`)
  - Else any `feature` (`feat`) → bump **MINOR** (`vX.(Y+1).0`)
  - Else `bug` / `performance` (`fix` / `perf`) → bump **PATCH** (`vX.Y.(Z+1)`)
- Do **not** edit `package.json` or `CHANGELOG.md`.

### 4. Create the GitHub Release
- **Routine releases** (auto-generated notes from `.github/release.yml`):
  ```bash
  gh release create vX.Y.Z \
    --target main \
    --title "vX.Y.Z" \
    --generate-notes \
    --fail-on-no-commits
  ```
- **Major or breaking releases** (prepend curated highlights/migration guidance above auto-generated notes, matching the `## ⚠️ Breaking Changes` / `## ✨ Highlights` pattern):
  Pass curated markdown via `--notes` together with `--generate-notes` (which prepends `--notes` above GitHub's `## What's Changed` section):
  ```bash
  gh release create vX.Y.Z \
    --target main \
    --title "vX.Y.Z" \
    --notes "$(cat <<'EOF'
  ## ⚠️ Breaking Changes

  - ...

  ## ✨ Highlights

  - ...
  EOF
  )" \
    --generate-notes \
    --fail-on-no-commits
  ```
- **Initial `v2.0.0` baseline release** (when no prior git tag exists): omit `--generate-notes` so GitHub does not dump thousands of pre-`2.0.0` PRs; provide a concise curated summary referencing `CHANGELOG.md` via `--notes` or `--notes-file`.

*(Tip: to test `.github/workflows/release.yml` without creating a tag or release, trigger a manual dry run via `gh workflow run release.yml`.)*

### 5. Watch `.github/workflows/release.yml` and verify assets
Give GitHub a few seconds to register the workflow run, then watch it to completion:
```bash
gh run list --workflow=release.yml --limit 3
gh run watch <run-id> --exit-status
```
Confirm both jobs pass:
1. `validate-and-build`: `pnpm lint`, `pnpm test`, `pnpm build` (`CF_PAGES=1`), tarball (`dexhelper-vX.Y.Z-dist.tar.gz`) + `SHA256SUMS.txt`, and build provenance attestation.
2. `attach-github-release`: uploads `dexhelper-vX.Y.Z-dist.tar.gz` and `SHA256SUMS.txt` to the release.

Verify the published release and attached files:
```bash
gh release view vX.Y.Z --json tagName,url,assets
```

### 6. Report back
Give the user the release URL, tag, attached assets, and confirmation that `release.yml` (validation, dist archive + checksums, and provenance attestation) succeeded.
