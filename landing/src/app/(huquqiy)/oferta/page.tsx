import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/legal-doc";
import { OFERTA } from "@/lib/legal-texts";

export const metadata: Metadata = { title: OFERTA.title };

/** oferta-1, oferta-3 (sf-oferta). Rozilik belgisidagi «Ommaviy oferta» havolasi shu sahifani yangi oynada ochadi. */
export default function OfertaPage() {
  return <LegalDoc slug="oferta" page={OFERTA} />;
}
