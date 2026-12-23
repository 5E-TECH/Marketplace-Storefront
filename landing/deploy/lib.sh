# shellcheck shell=bash
# deploy.sh va rollback.sh uchun umumiy qismlar (SF-09). Alohida ishga tushirilmaydi.
#
# Skriptlar landing papkasida ishlaydi (serverda /home/deploy/marketplace-landing): compose.prod.yaml,
# .env.deploy (CI yozadi) va .env.production (serverda) shu yerda.

# Image nomi va tarmoq — prodda sukutdagi qiymatlar; boshqasi faqat CI sinovi uchun (deploy/selftest.sh).
# shellcheck disable=SC2034 # IMAGE va VERSION_LABEL ni chaqiruvchi skriptlar ishlatadi
IMAGE="${LANDING_IMAGE:-marketplace-landing}"
NETWORK="${LANDING_EDGE_NETWORK:-marketplace_edge}"
# Yangi konteyner javob berishini kutish: 24 × 5 s = 2 daqiqa (storefront deploy’idagi bilan bir xil).
HEALTH_ATTEMPTS="${LANDING_HEALTH_ATTEMPTS:-24}"
HEALTH_DELAY="${LANDING_HEALTH_DELAY:-5}"
VERSION_LABEL='org.opencontainers.image.version'

fail() {
  echo "XATO: $*" >&2
  exit 1
}

compose() {
  docker compose --env-file .env.deploy -f compose.prod.yaml "$@"
}

# .env.deploy dagi qiymat (qo‘lda qo‘shtirnoq bilan yozilgan bo‘lsa ham).
deploy_value() {
  sed -n "s/^$1=//p" .env.deploy | tail -n 1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"
}

# Bir vaqtda faqat bitta deploy yoki orqaga qaytish. Qulf — papkaning o‘zida: rsync --delete uni o‘chira olmaydi.
# LANDING_LOCKED=1 — deploy.sh avtomatik orqaga qaytishni o‘z qulfi ostida chaqirganda.
lock() {
  [ "${LANDING_LOCKED:-}" = 1 ] && return 0
  if ! command -v flock >/dev/null 2>&1; then
    echo "Ogohlantirish: flock yo‘q — parallel deploy’dan himoya yo‘q" >&2
    return 0
  fi
  exec 9<.
  flock -w 900 9 || fail "boshqa deploy yoki orqaga qaytish 15 daqiqadan beri tugamadi"
}

preflight() {
  [ -f compose.prod.yaml ] || fail "compose.prod.yaml topilmadi — skript landing papkasida emas ($(pwd))"
  [ -f .env.deploy ] || fail ".env.deploy yo‘q — CI har deployda yozadi; qo‘lda deployda DEPLOY.md «Sotuvchi sahifasi» bo‘limidagidek yarating"
  [ -n "$(deploy_value API_BASE_URL)" ] || fail ".env.deploy da API_BASE_URL bo‘sh (CI: LANDING_API_BASE_URL o‘zgaruvchisi)"
  [ -n "$(deploy_value APP_VERSION)" ] || fail ".env.deploy da APP_VERSION bo‘sh"
  [ -f .env.production ] || fail ".env.production yo‘q — serverda bir marta yaratiladi (BE-40, DEPLOY.md «Sotuvchi sahifasi»)"
  docker network inspect "$NETWORK" >/dev/null 2>&1 || fail "$NETWORK tarmog‘i yo‘q — avval backend stack’ini ko‘taring"
}

image_exists() {
  docker image inspect "$1" >/dev/null 2>&1
}

# Image yorlig‘idagi versiya (APP_VERSION). Yorliq yo‘q bo‘lsa — bo‘sh.
image_version() {
  local value
  value=$(docker image inspect -f "{{index .Config.Labels \"$VERSION_LABEL\"}}" "$1" 2>/dev/null) || value=''
  [ "$value" = '<no value>' ] && value=''
  printf '%s' "$value"
}

# Hozir deploy qilingan konteynerning image ID si (to‘xtagan bo‘lsa ham). Konteyner yo‘q — bo‘sh.
current_image() {
  local id
  id=$(compose ps -a -q landing 2>/dev/null | head -n 1) || id=''
  [ -n "$id" ] || return 0
  docker inspect -f '{{.Image}}' "$id" 2>/dev/null || true
}

# Konteyner ichidan /healthz: 200 bo‘lsa versiyani chiqaradi, aks holda chiqish kodi 1.
health_version() {
  compose exec -T landing node -e 'fetch("http://127.0.0.1:3003/healthz").then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((j) => console.log(j.version ?? "")).catch(() => process.exit(1))' 2>/dev/null
}

# /healthz 200 va kutilgan versiya. Versiya bo‘sh berilsa — faqat 200.
wait_for_version() {
  local expected="$1" got attempt
  for attempt in $(seq 1 "$HEALTH_ATTEMPTS"); do
    got=''
    if got=$(health_version) && { [ -z "$expected" ] || [ "$got" = "$expected" ]; }; then
      echo "landing sog‘lom: /healthz 200, versiya ${got:-?}"
      return 0
    fi
    echo "Kutilmoqda... ($attempt/$HEALTH_ATTEMPTS${got:+, hozirgi versiya: $got})"
    sleep "$HEALTH_DELAY"
  done
  return 1
}
