#!/usr/bin/env bash
# Sotuvchi sahifasini oldingi versiyaga qaytarish (SF-09 TC3). Serverda:
#   bash /home/deploy/marketplace-landing/deploy/rollback.sh
#
# <image>:rollback-previous → <image>:latest, faqat landing konteyneri qayta ko‘tariladi (build yo‘q, ~10 s), keyin
# konteyner ichidan /healthz 200 va oldingi versiya tekshiriladi. rollback-previous o‘zgarmaydi: qayta chaqirish
# xavfsiz. Keyingi CI deploy’i odatdagidek yangi versiyani chiqaradi (oldingi tegni ishlayotgan image’dan oladi).
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source-path=SCRIPTDIR source=lib.sh
. deploy/lib.sh

lock
preflight
image_exists "$IMAGE:rollback-previous" || fail "$IMAGE:rollback-previous yo‘q — hali birorta yangilanish bo‘lmagan, qaytadigan versiya yo‘q"

target=$(image_version "$IMAGE:rollback-previous")
current=$(current_image)
echo "Orqaga qaytish: ${current:+versiya $(image_version "$current") → }versiya ${target:-?}"

docker tag "$IMAGE:rollback-previous" "$IMAGE:latest"
compose up -d --no-deps --no-build --force-recreate landing

if ! wait_for_version "$target"; then
  compose logs --tail 50 landing >&2 || true
  fail "oldingi versiya (${target:-?}) ham /healthz da javob bermadi"
fi
echo "Orqaga qaytildi: versiya ${target:-?}"
