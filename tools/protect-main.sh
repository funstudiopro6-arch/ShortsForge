#!/usr/bin/env bash
# Protect the default branch. Needs a token with admin rights on the repository
# (the GitHub App used by CI cannot change protection settings).
#
#   GH_TOKEN=<admin token> ./tools/protect-main.sh
#
# Rules applied:
#   - pull request required (1 approval, stale approvals dismissed)
#   - the "Tests" status checks must pass, branches must be up to date
#   - force pushes and branch deletion blocked
#   - admins are allowed to bypass (remove enforce_admins=false to lock them too)
set -euo pipefail

REPO="${REPO:-funstudiopro6-arch/ShortsForge}"
BRANCH="${BRANCH:-main}"

gh api --method PUT "repos/${REPO}/branches/${BRANCH}/protection" \
  -H "Accept: application/vnd.github+json" \
  -F "required_status_checks[strict]=true" \
  -F "required_status_checks[contexts][]=Tests" \
  -F "enforce_admins=false" \
  -F "required_pull_request_reviews[required_approving_review_count]=1" \
  -F "required_pull_request_reviews[dismiss_stale_reviews]=true" \
  -F "required_pull_request_reviews[require_code_owner_reviews]=false" \
  -F "restrictions=" \
  -F "allow_force_pushes=false" \
  -F "allow_deletions=false" \
  -F "block_creations=false" \
  -F "required_conversation_resolution=true"

echo "Protected ${REPO}@${BRANCH}"
