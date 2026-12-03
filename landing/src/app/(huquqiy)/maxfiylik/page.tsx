import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/legal-doc";
import { MAXFIYLIK } from "@/lib/legal-texts";

export const metadata: Metadata = { title: MAXFIYLIK.title };

/** maxfiylik-1 (sf-maxfiylik): 1-bo‘lim jadvalida manzil maydonlari — viloyat, tuman, ko‘cha va uy (DZ-12, TC3). */
export default function MaxfiylikPage() {
  return <LegalDoc slug="maxfiylik" page={MAXFIYLIK} />;
}
