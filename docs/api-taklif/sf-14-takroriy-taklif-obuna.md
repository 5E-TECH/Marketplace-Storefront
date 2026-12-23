# SF-14 takroriy taklif, obuna va obunadan chiqish: backendga takliflar (BE-108, BE-109)

Asosiy saytning uchta sahifasi: shaxsiy takroriy xarid taklifi (№27 `sf-takroriy-taklif`, `/taklif/{kalit}`), takliflarga
obuna (№312 `sf-obuna`, `/obuna` va «rahmat» sahifasidagi karta) va reklama xabarlaridan chiqish (№26
`sf-obunadan-chiqish`, `/obunadan-chiqish/{kalit}`). Buyurtma formasiga ixtiyoriy reklama roziligi belgisi qo‘shildi.

BE-108 (rozilik va obunadan chiqish) backend `dev` da bor va to‘liq ishlatiladi. BE-109 (takroriy xarid kampaniyalari)
hali yo‘q — taklif sahifasi va saytdan obuna uchun quyidagi shakl taklif qilinadi. Backend: `dev` 22a9115. Sinov: lokal
backend, 2026-12-23.

## Hozir ishlatiladigan endpointlar (BE-108)

| Endpoint | Qayerda | Kim chaqiradi |
|---|---|---|
| `GET /marketing-consent` | buyurtma formasi, «rahmat», `/obuna`: belgi matni va versiyasi | server (SSR, 5 daqiqa kesh) |
| `POST /storefront/orders` + `marketingConsent`, `marketingConsentVersion` | buyurtma formasi | brauzer → proksi |
| `GET /marketing-consent/unsubscribe/{token}` | `/obunadan-chiqish/{token}`: niqoblangan raqam, holat | server (SSR, mijoz IP si bilan) |
| `POST /marketing-consent/unsubscribe/{token}` | «Obunadan chiqish» tugmasi | brauzer → proksi; JS siz — `POST /api/obuna/chiqish` route handleri |

Qoidalar (BE-108 bilan bir xil):

- Belgi ixtiyoriy, oldindan qo‘yilmagan, oferta roziligidan alohida. Matn serverdan, belgilansa o‘sha `version`
  yuboriladi. Belgilanmasa ikkala maydon ham yuborilmaydi. Matn yuklanmasa belgi chiqmaydi.
- Versiya eskirgan bo‘lsa (400 `details[].field = marketingConsentVersion`) — belgi olinadi, «Rozilik matni yangilandi»
  chiqadi, sahifa yangi matnni oladi. Eski matnga rozilik yozilmaydi.
- Havola o‘zi obunadan chiqarmaydi: sahifa avval `GET`, mijoz tugmani bossa `POST`. Messenjer yoki antivirus havolani
  oldindan ochsa obuna o‘chmaydi. Takror bosish — «Siz allaqachon obunadan chiqqansiz».
- 404 — «Havola ishlamadi». Kalit ko‘rinishi `<id>.<32 belgi>` bo‘lmasa — so‘rovsiz.
- «Qayta obuna»: alohida yo‘l kerak emas. BE-108 qoidasi bo‘yicha formada belgini qayta qo‘ygan raqamning roziligi qayta
  yoziladi — sahifa shuni aytadi.

**Backend sozlamasi (deploy):** `MARKETING_UNSUBSCRIBE_URL=https://<sayt>/obunadan-chiqish` (sayt kalitni oxiriga
qo‘shadi) va `MARKETING_UNSUBSCRIBE_SECRET` (≥ 32 belgi). Ikkalasi bo‘lmasa havola berilmaydi va har kalit 404 bo‘ladi.

## 1. Shaxsiy takroriy xarid taklifi (BE-109, SAYT-4, SAYT-5)

**Kerak:** roziligi bor avvalgi mijozga SMS (keyin Telegram bot) havolasi. Unda o‘sha tovar pastroq narxda, muddatli,
buyurtma bir bosishda beriladi. Narx, muddat va holatni server belgilaydi. Sayt chegirma hisoblamaydi, soatga qaramaydi
(TC1: «narx server bilan bir xil»).

**Taklif:**

```
GET /api/v1/storefront/repeat-offers/{token}            (ochiq; token — havoladagi kalit, 16–128 belgi [A-Za-z0-9._-])
200 RepeatOfferDto {
  "status": "ACTIVE" | "EXPIRED" | "SOLD_OUT" | "ORDERED",
  "expiresAt": "2026-12-27T13:00:00.000Z",
  "phoneMasked": "****4567",                 // to‘liq raqam havolada ochilmaydi
  "product": { "id": "4", "name": "Fen", "imageUrl": "https://…" | null },
  "regularPrice": 189000,                    // saytdagi bugungi narx
  "offerPrice": 159000,                      // takroriy xarid narxi (narxga reklama xarajati qo‘shilmaydi)
  "deliveryFee": 30000 | null,               // avvalgi yetkazish usuli bo‘yicha; null — og‘irlikka qarab
  "whereDeliver": "CENTER" | "ADDRESS",
  "place": { "regionName": "Toshkent shahri", "districtName": "Chilonzor tumani" } | null,   // ko‘cha va uy — yo‘q
  "totalAmount": 189000 | null               // offerPrice + deliveryFee
}
404 { "message": "Taklif topilmadi" }       // kalit noto‘g‘ri (taxmin qilinmasin — bir xil 404)
429                                          // taklif: 20/daqiqa IP bo‘yicha (obunadan chiqish havolasi kabi)

POST /api/v1/storefront/repeat-offers/{token}/order      (ochiq)
body { "consentVersion": "2026-12-03", "deviceId"?: "…" }  // deviceId — sayt proksisi `elchi_did` cookie’sidan
201 { "leadId": "7051", "confirmMode": "CALL", "source": "REPEAT", "merged": false }
400 class-validator (`details: [{ field, error }]`)
404 Taklif topilmadi
409 { "errorCode": "OFFER_EXPIRED" | "OFFER_SOLD_OUT" | "OFFER_ALREADY_ORDERED" }
429
```

