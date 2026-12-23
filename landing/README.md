# landing/ — sotuvchi sahifasi (SF-01)

Reklama tushadigan sotuvchi sahifasi. Do‘kon saytidan (`../src`) alohida yengil Next.js 15 ilovasi:
provayderlar, savat, sevimlilar va mijoz tokeni yo‘q; o‘z `package.json`, Dockerfile va CI job’i bor;
qidiruvga chiqmaydi (`X-Robots-Tag: noindex, nofollow` va meta robots).

## Ishga tushirish

Node ≥ 22.15 (CI va Docker — Node 24).

```bash
cd landing
npm ci
cp .env.example .env.local   # MOCK_API=true — backendsiz; backend bilan MOCK_API=false va API_BASE_URL
npm run dev                   # http://localhost:3003/k7Qm2x
```

Docker: `docker compose up landing` (shu papkada) → http://localhost:3003/k7Qm2x.

Tekshiruv (CI dagi bilan bir xil): `npm run check` — typecheck, lint, unit testlar, build va smoke
(build qilingan serverni mock bilan ko‘tarib, HTTP orqali tekshiradi).

## Qanday ishlaydi

| Qism | Fayl | Manba |
|---|---|---|
| Havola `/<kod>` → ichki `/v/<s1\|s3>/<kod>` | `src/middleware.ts`, `src/lib/routing.ts` | SF-01; SF-03 da har variant alohida statik HTML bo‘ladi |
| Birinchi kirishda 50/50, 30 kunlik `elchi_variant` cookie (HttpOnly, SameSite=Lax) | `src/lib/variant.ts` | sinov-s1-s3.md «Qanday bo‘linadi»; 30 kun — TZ 01, 9-qoida |
| Ichki `/v/…` yo‘li tashqaridan → 404 | `src/middleware.ts` | variantni havola bilan tanlab bo‘lmasin |
| Sahifa ma’lumoti `GET /landing/:code`; 404 → 404-1 | `src/lib/backend.ts`, `src/app/not-found.tsx` | BE-25 shartnomasi; SF-01 TC3 |
| Backend xatosi → xato-1, serverda (JS siz ham) | `src/app/v/[variant]/[code]/page.tsx` | holat-matnlari.md xato-1 |
| Klik: brauzer → `POST /api/clicks` → backend `POST /clicks` (`variant`, sub1–sub5, utm, fbclid, `_fbp`, `_fbc`, mijoz IP va user agenti) | `src/components/click-tracker.tsx`, `src/app/api/clicks/route.ts`, `src/lib/tracking.ts` | BE-25 `CreateLandingClickDto`; SF-02 |
| `clickId` lid formasi uchun `sessionStorage` da (`elchi_click:<kod>`) | `src/components/click-tracker.tsx` | BE-25 `CreateLeadDto.clickId`; forma SF-02 da |
| Mock: `k7Qm2x` (ochiq), `mockXato` (server xatosi), boshqa kod — 404 | `src/lib/mock.ts` | BE-25 misollari; narx holat-matnlari.md «Sums» |

Matnlar faqat `holat-matnlari.md` dan (`src/lib/texts.ts`). Aloqa telefoni (EQ-05) sozlanmagan bo‘lsa,
telefon bloki chiqmaydi — bo‘sh joy qoldirilmaydi.

## Sotuvchi sahifasi (SF-02)

| Qism | Fayl | Manba |
|---|---|---|
| S1: forma mahsulot sahifasida; S3: forma `/<kod>/buyurtma` qadamida | `src/app/v/[variant]/[code]/page.tsx`, `buyurtma/page.tsx` | holat-matnlari.md:77-91 |
| Narx, yetkazish tanlovi, Jami — tanlov CSS `:has()` bilan, JS siz ham | `src/components/price-block.tsx`, `src/lib/pricing.ts` | narx-1…5 |
| Forma: ism, +998 (2-3-2-2), rozilik, yashirin `website`, variant, clickId, sub/utm | `src/components/lead-form.tsx`, `src/lib/lead-form.ts` | forma-1…13, BE-12 |
| Yuborish: Server Action → backend `POST /leads` (mijoz IP va user agenti bilan); JS siz xato yozilganlar bilan qaytadi | `src/app/actions.ts`, `src/lib/backend.ts` | forma-10, forma-11 |
| «Rahmat»: ism va raqam HttpOnly cookie’dan (URL da emas), dublikat — rahmat-4, ish vaqtidan tashqari — rahmat-3 | `src/app/v/[variant]/[code]/rahmat/page.tsx`, `src/components/thanks-view.tsx` | rahmat-1…6 |
| Piksellar: PageView; Lead faqat «Rahmat» da, bir marta, eventID = lid ID | `src/lib/pixel-events.ts`, `src/components/pixels.tsx` | LID-3, BE-31 |
| Ochiq bo‘lmagan sahifa: forma va Lead yo‘q | `src/components/stopped-view.tsx` | toxtatilgan-1…3 |

