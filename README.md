# Elchi Market

Next.js App Router, React va TypeScript asosidagi o‘zbekcha sayt: katalog, mahsulot va mehmon savati (lid-sotuv modeli, backend BE-34).

## Ishga tushirish

Node.js 22.15+ (CI: Node.js 24) va npm kerak.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Frontend: http://localhost:3001. `.env.local` ichida backend manzilini belgilang. Katalog, kategoriyalar va mahsulot sahifalari backend ma’lumotidan ishlaydi.

`npm run dev` Turbopack bilan ishlaydi: sahifa birinchi ochilganda bir necha yuz millisekundda compile bo‘ladi (webpack dev’da bir necha soniya). Muammo bo‘lsa eski rejim: `npm run dev:webpack`. Dev server har doim production’dan sekin — saytning haqiqiy tezligini `npm run build && npm start` bilan tekshiring.

```sh
npm run check       # TypeScript, ESLint, regression testlar, production build
npm start           # Production: 3001
npm run start:prod  # Production: 3002
```

## Tuzilishi

- `src/app`: sahifalar va backendga yo‘naltiruvchi API route’lar.
- `src/components`: katalog, mahsulot, savat va 404 interfeysi.
- `src/providers`: umumiy savat holati. Miqdor UI’da darhol yangilanadi, tezkor o‘zgarishlar bitta backend so‘roviga birlashtiriladi.
- `src/services`: mahsulot, kategoriya, banner, qidiruv va mehmon savati adapterlari.
- `src/lib`: HTTP client, mehmon savati kaliti (`x-session-id`), DTO adapterlari va formatterlar.
- `src/types`: frontend domain turlari va backend DTO’lari.
- `tests`: savat, katalog, proksi, SEO va HTTP xatolari bo‘yicha regression testlar.

Katalog serverda yuklanadi va 30 soniyalik revalidation ishlatadi. Bu brauzerda dastlabki qo‘shimcha API so‘rovini olib tashlaydi va mahsulotlarni HTML ichida beradi. Katalog sahifalari qidiruv/filter parametrlarini saqlaydi. Savat javoblari keshlanmaydi.

Productionda ildiz domen Next.js SSR storefrontga, `admin.` subdomen esa alohida kabinet SPA’ga yo‘naltiriladi. Storefront sahifalari indekslanadi, admin kabinet esa `noindex` bilan yopiladi. Reverse-proxy namunasi va tekshiruvlar [DEPLOY.md](DEPLOY.md) ichida.

## Integratsiya holati

Katalog, mahsulot sahifasi va mehmon savati backend API (BE-34) bilan ishlaydi. Endpointlar: [API_CONTRACT.md](API_CONTRACT.md).

Savat kirishsiz: sayt `x-session-id` kalitini o‘zi yaratib, shu qurilmada saqlaydi; hamma tovar bitta posilkada. Do‘kon, kirish, profil, sevimlilar, checkout, buyurtma tarixi, qaytarish va sharhlar SF-04 da olib tashlangan: `/dokon/*` katalogga `301` bilan o‘tadi, qolgan eski yo‘llar `404`. Mehmon buyurtmasi (ism, telefon, manzil) SF-05 da qo‘shiladi.

Mijoz kabineti (SF-13, BE-107): `/kirish` (telefon va SMS kod), `/buyurtmalarim` (shu telefondagi arizalar va buyurtmalar), `/buyurtmalarim/{id}` (holat, narx, trek, «Qayta buyurtma»), `/profil` (telefon, reklama SMS roziligi). Token brauzer skriptiga berilmaydi: kodni tekshiradigan route handler uni HttpOnly `elchi_mijoz` cookie’ga yozadi (≤ 1 soat), proksi va server sahifalari `Authorization: Bearer` qo‘yadi. Backendda hali yo‘q yo‘llar: [docs/api-taklif/sf-13-mijoz-kabineti.md](docs/api-taklif/sf-13-mijoz-kabineti.md).