- Lid manbai — yangi `LeadSource.REPEAT` («takroriy»; operator navbatida va hisobotda shunday ko‘rinadi — TC5).
  Narx — `offerPrice` (lidda saqlanadi, operator shu narxni aytadi). Sotuvchi ulushi (SAYT-5, 2–3%) — kampaniya qoidasi.
- Manzil — taklif tuzilgan avvalgi buyurtmadagi. Tasdiqlash doim qo‘ng‘iroq: operator manzilni tekshiradi
  (`POST /customer/orders/{id}/repeat` dagi `contact` siz yo‘l kabi).
- Ochiq ariza bo‘lsa yangisi ochilmaydi (`merged: true`, BE-107 qayta buyurtma qoidasi). Bitta taklif — bitta buyurtma
  (`ORDERED`).
- Tovar qoldig‘i 0 bo‘lsa — `SOLD_OUT` (GET da ham, POST da 409 ham).
- Faqat roziligi `GRANTED` raqamlarga yuboriladi (`lead.marketing-consent.recipients`), har SMS da `unsubscribeUrl`,
  `type: customer_marketing` (09:00–18:00 oynasi). Rozilik keyin bekor qilinsa havola ochilaveradimi — ochiq savol
  (taklif: ochiladi, chunki yuborilgan paytda rozilik bor edi; yangi SMS ketmaydi).

**Hozir sayt:** sahifa SSR da `GET` qiladi. Server bu yo‘lni bermasa (404 «Cannot GET …») — «Shaxsiy takliflar hozircha
ishlamaydi», narx va tugma chiqmaydi, katalogga havola. Biznes 404 — «Taklif topilmadi». 5xx/tarmoq — «Qayta urinish».
`ACTIVE` — narxlar (saytdagi narx ustidan chizilgan, taklif narxi, farqi), muddat (Toshkent vaqti), yetkazish, jami,
manzil (viloyat, tuman), oferta roziligi va «Buyurtma berish». `EXPIRED` — tovar sahifasiga, `SOLD_OUT` — katalogga,
`ORDERED` — «Buyurtmalarim» ga havola. 409 kelsa sahifa o‘sha holatga o‘tadi.

**Ochiq savollar:** taklif narxini kim belgilaydi (admin kampaniyasi, №189 `admin-takroriy-xarid`); muddat (taklif: 72
soat); soni 1 dan ko‘p bo‘ladimi (sahifa hozir 1 ta — «bir bosish»); Telegram bot havolasi ham shu kalitmi.

## 2. Saytdan obuna (buyurtmasiz) — `sf-obuna`

**Kerak:** «rahmat» sahifasi (formada belgi qo‘yilmagan bo‘lsa), qadoq varaqasidagi QR va sayt pastidagi «Takliflarga
obuna» havolasidan raqamni takroriy xarid kanaliga yozish.

**Taklif:**

```
POST /api/v1/marketing-consent/subscribe                 (ochiq)
body { "phone": "+998901234567", "textVersion": "marketing-2026-12-22-taklif", "deviceId"?: "…" }
200 { "phoneMasked": "****4567", "subscribed": true, "alreadySubscribed": false }
400 class-validator (phone, textVersion)
429                                                       // taklif: 5/daqiqa IP bo‘yicha
```

Rozilik `source: SITE`, matn versiyasi bilan (`grantMarketingConsent`). **Ochiq savol (ega/yurist):** raqam egasini
tekshirish. Ochiq forma begona raqamni ham yozishi mumkin (BE-108 8-band). Variantlar: (a) tasdiqsiz — BE-108 formadagi
belgi bilan bir xil; (b) SMS dagi tasdiq havolasi (double opt-in) — javob `{ subscribed: false, confirmSent: true }`.

**Hozir sayt:** `SUBSCRIBE_ENABLED = false` (QA 2026-12-16 dagi «Qaytganda xabar bering» qarori kabi — ishlamaydigan
tugma chiqmaydi). «Rahmat» kartasi va `/obuna` sahifasi obuna yo‘lini tushuntiradi: buyurtma formasidagi belgi, har SMS
dagi to‘xtatish havolasi, 09:00–18:00. Rozilik matni oynada serverdan. Kod tayyor: yoqilsa «SMS orqali» oynasi
(rahmat-11, belgi oldindan qo‘yilmagan) va `/obuna` dagi telefon formasi shu yo‘lni chaqiradi. Holatlar: yozildi,
allaqachon obuna, xato (404 «Cannot POST» — ochiq izoh).

## 3. Bu kartaga kirmagan narsalar

- **Mijoz Telegram boti** (BE-109): bot yo‘q. `NEXT_PUBLIC_TELEGRAM_BOT_URL` (`https://t.me/…`) berilsa Telegram
  tugmalari chiqadi, berilmasa — yo‘q.
- **Kabinetdan rozilik** (`GET/PUT /customer/marketing-consent`) — SF-13 taklifi, o‘zgarmagan.
- **STOP javobi** — provayder webhook’i (BE-108 [taklif]), saytga ta’siri yo‘q.
- **Sotuvchi sahifasi formasi** (`landing/`, `POST /leads`) — alohida ilova (SF-01…SF-03), bu kartada o‘zgarmadi.
