# Deploy — xaridor sayti (storefront)

Kabinetdan asosiy farqi: bu statik fayllar to'plami emas, **doim ishlab
turadigan Node.js jarayoni**. Sahifalar serverda yasaladi (SSR) — SEO uchun
va Telegram'ga havola tashlanganda mahsulot nomi/narxi/rasmi ko'rinishi uchun.
Shuning uchun uni nginx bilan almashtirib bo'lmaydi.

## Domenlar va reverse proxy

Productionda trafik Docker'ning `marketplace_edge` tarmog‘i orqali uzatiladi:

```
https://<domen>       ──► Caddy ──► storefront:3001 (Next.js SSR)
https://admin.<domen> ──► Caddy ──► frontend:8080   (kabinet SPA)
https://api.<domen>   ──► Caddy ──► api-gateway
```

Storefront compose tashqi port ochmaydi. Backend Caddy konfiguratsiyasiga
[`deploy/Caddyfile`](deploy/Caddyfile) bloklarini qo‘shing va Caddy konteyneriga
`STOREFRONT_DOMAIN` hamda `ADMIN_DOMAIN` qiymatlarini bering. Kabinetdagi
`frontend` va do‘kondagi `storefront` aliaslari bir xil external tarmoqda.

## Nega bu saytga CORS kerak emas

Brauzer backendga **to'g'ridan-to'g'ri murojaat qilmaydi**. Barcha so'rovlar
storefront'ning o'z `/api/backend/*` proxysi orqali ketadi, ya'ni bir xil
origin. Serverdan backendga esa ichki docker nomi bilan boriladi:

```
API_BASE_URL=http://api-gateway:3000/api/v1
```

Bu so'rov tashqi tarmoqqa umuman chiqmaydi. Kabinet boshqacha ishlaydi —
u backendga to'g'ridan-to'g'ri murojaat qiladi va shuning uchun unga
`CORS_ORIGINS` kerak.

## Muhit o'zgaruvchilari

`.env.production` serverda turadi va repo'ga **commit qilinmaydi** —
namunasi `.env.production.example` da.

| O'zgaruvchi | Vaqti | Izoh |
| --- | --- | --- |
| `API_BASE_URL` | ishlash | Backend manzili. O'zgartirish uchun qayta build SHART EMAS |
| `API_TIMEOUT_MS` | ishlash | SSR so'rovi kutish muddati |
| `NEXT_PUBLIC_SITE_URL` | build | Kanonik havola va `og:url` |
| `STOREFRONT_DOMAIN` | Caddy | Ildiz domen, masalan `elchimarket.uz` |
| `ADMIN_DOMAIN` | Caddy | Kabinet subdomeni, masalan `admin.elchimarket.uz` |

> `next.config.ts` rasm hostini (`images.remotePatterns`) **build vaqtida**
> o'qiydi, shuning uchun `API_BASE_URL` compose'da `build.args` sifatida ham
> uzatiladi. Rasm hosti o'zgarsa qayta build kerak.

## Qo'lda deploy

```bash
cd /home/deploy/marketplace-storefront
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

## Avtomatik deploy

`main` ga push bo'lganda CI: `npm run check` (kontrakt, tiplar, lint, test,
build) → docker image quriladi → server yangilanadi → `/healthz` tekshiriladi.

Deploy job **secretlar qo'yilmaguncha o'zini o'tkazib yuboradi** (har push'da
qizil bo'lib turmasligi uchun). Kerakli secretlar — `Settings → Secrets and
variables → Actions`:

| Secret | Qiymat |
| --- | --- |
| `DEPLOY_HOST` | Server IP yoki domeni |
| `DEPLOY_USER` | SSH foydalanuvchi (`deploy`) |
| `DEPLOY_SSH_KEY` | Xususiy kalit, **base64** ko'rinishida |
| `DEPLOY_KNOWN_HOSTS` | `ssh-keyscan -H <host>` natijasi |

```bash
base64 -w0 ~/.ssh/deploy_key      # DEPLOY_SSH_KEY
ssh-keyscan -H 169.58.98.223      # DEPLOY_KNOWN_HOSTS
```

## Tekshirish

```bash
curl -s https://elchimarket.uz/healthz             # {"status":"ok",...}
curl -s https://elchimarket.uz/product/6 | grep '<title>'
curl -s https://elchimarket.uz/robots.txt
curl -I https://admin.elchimarket.uz/ | grep -i x-robots-tag
docker compose -f docker-compose.prod.yml logs -f storefront
```

## Orqaga qaytarish

Deploydan oldin joriy image teglab qo'yiladi:

```bash
docker tag marketplace-storefront:latest marketplace-storefront:rollback-$(date +%Y%m%d)
# qaytarish:
docker tag marketplace-storefront:rollback-YYYYMMDD marketplace-storefront:latest
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

