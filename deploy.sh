#!/usr/bin/env bash
#
# Manual deploy for the Ubuntu server (pm2 + next start).
# Mirrors the steps in .github/workflows/deploy.yml.
#
# Usage:
#   ./deploy.sh <pm2-app-name> [--clear-image-cache] [--install]
#   PM2_APP_NAME=<pm2-app-name> ./deploy.sh
#
# --clear-image-cache  Remove .next/cache/images so replaced images
#                      (same file name, new content) show up immediately.
# --install            Force a clean `npm ci` even if package-lock.json
#                      has not changed since the last install.

set -euo pipefail

# Wrapped in main() so bash parses the whole file before running it:
# `git pull` may rewrite this script while it is executing.
main() {

BRANCH="master"
REMOTE="origin"

APP_NAME="${PM2_APP_NAME:-}"
CLEAR_IMAGE_CACHE=false
FORCE_INSTALL=false

for arg in "$@"; do
  case "$arg" in
    --clear-image-cache) CLEAR_IMAGE_CACHE=true ;;
    --install) FORCE_INSTALL=true ;;
    -h|--help)
      sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    -*) echo "Unknown option: $arg" >&2; exit 1 ;;
    *) APP_NAME="$arg" ;;
  esac
done

if [[ -z "$APP_NAME" ]]; then
  echo "Error: pm2 app name is required." >&2
  echo "Usage: ./deploy.sh <pm2-app-name> [--clear-image-cache] [--install]" >&2
  echo "Available pm2 apps:" >&2
  pm2 list >&2 || true
  exit 1
fi

if ! pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  echo "Error: pm2 app \"$APP_NAME\" not found. Check: pm2 list" >&2
  exit 1
fi

# Always run from the project root, wherever the script is called from.
cd "$(dirname "$(readlink -f "$0")")"

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

# npm writes node_modules/.package-lock.json only after an install finishes.
# Reinstall when it is missing (no install yet, or the last one was
# interrupted) or older than package-lock.json (the lockfile changed).
install_deps() {
  local hidden="node_modules/.package-lock.json"
  if [[ "$FORCE_INSTALL" == true ]]; then
    echo "Forced with --install."
  elif [[ ! -f "$hidden" ]]; then
    echo "node_modules is missing or incomplete."
  elif [[ package-lock.json -nt "$hidden" ]]; then
    echo "package-lock.json changed since the last install."
  else
    echo "package-lock.json unchanged: skipping npm ci."
    return 0
  fi
  npm ci --no-audit --no-fund
}

step "Checking working tree"
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "Error: local changes on the server would be overwritten:" >&2
  git status --short --untracked-files=no >&2
  echo "Commit, stash or discard them first." >&2
  exit 1
fi

step "Pulling $REMOTE/$BRANCH"
BEFORE="$(git rev-parse --short HEAD)"
git pull --ff-only "$REMOTE" "$BRANCH"
AFTER="$(git rev-parse --short HEAD)"
if [[ "$BEFORE" == "$AFTER" ]]; then
  echo "Already at $AFTER (no new commits). Rebuilding anyway."
else
  echo "Updated $BEFORE -> $AFTER"
fi

step "Installing dependencies"
install_deps

step "Prisma: generate client and apply migrations"
npx prisma generate
npx prisma migrate deploy

if [[ "$CLEAR_IMAGE_CACHE" == true ]]; then
  step "Clearing Next.js image cache"
  rm -rf .next/cache/images
fi

step "Building"
# `next build` wipes the previous build in .next before compiling, so a
# failed build leaves the site broken. Roll back to the previous commit,
# rebuild it and restart, then report the failure.
if ! npm run build; then
  if [[ "$BEFORE" == "$AFTER" ]]; then
    echo "Error: build failed and there is no previous commit to roll back to." >&2
    exit 1
  fi
  echo "Error: build failed. Rolling back to $BEFORE..." >&2
  git reset --hard "$BEFORE"
  install_deps
  npx prisma generate
  npm run build
  pm2 restart "$APP_NAME" --update-env
  echo "Rolled back to $BEFORE and restarted. $AFTER was NOT deployed." >&2
  exit 1
fi

step "Restarting pm2 app: $APP_NAME"
pm2 restart "$APP_NAME" --update-env

step "Done: $(git log -1 --format='%h %s')"
pm2 describe "$APP_NAME" | grep -E 'status|restarts|uptime' || true
}

main "$@"
