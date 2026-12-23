#!/usr/bin/env bash
# SF-09 TC3 sinovi — faqat CI runner’da (landing job’i), haqiqiy docker bilan:
#   deploy A → deploy B (rollback-previous = A) → B qayta (teg o‘zgarmaydi) → rollback.sh → /healthz versiyasi A.
# Prod nomlariga tegmaydi: alohida image, compose loyihasi va tarmoq; landing papkasining vaqtinchalik nusxasida ishlaydi.
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo "Bu sinov faqat CI runner’da ishlaydi (GITHUB_ACTIONS=true)" >&2; exit 2; }

source_dir=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
export LANDING_IMAGE=landing-selftest COMPOSE_PROJECT_NAME=landing-selftest LANDING_EDGE_NETWORK=landing-selftest-edge
export LANDING_HEALTH_DELAY=2

cleanup() {
  (cd "$work" && docker compose --env-file .env.deploy -f compose.prod.yaml down --remove-orphans) >/dev/null 2>&1 || true
  docker network rm "$LANDING_EDGE_NETWORK" >/dev/null 2>&1 || true
  docker image rm "$LANDING_IMAGE:latest" "$LANDING_IMAGE:rollback-previous" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

rsync -a --exclude node_modules/ --exclude .next/ --exclude '.env*' "$source_dir/" "$work/"
cd "$work"
docker network create "$LANDING_EDGE_NETWORK" >/dev/null
printf 'MAINTENANCE=false\n' > .env.production

deploy_as() {
  printf 'API_BASE_URL=http://api-gateway.invalid/api/v1\nAPP_VERSION=%s\n' "$1" > .env.deploy
  bash deploy/deploy.sh
}
# shellcheck source-path=SCRIPTDIR source=lib.sh
. deploy/lib.sh
expect() {
  [ "$2" = "$3" ] || fail "$1: kutilgan «$3», bor «$2»"
  echo "ok - $1"
}

deploy_as selftest-a
expect 'birinchi deploy: /healthz versiyasi' "$(health_version)" selftest-a
if image_exists "$IMAGE:rollback-previous"; then fail "birinchi deployda rollback-previous bo‘lmasligi kerak"; fi
expect "prodda mock yo‘q" "$(compose exec -T landing printenv MOCK_API)" false

deploy_as selftest-b
expect 'ikkinchi deploy: /healthz versiyasi' "$(health_version)" selftest-b
expect 'ikkinchi deploy: rollback-previous' "$(image_version "$IMAGE:rollback-previous")" selftest-a

deploy_as selftest-b
expect "o‘sha versiya qayta: rollback-previous o‘zgarmadi" "$(image_version "$IMAGE:rollback-previous")" selftest-a

bash deploy/rollback.sh
expect 'TC3: orqaga qaytish — /healthz versiyasi' "$(health_version)" selftest-a
expect 'TC3: latest = rollback-previous' "$(image_version "$IMAGE:latest")" selftest-a

echo "SF-09 deploy va orqaga qaytish sinovi o‘tdi"
