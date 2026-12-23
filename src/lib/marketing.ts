import type { MarketingConsentTextDto, SiteOrderDto } from "@/types/storefront-api";
import { ApiError } from "./api";

/**
 * SF-14 (SAYT-4, backend BE-108): reklama roziligi, obuna va obunadan chiqish. Sahifalar ro‘yxati: №26
 * `sf-obunadan-chiqish`, №312 `sf-obuna`; «rahmat» kartalari — rahmat-9 … rahmat-11 (holat-matnlari.md). Taxtalar
 * chizilmagan: UI SMS tasdiq havolasi sahifasi va «rahmat» uslubida.
 *
 * Qoidalar (BE-108):
 * - formadagi belgi ixtiyoriy va oldindan belgilanmagan, oferta roziligidan alohida; matni va versiyasi
 *   `GET /marketing-consent` dan (yozuvda mijoz ko‘rgan versiya saqlanadi);
 * - belgilanmasa — maydon yuborilmaydi (rozilik yozilmaydi, ariza odatdagidek);
 * - obunadan chiqqan raqam formada yana belgilasa — rozilik qayta beriladi (sahifadagi «qayta obuna» yo‘li shu);
 * - buyurtma holati, kirish kodi va tasdiq SMS lari rozilikka bog‘liq emas.
 */

/** Formadagi belgi matni va versiyasi (`GET /marketing-consent`). */
export type MarketingConsentText = MarketingConsentTextDto;

/**
 * Forma tanasiga qo‘shiladigan maydonlar: belgilanmagan yoki matn yuklanmagan — hech narsa. Versiya backendning o‘z
 * javobidan (`GET /marketing-consent`) — kontraktdagi ro‘yxat (`enum`) qiymati.
 */
export function marketingFields(checked: boolean, consent: MarketingConsentText | null): Pick<SiteOrderDto, "marketingConsent" | "marketingConsentVersion"> {
  return checked && consent ? { marketingConsent: true, marketingConsentVersion: consent.version as SiteOrderDto["marketingConsentVersion"] } : {};
}

/** 400 javobida reklama roziligi versiyasi xatosi bormi (matn yangilangan — sahifadagisi eskirgan). */
export function isStaleConsentVersion(body: unknown): boolean {
  const details = body && typeof body === "object" ? (body as { details?: unknown }).details : undefined;
  return Array.isArray(details) && details.some((item) => item && typeof item === "object" && ["marketingConsentVersion", "marketingConsent"].includes(String((item as { field?: unknown }).field)));
}

/**
 * Yo‘l serverda yo‘q: NestJS 404 «Cannot GET /api/v1/…» (biznes 404 — «Taklif topilmadi» kabi — dan farqi xabar
 * matnida). Taklif qilingan yo‘llar backendga qo‘shilguncha sahifa shuni ko‘rsatadi, soxta ma’lumot emas.
 */
export function isRouteMissing(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404 && /^Cannot (GET|POST|PUT|PATCH|DELETE) \//.test(error.message);
}

// ── Obunadan chiqish (№26) ─────────────────────────────────────────────────────────────────────────────

/** SMS dagi havola: `<rozilik id>.<HMAC imzo, 32 belgi>` (BE-108 `unsubscribeToken`). */
export const isUnsubscribeToken = (token: string) => /^[1-9]\d{0,18}\.[A-Za-z0-9_-]{32}$/.test(token);

/**
 * Havola sahifasi holatlari:
 * - `ask` — rozilik bor: niqoblangan raqam va «Obunadan chiqish» tugmasi (havola o‘zi chiqarmaydi — messenjer yoki
 *   antivirus havolani oldindan ochsa ham obuna o‘chmaydi);
 * - `done` — chiqildi (shu bosishda); `already` — avval chiqqan (takror ochildi yoki bosildi);
 * - `invalid` — havola noto‘g‘ri yoki eskirgan (backend 404, ko‘rinishi noto‘g‘ri kalit — so‘rovsiz);
 * - `failed` — tarmoq, 429 yoki 5xx: qayta urinish.
 */
export type UnsubscribeState = "ask" | "done" | "already" | "invalid" | "failed";
export const UNSUBSCRIBE_PARAM = "holat";
const STATE_PARAM: Record<string, UnsubscribeState> = { chiqildi: "done", avval: "already", notogri: "invalid", xato: "failed" };
export const UNSUBSCRIBE_PARAM_OF: Record<Exclude<UnsubscribeState, "ask">, string> = { done: "chiqildi", already: "avval", invalid: "notogri", failed: "xato" };
export function parseUnsubscribeState(value: string | string[] | undefined): UnsubscribeState | null {
  const key = String(Array.isArray(value) ? value[0] : value ?? "");
  return Object.hasOwn(STATE_PARAM, key) ? STATE_PARAM[key] : null;
}

