import type { NextRequest } from "next/server";
import { loginHref, parseReason, safeNext } from "@/lib/customer-auth";
import { clearCustomerCookie, isSecureRequest } from "@/lib/customer-session";

/**
 * SF-13: kabinetdan chiqish. Backendda sessiya saqlanmaydi (BE-107 [taklif] 1) — chiqish = tokenli cookie’ni o‘chirish.
 * - POST — «Chiqish» tugmasi (oddiy forma, JS siz ham ishlaydi) → `/kirish?sabab=chiqdi`;
 * - GET `?sabab=muddat&keyin=…` — server sahifasi backenddan 401 oldi (token bekor yoki kalit almashgan): cookie
 *   o‘chadi va kirish sahifasi «Kirish muddati tugadi» deydi, kirgach o‘sha sahifaga qaytadi.
 * Javob nisbiy manzilga 303 — keshlanmaydi.
 */
function leave(request: NextRequest, location: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store", "Set-Cookie": clearCustomerCookie(isSecureRequest(request.url, request.headers.get("x-forwarded-proto"))) },
  });
}

export function POST(request: NextRequest) {
  return leave(request, loginHref("/buyurtmalarim", "chiqdi"));
}

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  return leave(request, loginHref(safeNext(params.get("keyin")), parseReason(params.get("sabab")) === "muddat" ? "muddat" : undefined));
}