## Ko'p uchraydigan xatolar

| Belgi | Sabab va yechim |
| --- | --- |
| `network marketplace_edge not found` | Avval backend stack'ini ko'taring |
| Sahifa ochiladi, mahsulot yo'q | `API_BASE_URL` noto'g'ri yoki backend yiqilgan — `/healthz` baribir 200 qaytaradi, chunki u backendga bog'liq emas |
| Rasm ko'rinmaydi | Rasm hosti build vaqtida yozilgan; `API_BASE_URL` o'zgargan bo'lsa qayta build kerak |
| Konteyner qayta-qayta ishga tushadi | `docker compose logs storefront` — odatda `.env.production` da majburiy qiymat yo'q |

---

# Sotuvchi sahifasi (landing) — `shop.elchimarket.uz` (SF-09)

`landing/` — alohida Next.js ilova, alohida image va alohida konteyner. Domen — `shop.elchimarket.uz`
(EQ-05, ega qarori 2026-12-22). Birinchi deploy va server tomoni (Cloudflare hostname, papka,
`.env.production`) — BE-40, Dilshod. Keyingi har `main` ga merge — CI orqali avtomatik.

```
https://shop.elchimarket.uz ──► Cloudflare ──► cloudflared ──► landing:3003 ──► api-gateway:3000
                                               (marketplace_edge tarmog‘i, tashqi port yo‘q)
```

Cloudflare Tunnel landing’ga **to‘g‘ridan-to‘g‘ri** boradi (storefront kabi, Caddy’siz): landing mijoz
IP sini `X-Forwarded-For` da o‘zgartirmay gateway’ga uzatadi (BE-40 TC6 zanjiri).

## Avtomatik deploy — CI `deploy-landing`

Faqat `main` ga push’da, `check` va `landing` job’lari o‘tgandan keyin. Storefront deploy’idan keyin
navbat bilan ishlaydi (serverda ikki Next build bir vaqtda yurmasin), lekin unga bog‘liq emas.

1. Secretlar va o‘zgaruvchilar tekshiriladi — yetishmasa nomi bilan aytiladi, job qizil.
2. `landing/.env.deploy` yoziladi: `API_BASE_URL` (o‘zgaruvchidan) va `APP_VERSION` (commit, 12 belgi).
3. `landing/` → `/home/deploy/marketplace-landing/` (rsync `--delete`, `.env.production*` dan tashqari).
4. Serverda `bash deploy/deploy.sh`:
   - hozir ishlayotgan image → `marketplace-landing:rollback-previous` (birinchi deployda yo‘q; o‘sha
     versiya qayta deploy qilinsa teg o‘zgarmaydi);
   - yangi image build (`compose.prod.yaml`); build yiqilsa ishlayotgan konteynerga tegilmaydi;
   - faqat `landing` servisi qayta ko‘tariladi;
   - konteyner ichidan `/healthz` — 200 va **yangi versiya**, 24 × 5 s;
   - javob bo‘lmasa: loglar, **avtomatik orqaga qaytish** (`deploy/rollback.sh`), job qizil;
   - tegsiz eski image’lar o‘chiriladi (`rollback-previous` saqlanadi).
5. Tashqaridan: `https://shop.elchimarket.uz/healthz` — 200 va yangi versiya (TC1).

`/healthz` backendga murojaat qilmaydi va keshlanmaydi:
`{"status":"ok","service":"landing","version":"<commit>"}`.

### Secretlar va o‘zgaruvchilar (GitHub → Settings → Secrets and variables → Actions)

