import { formatPhoneFull } from "./phone";

/**
 * Mijoz kabinetiga kirish (SF-13, sahifa №22 «sf-mijoz-kirish»; backend BE-107): telefon → SMS kod → kabinet.
 * Holatlar: telefon, kod, xato, muddati o‘tgan, blok, «SMS kelmadi». Kod qoidasi backendda (SOT-1): 6 raqam,
 * 5 daqiqa, 3 xato → 15 daqiqa blok; bitta raqamga daqiqasiga 1 ta, sutkasiga 10 ta kod.
 */
export const CODE_LENGTH = 6;
/** Qayta yuborish tugmasi shuncha soniyadan keyin ochiladi — backend chegarasi: bitta raqamga daqiqasiga 1 ta kod. */
export const RESEND_SECONDS = 60;
/** Backend `retryAfterSeconds` bermasa (IP chegarasi) — bir daqiqa. */
export const FALLBACK_WAIT_SECONDS = 60;
/** Blok muddati — backend `OTP_BLOCK_SECONDS`. */
export const BLOCK_SECONDS = 900;

export const LOGIN_TEXTS = {
  title: "Buyurtmalarimga kirish",
  lead: "Buyurtma bergan telefon raqamingizni kiriting — SMS bilan 6 xonali kod yuboramiz. Parol kerak emas.",
  getCode: "Kod olish",
  sendingCode: "Kod yuborilmoqda…",
  codeTitle: "SMS kodni kiriting",
  codeSent: (phone: string) => `${formatPhoneFull(phone)} raqamiga 6 xonali kod yubordik. Kod 5 daqiqa amal qiladi.`,
  codeDelayed: "SMS biroz kechikishi mumkin — kod baribir keladi.",
  codeLabel: "SMS kod",
  codeHint: "Kodni hech kimga aytmang: operator uni so‘ramaydi.",
  enter: "Kirish",
  entering: "Tekshirilmoqda…",
  changePhone: "Raqamni o‘zgartirish",
  resend: "Kodni qayta yuborish",
  resendIn: (wait: string) => `Kodni qayta yuborish — ${wait}`,
  resent: "Yangi kod yuborildi. Avvalgi kod endi ishlamaydi.",
  noSms: "SMS kelmadi?",
  noSmsSteps: (phone: string) => [
    `Raqam to‘g‘ri yozilganini tekshiring: ${formatPhoneFull(phone)}.`,
    "SMS odatda bir daqiqa ichida keladi. Telefon tarmoqda ekanini tekshiring.",
    "Kodni qayta so‘rash mumkin: daqiqasiga bitta, kuniga 10 tagacha.",
    "Kodni hech kimga aytmang — operator ham uni so‘ramaydi.",
  ],
  codeIncomplete: "Kodni to‘liq kiriting: 6 ta raqam",
  blockedTitle: "Kirish vaqtincha to‘xtatildi",
  blockedText: (wait: string) => `Ko‘p marta noto‘g‘ri kod kiritildi. Xavfsizlik uchun ${wait} dan keyin qayta urinib ko‘ring.`,
  network: "Internet yoki server bilan aloqa yo‘q. Internetni tekshirib, qayta urinib ko‘ring.",
  server: "Hozir kirib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.",
} as const;

/** `?sabab=` — kabinet sahifasi nega kirishga qaytardi. */
export const LOGIN_REASONS = {
  muddat: "Kirish muddati tugadi. Xavfsizlik uchun SMS kod bilan qayta kiring.",
  chiqdi: "Kabinetdan chiqdingiz.",
} as const;
export type LoginReason = keyof typeof LOGIN_REASONS;
export const parseReason = (value: unknown): LoginReason | null => {
  const text = String(Array.isArray(value) ? value[0] : value ?? "");
  return Object.hasOwn(LOGIN_REASONS, text) ? text as LoginReason : null;
};