Reklama roziligi, obuna va takroriy taklif (SF-14, BE-108): buyurtma formasida ixtiyoriy «takliflar haqida SMS» belgisi (oldindan belgilanmagan, matn va versiya `GET /marketing-consent` dan), «rahmat» sahifasida obuna kartasi, `/obuna` (qanday obuna bo‘lish va to‘xtatish, rozilik matni), `/obunadan-chiqish/{kalit}` (SMS dagi havola, JS siz ham ishlaydi), `/taklif/{kalit}` (shaxsiy takroriy xarid narxi). Backendda hali yo‘q yo‘llar (shaxsiy taklif, saytdan alohida obuna) va backend sozlamasi (`MARKETING_UNSUBSCRIBE_URL`): [docs/api-taklif/sf-14-takroriy-taklif-obuna.md](docs/api-taklif/sf-14-takroriy-taklif-obuna.md). Telegram bot manzili — `NEXT_PUBLIC_TELEGRAM_BOT_URL` (`https://t.me/...`; yo‘q bo‘lsa Telegram yo‘li chiqmaydi).

Qurilma belgisi (SF-08, LID-5): sahifa birinchi ochilganda middleware `elchi_did` HttpOnly cookie’sini yozadi (1 yil, SameSite=Lax, HTTPS da Secure; faqat cookie yo‘q yoki buzuq bo‘lsa). Mehmon buyurtmasi proksisi (`/api/backend/storefront/orders`) uni `deviceId` qilib qo‘shadi — backend bir qurilmadan ko‘p arizani tekshiruvga yuboradi (BE-53). Cookie yozilgan birinchi javob `Cache-Control: private` — umumiy keshga tushmaydi.

Obuna formasi, ijtimoiy tarmoq havolalari, manzillar boshqaruvi va marketingdagi reyting/yetkazish da’volari to‘liq biznes integratsiyasini kutmoqda. Statik kategoriya ID’lari backend kategoriyalari bilan moslashtirilishi kerak.

## GitHub

`.gitignore` maxfiy `.env` fayllari, dependency’lar va build natijalarini chiqarib tashlaydi. Faqat `.env.example` commit qilinadi. `.github/workflows/ci.yml` har bir push va pull request uchun tekshiruvlarni bajaradi.

Repository manzili va GitHub yozish huquqi kerak. Mavjud repository bilan ishlaganda avval uning tarixini olish va mos branchda birlashtirish lozim; mavjud tarixni force push bilan almashtirmang.

## Yagona API qatlami

Barcha backend so‘rovlari `src/lib/api.ts` ichidagi `apiRequest` orqali o‘tadi. Sahifa va service’larda to‘g‘ridan-to‘g‘ri `fetch` ishlatishni ESLint taqiqlaydi. SSR backendning `.env.local` dagi `API_BASE_URL` manziliga murojaat qiladi. Brauzer shu domenning `/api/backend/*` yo‘li orqali ishlaydi; backend manzili client bundle’ga kerak emas. Serverdagi shaxsiy so‘rovlarga `headers` orqali cookie/token aniq berilishi kerak; foydalanuvchi sessiyasi global server holatida saqlanmaydi.

```ts
import { apiRequest } from "@/lib/api";
import { validateStorefrontProductsPageDto } from "@/generated/api-validators";

const products = await apiRequest("/storefront/products", {
  params: { page: 1, limit: 5 },
  validate: validateStorefrontProductsPageDto,
});
```

`ApiError` ichida `status`, `message`, `kind` mavjud. `kind`: `network`, `timeout`, `aborted`, `not_found`, `http`, `invalid_response`, `configuration`. Timeout javob tanasini o‘qishni ham qamrab oladi. GET va mutatsiyalar avtomatik takrorlanmaydi. 204/205 bo‘sh javoblar mutatsiyalar uchun qabul qilinadi; katalog javobi sifatida xato beradi.

`/api-test` sahifasi haqiqiy backenddan mahsulotlarni SSR va brauzerda alohida yuklaydi. Natija va xatolar sahifada ko‘rinadi. Production build'da sahifa yopiq (404) — kerak bo‘lsa server `ENABLE_API_TEST=1` bilan ishga tushiriladi.

OpenAPI manbasi, generatsiya buyruqlari va kontraktdagi noaniqliklar: [contract/README.md](contract/README.md).

Haqiqiy backend va Chrome bilan smoke test (alohida terminalda `npm run dev` yoki build qilingan server ishlab tursin):

```sh
npm run test:api:live
# Boshqa frontend porti uchun:
API_TEST_URL=http://127.0.0.1:3101 npm run test:api:live
```

Test Google Chrome (`CHROME_PATH` bilan almashtirish mumkin) orqali mahsulotlarning SSR HTML va brauzerda chiqishini, internet uzilgandagi xatoni va qayta ulanishni tekshiradi. U real backendga bog‘liq bo‘lgani uchun odatiy CI unit testlaridan alohida ishlatiladi.
