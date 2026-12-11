# SF-05 asosiy sayt: backendga takliflar (BE-34)

Asosiy sayt (S2) mehmon buyurtmasini BE-34 endpointlari bilan to‘liq ishlatadi. Bu hujjatda dizayn talab qiladigan,
lekin ommaviy API da hali yo‘q narsalar yozilgan. Har bandda: nima kerak, taklif qilingan shakl va backend qo‘shguncha
sayt nima qiladi. Hech bir band buyurtmani to‘xtatmaydi: sayt hozirgi API bilan ishlaydi, maydon paydo bo‘lsa o‘zi
ko‘rsatadi.

Backend: `dev` 0fc5ccb (BE-34). Sinov: lokal backend, 2026-12-05.

## Hozir ishlatiladigan endpointlar

| Endpoint | Qayerda |
|---|---|
| `GET /categories`, `GET /storefront/banners` | sarlavha, menyu, bosh sahifa |
| `GET /storefront/products` (`categoryId`, `search`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, `limit`) | bosh sahifa, katalog, bo‘lim, qidiruv |
| `GET /storefront/products/{id}` | mahsulot sahifasi, savat qatorining joriy holati |
| `GET/POST/PATCH/DELETE /storefront/cart…` (`x-session-id`) | savat |
| `GET /regions/tree` | rasmiylashtirish: viloyat va tuman |
| `POST /storefront/orders` | mehmon buyurtmasi → lid |
| `POST /storefront/orders/confirm` | SMS havola sahifasi `/buyurtma/tasdiq/{token}` |

Brauzer backendga faqat `/api/backend/*` proksi orqali boradi. Proksi ro‘yxati
`src/app/api/backend/[...path]/route.ts` da. Unda faqat jadvaldagi kategoriya va storefront yo‘llari hamda 3-banddagi
`notify` bor. `/regions/tree` brauzerdan so‘ralmaydi, uni faqat server oladi.

## 1. Savat qatorida joriy narx, qoldiq va posilka yetkazishi (BE-34 savol 2)

**Muammo.** `GET /storefront/cart` qatorida `unitPrice` savatga qo‘shilgan paytdagi narx. Qatorda tovar hozir sotuvdami
yoki yo‘qmi ko‘rinmaydi. Savatda butun posilkaning yetkazish narxi va og‘irligi ham yo‘q. Backend buyurtmani
`PricingService.combinedDelivery` bilan hisoblaydi, lekin bu hisob ommaviy API da yo‘q.

**Taklif.**

```jsonc
// GET /storefront/cart
{
  "items": [
    { "productId": "4", "quantity": 1, "unitPrice": 159000,
      "price": 159000,          // hozirgi narx
      "available": true,        // sotuvda va qoldiq yetadi
      "weightGrams": 600 }
  ],
  "delivery": { "center": 30000, "address": 50000 },   // combinedDelivery, butun posilka
  "weightGrams": 1200
}
```

**Hozir.** Sayt har qator uchun `GET /storefront/products/{id}` so‘raydi.
- 404 yoki `inStock: false` bo‘lsa qator «Vaqtincha yo‘q» bo‘ladi va buyurtmaga kirmaydi.
- Narx o‘zgargan bo‘lsa «Narx yangilandi» chiqadi.
- Yetkazish narxi sifatida mavjud qatorlardagi eng katta `deliveryToCenter` / `deliveryToAddress` olinadi.
- Og‘irlik ko‘rsatilmaydi.

## 2. Tovar og‘irligi `weightGrams`

**Muammo.** Dizayn 3 kg dan og‘ir tovar kartasida «· 5.6 kg» ko‘rsatadi (sf-karkas, NRX-7). Savatda posilka og‘irligi
ham ko‘rinadi.

**Taklif.** `GET /storefront/products` va `GET /storefront/products/{id}` javobiga `weightGrams: number | null` qo‘shish.

**Hozir.** Og‘irlik chiqmaydi. Maydon paydo bo‘lsa sayt uni o‘zi ko‘rsatadi (`product.service.ts`).

## 3. «Qaytganda xabar bering» (60-qaror, sf-sayt-mahsulot mah-1, mah-2)

**Taklif.**

```
POST /storefront/products/{id}/notify
{ "phone": "+998901234567", "consent": true }
→ 204
```

- Bitta raqam bitta tovarga bir marta yoziladi. Takror so‘rov ham 204 qaytaradi.
- Tovar sotuvga qaytganda bitta SMS ketadi.
- Throttle — buyurtma bilan bir xil.

**Hozir.** Oyna tayyor. Endpoint yo‘qligi uchun 404 keladi va oyna xatoni tushuntiradi. Yo‘l
`contract/pending-endpoints.json` da turibdi: `contract:check` buni ogohlantirish sifatida ko‘rsatadi. Backend
qo‘shgach, yo‘lni shu ro‘yxatdan o‘chirish kerak.

## 4. Rahmat sahifasi: SMS ni qayta yuborish, raqamni tuzatish, takroriy ariza (sq-2, sq-4, sq-10)

**Muammo.** Dizaynda «SMS kelmadimi? Qayta yuborish» (sq-4) va «Raqamni tuzatish» (sq-10) bor. Bir xil ariza takror
yuborilsa «Bu ariza avval qabul qilingan» belgisi chiqadi (sq-2). Buyurtma javobi faqat `{ leadId, confirmMode }`.
Mehmonning bu arizaga huquqini tasdiqlaydigan kalit ham yo‘q.

**Taklif.**

