import { NextResponse, type NextRequest } from "next/server";
import { ApiError, apiResponse } from "@/lib/api";
import { customerCookie, isSecureRequest, readCustomerToken, sessionMaxAge } from "@/lib/customer-session";

/** Mijoz manzili va brauzeri o‘zgarmasdan — backend kod tekshirish chegarasini (5/daq) mijoz IP si bo‘yicha sanaydi. */
const FORWARDED_HEADERS = ["x-forwarded-for", "x-forwarded-proto", "user-agent", "accept-language"] as const;
const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * SF-13: SMS kodni tekshirish (BE-107 `POST /customer/auth/verify`). Umumiy proksi (`[...path]`) o‘rniga shu fayl:
 * javobdagi `accessToken` brauzerga berilmaydi — HttpOnly cookie’ga yoziladi (muddati token muddatidan oshmaydi),
 * javobda faqat `expiresIn` qoladi. Xato javobi (OTP_INVALID va `attemptsLeft`, 410, 423, 429) o‘zgarmasdan qaytadi.
 * CSRF: faqat sayt skripti (`X-Requested-With`) — boshqa saytdagi forma begona raqam bilan kirgizib qo‘ya olmaydi.
 */
export async function POST(request: NextRequest) {
  if (request.headers.get("x-requested-with") !== "XMLHttpRequest") return NextResponse.json({ statusCode: 403, message: "So‘rov rad etildi" }, { status: 403, headers: NO_STORE });
  const headers = new Headers({ "Content-Type": "application/json" });
  FORWARDED_HEADERS.forEach((name) => {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  });
  try {
    const upstream = await apiResponse("/customer/auth/verify", { method: "POST", headers, body: await request.text(), server: true });
    const text = await upstream.text();
    if (!upstream.ok) {
      const retry = upstream.headers.get("retry-after");
      return new Response(text, { status: upstream.status, headers: { ...NO_STORE, "Content-Type": upstream.headers.get("content-type") ?? "application/json", ...(retry ? { "Retry-After": retry } : {}) } });
    }
    type Session = { accessToken?: unknown; expiresIn?: unknown } | null;
    let data: Session = null;
    try {
      const parsed = JSON.parse(text) as { data?: Session } | null;
      data = parsed && typeof parsed === "object" && "data" in parsed ? parsed.data ?? null : parsed as Session;
    } catch { /* quyida 502 */ }
    const token = readCustomerToken(typeof data?.accessToken === "string" ? data.accessToken : null);
    const maxAge = token ? sessionMaxAge(token, Number(data?.expiresIn)) : 0;
    if (!token || maxAge <= 0) return NextResponse.json({ statusCode: 502, message: "Backend javobi noto‘g‘ri" }, { status: 502, headers: NO_STORE });
    const response = NextResponse.json({ statusCode: 200, message: "OK", data: { expiresIn: maxAge } }, { headers: NO_STORE });
    response.headers.append("Set-Cookie", customerCookie(token, maxAge, isSecureRequest(request.url, request.headers.get("x-forwarded-proto"))));
    return response;
  } catch (error) {
    const status = error instanceof ApiError && error.kind === "configuration" ? 503 : error instanceof ApiError && error.kind === "timeout" ? 504 : 502;
    return NextResponse.json({ message: error instanceof ApiError ? error.message : "Backend API bilan aloqa yo‘q", kind: error instanceof ApiError ? error.kind : "network" }, { status, headers: NO_STORE });
  }
}
