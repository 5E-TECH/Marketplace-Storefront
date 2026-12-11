/**
 * SF-07 (M1) huquqiy va tizim sahifalari matnlari — dizayn taxtalaridan harfma-harf.
 * Taxtalar: elchi-lid-sotuv/docs/dizayn/storefront-yonalishlar/project/sf-*.dc.html; holatlar:
 * holat-matnlari.md:544-787, o‘zgarishlar 5-bo‘lim (:817-844).
 * Ega yoki yurist javobini kutayotgan «[…]» joylar (EQ-05, EQ-06, EQ-10, savollar) sahifaga chiqmaydi:
 * o‘sha gap, qator yoki band olingan, bo‘sh joy qoldirilmagan. [taklif] va ‹M2› belgilari, «Namuna …» satri
 * va kulrang izohlar sahifa matni emas. Har bir olib tashlash va noaniqlik:
 * elchi-lid-sotuv/mvp-plan/tahlil-2026-11-20/sf07/matnlar-oqish.md.
 * Shakl taxtadagi bloklar bo‘yicha: oferta bandi (raqam + matn), nom–qiymat qatorlari, ustunli jadval,
 * kartalar, qadamlar. Havola — `{ text, href }` bo‘lagi (taxtada tagiga chizilgan so‘z).
 */

/**
 * Oferta va maxfiylik matnining texnik versiya kaliti. Sahifada «Versiya» qatorida ko‘rinadi va lid so‘roviga
 * `consentVersion` bo‘lib ketadi (BE-12 `CreateLeadDto.consentVersion`, `@MaxLength(32)`). Matn o‘zgarsa — yangi kalit.
 * Yuridik versiya raqami va kuchga kirgan sana EQ-10 javobidan keyin (matnlar-oqish.md, 5-bo‘lim, 8-band).
 */
export const LEGAL_VERSION = "2026-12-03";

/** Matn bo‘lagi: oddiy matn yoki havola. */
export type Inline = string | { text: string; href: string };
export type Rich = readonly Inline[];

export interface KvRow { label: string; value: Rich }

export type LegalBlock =
  /** Oferta bandi: «1.2» va matn. */
  | { kind: "clause"; n: string; text: Rich }
  | { kind: "p"; text: Rich }
  /** Qalinroq (500) xat boshi. */
  | { kind: "note"; text: Rich }
  /**
   * Nom–qiymat qatorlari. `phone` — telefon (EQ-05) sozlangan bo‘lsa shu yorliq bilan qo‘shiladigan qator
   * («[telefon — EQ-05], qo‘ng‘iroqlar 09:00–21:00»); sozlanmagan bo‘lsa qator yo‘q.
   */
  | { kind: "kv"; rows: readonly KvRow[]; phone?: string }
  /** Ustunli jadval: `grid` — taxtadagi ustun kengliklari (uch ustun yoki «Kim / Nimani ko‘radi»). */
  | { kind: "table"; cols: readonly string[]; grid: "three" | "two"; rows: readonly (readonly string[])[] }
  /** «Qisqacha» — kulrang kartalar; «Huquqlaringiz» — chegarali kartalar. */
  | { kind: "cards"; look: "summary" | "rights"; items: readonly { title: string; text: string }[] }
  | { kind: "steps"; items: readonly { title: string; text?: string }[] }
  | { kind: "link"; text: string; href: string };

export interface LegalSection {
  id: string;
  /** Mundarijadagi raqam. Raqamsiz bo‘lim («Qisqacha») mundarijaga kirmaydi (matnlar-oqish.md, 5-bo‘lim, 7-band). */
  n?: string;
  title: string;
  blocks: readonly LegalBlock[];
}

export interface LegalPage {
  title: string;
  intro: string;
  /** Mijozga ko‘rinadigan qoralama satri (faqat ofertada chizilgan). */
  draftBand?: string;
  sections: readonly LegalSection[];
}

/** Sahifa manzillari (`routing.ts` RESERVED_PATHS dagi yo‘llar). */
export const LEGAL_HREF = { oferta: "/oferta", maxfiylik: "/maxfiylik", qaytarish: "/qaytarish" } as const;
export type LegalSlug = keyof typeof LEGAL_HREF;

/** Sahifa tepasi va pasti (sf-oferta.dc.html:18, sf-maxfiylik.dc.html:18, sf-qaytarish-tartibi.dc.html:18). */
export const LEGAL_UI = {
  back: "Tovar sahifasiga qaytish",
  version: "Versiya",
  print: "Chop etish",
  toc: "Mundarija",
  /** Telefon va planshetdagi yig‘iladigan mundarija: «Mundarija · 8 bo‘lim». */
  tocSummary: (count: number) => `Mundarija · ${count} bo‘lim`,
  /** Nom–qiymat qatoridagi telefon: «[telefon — EQ-05], qo‘ng‘iroqlar 09:00–21:00». */
  phoneValue: (phone: string) => `${phone}, qo‘ng‘iroqlar 09:00–21:00`,
} as const;

