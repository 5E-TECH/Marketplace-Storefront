# SF-13 mijoz kabineti: backendga takliflar (BE-107, BE-108)

Asosiy saytning mijoz kabineti (kirish, «Buyurtmalarim», buyurtma, profil) BE-107 endpointlarini to‘liq ishlatadi. Bu
hujjatda sahifalar ro‘yxati (№22–№25) va TZ 6.11 talab qiladigan, lekin API da hali yo‘q narsalar yozilgan. Har bandda:
nima kerak, taklif qilingan shakl va backend qo‘shguncha sayt nima qiladi. Hech bir band kirish va buyurtmalarni
to‘xtatmaydi.

Backend: `dev` 5b740fc (BE-107 birlashtirilgan). Sinov: lokal backend, 2026-12-23.

## Hozir ishlatiladigan endpointlar

| Endpoint | Qayerda | Kim chaqiradi |
|---|---|---|
| `POST /customer/auth/otp` | `/kirish`: kod olish, «Kodni qayta yuborish» | brauzer → proksi |
| `POST /customer/auth/verify` | `/kirish`: kodni tekshirish | brauzer → sayt route handleri (token cookie’ga) |
| `GET /customer/orders?page&limit` | `/buyurtmalarim` | server (SSR), `Authorization: Bearer` |
| `GET /customer/orders/{id}` | `/buyurtmalarim/{id}` | server (SSR) |
| `POST /customer/orders/{id}/repeat` | «Qayta buyurtma» oynasi | brauzer → proksi (Bearer va `deviceId` proksida) |
| `GET /regions/tree` | «Qayta buyurtma»da yangi manzil | server |

Token brauzer JS ga berilmaydi: `POST /api/backend/customer/auth/verify` route handleri backend javobidagi `accessToken`
ni `elchi_mijoz` HttpOnly cookie’ga yozadi (SameSite=Lax, https da Secure, Max-Age — token muddatidan 30 s kam, ≤ 1 soat)
va brauzerga faqat `expiresIn` qaytaradi. Proksi `/customer/*` (kirishdan tashqari) so‘rovlariga cookie’dan
`Authorization: Bearer` qo‘yadi, boshqa yo‘llarga bu cookie umuman o‘tmaydi. Backend 401 bersa cookie o‘chiriladi va
mijoz «Kirish muddati tugadi» bilan `/kirish` ga qaytadi. «Chiqish» — `POST /api/kabinet/chiqish` (cookie o‘chadi).

## 1. Holat tarixi vaqtlari (№24 «holatlar chizig‘i»)

**Kerak:** buyurtma sahifasida har holat qachon bo‘lgani («Tasdiqlandi — 21 dek, 14:05»). `CustomerOrderDto` da faqat
joriy `status` va `createdAt` bor.

**Taklif:** `CustomerOrderDto` ga ixtiyoriy maydon:

```jsonc
"history": [
  { "status": "PENDING",    "at": "2026-12-20T09:12:00.000Z" },
  { "status": "CONFIRMED",  "at": "2026-12-20T10:40:00.000Z" },
  { "status": "IN_TRANSIT", "at": "2026-12-21T08:00:00.000Z" }
]
```

Faqat mijozga ko‘rinadigan holatlar (BE-107 7-band: pul va ombor holatlari «Yetkazildi» ga birlashadi), vaqt bo‘yicha
o‘sib boradi. Ichki sabablar, operator va izohlar kirmaydi.

**Hozir sayt:** chiziqni joriy holatdan quradi (bajarilgan, «· hozir», keyingi), vaqt ko‘rsatmaydi; faqat «Berilgan:
sana». `history` kelsa, chiziq ostiga vaqtlar qo‘shiladi.

## 2. Profil: ism va manzillar (№25)

**Kerak:** profil sahifasida ism va saqlangan manzillar; «Qayta buyurtma»da manzilni tanlash.

**Muammo (BE-107 4-band):** raqam operatorda boshqa odamga o‘tgan bo‘lishi mumkin — yangi egasi eski mijozning uyini
ko‘rmasligi kerak. Shuning uchun taklif cheklangan:

```
GET /api/v1/customer/profile        (Authorization: Bearer)
200 {
  "name": "Aziz" | null,                       // oxirgi buyurtmadagi ism
  "addresses": [                               // oxirgi N oy (taklif: 6 oy) ichidagi buyurtmalardan, takrorsiz, ko‘pi 3 ta
    { "regionName": "Toshkent shahri", "districtName": "Chilonzor tumani",
      "addressLine": "Navoiy ko‘chasi, 12-uy", "whereDeliver": "ADDRESS" | "CENTER" }
  ]
}
401 — token yo‘q/eskirgan (boshqa kabinet yo‘llari kabi)
```

**Ochiq savol (ega):** manzillarni umuman ko‘rsatamizmi (4-band xavfi) yoki faqat «oxirgi manzil bilan qayta buyurtma»
yetarlimi. Ism va manzilni tahrirlash yo‘li taklif qilinmaydi — ular har buyurtmada alohida yoziladi.

**Hozir sayt:** 404 da profil faqat telefonni (token ichidan) ko‘rsatadi va «Ism va manzil har buyurtmada alohida
yoziladi…» izohini beradi. Soxta ma’lumot yo‘q.

## 3. Reklama SMS roziligi kabinetdan (№25, SAYT-4)

**Kerak:** mijoz kabinetda reklama SMS ini o‘chira/yoqa olsin; o‘chirgach keyingi reklama yuborilmasin (TC5).

BE-108 da hamma narsa bor, faqat gateway yo‘li ochilmagan (BE-107 11-band): RPC `lead.marketing-consent.set`
(`source: CABINET`), reklama filtri `lead.marketing-consent.recipients`, obunadan chiqish havolasi, admin bekor qilishi.

**Taklif:**

```
GET /api/v1/customer/marketing-consent          (Authorization: Bearer)
200 { "status": "GRANTED" | "REVOKED" | null,  // null — yozuv yo‘q (reklama yuborilmaydi)
      "grantedAt": string | null, "revokedAt": string | null }

PUT /api/v1/customer/marketing-consent          (Authorization: Bearer)
body { "granted": boolean, "textVersion"?: "marketing-2026-12-22-taklif" }   // telefon — tokendan
200 — GET bilan bir xil javob
400 — granted boolean emas / textVersion noma’lum
401 — token yo‘q/eskirgan
429 — chegaradan oshdi (taklif: daqiqasiga 10)
```

Javob `AdminMarketingConsentDto` ning telefon, `source` va `history` siz qismi (RPC `set` shuni qaytaradi). Yoqishda
`textVersion` berilmasa joriy versiya (RPC hozir shunday qiladi).

**Ochiq savollar:** Telegram orqali reklama (№25 da «SMS va Telegram») — backendda Telegram kanali yo‘q, sahifada faqat
SMS. Yoqishda rozilik matnini (`GET /marketing-consent`) kabinetda ko‘rsatish shartmi — sayt ko‘rsatadi, agar ega
talab qilsa.

**Hozir sayt:** GET 404 bo‘lsa kalit chizilmaydi («o‘chirilgan» deb aldamaslik uchun); o‘rniga «Reklama SMS dagi
«obunadan chiqish» havolasini bosing — keyingi reklamalar yuborilmaydi» izohi. Buyurtma holati, kod va trek SMS lari
rozilikka bog‘liq emasligi yozilgan. Proksi ro‘yxatida `PUT /customer/marketing-consent` bor — backend ochgach sayt
o‘zgarishsiz ishlaydi. `contract/pending-endpoints.json` da uchala yo‘l bor.

## 4. Sahifalar ro‘yxatidagi, lekin bu kartaga kirmagan narsalar

- **Qaytarish so‘rovi** va **elektron chek** (№24 oynalari): API yo‘q (BE-107 10-band — 2-bosqich). Sayt yetkazilgan
  buyurtmada «Qaytarish tartibi» sahifasiga havola beradi.
- **Bekor qilish, manzil o‘zgartirish** mijoz tomonidan — 2-bosqich.
- **Qaytarish muddati** (№24 «qaytarish muddati ichida yoki o‘tgan»): javobda yetkazilgan sana yo‘q — sayt muddatni
  hisoblamaydi. Taklif: `CustomerOrderDto.deliveredAt` (1-banddagi `history` dan ham olinadi).
- **Telegram ulash** va **ma’lumotni o‘chirish so‘rovi** (№25 oynalari): API yo‘q, sahifada chiqmaydi.
- **SMS matni** kirish kodi uchun umumiy (BE-107 9-band) — saytga ta’siri yo‘q.
