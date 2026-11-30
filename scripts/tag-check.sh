#!/usr/bin/env bash
# The release guard. Prints the version tag of a commit about to deploy, or fails:
#   staging    needs a v*-staging tag on the commit
#   production needs a v*-prod tag AND a v*-staging tag (it passed staging first)
# Usage: scripts/tag-check.sh <staging|production> [commit]   (commit defaults to HEAD)
# Works the same in GitHub Actions and GitLab CI; it only needs the repository's tags.
set -euo pipefail

env=${1:-}
commit=${2:-HEAD}

newest() {
  git tag --points-at "$commit" | grep -E "^v.+-$1\$" | sort -V | tail -1 || true
}

case $env in
  staging) want=staging ;;
  production) want=prod ;;
  *)
    echo "Usage: $0 <staging|production> [commit]" >&2
    exit 2
    ;;
esac

short=$(git rev-parse --short "$commit")
tag=$(newest "$want")
if [ -z "$tag" ]; then
  echo "::error::Commit $short has no v*-$want tag. Push the tag first, then re-run this pipeline." >&2
  exit 1
fi
if [ "$env" = production ] && [ -z "$(newest staging)" ]; then
  echo "::error::Commit $short was never released to staging (no v*-staging tag). Release it to staging first." >&2
  exit 1
fi
echo "$tag"