// oferta-1, oferta-3: sf-oferta.dc.html:18 (markup), :24 (D). 9, 10-bo‘lim faqat joy egasidan iborat — olindi;
// faqat joy egasidan iborat 1.1 va 7.1-band ham olindi, qolganlari ketma-ket raqamlangan.
export const OFERTA: LegalPage = {
  title: "Ommaviy oferta",
  intro: "Tovar sotib olish shartnomasi. Buyurtma formasidagi rozilik belgisi shu versiyaga tegishli.",
  draftBand: "Bo‘limlar va matn — qoralama",
  sections: [
    {
      id: "umumiy", n: "1", title: "Umumiy qoidalar",
      blocks: [
        { kind: "clause", n: "1.1", text: ["Kompaniya tovarni uning egasi — ulgurji yetkazib beruvchi nomidan komissioner sifatida sotadi."] },
        { kind: "clause", n: "1.2", text: ["Buyurtma formasida rozilik belgisini qo‘yib ariza yuborsangiz, shu versiya shartlariga rozilik bildirasiz."] },
      ],
    },
    {
      id: "buyurtma", n: "2", title: "Buyurtma qanday rasmiylashtiriladi",
      blocks: [
        { kind: "clause", n: "2.1", text: ["Ariza — bu hali to‘lov emas. Ariza qoldirganingizdan keyin operator 09:00–21:00 oralig‘ida qo‘ng‘iroq qiladi."] },
        { kind: "clause", n: "2.2", text: ["Qo‘ng‘iroqda tovar, miqdor, yetkazish manzili va jami summa siz bilan tasdiqlanadi."] },
        { kind: "clause", n: "2.3", text: ["Tasdiqlangach SMS keladi. Posilka yo‘lga chiqqanda — trek raqami bilan."] },
        { kind: "clause", n: "2.4", text: ["Suhbat sifat nazorati uchun yozib olinadi; qo‘ng‘iroq boshida bu haqda aytiladi."] },
      ],
    },
    {
      id: "narx", n: "3", title: "Narx va yetkazish",
      blocks: [
        { kind: "clause", n: "3.1", text: ["Tovar narxi va yetkazish summasi tovar sahifasida ko‘rsatiladi. Operator, SMS va chekdagi summa sahifadagi bilan bir xil."] },
        { kind: "clause", n: "3.2", text: ["Tasdiqlangan buyurtmaning narxi keyin o‘zgarmaydi."] },
        { kind: "clause", n: "3.3", text: ["Buyurtma 3 kg dan og‘ir bo‘lsa, yetkazish Elchi Pochta tarifi bo‘yicha qayta hisoblanadi; yangi summani operator qo‘ng‘iroqda aytadi."] },
        { kind: "clause", n: "3.4", text: ["Sahifada yetkazish haqi olinmasligi yozilgan tovar uchun keyin yetkazish haqi olinmaydi."] },
      ],
    },
    {
      id: "yetkazish", n: "4", title: "Yetkazish",
      blocks: [
        { kind: "clause", n: "4.1", text: ["Tovarni Elchi Pochta yetkazadi: viloyat va tuman markazigacha yoki eshikkacha. Qayergacha yetkazishni tovar sahifasida tanlaysiz."] },
      ],
    },
    {
      id: "tolov", n: "5", title: "To‘lov va chek",
      blocks: [
        { kind: "clause", n: "5.1", text: ["To‘lov tovarni olganingizda, naqd pulda amalga oshiriladi."] },
        { kind: "clause", n: "5.2", text: ["To‘lov paytida fiskal chek beriladi. Chekda tovar egasining STIR raqami va komissioner belgisi bo‘ladi."] },
        { kind: "clause", n: "5.3", text: ["Bir telefon raqamidan ikki marta posilka olinmasa, shu raqamdan keyingi buyurtma faqat yetkazish puli oldindan to‘langanda yuboriladi."] },
      ],
    },
    {
      id: "bekor-qilish", n: "6", title: "Bekor qilish va posilkani olmaslik",
      blocks: [
        { kind: "clause", n: "6.1", text: ["Buyurtma Elchi Pochta’ga topshirilgunga qadar bekor qilinishi mumkin; bekor qilishni operator bajaradi."] },
        { kind: "clause", n: "6.2", text: ["Posilkani olishdan bosh tortsangiz, to‘lov olinmaydi; posilka omborga qaytadi."] },
      ],
    },
    {
      id: "qaytarish", n: "7", title: "Tovarni qaytarish",
      blocks: [
        { kind: "clause", n: "7.1", text: ["Qisqacha — ", { text: "«Qaytarish tartibi»", href: LEGAL_HREF.qaytarish }, " sahifasida."] },
      ],
    },
    {
      id: "shaxsiy", n: "8", title: "Shaxsiy ma’lumotlar",
      blocks: [
        { kind: "clause", n: "8.1", text: ["Ism, telefon va manzil buyurtmani tasdiqlash va yetkazish uchun ishlatiladi. Batafsil — ", { text: "«Shaxsiy ma’lumotlar siyosati»", href: LEGAL_HREF.maxfiylik }, "."] },
        { kind: "clause", n: "8.2", text: ["Reklama xabarlari faqat alohida roziligingiz bilan yuboriladi."] },
      ],
    },
  ],
};

