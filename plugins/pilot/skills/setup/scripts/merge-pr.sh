#!/usr/bin/env bash
# Merge a Codex-reviewed pull request ("pilot" method, reference/codex-review.md).
# The only way the pilot merges. Run from inside the project repository.
#
#   bash merge-pr.sh <pr-number> <reviewed-sha> --base <branch> [--method merge|squash]
#
# Refuses unless the PR is open, targets the expected base, its head is exactly
# the reviewed SHA, and every check on it passed.
set -euo pipefail

PR="${1:-}"
SHA="${2:-}"
shift 2 || true
BASE=""
METHOD="merge"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --base) BASE="${2:-}"; shift 2 ;;
    --method) METHOD="${2:-}"; shift 2 ;;
    *) echo "unknown option $1" >&2; exit 2 ;;
  esac
done

[[ "$PR" =~ ^[0-9]+$ ]] || { echo "usage: $0 <pr-number> <reviewed-sha> --base <branch> [--method merge|squash]" >&2; exit 2; }
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "reviewed SHA must be the full 40-character SHA" >&2; exit 2; }
[[ -n "$BASE" ]] || { echo "--base is required (see docs/pilot/PROJECT.md)" >&2; exit 2; }
[[ "$METHOD" == "merge" || "$METHOD" == "squash" ]] || { echo "--method must be merge or squash" >&2; exit 2; }

REPO="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
read -r state base head < <(gh pr view "$PR" --repo "$REPO" \
  --json state,baseRefName,headRefOid --jq '"\(.state) \(.baseRefName) \(.headRefOid)"')

[[ "$state" == "OPEN" ]] || { echo "PR #$PR is $state, not OPEN" >&2; exit 1; }
[[ "$base" == "$BASE" ]] || { echo "PR #$PR targets $base, not $BASE" >&2; exit 1; }
[[ "$head" == "$SHA" ]] || { echo "PR #$PR head is $head, not the reviewed $SHA" >&2; exit 1; }

# All checks must pass (exit 8 = pending, 1 = failure). A PR without any check is refused too.
if ! gh pr checks "$PR" --repo "$REPO" >/dev/null 2>&1; then
  echo "checks are not all green on PR #$PR (or none reported)" >&2
  exit 1
fi

gh pr merge "$PR" --repo "$REPO" "--$METHOD" --match-head-commit "$SHA"
echo "merged PR #$PR at $SHA into $BASE ($METHOD)"
