# Elchi Market API contract

Manba: [`contract/openapi.json`](contract/openapi.json), Elchi Marketplace API 0.1. DTO va validatorlar shu fayldan generatsiya qilinadi. Backend snapshotining ma’lum noaniqliklari: [`contract/README.md`](contract/README.md).

SF-04 dan beri sayt lid-sotuv modelida ishlaydi (backend BE-34): do‘kon, kirish, profil, sevimlilar, checkout, buyurtma tarixi, qaytarish va sharhlar olib tashlangan. Sayt faqat quyidagi ommaviy endpointlarni chaqiradi.

## Transport

Yagona HTTP implementatsiya: `src/lib/api.ts`. Barcha service’lar `apiRequest` orqali ishlaydi.

- SSR: `.env.local` dagi `API_BASE_URL` (`/api/v1` bilan tugaydi), keyin `API_URL` va `NEXT_PUBLIC_API_URL` fallbacklari.
- Brauzer: `/api/backend/*` same-origin proxy. Proksi faqat shu hujjatdagi yo‘llarni ochadi, qolgani `404` (`src/app/api/backend/[...path]/route.ts`).
- `API_TIMEOUT_MS`: server timeouti, standart 10 000 ms. Brauzer uchun standart 15 000 ms. Javob tanasini o‘qish ham shu muddatga kiradi.
- Backend `{ statusCode, message, data }` envelope’i transportda ochiladi. Bare payload ham qo‘llanadi.
- Generatsiya qilingan validatorlar tanlangan DTO javobini tekshiradi. Noto‘g‘ri JSON yoki kontraktga mos kelmagan javob `invalid_response` xatosini beradi.
- Error turlari: `network`, `timeout`, `aborted`, `not_found`, `http`, `invalid_response`, `configuration`.
- 401 da token yangilash yo‘q — sayt kirishsiz ishlaydi.
- Shaxsiy (savat) so‘rovlar keshlanmaydi. Ochiq katalog SSR so‘rovlari service’da 30 soniyalik revalidation ishlatadi.

## Katalog

- `GET /storefront/products` — query: `search`, `categoryId`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, `limit`. Javob: `StorefrontProductsPageDto` — `{ items, total, page, limit, totalPages }`.
- `GET /storefront/products/:id` — `StorefrontProductDetailsDto` (mahsulot + `related[]`, shu kategoriyadan). `:id` — musbat son, aks holda `400`; sotuvda bo‘lmasa `404` → sayt 404 sahifasi.
- `GET /categories` — `CategoryTreeDto[]`; mahsulotdagi `category: { id, name }` sahifa havolasiga (slug) shu daraxtdan bog‘lanadi.
- `GET /storefront/banners` — `StorefrontBannerDto[]`.

`StorefrontProductDto`: `{ id, name, subtitle, description, images[], videoUrl, category, attributes[{ name, value }], isBad, price, deliveryToCenter, deliveryToAddress, inStock }`. Do‘kon, variant, reyting va eski narx yo‘q. `inStock: null` — ombor javob bermadi: tovar sotuvdan chiqarilmaydi, `false` — «Vaqtincha yo‘q». `isBad: true` — «Dori vositasi emas» yozuvi.

Qidiruv takliflari ham `GET /storefront/products?search=…&limit=6` — alohida qidiruv endpointi yo‘q.

## Mehmon savati

Savat kirishsiz, `x-session-id` sarlavhasi bo‘yicha (16–128 belgi: harf, raqam, `-`, `_`). Kalitni sayt o‘zi yaratadi va `localStorage` (`guest_session_id`) da saqlaydi; eski `elchi_cart_session_id` kaliti ko‘chiriladi. Login va savatni birlashtirish yo‘q.

- `GET /storefront/cart`
- `POST /storefront/cart/items` — `{ productId, quantity }` (1–1000)
- `PATCH /storefront/cart/items/:id` — `{ quantity }`
- `DELETE /storefront/cart/items/:id`
- `DELETE /storefront/cart` — savatni tozalash

Har javob — `StorefrontCartDto`: `{ items[{ id, productId, productName, imageUrl, quantity, unitPrice, lineTotal }], totalAmount, totalQuantity }`. Qatordagi nom, rasm va narx savatga qo‘shilgandagi surat — mahsulot alohida so‘ralmaydi. Hamma tovar bitta posilkada (do‘kon bo‘yicha guruh yo‘q).

Eski `/api/cart`, `/api/cart/items`, `/api/cart/items/:id` route’lari moslik uchun saqlangan va shu endpointlarga yo‘naltiriladi.

## Qurilma belgisi (SF-08)

`POST /storefront/orders` tanasidagi `deviceId` (BE-53, `^[A-Za-z0-9_-]{8,64}$`) brauzerdan kelmaydi: proksi uni HttpOnly `elchi_did` cookie’sidan qo‘shadi (`src/lib/backend-proxy.ts`), brauzer yuborgan qiymat olib tashlanadi. Cookie yo‘q yoki formatga mos emas — maydon yuborilmaydi (backend noto‘g‘ri formatga `400` beradi). Cookie’ni `src/middleware.ts` yozadi.