/** GET natijasi → holat: rozilik bor — so‘raladi, yo‘q — «avval chiqqansiz». */
export const infoState = (subscribed: boolean): UnsubscribeState => subscribed ? "ask" : "already";
/** POST natijasi → holat. */
export const resultState = (alreadyUnsubscribed: boolean): "done" | "already" => alreadyUnsubscribed ? "already" : "done";
/** Xato → holat: 404/400 — havola ishlamaydi, qolgani (tarmoq, 429, 5xx) — qayta urinish. */
export function unsubscribeFailure(status: number | undefined): "invalid" | "failed" {
  return status === 404 || status === 400 ? "invalid" : "failed";
}

/** «****4567 raqamiga» yoki raqam noma’lum bo‘lsa «Bu raqamga». */
const raqamga = (phone: string | null) => phone ? `${phone} raqamiga` : "Bu raqamga";

export const UNSUBSCRIBE_TEXTS = {
  title: "Reklama xabarlaridan chiqish",
  ask: "Reklama SMS laridan chiqasizmi?",
  askText: (phone: string | null) => `${raqamga(phone)} aksiya, chegirma va yangi takliflar haqida SMS kelmaydi.`,
  askButton: "Obunadan chiqish",
  askFailed: "Obunadan chiqib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  sending: "Yuborilmoqda…",
  done: "Siz obunadan chiqdingiz",
  doneText: (phone: string | null) => `${raqamga(phone)} reklama SMS lari endi yuborilmaydi.`,
  already: "Siz allaqachon obunadan chiqqansiz",
  alreadyText: (phone: string | null) => `${raqamga(phone)} reklama SMS lari yuborilmaydi.`,
  /** Buyurtma bo‘yicha SMS lar rozilikka bog‘liq emas (BE-108). */
  orderSms: "Buyurtmangiz bo‘yicha SMS lar (tasdiq, trek raqami) avvalgidek keladi.",
  resubscribeTitle: "Fikringiz o‘zgarsa",
  resubscribe: "Keyingi buyurtmada formadagi «takliflar haqida SMS» belgisini qo‘ying — takliflar yana keladi.",
  invalid: "Havola ishlamadi",
  invalidText: "Havola noto‘g‘ri yoki eskirgan. Eng so‘nggi reklama SMS idagi havolani oxirigacha, to‘liq oching.",
  home: "Bosh sahifaga",
  catalog: "Tovarlarni ko‘rish",
} as const;

// ── Obuna (№312, «rahmat» kartalari) ───────────────────────────────────────────────────────────────────

/**
 * Saytdan alohida obuna (telefon kiritib, buyurtmasiz) — backendda yo‘l yo‘q, taklif: `POST /marketing-consent/subscribe`
 * (docs/api-taklif/sf-14-takroriy-taklif-obuna.md). Ishlamaydigan tugma chiqmasligi uchun o‘chiq (QA 2026-12-16 dagi
 * «Qaytganda xabar bering» qarori kabi): obuna yo‘li — buyurtma formasidagi belgi. Backend qo‘shgach `true`.
 */
export const SUBSCRIBE_ENABLED = false;

/** Mijoz Telegram boti manzili (`https://t.me/...`). Bot hali yo‘q — sozlanmaguncha Telegram yo‘li chiqmaydi. */
export function telegramBotUrl(raw = process.env.NEXT_PUBLIC_TELEGRAM_BOT_URL): string | null {
  const value = raw?.trim() ?? "";
  return /^https:\/\/t\.me\/[A-Za-z0-9_]{5,64}(\?start=[A-Za-z0-9_-]{1,64})?$/.test(value) ? value : null;
}

export type SubscribeResult = { phoneMasked: string; subscribed: boolean; alreadySubscribed: boolean };
export type SubscribeFailure = "missing" | "phone" | "version" | "rate" | "server";

/** Obuna yozish xatosi: yo‘l yo‘q (404 «Cannot POST»), raqam yoki versiya xato (400), chegara (429), qolgani. */
export function subscribeFailure(error: unknown): SubscribeFailure {
  if (isRouteMissing(error)) return "missing";
  if (error instanceof ApiError && error.status === 400) {
    if (isStaleConsentVersion(error.details) || /textVersion/.test(error.message)) return "version";
    return "phone";
  }
  if (error instanceof ApiError && error.status === 429) return "rate";
  return "server";
}

