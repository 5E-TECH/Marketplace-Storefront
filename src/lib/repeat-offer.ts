import { ApiError } from "./api";
import { isRouteMissing } from "./marketing";

/**
 * Shaxsiy takroriy xarid taklifi (№27 `sf-takroriy-taklif`; SAYT-4, SAYT-5). Avvalgi mijozga SMS (keyin Telegram bot)
 * havolasi: o‘sha tovar pastroq narxda, muddatli, bir bosishda buyurtma — avvalgi manzilga, operator qo‘ng‘iroq qilib
 * tekshiradi. Kampaniyalar (BE-109) backendda hali yo‘q — yo‘llar taklif: docs/api-taklif/sf-14-takroriy-taklif-obuna.md,
 * `contract/pending-endpoints.json`. Server 404 «Cannot GET» bersa sahifa narx ko‘rsatmaydi, ochiq izoh beradi.
 *
 * Narxlar faqat serverdan: `offerPrice`, `deliveryFee`, `totalAmount` sahifada o‘zgarmasdan chiqadi (TC1) — sayt
 * chegirma hisoblamaydi. Soni har doim 1 (bir bosish); boshqa son yoki boshqa tovar — oddiy savat orqali.
 */
export type RepeatOfferStatus = "ACTIVE" | "EXPIRED" | "SOLD_OUT" | "ORDERED";
export type RepeatOfferDto = {
  status: RepeatOfferStatus;
  /** Taklif tugaydigan vaqt (ISO). Holatni server belgilaydi — sayt soatiga qaramaydi. */
  expiresAt: string;
  /** `****4567` — mijoz o‘z raqamini taniydi; to‘liq raqam havolada ochilmaydi. */
  phoneMasked: string;
  product: { id: string; name: string; imageUrl: string | null };
  /** Saytdagi bugungi narx (taqqoslash uchun). */
  regularPrice: number;
  /** Takroriy xarid narxi (SAYT-5): narxga reklama xarajati qo‘shilmaydi. */
  offerPrice: number;
  /** Avvalgi yetkazish usuli bo‘yicha; `null` — og‘irlikka qarab, operator aytadi. */
  deliveryFee: number | null;
  whereDeliver: "ADDRESS" | "CENTER";
  /** Avvalgi manzil — faqat viloyat va tuman (ko‘cha va uy havolada ko‘rsatilmaydi). */
  place: { regionName: string; districtName: string } | null;
  /** `offerPrice + deliveryFee`; yetkazish noma’lum bo‘lsa `null`. */
  totalAmount: number | null;
};
export type RepeatOfferOrderDto = { consentVersion: string };
export type RepeatOfferOrderedDto = { leadId: string; confirmMode: "CALL" | "SMS"; source: "REPEAT"; merged: boolean };

const STATUSES: readonly RepeatOfferStatus[] = ["ACTIVE", "EXPIRED", "SOLD_OUT", "ORDERED"];
const money = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const text = (value: unknown) => typeof value === "string" && value.length > 0;

export function isRepeatOffer(value: unknown): value is RepeatOfferDto {
  const item = value as Partial<RepeatOfferDto> | null;
  if (!item || typeof item !== "object") return false;
  const product = item.product as Partial<RepeatOfferDto["product"]> | undefined;
  const place = item.place as Partial<NonNullable<RepeatOfferDto["place"]>> | null | undefined;
  return STATUSES.includes(item.status as RepeatOfferStatus) && text(item.expiresAt) && !Number.isNaN(Date.parse(String(item.expiresAt)))
    && typeof item.phoneMasked === "string" && !!product && text(product.id) && text(product.name) && (product.imageUrl === null || typeof product.imageUrl === "string")
    && money(item.regularPrice) && money(item.offerPrice) && (item.deliveryFee === null || money(item.deliveryFee))
    && (item.whereDeliver === "ADDRESS" || item.whereDeliver === "CENTER")
    && (place === null || (!!place && typeof place.regionName === "string" && typeof place.districtName === "string"))
    && (item.totalAmount === null || money(item.totalAmount));
}

export function isRepeatOfferOrdered(value: unknown): value is RepeatOfferOrderedDto {
  const item = value as Partial<RepeatOfferOrderedDto> | null;
  return !!item && typeof item === "object" && text(item.leadId) && (item.confirmMode === "CALL" || item.confirmMode === "SMS") && item.source === "REPEAT" && typeof item.merged === "boolean";
}

/** Havoladagi kalit: lotin harfi, raqam, `-`, `_`, `.` (16–128). Ko‘rinishi noto‘g‘ri bo‘lsa — so‘rovsiz «Taklif topilmadi». */
export const isOfferToken = (token: string) => /^[A-Za-z0-9._-]{16,128}$/.test(token);

/**
 * Sahifa holati: `offer` — taklif (faol yoki muddati o‘tgan / tovar tugagan / buyurtma berilgan — serverning `status`i),
 * `invalid` — havola noto‘g‘ri (biznes 404), `unavailable` — server bu yo‘lni hali bermaydi (404 «Cannot GET»),
 * `error` — tarmoq, 5xx, kontraktga mos kelmagan javob: «Qayta urinish».
 */
export type OfferLoad = { kind: "offer"; offer: RepeatOfferDto } | { kind: "invalid" } | { kind: "unavailable" } | { kind: "error" };