| Nomi | Turi | Qiymat |
| --- | --- | --- |
| `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` | secret | storefront deploy bilan **umumiy** (yuqorida) |
| `LANDING_PUBLIC_URL` | variable | `https://shop.elchimarket.uz` — tashqi tekshiruv |
| `LANDING_API_BASE_URL` | variable | `http://api-gateway:3000/api/v1` — ichki tarmoq orqali backend |

O‘zgaruvchilar `production` environment’ida yoki repo darajasida bo‘lishi mumkin (job `environment: production`).

### Serverdagi fayllar — `/home/deploy/marketplace-landing/`

| Fayl | Kim yozadi | Mazmuni |
| --- | --- | --- |
| `compose.prod.yaml`, `deploy/*.sh`, manba | CI (rsync) | repo’dagi `landing/` |
| `.env.deploy` | CI, har deployda | `API_BASE_URL`, `APP_VERSION` |
| `.env.production` | server (Dilshod), bir marta | ish paytidagi sozlamalar — pastda |

`compose.prod.yaml` da `MOCK_API: "false"`, `NODE_ENV`, `PORT=3003` qotirilgan — `.env.production` ularni
o‘zgartira olmaydi. Aloqa telefoni (`NEXT_PUBLIC_SUPPORT_PHONE`) ega qarori bilan bo‘sh — telefon bloki chiqmaydi.

```bash
# .env.production (chmod 600). Backend manzili bu yerda EMAS — u .env.deploy da (CI o‘zgaruvchisi).
MAINTENANCE=false        # true — sotuvchi sahifalari o‘rnida «texnik ishlar» (qayta build siz, faqat qayta ko‘tarish)
MAINTENANCE_ENDS_AT=     # ixtiyoriy, masalan 14:00
API_TIMEOUT_MS=10000
```

> rsync `--delete` bilan ishlaydi: papkaga `.env.production` dan boshqa qo‘lda fayl qo‘ymang — keyingi deployda o‘chadi.

## Server tomoni — Dilshod uchun ro‘yxat (BE-40)

- [ ] **Cloudflare Zero Trust → Tunnels → (backend tunneli) → Public Hostname:** `shop.elchimarket.uz` →
      Service `HTTP`, URL `landing:3003`. Tunnel backend stack’idagi `cloudflared` konteyneri, u
      `marketplace_edge` da — `landing` nomi shu tarmoqda topiladi.
- [ ] Cloudflare: `shop.elchimarket.uz/healthz` uchun «Cache Everything» yoki bot/WAF tekshiruvi bo‘lmasin
      (monitor serverdan so‘raydi; challenge bo‘lsa 403 — yolg‘on ogohlantirish).
- [ ] Papka va sozlamalar (deploy foydalanuvchisi):
      ```bash
      install -d -m 750 /home/deploy/marketplace-landing
      cd /home/deploy/marketplace-landing
      printf 'MAINTENANCE=false\nMAINTENANCE_ENDS_AT=\nAPI_TIMEOUT_MS=10000\n' > .env.production
      chmod 600 .env.production
      ```
- [ ] `marketplace_edge` tarmog‘i bor (backend stack’i yaratadi), `deploy` foydalanuvchisi `docker` guruhida
      (storefront deploy’i bilan bir xil), serverda `flock` bor (util-linux).
- [ ] GitHub o‘zgaruvchilari: `LANDING_PUBLIC_URL`, `LANDING_API_BASE_URL` (jadval yuqorida).
- [ ] **Birinchi deploy (qo‘lda).** `main` nusxasidan (CI dagi bilan bir xil yo‘l):
      ```bash
      # o‘z kompyuteringizda, repo ildizida (main)
      rsync -az --delete --exclude '.env*' --exclude 'node_modules/' --exclude '.next/' --exclude 'test-results/' \
        landing/ deploy@<server>:/home/deploy/marketplace-landing/
      # serverda
      cd /home/deploy/marketplace-landing
      printf 'API_BASE_URL=http://api-gateway:3000/api/v1\nAPP_VERSION=%s\n' "$(date +%Y%m%d%H%M)-qolda" > .env.deploy
      bash deploy/deploy.sh
      curl -s https://shop.elchimarket.uz/healthz
      ```
      Keyingi deploy’lar — CI (`main` ga merge, storefront `main` relizi — ega OK, EQ-13).
