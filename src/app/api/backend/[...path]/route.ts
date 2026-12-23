import { NextRequest, NextResponse } from "next/server";
import { proxyBackend } from "@/lib/backend-proxy";

type Context = { params: Promise<{ path: string[] }> };
// Only expose operations used by this storefront. Backend remains responsible for authorization.
// SF-04: sayt faqat BE-34 ommaviy endpointlarini chaqiradi — kirish, buyurtma, sevimli, do'kon yo'llari yopiq (404).
const routes: [RegExp, string[]][] = [
  [/^\/categories$/, ["GET"]],
  [/^\/storefront\/products(?:\/[^/]+)?$/, ["GET"]],
  // [taklif] «Qaytganda xabar bering» — backendda hali yo‘q (404); saytda tugma o‘chiq (`NOTIFY_ON_RETURN_ENABLED`).
  [/^\/storefront\/products\/[^/]+\/notify$/, ["POST"]],
  [/^\/storefront\/banners$/, ["GET"]],
  [/^\/storefront\/cart$/, ["GET", "DELETE"]],
  [/^\/storefront\/cart\/items$/, ["POST"]],
  [/^\/storefront\/cart\/items\/[^/]+$/, ["PATCH", "DELETE"]],
  // SF-05: savatdan mehmon buyurtmasi va SMS havola orqali tasdiqlash.
  [/^\/storefront\/orders$/, ["POST"]],
  [/^\/storefront\/orders\/confirm$/, ["POST"]],
  // SF-13: mijoz kabineti (BE-107) — kirish kodi va «Qayta buyurtma»; token proksida HttpOnly cookie’dan qo‘yiladi.
  // Kodni tekshirish — alohida route (`customer/auth/verify`): token brauzerga berilmaydi. Ro‘yxat va buyurtma — SSR.
  [/^\/customer\/auth\/otp$/, ["POST"]],
  [/^\/customer\/orders\/[^/]+\/repeat$/, ["POST"]],
  // [taklif] Reklama SMS roziligini kabinetdan o‘zgartirish — backendda hali yo‘q (404), sahifa buni tushuntiradi.
  [/^\/customer\/marketing-consent$/, ["PUT"]],
  // SF-14 (BE-108): SMS dagi «obunadan chiqish» havolasi — mijoz tugmani bosganda (holat — SSR da, `GET`).
  [/^\/marketing-consent\/unsubscribe\/[^/]+$/, ["POST"]],
  // [taklif] Saytdan obuna (backendda hali yo‘q; saytda yo‘l o‘chiq — `SUBSCRIBE_ENABLED`).
  [/^\/marketing-consent\/subscribe$/, ["POST"]],
  // [taklif] Shaxsiy takroriy taklif bo‘yicha bir bosishda buyurtma (BE-109 hali yo‘q — 404; sahifa buni ko‘rsatadi).
  [/^\/storefront\/repeat-offers\/[^/]+\/order$/, ["POST"]],
];
async function handle(request: NextRequest, context: Context) {
  const segments = (await context.params).path;
  if (segments.some((part) => !part || /[\\/]/.test(part) || part === "." || part === "..")) return NextResponse.json({ message: "Yo‘l noto‘g‘ri" }, { status: 400 });
  const path = `/${segments.map(encodeURIComponent).join("/")}`;
  const match = routes.find(([pattern]) => pattern.test(path));
  if (!match) return NextResponse.json({ message: "Endpoint topilmadi" }, { status: 404 });
  if (!match[1].includes(request.method)) return NextResponse.json({ message: "Usul qo‘llab-quvvatlanmaydi" }, { status: 405, headers: { Allow: match[1].join(", ") } });
  return proxyBackend(request, path);
}
export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
