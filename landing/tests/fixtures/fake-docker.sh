#!/usr/bin/env bash
# SF-09 testlari uchun soxta `docker` (tests/sf09-deploy.test.mjs): faqat deploy.sh va rollback.sh ishlatadigan
# buyruqlar. Holat $FAKE_DOCKER_STATE papkasida:
#   tags/<nom:teg>   — image ID          images/<ID> — image versiyasi (APP_VERSION yorlig‘i)
#   container        — konteyner image ID si (yo‘q — konteyner yo‘q)
#   networks/<nom>   — tarmoq bor        broken — sog‘lom javob bermaydigan versiyalar (har qatorda bittasi)
#   build-fails      — bo‘lsa build yiqiladi                         calls — chaqirilgan buyruqlar
set -euo pipefail
state="${FAKE_DOCKER_STATE:?FAKE_DOCKER_STATE kerak}"
printf '%s\n' "$*" >> "$state/calls"

# Teg yoki ID → ID; topilmasa — chiqish kodi 1.
resolve() {
  if [ -f "$state/images/$1" ]; then printf '%s' "$1"; return 0; fi
  local tag="$1"
  [[ "$tag" == *:* ]] || tag="$tag:latest"
  [ -f "$state/tags/$tag" ] || return 1
  cat "$state/tags/$tag"
}

case "$1" in
  network)
    [ "$2" = inspect ] && [ -f "$state/networks/$3" ]
    ;;
  tag)
    id=$(resolve "$2")
    printf '%s' "$id" > "$state/tags/$3"
    ;;
  inspect)
    if [ -f "$state/container" ] && [ "${*: -1}" = fake-container ]; then cat "$state/container"; else exit 1; fi
    ;;
  image)
    case "$2" in
      inspect)
        id=$(resolve "${*: -1}")
        if [[ "$*" == *Labels* ]]; then cat "$state/images/$id"; else printf '[{"Id":"%s"}]\n' "$id"; fi
        ;;
      prune)
        for file in "$state"/images/*; do
          id=$(basename "$file")
          if ! grep -qxF "$id" "$state"/tags/* 2>/dev/null && [ "$(cat "$state/container" 2>/dev/null)" != "$id" ]; then rm -f "$file"; fi
        done
        ;;
    esac
    ;;
  compose)
    shift
    env_file=''
    while [[ "$1" == -* ]]; do
      case "$1" in
        --env-file) env_file="$2"; shift 2 ;;
        -f) shift 2 ;;
        *) shift ;;
      esac
    done
    sub="$1"
    image="${LANDING_IMAGE:-marketplace-landing}"
    case "$sub" in
      ps)
        if [ -f "$state/container" ]; then echo fake-container; fi
        ;;
      build)
        if [ -f "$state/build-fails" ]; then echo 'soxta build xatosi' >&2; exit 1; fi
        version=$(sed -n 's/^APP_VERSION=//p' "$env_file" | tail -n 1)
        count=$(( $(cat "$state/builds" 2>/dev/null || echo 0) + 1 ))
        printf '%s' "$count" > "$state/builds"
        id="sha256:img$count-$version"
        printf '%s' "$version" > "$state/images/$id"
        printf '%s' "$id" > "$state/tags/$image:latest"
        ;;
      up)
        cat "$state/tags/$image:latest" > "$state/container"
        ;;
      exec)
        [ -f "$state/container" ]
        version=$(cat "$state/images/$(cat "$state/container")")
        if grep -qxF "$version" "$state/broken" 2>/dev/null; then exit 1; fi
        echo "$version"
        ;;
      logs)
        echo 'soxta konteyner loglari'
        ;;
      *)
        echo "soxta docker: noma’lum compose buyrug‘i: $sub" >&2
        exit 64
        ;;
    esac
    ;;
  *)
    echo "soxta docker: noma’lum buyruq: $*" >&2
    exit 64
    ;;
esac