/** Kirishdan keyin qaytiladigan sahifa: faqat kabinet yo‘llari (ochiq qayta yo‘naltirish yo‘q). */
const NEXT_PATH = /^\/(?:buyurtmalarim(?:\/\d{1,19})?(?:\?sahifa=\d{1,4})?|profil)$/;
export const DEFAULT_AFTER_LOGIN = "/buyurtmalarim";
export function safeNext(value: unknown): string {
  const text = String(Array.isArray(value) ? value[0] : value ?? "");
  return NEXT_PATH.test(text) ? text : DEFAULT_AFTER_LOGIN;
}
export const loginHref = (next: string, reason?: LoginReason) => {
  const query = new URLSearchParams();
  if (next !== DEFAULT_AFTER_LOGIN) query.set("keyin", next);
  if (reason) query.set("sabab", reason);
  return `/kirish${query.size ? `?${query}` : ""}`;
};

/** Kod maydoni: faqat raqamlar, ko‘pi bilan 6 ta (SMS dan nusxa olinganda bo‘shliq va matn tushib qoladi). */
export const cleanCode = (raw: string) => raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
export const isFullCode = (code: string) => new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code);

/** 75 → «1:15», 900 → «15:00». */
export function formatWait(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export type LoginFailure =
  | { kind: "invalid"; attemptsLeft: number | null }
  | { kind: "expired" }
  | { kind: "blocked"; retryAfter: number }
  | { kind: "rate"; retryAfter: number | null }
  | { kind: "operator" }
  | { kind: "phone" }
  | { kind: "code" }
  | { kind: "network" }
  | { kind: "server" };

const numberOf = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;

/**
 * Backend javobi → holat. Tana — `{ statusCode, message, errorCode, attemptsLeft?, retryAfterSeconds?, details? }`
 * (BE-107 jadvali): 400 OTP_INVALID / PHONE_OPERATOR_INVALID / maydon xatosi, 410 OTP_EXPIRED, 423 OTP_BLOCKED,
 * 429 RATE_LIMITED. `status` 0 — tarmoq yoki vaqt tugadi.
 */
export function loginFailure(status: number, body: unknown): LoginFailure {
  const error = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const code = String(error.errorCode ?? "");
  if (status === 0) return { kind: "network" };
  if (status === 423 || code === "OTP_BLOCKED") return { kind: "blocked", retryAfter: numberOf(error.retryAfterSeconds) ?? BLOCK_SECONDS };
  if (status === 429) return { kind: "rate", retryAfter: numberOf(error.retryAfterSeconds) };
  if (status === 410 || code === "OTP_EXPIRED") return { kind: "expired" };
  if (status === 400) {
    if (code === "OTP_INVALID") return { kind: "invalid", attemptsLeft: numberOf(error.attemptsLeft) };
    if (code === "PHONE_OPERATOR_INVALID") return { kind: "operator" };
    const fields = Array.isArray(error.details) ? error.details.map((item) => String((item as { field?: unknown })?.field ?? "")) : [];
    return fields.includes("code") ? { kind: "code" } : { kind: "phone" };
  }
  return { kind: "server" };
}

/** Kod xatosi matni (maydon ostida). */
export function invalidCodeText(attemptsLeft: number | null): string {
  return attemptsLeft && attemptsLeft > 0 ? `Kod noto‘g‘ri. Yana ${attemptsLeft} ta urinish qoldi.` : "Kod noto‘g‘ri.";
}
export const EXPIRED_TEXT = "Kod muddati o‘tgan yoki ishlatilgan. Yangi kod so‘rang.";
export const rateText = (retryAfter: number | null) => retryAfter
  ? `Bu raqamga kod yaqinda yuborilgan. Kelgan kodni kiriting yoki ${formatWait(retryAfter)} dan keyin yangisini so‘rang.`
  : "Juda ko‘p urinish. Bir daqiqadan keyin qayta urinib ko‘ring.";
