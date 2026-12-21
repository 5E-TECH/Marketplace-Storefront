import { NextResponse, type NextRequest } from "next/server";
import { createDeviceId, cryptoRandomBytes, DEVICE_COOKIE, deviceCookieOptions, readDeviceId, type RandomBytes } from "@/lib/device-id";

/**
 * SF-08: Set-Cookie li javob (faqat yangi brauzerning birinchi sahifasi) umumiy keshga (CDN, proksi) tushmasin —
 * aks holda bitta belgi ko‘p brauzerga tarqalardi. Keyingi tashriflarda javob va uning keshi o‘zgarmaydi.
 */
export const DEVICE_ISSUE_CACHE_CONTROL = "private, no-store, max-age=0";

/**
 * SF-08 (LID-5): qurilma belgisi cookie’si faqat yo‘q yoki buzuq bo‘lsa yoziladi — qayta kirishda o‘sha belgi,
 * Set-Cookie yo‘q (TC2). Sahifa o‘zgarmaydi (statik va ISR sahifalar keshdan beriladi), mijozga JS qo‘shilmaydi.
 */
export function handle(request: NextRequest, random: RandomBytes = cryptoRandomBytes): NextResponse {
  const response = NextResponse.next();
  if (readDeviceId(request.cookies.get(DEVICE_COOKIE)?.value)) return response;
  const secure = request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  response.cookies.set(DEVICE_COOKIE, createDeviceId(random), deviceCookieOptions(secure));
  response.headers.set("Cache-Control", DEVICE_ISSUE_CACHE_CONTROL);
  return response;
}

export function middleware(request: NextRequest) {
  return handle(request);
}

export const config = {
  // Faqat sahifalar: statik fayllar va rasm optimizatori (`_next/`), route handlerlar (`api/` — buyurtma proksisi
  // cookie’ni o‘qiydi, yozmaydi), `healthz` va kengaytmali fayllar (favicon, shriftlar, robots.txt, sitemap.xml,
  // manifest) o‘tkazib yuboriladi.
  matcher: ["/((?!_next/|api/|healthz$|.*\\.[A-Za-z0-9]+$).*)"],
};
