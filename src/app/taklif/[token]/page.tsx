import type { Metadata } from "next";
import { OfferView } from "@/components/marketing/offer-view";
import { clientHeaders } from "@/lib/client-headers";
import { isOfferToken, offerLoadFailure, OFFER_TEXTS, type OfferLoad } from "@/lib/repeat-offer";
import { privateRobots } from "@/lib/seo";
import { repeatOfferService } from "@/services/repeat-offer.service";

// Shaxsiy havola: indekslanmaydi, kalit boshqa saytga `Referer` bilan ketmaydi.
export const metadata: Metadata = { title: OFFER_TEXTS.title, robots: privateRobots, referrer: "no-referrer" };

type Props = { params: Promise<{ token: string }> };

/**
 * Shaxsiy takroriy xarid taklifi (№27 `sf-takroriy-taklif`): SMS yoki Telegram havolasi → pastroq narx, muddat,
 * bir bosishda buyurtma. Taklif serverda (SSR) yuklanadi — narx HTML ga serverdan keladi (TC1). Taxta chizilmagan:
 * mahsulot sahifasi xarid bloki va «rahmat» sahifasi uslubida.
 */
export default async function OfferPage({ params }: Props) {
  const value = decodeURIComponent((await params).token);
  let load: OfferLoad = { kind: "invalid" };
  if (isOfferToken(value)) {
    try {
      load = { kind: "offer", offer: await repeatOfferService.get(value, await clientHeaders()) };
    } catch (error) {
      load = offerLoadFailure(error);
    }
  }
  return <main className="result-page offer-page"><OfferView token={value} load={load}/></main>;
}