```jsonc
// POST /storefront/orders → 201
{ "leadId": "86", "confirmMode": "SMS",
  "duplicate": false,          // sq-2: shu raqamdan ochiq ariza bor edi va unga bog‘landi
  "orderToken": "…" }          // 30 daqiqalik kalit, faqat shu ariza uchun

POST  /storefront/orders/{leadId}/sms    { "orderToken": "…" }                      → 204   // sq-4, 60 s da 1 marta
PATCH /storefront/orders/{leadId}/phone  { "orderToken": "…", "phone": "+998…" }    → 200   // sq-10, lid NEW bo‘lsa
```

**Hozir.** Bu tugmalar va belgi chiqmaydi. Rahmat sahifasi qo‘ng‘iroq yoki SMS holatini ko‘rsatadi. SMS so‘ralib
backend `CALL` qaytarsa, sq-3 izohi chiqadi.

## 5. To‘plamlar, kategoriya rasmlari, tavsiyalar (BE-34 savol 1)

| Dizayn | Taklif | Hozir |
|---|---|---|
| Bosh sahifa to‘plamlari «Oshxona uchun», «Sovg‘a uchun» (bosh-3) | `GET /storefront/collections` → `[{ id, title, href, total, productIds[] }]` | birinchi bo‘limlar va ulardagi sotuvdagi 4 tadan tovar |
| Rasmli kategoriyalar (bosh-2), menyudagi bo‘lim rasmi | `GET /categories` da `imageUrl` | `iconUrl` yoki nom bo‘yicha belgi; menyuda bo‘limdagi birinchi tovar rasmi |
| «Yana qo‘shasizmi?», «Shu bo‘limdan», «Balki bular kerakdir» | `GET /storefront/products/{id}/recommendations?limit=8` | yangi 24 tovar ichidan: shu bo‘lim, sotuvda, arzonlari oldin |
| Banner slaydi: yorliq, narx, mini rasmlar (bosh-1) | bannerda `kicker`, `priceText` yoki bog‘langan `productId` / `categoryId` | `linkUrl` mahsulot yoki bo‘limga olib borsa, ma’lumot o‘sha yerdan olinadi |

## 6. Katalog

- **Narx oralig‘i.** «Hech narsa topilmadi» holatida dizaynda «Bu bo‘limda narxlar: 221 000 – 414 000 so‘m» qatori
  bor (katalog-3). Taklif: ro‘yxat javobiga `priceRange: { min, max }` qo‘shish. U filtrsiz, shu bo‘lim yoki qidiruv
  bo‘yicha hisoblanadi. Hozir bu qator chiqmaydi.
- **Bola bo‘limlar.** `categoryId` faqat shu bo‘limning o‘zini qaytaradi, bola bo‘limlarni qamramaydi. Taklif:
  `includeChildren=true` parametri.
- **Tartib.** «Sotuvdagilar oldin» tartibi yo‘q. Taklif: `sort=inStock:desc,createdAt:desc`. Hozir sayt sotuvdagilarni
  faqat bitta sahifa ichida oldinga qo‘yadi (`inStockFirst`).
- **Yetkazish filtri.** «Yetkazish» filtr guruhi chiqmaydi: hamma tovar ikkala usulda ham yetkaziladi (ega qarori).

## 7. Sotuvdan olingan tovar (mah-3)

**Muammo.** `GET /storefront/products/{id}` olib tashlangan tovar uchun 404 qaytaradi va bo‘limini aytmaydi. Dizayn
«Shu bo‘limdan» tavsiyasini so‘raydi.

**Taklif.** 410 qaytarish va javobga `{ category: { id, name, slug } }` qo‘shish.

**Hozir.** «Tovar sotuvda emas» sahifasida katalog havolasi va hozir sotuvdagi tovarlar chiqadi.

## 8. SMS havolasi va JS siz tasdiqlash

- **Havola manzili.** `SITE_ORDER_CONFIRM_URL` saytda `https://<sayt>/buyurtma/tasdiq` bo‘lishi kerak. Havola
  `/buyurtma/tasdiq/<43 belgi>` ko‘rinishida. Sahifa ochilgach brauzer `POST /storefront/orders/confirm` yuboradi.
  SMS ilovasi havolani oldindan ochsa ham buyurtma o‘zi tasdiqlanmaydi.
- **JS siz tasdiqlash.** JS o‘chiq bo‘lsa «Buyurtmani tasdiqlash» tugmasi bor. U oddiy forma bilan sayt serveriga
  (`/api/buyurtma/tasdiq`) yuboradi, server esa confirm ni chaqiradi. Sayt mijozning `X-Forwarded-For` va
  `User-Agent` sarlavhalarini uzatadi. Backend confirm throttle ini (5/daq) shu sarlavha bo‘yicha hisoblamasa, hamma
  JS siz mijoz bitta IP ga tushadi. Taklif: gateway ishonchli proksidan kelgan XFF ni hisobga olsin.

## 9. Huquqiy sahifalar

- `/oferta`, `/maxfiylik`, `/qaytarish` matni SF-07 landing bilan bir xil.
- Versiya `2026-12-03` — buyurtmadagi `consentVersion` bilan bitta qiymat (`src/lib/legal.ts`).
- «[…]» joylar (EQ-05, EQ-06, EQ-10) chiqmaydi.
- «PDF yuklab olish» yo‘q: PDF fayl yo‘q.
- Qaytarishdagi «Yetkazish va to‘lov» havolasi chiqmaydi: bu sahifa SF-05 da yo‘q.
- Ega yoki yurist javobidan keyin matn `src/lib/legal-texts.ts` da almashtiriladi. Shunda ikkala ilovada versiya
  kaliti yangilanadi.