## Mijoz kabineti (SF-13, BE-107)

| Endpoint | Qayerda | Yo‘l |
|---|---|---|
| `POST /customer/auth/otp` | `/kirish`: kod olish, qayta yuborish | proksi |
| `POST /customer/auth/verify` | `/kirish`: kodni tekshirish | `src/app/api/backend/customer/auth/verify/route.ts` |
| `GET /customer/orders?page&limit` | `/buyurtmalarim` | SSR |
| `GET /customer/orders/{id}` | `/buyurtmalarim/{id}` | SSR |
| `POST /customer/orders/{id}/repeat` | «Qayta buyurtma» | proksi (+ `deviceId`) |

Token (`accessToken`, 1 soat, yangilashsiz) brauzerga berilmaydi: verify route’i uni `elchi_mijoz` cookie’ga yozadi (HttpOnly, SameSite=Lax, HTTPS da Secure, Max-Age token muddatidan 30 s kam) va javobda faqat `expiresIn` qoldiradi. Proksi `/customer/*` (kirishdan tashqari) so‘rovlariga cookie’dan `Authorization: Bearer` qo‘yadi, bu cookie boshqa yo‘llarga ketmaydi; backend `401` bersa cookie o‘chiriladi. SSR sahifa `401` olsa `/api/kabinet/chiqish?sabab=muddat` cookie’ni o‘chirib kirishga qaytaradi; «Chiqish» — `POST /api/kabinet/chiqish`.

[taklif] (backendda yo‘q, `contract/pending-endpoints.json`): `GET /customer/profile`, `GET/PUT /customer/marketing-consent`, buyurtmadagi `history` — [docs/api-taklif/sf-13-mijoz-kabineti.md](docs/api-taklif/sf-13-mijoz-kabineti.md). Sahifa 404 da soxta ma’lumot ko‘rsatmaydi.

## Reklama roziligi va takroriy taklif (SF-14, BE-108)

| Endpoint | Qayerda | Yo‘l |
|---|---|---|
| `GET /marketing-consent` | `/buyurtma` belgisi, «rahmat», `/obuna` | SSR (5 daqiqa kesh) |
| `POST /storefront/orders` + `marketingConsent`, `marketingConsentVersion` | buyurtma formasi (faqat belgilansa) | proksi |
| `GET /marketing-consent/unsubscribe/{token}` | `/obunadan-chiqish/{token}` | SSR (+ mijoz IP si) |
| `POST /marketing-consent/unsubscribe/{token}` | «Obunadan chiqish» | proksi; JS siz — `POST /api/obuna/chiqish` → `303` |

Eskirgan versiya (`400`, `marketingConsentVersion`) — belgi olinadi, sahifa yangi matnni oladi. Havola kaliti noto‘g‘ri yoki backendda `MARKETING_UNSUBSCRIBE_SECRET` sozlanmagan — `404` → «Havola ishlamadi».

[taklif] (backendda yo‘q, `contract/pending-endpoints.json`): `GET /storefront/repeat-offers/{token}`, `POST /storefront/repeat-offers/{token}/order` (+ `deviceId`), `POST /marketing-consent/subscribe` — [docs/api-taklif/sf-14-takroriy-taklif-obuna.md](docs/api-taklif/sf-14-takroriy-taklif-obuna.md). Yo‘l yo‘q (`404 Cannot …`) bo‘lsa taklif sahifasi narx ko‘rsatmaydi («Shaxsiy takliflar hozircha ishlamaydi»); saytdan alohida obuna tugmasi o‘chiq (`SUBSCRIBE_ENABLED`).

## Olib tashlangan yo‘llar

- `/dokon/*` → `301` `/katalog` (`next.config.ts`).
- `/login`, `/register`, `/forgot-password`, `/profile/*`, `/orders/*`, `/favorites`, `/checkout/*` — `404` (sf-sayt-404 sahifasi, `noindex`). Mijoz kabineti endi `/kirish`, `/buyurtmalarim`, `/profil` da (SF-13).
- Mehmon buyurtmasi (ism, telefon, manzil → `POST /storefront/orders`) SF-05 da qo‘shiladi.

## Tekshirish

`npm run check`: kontrakt, artifactlar yangiligi, TypeScript, ESLint, unit/regression testlar va production build.
`/api-test`: mock ishlatmasdan haqiqiy backend katalogini SSR va brauzerda yuklaydi.
`npm run test:api:live`: ishlab turgan frontendni Chrome’da tekshiradi; offline va qayta ulanish holatlarini ham qamraydi.
`npm run test:cart:live`: mehmon savati (SF-04 TC3) — qo‘shish, yangilashdan keyin saqlanish, bitta posilka, so‘rovlar `X-Session-Id` bilan.
`npm run test:seo:live`: SSR, canonical, sitemap, `/dokon/abc` → `301`, olib tashlangan yo‘llar `404`.
