import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { preload } from "react-dom";
import "./fonts.css";
import "./globals.css";
import { CartBar } from "@/components/cart-bar";
import { CookieBanner } from "@/components/cookie-banner";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { CartProvider } from "@/providers/cart-provider";
import { ToastProvider } from "@/providers/toast-provider";
import { categoryService } from "@/services/category.service";
import { baseOpenGraph, defaultOpenGraphImages, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, siteUrl } from "@/lib/seo";

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  applicationName: SITE_NAME,
  title: { default: SITE_TITLE, template: "%s | Elchi Market" },
  description: SITE_DESCRIPTION,
  // Google kalit so'zlarni hisobga olmaydi, Yandex esa qisman foydalanadi — qisqa va aniq ro'yxat.
  keywords: ["Elchi Market", "onlayn xarid", "yetkazib berish", "qabul qilganda to‘lash", "O‘zbekiston", "Toshkent"],
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  formatDetection: { telephone: false },
  openGraph: { ...baseOpenGraph, title: SITE_NAME, description: SITE_DESCRIPTION, url: "/", images: defaultOpenGraphImages },
  // Sarlavha va tavsif har sahifaning og: teglaridan olinadi.
  twitter: { card: "summary_large_image" },
  ...(process.env.GOOGLE_SITE_VERIFICATION || process.env.YANDEX_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION, yandex: process.env.YANDEX_VERIFICATION } } : {}),
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Asosiy (lotin) subset birinchi bo'yashdan oldin yuklansin; qolganlari kerak bo'lsa unicode-range bo'yicha.
  preload("/fonts/onest-latin.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  const categories = await categoryService.list();
  // Build paytida backend javob bermasa, bo'sh kategoriyalar statik sahifalarga (katalog, savat...) muhrlanib
  // qolmasin: bunday sahifa so'rov vaqtida quriladi. Oddiy ishlashda (backend javob bersa) hech narsa o'zgarmaydi.
  if (categories.error && process.env.NEXT_PHASE === "phase-production-build") await connection();
  return (
    <html lang="uz">
      <body><ToastProvider><CartProvider>
        <a className="skip-link" href="#main">Asosiy qismga o‘tish</a>
        <CookieBanner/>
        <Header categories={categories.data}/>
        <div id="main" className="site-main">{children}</div>
        <CartBar/>
        <Footer/>
      </CartProvider></ToastProvider></body>
    </html>
  );
}
