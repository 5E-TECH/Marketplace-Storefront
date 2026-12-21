/**
 * Qurilma belgisi (SF-08, LID-5): har brauzer birinchi kirishda tasodifiy belgi oladi, sotuvchi sahifasi uni lid
 * so‘roviga qo‘shadi (`CreateLeadDto.deviceId`, BE-53). Backend bir qurilmadan qisqa vaqtda ko‘p arizani tekshiruvga
 * yuboradi (`spam_device_*` sozlamalari) — ariza yo‘qolmaydi.
 * Belgi HttpOnly cookie’da: brauzer skriptlari uni o‘qimaydi, forma JS siz yuborilganda ham server uni cookie’dan oladi.
 * Fayl edge (middleware) va Node’da bir xil ishlaydi: faqat Web Crypto va `btoa`. Do‘kon saytidagi
 * `../src/lib/device-id.ts` bilan bir xil qoida (nusxa — import emas, SF-01 ajratilganlik sharti).
 */
export const DEVICE_COOKIE = "elchi_did";
/** [taklif] 1 yil: dublikat (30 kun) va firibgarlik oralig‘idan (10 daqiqa) ancha uzun, brauzer cheklovidan (400 kun) qisqa. */
export const DEVICE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

/** Backend `LEAD_DEVICE_ID_PATTERN` (`libs/common/src/dto/lead.dto.ts`): boshqa qiymatga gateway 400 beradi. */
export const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
/** 16 bayt (128 bit) — base64url da 22 belgi. */
export const DEVICE_ID_BYTES = 16;

export type RandomBytes = (length: number) => Uint8Array;

export const cryptoRandomBytes: RandomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));

/** Yangi belgi: tasodifiy baytlar base64url ko‘rinishida (`+` → `-`, `/` → `_`, `=` siz) — backend formatiga mos. */
export function createDeviceId(random: RandomBytes = cryptoRandomBytes): string {
  const binary = Array.from(random(DEVICE_ID_BYTES), (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Cookie’dagi qiymat formatga mos bo‘lsa — o‘sha, aks holda null: buzuq qiymat lid so‘rovini 400 ga olib bormasin. */
export const readDeviceId = (value: string | null | undefined): string | null =>
  typeof value === "string" && DEVICE_ID_PATTERN.test(value) ? value : null;

/**
 * HttpOnly — belgi faqat serverga kerak; SameSite=Lax — reklamadagi havoladan o‘tishda ham yuboriladi;
 * Secure — HTTPS orqasida (variant cookie’si bilan bir xil qoida, `variant.ts`).
 */
export const deviceCookieOptions = (secure: boolean) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure,
  path: "/",
  maxAge: DEVICE_COOKIE_MAX_AGE,
});
