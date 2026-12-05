/**
 * Asosiy sayt (S2) umumiy matnlari va havolalari: sf-karkas, S2-* va sf-sayt-* taxtalaridan harfma-harf.
 * «[…]» joylar (EQ-05 telefon, EQ-10 huquqiy shaxs) sahifaga chiqmaydi — bo‘sh joy qoldirilmaydi (SF-07 qarori).
 */

/** Huquqiy sahifalar (sf-sayt-oferta, -maxfiylik, -qaytarish). */
export const LEGAL_LINKS = [
  { href: "/oferta", label: "Ommaviy oferta" },
  { href: "/maxfiylik", label: "Maxfiylik" },
  { href: "/qaytarish", label: "Qaytarish tartibi" },
] as const;

/** Operator ish vaqti (T01:205). */
export const HOURS = "09:00–21:00";
export const HOURS_FULL = `Qo‘ng‘iroqlar ${HOURS} (Toshkent vaqti).`;

/**
 * Aloqa telefoni EQ-05 javobidan keladi. Javob bo‘lmaguncha «Aloqa» havolasi va oynasi chiqmaydi (SF-07 bilan bir xil).
 */
export const supportPhone = (): string | null => process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || null;

/** Ishonch qatori (S2-katalog `ishonch`, brif.md «Facts you may state»): to‘lov — yashil belgi, qolgani kulrang. */
export const TRUST_SHORT = [
  { icon: "check", text: "Tovarni olganda to‘laysiz" },
  { icon: "box", text: "Elchi Pochta: hammasi bitta posilkada" },
  { icon: "phone", text: `Operator ${HOURS}` },
  { icon: "nocard", text: "Karta raqami so‘ralmaydi" },
] as const;

/** Bosh sahifa ishonch bloki (S2-bosh, bosh-4). */
export const TRUST_HOME = [
  { icon: "check", text: "Tovarni olganda to‘laysiz" },
  { icon: "box", text: "Elchi Pochta yetkazadi: viloyat va tuman markazigacha yoki eshikkacha" },
  { icon: "phone", text: `Qo‘ng‘iroq yoki SMS orqali tasdiqlaysiz. Qo‘ng‘iroqlar ${HOURS} (Toshkent vaqti)` },
  { icon: "nocard", text: "Operator karta raqami yoki SMS kodni so‘ramaydi" },
] as const;

export type TrustIcon = (typeof TRUST_SHORT)[number]["icon"];

/** Bitta posilka qoidasi (sf-tizim, S2 «Katta savat»). */
export const ONE_PARCEL = "Hammasi bitta posilkada: yetkazish bir marta, og‘irlikka qarab";
export const PAY_ON_RECEIPT = "To‘lov — tovarni olganingizda";

/** «Qanday ishlaydi» — mehmon buyurtmasi tartibi (S2-bosh, sf-sayt-404). */
export const HOW_STEPS = ["Ism, raqam va manzilni qoldirasiz", "Qo‘ng‘iroq yoki SMS orqali tasdiqlaysiz", "Tasdiqlangach SMS keladi", "Tovarni olganda to‘laysiz"] as const;