Mock kodlar: `k7Qm2x` (oddiy), `mockVideo`, `mockBad`, `mockBepul`, `mockYoq`, `mockHavola`, `mockOlingan`, `mockRoyxat` (viloyat ro‘yxati yuklanmaydi), `mockPiksel` (piksel ID lari bilan, e2e).
Ism «Xato Sinov» — server xatosi, raqam `90 111 11 11` — dublikat.

## Tezlik va kesh (SF-03)

- **Statik sahifa (ISR).** Sotuvchi sahifasi har kod va variant uchun bir marta yasaladi va 60 soniyada yangilanadi [taklif].
  - Middleware variantni `x-elchi-variant` sarlavhasiga yozadi, `next.config.ts` dagi rewrite `/<kod>` ni `/v/<variant>/<kod>` ga yo‘naltiradi.
  - Middleware rewrite'i bilan Next ISR keshini ishlatmaydi, shuning uchun config rewrite qilindi.
  - Mijoz yuborgan sarlavha olib tashlanadi.
- **Kesh.** Sahifa query string, cookie va so‘rov sarlavhalarini o‘qimaydi. sub/utm/fbclid brauzerda o‘qiladi.
  - Javob `Cache-Control: private, no-store`: `/<kod>` manzili ikkala variantda bir xil, CDN ularni ajrata olmaydi.
  - Statik HTML Next serverida har variant yo‘li bo‘yicha alohida saqlanadi.
- **CSS HTML ichida** (`experimental.inlineCss`). Shrift — faqat lotin to‘plami.
- **Tezlik byudjeti:** `npm run test:lighthouse`.
  - Lighthouse mobil profili (sekin 4G, 4× CPU), `devtools` usuli, har variant 3 marta, mediana.
  - Shart: S1 va S3 da LCP ≤ 1500 ms.
- **e2e:** `npm run test:e2e`.
  - Tizimdagi Chrome, `npm i --no-save playwright-core@1.64.1`.
  - Oqim: manzilli forma → «Rahmat» → Lead pikseli, S1 va S3 da.
- Ikkalasi CI dagi `landing` job'ida.

## Huquqiy va tizim sahifalari (SF-07)

| Qism | Fayl | Manba |
|---|---|---|
| `/oferta`, `/maxfiylik`, `/qaytarish` — statik, backendsiz, cookie va piksel yo‘q; CDN keshi 5 daqiqa | `src/app/(huquqiy)/`, `src/lib/legal-texts.ts`, `src/components/legal/` | sf-oferta, sf-maxfiylik, sf-qaytarish-tartibi |
| Rozilik versiyasi = `LEGAL_VERSION` (sahifada «Versiya»), formadagi «Ommaviy oferta» — yangi oynada | `src/lib/legal-texts.ts`, `src/lib/lead-form.ts` | BE-12 `consentVersion` |
| {FOOT}: huquqiy havolalar va «Aloqa» oynasi (telefon sozlangan bo‘lsa) — sotuvchi, tizim va huquqiy sahifalarda | `src/components/site-footer.tsx`, `aloqa-link.tsx` | sf-karkas, karkas-4 |
| 404-1 (noma’lum), 404-2 (o‘chirilgan: backend 410 [taklif]), xato-1/xato-2, to‘xtatilgan V1–V3 | `not-found-view.tsx`, `page-error-view.tsx`, `retry-button.tsx`, `stopped-view.tsx` | sf-landing-404, sf-xato, sf-landing-toxtatilgan |
| Texnik ishlar: `MAINTENANCE=true` (+ ixtiyoriy `MAINTENANCE_ENDS_AT`, masalan `14:00`) — sotuvchi sahifasi yo‘llari `/texnik-ishlar` ni ko‘rsatadi, manzil o‘zgarmaydi; o‘chiq bo‘lsa `/texnik-ishlar` — 404 | `src/lib/maintenance.ts`, `src/middleware.ts`, `src/app/texnik-ishlar/` | sf-texnik-ishlar |

