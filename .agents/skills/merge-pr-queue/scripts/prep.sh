#!/usr/bin/env bash
# Rebase a DexHelper PR branch onto origin/main and run install, lint, unit tests, and build.
# usage: prep.sh <branch> [<old-base-sha>]   (old-base-sha: for a stacked PR, the base commit to drop)
# Exit 2 = rebase stopped on conflicts (resolve, `git rebase --continue`, then re-run checks).
set -euo pipefail
export PATH="$HOME/.local/share/pnpm/bin:$HOME/.local/bin:$PATH"

if [ $# -lt 1 ]; then
  echo "usage: prep.sh <branch> [<old-base-sha>]" >&2
  exit 64
fi

br=$1
drop=${2:-}

git fetch -q origin
git switch -q -C "$br" --track "origin/$br"

if [ -n "$drop" ]; then
  git rebase -q --onto origin/main "$drop" "$br" || { echo "REBASE CONFLICT"; git status --short; exit 2; }
else
  git rebase -q origin/main || { echo "REBASE CONFLICT"; git status --short; exit 2; }
fi

pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build

echo "Commits on top of origin/main:"
git log --oneline origin/main..HEAD
echo "Working tree after build (should be empty; commit src/routeTree.gen.ts if regenerated):"
git status --short
