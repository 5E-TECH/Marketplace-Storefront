import type { Metadata } from "next";
import { ThanksView } from "@/components/checkout/thanks-view";
import { privateRobots } from "@/lib/seo";
import { marketingService } from "@/services/marketing.service";

export const metadata: Metadata = { title: "Arizangiz qabul qilindi", robots: privateRobots };

/**
 * «Rahmat» (sf-sayt-sorov-qabul): ma’lumot shu oynadagi oxirgi arizadan — sahifa brauzerda chiziladi. SF-14: obuna
 * kartasi uchun reklama roziligi matni serverdan (5 daqiqa kesh).
 */
export default async function ThanksPage() {
  return <main className="result-page"><ThanksView consent={await marketingService.consentText()}/></main>;
}
