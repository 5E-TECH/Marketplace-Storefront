#!/usr/bin/env bash
# Sotuvchi sahifasi deploy’i (SF-09). Serverda, landing papkasida:
#   bash /home/deploy/marketplace-landing/deploy/deploy.sh
# CI `deploy-landing` job’i rsync’dan keyin aynan shu buyruqni chaqiradi; qo‘lda (birinchi deploy, BE-40) ham shu.
#
#  1. Hozir ishlayotgan image → <image>:rollback-previous (birinchi deployda yo‘q; o‘sha versiya qayta
#     deploy qilinsa teg o‘zgarmaydi — aks holda oldingi versiya yo‘qolardi).
#  2. Yangi image build qilinadi (APP_VERSION — .env.deploy). Build yiqilsa ishlayotgan konteynerga tegilmaydi.
#  3. Faqat landing servisi qayta ko‘tariladi.
#  4. Konteyner ichidan /healthz: 200 va yangi versiya, 24 × 5 s. Bo‘lmasa — loglar, avtomatik orqaga qaytish
#     (deploy/rollback.sh) va chiqish kodi 1: job qizil, sayt esa oldingi versiyada ishlab turadi.
#  5. Tegsiz qolgan eski image’lar o‘chiriladi (rollback-previous saqlanadi).
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source-path=SCRIPTDIR source=lib.sh
. deploy/lib.sh

lock
preflight
wanted=$(deploy_value APP_VERSION)

# ── 1. Orqaga qaytish tegi ─────────────────────────────────────────────────────
current=$(current_image)
if [ -z "$current" ] && image_exists "$IMAGE:latest"; then
  current="$IMAGE:latest"
fi
if [ -z "$current" ]; then
  echo "Oldingi image yo‘q — birinchi deploy, orqaga qaytish tegi qo‘yilmadi"
elif [ "$(image_version "$current")" = "$wanted" ]; then
  echo "Versiya $wanted allaqachon deploy qilingan — $IMAGE:rollback-previous o‘zgarmaydi"
else
  docker tag "$current" "$IMAGE:rollback-previous"
  echo "Orqaga qaytish tegi: $IMAGE:rollback-previous = versiya $(image_version "$IMAGE:rollback-previous")"
fi

# ── 2–3. Build va faqat landing’ni qayta ko‘tarish ─────────────────────────────
compose build landing
version=$(image_version "$IMAGE:latest")
[ -n "$version" ] || fail "yangi image’da versiya yorlig‘i yo‘q ($VERSION_LABEL)"
compose up -d --no-deps --no-build --force-recreate landing

# ── 4. Sog‘liq va versiya ──────────────────────────────────────────────────────
if ! wait_for_version "$version"; then
  echo "XATO: yangi versiya ($version) /healthz da javob bermadi" >&2
  compose logs --tail 50 landing >&2 || true
  if image_exists "$IMAGE:rollback-previous" && [ "$(image_version "$IMAGE:rollback-previous")" != "$version" ]; then
    echo "Avtomatik orqaga qaytish: $IMAGE:rollback-previous" >&2
    LANDING_LOCKED=1 bash deploy/rollback.sh || echo "XATO: orqaga qaytish ham o‘tmadi — qo‘lda tekshiring" >&2
  else
    echo "Orqaga qaytadigan oldingi versiya yo‘q" >&2
  fi
  exit 1
fi

# ── 5. Tozalash ────────────────────────────────────────────────────────────────
docker image prune -f >/dev/null || true
echo "Deploy tayyor: versiya $version"
