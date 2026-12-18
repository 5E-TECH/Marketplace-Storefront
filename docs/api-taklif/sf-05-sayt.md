# SF-05 asosiy sayt: backendga takliflar (BE-34)

Asosiy sayt (S2) mehmon buyurtmasini BE-34 endpointlari bilan to‘liq ishlatadi. Bu hujjatda dizayn talab qiladigan,
lekin ommaviy API da hali yo‘q narsalar yozilgan. Har bandda: nima kerak, taklif qilingan shakl va backend qo‘shguncha
sayt nima qiladi. Hech bir band buyurtmani to‘xtatmaydi: sayt hozirgi API bilan ishlaydi, maydon paydo bo‘lsa o‘zi
ko‘rsatadi.

Backend: `dev` 0fc5ccb (BE-34). Sinov: lokal backend, 2026-12-05. Qayta tekshirildi: `dev` be908a7, 2026-12-18
(QA 2026-12-16 izohi bo‘yicha 1-, 3- va 4-bandlar yangilandi).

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

**Farq (QA 2026-12-16, 2-mezon).** Posilka 3 kg dan og‘ir bo‘lsa saytdagi yetkazish va «Jami» operator kartasi va
SMS dagidan kam chiqadi. Backend butun posilka og‘irligidan hisoblaydi: 3 kg dan ortiq har boshlangan kg uchun
+4 000 so‘m (`pricing.service.ts` `combinedFor`). Misol, sukut tarif, «Qisman» rejim, 2 kg li tovardan 2 dona:

| | Markazgacha | Eshikkacha |
|---|---|---|
| Sayt (hozir, qatorlardagi eng kattasi) | 30 000 | 50 000 |
| Operator kartasi (`price.totalAmount`) va SMS | 34 000 | 54 000 |

Aralash rejimli savatda (3 kg gacha bo‘lgan «Qisman» va «Alohida» tovarlar) backend tayanch tovarni savat tartibida
tanlaydi (`combinedFor` dagi barqaror saralash). Sayt esa eng kattasini oladi, shuning uchun sayt summasi ko‘p chiqishi
ham mumkin. Savat javobidagi `delivery` bu ikkala farqni ham yo‘qotadi.

**Backend qo‘shgach — sayt tayyor.** Kod o‘zgarmaydi:
- `delivery: { center, address }` va `weightGrams` — savat javobining ildizida, yuqoridagi nomlar bilan. GET, POST,
  PATCH, DELETE javoblarining hammasida bo‘lsin (`cart.service.ts` `toParcel`).
- Savat, rasmiylashtirish va «rahmat» shu `delivery` ni oladi. «Jami» = tovarlar + tanlangan yetkazish
  (`cart-view.ts` `cartSummary`, `orderTotals`). `weightGrams` 3 000 dan katta bo‘lsa savatda «Posilka og‘irligi 4 kg —
  yetkazish narxi og‘irlikka qarab» qatori chiqadi (savat-4).
- Savatda «Vaqtincha yo‘q» qator bo‘lsa, backend hisobi unga ham kirgan bo‘lishi mumkin. Shuning uchun sayt o‘sha
  paytda taxminni ko‘rsatadi. «Buyurtma berish» bosilganda bu qator olib tashlanadi, DELETE javobi esa hisobni
  yangilaydi. Rasmiylashtirish va «rahmat» doim backend hisobini oladi.
- Maydon yo‘q yoki noto‘g‘ri bo‘lsa (manfiy, son emas) sayt hozirgidek taxmin qiladi.
- Qator maydonlari (`price`, `available`, `weightGrams`) hali ishlatilmaydi: qator holati `GET /storefront/products/{id}`
  dan olinadi.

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

**Hozir.** Tugma yashirin (QA 2026-12-16): endpoint yo‘q, har yuborish xato bo‘lardi. Qoldiq 0 bo‘lgan tovar sahifasida
«Vaqtincha yo‘q», narx va «Hozir buyurtma qabul qilinmaydi» qoladi. SMS va’dasi va tugma ostidagi izoh o‘rnida
«Sotuvga qaytganda buyurtmani shu sahifadan berasiz — havolani saqlab qo‘ying.» va shu bo‘limga «Boshqa tovarlarni
ko‘rish» chiqadi. Oyna kodi saqlangan, bitta kalit bilan o‘chirilgan: `NOTIFY_ON_RETURN_ENABLED`
(`src/services/notify.service.ts`).

Yoqish tartibi:
1. Backend endpointni qo‘shadi va ega qaror qiladi.
2. `npm run api:sync`, keyin yo‘lni `contract/pending-endpoints.json` dan o‘chirish (`contract:check` eslatadi).
3. `NOTIFY_ON_RETURN_ENABLED = true`.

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

### 4a. Buyurtma javobida server summasi

**Muammo.** «Rahmat» sahifasidagi «Jami» ostida dizayn matni bor: «Jami savatda ko‘rganingizdek. Operator ham shu
summani aytadi.» / «… SMS da ham shu summa yoziladi.». Sahifa summani savat hisobidan oladi. `POST /storefront/orders`
javobi faqat `{ leadId, confirmMode }` (`site-order.service.ts` `create`, `SiteOrderCreatedDto`): backend hisoblagan
summa qaytmaydi. Og‘ir posilkada savat hisobi operator kartasidagidan kam bo‘lgani uchun (1-band) bu matn hozir har doim
ham to‘g‘ri emas.

**Taklif.**

```jsonc
// POST /storefront/orders → 201
{ "leadId": "86", "confirmMode": "CALL",
  "deliveryFee": 34000,      // tanlangan yetkazish, operator kartasidagi price.deliveryFee bilan bir xil
  "totalAmount": 374000 }    // operator kartasidagi price.totalAmount va SMS dagi summa
```

**Hozir.** Dizayn matni o‘zgarmagan. 1-band qo‘shilgach savat, rasmiylashtirish va «rahmat» summasi operator kartasi
bilan bir xil bo‘ladi va matn to‘g‘ri bo‘ladi. Bu maydonlar qo‘shilsa, «rahmat» sahifasi server summasini ko‘rsatishi
mumkin. Unda summa oraliqda narx o‘zgarsa ham to‘g‘ri bo‘ladi.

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
