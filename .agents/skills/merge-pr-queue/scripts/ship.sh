#!/usr/bin/env bash
# Push the current PR branch, wait for CI checks on the pushed commit, and squash-merge PR <n>.
# Uses GitHub auto-merge when enabled; otherwise merges directly once all checks pass.
# usage: ship.sh <pr-number>
# Exit 0 = merged, 1 = check failed / PR behind or conflicted, 2 = PR closed without merging,
# 3 = branch check or push failed, 4 = merge failed, 5 = timed out (~40 min).
set -euo pipefail
export PATH="$HOME/.local/share/pnpm/bin:$HOME/.local/bin:$PATH"

if [ $# -lt 1 ]; then
  echo "usage: ship.sh <pr-number>" >&2
  exit 64
fi

n=$1
branch=$(git branch --show-current)
if [ -z "$branch" ] || [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
  echo "Refusing to push from branch '${branch:-DETACHED}'" >&2
  exit 3
fi

pr_head=$(gh pr view "$n" --json headRefName -q .headRefName) || exit 3
if [ "$branch" != "$pr_head" ]; then
  echo "Current branch '$branch' does not match PR #$n headRefName '$pr_head'" >&2
  exit 3
fi

head_sha=$(git rev-parse HEAD)
git push -q --force-with-lease origin HEAD || exit 3

auto_merge=0
if gh pr merge "$n" --squash --auto >/dev/null 2>&1; then
  auto_merge=1
fi

jq_query='
(.statusCheckRollup // []) as $checks |
[
  (.state // ""),
  (.headRefOid // ""),
  (.mergeStateStatus // ""),
  ($checks | length | tostring),
  ([$checks[] | select(
    ((.status // "") != "" and (.status // "") != "COMPLETED") or
    ((.state // "") == "PENDING" or (.state // "") == "EXPECTED")
  )] | length | tostring),
  ([$checks[] | select(
    ((.conclusion // "") == "FAILURE" or (.conclusion // "") == "TIMED_OUT" or (.conclusion // "") == "STARTUP_FAILURE" or (.conclusion // "") == "ACTION_REQUIRED" or (.conclusion // "") == "CANCELLED" or (.conclusion // "") == "STALE") or
    ((.state // "") == "FAILURE" or (.state // "") == "ERROR")
  ) | (.name // .context // "unknown")] | join(","))
] | join("\n")
'

sleep 45
for _ in $(seq 1 40); do
  if ! info=$(gh pr view "$n" --json state,headRefOid,mergeStateStatus,statusCheckRollup -q "$jq_query"); then
    sleep 60
    continue
  fi
  mapfile -t fields <<< "$info"
  st=${fields[0]:-}
  remote_sha=${fields[1]:-}
  merge_state=${fields[2]:-}
  total=${fields[3]:-0}
  pending=${fields[4]:-0}
  fail=${fields[5]:-}

  if [ "$st" = "MERGED" ]; then
    echo "#$n MERGED"
    exit 0
  fi
  if [ "$st" = "CLOSED" ]; then
    echo "#$n CLOSED"
    exit 2
  fi
  if [ "$remote_sha" != "$head_sha" ]; then
    sleep 60
    continue
  fi
  if [ "$merge_state" = "DIRTY" ] || [ "$merge_state" = "BEHIND" ]; then
    echo "#$n $merge_state (rebase onto origin/main required)" >&2
    exit 1
  fi
  if [ -n "$fail" ]; then
    echo "#$n FAILED: $fail"
    exit 1
  fi
  if [ "$auto_merge" -eq 0 ] && [ "$total" -gt 0 ] && [ "$pending" -eq 0 ] && [ "$merge_state" != "UNKNOWN" ]; then
    gh pr merge "$n" --squash >/dev/null || exit 4
    sleep 5
    st=$(gh pr view "$n" --json state -q .state || true)
    if [ "$st" = "MERGED" ]; then
      echo "#$n MERGED"
      exit 0
    fi
  fi
  sleep 60
done

echo "#$n TIMEOUT"
exit 5
