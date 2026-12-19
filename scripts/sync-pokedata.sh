#!/bin/bash
set -euo pipefail

echo "--- PokéAPI Sync Script ---"

# 1. Run generation
pnpm run data:gen

# 2. Check for changes
if [[ -z $(git status -s data/db) ]]; then
  echo "No changes detected in data/db. Skipping PR."
  exit 0
fi

# 3. Create or reuse a branch and PR
UPSTREAM_SHA=$(node -e "console.log(JSON.parse(require('fs').readFileSync('data/db/metadata.json', 'utf8')).sourceSha)")
BRANCH_NAME="chore/sync-pokeapi-${UPSTREAM_SHA:0:7}"

EXISTING_PR=$(gh pr list --state open --head "$BRANCH_NAME" --json url --jq '.[0].url // empty')
if [[ -n "$EXISTING_PR" ]]; then
  echo "Open PR already exists for ${BRANCH_NAME}: ${EXISTING_PR}. Skipping."
  exit 0
fi

echo "Detected changes. Creating PR on branch ${BRANCH_NAME}..."

if [[ -n "${CI:-}" ]]; then
  git config user.email "github-actions[bot]@users.noreply.github.com"
  git config user.name "github-actions[bot]"
fi

git checkout -B "$BRANCH_NAME"
git add data/db
git commit -m "chore: sync PokéAPI data to ${UPSTREAM_SHA:0:7}"
git push --force origin "$BRANCH_NAME"

gh pr create \
  --title "chore: sync PokéAPI data (${UPSTREAM_SHA:0:7})" \
  --body "Automated sync of PokéAPI data based on upstream changes in PokeAPI/api-data.

Upstream SHA: ${UPSTREAM_SHA}
Generated on: $(date -u)" \
  --base main \
  --head "$BRANCH_NAME"

echo "PR created successfully."