// maxfiylik-1: sf-maxfiylik.dc.html:18 (markup), :24 (D). ‹M2› gaplar M1 da yo‘q (holat-matnlari.md:844).
export const MAXFIYLIK: LegalPage = {
  title: "Shaxsiy ma’lumotlar siyosati",
  intro: "Telefon raqamingiz, qo‘ng‘iroq yozuvi, SMS va reklama piksellari qanday ishlatiladi, kim ko‘radi va qancha saqlanadi.",
  sections: [
    {
      id: "qisqacha", title: "Qisqacha",
      blocks: [
        {
          kind: "cards", look: "summary",
          items: [
            { title: "O‘zbekistonda", text: "Serverlar va har kungi zaxira nusxa O‘zbekistonda." },
            { title: "90 kun", text: "Qo‘ng‘iroq yozuvi shifrlangan holda saqlanadi, keyin o‘chiriladi." },
            { title: "Raqam yashirin", text: "Operator raqamingizni ko‘rmaydi: qo‘ng‘iroq server orqali o‘tadi." },
            { title: "Rozilik bilan", text: "Reklama SMS — faqat alohida roziligingiz bilan va 09:00–18:00 oralig‘ida." },
          ],
        },
      ],
    },
    {
      id: "malumotlar", n: "1", title: "Qaysi ma’lumotni olamiz",
      blocks: [
        { kind: "p", text: ["Faqat buyurtmani tasdiqlash, yetkazish va firibgarlikdan himoya uchun keragini olamiz."] },
        {
          kind: "table", grid: "three", cols: ["Ma’lumot", "Qachon", "Nima uchun"],
          rows: [
            // DZ-12 (holat-matnlari.md:787): manzil maydonlari.
            ["Ism, telefon va manzil: viloyat, tuman, ko‘cha va uy", "Ariza qoldirganingizda", "Qo‘ng‘iroq qilib, buyurtmani tasdiqlash va posilkani yetkazish"],
            ["Manzilga tuzatish, markaz yoki uy", "Operator qo‘ng‘irog‘ida", "Posilkani yetkazish"],
            ["Qo‘ng‘iroq yozuvi", "Har suhbatda", "Sifat nazorati, nizoni hal qilish"],
            ["IP manzil, qurilma, reklama belgilari", "Ariza yuborilganda", "Spam va soxta arizadan himoya, reklama samarasini o‘lchash"],
            ["Buyurtmalar tarixi", "Har buyurtmada", "Takroriy arizani avvalgisiga bog‘lash"],
          ],
        },
        { kind: "note", text: ["Operator karta raqami yoki SMS kodni so‘ramaydi."] },
      ],
    },
    {
      id: "qongiroq-yozuvi", n: "2", title: "Qo‘ng‘iroq yozuvi",
      blocks: [
        { kind: "p", text: ["Har qo‘ng‘iroq boshida aytamiz: «Suhbat sifat nazorati uchun yozib olinadi»."] },
        {
          kind: "kv",
          rows: [
            { label: "Qayerda", value: ["O‘zbekistondagi serverda, shifrlangan holda"] },
            { label: "Qancha", value: ["90 kun, keyin avtomatik o‘chiriladi. Nizoli buyurtmaning yozuvi — 1 yil"] },
            { label: "Kim tinglaydi", value: ["Suhbatni olib borgan operator, sifat nazoratchisi va administrator. Yuklab olish — faqat administrator"] },
            { label: "Nazorat", value: ["Har tinglash jurnalga yoziladi"] },
          ],
        },
      ],
    },
    {
      id: "sms", n: "3", title: "SMS va xabarlar",
      blocks: [
        { kind: "p", text: ["Buyurtma haqidagi SMS ariza bilan bergan roziligingiz asosida keladi. Reklama — faqat alohida rozilik bilan."] },
        {
          kind: "table", grid: "three", cols: ["Xabar", "Qachon", "Rozilik"],
          rows: [
            ["«Buyurtmangiz tasdiqlandi»", "Operator tasdiqlagach", "Ariza bilan"],
            ["«Posilka yo‘lga chiqdi» — trek raqami bilan", "Posilka jo‘natilganda", "Ariza bilan"],
            ["«Buyurtmangiz bo‘yicha qo‘ng‘iroq qildik»", "Javob bermasangiz, 2-urinishdan keyin bir marta", "Ariza bilan"],
            ["Yangi takliflar va qayta xarid narxi", "Faqat 09:00–18:00 da", "Alohida rozilik; xohlagan payt to‘xtatasiz"],
          ],
        },
      ],
    },
    {
      id: "piksellar", n: "4", title: "Reklama piksellari",
      blocks: [
        { kind: "p", text: ["Tovar sahifasi reklamadan ochilsa, reklama tarmoqlarining (Meta, TikTok) piksellari ishlaydi."] },
      ],
    },
    {
      id: "kim-koradi", n: "5", title: "Kim ko‘radi",
      blocks: [
        {
          kind: "table", grid: "two", cols: ["Kim", "Nimani ko‘radi"],
          rows: [
            ["Operator", "Ism, tovar va manzil. Telefon raqamingizni ko‘rmaydi — qo‘ng‘iroq server orqali o‘tadi."],
            ["Elchi Pochta", "Posilkani yetkazish uchun ism, manzil va telefon."],
            ["Reklama hamkorlari", "Ariza holati va telefon raqamingizning faqat oxirgi 4 raqami."],
            ["Nazoratchi va administrator", "Qo‘ng‘iroq yozuvlari va buyurtma tarixi; har tinglash jurnalda."],
          ],
        },
        { kind: "p", text: ["Ma’lumotni tashqariga yuklab olish (eksport) faqat administratorga ruxsat etilgan."] },
      ],
    },
    {
      id: "saqlash", n: "6", title: "Qayerda va qancha saqlanadi",
      blocks: [
        {
          kind: "kv",
          rows: [
            { label: "Serverlar", value: ["O‘zbekistonda"] },
            { label: "Zaxira nusxa", value: ["Har kuni, O‘zbekiston ichidagi boshqa serverga"] },
            { label: "Qo‘ng‘iroq yozuvi", value: ["90 kun; nizoli buyurtmada 1 yil"] },
          ],
        },
      ],
    },
    {
      id: "huquqlar", n: "7", title: "Huquqlaringiz",
      blocks: [
        { kind: "p", text: ["Ma’lumotlaringizni ko‘rish, o‘chirishni so‘rash va reklama roziligini qaytarib olish huquqingiz bor."] },
        {
          kind: "cards", look: "rights",
          items: [
            { title: "Ma’lumotlarimni ko‘rish", text: "Biz saqlagan ma’lumotlaringiz ro‘yxatini olasiz." },
            { title: "O‘chirishni so‘rash", text: "Ochiq buyurtma yoki hisob-kitob bo‘lsa, u yakunlangach o‘chiriladi." },
            { title: "Reklama roziligini qaytarish", text: "Reklama SMS va Telegram xabarlari to‘xtaydi. Buyurtma haqidagi SMS kelaveradi." },
          ],
        },
      ],
    },
    {
      id: "aloqa", n: "8", title: "Aloqa va o‘zgarishlar",
      blocks: [
        // «Kompaniya», «STIR», «Manzil» — EQ-10; «Telefon» — telefon sozlangan bo‘lsa.
        { kind: "kv", rows: [], phone: "Telefon" },
        { kind: "p", text: ["Siyosat o‘zgarsa, yangi versiya shu sahifada e’lon qilinadi; oldingi versiyalar saqlanadi."] },
      ],
    },
  ],
};