export function offerLoadFailure(error: unknown): Exclude<OfferLoad, { kind: "offer" }> {
  if (isRouteMissing(error)) return { kind: "unavailable" };
  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return { kind: "invalid" };
  return { kind: "error" };
}

/** Buyurtma xatosi: 409 kodlari holatni almashtiradi (muddati o‘tdi, tugadi, berilgan), qolgani — oynadagi xabar. */
export type OfferOrderFailure =
  | { kind: "status"; status: Exclude<RepeatOfferStatus, "ACTIVE"> }
  | { kind: "invalid" } | { kind: "unavailable" } | { kind: "rate" } | { kind: "server" };

const CONFLICT: Record<string, Exclude<RepeatOfferStatus, "ACTIVE">> = { OFFER_EXPIRED: "EXPIRED", OFFER_SOLD_OUT: "SOLD_OUT", OFFER_ALREADY_ORDERED: "ORDERED" };

export function offerOrderFailure(error: unknown): OfferOrderFailure {
  if (isRouteMissing(error)) return { kind: "unavailable" };
  if (!(error instanceof ApiError)) return { kind: "server" };
  const code = error.details && typeof error.details === "object" ? String((error.details as { errorCode?: unknown }).errorCode ?? "") : "";
  if (error.status === 409 && CONFLICT[code]) return { kind: "status", status: CONFLICT[code] };
  if (error.status === 404) return { kind: "invalid" };
  if (error.status === 429) return { kind: "rate" };
  return { kind: "server" };
}

/** Saytdagi narxdan farqi — faqat server bergan ikki son ayirmasi (manfiy yoki nol bo‘lsa ko‘rsatilmaydi). */
export const offerSaving = (offer: Pick<RepeatOfferDto, "regularPrice" | "offerPrice">): number | null =>
  offer.regularPrice > offer.offerPrice ? offer.regularPrice - offer.offerPrice : null;

export const OFFER_TEXTS = {
  title: "Siz uchun shaxsiy taklif",
  lead: "Qayta xaridda narx pastroq — narxga reklama xarajati qo‘shilmaydi.",
  regular: "Saytdagi narx",
  price: "Siz uchun narx",
  saving: (sum: string) => `${sum} arzon`,
  until: (when: string) => `Taklif ${when} gacha (Toshkent vaqti)`,
  phone: (masked: string) => `Taklif ${masked} raqami uchun.`,
  delivery: (center: boolean) => center ? "Yetkazish, markazgacha" : "Yetkazish, eshikkacha",
  deliveryUnknown: "og‘irlikka qarab",
  place: "Manzil",
  placeText: (region: string, district: string) => `${region}, ${district} — avvalgi buyurtmadagi manzil`,
  placeNone: "Avvalgi buyurtmadagi manzil",
  placeNote: "Operator qo‘ng‘iroq qilib, manzilni siz bilan tekshiradi. O‘zgargan bo‘lsa, unga ayting.",
  total: (sum: string) => `Jami ${sum}`,
  totalUnknown: (sum: string) => `Tovar ${sum} + yetkazish`,
  consent: "Ommaviy oferta shartlariga roziman.",
  consentError: "Buyurtma uchun oferta shartlariga rozilik kerak.",
  order: "Buyurtma berish",
  sending: "Yuborilmoqda…",
  orderNote: "Bir bosishda: tovar 1 ta, avvalgi manzilga. Boshqa son yoki boshqa tovar kerak bo‘lsa — savat orqali.",
  expired: "Taklif muddati o‘tgan",
  expiredText: "Bu narx endi amal qilmaydi. Tovarni saytda bugungi narxda buyurtma qilishingiz mumkin.",
  soldOut: "Tovar tugagan",
  soldOutText: "Bu tovar hozir sotuvda yo‘q — taklif bo‘yicha buyurtma berib bo‘lmaydi. Boshqa tovarlarni ko‘ring.",
  ordered: "Bu taklif bo‘yicha buyurtma berilgan",
  orderedText: "Buyurtmangiz qabul qilingan — operatorimiz qo‘ng‘iroq qilib tasdiqlaydi. Holatini «Buyurtmalarim» da ko‘rasiz.",
  invalid: "Taklif topilmadi",
  invalidText: "Havola noto‘g‘ri yoki to‘liq ochilmadi. SMS dagi havolani oxirigacha, to‘liq oching.",
  unavailable: "Shaxsiy takliflar hozircha ishlamaydi",
  unavailableText: "Havoladagi taklifni hozir ochib bo‘lmaydi, shuning uchun narx ko‘rsatilmaydi. Tovarlarni katalogda bugungi narxda ko‘rishingiz mumkin.",
  error: "Taklifni yuklab bo‘lmadi",
  errorText: "Internetni tekshirib, qayta urinib ko‘ring.",
  retry: "Qayta urinish",
  product: "Tovar sahifasi",
  catalog: "Katalogni ochish",
  orders: "Buyurtmalarim",
  rate: "Juda ko‘p urinish. Bir daqiqadan keyin qayta urinib ko‘ring.",
  server: "Buyurtmani yuborib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
  done: "Buyurtmangiz qabul qilindi",
  doneText: "Operatorimiz qo‘ng‘iroq qilib, buyurtma va manzilni tasdiqlaydi.",
  merged: "Bu tovar bo‘yicha ochiq buyurtmangiz bor — yangisi ochilmadi. Operatorimiz o‘sha buyurtma bo‘yicha qo‘ng‘iroq qiladi.",
} as const;
