import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/legal-doc";
import { LEGAL_HREF, OFERTA } from "@/lib/legal-texts";

export const metadata: Metadata = { title: OFERTA.title, description: OFERTA.intro, alternates: { canonical: LEGAL_HREF.oferta } };

/** oferta-2 (sf-sayt-oferta). Buyurtma formasidagi rozilik belgisidagi «Ommaviy oferta» havolasi shu sahifani yangi oynada ochadi. */
export default function OfertaPage() {
  return <main className="legal-page"><LegalDoc slug="oferta" page={OFERTA}/></main>;
}
