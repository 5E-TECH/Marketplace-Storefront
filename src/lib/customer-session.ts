/**
 * Mijoz kabineti sessiyasi (SF-13, backend BE-107). Backend tokeni faqat `Authorization: Bearer` da qabul qiladi,
 * 1 soat amal qiladi, yangilash yo‘q. Sayt tokenni brauzer skriptiga bermaydi: kodni tekshirgan route handler uni
 * HttpOnly cookie’ga yozadi, backend proksisi (`backend-proxy.ts`) va server sahifalari cookie’dan olib, sarlavhaga
 * qo‘yadi. Cookie muddati token muddatidan oshmaydi — token eskirganda brauzer cookie’ni o‘zi o‘chiradi.
 * Fayl Node va edge’da bir xil ishlaydi (faqat `atob`).
 */
export const CUSTOMER_COOKIE = "elchi_mijoz";
/** Backend `CUSTOMER_TOKEN_TTL_SECONDS` — undan uzoq cookie yozilmaydi. */
export const CUSTOMER_SESSION_MAX_SECONDS = 3_600;
/** Soat farqi va so‘rov yo‘li uchun zaxira: cookie tokendan biroz oldin tugaydi (eskirgan token bilan 401 bo‘lmasin). */
export const SESSION_SKEW_SECONDS = 30;

const JWT = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const PHONE = /^\+998\d{9}$/;

/** Cookie qiymati token shakliga mos bo‘lsa — o‘sha, aks holda null (buzuq qiymat backendga yuborilmaydi). */
export const readCustomerToken = (value: string | null | undefined): string | null =>
  typeof value === "string" && value.length <= 4_096 && JWT.test(value) ? value : null;

/** Token ichidagi ma’lumot (imzo tekshirilmaydi — buni backend qiladi; faqat ko‘rsatish va cookie muddati uchun). */
function payloadOf(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "="));
    const value: unknown = JSON.parse(json);
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** Kirgan telefon (`sub`, «+998…») — sarlavhada «… raqamidagi buyurtmalar» uchun. */
export function tokenPhone(token: string): string | null {
  const sub = payloadOf(token)?.sub;
  return typeof sub === "string" && PHONE.test(sub) ? sub : null;
}

/**
 * Cookie necha soniya turadi: backend aytgan `expiresIn` va tokendagi `exp` dan kichigi, zaxira ayirilgan, 1 soatdan
 * oshmaydi. `exp` o‘tib ketgandek ko‘rinsa (server soatlari farqi) — faqat `expiresIn`: token hozirgina berilgan.
 */
export function sessionMaxAge(token: string, expiresIn: number, nowMs: number = Date.now()): number {
  const limits = [CUSTOMER_SESSION_MAX_SECONDS];
  if (Number.isFinite(expiresIn) && expiresIn > 0) limits.push(expiresIn);
  const exp = payloadOf(token)?.exp;
  const left = typeof exp === "number" && Number.isFinite(exp) ? exp - nowMs / 1000 : 0;
  if (left > 0) limits.push(left);
  return Math.max(0, Math.floor(Math.min(...limits) - SESSION_SKEW_SECONDS));
}

/**
 * `Set-Cookie` qatori: HttpOnly — skript o‘qimaydi; SameSite=Lax — boshqa saytdan yuborilgan POST ga qo‘shilmaydi;
 * Secure — HTTPS orqasida. Bo‘sh qiymat va 0 — o‘chirish.
 */
export function customerCookie(value: string, maxAge: number, secure: boolean): string {
  return [`${CUSTOMER_COOKIE}=${value}`, "Path=/", `Max-Age=${Math.max(0, Math.floor(maxAge))}`, "HttpOnly", "SameSite=Lax", ...(secure ? ["Secure"] : [])].join("; ");
}
export const clearCustomerCookie = (secure: boolean) => customerCookie("", 0, secure);

/** HTTPS: to‘g‘ridan-to‘g‘ri yoki teskari proksi orqasida (`X-Forwarded-Proto`) — middleware bilan bir xil qoida. */
export const isSecureRequest = (url: string, forwardedProto: string | null): boolean =>
  url.startsWith("https:") || forwardedProto === "https";

/** `Cookie` sarlavhasidan mijoz tokeni. */
export function customerTokenFromCookieHeader(header: string | null | undefined): string | null {
  for (const part of (header ?? "").split(";")) {
    const separator = part.indexOf("=");
    if (separator > 0 && part.slice(0, separator).trim() === CUSTOMER_COOKIE) return readCustomerToken(part.slice(separator + 1).trim());
  }
  return null;
}

/** Backendga uzatiladigan `Cookie` sarlavhasidan mijoz tokeni olib tashlanadi (token faqat kerakli yo‘lga, sarlavhada). */
export function withoutCustomerCookie(header: string | null | undefined): string | null {
  const rest = (header ?? "").split(";").map((part) => part.trim()).filter((part) => part && part.slice(0, part.indexOf("=")).trim() !== CUSTOMER_COOKIE);
  return rest.length ? rest.join("; ") : null;
}
