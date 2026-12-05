import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/legal-doc";
import { LEGAL_HREF, MAXFIYLIK } from "@/lib/legal-texts";

export const metadata: Metadata = { title: MAXFIYLIK.title, description: MAXFIYLIK.intro, alternates: { canonical: LEGAL_HREF.maxfiylik } };

/** sf-sayt-maxfiylik: 1-bo‘lim jadvalida manzil maydonlari (DZ-12), 4-bo‘limda cookie matni va «Cookie tanlovini o‘zgartirish». */
export default function MaxfiylikPage() {
  return <main className="legal-page"><LegalDoc slug="maxfiylik" page={MAXFIYLIK}/></main>;
}
