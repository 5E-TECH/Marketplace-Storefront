import { ADDRESS_MAX_LENGTH, NAME_MAX_LENGTH } from "./address";
import { PHONE_TEXTS, toE164 } from "./phone";

/**
 * Savatdan buyurtma formasi (sf-sayt-rasmiylashtirish + holatlar rasm-1 … rasm-12). Matnlar landing `FORM` bilan
 * harfma-harf bir xil (holat-matnlari.md, 10-bo‘lim). Manzil «Markazgacha» tanlanganda ham majburiy (ega, 2026-11-16).
 */
export const CHECKOUT_TEXTS = {
  title: "Buyurtma",
  formTitle: "Ism, raqam va manzilingizni qoldiring",
  name: "Ismingiz",
  phoneHint: "Qo‘ng‘iroq yoki SMS shu raqamga keladi.",
  region: "Viloyat",
  regionPlaceholder: "Viloyatni tanlang",
  district: "Tuman yoki shahar",
  districtClosed: "Avval viloyatni tanlang",
  districtPlaceholder: "Tumanni tanlang",
  address: "Ko‘cha, uy",
  addressPlaceholder: "Masalan: Navoiy ko‘chasi, 12-uy",
  delivery: "Yetkazish",
  deliveryNote: "Markaz — viloyat yoki tuman markazi",
  confirm: "Qanday tasdiqlaysiz?",
  call: "Qo‘ng‘iroq qiling",
  callText: "Operator qo‘ng‘iroq qilib, buyurtmani tasdiqlaydi. Qo‘ng‘iroqlar 09:00–21:00 (Toshkent vaqti).",
  sms: "Qo‘ng‘iroqsiz, SMS orqali tasdiqlayman",
  smsText: "SMS dagi havolani bosasiz — buyurtma darhol tasdiqlanadi. Bosmasangiz, operator qo‘ng‘iroq qiladi.",
  consent: "Shaxsiy ma’lumotlarimni qayta ishlashga va buyurtma bo‘yicha SMS olishga roziman.",
  order: "Buyurtma berish",
  sending: "Yuborilmoqda…",
  note: "Ariza — bu hali to‘lov emas. Operator karta raqami yoki SMS kodni so‘ramaydi.",
  honeypot: "Bu maydonni to‘ldirmang",
  listFailed: "Ro‘yxatni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  retry: "Qayta urinish",
  serverError: "Arizani yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  /** rasm-10 [taklif]: savatdagi tovar sotuvdan chiqdi (BE-34 409 `SITE_PRODUCT_UNAVAILABLE`). */
  unavailable: (name: string | null) => name
    ? `«${name}» hozir sotuvda emas. Uni savatdan olib tashlang — qolganiga buyurtma berasiz.`
    : "Savatdagi tovarlardan biri hozir sotuvda emas. Uni savatdan olib tashlang — qolganiga buyurtma berasiz.",
  backToCart: "Savatga qaytish",
  emptyTitle: "Savat bo‘sh",
  emptyText: "Buyurtma uchun avval tovar qo‘shing.",
} as const;

export const CHECKOUT_ERRORS = {
  name: "Ismingizni yozing",
  phone: PHONE_TEXTS.incomplete,
  region: "Viloyatni tanlang",
  district: "Tuman yoki shaharni tanlang",
  address: "Ko‘cha va uyni kiriting",
  consent: PHONE_TEXTS.consent,
} as const;

export type CheckoutValues = { name: string; phone: string; region: string; district: string; address: string; consent: boolean };
export type CheckoutField = keyof CheckoutValues;
export type CheckoutErrors = Partial<Record<CheckoutField, string>>;
/** Xato bo‘lsa fokus shu tartibda birinchisiga o‘tadi. */
export const FIELD_ORDER: CheckoutField[] = ["name", "phone", "region", "district", "address", "consent"];

export function validateCheckout(values: CheckoutValues): CheckoutErrors {
  const errors: CheckoutErrors = {};
  if (!values.name.trim()) errors.name = CHECKOUT_ERRORS.name;
  if (!toE164(values.phone)) errors.phone = CHECKOUT_ERRORS.phone;
  if (!values.region) errors.region = CHECKOUT_ERRORS.region;
  // Tuman viloyat tanlangach ochiladi — undan oldin yopiq maydonda xato ko‘rsatilmaydi (rasm-1).
  if (values.region && !values.district) errors.district = CHECKOUT_ERRORS.district;
  if (!values.address.trim()) errors.address = CHECKOUT_ERRORS.address;
  if (!values.consent) errors.consent = CHECKOUT_ERRORS.consent;
  return errors;
}

/** Ism va manzil backend chegarasidan oshmasin (`@MaxLength`) — ortiqchasi kesiladi. */
export const clipName = (value: string) => value.slice(0, NAME_MAX_LENGTH);
export const clipAddress = (value: string) => value.slice(0, ADDRESS_MAX_LENGTH);

const SERVER_FIELDS: Record<string, CheckoutField> = { name: "name", phone: "phone", regionSoato: "region", districtSoato: "district", addressLine: "address" };

/**
 * BE-34 400 javobi (`details: [{ field, error }]`) → forma maydonlari. Operator kodi xatosi — rasm-7 ning ikkinchi
 * matni; qolganlari maydonning o‘z matni. Taniqsiz maydon (masalan `consentVersion`) — umumiy xato.
 */
export function serverFieldErrors(body: unknown, message = ""): CheckoutErrors | null {
  const details = body && typeof body === "object" ? (body as { details?: unknown }).details : undefined;
  // Operator kodi lid xizmatida tekshiriladi — javobda `details` yo‘q, faqat xabar.
  if (!Array.isArray(details)) return /^phone\b.*operator/i.test(message) ? { phone: PHONE_TEXTS.operator } : null;
  const errors: CheckoutErrors = {};
  for (const item of details) {
    const field = item && typeof item === "object" ? SERVER_FIELDS[String((item as { field?: unknown }).field)] : undefined;
    if (!field) return null;
    const text = String((item as { error?: unknown }).error ?? "");
    errors[field] = field === "phone" && /operator/i.test(text) ? PHONE_TEXTS.operator : CHECKOUT_ERRORS[field];
  }
  return Object.keys(errors).length ? errors : null;
}

/** 409 xabaridan tovar nomi: «Mahsulot saytda sotuvda emas: Elektr choynak». */
export function unavailableName(message: string): string | null {
  const name = message.split("sotuvda emas:")[1]?.trim();
  return name && !/^\d+$/.test(name) ? name : null;
}