- `MAINTENANCE` va `MAINTENANCE_ENDS_AT` ish paytida o‘qiladi: konteynerni qayta ishga tushirish kifoya, qayta build kerak emas.
- Joy egalari («[huquqiy shaxs — EQ-10]», «[telefon — EQ-05]» va h.k.) mijozga chiqmaydi: qiymat yo‘q bo‘lsa band yoki qator ko‘rsatilmaydi.
- Mock: `mockOchirilgan` — 404-2.
- Backendda hali yo‘q [taklif]:
  - `GET /landing/:code` o‘chirilgan kod uchun 410 (hozir 404 — sahifa 404-1 ni ko‘rsatadi);
  - texnik ishlar holati yoki superadmin sozlamasi (hozir — muhit o‘zgaruvchisi);
  - xaridor oferta/maxfiylik hujjat turi va `consentVersion` ni versiya bo‘yicha tekshirish.

## Qurilma belgisi (SF-08, LID-5)

| Qism | Fayl | Manba |
|---|---|---|
| Birinchi kirishda tasodifiy belgi (16 bayt, base64url — 22 belgi), `elchi_did` cookie: 1 yil [taklif], HttpOnly, SameSite=Lax, HTTPS da Secure. Faqat sotuvchi sahifasi yo‘llarida (`/<kod>`, `/buyurtma`, `/rahmat`) va faqat cookie yo‘q yoki buzuq bo‘lsa | `src/lib/device.ts`, `src/middleware.ts` | BE-53 `LEAD_DEVICE_ID_PATTERN` |
| Lid so‘rovida `deviceId`: Server Action cookie’dan oladi — JS siz yuborishda ham. Yo‘q yoki formatga mos emas — maydon yuborilmaydi (backend 400 bermasin) | `src/app/actions.ts`, `src/lib/lead-form.ts` | BE-53 `CreateLeadDto.deviceId` |

- Huquqiy sahifalarda cookie yozilmaydi: ular CDN da keshlanadi (bitta belgi ko‘p brauzerga tarqalmasin).
- Sahifa va uning statik keshi o‘zgarmaydi, mijozga JS qo‘shilmaydi (SF-03 byudjeti).
- Do‘kon saytida ham shu belgi (`../src/lib/device-id.ts`): domenlar boshqa bo‘lsa cookie alohida, qoida bir xil.

## Prod deploy (SF-09)

Domen — `shop.elchimarket.uz`. To‘liq yo‘riqnoma, secretlar, server ro‘yxati (BE-40) va monitor — [`../DEPLOY.md`](../DEPLOY.md)
«Sotuvchi sahifasi» bo‘limi.

| Qism | Fayl |
|---|---|
| CI: `main` ga har merge → `deploy-landing` job’i (rsync → serverda `deploy/deploy.sh` → tashqaridan `/healthz` va versiya) | `../.github/workflows/ci.yml` |
| Prod stack: `marketplace_edge`, `landing:3003`, tashqi port yo‘q, `MOCK_API: "false"` qotirilgan | `compose.prod.yaml` |
| Deploy: `rollback-previous` tegi → build → faqat landing → `/healthz` 200 va yangi versiya; bo‘lmasa avtomatik orqaga qaytish | `deploy/deploy.sh`, `deploy/lib.sh` |
| Orqaga qaytish: `bash deploy/rollback.sh` (serverda) — `rollback-previous` → `latest`, build siz | `deploy/rollback.sh` |
| `/healthz`: `{status, service, version}`, backendsiz, `Cache-Control: no-store`; `version` — Dockerfile `APP_VERSION` (commit), lokalda `dev` | `src/app/healthz/route.ts`, `Dockerfile` |
| Monitor: backend `scripts/health-monitor.mjs`, `MONITOR_LANDING_URL=https://shop.elchimarket.uz/healthz` (backend `.env.production`) | backend repo |

Sinovlar:
- `tests/sf09-deploy.test.mjs` — deploy va orqaga qaytish mantiqi soxta `docker` bilan (`npm test` ichida).
- `deploy/selftest.sh` — xuddi shu oqim haqiqiy docker bilan, faqat CI dagi `landing` job’ida:
  deploy A → deploy B → orqaga qaytish → `/healthz` versiyasi A.
- Docker smoke — image `APP_VERSION` bilan quriladi, smoke `/healthz` da aynan shu versiyani kutadi (`SMOKE_VERSION`).

## Hali yo‘q (keyingi kartalar)

- Manzil maydonlari (viloyat, tuman, ko‘cha/uy) — SF-06. **Haqiqiy backend manzilsiz lidni 400 bilan rad etadi** — SF-02 SF-06 bilan birga ishga tushadi.
- S3 kompyuterdagi yuqori yopishqoq panel — [taklif] keyinroq; birinchi ekranda tugma bor.
