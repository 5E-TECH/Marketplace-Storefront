/**
 * Qurilma belgisi (SF-08, LID-5): har brauzer birinchi kirishda tasodifiy belgi oladi, sayt uni mehmon buyurtmasiga
 * qo‘shadi (`SiteOrderDto.deviceId`, BE-53). Backend bir qurilmadan qisqa vaqtda ko‘p arizani tekshiruvga yuboradi
 * (`spam_device_*`, sotuvchi sahifasi bilan bitta hisob) — ariza yo‘qolmaydi.
 * Belgi HttpOnly cookie’da: brauzer skriptlari uni o‘qimaydi, backend proksisi (`backend-proxy.ts`) uni cookie’dan oladi.
 * Fayl edge (middleware) va Node’da bir xil ishlaydi: faqat Web Crypto va `btoa`. Sotuvchi sahifasidagi
 * `landing/src/lib/device.ts` bilan bir xil qoida (ilovalar bir-biridan import qilmaydi).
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

/** Cookie’dagi qiymat formatga mos bo‘lsa — o‘sha, aks holda null: buzuq qiymat buyurtmani 400 ga olib bormasin. */
export const readDeviceId = (value: string | null | undefined): string | null =>
  typeof value === "string" && DEVICE_ID_PATTERN.test(value) ? value : null;

/** `Cookie` sarlavhasidan belgi (route handler `NextRequest.cookies` siz ham ishlasin). */
export function deviceIdFromCookieHeader(header: string | null | undefined): string | null {
  for (const part of (header ?? "").split(";")) {
    const separator = part.indexOf("=");
    if (separator > 0 && part.slice(0, separator).trim() === DEVICE_COOKIE) return readDeviceId(part.slice(separator + 1).trim());
  }
  return null;
}

/**
 * Buyurtma tanasiga belgi: brauzer yuborgan `deviceId` har doim olib tashlanadi (belgini faqat server qo‘yadi),
 * cookie’dagi to‘g‘ri belgi qo‘shiladi. JSON obyekt bo‘lmagan tana o‘zgarmaydi — backend uni o‘zi rad etadi.
 */
export function withDeviceId(body: string, deviceId: string | null): string {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return body; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return body;
  const order: Record<string, unknown> = { ...parsed };
  delete order.deviceId;
  const device = readDeviceId(deviceId);
  if (device) order.deviceId = device;
  return JSON.stringify(order);
}

/**
 * HttpOnly — belgi faqat serverga kerak; SameSite=Lax — tashqi havoladan o‘tishda ham yuboriladi;
 * Secure — HTTPS orqasida (`X-Forwarded-Proto: https`; sotuvchi sahifasidagi variant cookie’si bilan bir xil qoida).
 */
export const deviceCookieOptions = (secure: boolean) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure,
  path: "/",
  maxAge: DEVICE_COOKIE_MAX_AGE,
});
