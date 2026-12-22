import type { MetadataRoute } from "next";
import { absoluteUrl, siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  // Staging yoki test serverda ALLOW_INDEXING=false — sayt butunlay yopiladi.
  if (process.env.ALLOW_INDEXING === "false") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    // Olib tashlangan kabinet yo'llari (/profile, /orders…) endi 404 — qidiruv tizimi ularni o'qib, indeksdan chiqaradi (SF-04).
    // Mijoz kabineti (kirish, buyurtmalar, profil) — shaxsiy, faqat kod bilan; sahifalarda noindex ham bor.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/api-test", "/healthz", "/cart", "/kirish", "/buyurtmalarim", "/profil"] },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: siteUrl(),
  };
}
