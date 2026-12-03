import type { AppProps } from "next/app";
import { Onest } from "next/font/google";
import "../app/globals.css";

/** App Router’dagi bilan bir xil shrift (`app/layout.tsx`): xato-1 sahifasi ham Onest’da (sf-xato). */
const onest = Onest({ subsets: ["latin"], weight: ["400", "500", "700"], display: "swap", variable: "--font-onest" });

/** Faqat `500.tsx` uchun (Pages Router): sotuvchi sahifasi App Router’da. Provayder yo‘q. */
export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`${onest.variable} font-root`}>
      <Component {...pageProps} />
    </div>
  );
}