// qaytarish-1: sf-qaytarish-tartibi.dc.html:18 (markup), :24 (D); «Olgandan keyin» kartasi = qaytarish-2.
export const QAYTARISH = {
  title: "Qaytarish tartibi",
  intro: "Tovarni olgandan keyin ham qaytarish so‘rovini qoldirasiz. Muddat va shartlar iste’molchilar huquqlari qonuni bo‘yicha belgilanadi.",
  basis: { label: "Asos", text: "Ommaviy oferta, 7-bo‘lim", href: `${LEGAL_HREF.oferta}#qaytarish` },
  before: {
    title: "Olishdan oldin",
    lead: "Posilkani olmasangiz, to‘lamaysiz — u omborga qaytadi.",
    rows: [
      { label: "Bekor qilish", value: ["Elchi Pochta’ga topshirilgunga qadar operator buyurtmani bekor qiladi."] },
      { label: "Eslatma", value: ["Bir raqamdan ikki marta posilka olinmasa, keyingi buyurtmada yetkazish puli oldindan to‘lanadi."] },
    ] satisfies KvRow[],
  },
  /** Telefon (EQ-05) sozlanmagan bo‘lsa karta chiqmaydi (matnlar-oqish.md, 5-bo‘lim, 3-band). */
  after: { title: "Olgandan keyin", call: "So‘rov uchun qo‘ng‘iroq qiling:" },
  sections: [
    {
      id: "qadamlar", title: "Qaytarish to‘rt qadamda bo‘ladi",
      blocks: [
        { kind: "p", text: ["So‘rovning holati: yuborildi, ko‘rib chiqilmoqda, tasdiqlandi yoki rad etildi (sababi bilan), pul qaytarildi."] },
        {
          kind: "steps",
          items: [
            { title: "So‘rov", text: "Sabab va izoh yozasiz, tovar rasmini qo‘shasiz." },
            { title: "Javob", text: "So‘rov ko‘rib chiqiladi, javob SMS bilan keladi." },
            { title: "Topshirish" },
            { title: "Pul", text: "Qaytarish cheki beriladi." },
          ],
        },
      ],
    },
    {
      id: "shartlar", title: "Qaytarish shartlari",
      blocks: [
        { kind: "p", text: ["Shartlar iste’molchilar huquqlari qonuni bo‘yicha belgilanadi va ommaviy ofertaning ", { text: "7-bo‘limida", href: `${LEGAL_HREF.oferta}#qaytarish` }, " yoziladi."] },
        // «Shart / Qoida» jadvali — besh qatori ham EQ-10, olindi.
        { kind: "p", text: ["Muddat va shartlar ommaviy ofertada yoziladi."] },
        { kind: "link", text: "Ommaviy oferta, 7-bo‘lim", href: `${LEGAL_HREF.oferta}#qaytarish` },
      ],
    },
  ] satisfies LegalSection[],
};

