import { NextResponse, type NextRequest } from "next/server";
import { readMaintenance } from "@/lib/maintenance";
import { classifyPath, LANDING_CACHE_CONTROL, LEGAL_CACHE_CONTROL, LEGAL_PATHS, MAINTENANCE_PATH, NOT_FOUND_PATH, VARIANT_HEADER } from "@/lib/routing";
import { cryptoRandomByte, resolveVariant, VARIANT_COOKIE, variantCookieOptions, type RandomByte } from "@/lib/variant";

/** Ichki yo‘l: `nextUrl` nusxasi — Next uni ichki rewrite deb biladi (boshqa hostga proksi qilmaydi). */
const internalUrl = (request: NextRequest, pathname: string) => {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  return url;
};

export function handle(request: NextRequest, random: RandomByte = cryptoRandomByte, env: Record<string, string | undefined> = process.env): NextResponse {
  const route = classifyPath(request.nextUrl.pathname);

  // Variant sarlavhasini faqat shu middleware qo‘yadi: mijoz yuborgani har doim olib tashlanadi.
  const headers = new Headers(request.headers);
  headers.delete(VARIANT_HEADER);

  // Ichki variant yo‘llari tashqaridan ochilmaydi: aks holda havolaga `/v/s3/…` yozib variantni tanlash mumkin bo‘lardi.
  if (route.kind === "internal") return NextResponse.rewrite(internalUrl(request, NOT_FOUND_PATH), { request: { headers } });
  if (route.kind !== "landing") {
    const response = NextResponse.next({ request: { headers } });
    if (LEGAL_PATHS.has(request.nextUrl.pathname)) response.headers.set("Cache-Control", LEGAL_CACHE_CONTROL);
    return response;
  }

  // SF-07 texnik-1: texnik ishlar paytida manzil o‘zgarmaydi (mijoz havolani saqlab, keyin qayta ochadi), sahifa —
  // texnik ishlar. Variant tanlanmaydi, cookie yozilmaydi, backendga so‘rov ketmaydi; javob keshlanmaydi.
  if (readMaintenance(env).on) {
    const response = NextResponse.rewrite(internalUrl(request, MAINTENANCE_PATH), { request: { headers } });
    response.headers.set("Cache-Control", LANDING_CACHE_CONTROL);
    return response;
  }

  const { variant, assigned } = resolveVariant(request.cookies.get(VARIANT_COOKIE)?.value, random);
  headers.set(VARIANT_HEADER, variant);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Cache-Control", LANDING_CACHE_CONTROL);
  if (assigned) response.cookies.set(VARIANT_COOKIE, variant, variantCookieOptions(request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https"));
  return response;
}

export function middleware(request: NextRequest) {
  return handle(request);
}

export const config = {
  // Faqat statik fayllar, rasm optimizatori, klik API si va favicon o‘tkazib yuboriladi — ularning hech biri
  // config rewrite manbasiga (`/<kod>`, `/<kod>/buyurtma|rahmat`) mos kelmaydi. Qolgan hamma yo‘lda mijoz
  // yuborgan variant sarlavhasi olib tashlanadi (`/healthz`, `/api/buyurtma`, `/_next/rahmat` ham).
  matcher: ["/((?!_next/static/|_next/image|api/clicks$|favicon\\.ico$).*)"],
};
