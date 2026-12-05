/**
 * «Rahmat» (sf-sayt-sorov-qabul) va SMS havola sahifasi (holatlar sq-1 … sq-9) matnlari. Havola muddati — BE-34
 * `SMS_CONFIRM_WINDOW_MIN = 30`; ish vaqti 09:00–21:00 (Toshkent).
 */
export const WORK_HOURS = { from: 9, to: 21 } as const;

export const RESULT_TEXTS = {
  thanks: (name: string) => `Rahmat, ${name}!`,
  accepted: "Arizangiz qabul qilindi.",
  callTitle: "Telefoningizni yoningizda tuting va qo‘ng‘iroqqa javob bering",
  callTitleOffHours: "Hozir ish vaqtidan tashqari — operatorimiz 09:00 dan keyin qo‘ng‘iroq qiladi.",
  callText: "Operatorimiz qo‘ng‘iroq qilib, buyurtmani tasdiqlaydi.",
  callFrom: "Sizga +998 bilan boshlanadigan raqamdan qo‘ng‘iroq qilinadi,",
  callHours: "09:00–21:00",
  callHoursTail: "oralig‘ida (Toshkent vaqti).",
  callPhone: "Shu raqamga qo‘ng‘iroq qilamiz:",
  smsTitle: "Endi SMS dagi havolani bosing",
  smsSentBefore: "Buyurtmani tasdiqlash uchun",
  smsSentAfter: "raqamiga SMS yubordik. Havolani bosing — buyurtma darhol tasdiqlanadi.",
  smsWindow: "Havola 30 daqiqa ishlaydi. Bosmasangiz, operatorimiz qo‘ng‘iroq qilib tasdiqlaydi.",
  smsSafe: "Havolada to‘lov yoki karta raqami so‘ralmaydi.",
  smsDowngraded: "Bu safar buyurtmani operator qo‘ng‘iroq qilib tasdiqlaydi — SMS yuborilmadi.",
  totalCall: "Jami savatda ko‘rganingizdek. Operator ham shu summani aytadi.",
  totalSms: "Jami savatda ko‘rganingizdek. SMS da ham shu summa yoziladi.",
  address: "Manzil",
  next: "Keyin nima bo‘ladi",
  other: "Boshqa tovarlarni ko‘rish",
  confirming: "Buyurtma tasdiqlanmoqda…",
  confirmed: "Buyurtmangiz tasdiqlandi",
  confirmedText: "Operator qo‘ng‘irog‘ini kutish shart emas.",
  expired: "Havola muddati o‘tgan",
  expiredText: "Buyurtmangiz bekor bo‘lmadi: operatorimiz qo‘ng‘iroq qilib, uni tasdiqlaydi.",
  invalid: "Havola ishlamadi",
  invalidText: "SMS dagi havolani oxirigacha, to‘liq oching. Buyurtma bergan bo‘lsangiz, operatorimiz baribir qo‘ng‘iroq qilib tasdiqlaydi.",
  home: "Bosh sahifaga",
  ask: "Buyurtmani tasdiqlaysizmi?",
  askText: "Tugmani bosing — buyurtma tasdiqlanadi.",
  askButton: "Buyurtmani tasdiqlash",
  askFailed: "Tasdiqlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
} as const;

const COMMON_NEXT = ["Posilka yo‘lga chiqqanda trek raqami bilan SMS keladi.", "Tovarni olganingizda to‘laysiz.", "Operator karta raqami yoki SMS kodni so‘ramaydi."];
/** «Keyin nima bo‘ladi»: qo‘ng‘iroqda — tasdiqdan keyin SMS, SMS da — havola; havola bilan tasdiqlangach — faqat umumiylari. */
export const NEXT_STEPS = {
  CALL: ["Tasdiqlangach SMS keladi.", ...COMMON_NEXT],
  SMS: ["Havolani bosganingizda buyurtma tasdiqlanadi.", ...COMMON_NEXT],
  confirmed: COMMON_NEXT,
} as const;

/** Toshkent vaqti bo‘yicha operatorlar ishlamaydigan soat (21:00 dan 09:00 gacha) — sq-1. */
export function isOffHours(now: Date = new Date()): boolean {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Tashkent" }).format(now));
  return hour < WORK_HOURS.from || hour >= WORK_HOURS.to;
}

/** SMS havolasidagi kalit — BE-34 `randomBytes(32).toString("base64url")`, 43 belgi. */
export const isConfirmToken = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);

/** JS siz tasdiqlash (sq-9) natijasi `?holat=` bilan qaytadi. */
export type ConfirmState = "pending" | "confirmed" | "expired" | "invalid" | "failed";
export const CONFIRM_PARAM = "holat";
const STATE_PARAM: Record<string, ConfirmState> = { tasdiqlandi: "confirmed", muddat: "expired", notogri: "invalid", xato: "failed" };
export const PARAM_OF: Record<Exclude<ConfirmState, "pending">, string> = { confirmed: "tasdiqlandi", expired: "muddat", invalid: "notogri", failed: "xato" };
export const parseConfirmState = (value: string | string[] | undefined): ConfirmState | null => STATE_PARAM[String(Array.isArray(value) ? value[0] : value ?? "")] ?? null;

/**
 * Backend xatosi → holat: 409 — muddat o‘tgan yoki operator olgan (sq-7), 404/400 — noto‘g‘ri havola (sq-8), qolgani
 * (tarmoq, 429, 5xx) — «Buyurtmani tasdiqlash» tugmasi bilan qayta urinish. 200 (takror ham) — tasdiqlandi.
 */
export function failureState(status: number | undefined): "expired" | "invalid" | "failed" {
  if (status === 409) return "expired";
  if (status === 404 || status === 400) return "invalid";
  return "failed";
}
