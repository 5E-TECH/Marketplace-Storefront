import { NextRequest, NextResponse } from "next/server";
import { env } from "@/config/env";
import { ApiError, apiResponse } from "@/lib/api";
import { clearCustomerCookie, customerTokenFromCookieHeader, isSecureRequest, withoutCustomerCookie } from "@/lib/customer-session";
import { deviceIdFromCookieHeader, withDeviceId } from "@/lib/device-id";

/**
 * - `x-requested-with` — CSRF: backend cookie'li POST/PATCH/DELETE ni shusiz rad etadi; proksi uni o'zi qo'shmaydi.
 * - `x-forwarded-for` — o'zgartirmasdan (qo'shmasdan, kesmasdan): backend ichki tarmoq manzillarini tashlab, birinchi
 *   ommaviy IP'ni mijozniki deb oladi — login limiti va audit shu IP bo'yicha (backend docs/C4.8-TRUST-PROXY.md).
 * - `x-forwarded-proto` — HTTPS'da backend cookie'ni `Secure` bilan yozadi.
 * - `user-agent` — sayt buyurtmasi (BE-34 `POST /storefront/orders`) lidga xaridor brauzerini yozadi, proksinikini emas.
 */
const FORWARDED_HEADERS = ["authorization", "cookie", "accept-language", "x-session-id", "idempotency-key", "content-type", "x-requested-with", "x-forwarded-for", "x-forwarded-proto", "user-agent"] as const;

const PROXY_PREFIX = "/api/backend";

/**
 * SF-08: mehmon buyurtmasiga (BE-34 `POST /storefront/orders`) qurilma belgisi qo‘shiladi — HttpOnly `elchi_did`
 * cookie’sidan (`src/middleware.ts` yozadi). Brauzer skripti belgini ko‘rmaydi va yubormaydi.
 */
const DEVICE_ID_PATHS: ReadonlySet<string> = new Set(["/storefront/orders"]);
/**
 * SF-13: «Qayta buyurtma» ham sayt buyurtmasi (BE-34 qoidalari) — qurilma belgisi shu yerga ham qo‘shiladi.
 * SF-14 [taklif]: takroriy taklif bo‘yicha buyurtma va saytdan obuna ham (bir qurilmadan ko‘p ariza/obuna — tekshiruv).
 */
const DEVICE_ID_PATTERNS = [/^\/customer\/orders\/[^/]+\/repeat$/, /^\/storefront\/repeat-offers\/[^/]+\/order$/, /^\/marketing-consent\/subscribe$/];
const needsDeviceId = (path: string) => DEVICE_ID_PATHS.has(path) || DEVICE_ID_PATTERNS.some((pattern) => pattern.test(path));

/**
 * SF-13 (BE-107): mijoz kabineti yo‘llari — token faqat `Authorization: Bearer` da. Proksi uni HttpOnly `elchi_mijoz`
 * cookie’sidan qo‘yadi; brauzer yuborgan `Authorization` va cookie’lar bu yo‘llarda backendga ketmaydi. Kirish kodi
 * yo‘llari (`/customer/auth/*`) tokensiz. Backend 401 bersa cookie o‘chiriladi — sahifa kirishga qaytaradi.
 */
const CUSTOMER_PATH = /^\/customer\/(?!auth\/)/;
export const isCustomerPath = (path: string) => CUSTOMER_PATH.test(path);

/**
 * Backend cookie'si (masalan `Domain=api.elchimarket.uz; Path=/api/v1/auth`)
 * brauzerga storefront domenida shu proxy orqali keladi: `Domain` olib
 * tashlanadi, backend yo'li proxy yo'liga o'giriladi. `SameSite=Lax` —
 * boshqa saytdan yuborilgan POST'ga cookie qo'shilmaydi (CSRF).
 */
export function rewriteSetCookie(cookie: string, upstreamPrefix: string): string {
  const prefix = upstreamPrefix.replace(/\/+$/, "");
  return cookie.split(";").map((part) => part.trim())
    .filter((part) => part && !/^(domain|samesite)=/i.test(part))
    .map((part) => {
      if (!/^path=/i.test(part)) return part;
      const path = part.slice(5).trim();
      return `Path=${prefix && (path === prefix || path.startsWith(`${prefix}/`)) ? `${PROXY_PREFIX}${path.slice(prefix.length)}` : path}`;
    })
    .concat("SameSite=Lax")
    .join("; ");
}

const upstreamPathPrefix = (): string => {
  try { return new URL(env.apiUrl).pathname; } catch { return ""; }
};

export async function proxyBackend(request: NextRequest, path: string): Promise<Response> {
  const headers = new Headers();
  FORWARDED_HEADERS.forEach((name) => {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  });
  const cookieHeader = request.headers.get("cookie");
  const customer = isCustomerPath(path);
  // Mijoz tokeni backendga cookie ichida ketmaydi: kabinet yo‘lida — faqat sarlavhada, boshqa yo‘llarda — umuman.
  const forwardedCookie = withoutCustomerCookie(cookieHeader);
  if (customer) {
    headers.delete("authorization");
    headers.delete("cookie");
    const token = customerTokenFromCookieHeader(cookieHeader);
    if (token) headers.set("authorization", `Bearer ${token}`);
  } else if (forwardedCookie) headers.set("cookie", forwardedCookie);
  else headers.delete("cookie");
  try {
    let body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.text();
    if (body && request.method === "POST" && needsDeviceId(path)) body = withDeviceId(body, deviceIdFromCookieHeader(cookieHeader));
    const upstream = await apiResponse(path, { method: request.method, headers, body: body || undefined, params: Object.fromEntries(request.nextUrl.searchParams), server: true });
    const responseHeaders = new Headers({ "Content-Type": upstream.headers.get("content-type") ?? "application/json", "Cache-Control": "private, no-store" });
    const prefix = upstreamPathPrefix();
    upstream.headers.getSetCookie().forEach((cookie) => responseHeaders.append("Set-Cookie", rewriteSetCookie(cookie, prefix)));
    if (customer && upstream.status === 401) responseHeaders.append("Set-Cookie", clearCustomerCookie(isSecureRequest(request.url, request.headers.get("x-forwarded-proto"))));
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    const status = error instanceof ApiError && error.kind === "configuration" ? 503 : error instanceof ApiError && error.kind === "timeout" ? 504 : 502;
    return NextResponse.json({ message: error instanceof ApiError ? error.message : "Backend API bilan aloqa yo‘q", kind: error instanceof ApiError ? error.kind : "network" }, { status });
  }
}