export const SUBSCRIBE_TEXTS = {
  pageTitle: "Takliflarga obuna",
  /** rahmat-9: formada rozilik berilgan. */
  grantedTitle: "Takliflar haqida xabar olasiz",
  grantedText: "Formada rozilik berdingiz: yangi takliflar va qayta xarid narxi SMS orqali keladi. Reklama xabarlari faqat 09:00–18:00 da yuboriladi.",
  grantedStop: "Har reklama SMS ida to‘xtatish havolasi bo‘ladi — bir bosishda obunadan chiqasiz.",
  /** rahmat-10: taklif. */
  offerTitle: "Ikkinchi xarid — qayta xarid narxida",
  offerText: "Qayta xaridda narx pastroq — narxga reklama xarajati qo‘shilmaydi.",
  offerChoose: "Yangi takliflarni qayerda olishni tanlang.",
  offerHow: "Takliflarni olish uchun buyurtma berayotganda formadagi «takliflar haqida SMS» belgisini qo‘ying.",
  offerSmall: "Xabar faqat roziligingiz bilan yuboriladi. Xohlagan payt to‘xtatasiz.",
  telegram: "Telegram’da xabar olish",
  sms: "SMS orqali",
  more: "Batafsil",
  /** rahmat-11: oyna. */
  dialogTitle: "Takliflarni qayerda olasiz?",
  telegramHint: "Botda «Boshlash» ni bossangiz — rozilik shu.",
  telegramOpen: "Telegram’da ochish",
  smsLabel: (phone: string) => `Yangi takliflar va qayta xarid narxi haqida ${phone} raqamiga SMS olishga roziman. Xohlagan payt to‘xtataman.`,
  window: "Reklama xabarlari faqat 09:00–18:00 da yuboriladi. Xabar faqat roziligingiz bilan; har SMS da to‘xtatish havolasi bo‘ladi.",
  later: "Hozir emas",
  save: "Saqlash",
  saving: "Saqlanmoqda…",
  needCheck: "Belgini qo‘ying — shunda SMS yuboramiz.",
  phoneLabel: "Telefon raqamingiz",
  subscribe: "Obuna bo‘lish",
  done: "SMS obuna yozildi",
  doneText: (phone: string) => `Yangi takliflar ${phone} raqamiga SMS orqali keladi.`,
  already: "Siz allaqachon obunasiz",
  alreadyText: (phone: string) => `${phone} raqamiga takliflar SMS orqali keladi.`,
  failed: {
    missing: "Obunani hozircha shu yerdan yozib bo‘lmaydi. Buyurtma berayotganda formadagi «takliflar haqida SMS» belgisini qo‘ying.",
    phone: "Raqamni tekshiring: +998 dan keyin 9 ta raqam.",
    version: "Rozilik matni yangilandi. Sahifani yangilab, qayta belgilang.",
    rate: "Juda ko‘p urinish. Bir daqiqadan keyin qayta urinib ko‘ring.",
    server: "Saqlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  },
  /** Forma belgisi va «Rozilik matni». */
  consentTitle: "Rozilik matni",
  consentOpen: "Rozilik matni",
  close: "Yopish",
  how: "Qanday obuna bo‘lasiz",
  howSms: "SMS: buyurtma formasidagi «takliflar haqida SMS» belgisini qo‘ying. Belgi oldindan qo‘yilmaydi — faqat o‘zingiz tanlaysiz.",
  howTelegram: "Telegram: botni oching va «Boshlash» ni bosing.",
  stop: "Qanday to‘xtatasiz",
  stopText: "Har reklama SMS ida «obunadan chiqish» havolasi bo‘ladi. Bosing — keyingi takliflar yuborilmaydi. Buyurtma bo‘yicha SMS lar (tasdiq, trek) baribir keladi.",
  noText: "Rozilik matnini yuklab bo‘lmadi. Sahifani keyinroq yangilang.",
} as const;

/** Formadagi belgi yonidagi izoh (matnning o‘zi — backenddan). */
export const MARKETING_FORM_TEXTS = {
  optional: "Ixtiyoriy — buyurtmaga ta’sir qilmaydi.",
  stale: "Rozilik matni yangilandi. Yangi matnni o‘qib, belgini qayta qo‘ying.",
} as const;