// texnik-1: sf-texnik-ishlar.dc.html:18, sf-texnik-ishlar.holatlar.dc.html:18.
export const TEXNIK = {
  title: "Sahifa vaqtincha ishlamayapti",
  body: "Texnik ishlar ketmoqda. Hozir ariza qoldirib bo‘lmaydi.",
  /** Superadmin kiritgan qiymat bo‘lsa: «Taxminiy tugash vaqti: 14:00». */
  endsAt: "Taxminiy tugash vaqti:",
  refresh: "Sahifani yangilash",
  keepTitle: "Havolani saqlab qo‘ying.",
  keepBody: "Ishlar tugagach, shu havola bilan sahifa yana ochiladi va ariza qoldirasiz.",
} as const;

// xato-2: sf-xato.holatlar.dc.html:18 — xato-1 ning tugmasi «Tekshirilmoqda…» (o‘chiq).
export const XATO_RETRYING = "Tekshirilmoqda…";

// 404-2: sf-landing-404.holatlar.dc.html:18 (markup), :25 (st2). «Sarlavha, izoh, havola va 2-qadam o‘zgaradi».
export const NOT_FOUND_REMOVED = {
  title: "Bu sahifa endi ishlamaydi",
  body: "Havola eskirgan: sahifa yopilgan. Tovarni reklamadagi yangi havola orqali oching.",
  /** 2-qadam — telefon (EQ-05) sozlanmagan bo‘lsa olinadi. */
  call: { title: "Yangi havola topilmasa, qo‘ng‘iroq qiling.", hint: "Operator tovar hozir sotuvdami — aytib beradi." },
} as const;

// {FOOT}: sf-karkas.dc.html:50-58 — huquqiy satr (EQ-10) olindi; «Aloqa» telefon bo‘lmasa olinadi (:76).
export const FOOT = {
  label: "Huquqiy sahifalar",
  links: [
    { label: "Ommaviy oferta", page: "oferta" },
    { label: "Maxfiylik", page: "maxfiylik" },
    { label: "Qaytarish tartibi", page: "qaytarish" },
  ] satisfies Array<{ label: string; page: LegalSlug }>,
  contact: "Aloqa",
} as const;

// karkas-4 «Aloqa» oynasi: sf-karkas.dc.html:77-89.
export const ALOQA = { title: "Aloqa", close: "Yopish" } as const;