- [ ] **Monitor (backend stack’i).** Backend `.env.production` ga qo‘shing va monitorni qayta yarating:
      ```bash
      MONITOR_LANDING_URL=https://shop.elchimarket.uz/healthz
      # backend papkasida
      docker compose --env-file .env.production -f docker-compose.prod.yml up -d --force-recreate monitor
      ```
      Monitor (`scripts/health-monitor.mjs`, backend repo) har `MONITOR_INTERVAL_MS` (30 s) da so‘raydi,
      `MONITOR_FAILURE_THRESHOLD` (3) marta ketma-ket javob bo‘lmasa `ALERT_WEBHOOK_URL` ga
      «sotuvchi sahifasi: …» xabari ketadi. `monitor` konteyneri `marketplace_edge` da emas — shuning
      uchun ichki `landing:3003` emas, tashqi manzil (butun zanjirni ham tekshiradi).
- [ ] `LANDING_REVALIDATE_URL` (backend) bo‘sh qoladi: landing’da qabul qiluvchi yo‘q, sahifa 60 s da o‘zi yangilanadi.

## Orqaga qaytarish (TC3)

```bash
cd /home/deploy/marketplace-landing
bash deploy/rollback.sh
# Orqaga qaytish: versiya <yangi> → versiya <oldingi> ... Orqaga qaytildi: versiya <oldingi>
curl -s https://shop.elchimarket.uz/healthz      # "version" — oldingi commit
```

`marketplace-landing:rollback-previous` → `:latest`, faqat landing qayta ko‘tariladi (build yo‘q), keyin
`/healthz` 200 va oldingi versiya tekshiriladi. Teg o‘zgarmaydi — qayta chaqirish xavfsiz. Yangi versiyaga
qaytish — CI job’ini qayta ishga tushirish yoki keyingi merge. Deploy’da yangi versiya javob bermasa
xuddi shu skript avtomatik ishlaydi.

## Tekshirish (prodda)

```bash
curl -s https://shop.elchimarket.uz/healthz                      # TC1: 200, version = main commit
curl -sI https://shop.elchimarket.uz/<kod> | grep -i x-robots-tag  # noindex, nofollow

# TC2: Lighthouse mobil (sekin 4G, 4× CPU), LCP ≤ 1500 ms — S1 va S3. Test kodi bilan:
# sahifa JS i klik yozadi, haqiqiy reklama kodini ishlatmang.
cd landing && SMOKE_URL=https://shop.elchimarket.uz LIGHTHOUSE_CODE=<test-kod> npm run test:lighthouse

# TC4: landing to‘xtatiladi → ~1,5 daqiqada monitor ogohlantiradi → qayta yoqiladi
cd /home/deploy/marketplace-landing
docker compose --env-file .env.deploy -f compose.prod.yaml stop landing
docker compose --env-file .env.deploy -f compose.prod.yaml start landing
docker compose --env-file .env.deploy -f compose.prod.yaml logs -f landing
```

## Ko‘p uchraydigan xatolar (landing)

| Belgi | Sabab va yechim |
| --- | --- |
| `Landing deploy sozlamalari yo'q: LANDING_...` | GitHub o‘zgaruvchisi qo‘yilmagan (jadval yuqorida) |
| `.env.production yo‘q` | Serverda bir marta yaratiladi (Dilshod ro‘yxati) |
| `marketplace_edge tarmog‘i yo‘q` | Avval backend stack’ini ko‘taring |
| Konteyner sog‘lom, tashqi tekshiruv yiqildi | Cloudflare Public Hostname yo‘q yoki boshqa servisga qaragan; `/healthz` keshlangan |
| `yangi versiya (...) /healthz da javob bermadi` | Avtomatik orqaga qaytildi; job logidagi `docker compose logs` qismini o‘qing |
| Sahifa ochiladi, «xato» ko‘rsatadi | `LANDING_API_BASE_URL` noto‘g‘ri yoki backend yiqilgan — `/healthz` baribir 200 (backendga bog‘liq emas) |
| `docker compose ...` «API_BASE_URL kerak» | Buyruq `--env-file .env.deploy` siz berilgan |
